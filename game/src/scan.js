// Scanning. One job: find what can be charted nearby, run the scan, and pay out the discovery.
import { SCAN, COMET_VELOCITY } from './config.js';
import { addLog } from './log.js';

function scannables(state) {
  const out = [];
  for (const p of state.planets) if (!p.scanned) out.push({ body: p, x: p.x, y: p.y, reach: p.radius + SCAN.range });
  for (const a of state.anomalies) if (!a.scanned) out.push({ body: a, x: a.x, y: a.y, reach: a.radius + SCAN.range });
  return out;
}

export function nearestScannable(state) {
  let best = null;
  let bestD = Infinity;
  for (const s of scannables(state)) {
    const d = Math.hypot(state.ship.x - s.x, state.ship.y - s.y) - s.reach;
    if (d < bestD) { bestD = d; best = { ...s, edge: d }; }
  }
  return best;
}

// How fast a scannable body itself moves: orbiters ride their orbit, the comet drifts.
export function targetVelocity(body) {
  if (body.orbit > 0) {
    return {
      x: -Math.sin(body.angle) * body.orbitSpeed * body.orbit,
      y: Math.cos(body.angle) * body.orbitSpeed * body.orbit,
    };
  }
  if (body.kind === 'comet') return { x: COMET_VELOCITY.x, y: COMET_VELOCITY.y };
  return { x: 0, y: 0 };
}

// A scan runs while the ship holds still enough, relative to its target — and while it
// runs, the ship matches the target's motion, so an orbiting world stays in range.
// Progress builds when the relative speed is low and leaks away when it is not, instead
// of resetting, so a fast approach can still settle into a scan.
export function updateScan(state, dt, wantScan) {
  const near = nearestScannable(state);
  if (!wantScan || !near || near.edge > 0) {
    if (state.scan) {
      state.scan.progress -= dt / SCAN.seconds;
      if (state.scan.progress <= 0) state.scan = null;
    }
    return;
  }
  const tv = targetVelocity(near.body);
  if (!state.scan || state.scan.body !== near.body) state.scan = { body: near.body, progress: 0 };
  const match = Math.min(1, 10 * dt);
  state.ship.vx += (tv.x - state.ship.vx) * match;
  state.ship.vy += (tv.y - state.ship.vy) * match;
  const rel = Math.hypot(state.ship.vx - tv.x, state.ship.vy - tv.y);
  state.scan.progress += (rel <= 80 ? dt : -dt) / SCAN.seconds;
  if (state.scan.progress <= 0) { state.scan = null; return; }
  state.events.push('scanning');
  if (state.scan.progress >= 1) resolveDiscovery(state, near.body);
}

function resolveDiscovery(state, body) {
  body.scanned = true;
  state.scan = null;
  state.credits += body.value;
  state.discoveries += 1;
  state.events.push('discovered');
  const label = body.kind === 'giant' || body.orbit !== undefined
    ? `Charted ${body.name} — ${body.resource} +${body.value}cr`
    : body.found;
  addLog(state, label);
  state.floats.push({ x: state.ship.x, y: state.ship.y - 30, text: `+${body.value}cr  ${body.name}`, life: 2.2 });
  if (state.discoveries >= state.totalPoints && !state.over) {
    state.over = true;
    state.floats.length = 0;
    state.overReason = 'charted';
    addLog(state, 'Sector fully charted — the Veil is mapped.');
  }
}
