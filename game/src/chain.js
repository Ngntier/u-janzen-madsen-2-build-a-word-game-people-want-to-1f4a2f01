// ECHO CHAIN's rules: the whole game state, with no drawing and no input in it.
// A round is 75 seconds. A category shows (ANIMALS, FOOD, PLACES or THINGS) and the
// player types words from it. Every word must start with the last letter of the word
// before it, so the chain echoes forward. The twist: a word that starts AND ends on the
// same letter is an ECHO — double points and +5 seconds. When no unused word starts with
// the required letter, the chain opens up: a FREE LETTER, any word in the category counts.

import {
  CATEGORIES_PER_ROUND,
  CATEGORY_SECONDS,
  ECHO_MULTIPLIER,
  ECHO_TIME_BONUS,
  HINTS_PER_ROUND,
  MAX_INPUT_LENGTH,
  MIN_WORD_LENGTH,
  POINTS_PER_LETTER,
  POINTS_PER_STREAK,
  ROUND_SECONDS,
} from './config.js';
import { CATEGORIES } from './words.js';

export const STATUS_IDLE = 'idle';
export const STATUS_PLAYING = 'playing';
export const STATUS_OVER = 'over';

export const FEEDBACK_GOOD = 'good';
export const FEEDBACK_ECHO = 'echo';
export const FEEDBACK_BAD = 'bad';
export const FEEDBACK_INFO = 'info';

/** A fresh round state: nothing played yet, the clock full, no category chosen. */
function freshState() {
  return {
    status: STATUS_IDLE,
    score: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: ROUND_SECONDS,
    categoryTimeLeft: CATEGORY_SECONDS,
    categoryIndex: 0,
    categories: [],
    requiredLetter: null,
    lastWord: '',
    input: '',
    feedback: { text: 'Type your first word — any word in the category.', kind: FEEDBACK_INFO },
    hintsLeft: HINTS_PER_ROUND,
    history: [],
    used: new Set(),
    wordsPlayed: 0,
    echoes: 0,
    longestWord: '',
  };
}

export function createChain(random) {
  const state = freshState();

  /** The category showing right now. */
  function currentCategory() {
    return state.categories[state.categoryIndex] ?? CATEGORIES[0];
  }

  /** Every word in the current category the player may still play. */
  function playableWords() {
    const list = currentCategory().words;
    return list.filter((word) => !state.used.has(word));
  }

  /** True when some unused word starts with `letter` (lowercase) in this category. */
  function hasWordStartingWith(letter) {
    return playableWords().some((word) => word.startsWith(letter));
  }

  /** After a word lands, work out what the next word must start with. */
  function nextRequiredLetter(word) {
    const letter = word[word.length - 1];
    return hasWordStartingWith(letter) ? letter.toUpperCase() : null;
  }

  /** A word is an echo when it starts and ends on the same letter. */
  function isEcho(word) {
    return word[0] === word[word.length - 1];
  }

  function setFeedback(text, kind) {
    state.feedback = { text, kind };
  }

  /** Start a round: pick three categories at random, reset the clock and the chain. */
  function startRound() {
    const fresh = freshState();
    Object.assign(state, fresh, {
      status: STATUS_PLAYING,
      categories: random.shuffle(CATEGORIES).slice(0, CATEGORIES_PER_ROUND),
    });
    setFeedback(`Category: ${currentCategory().name} — type any word to open the chain.`, FEEDBACK_INFO);
  }

  /** Advance the clock and rotate the category; end the round when time runs out. */
  function update(dt) {
    if (state.status !== STATUS_PLAYING) return;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    state.categoryTimeLeft -= dt;
    if (state.categoryTimeLeft <= 0 && state.categoryIndex < state.categories.length - 1) {
      state.categoryIndex += 1;
      state.categoryTimeLeft = CATEGORY_SECONDS;
      setFeedback(`New category: ${currentCategory().name} — the chain keeps its letter!`, FEEDBACK_INFO);
    }
    if (state.timeLeft <= 0) {
      state.status = STATUS_OVER;
      state.input = '';
    }
  }

  /** Check a typed word against the rules; on success it joins the chain and scores. */
  function submitWord(raw) {
    const word = raw.trim().toLowerCase();
    if (state.status !== STATUS_PLAYING) return false;
    if (word.length < MIN_WORD_LENGTH) {
      setFeedback(`Too short — words need at least ${MIN_WORD_LENGTH} letters.`, FEEDBACK_BAD);
      return false;
    }
    if (!currentCategory().words.includes(word)) {
      setFeedback(`"${word.toUpperCase()}" is not in ${currentCategory().name} — try another word.`, FEEDBACK_BAD);
      state.streak = 0;
      return false;
    }
    if (state.requiredLetter !== null && word[0] !== state.requiredLetter.toLowerCase()) {
      setFeedback(`Must start with ${state.requiredLetter} — the chain echoes the last letter.`, FEEDBACK_BAD);
      state.streak = 0;
      return false;
    }
    if (state.used.has(word)) {
      setFeedback(`"${word.toUpperCase()}" is already in your chain — find a fresh word.`, FEEDBACK_BAD);
      state.streak = 0;
      return false;
    }
    const echo = isEcho(word);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    // The streak bonus stops growing at a 10-word chain, so late words stay sane.
    const streakBonus = Math.min(state.streak, 10) * POINTS_PER_STREAK;
    let points = word.length * POINTS_PER_LETTER + streakBonus;
    if (echo) {
      points *= ECHO_MULTIPLIER;
      state.timeLeft = Math.min(ROUND_SECONDS, state.timeLeft + ECHO_TIME_BONUS);
      state.echoes += 1;
    }
    state.score += points;
    state.used.add(word);
    state.history.push({ word, points, echo });
    state.wordsPlayed += 1;
    if (word.length > state.longestWord.length) state.longestWord = word;
    state.lastWord = word;
    state.requiredLetter = nextRequiredLetter(word);
    state.input = '';
    if (echo) {
      setFeedback(`ECHO! "${word.toUpperCase()}" +${points} — double points, +${ECHO_TIME_BONUS}s!`, FEEDBACK_ECHO);
    } else if (state.requiredLetter === null) {
      setFeedback(`"${word.toUpperCase()}" +${points} — dead end! FREE LETTER: any word counts.`, FEEDBACK_GOOD);
    } else {
      setFeedback(`"${word.toUpperCase()}" +${points} — next word starts with ${state.requiredLetter}.`, FEEDBACK_GOOD);
    }
    return true;
  }

  /** Name one valid word for the next letter, spending a hint. */
  function useHint() {
    if (state.status !== STATUS_PLAYING) return null;
    if (state.hintsLeft <= 0) {
      setFeedback('No hints left — trust your vocabulary!', FEEDBACK_BAD);
      return null;
    }
    const candidates = playableWords().filter(
      (word) => state.requiredLetter === null || word.startsWith(state.requiredLetter.toLowerCase()),
    );
    if (candidates.length === 0) return null;
    state.hintsLeft -= 1;
    const hint = candidates[random.int(candidates.length)];
    setFeedback(`Hint: try "${hint.toUpperCase()}" — type it and press ENTER.`, FEEDBACK_INFO);
    return hint;
  }

  /** The autopilot's pick: an echo word first (they pay best), else the first valid word. */
  function pickWord() {
    const candidates = playableWords().filter(
      (word) => state.requiredLetter === null || word.startsWith(state.requiredLetter.toLowerCase()),
    );
    return candidates.find((word) => isEcho(word)) ?? candidates[0] ?? null;
  }

  /** Type one letter into the input box (keyboard or on-screen key). */
  function typeLetter(letter) {
    if (state.status !== STATUS_PLAYING) return;
    if (state.input.length < MAX_INPUT_LENGTH) state.input += letter.toLowerCase();
  }

  function backspace() {
    state.input = state.input.slice(0, -1);
  }

  return {
    state,
    currentCategory,
    startRound,
    update,
    submitWord,
    useHint,
    pickWord,
    typeLetter,
    backspace,
  };
}
