// Aurora Kart Cup - kart grid, entity helpers and collisions.
import { gridPositions } from './track-circuit.js';
import { createDriftState } from './drift-boost.js';

const KART_COLORS = ['#7df9ff','#ff4fd8','#ffd36b','#7dffc4','#ff8a65','#b39ddb','#80deea','#f48fb1'];
const KART_NAMES = ['Aurora','Comet','Blizzard','Nova','Frost','Pulse','Echo','Vanta'];

export { KART_COLORS, KART_NAMES };

export function makeKarts(rng) {
  const grid = gridPositions();
  return grid.map((g, i) => ({
    id: i,
    name: KART_NAMES[i],
    color: KART_COLORS[i],
    isPlayer: i === 0,
    x: g.x, y: g.y, angle: g.angle,
    speed: 0,
    maxSpeed: i === 0 ? 300 : 270 + Math.floor(rng() * 45),
    accel: i === 0 ? 520 : 460 + Math.floor(rng() * 60),
    brake: 720,
    turnRate: i === 0 ? 3.0 : 2.7,
    throttleInput: 0,
    steerInput: 0,
    driftInput: false,
    drift: createDriftState(),
    item: null,
    shield: false,
    spinTimer: 0,
    finished: false,
    finishTime: 0,
    lap: 0,
    progress: 0.96,
    prevX: g.x, prevY: g.y,
    aiPersonality: 0.9 + rng() * 0.2
  }));
}

export function resolveCollisions(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 36) {
        const nx = dx / d, ny = dy / d;
        const overlap = 36 - d;
        a.x -= nx * overlap * 0.5;
        a.y -= ny * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.y += ny * overlap * 0.5;
        const vax = Math.cos(a.angle) * a.speed;
        const vay = Math.sin(a.angle) * a.speed;
        const vbx = Math.cos(b.angle) * b.speed;
        const vby = Math.sin(b.angle) * b.speed;
        const van = vax * nx + vay * ny;
        const vbn = vbx * nx + vby * ny;
        const vat = vax - van * nx;
        const vatY = vay - van * ny;
        const vbt = vbx - vbn * nx;
        const vbtY = vby - vbn * ny;
        const newVan = vbn * 0.9;
        const newVbn = van * 0.9;
        const navx = newVan * nx + vat;
        const navy = newVan * ny + vatY;
        const nbvx = newVbn * nx + vbt;
        const nbvy = newVbn * ny + vbtY;
        a.speed = Math.hypot(navx, navy);
        a.angle = Math.atan2(navy, navx);
        b.speed = Math.hypot(nbvx, nbvy);
        b.angle = Math.atan2(nbvy, nbvx);
      }
    }
  }
}