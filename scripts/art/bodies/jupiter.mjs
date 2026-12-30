import { sphere } from '../sphere.mjs';

/** Cream, ochre and rust cloud bands, with the Great Red Spot riding along the southern belt. */
export const label = 'Jupiter';
export const width = 72, height = 72, frameCount = 192, duration = 24;

const RAD = Math.PI / 180;
// Each cloud material goes from night to full light.
const cream = ['#4d3a4a', '#a37f6c', '#dcbf96', '#f8e8c4'];
const sand = ['#463344', '#94695a', '#cb9f74', '#ebcb98'];
const ochre = ['#3f2b3d', '#7f5049', '#b57850', '#d9a066'];
const rust = ['#372236', '#693a3c', '#964f3d', '#bd6c49'];
const spot = ['#3f1f35', '#7f2f38', '#b83f38', '#e0593f'];
const heart = ['#4d2638', '#98443c', '#d2643f', '#f58a56'];

// Southern edge of each band, from the north pole down.
const bands = [[63, rust], [52, ochre], [43, sand], [37, ochre], [25, cream], [9, rust], [4, sand], [-9, cream],
  [-25, rust], [-38, cream], [-45, ochre], [-55, sand], [-65, ochre], [-91, rust]];
const TILT = 7 * RAD, SPOT_LON = -10, SPOT_LAT = -22;

const ovals = [[158, -33, 15, 9, heart], [82, -46, 7, 5], [106, -46, 7, 5], [130, -48, 6, 4.5], [-120, -46, 8, 5], [-150, 17, 9, 4.5], [62, 17, 8, 4.5]];
const wrap = degrees => ((degrees + 180) % 360 + 360) % 360 - 180;

export const frame = index => sphere(index * 360 / frameCount, ({ x, y, nx, ny, z, light, shade }) => {
  const u = nx * Math.cos(TILT) - ny * Math.sin(TILT), v = -ny * Math.cos(TILT) - nx * Math.sin(TILT);
  const lat = Math.asin(v) / RAD;
  const lon = wrap(Math.atan2(u, z) / RAD + index * 360 / frameCount);
  if (light < 0.25 && light > 0.1 && (x + 2 * y) % 4 === 0) shade = 0;

  const dx = (lon - SPOT_LON) / 19, dy = (lat - SPOT_LAT) / 11, d = dx * dx + dy * dy;
  if (d < 0.2) return heart[shade];
  if (d < 1) return spot[shade];
  if (d < 1.7) return cream[shade];

  // Whole waves around the planet, so the bands meet at the date line. Clouds part around the spot.
  const push = d < 6 ? (dy > 0 ? -1 : 1) * (6 - d) * 0.7 : 0;
  const wave = Math.sin(lon * RAD * 5 + lat * 0.05) * 1.4 + Math.sin(lon * RAD * 9 - lat * 0.08) * 1.2;
  const at = lat + wave + push;
  let cloud = bands.find(([south]) => at > south)[1];
  // Long torn streaks inside the two main belts.
  if (cloud === rust && Math.abs(lat) < 30 && Math.sin(lon * RAD * 4 + lat * 0.35) + Math.sin(lon * RAD * 7 - lat * 0.2) > 1.2) cloud = ochre;
  // Small storms keep the far side interesting: a string of pearls and a little red one.
  for (const [a, b, w, h, core] of ovals) {
    const ex = wrap(lon - a) / w, ey = (lat - b) / h, e = ex * ex + ey * ey;
    if (e < 1) return (core && e < 0.4 ? core : cream)[shade];
  }
  return cloud[shade];
}, { outer: '#3b2438', rim: ['#a8745c', '#5c3a48'] });
