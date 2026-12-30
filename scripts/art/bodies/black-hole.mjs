/** A black hole seen almost edge-on: every pixel is a real light ray bent around the hole. */
export const label = 'black hole';
export const width = 128, height = 72, frameCount = 108, duration = 13.5;

const TAU = Math.PI * 2;
const SCALE = 4;                      // pixels per gravitational radius
const TILT = 9 * Math.PI / 180;       // camera height above the disk
const INNER = 4.6, OUTER = 15;        // disk edges, in gravitational radii
const VOID = '#05050c', GAP = '#1d0a18', RING = '#fff3d0', RING_DIM = '#f3a95a';
const RAMP = ['#34101f', '#611c26', '#962f25', '#c94d22', '#ec7a2b', '#f9a83f', '#fdd06c', '#ffecb0', '#fffbee'];

/** Follow one ray backwards; returns where it first meets the disk, or null. */
function trace(px, py) {
  const c = Math.cos(TILT), s = Math.sin(TILT);
  // Screen axes: right = x, up = (0, c, -s), towards the viewer = (0, s, c). The disk is y = 0.
  let x = px, y = py * c + 40 * s, z = -py * s + 40 * c, vx = 0, vy = -s, vz = -c;
  const hx = y * vz - z * vy, hy = z * vx - x * vz, hz = x * vy - y * vx, h2 = hx * hx + hy * hy + hz * hz;
  for (let i = 0; i < 4000; i++) {
    const r2 = x * x + y * y + z * z, r = Math.sqrt(r2);
    if (r < 2.02 || r > 60) return null;
    const step = r * 0.02, pull = -3 * h2 / (r2 * r2 * r) * step;
    vx += x * pull; vy += y * pull; vz += z * pull;
    const nx = x + vx * step, ny = y + vy * step, nz = z + vz * step;
    if ((y > 0) !== (ny > 0)) {
      const t = y / (y - ny), hitX = x + (nx - x) * t, hitZ = z + (nz - z) * t;
      const radius = Math.sqrt(hitX * hitX + hitZ * hitZ);
      // The far side is trimmed so its lensed image stays a slim arch instead of a hat.
      const edge = OUTER + Math.min(0, hitZ / radius) * (py > 0 ? 6.6 : 8.6);
      if (radius > INNER && radius < edge) return { r: radius, depth: (radius - INNER) / (edge - INNER), a: Math.atan2(hitZ, hitX) };
    }
    x = nx; y = ny; z = nz;
  }
  return null;
}

// Bright knots: orbit radius, start angle, whole turns per loop (inner ones overtake outer ones), strength.
const KNOTS = [[6, 0.4, 2, 1.7], [6.6, 3.4, 2, 1.4], [9, 1.6, 1, 2.1], [9.8, 4.6, 1, 1.8], [13, 0.2, 1, 2.2], [13.8, 2.4, 1, 1.8], [13.2, 4.4, 1, 2.2]];

const pixels = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => {
  const px = (x - (width - 1) / 2) / SCALE, py = ((height - 1) / 2 - y) / SCALE, b = Math.sqrt(px * px + py * py);
  const found = trace(px, py), hit = found && ((found.a > 0 && py < 0) || b > 5.5) ? found : null;
  // The photon ring is thinner than a pixel, so it is placed from its known radius (sqrt 27).
  if (!hit) return b > 6.4 ? null : b > 5.35 ? GAP : b < 5.04 ? VOID : px < 2 ? RING : RING_DIM;
  const speed = Math.sqrt(1 / (hit.r - 2));
  const heat = 5.5 - hit.depth * hit.depth * 4.6 - (hit.depth > 0.5 && hit.depth < 0.6 ? 1.2 : 0) - 4.2 * speed * Math.cos(hit.a) - (py < 0 && hit.a < 0 ? 3 : 0);
  return { ...hit, heat };
}));

export function frame(index) {
  const time = index / frameCount * TAU;
  const rows = pixels.map(row => row.map(pixel => {
    if (pixel === null || typeof pixel === 'string') return pixel;
    let heat = pixel.heat;
    for (const [radius, start, turns, strength] of KNOTS) {
      const dr = (pixel.r - radius) / 1.5;
      if (dr > 1 || dr < -1) continue;
      // Disk matter turns towards the viewer on the left; behind trails a longer tail.
      let da = (pixel.a - start + turns * time) % TAU;
      if (da < 0) da += TAU;
      const along = da > 5.6 ? 1 - (TAU - da) / 0.68 : da < 1.7 ? 1 - da / 1.7 : 0;
      heat += strength * along * (1 - dr * dr);
    }
    return RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.floor(heat)))];
  }));
  // Lone disk pixels read as noise: let them join the run they interrupt.
  return rows.map((row, y) => row.map((color, x) => RAMP.includes(color) && RAMP.includes(row[x - 1]) && row[x - 1] === row[x + 1]
    && rows[y - 1]?.[x] !== color && rows[y + 1]?.[x] !== color ? row[x - 1] : color));
}
