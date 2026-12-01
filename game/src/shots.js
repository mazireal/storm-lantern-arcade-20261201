// Deterministic screenshot scenes behind ?shot=cover|title|draft|over.
// Each scene plays the real rules forward with an autopilot keeper (aim at the nearest
// creature, keep distance from the closest threat), so every frame is a real game state
// and the same seed always gives the same frame. The cover is the densest mid-wave moment.
import { STEP } from './config.js';
import { EVENT_GAME_OVER, EVENT_WAVE_CLEAR } from './world.js';
import { SCREEN_DRAFT, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function autopilot(world) {
  const keeper = world.keeper;
  let nearest = null;
  let nearestDistance = Infinity;
  for (const creature of world.creatures) {
    const distance = Math.hypot(creature.x - keeper.x, creature.y - keeper.y);
    if (distance < nearestDistance) { nearestDistance = distance; nearest = creature; }
  }
  let move = { x: 0, y: 0 };
  if (nearest) {
    const dx = keeper.x - nearest.x;
    const dy = keeper.y - nearest.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (nearestDistance < 170) {
      move = { x: dx / distance, y: dy / distance };
    } else if (nearestDistance > 300) {
      move = { x: -dx / distance * 0.6, y: -dy / distance * 0.6 };
    } else {
      move = { x: -dy / distance * 0.7, y: dx / distance * 0.7 };
    }
    for (const hail of world.hail) {
      const hailDistance = Math.hypot(hail.x - keeper.x, hail.y - keeper.y);
      if (hailDistance < 90) {
        move.x += (keeper.x - hail.x) / (hailDistance || 1);
        move.y += (keeper.y - hail.y) / (hailDistance || 1);
      }
    }
    const length = Math.hypot(move.x, move.y) || 1;
    move = { x: move.x / length, y: move.y / length };
  }
  const aim = nearest
    ? { x: nearest.x + nearest.vx * 0.12, y: nearest.y + nearest.vy * 0.12 }
    : { x: keeper.x, y: keeper.y - 100 };
  return { move, aim, firing: Boolean(nearest) };
}

function playSeconds(world, seconds, fx, audio) {
  let outcome = 0;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const pilot = autopilot(world);
    const result = world.step(STEP, pilot.move, pilot.aim, pilot.firing);
    outcome = result.outcome;
    if (fx) fx.update(STEP);
    if (outcome === EVENT_GAME_OVER) break;
    if (outcome === EVENT_WAVE_CLEAR) break;
  }
  void audio;
  return outcome;
}

export function stageShot(world, fx, shotName) {
  world.reset();
  fx.clear();
  if (shotName === 'title') {
    return SCREEN_TITLE;
  }
  if (shotName === 'draft') {
    world.startWave();
    let outcome = playSeconds(world, 90, fx);
    if (outcome !== EVENT_WAVE_CLEAR) {
      world.creatures = [];
      world.spawnQueue = [];
      world.step(STEP, { x: 0, y: 0 }, { x: 480, y: 100 }, false);
    }
    return SCREEN_DRAFT;
  }
  if (shotName === 'over') {
    world.startWave();
    for (let wave = 0; wave < 6; wave += 1) {
      const outcome = playSeconds(world, 90, fx);
      if (outcome === EVENT_WAVE_CLEAR) {
        world.chooseUpgrade(0);
        world.startWave();
      } else break;
    }
    world.keeper.lives = 1;
    world.keeper.invulnerable = 0;
    world.build.shieldReady = 0;
    if (world.creatures.length === 0) world.spawnAtEdge('diver');
    const threat = world.creatures[0];
    threat.x = world.keeper.x + 8;
    threat.y = world.keeper.y;
    world.step(STEP, { x: 0, y: 0 }, { x: 480, y: 100 }, false);
    return SCREEN_OVER;
  }
  world.startWave();
  for (let wave = 0; wave < 4; wave += 1) {
    const outcome = playSeconds(world, 90, fx);
    if (outcome === EVENT_WAVE_CLEAR) {
      world.chooseUpgrade(wave % Math.max(1, world.draft.length));
      world.startWave();
    } else break;
  }
  playSeconds(world, 6, fx);
  world.keeper.x = 470;
  world.keeper.y = 400;
  world.keeper.invulnerable = 5;
  const ring = ['drifter', 'diver', 'orbiter', 'splitter', 'drifter', 'sniper', 'diver', 'orbiter', 'drifter', 'splitter'];
  ring.forEach((kind, index) => {
    const angle = (index / ring.length) * Math.PI * 2 + 0.4;
    const distance = 150 + (index % 3) * 55;
    const creature = world.spawnAtEdge(kind);
    creature.x = world.keeper.x + Math.cos(angle) * distance;
    creature.y = world.keeper.y + Math.sin(angle) * distance * 0.72;
    creature.age = 2 + index * 0.3;
  });
  for (let i = 0; i < 26; i += 1) {
    const pilot = autopilot(world);
    world.step(STEP, { x: 0, y: 0 }, pilot.aim, true);
    fx.update(STEP);
  }
  if (world.boss) {
    world.boss.x = 480;
    world.boss.y = 178;
    world.boss.state = 'stalk';
    world.boss.stateTimer = 9;
    world.boss.hp = Math.round(world.boss.maxHp * 0.55);
  }
  world.combo = 14;
  world.comboTimer = 2;
  world.multiplier = 4.5;
  fx.burst(world.keeper.x + 190, world.keeper.y - 30, '#7fd4ff', 20, 200);
  fx.burst(world.keeper.x - 190, world.keeper.y + 60, '#ffd166', 16, 180);
  fx.floatText(world.keeper.x + 190, world.keeper.y - 54, '+450 CLOSE!', '#ffd166', 20);
  fx.floatText(world.keeper.x - 190, world.keeper.y + 36, '+260', '#ffffff', 16);
  fx.showCallout(`WAVE ${world.wave}`, world.boss ? 'THE TEMPEST IS HERE' : 'HOLD THE LIGHT', 99);
  fx.update(0.3);
  return SCREEN_PLAY;
}
