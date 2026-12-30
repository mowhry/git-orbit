import { sphere } from '../sphere.mjs';

/** A deep blue ice giant: steeply tilted bands, methane cirrus, a dark storm and one thin icy ring. */
export const label = 'ice giant';
export const width = 96, height = 72, frameCount = 144, duration = 18;

const RAD = Math.PI / 180, TILT = 24 * RAD;
const deep = ['#141440', '#20276f', '#2a3f9f', '#3459c4'];
const blue = ['#161a4c', '#253488', '#3154bd', '#4277e0'];
const azure = ['#1a2258', '#2c469e', '#3d70d6', '#5f9df2'];
const storm = ['#100f32', '#191b55', '#1f2b78', '#263a94'];
const cirrus = ['#33417c', '#6684c4', '#a9cdf2', '#eefaff'];
const bands = [[66, deep], [48, blue], [30, azure], [14, blue], [-6, azure], [-20, blue], [-34, deep], [-52, blue], [-70, azure], [-91, deep]];

// Thin clouds: longitude, latitude, half length, half height.
const clouds = [[-52, 34, 24, 2.4], [-34, 28, 13, 2], [28, 40, 20, 2.4], [96, 30, 26, 2.4], [116, 24, 12, 2], [170, 36, 22, 2.4],
  [84, -6, 16, 2.2], [-120, 4, 20, 2.2], [-8, -11, 16, 2.6], [8, -15, 10, 2.2], [40, -40, 18, 2.6], [120, -44, 24, 2.4], [-150, -38, 16, 2.2], [-84, -50, 18, 2.2]];

const globe = index => sphere(0, ({ x, y, nx, ny, z, light, shade }) => {
  const u = nx * Math.cos(TILT) - ny * Math.sin(TILT), v = -ny * Math.cos(TILT) - nx * Math.sin(TILT);
  const lat = Math.asin(v) / RAD;
  const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
  const lon = wrap(Math.atan2(u, z) / RAD + index * 360 / frameCount);
  if (light < 0.25 && light > 0.1 && (x + 2 * y) % 4 === 0) shade = 0;
  for (const [a, b, w, h] of clouds) {
    const dx = wrap(lon - a) / w, dy = (lat - b - Math.sin(lon * RAD * 5) * 2) / h;
    if (dx * dx + dy * dy < 1) return cirrus[shade];
  }
  const dx = wrap(lon + 10) / 22, dy = (lat - 3) / 12, d = dx * dx + dy * dy;
  if (d < 1) return storm[shade];
  if (d < 1.6) return deep[shade];
  const at = lat + Math.sin(lon * RAD * 3 + 1) * 2.5 + Math.sin(lon * RAD * 5) * 1.5;
  return bands.find(([south]) => at > south)[1][shade];
}, { outer: '#1a1f52', rim: ['#5f8fdc', '#34438f'] });

export function frame(index) {
  const body = globe(index);
  const rows = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => {
    const dx = x - 47.5, dy = y - 35.5, planet = body[y][x - 12] ?? null;
    const u = dx * Math.cos(TILT) - dy * Math.sin(TILT), v = (dx * Math.sin(TILT) + dy * Math.cos(TILT)) / 0.24;
    if (planet && v < 0) return planet;
    const r = Math.sqrt(u * u + v * v);
    if (r < 43 || r > 47.6) return planet;
    // Neptune's real ring is clumped into bright arcs; here they drift the way the globe turns.
    const arc = (Math.atan2(v, u) / (2 * Math.PI) * 4 - index / frameCount * 2 + 4) % 1;
    return arc < 0.12 ? '#f2fcff' : arc < 0.3 ? '#b4defa' : '#7ea6ec';
  }));
  // A dark contour keeps the pale arcs visible on light pages.
  return rows.map((row, y) => row.map((color, x) => color
    ?? (row[x - 1] || row[x + 1] || rows[y - 1]?.[x] || rows[y + 1]?.[x] ? '#1a1f52' : null)));
}
