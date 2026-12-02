// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh round for a fixed number of steps, steered by the game's own
// autopilot (the chain's pickWord: an echo word first, else the first valid word), so
// the frame is what a short game really looks like and the same seed always gives the
// same frame.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Simulated seconds of play the mid-round scene shows. */
const PLAY_SECONDS = 32;

/** How often, in simulated seconds, the autopilot plays a word mid-round. */
const PLAY_EVERY_SECONDS = 1.6;

/** How often, in simulated seconds, the autopilot plays a word in the end scene. */
const END_EVERY_SECONDS = 3.0;

/** The longest a round can run in the end scene, in simulated seconds. */
const END_LIMIT_SECONDS = 180;

const SAMPLE = STEP;

/** Run the chain forward, letting the autopilot play a word every `everySeconds`. */
function autoplay(chain, seconds, everySeconds) {
  let sincePlay = 0;
  for (let elapsed = 0; elapsed < seconds; elapsed += SAMPLE) {
    chain.update(SAMPLE);
    sincePlay += SAMPLE;
    if (sincePlay >= everySeconds && chain.state.status === 'playing') {
      sincePlay = 0;
      const word = chain.pickWord();
      if (word !== null) chain.submitWord(word);
    }
    if (chain.state.status === 'over') break;
  }
}

/**
 * Set the chain to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, chain) {
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  chain.startRound();
  if (name === 'play') {
    autoplay(chain, PLAY_SECONDS, PLAY_EVERY_SECONDS);
    // Leave a real next word half-typed, so the frame shows the input in use.
    const next = chain.pickWord();
    if (next !== null) {
      for (const letter of next) chain.typeLetter(letter);
    }
    return { screen: SCREEN_PLAY, best: chain.state.score };
  }
  autoplay(chain, END_LIMIT_SECONDS, END_EVERY_SECONDS);
  return { screen: SCREEN_OVER, best: chain.state.score };
}
