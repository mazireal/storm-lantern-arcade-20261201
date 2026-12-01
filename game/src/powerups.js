// Between-wave upgrades: clear a wave, pick one of three. Builds stack across the run.
import { UPGRADES } from './config.js';

export function freshBuild() {
  return {
    twin: 0, pierce: 0, rapid: 0, swift: 0,
    shield: 0, magnet: 0, heart: 0, greed: 0,
    shieldReady: 0,
  };
}

export function draftChoices(build, random) {
  const available = UPGRADES.filter((upgrade) => build[upgrade.id] < upgrade.max);
  const choices = [];
  const pool = available.slice();
  while (choices.length < 3 && pool.length > 0) {
    const index = Math.floor(random.next() * pool.length);
    choices.push(pool.splice(index, 1)[0]);
  }
  return choices;
}

export function applyUpgrade(build, keeper, upgradeId) {
  build[upgradeId] += 1;
  if (upgradeId === 'heart') keeper.lives += 1;
  if (upgradeId === 'shield') build.shieldReady = build.shield;
}

export function refillShield(build) {
  build.shieldReady = build.shield;
}
