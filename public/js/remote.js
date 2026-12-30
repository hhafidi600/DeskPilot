// One finger moves, tap clicks. Two fingers scroll, two-finger tap right-clicks.
function setupTouchpad(pad) {
  let last, travel, fingers, started, dx = 0, dy = 0, scroll = 0, queued = false;

  const center = t => ({ x: t[0].clientX, y: t[0].clientY });

  // Send at most one update every 16 ms to avoid flooding the network
  function flush() {
    if (dx || dy) send({ type: 'cmd', action: 'move', dx, dy });
    if (scroll) send({ type: 'cmd', action: 'scroll', dy: scroll });
    dx = dy = scroll = 0;
    queued = false;
  }

  pad.addEventListener('touchstart', e => {
    e.preventDefault();
    if (e.touches.length === 1) { travel = 0; fingers = 1; started = Date.now(); }
    fingers = Math.max(fingers, e.touches.length);
    last = center(e.touches);
  }, { passive: false });

  pad.addEventListener('touchmove', e => {
    e.preventDefault();
    const now = center(e.touches);
    const mx = now.x - last.x, my = now.y - last.y;
    last = now;
    travel += Math.abs(mx) + Math.abs(my);
    if (fingers > 1) scroll += my * 4;
    else { dx += mx * 1.6; dy += my * 1.6; }
    if (!queued) { queued = true; setTimeout(flush, 16); }
  }, { passive: false });

  pad.addEventListener('touchend', e => {
    e.preventDefault();
    if (e.touches.length) { last = center(e.touches); return; }
    if (travel < 8 && Date.now() - started < 300) {
      send({ type: 'cmd', action: 'click', button: fingers > 1 ? 'right' : 'left' });
    }
  }, { passive: false });
}
