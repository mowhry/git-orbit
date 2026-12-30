/** A swirling portal: three arms pour into the rim, and the throat opens on a sky that is not ours. */
export const label = 'wormhole';
export const width = 88, height = 88, frameCount = 96, duration = 12;

const TAU = Math.PI * 2, MIDDLE = (width - 1) / 2;
const THROAT = 21.5, RIM = 31.6;
const SWIRL = ['#2b1a68', '#5a35b4', '#8a55e0', '#6d9cf2', '#62d6f0', '#c4faf4'];
const LIP = '#120b30', SKY = ['#2b1240', '#6b2659', '#cf5a68', '#fcb882'];
const STAR = '#fff1d8', STAR_DIM = '#c98aa0', PLANET = ['#7fd8c4', '#3f9aa0', '#28546e'], RING = '#ffe9bd';

const pixels = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => {
  const dx = x - MIDDLE, dy = y - MIDDLE;
  return { dx, dy, r: Math.sqrt(dx * dx + dy * dy), a: Math.atan2(dy, dx) };
}));

/** Swirl brightness around the throat; crests spiral inwards as time grows. */
function swirl({ r, a }, time) {
  const arm = Math.cos(3 * a + r * 0.3 + 3 * time), thread = Math.cos(5 * a + r * 0.55 + 5 * time);
  const edge = RIM + 3 + arm * 4.6;
  if (r > edge) return -1;
  const inward = (edge - r) / (edge - THROAT);
  return inward * 2.8 + arm * 1.1 + thread * 0.3 + 1.35;
}

/** The far side: position in the other sky, squeezed towards the edge like a fisheye lens. */
function bend(u, v) {
  const s = Math.sqrt(u * u + v * v), k = THROAT / Math.sqrt(THROAT * THROAT * 0.55 + s * s);
  return [u * k, v * k];
}
const STARS = [[-9, -14], [3, -19, 1], [15, -12], [-20, 3], [-28, -14, 1], [24, 9, 1], [-7, 24], [31, -4], [-15, 13, 1], [12, 25, 1], [-16, -26], [19, 20]];

function throat(rows, time) {
  const driftX = Math.cos(time) * 2, driftY = Math.sin(time) * 1.4;
  const put = (x, y, color, under) => {
    const X = Math.round(MIDDLE + x), Y = Math.round(MIDDLE + y), dx = X - MIDDLE, dy = Y - MIDDLE;
    if (dx * dx + dy * dy < (THROAT - 1.2) * (THROAT - 1.2) && (!under || rows[Y][X] === under)) rows[Y][X] = color;
  };
  for (const row of pixels) for (const { dx, dy, r } of row) if (r < THROAT) {
    rows[dy + MIDDLE][dx + MIDDLE] = LIP;
    // A river of nebula, wrapped around the edge as light is by the throat.
    const x = dx + driftX, y = dy + driftY, river = Math.abs(y + x * 0.55 - 5 * Math.sin(x * 0.17) - r * r * 0.012 + 5);
    put(dx, dy, SKY[river < 2 ? 3 : river < 5 ? 2 : river < 8.5 ? 1 : 0]);
  }
  for (const [u, v, dim] of STARS) { const [x, y] = bend(u + driftX * 1.4, v + driftY * 1.4); put(x, y, dim ? STAR_DIM : STAR, SKY[0]); } // the nebula hides stars
  // A small ringed planet, nearer than the stars, so it drifts a little further.
  const cx = Math.round(5 + driftX * 1.5) + 0.5, cy = Math.round(9 + driftY * 1.5) + 0.5;
  for (let y = -4.5; y < 5; y++) for (let x = -4.5; x < 5; x++) if (x * x + y * y < 22)
    put(cx + x, cy + y, PLANET[x + y * 1.4 < -1 ? 0 : x + y * 1.4 < 4 ? 1 : 2]);
  for (let x = -8.5; x < 9; x++) put(cx + x, cy + Math.round(-x * 0.3) + 0.5, RING);
}

export function frame(index) {
  const time = index / frameCount * TAU;
  const rows = pixels.map(row => row.map(pixel => {
    const heat = swirl(pixel, time);
    return heat < 0 ? null : SWIRL[Math.min(SWIRL.length - 1, Math.floor(heat))];
  }));
  throat(rows, time);
  return rows;
}
