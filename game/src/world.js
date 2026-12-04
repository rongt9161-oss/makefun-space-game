// The sector. One job: build the Veil from a seed and advance everything in it except the ship.
import { ANOMALIES, ASTEROID_COUNT, COMET_VELOCITY, EXPEDITION_SECONDS, PLANETS, SHIP, STATIONS, WORLD } from './config.js';
import { addLog } from './log.js';

export const STAR = { x: WORLD.width / 2, y: WORLD.height / 2, radius: 96 };

export function generateSector(rng) {
  const planets = PLANETS.map((def, index) => {
    const angle = rng.range(0, Math.PI * 2);
    const orbitSpeed = def.orbit === 0 ? 0 : (14 / Math.sqrt(def.orbit)) * (rng.next() < 0.5 ? 1 : 1);
    const at = def.fixed ?? [STAR.x + Math.cos(angle) * def.orbit, STAR.y + Math.sin(angle) * def.orbit];
    return {
      id: `planet-${index}`, name: def.name, kind: def.kind, orbit: def.orbit,
      angle, orbitSpeed: orbitSpeed * 0.12, radius: def.radius,
      resource: def.resource, value: def.value,
      base: def.base, dark: def.dark, light: def.light,
      x: at[0], y: at[1], scanned: false,
      // Surface detail, fixed at generation so the planet always looks the same.
      spots: Array.from({ length: def.kind === 'giant' ? 0 : 9 }, () => ({
        a: rng.range(0, Math.PI * 2), d: rng.range(0, 0.7), r: rng.range(0.08, 0.22),
      })),
      bands: def.kind === 'giant'
        ? Array.from({ length: 6 }, (_, i) => ({ y: -0.7 + i * 0.28, tone: rng.range(-0.25, 0.25) }))
        : [],
    };
  });
  const anomalies = ANOMALIES.map((def) => ({
    id: def.id, name: def.name, kind: def.kind, x: def.at[0], y: def.at[1],
    radius: def.radius, value: def.value, found: def.found, scanned: false,
    phase: rng.range(0, Math.PI * 2),
  }));
  const stations = STATIONS.map((def) => ({
    id: def.id, name: def.name, x: def.at[0], y: def.at[1], radius: def.radius,
  }));
  const belt = { inner: 660, outer: 830 };
  const asteroids = Array.from({ length: ASTEROID_COUNT }, () => {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(belt.inner, belt.outer);
    return {
      x: STAR.x + Math.cos(a) * r, y: STAR.y + Math.sin(a) * r,
      vx: -Math.sin(a) * rng.range(6, 16), vy: Math.cos(a) * rng.range(6, 16),
      r: rng.range(5, 15), rot: rng.range(0, Math.PI * 2), vr: rng.range(-0.6, 0.6),
      verts: Array.from({ length: 7 }, () => rng.range(0.7, 1.15)),
    };
  });
  return { planets, anomalies, stations, asteroids, belt };
}

export function createWorld(rng) {
  const sector = generateSector(rng);
  return {
    time: 0,
    timeLeft: EXPEDITION_SECONDS,
    fuel: SHIP.startFuel,
    hull: SHIP.hullMax,
    credits: SHIP.startCredits,
    discoveries: 0,
    totalPoints: sector.planets.length + sector.anomalies.length,
    ship: {
      x: STATIONS[0].at[0], y: STATIONS[0].at[1] + 120,
      vx: 0, vy: 0, angle: -Math.PI / 2, autopilot: null, target: null,
    },
    ...sector,
    log: [],
    scan: null,
    over: false,
    overReason: '',
    events: [],
    riftCooldown: 0,
    hitCooldown: 0,
    floats: [],
  };
}

export function resetWorld(state, rng) {
  const fresh = createWorld(rng);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

// Advance orbits, the comet, the belt and the clock. The ship itself moves in ship.js.
export function stepSector(state, dt) {
  state.time += dt;
  state.timeLeft -= dt;
  if (state.riftCooldown > 0) state.riftCooldown -= dt;
  if (state.hitCooldown > 0) state.hitCooldown -= dt;
  for (const p of state.planets) {
    if (p.orbit === 0) continue;
    p.angle += p.orbitSpeed * dt;
    p.x = STAR.x + Math.cos(p.angle) * p.orbit;
    p.y = STAR.y + Math.sin(p.angle) * p.orbit;
  }
  const comet = state.anomalies.find((a) => a.kind === 'comet');
  if (comet && !comet.scanned) {
    comet.x += COMET_VELOCITY.x * dt;
    comet.y += COMET_VELOCITY.y * dt;
    if (comet.x > WORLD.width - 80) { comet.x = 120; comet.y = WORLD.height - 120; }
  }
  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;
    const dx = rock.x - STAR.x;
    const dy = rock.y - STAR.y;
    const d = Math.hypot(dx, dy);
    if (d < state.belt.inner - 60 || d > state.belt.outer + 60) {
      const a = Math.atan2(dy, dx);
      const r = state.belt.inner + ((d - state.belt.inner) % (state.belt.outer - state.belt.inner));
      rock.x = STAR.x + Math.cos(a) * r;
      rock.y = STAR.y + Math.sin(a) * r;
    }
  }
  for (const f of state.floats) { f.life -= dt; f.y -= 22 * dt; }
  state.floats = state.floats.filter((f) => f.life > 0);
  if (state.timeLeft <= 0 && !state.over) {
    state.over = true;
    state.floats.length = 0;
    state.overReason = state.discoveries >= state.totalPoints ? 'charted' : 'time';
    addLog(state, state.discoveries >= state.totalPoints
      ? 'Sector fully charted — the Veil is mapped.'
      : 'Expedition window closed — return to Harbor Ring.');
  }
}
