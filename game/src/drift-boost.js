// Aurora Kart Cup - drift sparks and drift-boost on release.
export function createDriftState() {
  return { drifting: false, charge: 0, sparks: [], boostTimer: 0, boostAmount: 0 };
}

export function startDrift(kart, drift) {
  if (kart.spinTimer > 0) return;
  if (kart.speed < 120) return;
  if (!drift.drifting) {
    drift.drifting = true;
    drift.charge = 0;
  }
}

export function updateDrift(kart, drift, steer, dt, onSpark) {
  if (!drift.drifting) {
    if (drift.boostTimer > 0) drift.boostTimer = Math.max(0, drift.boostTimer - dt);
    return;
  }
  drift.charge = Math.min(2.2, drift.charge + dt * (0.4 + kart.speed / 400));
  if (Math.abs(steer) > 0.1 && Math.random() < 0.55) {
    const rear = kart.angle + Math.PI;
    const sx = kart.x + Math.cos(rear) * 16 + (Math.random() - 0.5) * 8;
    const sy = kart.y + Math.sin(rear) * 16 + (Math.random() - 0.5) * 8;
    drift.sparks.push({ x: sx, y: sy, life: 0.35, vx: (Math.random()-0.5)*40, vy: (Math.random()-0.5)*40 });
    if (onSpark) onSpark(sx, sy);
  }
  // sparks age
  for (const s of drift.sparks) {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  drift.sparks = drift.sparks.filter((s) => s.life > 0);
}

export function releaseDrift(kart, drift) {
  if (!drift.drifting) return;
  drift.drifting = false;
  if (drift.charge > 0.35) {
    drift.boostTimer = 0.7 + Math.min(1.0, drift.charge) * 0.9;
    drift.boostAmount = 80 + drift.charge * 110;
    kart.speed = Math.min(kart.maxSpeed * 1.35, kart.speed + drift.boostAmount * 0.35);
  }
  drift.charge = 0;
}

export function boostMultiplier(drift) {
  return drift.boostTimer > 0 ? 1.28 : 1;
}

export function consumeBoost(drift, dt) {
  if (drift.boostTimer > 0) drift.boostTimer = Math.max(0, drift.boostTimer - dt);
}