import { noise, sphere } from '../sphere.mjs';

/** A calm star: slow granulation, drifting sunspots, a breathing halo and looping prominences. */
export const label = 'star';
export const width = 96, height = 96, frameCount = 48, duration = 36;

const RAD = Math.PI / 180, TURN = 2 * Math.PI;
const heat = ['#e8591c', '#fb9328', '#ffb93f', '#ffd75f', '#fff0a4'];
const umbra = '#7d2418', penumbra = '#c9501f';
const spots = [[-30, 20, 9], [-13, 13, 5.5], [44, -22, 8], [60, -15, 5]];
// Prominences: screen angle, half width, height, moment of the loop when they peak, lean.
const arches = [[-42, 9, 10.5, 0.05, 0.25], [-160, 7, 8.5, 0.45, -0.25], [36, 6, 7.5, 0.65, 0.25], [124, 8, 9.5, 0.9, -0.25]];

const globe = index => sphere(0, ({ nx, ny, z }) => {
  // The surface repeats every half turn: smaller steps, and never two copies in view.
  const turn = Math.atan2(nx, z) + Math.PI * index / frameCount, across = Math.sqrt(1 - ny * ny);
  const lon = turn / RAD, lat = Math.asin(-ny) / RAD;
  for (const [a, b, size] of spots) {
    const dx = (((lon - a + 90) % 180 + 180) % 180 - 90) * across, dy = (lat - b) * 1.2, d = Math.sqrt(dx * dx + dy * dy);
    if (d < size * 0.55) return umbra;
    if (d < size) return penumbra;
  }
  let level = z > 0.7 ? 3 : z > 0.34 ? 2 : 1;
  const grain = noise(Math.cos(2 * turn) * across * 1.9, -ny * 4 + Math.sin(4 * turn + 1) * 0.6, Math.sin(2 * turn) * across * 1.9, 5);
  // Granules only on the bright face, so the limb stays clean.
  if (level > 1 && grain > 0.74) level++; else if (level > 1 && grain < 0.25) level--;
  return heat[level];
}, { outer: heat[0], rim: [heat[0], heat[0]] });

export function frame(index) {
  const body = globe(index), t = index / frameCount;
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => {
    const planet = body[y - 12]?.[x - 12];
    if (planet) return planet;
    const dx = x - 47.5, dy = y - 47.5, r = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
    for (const [angle, half, tall, peak, lean] of arches) {
      const off = a - angle * RAD, high = tall * (0.55 + 0.45 * Math.cos((t - peak) * TURN));
      if (high < 2 || Math.cos(off) < 0) continue;
      const q = (r - 32.5) / high, s = (r * Math.sin(off) - lean * (r - 32.5)) / half, d = Math.sqrt(s * s + q * q);
      // Thick feet, thin crest.
      if (d < 1 && d > 0.5 + q * 0.1) return d > 0.78 ? heat[0] : heat[3];
    }
    // The halo breathes: a warm layer, then a sparse dither that melts into any background.
    const reach = r - Math.sin(a * 4 + t * TURN) * 0.7;
    if (reach < 36.6) return '#ff8a30a0';
    if (reach < 40.4) return (x + y) % 2 ? '#ff8a3080' : null;
    if (reach < 44.6) return x % 2 === 0 && (x + 2 * y) % 4 === 0 ? '#ff8a3080' : null;
    return null;
  }));
}
