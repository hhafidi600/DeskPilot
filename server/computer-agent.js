// Desktop agent: the only file that touches the mouse and keyboard.
// Every command is checked against a fixed list. Nothing is ever run in a shell.
let robot = null;
try {
  robot = require('@jitsi/robotjs');
  robot.setMouseDelay(0);
  robot.setKeyboardDelay(5);
} catch (err) {
  console.warn('Mouse/keyboard library failed to load:', err.message);
}

const KEYS = new Set(['enter', 'backspace', 'tab', 'escape', 'space', 'up', 'down', 'left', 'right']);
const MEDIA = { playpause: 'audio_play', next: 'audio_next', prev: 'audio_prev',
  volup: 'audio_vol_up', voldown: 'audio_vol_down', mute: 'audio_mute' };
const SLIDES = { next: ['right'], prev: ['left'], start: ['f5'], end: ['escape'] };

const num = (v, max) => Number.isFinite(v) ? Math.round(Math.max(-max, Math.min(max, v))) : 0;
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function execute(cmd) {
  if (!robot) return false;
  switch (cmd.action) {
    case 'move': {
      const p = robot.getMousePos();
      robot.moveMouse(p.x + num(cmd.dx, 300), p.y + num(cmd.dy, 300));
      return true;
    }
    case 'click':
      if (!['left', 'right'].includes(cmd.button)) return false;
      robot.mouseClick(cmd.button);
      return true;
    case 'scroll':
      robot.scrollMouse(0, num(cmd.dy, 600));
      return true;
    case 'key':
      if (!KEYS.has(cmd.key)) return false;
      robot.keyTap(cmd.key);
      return true;
    case 'text': {
      if (typeof cmd.text !== 'string') return false;
      const text = cmd.text.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 500);
      if (text) robot.typeString(text);
      return true;
    }
    case 'media':
      if (!own(MEDIA, cmd.name)) return false;
      robot.keyTap(MEDIA[cmd.name]);
      return true;
    case 'slide':
      if (!own(SLIDES, cmd.name)) return false;
      robot.keyTap(...SLIDES[cmd.name]);
      return true;
    default:
      return false;
  }
}

module.exports = { execute, available: Boolean(robot) };
