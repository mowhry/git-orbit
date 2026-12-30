import { sphere } from '../sphere.mjs';

/** The ringed one. Rings, globe and both shadows share one tilted 3D frame. */
export const label = 'Saturn';
export const width = 128, height = 72, frameCount = 108, duration = 13.5;

const RAD = Math.PI / 180, R = 24, ROLL = 14 * RAD, OPEN = 0.34;
const cos = Math.cos(ROLL), sin = Math.sin(ROLL), DEPTH = Math.sqrt(1 - OPEN * OPEN);
const pale = ['#4a3444', '#a0745a', '#deb06c', '#fbdc92'];
const gold = ['#452f40', '#8f5f4c', '#cd9450', '#efbd6b'];
const tan = ['#3f2a3b', '#7a4b45', '#b3743f', '#d79a50'];
const bands = [[72, tan], [58, gold], [47, tan], [33, gold], [22, tan], [4, pale], [-8, gold], [-20, tan], [-91, gold]];
const outline = '#3a2a40', ringShadow = '#4a3547';
// Outer edge of each ringlet with its colour and passing highlight; the dark one is the Cassini division.
const ringlets = [[29.5, null], [33.5, '#6b5260', '#7d6470'], [37, '#ab9490', '#c6b0a4'], [43, '#dfcfbc', '#fff8e4'], [47, '#33263c', '#33263c'],
  [53, '#c0a99c', '#e0cfbd'], [57, '#94808a', '#ae9a9c']];
// Light in the rolled frame of the rings: right, up, towards the viewer.
const LIGHT = [-0.55, 0.42, 0.72];

// Screen offset -> rolled frame, where the ring ellipse is axis-aligned.
const roll = (x, y) => [x * cos - y * sin, x * sin + y * cos];
const ringlet = r => ringlets.find(([edge]) => r < edge);

const globe = index => sphere(0, ({ x, y, nx, ny, z, light, shade }) => {
  const [u, down] = roll(nx, ny);
  // Lean the pole towards us by the same angle that opens the rings.
  const up = -down * DEPTH + z * OPEN, front = z * DEPTH + down * OPEN;
  const lat = Math.asin(Math.max(-1, Math.min(1, up))) / RAD, a = Math.atan2(u, front);
  const turn = 2 * a + 2 * Math.PI * index / frameCount; // Two identical halves: half the step, twice as smooth.
  if (light < 0.25 && light > 0.1 && (x + 2 * y) % 4 === 0) shade = 0;
  const wave = Math.sin(turn * 2 + lat * 0.05) * 1.6 + Math.sin(turn * 3 - lat * 0.1) * 1.2;
  let cloud = bands.find(([south]) => lat + wave > south)[1];
  if (cloud === pale && Math.sin(turn + lat * 0.2) + Math.sin(turn * 2 - lat * 0.3) > 1.3) cloud = gold;
  // Follow the light up to the ring plane to find the rings' shadow.
  const s = -up / (LIGHT[1] * DEPTH + LIGHT[2] * OPEN);
  if (s > 0) {
    const px = u + s * LIGHT[0], pz = front + s * (LIGHT[2] * DEPTH - LIGHT[1] * OPEN);
    if (ringlet(R * Math.sqrt(px * px + pz * pz))?.[1]) shade = Math.max(0, shade - 1);
  }
  return cloud[shade];
}, { outer: outline, rim: ['#a8745a', '#5a3d48'], size: 56, radius: R });

function ring(x, y, index) {
  const [u, v] = roll(x, y), depth = v / OPEN, r = Math.sqrt(u * u + depth * depth);
  const band = ringlet(r);
  if (!band?.[1]) return null;
  const up = -v, toward = depth * DEPTH, along = u * LIGHT[0] + up * LIGHT[1] + toward * LIGHT[2];
  const off = u * u + up * up + toward * toward - along * along;
  if (along < 0 && off < R * R) return ringShadow;
  // Ice glints orbit slowly; the inner ones overtake the outer ones.
  const sectors = r < 46 ? 3 : 5, shift = (Math.atan2(depth, u) / (2 * Math.PI) * sectors - index / frameCount + 4) % 1;
  return shift < 0.22 ? band[2] : band[1];
}

export function frame(index) {
  const body = globe(index), mx = (width - 1) / 2, my = (height - 1) / 2;
  const rows = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => {
    const ice = ring(x - mx, y - my, index), planet = body[y - 8]?.[x - 36] ?? null;
    return roll(x - mx, y - my)[1] > 0 ? ice ?? planet : planet ?? ice;
  }));
  // One dark pixel around the rings keeps them readable on a white page.
  const filled = (x, y) => rows[y]?.[x];
  return rows.map((row, y) => row.map((color, x) => color ??
    (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1) ? outline : null)));
}
