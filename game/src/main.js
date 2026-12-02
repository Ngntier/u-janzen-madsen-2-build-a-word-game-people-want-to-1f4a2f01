// Boot and the one loop: input events are consumed every frame, the chain advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the category shuffle and hints. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { STATUS_OVER, createChain } from './chain.js';
import {
  EVENT_BACKSPACE,
  EVENT_ENTER,
  EVENT_HINT,
  EVENT_LETTER,
  EVENT_PAUSE,
  EVENT_RESTART,
  EVENT_RESUME,
  EVENT_START,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const chain = createChain(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, chain);
  let painted = 0;
  function paint() {
    renderer.draw(chain.state, scene.screen, scene.best, performance.now(), scene.screen === SCREEN_OVER);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  const input = createInput(canvas, () => screen);
  let best = readBest();
  let isNewBest = false;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    chain.startRound();
    accumulator = 0;
    isNewBest = false;
    screen = SCREEN_PLAY;
    announce(`Playing. Category ${chain.currentCategory().name}. 75 seconds.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    isNewBest = chain.state.score > best && chain.state.score > 0;
    if (chain.state.score > best) {
      best = chain.state.score;
      saveBest(best);
    }
    announce(`Time's up. Final score ${chain.state.score}. Best ${best}.`);
  }

  function handleEvents() {
    for (const event of input.takeEvents()) {
      if (event.type === EVENT_START && screen === SCREEN_TITLE) startGame();
      else if (event.type === EVENT_RESTART && screen === SCREEN_OVER) startGame();
      else if (event.type === EVENT_RESUME && screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else if (event.type === EVENT_ENTER && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
        startGame();
      } else if (event.type === EVENT_ENTER && screen === SCREEN_PLAY) {
        chain.submitWord(chain.state.input);
      } else if (event.type === EVENT_LETTER && screen === SCREEN_PLAY) {
        chain.typeLetter(event.letter);
      } else if (event.type === EVENT_BACKSPACE && screen === SCREEN_PLAY) {
        chain.backspace();
      } else if (event.type === EVENT_HINT && screen === SCREEN_PLAY) {
        chain.useHint();
      } else if (event.type === EVENT_PAUSE && screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (event.type === EVENT_PAUSE && screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleEvents();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        chain.update(STEP);
        accumulator -= STEP;
        if (chain.state.status === STATUS_OVER) endGame();
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(chain.state, screen, best, now, isNewBest);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Echo Chain. Press Space or click Start to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
