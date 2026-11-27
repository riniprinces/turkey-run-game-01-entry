// Keyboard and mouse (and touch) input, read as a held direction plus one-shot actions.
// Space / ArrowUp / W / click = jump; ArrowDown / S = slide or hide; P / Escape = pause;
// M = mute. A click on the canvas also confirms menus, so the whole game plays by mouse.
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas) {
  let queued = 0;
  let slideHeld = false;
  let pointerX = 0;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        press(ACTION_JUMP | ACTION_CONFIRM);
        event.preventDefault();
        break;
      case 'ArrowDown':
      case 'KeyS':
        press(ACTION_SLIDE);
        slideHeld = true;
        event.preventDefault();
        break;
      case 'KeyP':
      case 'Escape':
        press(ACTION_PAUSE);
        break;
      case 'KeyM':
        press(ACTION_MUTE);
        break;
      case 'Enter':
        press(ACTION_CONFIRM);
        break;
      default:
        break;
    }
  }

  function onKeyUp(event) {
    if (event.code === 'ArrowDown' || event.code === 'KeyS') slideHeld = false;
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) * (canvas.width / rect.width);
    press(ACTION_JUMP | ACTION_CONFIRM);
    event.preventDefault();
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) * (canvas.width / rect.width);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);

  return {
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    slideHeld() {
      return slideHeld;
    },
    pointerX() {
      return pointerX;
    },
  };
}
