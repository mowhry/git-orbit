import { sphere, noise } from '../sphere.mjs';

export const label = 'alien world';
export const width = 72, height = 72, frameCount = 192, duration = 24;

const SEA = ['#0c2f45', '#12606e', '#1c9a98', '#4fd3bd'];
const LAND = ['#2c1747', '#54267a', '#8a3aa8', '#b95fd0'];
const SHORE = ['#d650a8', '#ff8fc6']; // Lit side only.
const GLOW = '#c8ff7a', GLOW_DIM = '#4fae7a';
const RIM = '#3f7f6a', RIM_LIT = '#d3fac6', HAZE = '#1f5455', HAZE_LIT = '#93dfb0';

// Clusters of luminous colonies: a large light with two smaller neighbours (longitude, latitude).
const towns = [[-164, -34], [-112, -18], [-58, -40], [-8, -30], [48, -44], [92, -14], [134, -38]]
  .flatMap(([lon, lat]) => [[lon, lat], [lon + 13, lat + 5], [lon + 4, lat - 11]])
  .map(([lon, lat]) => [lon, lat].map(n => n * Math.PI / 180))
  .map(([lon, lat]) => [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)]);

export function frame(index) {
  return sphere(index * 360 / frameCount, ({ z, light, shade, p }) => {
    if (z < 0.25) return shade > 1 ? HAZE_LIT : HAZE;
    // Labyrinth continents: contour lines of swirled noise rather than Earth-like blobs.
    const swirl = noise(p[0] * 1.6 + 7, p[1] * 1.6 + 7, p[2] * 1.6 + 7, 41), wave = Math.sin(swirl * 11.5 + p[1] * 3);
    const land = wave > 0.1, shore = land && wave < 0.5 && shade > 1;
    // Colonies fade in at dusk and shine on the night side.
    if (light < 0.18 && towns.some((c, i) => {
      const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2];
      return dx * dx + dy * dy + dz * dz < (i % 3 ? 0.0024 : 0.0065);
    })) return light < 0.08 ? GLOW : GLOW_DIM;
    return shore ? SHORE[shade - 2] : land ? LAND[shade] : SEA[shade];
  }, { outer: '#1c4a4c', rim: [RIM, RIM] }).map((row, y) => row.map((color, x) => color === RIM && x + y < 72 ? RIM_LIT : color));
}
