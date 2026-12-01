// The game world: keeper, bolts, storm creatures, hail, lamp oil, waves, and scoring.
// Scoring pays for risk: kill chains build a combo multiplier, close kills pay extra,
// and grazing a creature without touching it pays small points every pass.
import { ARENA, KEEPER, SCORING, waveComposition } from './config.js';
import { spawnCreature, updateCreature } from './enemies.js';
import { applyUpgrade, draftChoices, freshBuild, refillShield } from './powerups.js';

export const EVENT_NONE = 0;
export const EVENT_WAVE_CLEAR = 1;
export const EVENT_GAME_OVER = 2;

export function createWorld(random) {
  const world = {
    random,
    keeper: null,
    creatures: [],
    bolts: [],
    hail: [],
    oil: [],
    build: freshBuild(),
    score: 0,
    scoreFromKills: 0,
    scoreFromRisk: 0,
    scoreFromWaves: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    bestCombo: 0,
    wave: 0,
    kills: 0,
    grazes: 0,
    shotsFired: 0,
    shotsHit: 0,
    hitsTaken: 0,
    waveHit: false,
    spawnQueue: [],
    spawnTimer: 0,
    time: 0,
    deathReason: '',
    draft: [],
    boss: null,
  };

  world.reset = function reset() {
    world.keeper = {
      x: ARENA.width / 2, y: ARENA.height / 2 + 80,
      radius: KEEPER.radius, lives: KEEPER.lives,
      invulnerable: 0, fireCooldown: 0, aimAngle: -Math.PI / 2,
    };
    world.creatures = [];
    world.bolts = [];
    world.hail = [];
    world.oil = [];
    world.build = freshBuild();
    world.score = 0;
    world.scoreFromKills = 0;
    world.scoreFromRisk = 0;
    world.scoreFromWaves = 0;
    world.combo = 0;
    world.comboTimer = 0;
    world.multiplier = 1;
    world.bestCombo = 0;
    world.wave = 0;
    world.kills = 0;
    world.grazes = 0;
    world.shotsFired = 0;
    world.shotsHit = 0;
    world.hitsTaken = 0;
    world.time = 0;
    world.deathReason = '';
    world.boss = null;
  };

  world.spawnAtEdge = function spawnAtEdge(kind) {
    const side = random.int(0, 3);
    let x = 0;
    let y = 0;
    if (side === 0) { x = random.range(40, ARENA.width - 40); y = -30; }
    if (side === 1) { x = random.range(40, ARENA.width - 40); y = ARENA.height + 30; }
    if (side === 2) { x = -30; y = random.range(40, ARENA.height - 40); }
    if (side === 3) { x = ARENA.width + 30; y = random.range(40, ARENA.height - 40); }
    const creature = spawnCreature(kind, x, y, world.wave);
    world.creatures.push(creature);
    if (kind === 'tempest') world.boss = creature;
    return creature;
  };

  world.spawnHail = function spawnHail(x, y, angle) {
    world.hail.push({ x, y, vx: Math.cos(angle) * 190, vy: Math.sin(angle) * 190, radius: 6, age: 0 });
  };

  world.startWave = function startWave() {
    world.wave += 1;
    world.waveHit = false;
    refillShield(world.build);
    const composition = waveComposition(world.wave);
    world.spawnQueue = [];
    const add = (kind, count) => { for (let i = 0; i < (count || 0); i += 1) world.spawnQueue.push(kind); };
    if (composition.boss) world.spawnQueue.push('tempest');
    add('drifter', composition.drifters);
    add('diver', composition.divers);
    add('orbiter', composition.orbiters);
    add('splitter', composition.splitters);
    add('sniper', composition.snipers);
    world.spawnTimer = 0.4;
  };

  world.chooseUpgrade = function chooseUpgrade(index) {
    const upgrade = world.draft[index];
    if (upgrade) applyUpgrade(world.build, world.keeper, upgrade.id);
    world.draft = [];
  };

  function fireBolts() {
    const keeper = world.keeper;
    const streams = 1 + world.build.twin;
    for (let i = 0; i < streams; i += 1) {
      const offset = streams === 1 ? 0 : (i - (streams - 1) / 2) * 0.09;
      const angle = keeper.aimAngle + offset;
      world.bolts.push({
        x: keeper.x + Math.cos(angle) * 18,
        y: keeper.y + Math.sin(angle) * 18,
        vx: Math.cos(angle) * KEEPER.boltSpeed,
        vy: Math.sin(angle) * KEEPER.boltSpeed,
        radius: KEEPER.boltRadius,
        pierce: world.build.pierce,
        hitSet: new Set(),
      });
      world.shotsFired += 1;
    }
  }

  function awardKill(creature, events) {
    world.kills += 1;
    world.combo += 1;
    world.comboTimer = SCORING.comboWindowSeconds;
    world.bestCombo = Math.max(world.bestCombo, world.combo);
    world.multiplier = Math.min(SCORING.comboMax, 1 + world.combo * SCORING.comboStep);
    const distance = Math.hypot(creature.x - world.keeper.x, creature.y - world.keeper.y);
    const close = distance < SCORING.closeKillDistance;
    const riskFactor = close ? SCORING.closeKillBonus * (world.build.greed ? 2 : 1) : 0;
    const points = Math.round(creature.score * world.multiplier * (1 + riskFactor));
    world.score += points;
    world.scoreFromKills += Math.round(creature.score * world.multiplier);
    world.scoreFromRisk += points - Math.round(creature.score * world.multiplier);
    events.push({ type: 'kill', x: creature.x, y: creature.y, points, close, color: creature.color, combo: world.combo });
    if (creature.behaviour === 'split') {
      for (let i = 0; i < 3; i += 1) {
        const child = spawnCreature('drifter', creature.x, creature.y, world.wave);
        child.vx = Math.cos(i * 2.1) * 120;
        child.vy = Math.sin(i * 2.1) * 120;
        world.creatures.push(child);
      }
    }
    if (random.chance(0.16)) world.oil.push({ x: creature.x, y: creature.y, age: 0 });
    if (creature.kind === 'tempest') world.boss = null;
  }

  function hurtKeeper(sourceName, events) {
    const keeper = world.keeper;
    if (keeper.invulnerable > 0) return EVENT_NONE;
    if (world.build.shieldReady > 0) {
      world.build.shieldReady -= 1;
      keeper.invulnerable = 1;
      events.push({ type: 'shield', x: keeper.x, y: keeper.y });
      return EVENT_NONE;
    }
    keeper.lives -= 1;
    world.hitsTaken += 1;
    world.waveHit = true;
    world.combo = 0;
    world.multiplier = 1;
    keeper.invulnerable = KEEPER.invulnerableSeconds;
    events.push({ type: 'hurt', x: keeper.x, y: keeper.y });
    if (keeper.lives <= 0) {
      world.deathReason = `The light went out — struck down by ${sourceName} on wave ${world.wave}.`;
      return EVENT_GAME_OVER;
    }
    return EVENT_NONE;
  }

  world.step = function step(dt, move, aim, firing) {
    const events = [];
    world.time += dt;
    const keeper = world.keeper;
    keeper.invulnerable = Math.max(0, keeper.invulnerable - dt);
    keeper.fireCooldown -= dt;

    const speed = KEEPER.speed * (1 + world.build.swift * 0.12);
    keeper.x = Math.max(keeper.radius, Math.min(ARENA.width - keeper.radius, keeper.x + move.x * speed * dt));
    keeper.y = Math.max(keeper.radius, Math.min(ARENA.height - keeper.radius, keeper.y + move.y * speed * dt));
    keeper.aimAngle = Math.atan2(aim.y - keeper.y, aim.x - keeper.x);

    if (firing && keeper.fireCooldown <= 0) {
      fireBolts();
      keeper.fireCooldown = 1 / (KEEPER.fireRate * (1 + world.build.rapid * 0.3));
      events.push({ type: 'shoot' });
    }

    if (world.spawnQueue.length > 0) {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        world.spawnAtEdge(world.spawnQueue.shift());
        world.spawnTimer = Math.max(0.25, 0.85 - world.wave * 0.05);
      }
    }

    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) { world.combo = 0; world.multiplier = 1; }
    }

    for (const creature of world.creatures) updateCreature(creature, keeper, dt, world);

    for (let i = world.bolts.length - 1; i >= 0; i -= 1) {
      const bolt = world.bolts[i];
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      if (bolt.x < -20 || bolt.x > ARENA.width + 20 || bolt.y < -20 || bolt.y > ARENA.height + 20) {
        world.bolts.splice(i, 1);
        continue;
      }
      for (const creature of world.creatures) {
        if (creature.hp <= 0 || bolt.hitSet.has(creature)) continue;
        if (Math.hypot(bolt.x - creature.x, bolt.y - creature.y) < bolt.radius + creature.radius) {
          bolt.hitSet.add(creature);
          creature.hp -= 1;
          creature.flash = 1;
          world.shotsHit += 1;
          events.push({ type: 'hit', x: creature.x, y: creature.y, color: creature.color });
          if (creature.hp <= 0) awardKill(creature, events);
          if (bolt.pierce > 0) bolt.pierce -= 1;
          else { world.bolts.splice(i, 1); break; }
        }
      }
    }
    world.creatures = world.creatures.filter((creature) => creature.hp > 0);

    for (let i = world.hail.length - 1; i >= 0; i -= 1) {
      const hail = world.hail[i];
      hail.x += hail.vx * dt;
      hail.y += hail.vy * dt;
      hail.age += dt;
      if (hail.x < -20 || hail.x > ARENA.width + 20 || hail.y < -20 || hail.y > ARENA.height + 20) {
        world.hail.splice(i, 1);
        continue;
      }
      if (Math.hypot(hail.x - keeper.x, hail.y - keeper.y) < hail.radius + keeper.radius) {
        world.hail.splice(i, 1);
        const result = hurtKeeper('a hailstone', events);
        if (result === EVENT_GAME_OVER) return { events, outcome: result };
      }
    }

    for (const creature of world.creatures) {
      const distance = Math.hypot(creature.x - keeper.x, creature.y - keeper.y);
      if (distance < creature.radius + keeper.radius) {
        const result = hurtKeeper(creature.name, events);
        if (result === EVENT_GAME_OVER) return { events, outcome: result };
      } else if (distance < KEEPER.grazeRadius + creature.radius && !creature.grazed) {
        creature.grazed = true;
        world.grazes += 1;
        world.score += SCORING.grazePoints;
        world.scoreFromRisk += SCORING.grazePoints;
        events.push({ type: 'graze', x: keeper.x, y: keeper.y - 24, points: SCORING.grazePoints });
      }
      if (distance > KEEPER.grazeRadius + creature.radius + 30) creature.grazed = false;
    }

    for (let i = world.oil.length - 1; i >= 0; i -= 1) {
      const drop = world.oil[i];
      drop.age += dt;
      const distance = Math.hypot(drop.x - keeper.x, drop.y - keeper.y);
      if (world.build.magnet > 0 && distance < 90 + world.build.magnet * 70) {
        drop.x += ((keeper.x - drop.x) / (distance || 1)) * 220 * dt;
        drop.y += ((keeper.y - drop.y) / (distance || 1)) * 220 * dt;
      }
      if (distance < keeper.radius + 10) {
        world.oil.splice(i, 1);
        world.score += 40;
        world.scoreFromRisk += 40;
        events.push({ type: 'oil', x: drop.x, y: drop.y, points: 40 });
      } else if (drop.age > 9) world.oil.splice(i, 1);
    }

    if (world.spawnQueue.length === 0 && world.creatures.length === 0 && world.wave > 0) {
      let bonus = SCORING.waveClearBonus + world.wave * 25;
      if (!world.waveHit) bonus += SCORING.noHitWaveBonus;
      world.score += bonus;
      world.scoreFromWaves += bonus;
      world.draft = draftChoices(world.build, random);
      events.push({ type: 'waveClear', bonus, noHit: !world.waveHit });
      return { events, outcome: EVENT_WAVE_CLEAR };
    }

    return { events, outcome: EVENT_NONE };
  };

  world.reset();
  return world;
}
