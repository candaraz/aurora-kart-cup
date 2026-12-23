// Aurora Kart Cup - item boxes, items, shells and slicks.
export const ITEM_TYPES = ['boost', 'shell', 'shield', 'slick'];

export function makeBoxes(positions) {
  return positions.map((p, i) => ({
    id: i, x: p.x, y: p.y, t: p.t, active: true, respawn: 0, spin: Math.random() * Math.PI * 2
  }));
}

export function respawnBoxes(boxes, dt) {
  for (const b of boxes) {
    if (!b.active) {
      b.respawn -= dt;
      if (b.respawn <= 0) {
        b.active = true;
        b.respawn = 0;
      }
    }
    b.spin += dt * 2.2;
  }
}

export function tryPickup(kart, boxes, rng = Math.random) {
  if (kart.item !== null) return null;
  if (kart.spinTimer > 0) return null;
  for (const b of boxes) {
    if (!b.active) continue;
    if (Math.hypot(kart.x - b.x, kart.y - b.y) < 30) {
      b.active = false;
      b.respawn = 5.0;
      const type = ITEM_TYPES[Math.floor(rng() * ITEM_TYPES.length)];
      kart.item = type;
      return type;
    }
  }
  return null;
}

export function useItem(kart, state) {
  if (!kart.item) return null;
  const item = kart.item;
  kart.item = null;
  if (item === 'boost') {
    kart.speed = Math.min(kart.maxSpeed * 1.5, kart.speed + 150);
    if (kart.drift) kart.drift.boostTimer = Math.max(kart.drift.boostTimer, 0.8);
    state.particles.push({ type: 'boostFlame', x: kart.x, y: kart.y, angle: kart.angle, life: 0.6 });
    return { type: 'boost' };
  }
  if (item === 'shield') {
    kart.shield = true;
    state.particles.push({ type: 'shieldPop', x: kart.x, y: kart.y, life: 0.5 });
    return { type: 'shield' };
  }
  if (item === 'shell') {
    const front = 26;
    state.shells.push({
      x: kart.x + Math.cos(kart.angle) * front,
      y: kart.y + Math.sin(kart.angle) * front,
      angle: kart.angle,
      speed: 430,
      owner: kart.id,
      life: 2.6,
      active: true
    });
    return { type: 'shell' };
  }
  if (item === 'slick') {
    const rear = 24;
    state.slicks.push({
      x: kart.x - Math.cos(kart.angle) * rear,
      y: kart.y - Math.sin(kart.angle) * rear,
      life: 12,
      active: true
    });
    return { type: 'slick' };
  }
  return null;
}

export function updateShells(shells, karts, dt, onHit) {
  for (const sh of shells) {
    if (!sh.active) continue;
    sh.life -= dt;
    if (sh.life <= 0) { sh.active = false; continue; }
    sh.x += Math.cos(sh.angle) * sh.speed * dt;
    sh.y += Math.sin(sh.angle) * sh.speed * dt;
    for (const k of karts) {
      if (k.id === sh.owner) continue;
      if (Math.hypot(k.x - sh.x, k.y - sh.y) < 22) {
        if (k.shield) {
          k.shield = false;
        } else {
          k.spinTimer = 1.15;
          k.speed *= 0.42;
        }
        sh.active = false;
        if (onHit) onHit(k, sh);
        break;
      }
    }
  }
  return shells.filter((s) => s.active);
}

export function updateSlicks(slicks, karts, dt) {
  for (const sl of slicks) {
    if (!sl.active) continue;
    sl.life -= dt;
    if (sl.life <= 0) { sl.active = false; continue; }
    for (const k of karts) {
      if (Math.hypot(k.x - sl.x, k.y - sl.y) < 24) {
        if (k.shield) {
          k.shield = false;
          sl.active = false;
        } else {
          k.spinTimer = Math.max(k.spinTimer, 0.9);
          k.speed *= 0.68;
          sl.active = false;
        }
        break;
      }
    }
  }
  return slicks.filter((s) => s.active);
}