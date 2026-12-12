// particle-effects.js — floating damage numbers, hit sparks, spray and embers.
// The combat engine emits events; main.js turns them into bursts here.

export function createParticleSystem() {
  return { particles: [], floaters: [], shake: 0 };
}

export function burstParticles(system, x, y, color, count = 16, speed = 190) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.3 + Math.random() * 0.9);
    system.particles.push({
      x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity - 60,
      life: 0.55 + Math.random() * 0.4, maxLife: 0.95,
      size: 2 + Math.random() * 4, color,
    });
  }
}

export function spawnDamageNumber(system, x, y, text, color = '#ffd166', big = false) {
  system.floaters.push({
    x: x + (Math.random() * 36 - 18), y, text: String(text), color,
    life: 1.15, maxLife: 1.15, size: big ? 44 : 32,
  });
}

export function addScreenShake(system, amount) {
  system.shake = Math.min(14, system.shake + amount);
}

export function updateParticles(system, dt) {
  for (const p of system.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.vx *= 0.985;
  }
  system.particles = system.particles.filter((p) => p.life > 0);
  for (const f of system.floaters) {
    f.life -= dt;
    f.y -= 52 * dt;
  }
  system.floaters = system.floaters.filter((f) => f.life > 0);
  system.shake = Math.max(0, system.shake - dt * 46);
}

export function drawParticles(ctx, system) {
  for (const p of system.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of system.floaters) {
    const alpha = Math.min(1, f.life / 0.45);
    const pop = 1 + Math.max(0, f.life / f.maxLife - 0.82) * 2.2;
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${Math.round(f.size * pop)}px Georgia, serif`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(8,10,24,0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
