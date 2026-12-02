// Keyboard and mouse input, as a queue of events the loop consumes each frame.
// Keyboard: type A–Z, ENTER plays the word, BACKSPACE fixes it, TAB asks for a
// hint, ESC pauses, SPACE confirms on the title and end screens. Mouse: tap the
// on-screen letter keys, ENTER and backspace, or the START / HINT / PLAY AGAIN
// buttons.

import { FIELD } from './config.js';
import {
  HINT_BUTTON,
  KEY_BACKSPACE,
  KEY_ENTER,
  RESTART_BUTTON,
  RESUME_BUTTON,
  START_BUTTON,
  inside,
  keyAt,
} from './layout.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export const EVENT_LETTER = 'letter';
export const EVENT_ENTER = 'enter';
export const EVENT_BACKSPACE = 'backspace';
export const EVENT_HINT = 'hint';
export const EVENT_START = 'start';
export const EVENT_RESTART = 'restart';
export const EVENT_PAUSE = 'pause';
export const EVENT_RESUME = 'resume';

export function createInput(canvas, getScreen) {
  const events = [];

  function push(event) {
    events.push(event);
  }

  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    // Escape pauses and Tab asks for a hint: neither is a letter, so they never
    // collide with typing a word (H and P are letters, and stay letters).
    if (key === 'Escape') {
      push({ type: EVENT_PAUSE });
    } else if (key === 'Tab') {
      push({ type: EVENT_HINT });
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      push({ type: EVENT_LETTER, letter: key.toUpperCase() });
      event.preventDefault();
    } else if (key === 'Enter') {
      push({ type: EVENT_ENTER });
      event.preventDefault();
    } else if (key === 'Backspace') {
      push({ type: EVENT_BACKSPACE });
      event.preventDefault();
    } else if (key === ' ') {
      push({ type: EVENT_ENTER });
      event.preventDefault();
    }
  }

  /** Canvas pixels to logical field coordinates (the canvas scales to the window). */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function onPointerDown(event) {
    const point = toLogical(event.clientX, event.clientY);
    const screen = getScreen();
    // Only the buttons of the current screen are live: START and PLAY AGAIN sit
    // over the same keyboard rows, so testing both at once would send the wrong
    // one. The keyboard only answers on the play screen.
    if (screen === SCREEN_TITLE && inside(START_BUTTON, point.x, point.y)) {
      push({ type: EVENT_START });
    } else if (screen === SCREEN_OVER && inside(RESTART_BUTTON, point.x, point.y)) {
      push({ type: EVENT_RESTART });
    } else if (screen === SCREEN_PAUSED && inside(RESUME_BUTTON, point.x, point.y)) {
      push({ type: EVENT_RESUME });
    } else if (screen === SCREEN_PLAY) {
      if (inside(HINT_BUTTON, point.x, point.y)) push({ type: EVENT_HINT });
      else {
        const key = keyAt(point.x, point.y);
        if (key !== null) {
          if (key === KEY_ENTER) push({ type: EVENT_ENTER });
          else if (key === KEY_BACKSPACE) push({ type: EVENT_BACKSPACE });
          else push({ type: EVENT_LETTER, letter: key.letter });
        }
      }
    }
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Take every queued event, in order, and clear the queue. */
    takeEvents() {
      return events.splice(0, events.length);
    },
  };
}
