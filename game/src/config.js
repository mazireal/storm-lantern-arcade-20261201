// Storm Lantern tuning: the arena, the keeper, every storm creature, and the wave table.
// One rule to learn in ten seconds: keep the light alive — shoot the storm, dodge its touch.

export const ARENA = { width: 960, height: 640 };
export const STEP = 1 / 60;

export const KEEPER = {
  radius: 16,
  speed: 268,
  lives: 3,
  fireRate: 7.5,
  boltSpeed: 560,
  boltRadius: 5,
  invulnerableSeconds: 1.6,
  grazeRadius: 46,
};

export const SCORING = {
  comboWindowSeconds: 2.4,
  comboStep: 0.25,
  comboMax: 5,
  closeKillDistance: 120,
  closeKillBonus: 0.5,
  grazePoints: 15,
  waveClearBonus: 250,
  noHitWaveBonus: 400,
};

export const CREATURES = {
  drifter: {
    name: 'Drift Moth', hp: 1, speed: 62, radius: 16, score: 50,
    color: '#7fd4ff', shape: 'moth', behaviour: 'drift',
    tell: 'drifts straight at the light',
  },
  diver: {
    name: 'Gale Diver', hp: 2, speed: 96, radius: 16, score: 90,
    color: '#ff5d73', shape: 'dart', behaviour: 'dive',
    tell: 'flashes, then lunges in a straight line',
  },
  orbiter: {
    name: 'Tide Wisp', hp: 2, speed: 84, radius: 15, score: 110,
    color: '#b388ff', shape: 'ring', behaviour: 'orbit',
    tell: 'circles the keeper, tightening slowly',
  },
  splitter: {
    name: 'Squall Pod', hp: 3, speed: 48, radius: 23, score: 130,
    color: '#ffd166', shape: 'pod', behaviour: 'split',
    tell: 'bursts into three Drift Moths when shot',
  },
  sniper: {
    name: 'Hail Spitter', hp: 3, speed: 58, radius: 17, score: 170,
    color: '#6ef2a0', shape: 'spitter', behaviour: 'spit',
    tell: 'keeps its distance and spits hail',
  },
  tempest: {
    name: 'The Tempest', hp: 90, speed: 40, radius: 52, score: 2500,
    color: '#ff9f43', shape: 'tempest', behaviour: 'boss',
    tell: 'every fifth wave: lunges, rings of hail, summons moths',
  },
};

export const WAVE_TABLE = [
  { drifters: 6 },
  { drifters: 8, divers: 2 },
  { drifters: 8, divers: 3, orbiters: 2 },
  { drifters: 10, divers: 3, splitters: 2 },
  { boss: true, drifters: 4 },
  { drifters: 10, divers: 4, orbiters: 3, snipers: 1 },
  { drifters: 12, divers: 4, splitters: 3, snipers: 2 },
  { drifters: 12, divers: 6, orbiters: 4, snipers: 2 },
  { drifters: 14, divers: 6, splitters: 4, orbiters: 4, snipers: 3 },
  { boss: true, drifters: 8, divers: 3 },
];

export function waveComposition(waveNumber) {
  if (waveNumber <= WAVE_TABLE.length) return WAVE_TABLE[waveNumber - 1];
  const extra = waveNumber - WAVE_TABLE.length;
  const base = WAVE_TABLE[WAVE_TABLE.length - 2];
  if (waveNumber % 5 === 0) return { boss: true, drifters: 8 + extra, divers: 3 + extra };
  return {
    drifters: base.drifters + extra,
    divers: base.divers + Math.ceil(extra / 2),
    orbiters: base.orbiters + Math.ceil(extra / 2),
    splitters: base.splitters + Math.ceil(extra / 3),
    snipers: base.snipers + Math.ceil(extra / 3),
  };
}

export const UPGRADES = [
  { id: 'twin', name: 'Twin Beam', text: 'Fire two bolts side by side', max: 2 },
  { id: 'pierce', name: 'Piercing Light', text: 'Bolts pass through +1 creature', max: 3 },
  { id: 'rapid', name: 'Rapid Wick', text: '+30% fire rate', max: 4 },
  { id: 'swift', name: 'Swift Boots', text: '+12% move speed', max: 3 },
  { id: 'shield', name: 'Glass Shield', text: 'Block one hit each wave', max: 2 },
  { id: 'magnet', name: 'Oil Magnet', text: 'Lamp oil drifts toward you', max: 2 },
  { id: 'heart', name: 'Spare Lamp', text: '+1 life now', max: 3 },
  { id: 'greed', name: 'Risky Flame', text: 'Close kills pay double', max: 1 },
];
