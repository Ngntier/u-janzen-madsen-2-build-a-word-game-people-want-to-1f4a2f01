// Where every clickable thing sits, in the 1280x720 logical field. The renderer draws
// from these rects and the input handler hit-tests against them, so a button never
// drifts away from where it is drawn.

import { FIELD } from './config.js';

/** True when the point (x, y) falls inside rect. */
export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

// ---- On-screen keyboard: three rows of letter keys, plus ENTER and backspace. ----
const KEY_H = 64;
const KEY_GAP = 8;
const KEY_W = 92;
const KEYBOARD_TOP = 452;
const ROW_GAP = 12;

function buildRow(letters, y, keyWidth = KEY_W) {
  const total = letters.length * keyWidth + (letters.length - 1) * KEY_GAP;
  let x = (FIELD.width - total) / 2;
  return letters.map((letter) => {
    const key = { letter, x, y, w: keyWidth, h: KEY_H };
    x += keyWidth + KEY_GAP;
    return key;
  });
}

export const KEYBOARD_KEYS = [
  ...buildRow(['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'], KEYBOARD_TOP),
  ...buildRow(['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'], KEYBOARD_TOP + KEY_H + ROW_GAP),
  ...buildRow(['Z', 'X', 'C', 'V', 'B', 'N', 'M'], KEYBOARD_TOP + 2 * (KEY_H + ROW_GAP)),
];

/** The wide ENTER key to the right of the bottom letter row. */
export const KEY_ENTER = { letter: 'ENTER', x: 1072, y: KEYBOARD_TOP + 2 * (KEY_H + ROW_GAP), w: 148, h: KEY_H };

/** The wide backspace key to the left of the bottom letter row. */
export const KEY_BACKSPACE = { letter: 'DEL', x: 60, y: KEYBOARD_TOP + 2 * (KEY_H + ROW_GAP), w: 148, h: KEY_H };

// ---- Buttons (title, play and end screens share one centre column). ----
export const START_BUTTON = { x: 470, y: 548, w: 340, h: 64 };
export const RESTART_BUTTON = { x: 490, y: 556, w: 300, h: 64 };
export const HINT_BUTTON = { x: 330, y: 282, w: 210, h: 48 };
export const RESUME_BUTTON = { x: 490, y: 400, w: 300, h: 64 };

/** The letter key under a logical point, or null. */
export function keyAt(x, y) {
  for (const key of KEYBOARD_KEYS) if (inside(key, x, y)) return key;
  if (inside(KEY_ENTER, x, y)) return KEY_ENTER;
  if (inside(KEY_BACKSPACE, x, y)) return KEY_BACKSPACE;
  return null;
}
