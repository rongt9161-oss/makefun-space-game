// Input. One job: turn keyboard and mouse into the few actions the ship understands.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';

const KEYS = {
  ArrowUp: 'thrust', KeyW: 'thrust',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'brake', KeyS: 'brake',
  KeyE: 'scan', Space: 'brake',
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE, Escape: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas, onClick) {
  const held = new Set();
  const pressed = new Set();
  function down(event) {
    const action = KEYS[event.code];
    if (!action) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  }
  function up(event) {
    const action = KEYS[event.code];
    if (action) held.delete(action);
  }
  function blur() { held.clear(); }
  function click(event) {
    const rect = canvas.getBoundingClientRect();
    onClick(event.clientX - rect.left, event.clientY - rect.top);
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  canvas.addEventListener('click', click);
  return {
    read() {
      return {
        thrust: held.has('thrust'),
        brake: held.has('brake'),
        turn: (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0),
        scan: held.has('scan'),
      };
    },
    consume(action) {
      const hit = pressed.has(action);
      if (hit) pressed.delete(action);
      return hit;
    },
  };
}
