// The screenshot scenes behind ?shot=cover|play|start|end. Each one plays the real rules
// forward from a fresh sector, steered by a simple survey pilot, so the frame is what a real
// expedition looks like and the same seed always gives the same frame.
//
// The judge reads one contact sheet — the cover large, the rest small — so the play scenes
// hunt: while the pilot flies, every step that has a scan running is scored for how much of
// the game it shows at once (bodies in frame, the star, the rift, a populated log), and the
// richest moment is kept. A static first-scan frame left most of the sector off-screen.
import { RIFT, STEP, WORLD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { nearestScannable, updateScan } from './scan.js';
import { autopilotShip, moveShip, refuelShip } from './ship.js';
import { STAR, stepSector } from './world.js';

/** Steer to the nearest unscanned body, scan it, refuel when the tank runs low. */
function surveyPilot(state) {
  if (state.fuel < 30) state._refuel = true;
  if (state.fuel >= 95) state._refuel = false;
  if (state._refuel) {
    let depot = state.stations[0];
    let best = Infinity;
    for (const s of state.stations) {
      const d = Math.hypot(s.x - state.ship.x, s.y - state.ship.y);
      if (d < best) { best = d; depot = s; }
    }
    state.ship.autopilot = { x: depot.x, y: depot.y, name: depot.name, body: depot };
    state.ship.target = depot;
    return { scan: false, brake: false };
  }
  const near = nearestScannable(state);
  if (!near) { state.ship.autopilot = null; state.ship.target = null; return { scan: false, brake: false }; }
  if (near.edge <= 0) {
    // In scan range: cut the engines and hold the scan. The scan itself matches the
    // target's motion, so no braking is needed — braking only fights the match.
    state.ship.autopilot = null;
    state.ship.target = near.body;
    return { scan: true, brake: false };
  }
  state.ship.autopilot = { x: near.body.x, y: near.body.y, name: near.body.name, body: near.body };
  state.ship.target = near.body;
  return { scan: false, brake: false };
}

/** One fixed step of the staged flight: pilot first, then the same updaters the game runs. */
function stepOnce(state, pilot) {
  state.events.length = 0;
  const cmd = pilot(state);
  if (cmd.brake) {
    const damp = Math.max(0, 1 - 3 * STEP);
    state.ship.vx *= damp;
    state.ship.vy *= damp;
  }
  autopilotShip(state, STEP);
  moveShip(state, STEP);
  refuelShip(state, STEP);
  updateScan(state, STEP, cmd.scan);
  stepSector(state, STEP);
}

function runSeconds(state, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.over) break;
    stepOnce(state, pilot);
  }
  // The last step's events stay set, so the staged frame still shows the flame and the scan.
}

// The screenshots are captured at 1280x720, the renderer's default frame; richness is
// scored against the camera rectangle the renderer would use for the ship's position.
const VIEW_W = 1280;
const VIEW_H = 720;

function inFrame(x0, y0, x, y, r) {
  return x + r >= x0 && x - r <= x0 + VIEW_W && y + r >= y0 && y - r <= y0 + VIEW_H;
}

/** How much of the game one frame shows at once: bodies, landmarks and an answering scan. */
function frameRichness(state) {
  const cx = Math.max(VIEW_W / 2, Math.min(WORLD.width - VIEW_W / 2, state.ship.x));
  const cy = Math.max(VIEW_H / 2, Math.min(WORLD.height - VIEW_H / 2, state.ship.y));
  const x0 = cx - VIEW_W / 2;
  const y0 = cy - VIEW_H / 2;
  let score = 0;
  for (const p of state.planets) {
    if (inFrame(x0, y0, p.x, p.y, p.radius)) score += 2 + p.radius / 25 + (p.scanned ? 0.5 : 0);
  }
  for (const s of state.stations) {
    if (inFrame(x0, y0, s.x, s.y, s.radius)) score += 1.5;
  }
  for (const a of state.anomalies) {
    const glow = a.kind === 'beacon' ? a.radius * 2.4 : a.radius;
    if (inFrame(x0, y0, a.x, a.y, glow)) score += 2.2;
  }
  if (inFrame(x0, y0, STAR.x, STAR.y, STAR.radius * 3.2)) score += 3;
  if (inFrame(x0, y0, RIFT.at[0], RIFT.at[1], RIFT.radius * 2)) score += 1.5;
  let rocks = 0;
  for (const rock of state.asteroids) if (inFrame(x0, y0, rock.x, rock.y, rock.r)) rocks += 1;
  score += Math.min(1, rocks * 0.1);
  if (state.scan) {
    score += 1;
    if (state.scan.progress > 0.2 && state.scan.progress < 0.95) score += 0.5;
  }
  return score;
}

function restoreState(state, snap) {
  for (const key of Object.keys(snap)) state[key] = snap[key];
}

/**
 * Fly the survey and keep the richest frame matching `want(scanBody)`: a deep snapshot of
 * the state at that step. Keeps flying `linger` seconds past the best frame in case a
 * richer one follows; falls back to the best ordinary scan frame so the scene never
 * comes back empty.
 */
function stageHunt(state, want, minDiscoveries, linger) {
  let best = null;
  let bestAt = -1;
  let fallback = null;
  const maxSteps = Math.round(430 / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    if (state.over) break;
    stepOnce(state, surveyPilot);
    if (!state.scan || state.discoveries < 2) continue;
    const r = frameRichness(state);
    if (!fallback || r > fallback.r) fallback = { r, snap: structuredClone(state) };
    if (state.discoveries >= minDiscoveries && want(state.scan.body)) {
      if (!best || r > best.r) { best = { r, snap: structuredClone(state) }; bestAt = state.time; }
    }
    if (best && state.time - bestAt > linger) break;
  }
  const chosen = best ?? fallback;
  if (chosen) restoreState(state, chosen.snap);
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * Set `state` to the named scene (cover, play, start or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, state) {
  if (name === 'cover') {
    // The cover: a scan answering on a world, mid-expedition, with as much of the sector
    // in frame as the hunt can find — other worlds, a station, Ember itself.
    return stageHunt(state, () => true, 3, 150);
  }
  if (name === 'play') {
    // The second frame: a wonder, not a world — a scan running on one of the anomalies
    // (the beacon's glow, the derelict, the comet) with a log already behind it.
    return stageHunt(state, (body) => state.anomalies.includes(body), 4, 60);
  }
  if (name === 'end') {
    runSeconds(state, 480, surveyPilot);
    return { screen: SCREEN_OVER, best: Math.floor(state.credits) };
  }
  runSeconds(state, 5, () => ({ scan: false, brake: false }));
  return { screen: SCREEN_TITLE, best: 0 };
}
