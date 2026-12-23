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
  const archHeight = 132;
  const topA = { x: fl.a.x + nx * archHeight, y: fl.a.y + ny * archHeight };
  const topB = { x: fl.b.x + nx * archHeight, y: fl.b.y + ny * archHeight };
  const bannerH = 34;

  ctx.save();
  // checkered stripe on track
  const squares = 16;
  const sqW = len / squares;
  for (let i = 0; i < squares; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20,20,20,0.85)' : 'rgba(245,245,245,0.9)';
    const sx = fl.a.x + ux * (i * sqW);
    const sy = fl.a.y + uy * (i * sqW);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + ux * sqW, sy + uy * sqW);
    ctx.lineTo(sx + ux * sqW + nx * 12, sy + uy * sqW + ny * 12);
    ctx.lineTo(sx + nx * 12, sy + ny * 12);
    ctx.closePath();
    ctx.fill();
  }

  // posts
  ctx.strokeStyle = '#f2f2f2';
  ctx.lineWidth = 10;
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.moveTo(fl.a.x, fl.a.y);
  ctx.lineTo(topA.x, topA.y);
  ctx.moveTo(fl.b.x, fl.b.y);
  ctx.lineTo(topB.x, topB.y);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // banner
  ctx.save();
  ctx.translate(mid.x + nx * (archHeight + bannerH / 2), mid.y + ny * (archHeight + bannerH / 2));
  ctx.rotate(Math.atan2(uy, ux));
  ctx.fillStyle = '#f2f2f2';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 18;
  ctx.fillRect(-len / 2 - 8, -bannerH / 2, len + 16, bannerH);
  const bSq = len / 14;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#111' : '#f2f2f2';
    ctx.fillRect(-len / 2 + i * bSq, -bannerH / 2 + 4, bSq * 0.95, bannerH - 8);
  }
  ctx.restore();

  // FINISH text
  ctx.fillStyle = '#ff4fd8';
  ctx.shadowColor = '#ff4fd8';
  ctx.shadowBlur = 28;
  ctx.font = 'bold 38px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', mid.x + nx * (archHeight + bannerH + 30), mid.y + ny * (archHeight + bannerH + 30));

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