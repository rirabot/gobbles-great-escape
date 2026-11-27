// Keyboard and pointer input. Held keys give jump/slide wishes; one-shot
// presses (start, restart, pause) are queued as bit flags and taken once by
// the loop, so a press between two frames is never lost or counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let jumpHeld = false;
  let slideHeld = false;
  let actions = 0;
  let jumpQueued = false;
  let slideQueued = false;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      jumpHeld = true;
      if (!event.repeat) {
        jumpQueued = true;
        actions |= ACTION_CONFIRM;
      }
    } else if (SLIDE.has(event.code)) {
      slideHeld = true;
      if (!event.repeat) slideQueued = true;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (JUMP.has(event.code)) jumpHeld = false;
    else if (SLIDE.has(event.code)) slideHeld = false;
  });
  window.addEventListener('blur', () => {
    jumpHeld = false;
    slideHeld = false;
  });
  target.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    jumpQueued = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** This step's wishes: jump, slide, or neither. */
    takeStep() {
      const step = { jump: jumpQueued || jumpHeld, slide: slideQueued || slideHeld };
      jumpQueued = false;
      slideQueued = false;
      return step;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
