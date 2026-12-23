// Aurora Kart Cup - race HUD and screens.
import { progressAlong } from './track-circuit.js';

export function clearButtons(state) {
  state.buttons = [];
}
export function addButton(state, x, y, w, h, label, action, variant = 'primary') {
  state.buttons.push({ x, y, w, h, label, action, variant });
}

export function drawButton(ctx, b) {
  ctx.save();
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  if (b.variant === 'primary') {
    grad.addColorStop(0, '#7df9ff');
    grad.addColorStop(1, '#ff4fd8');
  } else {
    grad.addColorStop(0, '#2a3a6a');
    grad.addColorStop(1, '#131a3a');
  }
  ctx.fillStyle = grad;
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 18;
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.stroke();
  ctx.fillStyle = '#050b1f';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTitle(ctx, state) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.save();
  ctx.fillStyle = 'rgba(5,11,31,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7df9ff';
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 28;
  ctx.font = 'bold 62px monospace';
  ctx.fillText('AURORA KART CUP', W / 2, H * 0.32);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff4fd8';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('Neon glacier circuit  -  3 laps  -  8 karts', W / 2, H * 0.4);
  ctx.fillStyle = '#cfefff';
  ctx.font = '16px monospace';
  ctx.fillText('WASD / Arrows move   Shift drift   Space/E item   M mute', W / 2, H * 0.48);
  ctx.fillText('Frozen Lake shortcut: slippery, risky, signposted in-game', W / 2, H * 0.53);
  addButton(state, W / 2 - 110, H * 0.62, 220, 56, 'START RACE', 'start');
  ctx.restore();
}

export function drawCountdown(ctx, state) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const t = state.countdown;
  let text = '';
  if (t > 2) text = '3';
  else if (t > 1) text = '2';
  else if (t > 0) text = '1';
  else text = 'GO!';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 120px monospace';
  ctx.fillStyle = text === 'GO!' ? '#7df9ff' : '#ff4fd8';
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = 40;
  ctx.fillText(text, W / 2, H / 2);
  ctx.shadowBlur = 0;
  ctx.restore();
}

export function drawHUD(ctx, state) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const kart = state.karts[0];
  const lap = state.lapState.laps[0] ?? 0;
  const total = 3;
  const lapText = state.hudOverride?.lapText || `LAP ${Math.min(lap + (lap < total ? 1 : 0), total)}/${total}`;
  // Actually lap counts completed; during race show current lap number = laps+1 capped
  const currentLap = Math.min((state.lapState.laps[0] ?? 0) + 1, total);
  const lapDisplay = state.hudOverride?.lapText || `LAP ${currentLap}/${total}`;

  const pos = computePosition(kart, state);
  const posDisplay = state.hudOverride?.posText || `POS ${pos}/${state.karts.length}`;

  const speed = state.hudOverride?.speedText || `${Math.round(kart.speed)} px/s`;
  const itemText = state.hudOverride?.itemText || (kart.item ? kart.item.toUpperCase() : 'EMPTY');

  ctx.save();
  // top bar
  ctx.fillStyle = 'rgba(5,11,31,0.7)';
  ctx.fillRect(12, 12, 360, 92);
  ctx.strokeStyle = 'rgba(125,249,255,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 360, 92);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#7df9ff';
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 14;
  ctx.font = 'bold 34px monospace';
  ctx.fillText(lapDisplay, 24, 20);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ff4fd8';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(posDisplay, 24, 60);

  ctx.fillStyle = '#cfefff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(speed, 360, 22);

  // item slot
  ctx.fillStyle = 'rgba(5,11,31,0.7)';
  ctx.fillRect(W - 230, 12, 218, 74);
  ctx.strokeStyle = 'rgba(255,79,216,0.5)';
  ctx.strokeRect(W - 230, 12, 218, 74);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfefff';
  ctx.font = '14px monospace';
  ctx.fillText('ITEM (Space/E)', W - 121, 20);
  ctx.fillStyle = itemText === 'EMPTY' ? '#6a7fa8' : '#ffdf7a';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(itemText, W - 121, 48);

  // minimap
  drawMinimap(ctx, state, W - 170, H - 170, 150);

  // mute button
  addButton(state, W - 92, H - 44, 80, 34, state.muted ? 'UNMUTE' : 'MUTE', 'mute', 'secondary');

  // race time
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb7e8';
  ctx.font = '14px monospace';
  ctx.fillText(`TIME ${formatTime(state.lapState.raceTime)}`, 24, 112);

  ctx.restore();
}

function computePosition(kart, state) {
  // rank by lap then progress
  const ranks = state.karts.map((k) => ({
    id: k.id,
    score: (k.lap || state.lapState.laps[k.id] || 0) + (k.progress || state.lapState.progress[k.id] || 0)
  })).sort((a, b) => b.score - a.score);
  const idx = ranks.findIndex((r) => r.id === kart.id);
  return idx + 1;
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function drawMinimap(ctx, state, x, y, size) {
  // find bounds
  ctx.save();
  ctx.fillStyle = 'rgba(5,11,31,0.75)';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = 'rgba(125,249,255,0.4)';
  ctx.strokeRect(x, y, size, size);

  // track points normalized
  const pts = state.trackPoints || [];
  if (pts.length) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of pts) {
      minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
    }
    const pad = 20;
    const sx = (size - pad * 2) / (maxX - minX);
    const sy = (size - pad * 2) / (maxY - minY);
    const sc = Math.min(sx, sy);
    const ox = x + pad + ((size - pad*2) - (maxX - minX)*sc)/2;
    const oy = y + pad + ((size - pad*2) - (maxY - minY)*sc)/2;
    ctx.strokeStyle = 'rgba(125,249,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const px = ox + (p.x - minX) * sc;
      const py = oy + (p.y - minY) * sc;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();
    // dots
    for (const k of state.karts) {
      const px = ox + (k.x - minX) * sc;
      const py = oy + (k.y - minY) * sc;
      ctx.fillStyle = k.id === 0 ? '#7df9ff' : k.color || '#ff4fd8';
      ctx.beginPath();
      ctx.arc(px, py, k.id === 0 ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawResults(ctx, state) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.save();
  ctx.fillStyle = 'rgba(5,11,31,0.82)';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7df9ff';
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 26;
  ctx.font = 'bold 52px monospace';
  ctx.fillText('RACE RESULTS', W / 2, H * 0.12);
  ctx.shadowBlur = 0;

  const order = state.finishOrder && state.finishOrder.length ? state.finishOrder : state.karts.slice().sort((a,b) => {
    const sa = (a.finished ? 1000 : 0) + (a.lap||0) + (a.progress||0);
    const sb = (b.finished ? 1000 : 0) + (b.lap||0) + (b.progress||0);
    return sb - sa;
  });
  const top3 = order.slice(0, 3);

  // podium steps
  const podiumBaseY = H * 0.58;
  const stepW = 150;
  const steps = [
    { k: top3[1], x: W/2 - 190, h: 95, color: '#c0c0c0', label: '2' },
    { k: top3[0], x: W/2, h: 135, color: '#ffd36b', label: '1' },
    { k: top3[2], x: W/2 + 190, h: 70, color: '#cd7f32', label: '3' }
  ];
  for (const st of steps) {
    if (!st.k) continue;
    // step block
    ctx.fillStyle = st.color;
    ctx.shadowColor = st.color;
    ctx.shadowBlur = 18;
    ctx.fillRect(st.x - stepW/2, podiumBaseY - st.h, stepW, st.h);
    ctx.shadowBlur = 0;
    // top cap
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(st.x - stepW/2, podiumBaseY - st.h, stepW, 10);
    // kart dot
    ctx.fillStyle = st.k.color || '#7df9ff';
    ctx.shadowColor = st.k.color || '#7df9ff';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(st.x, podiumBaseY - st.h - 22, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(st.x, podiumBaseY - st.h - 22, 16, 0, Math.PI * 2);
    ctx.stroke();
    // name + time
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(st.k.name || `Kart ${st.k.id}`, st.x, podiumBaseY - st.h - 46);
    ctx.fillStyle = '#ffd36b';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${(st.k.finishTime || state.lapState.raceTime).toFixed(2)}s`, st.x, podiumBaseY - st.h - 64);
    // step number
    ctx.fillStyle = '#050b1f';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(st.label, st.x, podiumBaseY - st.h/2);
  }

  // results list (two columns) above restart button
  ctx.textAlign = 'left';
  ctx.font = '15px monospace';
  const listTop = H * 0.66;
  const colX = [W * 0.24, W * 0.56];
  order.forEach((k, i) => {
    const col = i < 4 ? 0 : 1;
    const row = i < 4 ? i : i - 4;
    const x = colX[col];
    const y = listTop + row * 22;
    ctx.fillStyle = i === 0 ? '#ffd36b' : '#cfefff';
    ctx.fillText(`${i+1}. ${k.name || 'Kart ' + k.id}`, x, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fb7e8';
    ctx.fillText(`${(k.finishTime || state.lapState.raceTime).toFixed(2)}s`, x + 150, y);
    ctx.textAlign = 'left';
  });

  addButton(state, W / 2 - 110, H * 0.88, 220, 50, 'RESTART', 'restart');
  ctx.restore();
}