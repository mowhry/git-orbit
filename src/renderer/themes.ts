import { makeRng } from '../utils/seed.js';

/** Background, ink for stars and orbits, and cloud colours from faint to bright. */
export interface ThemeColors {
  bg: string;
  ink: string;
  clouds: [string, string, string];
  /** Opacity of each cloud shade, for skies where something should show through. */
  veil?: number;
  /** Meteor heads; the ink when absent. */
  spark?: string;
  /** First row of the ground, where the sky stops. */
  horizon?: number;
  /** Drawn over the plain background. */
  scenery?: () => string;
}

/** Sky colours from top to bottom, each fading into the next through a 2px ordered dither. */
function ramp(steps: [y: number, color: string][], fade: number, end = 200): string {
  return steps.map(([y, color]) => {
    let dots = '', lines = '';
    for (let row = 0; row < fade * 3; row += 2) {
      const at = y + row, odd = at % 4 !== 0, density = Math.floor(row / fade);
      if (density === 2 && !odd) lines += `M0 ${at}h400v2H0z`;
      // Dashes restart with every subpath: a whole dithered row costs a dozen bytes.
      else if (density > 0 || !odd) dots += `M${odd ? 2 : 0} ${at + 1}H400`;
    }
    return `<path stroke="${color}" stroke-width="2" stroke-dasharray="2" d="${dots}"/><path fill="${color}" d="${lines}M0 ${y + fade * 3}h400V${end}H0z"/>`;
  }).join('');
}

/** Perspective floor: rows spread out and columns fan away from the vanishing point. */
function grid(horizon: number): string {
  let columns = '';
  const at = (i: number, y: number): number => Math.round(200 + i * (9 + (y - horizon) * 1.8));
  for (let y = horizon + 1; y < 200; y++) {
    let pen = -1;
    for (let i = -22; i <= 22; i++) {
      // Each row reaches the next one, so shallow columns stay unbroken steps.
      const a = at(i, y), b = at(i, y + 1), x = Math.max(0, Math.min(a, b + 1)), end = Math.min(400, Math.max(a + 1, b));
      if (x >= end) continue;
      columns += `${pen < 0 ? `M${x} ${y}` : `m${x - pen} 0`}h${end - x}`;
      pen = end;
    }
  }
  const rows = [3, 7, 13, 21].map(y => `M0 ${horizon + y}h400v1H0z`).join('');
  return `<path fill="#170a35" d="M0 ${horizon}h400V200H0z"/><path stroke="#421a68" transform="translate(0 .5)" d="${columns}"/><path fill="#6a2380" d="${rows}"/><path fill="#d0529c" d="M0 ${horizon}h400v1H0z"/>`;
}

/** Glowing specks, thinning out as they rise. */
function embers(): string {
  const rng = makeRng('theme:ember');
  return ['#6e2a16', '#a3451d', '#d9772e'].map((color, i) => {
    let d = '';
    for (let n = 0; n < 34 - i * 11; n++) {
      const lift = rng();
      d += `M${Math.floor(rng() * 398)} ${197 - Math.floor(lift * lift * 110)}h${i ? 1 : 2}v1h-${i ? 1 : 2}z`;
    }
    return `<path fill="${color}" d="${d}"/>`;
  }).join('');
}

/** Folded curtains: a crisp lower hem, with rays of uneven height fading upwards. */
function curtains(): string {
  const rng = makeRng('theme:aurora');
  return [
    { hem: 40, wave: 8, period: 37, phase: 4, reach: 30, colors: ['#081e29', '#09272e', '#0b3335'] },
    { hem: 72, wave: 13, period: 52, phase: 1, reach: 58, colors: ['#0c2333', '#0b3437', '#0e473b', '#1b664c'] },
  ].map(({ hem, wave, period, phase, reach, colors }) => {
    const shades = colors.map(() => ''), pens = colors.map(() => 0), feet = colors.map(() => 0);
    for (let x = 0; x < 400; x += 4) {
      const foot = 2 * Math.round((hem + wave * Math.sin(x / period + phase) + 4 * Math.sin(x / 17)) / 2);
      // The light swells and dies along the fold; neighbouring rays never match.
      const glow = .62 + .38 * Math.sin(x / 29 + phase * 2), ray = reach * (.35 + .65 * glow) * (.62 + .38 * rng());
      colors.forEach((_, i) => {
        const h = i === 3 ? (glow > .5 ? 2 : 0) : 2 * Math.round(ray * [1, .68, .34][i]! * (i ? glow : 1) / 2);
        if (!h) return;
        shades[i] += `${shades[i] ? `m${x + 2 - pens[i]!}` : `M${x + 2}`} ${shades[i] ? foot - h - feet[i]! : foot - h}v${h}`;
        pens[i] = x + 2;
        feet[i] = foot;
      });
    }
    return colors.map((color, i) => `<path stroke="${color}" stroke-width="4" d="${shades[i]}"/>`).join('');
  }).join('');
}

export const THEMES = {
  transparent: { bg: '', ink: '#647e9f', clouds: ['#3f62d8', '#7450e0', '#b44fd8'], veil: .13 },
  dark: { bg: '#090e1c', ink: '#7593b6', clouds: ['#121c38', '#1e2850', '#383069'], spark: '#dcecff' },
  light: { bg: '#f5f6f8', ink: '#4d6383', clouds: ['#e6eaf3', '#d9dcee', '#d6cfe8'] },
  midnight: {
    bg: '#081030', ink: '#93b0e6', clouds: ['#152760', '#1b316f', '#294184'], spark: '#e6f0ff',
    scenery: () => ramp([[12, '#0a1338'], [50, '#0c1842'], [88, '#0e1c49'], [126, '#102051'], [164, '#12245a']], 12),
  },
  synthwave: {
    bg: '#120828', ink: '#d59cf2', clouds: ['#3a1566', '#491a72', '#602383'], spark: '#ffe3f6', horizon: 170,
    scenery: () => ramp([[10, '#180a32'], [42, '#1f0c3c'], [72, '#280f47'], [100, '#30114e'], [124, '#391355'], [146, '#43155c']], 8, 170) + grid(170),
  },
  ember: {
    bg: '#170a0a', ink: '#d39c7d', clouds: ['#371610', '#481c12', '#602818'], spark: '#ffe2b0',
    scenery: () => ramp([[30, '#1b0b0a'], [66, '#200d0b'], [102, '#27100b'], [136, '#2c120c'], [168, '#32140c']], 10) + embers(),
  },
  aurora: {
    bg: '#05161c', ink: '#86c4b8', clouds: ['#0b3a48', '#125058', '#1f6a68'], veil: .45, spark: '#e0fff2',
    scenery: () => ramp([[92, '#06191f'], [128, '#071d23'], [164, '#082228']], 10) + curtains(),
  },
} satisfies Record<string, ThemeColors>;

export type Theme = keyof typeof THEMES;
export const THEME_NAMES = Object.keys(THEMES) as Theme[];

export function horizon(theme: Theme): number {
  return (THEMES[theme] as ThemeColors).horizon ?? 200;
}

export function background(theme: Theme): string {
  const { bg, scenery }: ThemeColors = THEMES[theme];
  return bg ? `<path fill="${bg}" d="M0 0h400v200H0z"/>${scenery?.() ?? ''}` : '';
}
