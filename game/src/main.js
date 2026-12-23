// Aurora Kart Cup - main entry.
import * as track from './track-circuit.js';
import { makeKarts, resolveCollisions } from './kart-grid.js';
import { createDriftState, startDrift, updateDrift, releaseDrift, boostMultiplier, consumeBoost } from './drift-boost.js';
import * as items from './item-pickups.js';
import * as laps from './lap-counter.js';
import { updateAI } from './rival-ai.js';
import * as hud from './race-hud.js';
import { drawFrame } from './aurora-render.js';
import { RaceAudio } from './race-audio.js';

const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');
const seedParam = parseInt(params.get('seed') || '1', 10);

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6D2B79F5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createState(shotMode) {
  const rng = makeRng(seedParam);
  const karts = makeKarts(rng);
  const boxes = items.makeBoxes(track.itemBoxPositions());
  const lapState = laps.createLapState(karts.map((k) => k.id));
  for (const k of karts) {
    lapState.laps[k.id] = k.lap;
    lapState.progress[k.id] = k.progress;
  }
  const state = {
    seed: seedParam,
    shot: shotMode,
    shotType: shotMode,
    mode: shotMode ? 'shot' : 'title',
    time: 0,
    karts,
    boxes,
    shells: [],
    slicks: [],
    particles: [],
    confetti: [],
    lapState,
    audio: new RaceAudio(),
    muted: false,
    countdown: 0,
    lastCdInt: -1,
    raceStarted: false,
    finishedTriggered: false,
    finishFlash: 0,
    finishOrder: [],
    buttons: [],
    hudOverride: null,
    trackPoints: track.trackPoints,
    rng
  };
  if (shotMode) setupShot(state, shotMode);
  return state;
}

function setupShot(state, type) {
  const karts = state.karts;
  if (type === 'cover') {
    state.hudOverride = { lapText: 'LAP 1/3', posText: 'POS 3/8', speedText: '0 px/s', itemText: 'AURORA BOOST' };
    // ensure boxes active
    for (const b of state.boxes) b.active = true;
  } else if (type === 'drift') {
    for (let i = 0; i < karts.length; i++) {
      const p = track.pointAtProgress(0.34 + i * 0.018);
      karts[i].x = p.x;
      karts[i].y = p.y;
      karts[i].angle = p.angle;
      karts[i].speed = 255 + (i % 3) * 18;
      karts[i].lap = 1;
      karts[i].progress = 0.34 + i * 0.018;
      state.lapState.laps[karts[i].id] = 1;
      state.lapState.progress[karts[i].id] = karts[i].progress;
    }
    const player = karts[0];
    player.drift.drifting = true;
    player.drift.charge = 1.0;
    player.drift.boostTimer = 0.8;
    player.drift.sparks = [];
    for (let i = 0; i < 18; i++) {
      state.particles.push({ type: 'spark', x: player.x - 20 + (Math.random()-0.5)*10, y: player.y + (Math.random()-0.5)*10, life: 0.6, vx: -40, vy: (Math.random()-0.5)*60 });
    }
    player.item = 'shell';
    state.hudOverride = { lapText: 'LAP 2/3', posText: 'POS 2/8', speedText: '273 px/s', itemText: 'ICE SHELL' };
    for (const b of state.boxes) b.active = true;
  } else if (type === 'item') {
    for (let i = 0; i < karts.length; i++) {
      const p = track.pointAtProgress(0.5 + i * 0.012);
      karts[i].x = p.x;
      karts[i].y = p.y;
      karts[i].angle = p.angle;
      karts[i].speed = 230 + (i % 4) * 12;
      karts[i].lap = 1;
      karts[i].progress = 0.5 + i * 0.012;
      state.lapState.laps[karts[i].id] = 1;
      state.lapState.progress[karts[i].id] = karts[i].progress;
    }
    const player = karts[0];
    player.item = 'shell';
    // a shell in flight toward rival ahead
    state.shells.push({ x: player.x + 30, y: player.y, angle: player.angle, speed: 430, owner: player.id, life: 1.8, active: true });
    // one box picked
    if (state.boxes.length > 3) {
      state.boxes[3].active = false;
      state.boxes[3].respawn = 4.2;
    }
    state.particles.push({ type: 'pickup', x: player.x - 40, y: player.y, life: 0.8 });
    state.hudOverride = { lapText: 'LAP 2/3', posText: 'POS 4/8', speedText: '245 px/s', itemText: 'ICE SHELL' };
    for (const b of state.boxes) if (b.id !== 3) b.active = true;
  } else if (type === 'finish') {
    const finishTimes = [78.42, 80.15, 82.33, 84.07, 85.91, 87.64, 89.28, 91.05];
    for (let i = 0; i < karts.length; i++) {
      const prog = 0.985 - i * 0.004;
      const p = track.pointAtProgress(prog);
      karts[i].x = p.x;
      karts[i].y = p.y;
      karts[i].angle = p.angle;
      karts[i].speed = 230 + (i % 3) * 12;
      karts[i].lap = 3;
      karts[i].progress = prog;
      karts[i].finished = true;
      karts[i].finishTime = finishTimes[i];
      state.lapState.laps[karts[i].id] = 3;
      state.lapState.progress[karts[i].id] = prog;
    }
    state.finishOrder = karts.slice().sort((a, b) => a.finishTime - b.finishTime);
    // confetti
    for (let i = 0; i < 120; i++) {
      state.confetti.push({
        x: Math.random() * 1280,
        y: Math.random() * 300,
        vx: (Math.random()-0.5)*120,
        vy: 80 + Math.random()*120,
        color: ['#7df9ff','#ff4fd8','#ffd36b','#7dffc4'][Math.floor(Math.random()*4)],
        life: 3
      });
    }
    state.mode = 'finished';
    state.hudOverride = { lapText: 'LAP 3/3', posText: 'POS 1/8', speedText: '312 px/s', itemText: 'EMPTY' };
  }
}

let state = createState(shotParam);

const keys = {};
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (e.key === ' ') e.preventDefault();
  if (e.code === 'Space' || k === 'e') {
    if (state.mode === 'racing' && state.karts[0].item) {
      const res = items.useItem(state.karts[0], state);
      if (res) {
        state.audio.playItem();
        if (res.type === 'boost') state.audio.playBoost();
      }
    }
  }
  if (k === 'm') toggleMute();
  if (k === 'enter' && state.mode === 'title') startCountdown();
});
window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

canvas.addEventListener('click', (e) => {
  state.audio.ensure();
  if (state.muted) state.audio.setMuted(true);
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  for (const b of state.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.action === 'start') startCountdown();
      else if (b.action === 'restart') restart();
      else if (b.action === 'mute') toggleMute();
    }
  }
});

function startCountdown() {
  if (state.mode !== 'title' && state.mode !== 'shot') return;
  if (state.shot) return;
  state.mode = 'countdown';
  state.countdown = 3.0;
  state.lastCdInt = -1;
  state.audio.ensure();
  state.audio.playCountdown('3');
}

function restart() {
  state = createState(null);
}

function toggleMute() {
  state.muted = !state.muted;
  state.audio.ensure();
  state.audio.setMuted(state.muted);
}

function updateParticles(s, dt) {
  for (const p of s.particles) {
    p.life -= dt;
    if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; }
  }
  s.particles = s.particles.filter((p) => p.life > 0);
  if (s.confetti) {
    for (const c of s.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 40 * dt;
      c.life -= dt;
    }
    s.confetti = s.confetti.filter((c) => c.life > 0);
  }
}


function updateGame(dt) {
  state.time += dt;
  if (state.mode === 'shot') {
    items.respawnBoxes(state.boxes, dt);
    updateParticles(state, dt);
    state.audio.updateEngine(0, 300);
    return;
  }
  if (state.mode === 'title') {
    items.respawnBoxes(state.boxes, dt);
    updateParticles(state, dt);
    return;
  }
  if (state.mode === 'countdown') {
    items.respawnBoxes(state.boxes, dt);
    updateParticles(state, dt);
    const ci = Math.ceil(state.countdown);
    if (ci !== state.lastCdInt) {
      state.audio.playCountdown(ci > 0 ? String(ci) : 'GO!');
      state.lastCdInt = ci;
    }
    state.countdown -= dt;
    if (state.countdown <= 0) {
      state.countdown = 0;
      state.mode = 'racing';
      state.raceStarted = true;
      state.lapState.raceTime = 0;
    }
    return;
  }
  if (state.mode !== 'racing') {
    if (state.mode === 'finished') {
      updateParticles(state, dt);
      // confetti already in particles? use confetti array
      if (state.confetti && state.confetti.length) {
        for (const c of state.confetti) {
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.vy += 40 * dt;
          c.life -= dt;
        }
        state.confetti = state.confetti.filter((c) => c.life > 0);
      }
    }
    return;
  }

  // racing
  const s = state;
  s.lapState.raceTime += dt;
  const player = s.karts[0];

  // player input
  if (!player.finished && player.spinTimer <= 0) {
    player.throttleInput = (keys['w'] || keys['arrowup']) ? 1 : ((keys['s'] || keys['arrowdown']) ? -1 : 0);
    player.steerInput = ((keys['d'] || keys['arrowright']) ? 1 : 0) - ((keys['a'] || keys['arrowleft']) ? 1 : 0);
    player.driftInput = !!(keys['shift']) && Math.abs(player.steerInput) > 0 && player.speed > 130;
  } else {
    player.throttleInput = 0;
    player.steerInput = 0;
    player.driftInput = false;
  }

  // AI
  for (const k of s.karts) {
    if (k.isPlayer) continue;
    if (!k.finished) updateAI(k, s, dt);
  }

  // update each kart physics
  for (const kart of s.karts) {
    if (kart.finished) {
      kart.speed *= 0.95;
      continue;
    }
    const drift = kart.drift;
    // spin timer
    if (kart.spinTimer > 0) {
      kart.spinTimer -= dt;
      kart.throttleInput = 0;
      kart.steerInput = kart.spinTimer > 0 ? (kart.id % 2 === 0 ? 1 : -1) * 0.8 : 0;
    }

    // drift start/release
    if (kart.driftInput) startDrift(kart, drift);
    else if (drift.drifting) releaseDrift(kart, drift);

    updateDrift(kart, drift, kart.steerInput, dt, (x, y) => {
      s.particles.push({ type: 'spark', x, y, life: 0.3, vx: (Math.random()-0.5)*30, vy: (Math.random()-0.5)*30 });
    });
    consumeBoost(drift, dt);

    const surf = track.surfaceAt(kart.x, kart.y);
    const surfSpeed = track.surfaceSpeedFactor(surf);
    const surfFric = track.surfaceFriction(surf);
    const surfSteer = track.surfaceSteerFactor(surf);
    const maxSpeedEff = kart.maxSpeed * surfSpeed * (drift.drifting ? 0.95 : 1) * boostMultiplier(drift);

    // throttle/brake
    if (kart.throttleInput > 0) {
      kart.speed += kart.accel * kart.throttleInput * dt * (drift.drifting ? 0.85 : 1);
    } else if (kart.throttleInput < 0) {
      kart.speed -= kart.brake * dt;
    } else {
      kart.speed *= Math.pow(surfFric, dt * 60);
    }
    if (drift.drifting) {
      kart.speed *= Math.pow(0.985, dt * 60);
    }

    // steering
    if (Math.abs(kart.speed) > 10) {
      const turn = kart.turnRate * surfSteer * (drift.drifting ? 1.35 : 1) * Math.min(1, Math.abs(kart.speed) / Math.max(1, maxSpeedEff));
      kart.angle += kart.steerInput * turn * dt;
    }

    // clamp
    if (kart.speed > maxSpeedEff) kart.speed = maxSpeedEff;
    if (kart.speed < -kart.maxSpeed * 0.35) kart.speed = -kart.maxSpeed * 0.35;

    // off-track nudge
    const dist = track.distanceToCenter(kart.x, kart.y);
    if (dist > track.TRACK_WIDTH / 2 + 2) {
      kart.speed *= Math.pow(0.82, dt * 60);
      const seg = track.nearestSegment(kart.x, kart.y);
      kart.x += (seg.px - kart.x) * Math.min(1, dt * 4);
      kart.y += (seg.py - kart.y) * Math.min(1, dt * 4);
    }

    // prev
    kart.prevX = kart.x;
    kart.prevY = kart.y;
    // move
    kart.x += Math.cos(kart.angle) * kart.speed * dt;
    kart.y += Math.sin(kart.angle) * kart.speed * dt;

    // progress
    kart.progress = track.progressAlong(kart.x, kart.y);

    // lap handling
    const crossed = laps.handleLap(kart, s.lapState, kart.prevX, kart.prevY, s.lapState.raceTime, track.TOTAL_LAPS);
    if (crossed) {
      if (kart.id === 0) {
        // lap complete sound
        s.audio.playTone(880, 0.12, 'triangle', 0.12);
      }
      if (kart.finished) {
        if (kart.id === 0) s.audio.playFinish();
      }
    }

    // item pickup
    const picked = items.tryPickup(kart, s.boxes, s.rng);
    if (picked) {
      s.audio.playPickup();
      s.particles.push({ type: 'pickup', x: kart.x, y: kart.y, life: 0.6 });
    }
  }

  resolveCollisions(s.karts);

  // shells/slicks
  s.shells = items.updateShells(s.shells, s.karts, dt, (k) => {
    s.audio.playHit();
    s.particles.push({ type: 'spark', x: k.x, y: k.y, life: 0.5, vx: 0, vy: 0 });
  });
  s.slicks = items.updateSlicks(s.slicks, s.karts, dt);

  // drift sparks particles from drift.sparks
  for (const kart of s.karts) {
    if (kart.drift && kart.drift.sparks) {
      for (const sp of kart.drift.sparks) {
        // avoid duplicates: only push newly created? We'll just render drift.sparks separately? aurora render doesn't. Convert:
      }
    }
  }
  // Instead, push drift sparks as particles when created (already in updateDrift? no). We'll render kart.drift.sparks by adding to particles each frame? Could duplicate. Skip; sparks already pushed via onSpark callback above.

  updateParticles(s, dt);
  items.respawnBoxes(s.boxes, dt);

  // finish flash
  if (player.finished) s.finishFlash = Math.max(0, s.finishFlash - dt);

  // race end
  if (!s.finishedTriggered && (player.finished || s.lapState.raceTime > 120)) {
    s.finishedTriggered = true;
    // build finish order
    s.finishOrder = s.karts.slice().sort((a, b) => {
      const fa = a.finished ? 1 : 0;
      const fb = b.finished ? 1 : 0;
      if (fa !== fb) return fb - fa;
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      const sa = (a.lap || s.lapState.laps[a.id] || 0) + (a.progress || s.lapState.progress[a.id] || 0);
      const sb = (b.lap || s.lapState.laps[b.id] || 0) + (b.progress || s.lapState.progress[b.id] || 0);
      return sb - sa;
    });
    // confetti
    for (let i = 0; i < 160; i++) {
      s.confetti.push({
        x: Math.random() * 1280,
        y: Math.random() * 200,
        vx: (Math.random() - 0.5) * 160,
        vy: 100 + Math.random() * 160,
        color: ['#7df9ff','#ff4fd8','#ffd36b','#7dffc4','#ffffff'][Math.floor(Math.random()*5)],
        life: 4
      });
    }
    s.mode = 'finished';
    s.audio.playFinish();
  }

  // audio
  s.audio.updateEngine(player.speed, player.maxSpeed);
  s.audio.muted = s.muted;
}

// initial
let lastTime = 0;
function frame(ts) {
  if (!lastTime) lastTime = ts;
  let dt = (ts - lastTime) / 1000;
  lastTime = ts;
  if (dt > 0.05) dt = 0.05;
  updateGame(dt);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawFrame(ctx, state);

  hud.clearButtons(state);
  if (state.mode === 'title') hud.drawTitle(ctx, state);
  if (state.mode === 'countdown') {
    hud.drawHUD(ctx, state);
    hud.drawCountdown(ctx, state);
  }
  if (state.mode === 'racing' || state.mode === 'shot') hud.drawHUD(ctx, state);
  if (state.mode === 'finished') {
    hud.drawHUD(ctx, state);
    hud.drawResults(ctx, state);
  }
  // shot cover title overlay
  if (state.shotType === 'cover') {
    ctx.save();
    // dark translucent band behind title
    const band = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.22);
    band.addColorStop(0, 'rgba(2,6,23,0.78)');
    band.addColorStop(1, 'rgba(2,6,23,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, canvas.width, canvas.height * 0.22);
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 64px monospace';
    ctx.strokeText('AURORA KART CUP', canvas.width/2, canvas.height*0.11);
    ctx.fillStyle = '#7df9ff';
    ctx.fillText('AURORA KART CUP', canvas.width/2, canvas.height*0.11);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.font = 'bold 24px monospace';
    ctx.strokeText('Neon glacier circuit', canvas.width/2, canvas.height*0.17);
    ctx.fillStyle = '#ff4fd8';
    ctx.fillText('Neon glacier circuit', canvas.width/2, canvas.height*0.17);
    hud.addButton(state, canvas.width/2 - 110, canvas.height*0.62, 220, 56, 'START RACE', 'start');
    ctx.restore();
  }

  for (const b of state.buttons) hud.drawButton(ctx, b);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
