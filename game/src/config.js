// VOIDCHART — tuning, palette and names. One job: every number the game runs on.
// The sector is "The Veil", the star is Ember, the ship is the survey vessel SS Kestrel.
export const STEP = 1 / 60;
export const WORLD = { width: 3600, height: 2400 };
export const SEED_DEFAULT = 20261204;
export const EXPEDITION_SECONDS = 480;

export const SHIP = {
  accel: 260,
  turn: 3.4,
  maxSpeed: 330,
  brake: 340,
  radius: 13,
  fuelBurn: 1.4,
  fuelMax: 100,
  hullMax: 100,
  startFuel: 100,
  startCredits: 40,
};

export const SCAN = { range: 110, seconds: 1.2 };
export const REFUEL = { rate: 45, costPerFuel: 0.25, dockRange: 90 };
export const RIFT_FUEL_COST = 10;
export const ASTEROID_HIT = 4;
export const ASTEROID_COUNT = 42;

export const PALETTE = {
  space: '#04060f',
  panel: 'rgba(6, 14, 26, 0.74)',
  panelEdge: 'rgba(127, 212, 255, 0.38)',
  ink: '#d9f2ff',
  dim: '#8fb4cc',
  cyan: '#7fd4ff',
  amber: '#ffc46b',
  magenta: '#ff7fd4',
  green: '#7dffb0',
  red: '#ff7d6b',
};

// Planets of the Veil, in orbit order out from Ember. `kind` picks the painter.
export const PLANETS = [
  { name: 'Theros', kind: 'rocky', orbit: 270, radius: 30, resource: 'Ferric dunes', value: 14, base: '#b06a3b', dark: '#5e3016', light: '#e8a06a' },
  { name: 'Vess', kind: 'ocean', orbit: 430, radius: 38, resource: 'Abyssal kelp', value: 18, base: '#1f6fb2', dark: '#0a2f52', light: '#7fd4ff' },
  { name: 'Keth', kind: 'desert', orbit: 590, radius: 34, resource: 'Glass sands', value: 16, base: '#c99a4a', dark: '#6b4d1c', light: '#ffe1a0' },
  { name: 'Zephar', kind: 'giant', orbit: 780, radius: 62, resource: 'Storm helium', value: 26, base: '#c98a5a', dark: '#6b3d20', light: '#ffd9a8' },
  { name: 'Mire', kind: 'swamp', orbit: 950, radius: 30, resource: 'Spore blooms', value: 20, base: '#4a7a3a', dark: '#1e3d16', light: '#a8e07f' },
  { name: 'Ossun', kind: 'ice', orbit: 1120, radius: 36, resource: 'Deep ice cores', value: 22, base: '#a8c8d8', dark: '#4a6a7a', light: '#ffffff' },
  { name: 'Pella', kind: 'volcanic', orbit: 1300, radius: 32, resource: 'Magma glass', value: 24, base: '#7a2a1a', dark: '#2a0f08', light: '#ff9a3d' },
  { name: 'Nyx', kind: 'rogue', orbit: 0, radius: 28, resource: 'Void crystals', value: 28, base: '#3a3a5a', dark: '#101020', light: '#b09aff', fixed: [3220, 420] },
];

// The three chartable anomalies. The Veil Rift is a transit, not a discovery.
export const ANOMALIES = [
  { id: 'derelict', name: 'The Hollow Saint', kind: 'derelict', at: [3100, 1980], radius: 26, value: 40, found: 'Derelict ark — crew logs +40cr salvage' },
  { id: 'comet', name: 'Longlight', kind: 'comet', at: [520, 2080], radius: 22, value: 45, found: 'Comet Longlight — aetherium ice +45cr' },
  { id: 'beacon', name: 'The Listener', kind: 'beacon', at: [560, 380], radius: 24, value: 60, found: 'Ancient beacon — it was waiting +60cr' },
];

export const STATIONS = [
  { id: 'harbor', name: 'Harbor Ring', at: [1800, 720], radius: 34 },
  { id: 'wayfarer', name: 'Wayfarer Depot', at: [3300, 260], radius: 30 },
];

export const RIFT = { at: [420, 2120], radius: 46, exit: [3180, 320] };
export const COMET_VELOCITY = { x: 9, y: -4 };

export const RANKS = [
  [0, 'CADET'],
  [60, 'SURVEYOR'],
  [120, 'PATHFINDER'],
  [200, 'STAR CARTOGRAPHER'],
  [280, 'KEEPER OF THE VEIL'],
];

export function rankFor(credits) {
  let rank = RANKS[0][1];
  for (const [need, name] of RANKS) if (credits >= need) rank = name;
  return rank;
}
