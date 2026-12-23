// Aurora Kart Cup - track circuit geometry and surface helpers.
export const TRACK_WIDTH = 92;
export const TOTAL_LAPS = 3;

const CONTROL = [
  [300, 620], [520, 640], [760, 620], [980, 600],
  [1080, 500], [1120, 360], [1080, 220], [960, 160],
  [760, 140], [520, 150], [300, 180], [200, 260],
  [180, 420], [220, 560]
];

function catmullRom(points, segs = 10) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let s = 0; s < segs; s++) {
      const t = s / segs;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (
        (2 * p1[0]) +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
      );
      const y = 0.5 * (
        (2 * p1[1]) +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
      );
      out.push({ x, y });
    }
  }
  return out;
}

export const centerline = catmullRom(CONTROL, 12);

// close loop explicitly
export const trackPoints = centerline.slice();

export function totalLength() {
  let len = 0;
  for (let i = 0; i < trackPoints.length; i++) {
    const a = trackPoints[i];
    const b = trackPoints[(i + 1) % trackPoints.length];
    len += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return len;
}

const TOTAL = totalLength();

export function segmentAt(i) {
  return { a: trackPoints[i], b: trackPoints[(i + 1) % trackPoints.length], i };
}

export function nearestSegment(x, y) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < trackPoints.length; i++) {
    const a = trackPoints[i];
    const b = trackPoints[(i + 1) % trackPoints.length];
    const vx = b.x - a.x, vy = b.y - a.y;
    const wx = x - a.x, wy = y - a.y;
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy + 1e-9)));
    const px = a.x + vx * t;
    const py = a.y + vy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < bestDist) {
      bestDist = d;
      best = { i, t, px, py, d, a, b, vx, vy };
    }
  }
  return best;
}

export function distanceToCenter(x, y) {
  return nearestSegment(x, y).d;
}

export function isOnTrack(x, y) {
  return distanceToCenter(x, y) <= TRACK_WIDTH / 2 + 6;
}

// Frozen lake shortcut polygon (slippery).
export const FROZEN_LAKE = [
  { x: 830, y: 560 },
  { x: 1040, y: 470 },
  { x: 980, y: 390 },
  { x: 770, y: 480 }
];

export function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function surfaceAt(x, y) {
  if (pointInPolygon(x, y, FROZEN_LAKE)) return 'ice';
  if (!isOnTrack(x, y)) return 'snow';
  return 'track';
}

export function surfaceSpeedFactor(surface) {
  if (surface === 'snow') return 0.52;
  if (surface === 'ice') return 1.08;
  return 1;
}

export function surfaceFriction(surface) {
  if (surface === 'snow') return 0.86;
  if (surface === 'ice') return 0.992;
  return 0.975;
}

export function surfaceSteerFactor(surface) {
  if (surface === 'snow') return 0.78;
  if (surface === 'ice') return 0.62;
  return 1;
}

export function progressAlong(x, y) {
  const seg = nearestSegment(x, y);
  // cumulative length to segment start
  let len = 0;
  for (let i = 0; i < seg.i; i++) {
    const a = trackPoints[i];
    const b = trackPoints[(i + 1) % trackPoints.length];
    len += Math.hypot(b.x - a.x, b.y - a.y);
  }
  const segLen = Math.hypot(seg.b.x - seg.a.x, seg.b.y - seg.a.y);
  len += segLen * seg.t;
  return len / TOTAL;
}

export function pointAtProgress(t) {
  t = ((t % 1) + 1) % 1;
  const target = t * TOTAL;
  let len = 0;
  for (let i = 0; i < trackPoints.length; i++) {
    const a = trackPoints[i];
    const b = trackPoints[(i + 1) % trackPoints.length];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (len + segLen >= target || i === trackPoints.length - 1) {
      const rem = Math.max(0, target - len);
      const u = segLen > 0 ? rem / segLen : 0;
      return {
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        angle: Math.atan2(b.y - a.y, b.x - a.x)
      };
    }
    len += segLen;
  }
  return { x: trackPoints[0].x, y: trackPoints[0].y, angle: 0 };
}

export function tangentAtProgress(t) {
  const p = pointAtProgress(t);
  return p.angle;
}

// Finish line segment across track at progress 0.
export function finishLineSegment() {
  const p0 = trackPoints[trackPoints.length - 1];
  const p1 = trackPoints[0];
  // perpendicular-ish: use normal to tangent at 0
  const tang = Math.atan2(trackPoints[1].y - trackPoints[0].y, trackPoints[1].x - trackPoints[0].x);
  const nx = -Math.sin(tang);
  const ny = Math.cos(tang);
  const half = TRACK_WIDTH / 2 + 18;
  const cx = trackPoints[0].x;
  const cy = trackPoints[0].y;
  return {
    a: { x: cx + nx * half, y: cy + ny * half },
    b: { x: cx - nx * half, y: cy - ny * half }
  };
}

export function gridPositions() {
  const fl = finishLineSegment();
  const tang = Math.atan2(trackPoints[1].y - trackPoints[0].y, trackPoints[1].x - trackPoints[0].x);
  const fx = Math.cos(tang);
  const fy = Math.sin(tang);
  const nx = -Math.sin(tang);
  const ny = Math.cos(tang);
  const positions = [];
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col <= 0; col++) {
      const lateral = (col === -1 ? -1 : 1) * 26;
      const back = (row + 1) * 52 + 34;
      positions.push({
        x: trackPoints[0].x - fx * back + nx * lateral,
        y: trackPoints[0].y - fy * back + ny * lateral,
        angle: tang
      });
    }
  }
  // order: rows, left/right
  return positions;
}

export function itemBoxPositions() {
  const spots = [0.08, 0.16, 0.24, 0.33, 0.42, 0.51, 0.6, 0.69, 0.78, 0.88];
  return spots.map((t) => {
    const p = pointAtProgress(t);
    return { x: p.x, y: p.y, t };
  });
}

export function racingLinePoints() {
  return trackPoints;
}