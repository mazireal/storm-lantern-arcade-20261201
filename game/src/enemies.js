// Storm creature behaviours: every pattern is readable and telegraphed before it hurts you.
import { CREATURES } from './config.js';

export function spawnCreature(kind, x, y, waveNumber) {
  const base = CREATURES[kind];
  const hpBonus = kind === 'tempest' ? (waveNumber / 5 - 1) * 40 : Math.floor(waveNumber / 6);
  return {
    kind,
    name: base.name,
    x, y,
    vx: 0, vy: 0,
    hp: base.hp + hpBonus,
    maxHp: base.hp + hpBonus,
    speed: base.speed * (1 + waveNumber * 0.02),
    radius: base.radius,
    score: base.score,
    color: base.color,
    shape: base.shape,
    behaviour: base.behaviour,
    age: 0,
    state: 'enter',
    stateTimer: 0,
    angle: 0,
    grazed: false,
    flash: 0,
  };
}

function toward(creature, target, speed) {
  const dx = target.x - creature.x;
  const dy = target.y - creature.y;
  const distance = Math.hypot(dx, dy) || 1;
  creature.vx = (dx / distance) * speed;
  creature.vy = (dy / distance) * speed;
}

export function updateCreature(creature, keeper, dt, world) {
  creature.age += dt;
  creature.flash = Math.max(0, creature.flash - dt * 6);
  const dx = keeper.x - creature.x;
  const dy = keeper.y - creature.y;
  const distance = Math.hypot(dx, dy) || 1;

  if (creature.behaviour === 'drift' || creature.behaviour === 'split') {
    toward(creature, keeper, creature.speed);
    creature.angle = Math.atan2(dy, dx);
  } else if (creature.behaviour === 'dive') {
    creature.stateTimer -= dt;
    if (creature.state === 'enter' || creature.state === 'stalk') {
      toward(creature, keeper, creature.speed * 0.7);
      creature.angle = Math.atan2(dy, dx);
      if (distance < 300 && creature.stateTimer <= 0) {
        creature.state = 'telegraph';
        creature.stateTimer = 0.55;
        creature.vx = 0;
        creature.vy = 0;
      }
    } else if (creature.state === 'telegraph') {
      creature.angle = Math.atan2(dy, dx);
      if (creature.stateTimer <= 0) {
        creature.state = 'lunge';
        creature.stateTimer = 0.45;
        creature.vx = Math.cos(creature.angle) * 430;
        creature.vy = Math.sin(creature.angle) * 430;
      }
    } else if (creature.state === 'lunge') {
      if (creature.stateTimer <= 0) {
        creature.state = 'stalk';
        creature.stateTimer = 1.1;
      }
    }
  } else if (creature.behaviour === 'orbit') {
    const orbitRadius = Math.max(70, 190 - creature.age * 7);
    const tangent = Math.atan2(dy, dx) + Math.PI / 2;
    const radial = (distance - orbitRadius) * 1.6;
    creature.vx = Math.cos(tangent) * creature.speed + (dx / distance) * radial;
    creature.vy = Math.sin(tangent) * creature.speed + (dy / distance) * radial;
    creature.angle += dt * 3;
  } else if (creature.behaviour === 'spit') {
    if (distance > 280) toward(creature, keeper, creature.speed);
    else if (distance < 200) toward(creature, keeper, -creature.speed);
    else { creature.vx = 0; creature.vy = 0; }
    creature.angle = Math.atan2(dy, dx);
    creature.stateTimer -= dt;
    if (creature.stateTimer <= 0 && distance < 420) {
      creature.stateTimer = 2.1;
      world.spawnHail(creature.x, creature.y, Math.atan2(dy, dx));
    }
  } else if (creature.behaviour === 'boss') {
    updateTempest(creature, keeper, dt, world, distance);
  }

  creature.x += creature.vx * dt;
  creature.y += creature.vy * dt;
}

function updateTempest(boss, keeper, dt, world, distance) {
  boss.stateTimer -= dt;
  const phase = boss.hp > boss.maxHp * 0.66 ? 1 : boss.hp > boss.maxHp * 0.33 ? 2 : 3;
  boss.phase = phase;
  if (boss.state === 'enter') {
    toward(boss, { x: 480, y: 150 }, boss.speed * 2);
    if (Math.abs(boss.y - 150) < 12) { boss.state = 'stalk'; boss.stateTimer = 1.4; }
    return;
  }
  if (boss.state === 'stalk') {
    toward(boss, keeper, boss.speed * (0.8 + phase * 0.25));
    boss.angle = Math.atan2(keeper.y - boss.y, keeper.x - boss.x);
    if (boss.stateTimer <= 0) {
      const attack = world.random.pick(phase === 1 ? ['lunge', 'ring'] : ['lunge', 'ring', 'summon', 'lunge']);
      boss.state = attack === 'lunge' ? 'telegraph' : attack;
      boss.stateTimer = attack === 'telegraph' ? 0.7 : 0.1;
      boss.vx = 0;
      boss.vy = 0;
    }
  } else if (boss.state === 'telegraph') {
    boss.angle = Math.atan2(keeper.y - boss.y, keeper.x - boss.x);
    if (boss.stateTimer <= 0) {
      boss.state = 'lunge';
      boss.stateTimer = 0.6;
      boss.vx = Math.cos(boss.angle) * 380;
      boss.vy = Math.sin(boss.angle) * 380;
    }
  } else if (boss.state === 'lunge') {
    if (boss.stateTimer <= 0) { boss.state = 'stalk'; boss.stateTimer = 1.2 - phase * 0.15; }
  } else if (boss.state === 'ring') {
    const count = 10 + phase * 4;
    for (let i = 0; i < count; i += 1) {
      world.spawnHail(boss.x, boss.y, (i / count) * Math.PI * 2 + boss.age);
    }
    boss.state = 'stalk';
    boss.stateTimer = 1.5;
  } else if (boss.state === 'summon') {
    for (let i = 0; i < 2 + phase; i += 1) {
      world.spawnAtEdge('drifter');
    }
    boss.state = 'stalk';
    boss.stateTimer = 1.6;
  }
  if (distance < 60 && boss.state === 'stalk') toward(boss, keeper, -boss.speed);
}
