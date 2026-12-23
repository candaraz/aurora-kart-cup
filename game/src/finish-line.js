// Aurora Kart Cup - checkered finish arch/banner.
import { finishLineSegment, TRACK_WIDTH } from './track-circuit.js';

export function drawFinishArch(ctx, flash = 0) {
  const fl = finishLineSegment();
  const mid = { x: (fl.a.x + fl.b.x) / 2, y: (fl.a.y + fl.b.y) / 2 };
  const dx = fl.b.x - fl.a.x;
  const dy = fl.b.y - fl.a.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;
  const archHeight = 96;
  const topA = { x: fl.a.x + nx * archHeight, y: fl.a.y + ny * archHeight };
  const topB = { x: fl.b.x + nx * archHeight, y: fl.b.y + ny * archHeight };

  // posts
  ctx.save();
  ctx.strokeStyle = '#d8f7ff';
  ctx.lineWidth = 6;
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(fl.a.x, fl.a.y);
  ctx.lineTo(topA.x, topA.y);
  ctx.moveTo(fl.b.x, fl.b.y);
  ctx.lineTo(topB.x, topB.y);
  ctx.stroke();

  // banner
  ctx.fillStyle = flash > 0 ? '#ffffff' : '#f2f2f2';
  ctx.fillRect(Math.min(topA.x, topB.x) - 4, Math.min(topA.y, topB.y) - 8, Math.abs(topA.x - topB.x) + 8, 26);
  // checkered pattern
  const squares = 12;
  const sqW = len / squares;
  for (let i = 0; i < squares; i++) {
    if (i % 2 === 0) ctx.fillStyle = '#111';
    else ctx.fillStyle = '#fff';
    const sx = topA.x + ux * (i * sqW) + (i % 2 ? 0 : 0);
    const sy = topA.y + uy * (i * sqW);
    ctx.fillRect(sx, sy - 6, sqW * 0.9, 18);
  }
  ctx.fillStyle = '#ff4fd8';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FINISH', mid.x + nx * (archHeight + 18), mid.y + ny * (archHeight + 18));
  ctx.restore();
}

export function crossingFinish(prev, curr) {
  const fl = finishLineSegment();
  return segmentsIntersect(prev, curr, fl.a, fl.b);
}
function segmentsIntersect(a1, a2, b1, b2) {
  const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = cross(b1, b2, a1);
  const d2 = cross(b1, b2, a2);
  const d3 = cross(a1, a2, b1);
  const d4 = cross(a1, a2, b2);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}