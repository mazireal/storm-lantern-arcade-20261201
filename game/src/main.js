// Storm Lantern entry point: the screen state machine, the fixed-step loop, and instant restart.
import { ARENA, STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createFx } from './fx.js';
import { makeRandom } from './random.js';
import { createWorld, EVENT_GAME_OVER, EVENT_WAVE_CLEAR } from './world.js';
import { SCREEN_DRAFT, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawDraft, drawGameOver, drawPlay, drawTitle } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = ARENA.width;
canvas.height = ARENA.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);
const random = makeRandom(seed);
const world = createWorld(random);
const fx = createFx();
const audio = createAudio();
const input = createInput(canvas);

let highScore = Number(window.localStorage.getItem('storm-lantern-high') || 0);
let screen = SCREEN_TITLE;
let titleTime = 0;

function announce(text) {
  status.textContent = text;
}

function startRun() {
  world.reset();
  fx.clear();
  world.startWave();
  screen = SCREEN_PLAY;
  fx.showCallout('WAVE 1', 'KEEP THE LIGHT ALIVE', 1.6);
  announce('Wave 1. Shoot the storm creatures, dodge their touch.');
}

function handleEvents(events) {
  for (const event of events) {
    if (event.type === 'shoot') audio.shoot();
    if (event.type === 'hit') audio.hit();
    if (event.type === 'kill') {
      audio.kill(Math.min(8, event.combo));
      fx.burst(event.x, event.y, event.color, event.close ? 22 : 14, 190);
      fx.floatText(event.x, event.y - 16, event.close ? `+${event.points} CLOSE!` : `+${event.points}`, event.close ? '#ffd166' : '#ffffff', event.close ? 19 : 15);
      if (event.combo > 0 && event.combo % 8 === 0) fx.showCallout(`${event.combo} CHAIN!`, `COMBO x${world.multiplier.toFixed(2)}`, 1.1);
    }
    if (event.type === 'hurt') {
      audio.hurt();
      fx.addShake(12);
      fx.burst(event.x, event.y, '#ff5d73', 26, 230);
      fx.showCallout('HIT!', `${world.keeper.lives} ${world.keeper.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`, 1.1);
    }
    if (event.type === 'shield') {
      fx.burst(event.x, event.y, '#7fd4ff', 18, 170);
      fx.floatText(event.x, event.y - 26, 'SHIELD BLOCK!', '#7fd4ff', 17);
    }
    if (event.type === 'graze') {
      audio.graze();
      fx.floatText(event.x, event.y, `GRAZE +${event.points}`, '#9fd8ff', 13);
    }
    if (event.type === 'oil') {
      audio.pickup();
      fx.floatText(event.x, event.y - 12, `OIL +${event.points}`, '#ffd966', 14);
    }
    if (event.type === 'waveClear') {
      audio.waveClear();
      fx.showCallout(`WAVE ${world.wave} CLEAR!`, event.noHit ? `FLAWLESS +${event.bonus}` : `+${event.bonus}`, 1.6);
    }
  }
}

function stepPlay() {
  const result = world.step(STEP, input.moveVector(), input.aim(), input.firing());
  handleEvents(result.events);
  if (result.outcome === EVENT_WAVE_CLEAR) {
    screen = SCREEN_DRAFT;
    announce(`Wave ${world.wave} clear. Choose one upgrade.`);
  } else if (result.outcome === EVENT_GAME_OVER) {
    screen = SCREEN_OVER;
    audio.gameOver();
    if (world.score > highScore) {
      highScore = world.score;
      window.localStorage.setItem('storm-lantern-high', String(highScore));
    }
    announce(`Game over. Final score ${world.score}.`);
  }
}

function chooseDraft(index) {
  world.chooseUpgrade(index);
  world.startWave();
  screen = SCREEN_PLAY;
  if (world.wave % 5 === 0) {
    audio.bossWarn();
    fx.showCallout(`WAVE ${world.wave}`, 'THE TEMPEST IS HERE', 2);
  } else {
    fx.showCallout(`WAVE ${world.wave}`, '', 1.3);
  }
  announce(`Wave ${world.wave}.`);
}

function draftIndexAt(x, y) {
  for (let index = 0; index < world.draft.length; index += 1) {
    const cardX = 150 + index * 230;
    if (x >= cardX && x <= cardX + 200 && y >= 250 && y <= 460) return index;
  }
  return -1;
}

let accumulator = 0;
let lastTimestamp = performance.now();

function frame(timestamp) {
  const elapsed = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  accumulator += elapsed;

  if (input.pressed('KeyM')) {
    audio.toggleMute();
  }

  if (screen === SCREEN_TITLE) {
    titleTime += elapsed;
    if (input.consumeClick() || input.consumeAnyKey()) {
      audio.unlock();
      startRun();
    }
  } else if (screen === SCREEN_PLAY) {
    while (accumulator >= STEP) {
      stepPlay();
      accumulator -= STEP;
      if (screen !== SCREEN_PLAY) break;
    }
  } else if (screen === SCREEN_DRAFT) {
    if (input.pressed('Digit1')) chooseDraft(0);
    else if (input.pressed('Digit2')) chooseDraft(1);
    else if (input.pressed('Digit3')) chooseDraft(2);
    else if (input.consumeClick()) {
      const aim = input.aim();
      const index = draftIndexAt(aim.x, aim.y);
      if (index >= 0) chooseDraft(index);
    }
  } else if (screen === SCREEN_OVER) {
    if (input.pressed('KeyR') || input.consumeClick()) startRun();
  }

  fx.update(elapsed);

  if (screen === SCREEN_TITLE) drawTitle(ctx, highScore, titleTime);
  else if (screen === SCREEN_PLAY) drawPlay(ctx, world, highScore, fx);
  else if (screen === SCREEN_DRAFT) drawDraft(ctx, world, highScore, fx);
  else drawGameOver(ctx, world, highScore, fx);

  window.requestAnimationFrame(frame);
}

if (shotName) {
  screen = stageShot(world, fx, shotName);
  if (screen === SCREEN_TITLE) titleTime = 1.2;
  if (screen === SCREEN_PLAY) drawPlay(ctx, world, highScore, fx);
  else if (screen === SCREEN_DRAFT) drawDraft(ctx, world, highScore, fx);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, world, highScore, fx);
  else drawTitle(ctx, highScore, titleTime);
  window.__shotReady = true;
} else {
  window.requestAnimationFrame(frame);
}
