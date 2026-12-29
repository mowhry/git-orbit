import { makeRng } from '../utils/seed.js';
import { THEMES, type Theme, type ThemeColors } from './themes.js';

export const SKY_NAMES = ['stars', 'nebula', 'meteors', 'galaxy'] as const;
export type Sky = typeof SKY_NAMES[number];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Clouds are painted on a 2px grid, leaving 1px detail to stars and craft. */
const CELL = 2, COLUMNS = 400 / CELL;
/** Leaves room for markup and stars under the 16 kB budget. */
const MAX_CLOUD_BYTES = 11000;

const clamp = (n: number): number => Math.max(0, Math.min(1, n));
const smooth = (n: number): number => { const t = clamp(n); return t * t * (3 - 2 * t); };

/** Smooth value noise in 0..1, three octaves, features about `size` pixels wide. */
function noise(seed: string, size: number): (x: number, y: number) => number {
  const rng = makeRng(seed), lattice = Array.from({ length: 1024 }, rng);
  const at = (x: number, y: number): number => lattice[(y & 31) * 32 + (x & 31)]!;
  const layer = (x: number, y: number): number => {
    const x0 = Math.floor(x), y0 = Math.floor(y), u = smooth(x - x0), v = smooth(y - y0);
    const top = at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u, bottom = at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u;
    return top * (1 - v) + bottom * v;
  };
  return (x, y) => layer(x / size, y / size) * .58 + layer(x / size * 2.2 + 7, y / size * 2.2 + 13) * .28
    + layer(x / size * 4.6 + 3, y / size * 4.6 + 21) * .14;
}

/** Three nested shades of cloud, with dithered rims and flat cores. Density runs from 0 to 3. */
function clouds(theme: Theme, density: (x: number, y: number) => number): string {
  const { clouds: colors, horizon = 200, veil }: ThemeColors = THEMES[theme];
  const cells: number[] = [], rows = Math.floor(horizon / CELL);
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLUMNS; x++) cells.push(density(x * CELL + 1, y * CELL + 1));
  const paint = (thinning: number): string[] => colors.map((_, shade) => {
    let d = '';
    for (let y = 0; y < rows; y++) {
      let pen = -1;
      for (let x = 0; x < COLUMNS; x++) {
        const filled = (i: number): boolean => i < COLUMNS
          && (cells[y * COLUMNS + i]! - thinning - shade - .3) / .4 > (BAYER[(y & 3) * 4 + (i & 3)]! + .5) / 16;
        if (!filled(x)) continue;
        const start = x;
        while (filled(x + 1)) x++;
        // Thick strokes with relative moves take half the bytes of closed rectangles.
        d += `${pen < 0 ? `M${start * CELL} ${y * CELL + 1}` : `m${(start - pen) * CELL} 0`}h${(x + 1 - start) * CELL}`;
        pen = x + 1;
      }
    }
    return d;
  });
  let thinning = 0, shades = paint(thinning);
  while (shades.join('').length > MAX_CLOUD_BYTES) shades = paint(thinning += .1);
  // Without a background, veiled shades build up away from white and from black pages alike.
  const opacity = veil ? ` opacity="${veil}"` : '';
  return shades.map((d, i) => d && `<path stroke="${colors[i]}" stroke-width="${CELL}"${opacity} d="${d}"/>`).join('');
}

function nebula(username: string, theme: Theme): string {
  const rng = makeRng(`${username}:sky:nebula`), field = noise(`${username}:sky:nebula:field`, 38);
  // One large cloud on a side of the body, a second across from it, and a loose wisp.
  const side = rng() < .5 ? -1 : 1, up = rng() < .5 ? -1 : 1;
  const puffs = [
    { x: 200 + side * (110 + rng() * 50), y: 100 + up * (20 + rng() * 45), rx: 95 + rng() * 35, ry: 55 + rng() * 20 },
    { x: 200 - side * (110 + rng() * 60), y: 100 - up * (25 + rng() * 45), rx: 75 + rng() * 35, ry: 42 + rng() * 20 },
    { x: 60 + rng() * 280, y: 100 + up * 85, rx: 60 + rng() * 40, ry: 25 + rng() * 15 },
  ];
  return clouds(theme, (x, y) => {
    let mass = 0;
    // Bending the coordinates tears the round puffs into billows.
    const n = field(x, y), px = x + (field(y + 150, x + 90) - .5) * 70, py = y + (n - .5) * 60;
    for (const p of puffs) mass = Math.max(mass, 1 - Math.sqrt(((px - p.x) / p.rx) ** 2 + ((py - p.y) / p.ry) ** 2));
    const clear = smooth((Math.sqrt(((x - 200) / 1.15) ** 2 + (y - 100) ** 2) - 34) / 52);
    return clear * (mass * 2.9 + (n - .5) * 5) * smooth(mass * 4);
  });
}

function galaxy(username: string, theme: Theme): string {
  const rng = makeRng(`${username}:sky:galaxy`), field = noise(`${username}:sky:galaxy:field`, 30);
  const { horizon = 200 }: ThemeColors = THEMES[theme];
  const angle = (rng() < .5 ? -1 : 1) * (.36 + rng() * .2), cos = Math.cos(angle), sin = Math.sin(angle);
  const offset = (rng() - .5) * 24, bend = 6 + rng() * 8, phase = rng() * 6;
  const across = (x: number, y: number): number =>
    (y - 100) * cos - (x - 200) * sin - offset - bend * Math.sin(((x - 200) * cos + (y - 100) * sin) / 60 + phase);
  const band = clouds(theme, (x, y) => {
    const v = across(x, y), n = field(x, y);
    // Dark dust splits the bright core along its axis.
    const dust = smooth(1 - Math.abs(v + 3) / 7) * smooth((n - .38) * 5);
    return 2.7 * smooth(1 - Math.abs(v) / 42) + (n - .5) * 4 * smooth(1 - Math.abs(v) / 50) - dust * 2;
  });
  const specks = ['', '', ''];
  for (let i = 0; i < 230; i++) {
    const along = (rng() - .5) * 440, spread = (rng() + rng() + rng() - 1.5) * 36;
    const v = spread + offset + bend * Math.sin(along / 60 + phase);
    const x = Math.round(200 + along * cos - v * sin), y = Math.round(100 + along * sin + v * cos);
    if (x < 2 || x > 397 || y < 2 || y > horizon - 3) continue;
    specks[i % 9 === 0 ? 2 : i % 3 === 0 ? 1 : 0] += `M${x} ${y}h1v1h-1z`;
  }
  return band + specks.map((d, i) => `<path fill="currentColor" opacity="${['.3', '.5', '.85'][i]}" d="${d}"/>`).join('');
}

function meteors(username: string, theme: Theme, animate: boolean): string {
  const rng = makeRng(`${username}:sky:meteors`), { spark = 'currentColor' }: ThemeColors = THEMES[theme];
  // A shower shares one radiant, so every trail is parallel: two pixels across, one down.
  const way = rng() < .5 ? -1 : 1, count = 4, cycle = 28;
  // At rest the first two hang in opposite upper corners, clear of the body.
  const spots = [[70, 34], [318, 46], [150, 22], [255, 30]];
  const streaks = Array.from({ length: count }, (_, i) => {
    const [sx, sy] = spots[i]!, x = sx! + Math.floor(rng() * 24) - 12, y = sy! + Math.floor(rng() * 14) - 7;
    const length = 11 + Math.floor(rng() * 6), start = 1 + i * 7 + Math.floor(rng() * 4);
    const tones = ['', '', '', ''];
    for (let step = 1; step <= length; step++)
      tones[Math.floor((step - 1) * 4 / length)] += `M${x - way * step * 2} ${y - step}h2v1h-2z`;
    const trail = tones.map((d, tone) => `<path fill="currentColor" opacity="${['.9', '.6', '.35', '.15'][tone]}" d="${d}"/>`).join('');
    return `<g${i > 1 ? ' opacity="0"' : ''}${animate ? ` class="meteor" style="animation-delay:${start}s"` : ''}>${trail}<path fill="${spark}" d="M${x} ${y - 1}h2v2h-2z"/></g>`;
  }).slice(0, animate ? count : 2).join('');
  const style = animate ? `<style>@keyframes meteor{0%{transform:translate(${way * -80}px,-40px);opacity:0}.6%{opacity:1}3.6%{opacity:1}5%,100%{transform:translate(${way * 140}px,70px);opacity:0}}.meteor{animation:meteor ${cycle}s linear infinite backwards}</style>` : '';
  return style + streaks;
}

/** Scenery drawn behind the stars. The star field itself always comes from stars.ts. */
export function sky(username: string, style: Sky, theme: Theme, animate: boolean): string {
  switch (style) {
    case 'nebula': return `<g fill="none">${nebula(username, theme)}</g>`;
    case 'galaxy': return `<g>${galaxy(username, theme)}</g>`;
    case 'meteors': return `<g>${meteors(username, theme, animate)}</g>`;
    default: return '';
  }
}
