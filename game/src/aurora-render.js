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
  for (let i = 0; i < 220; i++) {
    const x = (i * 97) % W;
    const y = (i * 53) % (H * 0.58);
    const s = (i % 5 === 0) ? 2.6 : 1.3;
    ctx.fillStyle = i % 7 === 0 ? 'rgba(255,220,255,0.9)' : 'rgba(255,255,255,0.85)';
    ctx.fillRect(x, y, s, s);
  }

  // aurora ribbons
  drawAurora(ctx, state.time || 0, W, H);
  // darken very top so title stays readable while keeping ribbons below
  const topFade = ctx.createLinearGradient(0, 0, 0, H * 0.24);
  topFade.addColorStop(0, 'rgba(2,6,23,0.72)');
  topFade.addColorStop(1, 'rgba(2,6,23,0)');
  ctx.save();
  ctx.fillStyle = topFade;
  ctx.fillRect(0, 0, W, H * 0.24);
  ctx.restore();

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
    ctx.shadowBlur = 34;
    ctx.fillStyle = 'rgba(125,249,255,0.95)';
    roundRect2(ctx, -16, -16, 32, 32, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,79,216,0.95)';
    roundRect2(ctx, -9, -9, 18, 18, 5);
    ctx.fill();
    ctx.rotate(-b.spin);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 12;
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 1);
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
  // moon
  ctx.save();
  ctx.shadowColor = '#cfefff';
  ctx.shadowBlur = 40;
  ctx.fillStyle = '#eaf4ff';
  ctx.beginPath();
  ctx.arc(W * 0.78, H * 0.16, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(5,11,31,0.9)';
  ctx.beginPath();
  ctx.arc(W * 0.78 + 12, H * 0.16 - 6, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const bands = [
    { color: 'rgba(80,255,200,0.34)', y: 0.13, amp: 70, freq: 0.0028, speed: 0.35, thick: 0.12 },
    { color: 'rgba(255,80,200,0.30)', y: 0.2, amp: 85, freq: 0.0022, speed: 0.22, thick: 0.1 },
    { color: 'rgba(120,180,255,0.26)', y: 0.08, amp: 55, freq: 0.0036, speed: 0.5, thick: 0.08 },
    { color: 'rgba(180,255,120,0.22)', y: 0.27, amp: 60, freq: 0.0031, speed: 0.28, thick: 0.09 }
  ];
  for (const b of bands) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 6) {
      const y = H * b.y + Math.sin(x * b.freq + t * b.speed) * b.amp + Math.sin(x * b.freq * 2.1 + t * b.speed * 1.6) * (b.amp * 0.45);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    // thicken ribbon by drawing multiple offset lines
    for (let k = 0; k < 6; k++) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 18;
      ctx.strokeStyle = b.color;
      ctx.stroke();
      ctx.restore();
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
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // outer glow
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 30;
  ctx.strokeStyle = 'rgba(125,249,255,0.45)';
  ctx.lineWidth = TRACK_WIDTH + 18;
  strokeCenterline(ctx);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,79,216,0.3)';
  ctx.lineWidth = TRACK_WIDTH + 8;
  strokeCenterline(ctx);

  // ice surface with subtle gradient
  ctx.strokeStyle = '#0e2448';
  ctx.lineWidth = TRACK_WIDTH;
  strokeCenterline(ctx);
  ctx.strokeStyle = 'rgba(120,200,255,0.18)';
  ctx.lineWidth = TRACK_WIDTH - 12;
  strokeCenterline(ctx);

  // center dashed
  ctx.setLineDash([16, 20]);
  ctx.strokeStyle = 'rgba(200,240,255,0.45)';
  ctx.lineWidth = 2.5;
  strokeCenterline(ctx);
  ctx.setLineDash([]);

  // glowing edges
  ctx.strokeStyle = 'rgba(125,249,255,0.95)';
  ctx.lineWidth = 4;
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 16;
  strokeOffset(ctx, TRACK_WIDTH / 2 - 3);
  ctx.strokeStyle = 'rgba(255,79,216,0.95)';
  ctx.shadowColor = '#ff4fd8';
  strokeOffset(ctx, -TRACK_WIDTH / 2 + 3);
  ctx.shadowBlur = 0;

  // edge posts
  drawEdgePosts(ctx);
  ctx.restore();
}

function drawEdgePosts(ctx) {
  const pts = trackPoints;
  const step = 5;
  ctx.save();
  for (let i = 0; i < pts.length; i += step) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (const side of [1, -1]) {
      const px = a.x + nx * (TRACK_WIDTH / 2 + 4) * side;
      const py = a.y + ny * (TRACK_WIDTH / 2 + 4) * side;
      ctx.fillStyle = side > 0 ? '#7df9ff' : '#ff4fd8';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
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
  // pine forest clusters
  const clusters = [
    [120,150],[200,110],[980,120],[1080,150],[1180,210],[110,320],[100,520],[1230,420],
    [250,700],[420,730],[900,710],[1100,660],[160,610],[1090,300],[300,90],[820,90]
  ];
  for (const [cx,cy] of clusters) {
    for (let k = 0; k < 5; k++) {
      const x = cx + (k-2)*16 + ((k*37)%11-5);
      const y = cy + (k%3)*10;
      ctx.save();
      ctx.fillStyle = '#0b3d2e';
      ctx.beginPath();
      ctx.moveTo(x, y - 22 - (k%2)*6);
      ctx.lineTo(x - 12, y + 8);
      ctx.lineTo(x + 12, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#06271d';
      ctx.fillRect(x - 2, y + 8, 4, 9);
      ctx.restore();
    }
  }

  // snowbanks clusters
  ctx.save();
  ctx.fillStyle = 'rgba(230,245,255,0.85)';
  const banks = [[400,100],[700,90],[500,720],[820,700],[180,420],[1080,500],[640,80],[360,700]];
  for (const [x,y] of banks) {
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(x, y, 58, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 30, y + 8, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // frozen lake cracks
  ctx.save();
  ctx.strokeStyle = 'rgba(200,240,255,0.55)';
  ctx.lineWidth = 1.5;
  const lake = [[830,560],[1040,470],[980,390],[770,480]];
  ctx.beginPath();
  ctx.moveTo(860,520); ctx.lineTo(930,470); ctx.lineTo(980,430);
  ctx.moveTo(900,530); ctx.lineTo(960,480);
  ctx.moveTo(880,490); ctx.lineTo(940,440);
  ctx.stroke();
  ctx.restore();

  // grandstand at top
  ctx.save();
  const gx = 300, gy = 52, gw = 680, gh = 54;
  ctx.fillStyle = 'rgba(30,40,80,0.85)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = 'rgba(125,249,255,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(gx, gy, gw, gh);
  // crowd dots
  for (let i = 0; i < 120; i++) {
    const x = gx + 8 + (i % 40) * 16;
    const y = gy + 8 + Math.floor(i / 40) * 16;
    ctx.fillStyle = ['#ffd36b','#ff4fd8','#7df9ff','#ffffff'][i % 4];
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // floodlights
  for (let i = 0; i < 6; i++) {
    const x = gx + 60 + i * 110;
    const y = gy - 18;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // corner chevron signs
  const signs = [[980,560, -0.6],[1080,300, -1.8],[300,220, 2.0],[260,520, 1.2]];
  for (const [x,y,a] of signs) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = '#ffd36b';
    ctx.shadowColor = '#ffd36b';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(12, 0); ctx.lineTo(0, 14); ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#050b1f';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('>', 1, 0);
    ctx.restore();
  }
}

function drawKart(ctx, k, state) {
  // player highlight ring + YOU label (world space, counter-rotated)
  if (k.id === 0) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.strokeStyle = 'rgba(125,249,255,0.95)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#7df9ff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('YOU', 0, -32);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // body (34x20)
  ctx.fillStyle = k.color || '#ff4fd8';
  ctx.shadowColor = k.color || '#ff4fd8';
  ctx.shadowBlur = k.id === 0 ? 20 : 10;
  roundRect2(ctx, -17, -10, 34, 20, 6);
  ctx.fill();
  ctx.shadowBlur = 0;

  // white outline
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  roundRect2(ctx, -17, -10, 34, 20, 6);
  ctx.stroke();

  // seat
  ctx.fillStyle = 'rgba(20,20,40,0.7)';
  ctx.fillRect(-6, -6, 12, 12);

  // spoiler
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-19, -11, 6, 22);
  ctx.fillStyle = k.color || '#ff4fd8';
  ctx.fillRect(-21, -13, 4, 26);

  // wheels (4)
  ctx.fillStyle = '#111';
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  const wheels = [[-12,-12],[12,-12],[-12,8],[12,8]];
  for (const [wx,wy] of wheels) {
    ctx.fillRect(wx, wy, 7, 5);
    ctx.strokeRect(wx, wy, 7, 5);
  }

  // driver helmet
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(6, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = k.color || '#ff4fd8';
  ctx.beginPath();
  ctx.arc(7, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // boost flames
  if (k.drift && k.drift.boostTimer > 0) {
    ctx.fillStyle = '#7df9ff';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(-17, -7);
    ctx.lineTo(-38 - Math.random()*10, 0);
    ctx.lineTo(-17, 7);
    ctx.closePath();
    ctx.fill();
  }
  if (k.speed > k.maxSpeed * 0.95) {
    ctx.fillStyle = 'rgba(255,140,60,0.8)';
    ctx.beginPath();
    ctx.moveTo(-17, -5);
    ctx.lineTo(-30, 0);
    ctx.lineTo(-17, 5);
    ctx.closePath();
    ctx.fill();
  }

  // shield
  if (k.shield) {
    ctx.strokeStyle = 'rgba(120,255,220,0.9)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#7dffc4';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
  }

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