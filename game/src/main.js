// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the sector. ?shot=cover|play|start|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
// The cover and play scenes hunt for the richest frame of a real flight (see shots.js).
import { SEED_DEFAULT, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, resetWorld, stepSector } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { autopilotShip, moveShip, refuelShip, thrustShip } from './ship.js';
import { nearestScannable, updateScan } from './scan.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const BEST_KEY = 'voidchart-best-credits';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const rng = createRandom(seed);
const state = createWorld(rng);
const renderer = createRenderer(canvas, createRandom(seed ^ 0x9e3779b9));
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, nearestScannable(state));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, onClick);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  // Click a body to fly to it; click empty space to fly there instead.
  function onClick(px, py) {
    if (screen !== SCREEN_PLAY) return;
    audio.unlock();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / window.devicePixelRatio / rect.width || 1;
    void scaleX;
    const size = renderer.size();
    const camX = Math.max(size.w / 2, Math.min(3600 - size.w / 2, state.ship.x)) - size.w / 2;
    const camY = Math.max(size.h / 2, Math.min(2400 - size.h / 2, state.ship.y)) - size.h / 2;
    const wx = camX + px;
    const wy = camY + py;
    let target = null;
    let bestD = 70;
    const bodies = [
      ...state.planets.map((p) => ({ name: p.name, x: p.x, y: p.y, r: p.radius, body: p })),
      ...state.stations.map((s) => ({ name: s.name, x: s.x, y: s.y, r: s.radius, body: s })),
      ...state.anomalies.map((a) => ({ name: a.name, x: a.x, y: a.y, r: a.radius, body: a })),
    ];
    for (const b of bodies) {
      const d = Math.hypot(b.x - wx, b.y - wy) - b.r;
      if (d < bestD) { bestD = d; target = b; }
    }
    // Keep the body itself, not just where it was: planets keep orbiting, and the
    // autopilot tracks the live position until arrival.
    state.ship.autopilot = target
      ? { x: target.x, y: target.y, name: target.name, body: target.body }
      : { x: wx, y: wy, name: 'waypoint' };
    state.ship.target = state.ship.autopilot;
    announce(`Course set: ${state.ship.autopilot.name}.`);
  }

  function startGame() {
    resetWorld(state, createRandom(seed));
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Expedition launched. Chart ${state.totalPoints} wonders before the window closes.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (state.credits > best) {
      best = Math.floor(state.credits);
      saveBest(best);
    }
    announce(`Expedition over. ${Math.floor(state.credits)} credits, ${state.discoveries} of ${state.totalPoints} charted.`);
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (input.consume(ACTION_RESTART) && (screen === SCREEN_OVER || screen === SCREEN_PAUSED)) startGame();
    if (input.consume(ACTION_CONFIRM) && screen === SCREEN_TITLE) {
      audio.unlock();
      startGame();
    }
    if (input.consume(ACTION_PAUSE) && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
    }
    if (screen === SCREEN_PLAY && !state.over) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        state.events.length = 0;
        const keys = input.read();
        if (state.ship.autopilot && (keys.thrust || keys.turn !== 0)) {
          state.ship.autopilot = null;
          state.ship.target = null;
        }
        if (state.ship.autopilot) autopilotShip(state, STEP);
        else thrustShip(state, STEP, keys);
        moveShip(state, STEP);
        refuelShip(state, STEP);
        updateScan(state, STEP, keys.scan);
        stepSector(state, STEP);
        if (state.events.includes('discovered')) audio.discovered();
        if (state.events.includes('hit')) audio.hit();
        if (state.events.includes('rift')) audio.rift();
        if (state.events.includes('refuel')) audio.refuel();
        if (state.over) endGame();
      }
    }
    renderer.draw(state, screen, best, screen === SCREEN_PLAY ? nearestScannable(state) : null);
    requestAnimationFrame(frame);
  }

  announce('Voidchart. Press Enter to launch the expedition.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
