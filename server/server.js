const http = require('http');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const agent = require('./computer-agent');

const PORT = Number(process.env.PORT) || 3000;
const TOKEN_LIFE = 5 * 60 * 1000;

let token, expires;          // temporary pairing token
let session = null;          // key of the approved phone
let host = null;             // dashboard socket (this computer only)
let phone = null;            // approved phone socket
let pending = null;          // phone waiting for approval

const random = () => crypto.randomBytes(24).toString('base64url');
const clean = ip => (ip || '').replace(/^::ffff:/, '');
const isLoopback = ip => ['127.0.0.1', '::1'].includes(clean(ip));
const isPrivate = ip => isLoopback(ip) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(clean(ip));

function lanAddress() {
  if (process.env.LAN_IP) return process.env.LAN_IP;
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    if (/virtual|vmware|vbox|vethernet|docker|wsl|vpn/i.test(name)) continue;
    for (const n of list) if (n.family === 'IPv4' && !n.internal && isPrivate(n.address)) found.push(n.address);
  }
  return found.find(ip => ip.startsWith('192.168.')) || found[0] || '127.0.0.1';
}

const send = (ws, data) => ws && ws.readyState === 1 && ws.send(JSON.stringify(data));

function newToken() { token = random(); expires = Date.now() + TOKEN_LIFE; }

async function updateHost() {
  if (!host) return;
  const url = `http://${lanAddress()}:${PORT}/#t=${token}`;
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 440 });
  send(host, { type: 'state', qr, url, expires, agent: agent.available,
    connected: Boolean(phone), device: phone?.device, pending: pending?.device });
}

function disconnect() {
  session = null;
  send(phone, { type: 'revoked' });
  phone?.close();
  phone = null;
  newToken();
  updateHost();
}

function approvePhone(ws) {
  if (phone && phone !== ws) phone.close();
  phone = ws;
  send(ws, { type: 'paired', session, agent: agent.available });
  updateHost();
}

const app = express();
app.use((req, res, next) => {
  if (!isPrivate(req.socket.remoteAddress)) return res.sendStatus(403);
  res.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; connect-src 'self' ws:");
  res.set('X-Frame-Options', 'DENY');
  next();
});
app.use(express.static(path.join(__dirname, '..', 'public')));

const server = http.createServer(app);
const wss = new WebSocketServer({
  server, maxPayload: 4096,
  // Same-origin only, so other websites cannot open a socket to this server
  verifyClient: ({ req, origin }) => isPrivate(req.socket.remoteAddress) && origin === `http://${req.headers.host}`
});

wss.on('connection', (ws, req) => {
  const local = isLoopback(req.socket.remoteAddress) &&
    /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host);
  let count = 0, windowStart = Date.now();
  ws.alive = true;
  ws.device = /iPhone|iPad/.test(req.headers['user-agent']) ? 'Apple device' :
    /Android/.test(req.headers['user-agent']) ? 'Android phone' : 'Browser';
  ws.on('pong', () => { ws.alive = true; });

  ws.on('message', raw => {
    if (Date.now() - windowStart > 1000) { count = 0; windowStart = Date.now(); }
    if (++count > 150) return; // rate limit
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'host' && local) { host = ws; return updateHost(); }

    if (ws === host) {
      if (msg.type === 'approve' && pending) {
        const next = pending; pending = null;
        session = random(); newToken(); approvePhone(next);
      } else if (msg.type === 'reject' && pending) {
        send(pending, { type: 'rejected' }); pending.close(); pending = null; newToken(); updateHost();
      } else if (msg.type === 'disconnect') disconnect();
      return;
    }

    if (msg.type === 'hello') {
      if (session && msg.session === session) return approvePhone(ws);
      if (msg.token === token && Date.now() < expires && !pending) {
        pending = ws; send(ws, { type: 'waiting' }); return updateHost();
      }
      return send(ws, { type: 'invalid' });
    }

    if (ws !== phone) return; // commands only from the approved phone
    if (msg.type === 'disconnect') return disconnect();
    if (msg.type === 'cmd') {
      try {
        if (!agent.execute(msg)) send(ws, { type: 'failed' });
      } catch (err) {
        console.error('Command failed:', err.message);
        send(ws, { type: 'failed' });
      }
    }
  });

  ws.on('close', () => {
    if (ws === host) host = null;
    if (ws === pending) { pending = null; updateHost(); }
    if (ws === phone) { phone = null; updateHost(); }
  });
});

// Drop dead connections and renew expired tokens
setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.alive) return ws.terminate();
    ws.alive = false; ws.ping();
  });
  if (Date.now() >= expires) { newToken(); updateHost(); }
}, 10000);

newToken();
server.listen(PORT, '0.0.0.0', () => {
  console.log(`LocalDrop is running.\nOpen on this computer: http://localhost:${PORT}\nNetwork address: ${lanAddress()}:${PORT}`);
});
