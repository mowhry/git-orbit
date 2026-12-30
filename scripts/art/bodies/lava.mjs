import { sphere, noise } from '../sphere.mjs';

export const label = 'lava world';
export const width = 72, height = 72, frameCount = 192, duration = 24;

const CRUST = ['#19131f', '#261d2a', '#3a2d37', '#55444b'];
const HOT = '#ffad33', LAVA = '#e4521f';

// Basalt plates: a golden-angle spiral of cell centres, nudged so the pattern looks natural.
const plates = Array.from({ length: 10 }, (_, i) => {
  const y = 1 - (i + 0.5) / 5, r = Math.sqrt(1 - y * y), a = i * 2.399963;
  const v = [Math.cos(a) * r, y, Math.sin(a) * r].map((n, k) => n + (noise(i * 7.3, k * 5.1, 0.5, 21) - 0.5) * 0.5);
  const size = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  return v.map(n => n / size);
});

export function frame(index) {
  return sphere(index * 360 / frameCount, ({ z, shade, p }) => {
    // A steady furnace glow at the limb, where foreshortened cracks would only flicker.
    if (z < 0.33) return shade > 1 ? '#8f2d1c' : '#5e1f1c';
    // Bend the straight cell borders, then measure the distance to the nearest one.
    const q = p.map((n, k) => n + (noise(p[0] * 3 + 5, p[1] * 3 + 5, p[2] * 3 + 5, 31 + k) - 0.5) * 0.3);
    let near = 9, next = 9;
    for (const c of plates) {
      const dx = q[0] - c[0], dy = q[1] - c[1], dz = q[2] - c[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < near) { next = near; near = d; } else if (d < next) next = d;
    }
    // Molten rock ignores the light: it glows just as brightly on the night side.
    const gap = next - near;
    return gap < 0.055 ? HOT : gap < 0.12 ? LAVA : CRUST[shade];
  }, { outer: '#5a1a1c', rim: ['#d0481d', '#d0481d'] });
}
