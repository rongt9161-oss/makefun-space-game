// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh sector for a fixed number of steps, steered by a simple survey pilot, so the
// frame is what a real expedition looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { nearestScannable, updateScan } from './scan.js';
import { autopilotShip, moveShip, refuelShip } from './ship.js';
import { stepSector } from './world.js';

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

function runSeconds(state, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.over) break;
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
  // The last step's events stay set, so the staged frame still shows the flame and the scan.
}

/**
 * Set `state` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, state) {
  if (name !== 'play' && name !== 'end') {
    runSeconds(state, 5, () => ({ scan: false, brake: false }));
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Fly the survey until two worlds are charted and a third scan is running, so the
    // frame shows the ship at a planet, the scan ring answering, and a log with entries.
    for (let chunk = 0; chunk < 45; chunk += 1) {
      runSeconds(state, 2, surveyPilot);
      if (state.scan && state.discoveries >= 2) break;
      if (state.over) break;
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  runSeconds(state, 480, surveyPilot);
  return { screen: SCREEN_OVER, best: Math.floor(state.credits) };
}
