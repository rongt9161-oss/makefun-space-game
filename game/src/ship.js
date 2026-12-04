// The ship. One job: thrust, drift, steer, brake, dock and collide — the feel of flying.
import { RIFT, RIFT_FUEL_COST, ASTEROID_HIT, REFUEL, SCAN, SHIP, WORLD } from './config.js';
import { STAR } from './world.js';
import { targetVelocity } from './scan.js';
import { addLog } from './log.js';

export function thrustShip(state, dt, input) {
  const ship = state.ship;
  if (input.turn !== 0) ship.angle += input.turn * SHIP.turn * dt;
  const wantThrust = input.thrust && state.fuel > 0;
  if (wantThrust) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
    state.events.push('thrust');
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 0) {
      const drop = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * drop;
      ship.vy -= (ship.vy / speed) * drop;
    }
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

// Steer to the autopilot goal and arrive there. The goal is a live body — a planet
// that keeps orbiting, the drifting comet, a station — or a fixed waypoint. The ship
// flies a velocity that rides the body's own motion and shrinks with distance, so it
// slows into scan range instead of circling the point where the body used to be.
export function autopilotShip(state, dt) {
  const ship = state.ship;
  const goal = ship.autopilot;
  if (!goal) return;
  if (goal.body) { goal.x = goal.body.x; goal.y = goal.body.y; }
  const dx = goal.x - ship.x;
  const dy = goal.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const tv = goal.body ? targetVelocity(goal.body) : { x: 0, y: 0 };
  const rel = Math.hypot(ship.vx - tv.x, ship.vy - tv.y);
  const scannable = goal.body && (state.planets.includes(goal.body) || state.anomalies.includes(goal.body));
  const reach = goal.body ? goal.body.radius + (scannable ? SCAN.range : 70) : 26;
  const relMax = goal.body ? (scannable ? 60 : 35) : 60;
  if (dist < reach && rel < relMax) { ship.autopilot = null; ship.target = null; return; }
  const ux = dist > 0 ? dx / dist : 0;
  const uy = dist > 0 ? dy / dist : 0;
  const approach = Math.min(240, dist * 0.5);
  const dvx = tv.x + ux * approach;
  const dvy = tv.y + uy * approach;
  const ax = dvx - ship.vx;
  const ay = dvy - ship.vy;
  const want = Math.atan2(ay, ax);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  ship.angle += Math.max(-SHIP.turn * dt, Math.min(SHIP.turn * dt, diff));
  const speed = Math.hypot(ship.vx, ship.vy);
  const wantSpeed = Math.hypot(dvx, dvy);
  if (speed > wantSpeed + 30) {
    const drop = Math.min(speed - wantSpeed, SHIP.brake * dt);
    ship.vx -= (ship.vx / speed) * drop;
    ship.vy -= (ship.vy / speed) * drop;
  } else if (Math.abs(diff) < 0.6 && state.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
    state.events.push('thrust');
  }
  const capped = Math.hypot(ship.vx, ship.vy);
  if (capped > SHIP.maxSpeed) {
    ship.vx = (ship.vx / capped) * SHIP.maxSpeed;
    ship.vy = (ship.vy / capped) * SHIP.maxSpeed;
  }
}

function bounceOff(state, x, y, radius) {
  const ship = state.ship;
  const dx = ship.x - x;
  const dy = ship.y - y;
  const d = Math.hypot(dx, dy);
  const min = radius + SHIP.radius;
  if (d >= min || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  ship.x = x + nx * min;
  ship.y = y + ny * min;
  const into = ship.vx * nx + ship.vy * ny;
  if (into < 0) {
    ship.vx -= 1.7 * into * nx;
    ship.vy -= 1.7 * into * ny;
  }
  return true;
}

// Move the ship, keep it in the sector, and resolve every collision for this step.
export function moveShip(state, dt) {
  const ship = state.ship;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
  bounceOff(state, STAR.x, STAR.y, STAR.radius);
  for (const p of state.planets) bounceOff(state, p.x, p.y, p.radius);
  for (const s of state.stations) bounceOff(state, s.x, s.y, s.radius);
  for (const rock of state.asteroids) {
    if (state.hitCooldown > 0) break;
    if (bounceOff(state, rock.x, rock.y, rock.r)) {
      state.hull = Math.max(0, state.hull - ASTEROID_HIT);
      state.hitCooldown = 2;
      state.events.push('hit');
      addLog(state, `Hull strike in the belt — integrity ${Math.round(state.hull)}%.`);
      if (state.hull <= 0 && !state.over) {
        state.over = true;
        state.overReason = 'hull';
        addLog(state, 'Hull breach — the Kestrel is towed home.');
      }
      break;
    }
  }
  // The Veil Rift: fly in one side, come out the other, ten fuel lighter.
  if (state.riftCooldown <= 0) {
    const dx = ship.x - RIFT.at[0];
    const dy = ship.y - RIFT.at[1];
    if (Math.hypot(dx, dy) < RIFT.radius) {
      ship.x = RIFT.exit[0];
      ship.y = RIFT.exit[1];
      ship.vx *= 0.4;
      ship.vy *= 0.4;
      state.fuel = Math.max(0, state.fuel - RIFT_FUEL_COST);
      state.riftCooldown = 3;
      state.events.push('rift');
      addLog(state, 'Veil Rift transit — across the sector in a blink (−10 fuel).');
    }
  }
}

// Docked at a station, fuel flows in and credits flow out.
export function refuelShip(state, dt) {
  for (const s of state.stations) {
    const dx = state.ship.x - s.x;
    const dy = state.ship.y - s.y;
    if (Math.hypot(dx, dy) > s.radius + 70) continue;
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    if (speed > 40) continue;
    if (state.fuel >= SHIP.fuelMax) return;
    const want = Math.min(REFUEL.rate * dt, SHIP.fuelMax - state.fuel);
    const cost = want * REFUEL.costPerFuel;
    if (state.credits < cost) return;
    state.fuel += want;
    state.credits -= cost;
    state.events.push('refuel');
  }
}
