// Buttons for clicks, media, slides, keyboard and tab navigation
function setupRemote() {
  const bind = (attr, build) => document.querySelectorAll(`[data-${attr}]`).forEach(button => {
    button.addEventListener('click', () => {
      send({ type: 'cmd', ...build(button.dataset[attr]) });
      navigator.vibrate?.(10);
    });
  });
  bind('click', button => ({ action: 'click', button }));
  bind('media', name => ({ action: 'media', name }));
  bind('slide', name => ({ action: 'slide', name }));
  bind('key', key => ({ action: 'key', key }));

  $('sendText').addEventListener('click', () => {
    if (!$('text').value) return;
    send({ type: 'cmd', action: 'text', text: $('text').value.replace(/\n/g, ' ') });
    $('text').value = '';
  });

  document.querySelectorAll('[data-go]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach(s => { s.hidden = s.dataset.tab !== button.dataset.go; });
    document.querySelectorAll('[data-go]').forEach(b => b.removeAttribute('aria-current'));
    button.setAttribute('aria-current', 'page');
  }));
}
