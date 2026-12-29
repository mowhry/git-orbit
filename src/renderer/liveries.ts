import { HULL } from './assets.generated.js';

/** Replacement colours for the sprites' master palette, from light to dark. */
interface Livery {
  panel: [string, string, string];
  hull?: [bright: string, light: string, metal: string, shadow: string];
  trim?: [strut: string, brass: string, gold: string];
  leds: [string, string, string];
}

export const LIVERIES = {
  classic: { panel: [HULL.panelLight, HULL.panel, HULL.panelDark], leds: ['#7bd8dc', '#e8bd73', '#a8ade8'] },
  gold: { panel: ['#ffe19a', '#d99a2b', '#8a5a17'], hull: ['#fff3d6', '#ecd9b0', '#cdb583', '#80694a'],
    trim: ['#b98a3c', '#f0c66a', '#ffe19a'], leds: ['#ffd84d', '#fff3d6', '#ff9d5c'] },
  crimson: { panel: ['#f0887c', '#b5303c', '#6c1a2c'], trim: ['#a34a58', '#e0a08a', '#f0b89a'], leds: ['#ff7a6b', '#ffd477', '#ffb3a8'] },
  emerald: { panel: ['#86dba8', '#22895c', '#13523f'], trim: ['#4f9a80', '#d5c46e', '#e5d98a'], leds: ['#8df0b4', '#e5e07a', '#7bd8dc'] },
  violet: { panel: ['#c3a0f2', '#6b41b8', '#402573'], trim: ['#8f78cf', '#d9a3c8', '#eab8d8'], leds: ['#d0a8ff', '#ff9fd2', '#8fd0ff'] },
  rose: { panel: ['#ffb8d2', '#d3568b', '#83305c'], hull: ['#fff0f4', '#f2d8e2', '#d9b3c4', '#8f6a80'],
    trim: ['#c284a6', '#f0b48a', '#ffd0ac'], leds: ['#ff9fc6', '#ffd9a0', '#c8b0ff'] },
  mono: { panel: ['#c4cad3', '#7a828f', '#474d59'], trim: ['#8a92a0', '#b4bac4', '#d0d5dc'], leds: ['#ffffff', '#d0d5dc', '#aab2be'] },
  neon: { panel: ['#7dfbff', '#12a9c9', '#0b5a80'], hull: ['#f3e8ff', '#cdb8f0', '#9c82d6', '#583f94'],
    trim: ['#ff4fc3', '#ff7ad1', '#ffb0e4'], leds: ['#5cfff0', '#ff5cd0', '#f7ff6b'] },
} satisfies Record<string, Livery>;

export type LiveryName = keyof typeof LIVERIES;
export const LIVERY_NAMES = Object.keys(LIVERIES) as LiveryName[];

const mix = (color: string, target: number, amount: number): string => `#${[1, 3, 5].map(offset => {
  const channel = parseInt(color.slice(offset, offset + 2), 16);
  return Math.round(channel + (target - channel) * amount).toString(16).padStart(2, '0');
}).join('')}`;

export function isHexColor(value: string): boolean { return /^#[0-9a-f]{6}$/.test(value); }

/** Accepts a livery name or a validated #rrggbb, from which a full livery is derived. */
export function livery(color: string): Livery {
  if (Object.hasOwn(LIVERIES, color)) return LIVERIES[color as LiveryName];
  if (!isHexColor(color)) throw new Error(`Unknown satellite colour "${color}".`);
  const light = mix(color, 255, .45);
  return { panel: [light, color, mix(color, 0, .42)], leds: [light, mix(color, 255, .7), light] };
}

/** Swap the master colours in one sprite. Unlisted roles keep their original value. */
export function recolor(svg: string, { panel, hull, trim }: Livery): string {
  const swaps = new Map<string, string>([
    [HULL.panelLight, panel[0]], [HULL.panel, panel[1]], [HULL.panelDark, panel[2]],
    ...(hull ? [[HULL.bright, hull[0]], [HULL.light, hull[1]], [HULL.metal, hull[2]], [HULL.shadow, hull[3]]] as const : []),
    ...(trim ? [[HULL.strut, trim[0]], [HULL.brass, trim[1]], [HULL.gold, trim[2]]] as const : []),
  ]);
  return svg.replace(/#[0-9a-f]{6}\b/g, color => swaps.get(color) ?? color);
}
