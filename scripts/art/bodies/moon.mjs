import { sphere, noise } from '../sphere.mjs';

export const label = 'Moon';
export const width = 72, height = 72, frameCount = 192, duration = 24;

// One grey ramp: terrain, maria and crater walls only differ by how far they sit along it.
const GREY = ['#1f2438', '#343a52', '#555c75', '#7c8398', '#a4a9b8', '#c9ccd4', '#eceded'];
const RIM = '#4a5069', RIM_LIT = '#9ba1b2';

// Longitude, latitude, radius in degrees.
const maria = [[-30, 30, 25], [12, 26, 17], [30, 2, 15], [-46, 2, 18], [150, 16, 20], [-140, -30, 17]];
const craters = [
  [-8, -40, 13], [-20, 6, 9], [40, -24, 12], [58, 36, 10], [90, 10, 12], [108, -42, 12],
  [130, 42, 11], [158, -22, 14], [-160, 34, 12], [-120, 4, 13], [-88, 38, 10], [-78, -30, 13],
];
const rad = Math.PI / 180;
const unit = (lon, lat) => [Math.sin(lon * rad) * Math.cos(lat * rad), Math.sin(lat * rad), Math.cos(lon * rad) * Math.cos(lat * rad)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const seas = maria.map(([lon, lat, r]) => [unit(lon, lat), r * rad]);
const LIGHT = [-0.42, 0.48, 0.77];

export function frame(index) {
  const rotation = index * 360 / frameCount;
  // Craters live in view space so their walls follow the fixed light, not the ground.
  const pits = craters.map(([lon, lat, r]) => [unit(lon - rotation, lat), r * rad]).filter(([c]) => c[2] > -0.3);
  return sphere(rotation, ({ nx, ny, z, shade, p }) => {
    const wobble = (noise(p[0] * 3, p[1] * 3, p[2] * 3, 11) - 0.5) * 0.3;
    const mare = seas.some(([c, r]) => Math.sqrt(2 - 2 * dot(p, c)) < r + wobble);
    let tone = shade + (mare ? 1 : 2);
    const view = [nx, -ny, z];
    for (const [c, r] of pits) {
      const away = [view[0] - c[0], view[1] - c[1], view[2] - c[2]], t = Math.sqrt(dot(away, away)) / r;
      if (t > 1) continue;
      const facing = (dot(away, LIGHT) - dot(c, LIGHT) * dot(away, c)) / r;
      if (t > 0.62) tone += facing > 0.12 ? -2 : facing < -0.12 ? 2 : 0;
      else tone--;
      break;
    }
    return GREY[Math.max(0, Math.min(GREY.length - 1, tone))];
  }, { outer: '#20263a', rim: [RIM, RIM] }).map((row, y) => row.map((color, x) => color === RIM && x + y < 62 ? RIM_LIT : color));
}
