// The renderer. One job: paint the sector, the ship and the HUD so a single frame tells the story.
import { PALETTE, RIFT, WORLD, rankFor } from './config.js';
import { STAR } from './world.js';
import { formatClock } from './log.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const NEBULA_BLOBS = [
  [0.22, 0.28, 0.42, '#5b2a86'], [0.72, 0.2, 0.38, '#173a6b'], [0.55, 0.72, 0.46, '#7a2a5e'],
  [0.85, 0.68, 0.34, '#14586b'], [0.38, 0.62, 0.3, '#2a4a8a'], [0.1, 0.78, 0.3, '#6b2a4a'],
  [0.62, 0.42, 0.26, '#3a2a6b'], [0.3, 0.08, 0.3, '#0f4a5e'],
];

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

export function createRenderer(canvas, rng) {
  const ctx = canvas.getContext('2d');
  let w = 1280;
  let h = 720;
  let dpr = 1;

  // The nebula is painted once, then stretched over the screen behind everything.
  const nebula = document.createElement('canvas');
  nebula.width = 1600;
  nebula.height = 1000;
  {
    const n = nebula.getContext('2d');
    n.fillStyle = PALETTE.space;
    n.fillRect(0, 0, 1600, 1000);
    n.globalCompositeOperation = 'lighter';
    for (const [fx, fy, fr, color] of NEBULA_BLOBS) {
      const g = n.createRadialGradient(fx * 1600, fy * 1000, 0, fx * 1600, fy * 1000, fr * 1000);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      n.globalAlpha = 0.55;
      n.fillStyle = g;
      n.fillRect(0, 0, 1600, 1000);
    }
    n.globalAlpha = 1;
    n.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 700; i += 1) {
      const x = rng.next() * 1600;
      const y = rng.next() * 1000;
      const r = rng.next() * 1.4 + 0.3;
      n.globalAlpha = rng.range(0.25, 0.9);
      n.fillStyle = rng.next() < 0.12 ? '#ffd9a0' : '#ffffff';
      n.beginPath();
      n.arc(x, y, r, 0, Math.PI * 2);
      n.fill();
    }
    n.globalAlpha = 1;
  }

  // Two parallax star layers in world space, so the sky drifts as you fly.
  const layers = [0.35, 0.7].map((factor) => ({
    factor,
    stars: Array.from({ length: 170 }, () => ({
      x: rng.next() * WORLD.width, y: rng.next() * WORLD.height,
      r: rng.range(0.6, 2.1), phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.6, 2.2), warm: rng.next() < 0.15,
    })),
  }));

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth || 1280;
    h = canvas.clientHeight || 720;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function cameraFor(state) {
    const cx = Math.max(w / 2, Math.min(WORLD.width - w / 2, state.ship.x));
    const cy = Math.max(h / 2, Math.min(WORLD.height - h / 2, state.ship.y));
    return { x: cx - w / 2, y: cy - h / 2 };
  }

  function drawBackground(cam, time) {
    ctx.drawImage(nebula, 0, 0, w, h);
    for (const layer of layers) {
      for (const s of layer.stars) {
        let px = (s.x - cam.x * layer.factor) % w;
        let py = (s.y - cam.y * layer.factor) % h;
        if (px < 0) px += w;
        if (py < 0) py += h;
        ctx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
        ctx.fillStyle = s.warm ? '#ffd9a0' : '#dfefff';
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(time) {
    const x = STAR.x;
    const y = STAR.y;
    const pulse = 1 + 0.02 * Math.sin(time * 0.8);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, STAR.radius * 3.2 * pulse);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.85)');
    glow.addColorStop(0.25, 'rgba(255, 170, 60, 0.35)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, STAR.radius * 3.2 * pulse, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(x - 18, y - 18, 6, x, y, STAR.radius);
    body.addColorStop(0, '#fff8dd');
    body.addColorStop(0.55, '#ffcf6b');
    body.addColorStop(1, '#ff8a2a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, STAR.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawOrbitRings() {
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.10)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 10]);
    for (const r of [270, 430, 590, 780, 950, 1120, 1300]) {
      ctx.beginPath();
      ctx.arc(STAR.x, STAR.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function drawPlanet(p, time, labels) {
    const toStar = Math.atan2(STAR.y - p.y, STAR.x - p.x);
    const lx = p.x + Math.cos(toStar) * p.radius * 0.35;
    const ly = p.y + Math.sin(toStar) * p.radius * 0.35;
    if (p.kind === 'giant') {
      // Ring, back half first.
      ctx.strokeStyle = 'rgba(230, 190, 130, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.42, -0.35, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(lx, ly, p.radius * 0.1, p.x, p.y, p.radius);
    g.addColorStop(0, p.light);
    g.addColorStop(0.45, p.base);
    g.addColorStop(1, p.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.clip();
    if (p.kind === 'giant') {
      for (const band of p.bands) {
        ctx.fillStyle = band.tone > 0 ? 'rgba(255, 220, 170, 0.35)' : 'rgba(90, 50, 20, 0.35)';
        ctx.fillRect(p.x - p.radius, p.y + band.y * p.radius, p.radius * 2, p.radius * 0.16);
      }
      ctx.fillStyle = 'rgba(255, 120, 80, 0.5)';
      ctx.beginPath();
      ctx.ellipse(p.x + p.radius * 0.3, p.y + p.radius * 0.25, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (const s of p.spots) {
        const sx = p.x + Math.cos(s.a) * s.d * p.radius;
        const sy = p.y + Math.sin(s.a) * s.d * p.radius;
        ctx.fillStyle = p.kind === 'ocean' ? 'rgba(10, 60, 90, 0.4)' : 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.arc(sx, sy, s.r * p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.kind === 'ice') {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - p.radius * 0.82, p.radius * 0.55, p.radius * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.kind === 'volcanic') {
        ctx.strokeStyle = 'rgba(255, 150, 50, 0.8)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 4; i += 1) {
          ctx.beginPath();
          ctx.moveTo(p.x - p.radius * 0.5 + i * 9, p.y - p.radius * 0.4);
          ctx.lineTo(p.x - p.radius * 0.3 + i * 9, p.y + p.radius * 0.5);
          ctx.stroke();
        }
      }
    }
    // Night side: the half turned away from Ember goes dark.
    const night = ctx.createLinearGradient(
      p.x + Math.cos(toStar) * p.radius, p.y + Math.sin(toStar) * p.radius,
      p.x - Math.cos(toStar) * p.radius, p.y - Math.sin(toStar) * p.radius,
    );
    night.addColorStop(0, 'rgba(2, 4, 12, 0)');
    night.addColorStop(0.55, 'rgba(2, 4, 12, 0)');
    night.addColorStop(1, 'rgba(2, 4, 12, 0.55)');
    ctx.fillStyle = night;
    ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
    ctx.restore();
    if (p.kind === 'giant') {
      ctx.strokeStyle = 'rgba(240, 205, 150, 0.8)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.42, -0.35, 0, Math.PI);
      ctx.stroke();
    }
    // Atmosphere rim and charted marker.
    ctx.strokeStyle = p.scanned ? 'rgba(125, 255, 176, 0.9)' : 'rgba(127, 212, 255, 0.35)';
    ctx.lineWidth = p.scanned ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 3, 0, Math.PI * 2);
    ctx.stroke();
    if (p.scanned) {
      ctx.fillStyle = PALETTE.green;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', p.x, p.y - p.radius - 10);
    }
    if (labels) {
      ctx.fillStyle = 'rgba(217, 242, 255, 0.9)';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.name.toUpperCase(), p.x, p.y + p.radius + 16);
    }
  }

  function drawStation(s, time, labels) {
    const blink = 0.5 + 0.5 * Math.sin(time * 2.4 + s.x);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(time * 0.15);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(s.radius * 0.55, 0);
      ctx.lineTo(s.radius, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = `rgba(255, 196, 107, ${0.4 + 0.6 * blink})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
    ctx.fill();
    if (labels) {
      ctx.fillStyle = 'rgba(217, 242, 255, 0.9)';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.name.toUpperCase(), s.x, s.y + s.radius + 16);
    }
  }

  function drawAnomaly(a, time, labels) {
    if (a.kind === 'derelict') {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(Math.sin(time * 0.2 + a.phase) * 0.15 - 0.5);
      ctx.fillStyle = '#5a5a6e';
      ctx.fillRect(-22, -7, 44, 14);
      ctx.fillStyle = '#33333f';
      ctx.fillRect(-30, -4, 12, 8);
      ctx.fillStyle = `rgba(255, 80, 80, ${0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 3))})`;
      ctx.beginPath();
      ctx.arc(18, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (a.kind === 'comet') {
      const tail = ctx.createLinearGradient(a.x, a.y, a.x - 90, a.y + 40);
      tail.addColorStop(0, 'rgba(180, 230, 255, 0.7)');
      tail.addColorStop(1, 'rgba(180, 230, 255, 0)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x - 90, a.y + 40);
      ctx.stroke();
      ctx.fillStyle = '#dff4ff';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const pulse = 1 + 0.15 * Math.sin(time * 1.6 + a.phase);
      const g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.radius * 2.4 * pulse);
      g.addColorStop(0, 'rgba(255, 127, 212, 0.8)');
      g.addColorStop(0.5, 'rgba(160, 60, 200, 0.3)');
      g.addColorStop(1, 'rgba(160, 60, 200, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * 2.4 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff7fd4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (a.scanned) {
      ctx.fillStyle = PALETTE.green;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', a.x, a.y - a.radius - 8);
    }
    if (labels) {
      ctx.fillStyle = 'rgba(217, 242, 255, 0.9)';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(a.name.toUpperCase(), a.x, a.y + a.radius + 16);
    }
  }

  function drawRift(time, labels) {
    const swirl = 1 + 0.1 * Math.sin(time * 2);
    const g = ctx.createRadialGradient(RIFT.at[0], RIFT.at[1], 0, RIFT.at[0], RIFT.at[1], RIFT.radius * 2 * swirl);
    g.addColorStop(0, 'rgba(190, 120, 255, 0.9)');
    g.addColorStop(0.45, 'rgba(120, 60, 220, 0.45)');
    g.addColorStop(1, 'rgba(120, 60, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(RIFT.at[0], RIFT.at[1], RIFT.radius * 2 * swirl, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 180, 255, 0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(RIFT.at[0], RIFT.at[1], RIFT.radius * (0.4 + i * 0.25), time * (0.6 + i * 0.2), time * (0.6 + i * 0.2) + Math.PI * 1.4);
      ctx.stroke();
    }
    if (labels) {
      ctx.fillStyle = 'rgba(217, 242, 255, 0.9)';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VEIL RIFT', RIFT.at[0], RIFT.at[1] + RIFT.radius + 16);
    }
  }

  function drawCourseLine(state) {
    // The set course, drawn faintly: a route on the chart is the decision the game is
    // about, and a flight frame should show where the ship is going, not just where it is.
    const target = state.ship.target;
    if (!target) return;
    const d = Math.hypot(target.x - state.ship.x, target.y - state.ship.y);
    if (d < 56 || d > 1500) return;
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(target.x, target.y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawShip(state, time) {
    const ship = state.ship;
    const thrusting = state.events.includes('thrust');
    // Engine trail.
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (thrusting) {
      const flick = 14 + Math.sin(time * 40) * 5 + Math.sin(time * 13) * 3;
      const flame = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
      flame.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
      flame.addColorStop(0.5, 'rgba(255, 140, 60, 0.7)');
      flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(-12 - flick, 0);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
    }
    const hull = ctx.createLinearGradient(-14, -10, 18, 0);
    hull.addColorStop(0, '#5a7a94');
    hull.addColorStop(0.55, '#cfe8f7');
    hull.addColorStop(1, '#7fd4ff');
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, -4);
    ctx.lineTo(-6, 4);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 30, 50, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#0a2a44';
    ctx.beginPath();
    ctx.ellipse(6, 0, 6, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(127, 212, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(7, 0, 3.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (state.hitCooldown > 0) {
      ctx.strokeStyle = 'rgba(255, 125, 107, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawScanRing(state, time) {
    if (!state.scan) return;
    const body = state.scan.body;
    const p = state.scan.progress;
    const r = (body.radius ?? 26) + 14 + p * 26;
    ctx.strokeStyle = `rgba(125, 255, 176, ${0.9 - p * 0.4})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(body.x, body.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.green;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(body.x, body.y, (body.radius ?? 26) + 8, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
  }

  function drawFloats(state) {
    ctx.textAlign = 'center';
    for (const f of state.floats) {
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillStyle = PALETTE.green;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function panel(x, y, pw, ph) {
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, pw, ph, 8);
    ctx.fill();
    ctx.stroke();
  }

  function bar(x, y, bw, frac, color, bg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, 11, 5);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, bw * Math.min(1, frac)), 11, 5);
    ctx.fill();
  }

  function drawHud(state, near, time) {
    // Top-left: the ship's numbers.
    panel(16, 14, 268, 118);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('FUEL', 30, 36);
    bar(78, 27, 180, state.fuel / 100, state.fuel < 25 ? PALETTE.red : PALETTE.cyan, 'rgba(255,255,255,0.12)');
    ctx.fillText('HULL', 30, 58);
    bar(78, 49, 180, state.hull / 100, state.hull < 30 ? PALETTE.red : PALETTE.green, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`${Math.floor(state.credits)} cr`, 30, 102);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`CHARTED ${state.discoveries}/${state.totalPoints}  ·  TIME ${formatClock(state.timeLeft)}`, 118, 100);
    // Target line.
    if (state.ship.target) {
      ctx.fillStyle = PALETTE.amber;
      ctx.font = '600 12px system-ui, sans-serif';
      const t = state.ship.target;
      const d = Math.round(Math.hypot(t.x - state.ship.x, t.y - state.ship.y));
      ctx.fillText(`▸ COURSE: ${t.name.toUpperCase()} — ${d}u`, 30, 122);
    }
    drawMinimap(state);
    // Bottom-right: the discovery log.
    const entries = state.log.slice(0, 5);
    const rows = Math.max(1, entries.length);
    const ph = 34 + rows * 20;
    const py = h - 16 - ph;
    panel(w - 372, py, 356, ph);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('DISCOVERY LOG', w - 356, py + 20);
    ctx.font = '12px ui-monospace, monospace';
    if (entries.length === 0) {
      ctx.fillStyle = PALETTE.dim;
      ctx.fillText('No discoveries yet — fly to a world and scan it.', w - 356, py + 44, 330);
    } else {
      entries.forEach((e, i) => {
        ctx.fillStyle = i === 0 ? PALETTE.ink : PALETTE.dim;
        ctx.fillText(`${formatClock(e.at)}  ${e.text}`, w - 356, py + 44 + i * 20, 330);
      });
    }
    // Bottom-left: controls.
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('W A S D thrust · CLICK set course · E scan · SPACE brake · P pause', 16, h - 16);
    // Centre prompt.
    if (near && near.edge <= 0) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 5);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = PALETTE.green;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`HOLD  E  —  SCAN ${near.body.name.toUpperCase()}`, w / 2, h - 64);
      ctx.globalAlpha = 1;
    } else if (state.fuel < 25) {
      ctx.fillStyle = PALETTE.red;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FUEL LOW — dock at Harbor Ring or Wayfarer Depot', w / 2, h - 64);
    }
  }

  function drawMinimap(state) {
    const mw = 210;
    const mh = 140;
    const x0 = w - mw - 16;
    const y0 = 14;
    panel(x0, y0, mw, mh);
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = '#ffcf6b';
    ctx.beginPath();
    ctx.arc(x0 + STAR.x * sx, y0 + STAR.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const p of state.planets) {
      ctx.fillStyle = p.scanned ? PALETTE.green : PALETTE.amber;
      ctx.beginPath();
      ctx.arc(x0 + p.x * sx, y0 + p.y * sy, p.scanned ? 3.5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of state.stations) {
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0 + s.x * sx - 3, y0 + s.y * sy - 3, 6, 6);
    }
    for (const a of state.anomalies) {
      ctx.fillStyle = a.scanned ? PALETTE.green : PALETTE.magenta;
      ctx.beginPath();
      ctx.arc(x0 + a.x * sx, y0 + a.y * sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.save();
    ctx.translate(x0 + state.ship.x * sx, y0 + state.ship.y * sy);
    ctx.rotate(state.ship.angle);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SECTOR CHART', x0 + 8, y0 + mh - 8);
  }

  function drawWorld(state, time, labels = true) {
    const cam = cameraFor(state);
    ctx.save();
    drawBackground(cam, time);
    ctx.translate(-cam.x, -cam.y);
    drawOrbitRings();
    drawRift(time, labels);
    drawStar(time);
    for (const rock of state.asteroids) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.rot);
      ctx.fillStyle = '#6a6a78';
      ctx.beginPath();
      rock.verts.forEach((v, i) => {
        const a = (i / rock.verts.length) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rock.r * v, Math.sin(a) * rock.r * v);
        else ctx.lineTo(Math.cos(a) * rock.r * v, Math.sin(a) * rock.r * v);
      });
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(-rock.r * 0.25, -rock.r * 0.25, rock.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const s of state.stations) drawStation(s, time, labels);
    for (const a of state.anomalies) drawAnomaly(a, time, labels);
    for (const p of state.planets) drawPlanet(p, time, labels);
    drawCourseLine(state);
    drawShip(state, time);
    drawScanRing(state, time);
    drawFloats(state);
    ctx.restore();
    return cam;
  }

  function drawTitle(state, best) {
    drawWorld(state, state.time, false);
    const scrim = ctx.createRadialGradient(w / 2, 250, 40, w / 2, 250, 520);
    scrim.addColorStop(0, 'rgba(4, 6, 15, 0.52)');
    scrim.addColorStop(1, 'rgba(4, 6, 15, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(4, 6, 15, 0.34)');
    g.addColorStop(0.55, 'rgba(4, 6, 15, 0.46)');
    g.addColorStop(1, 'rgba(4, 6, 15, 0.7)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = '600 17px system-ui, sans-serif';
    try { ctx.letterSpacing = '8px'; } catch { /* older canvas: ignore */ }
    ctx.fillText('A SURVEY OF THE VEIL SECTOR', w / 2, 118);
    try { ctx.letterSpacing = '2px'; } catch { /* ignore */ }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(127, 212, 255, 0.9)';
    ctx.shadowBlur = 34;
    ctx.fillText('VOIDCHART', w / 2, 208);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Eight worlds. Three wonders. One ship, one tank of fuel, one window of light.', w / 2, 248);
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER TO LAUNCH', w / 2, 316);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('W A S D — thrust and steer      CLICK a world — set course      E — scan      SPACE — brake', w / 2, 372);
    ctx.fillText('Scan every world and anomaly before the window closes. Dock to refuel. Mind the belt.', w / 2, 400);
    if (best > 0) {
      ctx.fillStyle = PALETTE.green;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`BEST EXPEDITION — ${best} cr`, w / 2, 440);
    }
    ctx.fillStyle = 'rgba(143, 180, 204, 0.8)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('SS Kestrel · Ember sector · survey vessel, fully offline', w / 2, h - 24);
  }

  function drawOver(state, best) {
    drawWorld(state, state.time, false);
    ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
    ctx.fillRect(0, 0, w, h);
    const title = state.overReason === 'charted' ? 'SECTOR CHARTED' : state.overReason === 'hull' ? 'HULL BREACH' : 'EXPEDITION COMPLETE';
    ctx.textAlign = 'center';
    ctx.fillStyle = state.overReason === 'hull' ? PALETTE.red : PALETTE.green;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(title, w / 2, 150);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(state.overReason === 'charted'
      ? 'Every world and wonder of the Veil is on the chart. The Kestrel comes home a legend.'
      : state.overReason === 'hull'
        ? 'The Kestrel is towed home on a long tether. The chart keeps what you found.'
        : 'The window closed, but the chart keeps what you found.', w / 2, 190);
    panel(w / 2 - 260, 226, 520, 150);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CREDITS EARNED', w / 2 - 232, 262);
    ctx.fillText('WORLDS CHARTED', w / 2 - 232, 300);
    ctx.fillText('MISSION TIME', w / 2 - 232, 338);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.floor(state.credits)} cr`, w / 2 + 232, 264);
    ctx.fillText(`${state.discoveries} / ${state.totalPoints}`, w / 2 + 232, 302);
    ctx.fillText(formatClock(state.time), w / 2 + 232, 340);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`RANK — ${rankFor(state.credits)}`, w / 2, 424);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px system-ui, sans-serif';
    const found = state.log.slice(0, 5);
    found.forEach((e, i) => ctx.fillText(e.text, w / 2, 462 + i * 24));
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('PRESS R TO FLY AGAIN', w / 2, 612);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 6, 15, 0.6)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', w / 2, h / 2 - 8);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Press P to resume', w / 2, h / 2 + 28);
  }

  return {
    draw(state, screen, best, near) {
      ctx.clearRect(0, 0, w, h);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_OVER) drawOver(state, best);
      else {
        drawWorld(state, state.time);
        drawHud(state, near, state.time);
        if (screen === SCREEN_PAUSED) drawPaused();
      }
    },
    size() { return { w, h }; },
  };
}
