// Aurora Kart Cup - rendering.
import { centerline, trackPoints, TRACK_WIDTH, FROZEN_LAKE, isOnTrack, surfaceAt, pointAtProgress } from './track-circuit.js';
import { drawFinishArch } from './finish-line.js';

export function drawFrame(ctx, state) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.save();
  // background
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#020617');
  g.addColorStop(0.45, '#0a1f4a');
  g.addColorStop(1, '#07122b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // stars
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 97) % W;
    const y = (i * 53) % (H * 0.55);
    ctx.fillRect(x, y, 1.4, 1.4);
  }

  // aurora ribbons
  drawAurora(ctx, state.time || 0, W, H);

  // slight angle
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(1, 0.86);
  ctx.translate(-W / 2, -H / 2);

  // snow ground texture
  ctx.fillStyle = 'rgba(180,220,255,0.04)';
  for (let i = 0; i < 400; i++) {
    const x = (i * 131) % W;
    const y = (i * 79) % H;
    ctx.fillRect(x, y, 2, 2);
  }

  // track snow off-track already background; draw track base
  drawTrack(ctx);

  // frozen lake overlay
  ctx.save();
  ctx.fillStyle = 'rgba(120,220,255,0.28)';
  ctx.strokeStyle = 'rgba(180,240,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  FROZEN_LAKE.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(200,240,255,0.9)';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  const fcx = FROZEN_LAKE.reduce((s,p)=>s+p.x,0)/FROZEN_LAKE.length;
  const fcy = FROZEN_LAKE.reduce((s,p)=>s+p.y,0)/FROZEN_LAKE.length;
  ctx.fillText('FROZEN LAKE', fcx, fcy);
  ctx.fillText('SHORTCUT', fcx, fcy + 14);
  ctx.restore();

  // scenery
  drawScenery(ctx);

  // item boxes
  for (const b of state.boxes || []) {
    if (!b.active) continue;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.spin);
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#7df9ff';
    ctx.fillRect(-12, -12, 24, 24);
    ctx.fillStyle = '#ff4fd8';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  // slicks
  for (const sl of state.slicks || []) {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#6bffb0';
    ctx.beginPath();
    ctx.ellipse(sl.x, sl.y, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // shells
  for (const sh of state.shells || []) {
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.angle);
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#e8faff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // karts
  for (const k of state.karts || []) {
    drawKart(ctx, k, state);
  }

  // particles
  for (const p of state.particles || []) {
    drawParticle(ctx, p);
  }

  // finish arch
  drawFinishArch(ctx, state.finishFlash || 0);

  ctx.restore(); // angle

  // confetti in screen space
  if (state.confetti) {
    for (const c of state.confetti) {
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, 6, 10);
    }
  }

  ctx.restore(); // background? Actually outer save
}

function drawAurora(ctx, t, W, H) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const bands = [
    { color: 'rgba(80,255,200,0.18)', y: 0.18, amp: 40, freq: 0.004, speed: 0.4 },
    { color: 'rgba(255,80,200,0.16)', y: 0.26, amp: 55, freq: 0.003, speed: 0.25 },
    { color: 'rgba(120,180,255,0.14)', y: 0.12, amp: 30, freq: 0.005, speed: 0.6 }
  ];
  for (const b of bands) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) {
      const y = H * b.y + Math.sin(x * b.freq + t * b.speed) * b.amp + Math.sin(x * b.freq * 2.3 + t * b.speed * 1.7) * (b.amp * 0.4);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineTo(W, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = b.color;
    ctx.fill();
  }
  ctx.restore();
}

function drawTrack(ctx) {
  // glow edge
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = 'rgba(125,249,255,0.35)';
  ctx.lineWidth = TRACK_WIDTH + 14;
  strokeCenterline(ctx);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,79,216,0.25)';
  ctx.lineWidth = TRACK_WIDTH + 6;
  strokeCenterline(ctx);

  // track surface
  ctx.strokeStyle = '#102a52';
  ctx.lineWidth = TRACK_WIDTH;
  strokeCenterline(ctx);

  // center dashed
  ctx.setLineDash([18, 22]);
  ctx.strokeStyle = 'rgba(200,240,255,0.35)';
  ctx.lineWidth = 2;
  strokeCenterline(ctx);
  ctx.setLineDash([]);

  // edges glow lines
  ctx.strokeStyle = 'rgba(125,249,255,0.9)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 12;
  strokeOffset(ctx, TRACK_WIDTH / 2 - 2);
  ctx.strokeStyle = 'rgba(255,79,216,0.9)';
  ctx.shadowColor = '#ff4fd8';
  strokeOffset(ctx, -TRACK_WIDTH / 2 + 2);
  ctx.restore();
}

function strokeCenterline(ctx) {
  ctx.beginPath();
  trackPoints.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath();
  ctx.stroke();
}

function strokeOffset(ctx, off) {
  // approximate by drawing centerline shifted? Instead draw same line with lineWidth small at offset impossible.
  // We'll draw a second path using normal offsets per segment.
  ctx.beginPath();
  for (let i = 0; i < trackPoints.length; i++) {
    const a = trackPoints[i];
    const b = trackPoints[(i + 1) % trackPoints.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const x = a.x + nx * off;
    const y = a.y + ny * off;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
}

function drawScenery(ctx) {
  // pine trees
  const trees = [
    [150,120],[220,90],[980,110],[1080,130],[1180,200],[120,300],[100,500],[1220,420],
    [260,700],[420,720],[900,700],[1100,650],[150,600],[1080,300]
  ];
  for (const [x,y] of trees) {
    ctx.save();
    ctx.fillStyle = '#0b3d2e';
    ctx.beginPath();
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x - 14, y + 10);
    ctx.lineTo(x + 14, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#06271d';
    ctx.fillRect(x - 3, y + 10, 6, 12);
    ctx.restore();
  }
  // snowbanks
  ctx.save();
  ctx.fillStyle = 'rgba(230,245,255,0.85)';
  const banks = [[400,100],[700,90],[500,720],[820,700],[180,420],[1080,500]];
  for (const [x,y] of banks) {
    ctx.beginPath();
    ctx.ellipse(x, y, 46, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // grandstand lights at top
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const x = 260 + i * 46;
    const y = 78;
    ctx.fillStyle = i % 3 === 0 ? '#7df9ff' : (i % 3 === 1 ? '#ff4fd8' : '#ffd36b');
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawKart(ctx, k, state) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // body
  ctx.fillStyle = k.color || '#ff4fd8';
  ctx.shadowColor = k.color || '#ff4fd8';
  ctx.shadowBlur = k.id === 0 ? 18 : 8;
  roundRect2(ctx, -18, -12, 36, 24, 6);
  ctx.fill();
  ctx.shadowBlur = 0;

  // cockpit
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-4, -6, 12, 12);

  // wheels
  ctx.fillStyle = '#111';
  ctx.fillRect(-16, -15, 8, 5);
  ctx.fillRect(-16, 10, 8, 5);
  ctx.fillRect(10, -15, 8, 5);
  ctx.fillRect(10, 10, 8, 5);

  // boost flames
  if (k.drift && k.drift.boostTimer > 0) {
    ctx.fillStyle = '#7df9ff';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-18, -6);
    ctx.lineTo(-34 - Math.random()*8, 0);
    ctx.lineTo(-18, 6);
    ctx.closePath();
    ctx.fill();
  }
  if (k.speed > k.maxSpeed * 0.95) {
    ctx.fillStyle = 'rgba(255,120,60,0.7)';
    ctx.beginPath();
    ctx.moveTo(-18, -4);
    ctx.lineTo(-28, 0);
    ctx.lineTo(-18, 4);
    ctx.closePath();
    ctx.fill();
  }

  // shield
  if (k.shield) {
    ctx.strokeStyle = 'rgba(120,255,220,0.8)';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#7dffc4';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  // spin visual
  if (k.spinTimer > 0) {
    ctx.rotate(k.spinTimer * 8);
  }
  ctx.restore();
}

function roundRect2(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawParticle(ctx, p) {
  ctx.save();
  if (p.type === 'boostFlame') {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = '#7df9ff';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.type === 'shieldPop') {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.strokeStyle = '#7dffc4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 30 * (1 - p.life), 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.type === 'spark') {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = '#ffd36b';
    ctx.fillRect(p.x, p.y, 3, 3);
  } else if (p.type === 'pickup') {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = '#ffdf7a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10 * (1.2 - p.life), 0, Math.PI * 2);
    ctx.fill();
  } else if (p.type === 'confetti') {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 5, 9);
  }
  ctx.restore();
}