// Aurora Kart Cup - lap counting and timing.
import { finishLineSegment } from './track-circuit.js';

export function createLapState(kartIds) {
  const laps = {};
  const progress = {};
  const lapTimes = {};
  const lastCross = {};
  for (const id of kartIds) {
    laps[id] = 0;
    progress[id] = 0.96; // start grid before line
    lapTimes[id] = [];
    lastCross[id] = 0;
  }
  return { laps, progress, lapTimes, lastCross, raceStart: 0, raceTime: 0 };
}

export function updateProgress(state, karts) {
  for (const k of karts) {
    state.progress[k.id] = k.progress;
  }
}

function segmentsIntersect(a1, a2, b1, b2) {
  const d1 = cross(b1, b2, a1);
  const d2 = cross(b1, b2, a2);
  const d3 = cross(a1, a2, b1);
  const d4 = cross(a1, a2, b2);
  if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) return true;
  return false;
}
function cross(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

export function checkLapCrossing(kart, lapState, prevX, prevY) {
  const fl = finishLineSegment();
  if (prevX === undefined) return false;
  if (!segmentsIntersect({ x: prevX, y: prevY }, { x: kart.x, y: kart.y }, fl.a, fl.b)) return false;
  // forward direction check
  const tang = Math.atan2(trackTangentAtStart().y, trackTangentAtStart().x);
  // compute movement vector
  const mx = kart.x - prevX;
  const my = kart.y - prevY;
  const dot = mx * Math.cos(tang) + my * Math.sin(tang);
  return dot > 0;
}

import { trackPoints } from './track-circuit.js';
function trackTangentAtStart() {
  const a = trackPoints[trackPoints.length - 1];
  const b = trackPoints[0];
  return { x: b.x - a.x, y: b.y - a.y };
}

export function handleLap(kart, lapState, prevX, prevY, raceTime, totalLaps) {
  if (kart.finished) return false;
  const crossed = checkLapCrossing(kart, lapState, prevX, prevY);
  if (!crossed) return false;
  // avoid double counting too soon
  if (raceTime - (lapState.lastCross[kart.id] || 0) < 2.0) return false;
  lapState.lastCross[kart.id] = raceTime;
  const newLap = lapState.laps[kart.id] + 1;
  if (newLap <= totalLaps) {
    const lapTime = raceTime - (lapState.lapTimes[kart.id].length ? lapState.lapTimes[kart.id][lapState.lapTimes[kart.id].length-1].end : lapState.raceStart);
    // store simple
    lapState.lapTimes[kart.id].push({ lap: newLap, time: raceTime });
    lapState.laps[kart.id] = newLap;
    kart.lap = newLap;
    if (newLap >= totalLaps) {
      kart.finished = true;
      kart.finishTime = raceTime;
    }
    return true;
  }
  return false;
}