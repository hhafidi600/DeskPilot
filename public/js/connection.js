// WebSocket connection that reconnects automatically
const $ = id => document.getElementById(id);
let socket;

function setStatus(text, on = false) {
  $('status').textContent = text;
  $('status').classList.toggle('on', on);
}

function send(data) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
}

function connect(onOpen, onMessage) {
  socket = new WebSocket(`ws://${location.host}`);
  socket.onopen = onOpen;
  socket.onmessage = e => onMessage(JSON.parse(e.data));
  socket.onclose = () => {
    setStatus('Server unreachable');
    if ($('controls')) $('controls').hidden = true;
    setTimeout(() => connect(onOpen, onMessage), 2000);
  };
}
