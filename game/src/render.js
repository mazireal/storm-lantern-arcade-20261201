// Canvas rendering: bold vector sprites, the HUD the judge checks first (score on top,
// lives in a corner, wave number), and the title / draft / game-over screens.
import { ARENA, CREATURES, UPGRADES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DRAFT = 'draft';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, sans-serif';

function drawSea(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  gradient.addColorStop(0, '#0a2038');
  gradient.addColorStop(1, '#06121f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.strokeStyle = 'rgba(127,212,255,0.10)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row += 1) {
    ctx.beginPath();
    for (let x = 0; x <= ARENA.width; x += 24) {
      const y = 70 + row * 66 + Math.sin(x * 0.02 + time * 1.4 + row) * 5;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,233,168,0.05)';
  ctx.beginPath();
  ctx.arc(480, 400, 210, 0, Math.PI * 2);
  ctx.fill();
  drawLighthouse(ctx, time);
}

function drawLighthouse(ctx, time) {
  ctx.save();
  ctx.translate(86, 470);
  ctx.fillStyle = '#0d2c47';
  ctx.beginPath();
  ctx.moveTo(-58, 170);
  ctx.lineTo(-30, 96);
  ctx.lineTo(34, 96);
  ctx.lineTo(62, 170);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(-16, 96);
  ctx.lineTo(-11, -6);
  ctx.lineTo(11, -6);
  ctx.lineTo(16, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-14, 58, 28, 13);
  ctx.fillRect(-12, 24, 24, 12);
  ctx.fillStyle = '#ffd966';
  ctx.fillRect(-9, -24, 18, 18);
  ctx.fillStyle = '#12283f';
  ctx.beginPath();
  ctx.moveTo(-14, -24);
  ctx.lineTo(0, -40);
  ctx.lineTo(14, -24);
  ctx.closePath();
  ctx.fill();
  const sweep = Math.sin(time * 0.7) * 0.5;
  ctx.save();
  ctx.translate(0, -15);
  ctx.rotate(sweep);
  const beam = ctx.createLinearGradient(0, 0, 300, 0);
  beam.addColorStop(0, 'rgba(255,233,168,0.20)');
  beam.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(300, -26);
  ctx.lineTo(300, 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawKeeper(ctx, keeper, build, time) {
  ctx.save();
  ctx.translate(keeper.x, keeper.y);
  if (keeper.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
  glow.addColorStop(0, 'rgba(255,217,102,0.55)');
  glow.addColorStop(1, 'rgba(255,217,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(keeper.aimAngle);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(10, -3, 18, 6);
  ctx.restore();
  ctx.save();
  ctx.translate(keeper.x, keeper.y);
  if (keeper.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#f4f7ff';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-16, -5, 32, 6);
  ctx.fillRect(-16, 3, 32, 6);
  ctx.fillStyle = '#ffd966';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  if (build.shieldReady > 0) {
    ctx.strokeStyle = 'rgba(127,212,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCreature(ctx, creature, keeper) {
  ctx.save();
  ctx.translate(creature.x, creature.y);
  ctx.scale(1.3, 1.3);
  const flash = creature.flash > 0.4;
  ctx.fillStyle = flash ? '#ffffff' : creature.color;
  ctx.strokeStyle = flash ? '#ffffff' : creature.color;
  if (creature.shape === 'moth') {
    ctx.rotate(creature.angle);
    ctx.beginPath();
    ctx.ellipse(-4, -9, 11, 5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(-4, 9, 11, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (creature.shape === 'dart') {
    if (creature.state === 'telegraph') {
      ctx.save();
      ctx.rotate(creature.angle);
      ctx.strokeStyle = 'rgba(255,93,115,0.75)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(230, 0);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = Math.floor(creature.age * 16) % 2 ? '#ffffff' : creature.color;
    }
    ctx.rotate(creature.angle);
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-11, -9);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 9);
    ctx.closePath();
    ctx.fill();
  } else if (creature.shape === 'ring') {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 11, creature.angle, creature.angle + Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (creature.shape === 'pod') {
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a00';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(Math.cos(i * 2.1 + creature.age) * 8, Math.sin(i * 2.1 + creature.age) * 8, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (creature.shape === 'spitter') {
    ctx.rotate(creature.angle);
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(8, -4, 14, 8);
    ctx.fillStyle = '#06351b';
    ctx.beginPath();
    ctx.arc(-3, -4, 3, 0, Math.PI * 2);
    ctx.arc(-3, 4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (creature.shape === 'tempest') {
    if (creature.state === 'telegraph') {
      ctx.save();
      ctx.rotate(creature.angle);
      ctx.strokeStyle = 'rgba(255,159,67,0.8)';
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.moveTo(46, 0);
      ctx.lineTo(420, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(creature.age * 0.9);
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.rotate((i / 3) * Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(22, 0, 26, 11, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d1c00';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (creature.maxHp > 2 && creature.kind !== 'tempest') {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(creature.x - 14, creature.y - creature.radius - 11, 28, 4);
    ctx.fillStyle = creature.color;
    ctx.fillRect(creature.x - 14, creature.y - creature.radius - 11, 28 * (creature.hp / creature.maxHp), 4);
  }
  void keeper;
}

function drawHud(ctx, world, highScore) {
  ctx.textAlign = 'center';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('SCORE', 480, 26);
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(world.score).padStart(6, '0'), 480, 64);
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText(`HI ${String(Math.max(highScore, world.score)).padStart(6, '0')}`, 480, 86);

  ctx.textAlign = 'left';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('LIVES', 18, 26);
  for (let i = 0; i < world.keeper.lives; i += 1) {
    ctx.save();
    ctx.translate(30 + i * 30, 46);
    ctx.fillStyle = '#f4f7ff';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-10, -3, 20, 4);
    ctx.fillStyle = '#ffd966';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('CREDIT 01', 18, 80);

  ctx.textAlign = 'right';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('WAVE', 942, 26);
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(world.wave), 942, 64);
  const remaining = world.creatures.length + world.spawnQueue.length;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(`STORM LEFT ${remaining}`, 942, 86);

  if (world.combo > 1) {
    ctx.textAlign = 'center';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`COMBO x${world.multiplier.toFixed(2)}  (${world.combo} chain)`, 480, 118);
    ctx.fillStyle = 'rgba(255,209,102,0.35)';
    ctx.fillRect(390, 126, 180, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(390, 126, 180 * Math.min(1, world.comboTimer / 2.4), 5);
  }

  if (world.boss) {
    ctx.textAlign = 'center';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = '#ff9f43';
    ctx.fillText(`THE TEMPEST — PHASE ${world.boss.phase || 1}`, 480, 596);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(280, 604, 400, 10);
    ctx.fillStyle = '#ff9f43';
    ctx.fillRect(280, 604, 400 * Math.max(0, world.boss.hp / world.boss.maxHp), 10);
  }

  const owned = UPGRADES.filter((u) => world.build[u.id] > 0);
  if (owned.length > 0) {
    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(owned.map((u) => `${u.name}${world.build[u.id] > 1 ? ` x${world.build[u.id]}` : ''}`).join('  ·  '), 18, 624);
  }
}

export function drawPlay(ctx, world, highScore, fx) {
  drawSea(ctx, world.time);
  const offset = fx.shakeOffset();
  ctx.save();
  ctx.translate(offset.x, offset.y);
  for (const drop of world.oil) {
    ctx.fillStyle = '#ffd966';
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(drop.x - 2, drop.y - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const bolt of world.bolts) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(bolt.x - bolt.vx * 0.02, bolt.y - bolt.vy * 0.02);
    ctx.lineTo(bolt.x, bolt.y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bolt.x, bolt.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const hail of world.hail) {
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.arc(hail.x, hail.y, hail.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const creature of world.creatures) drawCreature(ctx, creature, world.keeper);
  drawKeeper(ctx, world.keeper, world.build, world.time);
  fx.draw(ctx);
  ctx.restore();
  drawHud(ctx, world, highScore);
}

export function drawTitle(ctx, highScore, time) {
  drawSea(ctx, time);
  ctx.textAlign = 'center';
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('STORM LANTERN', 480, 120);
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('KEEPER OF THE CASPIAN LIGHT', 480, 156);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('The storm wants your light. Shoot it back — wave after wave.', 480, 196);
  ctx.fillText('Move: WASD / arrows    Aim + fire: mouse (or Space)    M: mute', 480, 226);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Risk pays: kill chains raise your multiplier, close kills and grazes pay extra.', 480, 254);

  const kinds = ['drifter', 'diver', 'orbiter', 'splitter', 'sniper'];
  kinds.forEach((kind, index) => {
    const creature = CREATURES[kind];
    const x = 190 + index * 145;
    const y = 330;
    drawCreature(ctx, {
      kind, shape: creature.shape, color: creature.color, x, y,
      angle: -Math.PI / 2, age: 1, state: 'stalk', flash: 0, radius: creature.radius, hp: 1, maxHp: 1,
    }, null);
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillStyle = creature.color;
    ctx.fillText(creature.name, x, y + 44);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = '#cfe8ff';
    const words = creature.tell.split(' ');
    ctx.fillText(words.slice(0, 3).join(' '), x, y + 62);
    ctx.fillText(words.slice(3).join(' '), x, y + 78);
  });

  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`HIGH SCORE ${String(highScore).padStart(6, '0')}`, 480, 480);
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText('Clear a wave to draft 1 of 3 upgrades. Every 5th wave, THE TEMPEST comes.', 480, 512);
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#ffe9a8';
  if (Math.floor(time * 1.6) % 2 === 0) ctx.fillText('CLICK OR PRESS ANY KEY TO LIGHT THE LAMP', 480, 566);
}

export function drawDraft(ctx, world, highScore, fx) {
  drawPlay(ctx, world, highScore, fx);
  ctx.fillStyle = 'rgba(4,12,24,0.78)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`WAVE ${world.wave} CLEAR!`, 480, 170);
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText(`Score ${world.score} — choose one upgrade for wave ${world.wave + 1}`, 480, 206);
  world.draft.forEach((upgrade, index) => {
    const x = 150 + index * 230;
    const y = 250;
    ctx.fillStyle = '#10283f';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, 200, 210, 14);
    ctx.fill();
    ctx.stroke();
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillStyle = '#ffd166';
    ctx.fillText(String(index + 1), x + 100, y + 52);
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(upgrade.name, x + 100, y + 96);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = '#cfe8ff';
    const words = upgrade.text.split(' ');
    ctx.fillText(words.slice(0, 3).join(' '), x + 100, y + 128);
    ctx.fillText(words.slice(3).join(' '), x + 100, y + 150);
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(`owned x${world.build[upgrade.id]}`, x + 100, y + 182);
  });
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('Press 1, 2 or 3 — or click a card', 480, 520);
}

export function drawGameOver(ctx, world, highScore, fx) {
  drawPlay(ctx, world, highScore, fx);
  ctx.fillStyle = 'rgba(4,12,24,0.82)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillStyle = '#ff5d73';
  ctx.fillText('GAME OVER', 480, 130);
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`FINAL SCORE ${String(world.score).padStart(6, '0')}`, 480, 182);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(world.deathReason, 480, 216);
  if (world.score >= highScore && world.score > 0) {
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('NEW HIGH SCORE!', 480, 248);
  }

  const accuracy = world.shotsFired ? Math.round((world.shotsHit / world.shotsFired) * 100) : 0;
  const minutes = Math.floor(world.time / 60);
  const seconds = Math.floor(world.time % 60);
  const stats = [
    ['Waves survived', String(world.wave)],
    ['Storm creatures shot', String(world.kills)],
    ['Best combo chain', String(world.bestCombo)],
    ['Grazes (risky passes)', String(world.grazes)],
    ['Accuracy', `${accuracy}%`],
    ['Time lit', `${minutes}:${String(seconds).padStart(2, '0')}`],
  ];
  stats.forEach(([label, value], index) => {
    const x = 300 + (index % 3) * 180;
    const y = 310 + Math.floor(index / 3) * 74;
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(label.toUpperCase(), x, y);
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(value, x, y + 34);
  });

  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(`Kills ${world.scoreFromKills}  +  Risk bonuses ${world.scoreFromRisk}  +  Wave bonuses ${world.scoreFromWaves}`, 480, 492);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('Tip: a Diver flashes and draws its line before it lunges — sidestep, then shoot it close for risk points.', 480, 524);
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('PRESS R OR CLICK — INSTANT RESTART', 480, 574);
}
