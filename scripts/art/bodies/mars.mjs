import { sphere, noise } from '../sphere.mjs';

export const label = 'Mars';
export const width = 72, height = 72, frameCount = 192, duration = 24;

// Dark side to lit side.
const DUST = ['#4a1f2b', '#8a3a2c', '#c25f35', '#e58d4f'];
const PLAIN = ['#5a2830', '#a04a32', '#d67a45', '#f2ac6c'];
const BASALT = ['#331a2a', '#5f2b2e', '#8c4232', '#ad5a3a'];
const ICE = ['#6d5a70', '#b39aa0', '#e6d6cc', '#fbf3e6'];
const RIM = '#7c3b3a', RIM_LIT = '#f2b295';

// Canyon centre line, then volcanoes (longitude, latitude, radius in degrees).
const canyon = [[-46, 8], [-32, -3], [-14, 0], [4, -9], [22, -6], [36, -12]];
const volcanoes = [[-50, 30, 16], [150, 20, 13]];

function canyonDepth(lon, lat) {
  for (let i = 1; i < canyon.length; i++) {
    const [ax, ay] = canyon[i - 1], [bx, by] = canyon[i];
    if (lon >= ax && lon < bx) return lat - (ay + (by - ay) * (lon - ax) / (bx - ax));
  }
  return 99;
}

export function frame(index) {
  return sphere(index * 360 / frameCount, ({ z, lon, lat, shade, p }) => {
    // Steady atmosphere at the limb, where foreshortened terrain would only flicker.
    if (z < 0.2) return shade > 1 ? '#f0a987' : '#6d3138';
    const height = noise(p[0] * 1.7 + 9, p[1] * 3 + 9, p[2] * 1.7 + 9, 5), edge = (height - 0.5) * 12;
    if (lat > 62 + edge || lat < -66 + edge) return ICE[shade];
    const depth = canyonDepth(lon, lat), taper = lon < -34 || lon > 24 ? 2 : 4;
    if (depth < taper && depth > -taper) return BASALT[Math.max(0, shade - 1)];
    if (depth <= -taper && depth > -taper - 2.2) return PLAIN[shade];
    for (const [vx, vy, r] of volcanoes) {
      const dx = (lon - vx) * Math.cos(lat * Math.PI / 180), dy = lat - vy, t = Math.sqrt(dx * dx + dy * dy) / r;
      if (t < 1) return (t < 0.38 ? BASALT : PLAIN)[shade];
    }
    return (height + 0.12 * p[1] < 0.36 ? BASALT : height > 0.7 ? PLAIN : DUST)[shade];
  }, { outer: '#4b2430', rim: [RIM, RIM] }).map((row, y) => row.map((color, x) => color === RIM && x + y < 72 ? RIM_LIT : color));
}
