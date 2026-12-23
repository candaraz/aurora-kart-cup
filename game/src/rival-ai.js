// Aurora Kart Cup - rival AI.
import { progressAlong, pointAtProgress, distanceToCenter, isOnTrack, surfaceAt, surfaceSpeedFactor } from './track-circuit.js';
import { useItem } from './item-pickups.js';

function angleTo(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1);
}

function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function updateAI(kart, state, dt) {
  if (kart.finished || kart.spinTimer > 0) {
    if (kart.spinTimer > 0) kart.spinTimer -= dt;
    return;
  }
  const player = state.karts[0];
  // lookahead target along racing line
  const prog = progressAlong(kart.x, kart.y);
  const look = 0.012 + kart.speed / 9000;
  const target = pointAtProgress(prog + look);
  const desired = angleTo(kart.x, kart.y, target.x, target.y);

  // avoid nearby karts
  let steerAvoid = 0;
  for (const other of state.karts) {
    if (other.id === kart.id) continue;
    const d = Math.hypot(other.x - kart.x, other.y - kart.y);
    if (d < 46) {
      const a = angleTo(kart.x, kart.y, other.x, other.y);
      steerAvoid -= Math.sin(a - kart.angle) * (46 - d) / 46 * 0.9;
    }
  }

  const steerErr = normAngle(desired - kart.angle);
  let steer = Math.max(-1, Math.min(1, steerErr * 2.6 + steerAvoid));
  kart.steerInput = steer;

  // curvature estimate
  const ahead = pointAtProgress(prog + 0.02);
  const turn = Math.abs(normAngle(ahead.angle - kart.angle));
  const cornerFactor = Math.max(0.55, 1 - turn * 1.8);

  // rubber-banding based on lap/progress vs player
  const playerProg = (player.lap || 0) + (player.progress || 0);
  const aiProg = (kart.lap || 0) + (prog || 0);
  const gap = playerProg - aiProg;
  let rubber = 1;
  if (gap > 0.08) rubber = 1.08;
  else if (gap < -0.08) rubber = 0.95;

  const surf = surfaceAt(kart.x, kart.y);
  const baseMax = kart.maxSpeed * surfaceSpeedFactor(surf) * cornerFactor * rubber;
  if (kart.speed < baseMax - 10) kart.throttleInput = 1;
  else if (kart.speed > baseMax + 10) kart.throttleInput = 0.15;
  else kart.throttleInput = 0.6;

  // drift on corners
  if (turn > 0.35 && kart.speed > 170 && Math.abs(steer) > 0.4) {
    kart.driftInput = true;
  } else {
    kart.driftInput = false;
  }

  // item use
  if (kart.item) {
    const aheadRival = state.karts.find((o) => o.id !== kart.id && progressAlong(o.x, o.y) > prog && progressAlong(o.x, o.y) - prog < 0.08);
    if (kart.item === 'boost' && turn < 0.25 && kart.speed < kart.maxSpeed * 0.9) {
      useItem(kart, state);
      state.audio && state.audio.playItem();
    } else if (kart.item === 'shell' && aheadRival) {
      useItem(kart, state);
      state.audio && state.audio.playItem();
    } else if (kart.item === 'slick') {
      const behind = state.karts.find((o) => o.id !== kart.id && Math.hypot(o.x - kart.x, o.y - kart.y) < 90 && progressAlong(o.x,o.y) < prog);
      if (behind) {
        useItem(kart, state);
        state.audio && state.audio.playItem();
      }
    } else if (kart.item === 'shield') {
      // use if shell nearby
      const shellNear = state.shells && state.shells.some((s) => Math.hypot(s.x - kart.x, s.y - kart.y) < 120);
      if (shellNear) {
        useItem(kart, state);
        state.audio && state.audio.playItem();
      }
    }
  }
}