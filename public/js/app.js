// localhost shows the dashboard; any other address shows the phone remote
const isDesktop = ['localhost', '127.0.0.1'].includes(location.hostname);

if (isDesktop) startDesktop(); else startPhone();

function startDesktop() {
  $('desktop').hidden = false;
  let expires = 0;
  connect(() => send({ type: 'host' }), state => {
    if (state.type !== 'state') return;
    expires = state.expires;
    $('qr').src = state.qr;
    $('url').textContent = state.url;
    setStatus(state.connected ? 'Phone connected' : 'Waiting for phone', state.connected);
    $('device').textContent = state.connected ? state.device : 'No phone connected';
    $('hostDisconnect').disabled = !state.connected;
    $('request').hidden = !state.pending;
    $('requester').textContent = state.pending || '';
    $('agentWarning').hidden = state.agent;
  });
  $('approve').onclick = () => send({ type: 'approve' });
  $('reject').onclick = () => send({ type: 'reject' });
  $('hostDisconnect').onclick = () => send({ type: 'disconnect' });
  setInterval(() => {
    const s = Math.max(0, Math.round((expires - Date.now()) / 1000));
    $('expiry').textContent = `New code in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);
}

function startPhone() {
  $('mobile').hidden = false;
  const token = new URLSearchParams(location.hash.slice(1)).get('t');
  // A new QR scan on an already open page only changes the hash
  window.addEventListener('hashchange', () => location.reload());
  setupTouchpad($('pad'));
  setupRemote();

  const show = (message, status) => {
    $('controls').hidden = true;
    $('notice').hidden = false;
    $('notice').textContent = message;
    setStatus(status);
  };

  connect(
    () => send({ type: 'hello', token, session: sessionStorage.getItem('session') }),
    msg => {
      if (msg.type === 'paired') {
        sessionStorage.setItem('session', msg.session);
        history.replaceState(null, '', location.pathname);
        $('notice').hidden = msg.agent;
        $('notice').textContent = 'The computer cannot run commands. Check the server terminal.';
        $('controls').hidden = false;
        setStatus('Connected', true);
      } else if (msg.type === 'waiting') show('Click Allow on your computer.', 'Waiting for approval');
      else if (msg.type === 'failed') {
        $('notice').hidden = false;
        $('notice').textContent = 'That command failed on the computer.';
      } else {
        sessionStorage.removeItem('session');
        show('Not connected. Scan the current QR code on your computer.', 'Disconnected');
      }
    }
  );
  $('phoneDisconnect').onclick = () => send({ type: 'disconnect' });
}
