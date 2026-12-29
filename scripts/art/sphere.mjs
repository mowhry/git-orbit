/** Shared 72 x 72 globe projection, lit from the upper left like the original Earth. */
const wrap = degrees => ((degrees + 180) % 360 + 360) % 360 - 180;

/**
 * paint() receives one surface pixel: screen x/y, nx/ny/z (unit view vector), lon/lat in
 * degrees after rotation, light (-1..1), shade (0 dark .. 3 lit) and p, the rotated unit
 * vector. Feed p to fbm() for terrain that has no seam at the date line.
 * `outer` and `rim` colour the two silhouette rings; rim is [lit side, dark side].
 */
export function sphere(rotation, paint, { outer, rim, size = 72, radius = 32 }) {
  const middle = (size - 1) / 2;
  return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => {
    const nx = (x - middle) / radius, ny = (y - middle) / radius, d = nx * nx + ny * ny;
    if (d > 1.16) return null;
    if (d > 1.05) return outer;
    if (d > 1) return nx - ny < 0.5 ? rim[0] : rim[1];
    const z = Math.sqrt(1 - d), lat = Math.asin(-ny) * 180 / Math.PI;
    const lon = wrap(Math.atan2(nx, z) * 180 / Math.PI + rotation);
    const light = -0.42 * nx - 0.48 * ny + 0.77 * z;
    const shade = light > 0.65 ? 3 : light > 0.3 ? 2 : light > 0 ? 1 : 0;
    const across = Math.sqrt(1 - ny * ny), a = lon * Math.PI / 180;
    return paint({ x, y, nx, ny, z, lat, lon, light, shade, p: [Math.sin(a) * across, -ny, Math.cos(a) * across] });
  }));
}

function lattice(x, y, z, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 16), 668265263);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Smooth value noise in 0..1, integer hashes only: identical on every platform. */
export function noise(x, y, z, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const fx = ease(x - ix), fy = ease(y - iy), fz = ease(z - iz);
  const edge = (dy, dz) => mix(lattice(ix, iy + dy, iz + dz, seed), lattice(ix + 1, iy + dy, iz + dz, seed), fx);
  return mix(mix(edge(0, 0), edge(1, 0), fy), mix(edge(0, 1), edge(1, 1), fy), fz);
}

/** Three octaves of noise() around a unit vector. */
export function fbm([x, y, z], scale, seed = 0) {
  return (noise(x * scale, y * scale, z * scale, seed) * 4
    + noise(x * scale * 2, y * scale * 2, z * scale * 2, seed + 1) * 2
    + noise(x * scale * 4, y * scale * 4, z * scale * 4, seed + 2)) / 7;
}
