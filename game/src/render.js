// Every pixel of ECHO CHAIN: the title screen with its how-to-play panel, the play
// screen (score, clock, category, chain, input, on-screen keyboard), the pause overlay
// and the end screen. One fixed 1280x720 logical field, scaled to the canvas.

import {
  FIELD,
  FONT,
  HISTORY_SHOWN,
  PALETTE,
  ROUND_SECONDS,
} from './config.js';
import {
  HINT_BUTTON,
  KEYBOARD_KEYS,
  KEY_BACKSPACE,
  KEY_ENTER,
  RESTART_BUTTON,
  RESUME_BUTTON,
  START_BUTTON,
} from './layout.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Letters that drift down the title screen behind the panel (decoration only). */
const DECOR_LETTERS = 'ECHOCHAINWORDPLAY';
const DECOR_COUNT = 26;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let shakeUntil = 0;
  let lastFeedback = '';

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function box(x, y, w, h, radius, fill, edge) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function text(value, x, y, size, color, weight = 700, align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function wrapped(lines, x, y, size, color, lineHeight) {
    lines.forEach((line, index) => text(line, x, y + index * lineHeight, size, color, 600));
  }

  function button(rect, label, fill, color, size = 26) {
    box(rect.x, rect.y, rect.w, rect.h, 12, fill, null);
    text(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + size * 0.36, size, color, 800, 'center');
  }

  function drawBackdrop(now) {
    ctx.fillStyle = PALETTE.backdropDeep;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (let index = 0; index < DECOR_COUNT; index += 1) {
      const column = (index * 97) % FIELD.width;
      const speed = 14 + ((index * 37) % 26);
      const y = ((now / 1000) * speed + index * 173) % (FIELD.height + 80) - 40;
      const letter = DECOR_LETTERS[index % DECOR_LETTERS.length];
      text(letter, column, y, 44, index % 3 === 0 ? '#241d4d' : '#1d1740', 800);
    }
  }

  function drawTitle(state, best) {
    drawBackdrop(performance.now());
    text('ECHO CHAIN', FIELD.width / 2, 118, 96, PALETTE.sun, 900, 'center');
    text('The word game that talks back — every word echoes into the next.', FIELD.width / 2, 158, 24, PALETTE.ink, 600, 'center');

    box(240, 188, 800, 330, 16, PALETTE.panel, PALETTE.panelEdge);
    text('HOW TO PLAY', 280, 230, 26, PALETTE.sun, 800);
    wrapped(
      [
        '1.  Type a word from the category on screen.',
        '2.  It must START with the last letter of the last word.',
        '3.  Chain words to build your streak — longer chains pay more.',
        '4.  The category changes every 25 seconds. The chain keeps its letter.',
        '5.  Stuck on a dead-end letter? FREE LETTER — any word counts.',
      ],
      280,
      268,
      21,
      PALETTE.ink,
      34,
    );
    box(280, 420, 720, 84, 12, '#3a2f0a', PALETTE.sun);
    text('★ THE TWIST — ECHO!', 300, 448, 21, PALETTE.sun, 800);
    text('A word that starts AND ends on the same letter scores DOUBLE', 300, 474, 19, PALETTE.sun, 700);
    text('points and adds +5 seconds to the clock.', 300, 498, 19, PALETTE.sun, 700);

    button(START_BUTTON, '▶  START — 75 SECONDS', PALETTE.mint, '#0f0b24', 24);
    text('Keyboard: type letters • ENTER plays the word • TAB hint • ESC pause   •   Mouse: tap the keys', FIELD.width / 2, 656, 18, PALETTE.muted, 600, 'center');
    if (best > 0) text(`BEST SCORE: ${best}`, FIELD.width / 2, 690, 18, PALETTE.sky, 800, 'center');
  }

  function drawHeader(state, best) {
    text('SCORE', 40, 30, 16, PALETTE.muted, 800);
    text(String(state.score), 40, 62, 34, PALETTE.ink, 900);
    text(`BEST ${best}`, 170, 30, 16, PALETTE.faint, 700);
    const barX = 440;
    const barW = 400;
    const fraction = Math.max(0, state.timeLeft / ROUND_SECONDS);
    box(barX, 22, barW, 26, 13, PALETTE.panel, PALETTE.panelEdge);
    box(barX, 22, barW * fraction, 26, 13, fraction > 0.25 ? PALETTE.mint : PALETTE.coral, null);
    text(`${Math.ceil(state.timeLeft)}s`, barX + barW / 2, 41, 16, PALETTE.ink, 800, 'center');
    text('STREAK', 1100, 30, 16, PALETTE.muted, 800, 'right');
    text(`×${state.streak}`, 1100, 62, 34, state.streak >= 3 ? PALETTE.sun : PALETTE.ink, 900, 'right');
    text(`HINTS ${state.hintsLeft}`, 1240, 30, 16, PALETTE.faint, 700, 'right');
  }

  function drawCategory(state) {
    const category = state.categories[state.categoryIndex];
    const name = category ? category.name : '—';
    const next = state.categories[state.categoryIndex + 1];
    box(40, 76, 1200, 44, 10, PALETTE.panel, PALETTE.panelEdge);
    text(`CATEGORY: ${name}`, 60, 106, 24, PALETTE.sun, 800);
    const nextText = next ? `next: ${next.name} in ${Math.ceil(state.categoryTimeLeft)}s` : 'last category — finish the chain!';
    text(nextText, 1220, 106, 18, PALETTE.muted, 600, 'right');
  }

  function drawChainPanel(state) {
    box(40, 134, 260, 300, 14, PALETTE.panel, PALETTE.panelEdge);
    text('LAST WORD', 60, 164, 16, PALETTE.muted, 800);
    text(state.lastWord ? state.lastWord.toUpperCase() : '—', 60, 200, 30, PALETTE.ink, 900);
    text('NEXT LETTER', 60, 246, 16, PALETTE.muted, 800);
    box(90, 262, 120, 120, 16, PALETTE.tile, PALETTE.sun);
    if (state.requiredLetter === null) {
      text('★', 150, 322, 56, PALETTE.sun, 900, 'center');
      text('FREE LETTER!', 170, 408, 20, PALETTE.sun, 800, 'center');
      text('any word counts', 170, 430, 15, PALETTE.muted, 600, 'center');
    } else {
      text(state.requiredLetter, 150, 346, 84, PALETTE.ink, 900, 'center');
      text('your word must', 170, 408, 15, PALETTE.muted, 600, 'center');
      text(`start with ${state.requiredLetter}`, 170, 430, 15, PALETTE.muted, 600, 'center');
    }
  }

  function drawInput(state, now) {
    const bad = state.feedback.kind === 'bad';
    if (state.feedback.text !== lastFeedback) {
      lastFeedback = state.feedback.text;
      if (bad) shakeUntil = now + 300;
    }
    const shake = now < shakeUntil ? Math.sin(now / 28) * 5 : 0;
    box(330 + shake, 150, 620, 64, 12, PALETTE.tile, bad ? PALETTE.coral : PALETTE.tileEdge);
    const shown = state.input.toUpperCase();
    const caret = state.status === 'playing' && Math.floor(now / 500) % 2 === 0 ? '▏' : '';
    text(shown + caret || 'Type a word…', 350 + shake, 194, 40, shown ? PALETTE.ink : PALETTE.faint, 800);
    text('ENTER plays it', 934, 194, 15, PALETTE.faint, 600, 'right');
    const feedbackColor =
      state.feedback.kind === 'good' ? PALETTE.mint : state.feedback.kind === 'echo' ? PALETTE.sun : state.feedback.kind === 'bad' ? PALETTE.coral : PALETTE.muted;
    text(state.feedback.text, 330 + shake, 250, 21, feedbackColor, 700);
    button(HINT_BUTTON, `💡 HINT (${state.hintsLeft} left)`, PALETTE.panel, state.hintsLeft > 0 ? PALETTE.sky : PALETTE.faint, 18);
  }

  function drawHistory(state) {
    box(980, 134, 260, 300, 14, PALETTE.panel, PALETTE.panelEdge);
    text('CHAIN SO FAR', 1000, 164, 16, PALETTE.muted, 800);
    const shown = state.history.slice(-HISTORY_SHOWN);
    shown.forEach((entry, index) => {
      const y = 198 + index * 38;
      text(`${state.history.length - shown.length + index + 1}.`, 1000, y, 20, PALETTE.faint, 700);
      text(entry.word.toUpperCase(), 1040, y, 20, PALETTE.ink, 800);
      text(`+${entry.points}${entry.echo ? ' ★ECHO' : ''}`, 1220, y, 18, entry.echo ? PALETTE.sun : PALETTE.mint, 800, 'right');
    });
    if (state.history.length === 0) text('No words yet —', 1000, 198, 20, PALETTE.faint, 600);
    if (state.history.length === 0) text('open the chain!', 1000, 226, 20, PALETTE.faint, 600);
    text(`${state.wordsPlayed} words  •  best streak ×${state.bestStreak}`, 1000, 412, 16, PALETTE.muted, 600);
  }

  function drawKeyboard(state) {
    for (const key of KEYBOARD_KEYS) {
      const used = state.requiredLetter !== null && key.letter !== state.requiredLetter && state.status === 'playing';
      box(key.x, key.y, key.w, key.h, 10, used ? '#1d1740' : PALETTE.tile, PALETTE.tileEdge);
      text(key.letter, key.x + key.w / 2, key.y + key.h / 2 + 12, 26, used ? PALETTE.faint : PALETTE.ink, 800, 'center');
    }
    box(KEY_ENTER.x, KEY_ENTER.y, KEY_ENTER.w, KEY_ENTER.h, 10, PALETTE.mint, null);
    text('ENTER', KEY_ENTER.x + KEY_ENTER.w / 2, KEY_ENTER.y + KEY_ENTER.h / 2 + 9, 20, '#0f0b24', 800, 'center');
    box(KEY_BACKSPACE.x, KEY_BACKSPACE.y, KEY_BACKSPACE.w, KEY_BACKSPACE.h, 10, PALETTE.panel, PALETTE.panelEdge);
    text('DEL', KEY_BACKSPACE.x + KEY_BACKSPACE.w / 2, KEY_BACKSPACE.y + KEY_BACKSPACE.h / 2 + 8, 20, PALETTE.ink, 800, 'center');
    text('Type or tap the letters • ENTER plays the word • TAB hint • ESC pause', FIELD.width / 2, 700, 16, PALETTE.faint, 600, 'center');
  }

  function drawPlay(state, best, now) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawHeader(state, best);
    drawCategory(state);
    drawChainPanel(state);
    drawInput(state, now);
    drawHistory(state);
    drawKeyboard(state);
  }

  function drawPaused(state, best, now) {
    drawPlay(state, best, now);
    ctx.fillStyle = 'rgba(15, 11, 36, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, 300, 72, PALETTE.ink, 900, 'center');
    text('Take a breath — the clock is stopped.', FIELD.width / 2, 348, 22, PALETTE.muted, 600, 'center');
    button(RESUME_BUTTON, '▶  RESUME', PALETTE.mint, '#0f0b24', 26);
  }

  function drawOver(state, best, isNewBest) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text("TIME'S UP!", FIELD.width / 2, 130, 84, PALETTE.sun, 900, 'center');
    text('FINAL SCORE', FIELD.width / 2, 190, 22, PALETTE.muted, 800, 'center');
    text(String(state.score), FIELD.width / 2, 290, 110, PALETTE.ink, 900, 'center');
    if (isNewBest) {
      box(520, 316, 240, 44, 22, PALETTE.sun, null);
      text('★ NEW BEST! ★', FIELD.width / 2, 346, 22, '#0f0b24', 900, 'center');
    }
    box(290, 392, 700, 96, 14, PALETTE.panel, PALETTE.panelEdge);
    const stats = [
      [`${state.wordsPlayed}`, 'WORDS'],
      [`×${state.bestStreak}`, 'BEST STREAK'],
      [`${state.echoes}`, 'ECHOES'],
      [state.longestWord ? state.longestWord.toUpperCase() : '—', 'LONGEST WORD'],
    ];
    stats.forEach(([value, label], index) => {
      const x = 350 + index * 175;
      text(value, x, 436, value.length > 8 ? 18 : 30, PALETTE.ink, 900, 'center');
      text(label, x, 466, 14, PALETTE.muted, 700, 'center');
    });
    button(RESTART_BUTTON, '↻  PLAY AGAIN', PALETTE.mint, '#0f0b24', 26);
    text('Press SPACE or click PLAY AGAIN — same categories, new shuffle.', FIELD.width / 2, 660, 18, PALETTE.muted, 600, 'center');
  }

  window.addEventListener('resize', resize);
  resize();

  return {
    /** Paint the current screen. `now` is performance.now() for the caret and shake. */
    draw(state, screen, best, now, isNewBest = false) {
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PLAY) drawPlay(state, best, now);
      else if (screen === SCREEN_PAUSED) drawPaused(state, best, now);
      else drawOver(state, best, isNewBest);
    },
  };
}
