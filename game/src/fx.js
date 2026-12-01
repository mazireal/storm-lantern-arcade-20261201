// Feel systems: particles, floating score text, screen shake, and big callouts.

export function createFx() {
  const particles = [];
  const floaters = [];
  let shake = 0;
  let callout = null;

  return {
    burst(x, y, color, count, speed) {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const velocity = (0.3 + Math.random() * 0.7) * speed;
        particles.push({
          x, y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          life: 0.45 + Math.random() * 0.4,
          age: 0,
          color,
          size: 2 + Math.random() * 3,
        });
      }
    },
    floatText(x, y, text, color, size) {
      floaters.push({ x, y, text, color, size: size || 16, age: 0, life: 0.9 });
    },
    addShake(amount) {
      shake = Math.min(16, shake + amount);
    },
    showCallout(text, subtext, seconds) {
      callout = { text, subtext: subtext || '', age: 0, life: seconds || 1.6 };
    },
    update(dt) {
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
        if (p.age >= p.life) particles.splice(i, 1);
      }
      for (let i = floaters.length - 1; i >= 0; i -= 1) {
        const f = floaters[i];
        f.age += dt;
        f.y -= 34 * dt;
        if (f.age >= f.life) floaters.splice(i, 1);
      }
      if (callout) {
        callout.age += dt;
        if (callout.age >= callout.life) callout = null;
      }
      shake = Math.max(0, shake - dt * 30);
    },
    shakeOffset() {
      if (shake <= 0) return { x: 0, y: 0 };
      return { x: (Math.random() - 0.5) * shake, y: (Math.random() - 0.5) * shake };
    },
    draw(ctx) {
      for (const p of particles) {
        ctx.globalAlpha = 1 - p.age / p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      for (const f of floaters) {
        ctx.globalAlpha = 1 - f.age / f.life;
        ctx.font = `bold ${f.size}px system-ui, sans-serif`;
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;
      if (callout) {
        const fade = Math.min(1, 0.4 + callout.age * 3, (callout.life - callout.age) * 2);
        ctx.globalAlpha = Math.max(0, fade);
        ctx.font = 'bold 54px system-ui, sans-serif';
        ctx.fillStyle = '#ffe9a8';
        ctx.fillText(callout.text, 480, 300);
        if (callout.subtext) {
          ctx.font = 'bold 22px system-ui, sans-serif';
          ctx.fillStyle = '#cfe8ff';
          ctx.fillText(callout.subtext, 480, 336);
        }
        ctx.globalAlpha = 1;
      }
    },
    clear() {
      particles.length = 0;
      floaters.length = 0;
      callout = null;
      shake = 0;
    },
  };
}
