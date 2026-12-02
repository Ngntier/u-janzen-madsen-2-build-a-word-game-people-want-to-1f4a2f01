// Every tuning number and colour for ECHO CHAIN, in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One round lasts this long, in seconds. */
export const ROUND_SECONDS = 75;

/** Each category stays up this long before the next one takes over. */
export const CATEGORY_SECONDS = 25;

/** How many categories a round cycles through (drawn at random, no repeats). */
export const CATEGORIES_PER_ROUND = 3;

/** Points per letter of a played word, plus a streak bonus per word in the chain. */
export const POINTS_PER_LETTER = 10;
export const POINTS_PER_STREAK = 5;

/** An echo word (starts and ends on the same letter) multiplies its points by this. */
export const ECHO_MULTIPLIER = 2;

/** Seconds an echo word adds back to the clock. */
export const ECHO_TIME_BONUS = 5;

/** The shortest word the game accepts. */
export const MIN_WORD_LENGTH = 3;

/** The longest word the input box holds. */
export const MAX_INPUT_LENGTH = 15;

/** Hints a player gets per round; a hint names one valid word for the next letter. */
export const HINTS_PER_ROUND = 3;

/** How many chained words the history panel shows. */
export const HISTORY_SHOWN = 6;

export const PALETTE = {
  backdrop: '#171233',
  backdropDeep: '#0f0b24',
  panel: '#241d4d',
  panelEdge: '#3a2f7d',
  tile: '#2e2566',
  tileEdge: '#4a3d99',
  ink: '#ffffff',
  muted: '#b9b3e6',
  faint: '#7d76b3',
  sun: '#ffd23f',
  coral: '#ff5d73',
  mint: '#3ddc97',
  sky: '#4fc3f7',
  violet: '#b388ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'echo-chain.best';
