/** A neutron star whose magnetic axis leans away from its spin, so two beams sweep like a lighthouse. */
export const label = 'pulsar';
export const width = 128, height = 88, frameCount = 96, duration = 12;

const TAU = Math.PI * 2, CX = (width - 1) / 2, CY = (height - 1) / 2;
const STAR = 9, REACH = 62, LEAN = 57 * Math.PI / 180;
const BEAM = ['#2b3f9c55', '#2f57c899', '#3f86ea', '#6cc4fb', '#b6f0ff', '#f4ffff'];
const SURFACE = ['#3a63d8', '#5fb0f5', '#a5e6ff', '#e9fdff', '#ffffff'];
const LOOP_FRONT = '#8f74f4c0', LOOP_BACK = '#8068e066', HALO = ['#5a8cff88', '#4a63d855'];

// Orthonormal frame around the spin axis: x right, y up, z towards the viewer.
const unit = v => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); return v.map(n => n / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, c, i, j, k) => a.map((n, axis) => n * i + b[axis] * j + c[axis] * k);
const SPIN = unit([-0.2, 0.97, 0.08]), SIDE = unit(cross(SPIN, [0, 0, 1])), DEEP = cross(SPIN, SIDE);

function beam(rows, axis, time) {
  const flat = Math.sqrt(axis[0] * axis[0] + axis[1] * axis[1]), ux = axis[0] / flat, uy = axis[1] / flat;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const px = x - CX, py = CY - y, along = (px * ux + py * uy) / flat;
    if (along < STAR - 1 || along > REACH) continue;
    const half = 1.6 + along * 0.13, across = Math.abs(px * uy - py * ux) / half;
    if (across > 1) continue;
    // Slow pulses travel outwards; their amplitude stays small so nothing ever flashes.
    const heat = 6.9 - along * 0.09 - Math.max(0, along - 48) * 0.16 - across * across * 2.2 + 0.4 * Math.cos(along * 0.3 - 6 * time) + (axis[2] < 0 ? -0.8 : 0);
    if (heat >= 0) rows[y][x] = BEAM[Math.min(BEAM.length - 1, Math.floor(heat))];
  }
}

/** Dipole field lines, r = size * sin^2(angle from the magnetic axis). */
function loops(rows, axis, u, v, front) {
  for (const [size, count, offset] of [[22, 4, 0.5], [34, 4, 0.5]]) for (let i = 0; i < count; i++) {
    const turn = offset + i * TAU / count, out = mix(axis, u, v, 0, Math.cos(turn), Math.sin(turn));
    for (let step = 0; step <= 240; step++) {
      const angle = step / 240 * Math.PI, s = Math.sin(angle), r = size * s * s;
      if (r < STAR) continue;
      const p = mix(axis, out, out, r * Math.cos(angle), r * s, 0);
      if ((p[2] >= 0) !== front) continue;
      const x = Math.round(CX + p[0]), y = Math.round(CY - p[1]);
      // Lines never cross the beams or the star: at this size they would only look like scratches.
      const under = rows[y][x];
      if (under === null || under === LOOP_BACK || HALO.includes(under)) rows[y][x] = front ? LOOP_FRONT : LOOP_BACK;
    }
  }
}

function star(rows, axis) {
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const px = (x - CX) / STAR, py = (CY - y) / STAR, d = px * px + py * py;
    if (d > 1) {
      if (d < 2.6 && !rows[y][x]) rows[y][x] = HALO[d < 1.7 ? 0 : 1];
      continue;
    }
    const z = Math.sqrt(1 - d), pole = Math.abs(px * axis[0] + py * axis[1] + z * axis[2]);
    const light = d > 0.8 ? 0 : 0.4 + z * 3 - 0.5 * px + 0.5 * py + (pole > 0.94 ? 1.5 : 0);
    rows[y][x] = SURFACE[Math.max(0, Math.min(4, Math.floor(light)))];
  }
}

export function frame(index) {
  const time = index / frameCount * TAU, c = Math.cos(time), s = Math.sin(time);
  const outward = mix(SPIN, SIDE, DEEP, 0, c, s), v = mix(SPIN, SIDE, DEEP, 0, -s, c);
  const axis = mix(SPIN, outward, v, Math.cos(LEAN), Math.sin(LEAN), 0), u = cross(v, axis), other = axis.map(n => -n);
  const rows = Array.from({ length: height }, () => Array(width).fill(null));
  const [near, far] = axis[2] >= 0 ? [axis, other] : [other, axis];
  loops(rows, axis, u, v, false);
  beam(rows, far, time);
  star(rows, axis);
  loops(rows, axis, u, v, true);
  beam(rows, near, time);
  return rows;
}
