import type { OrbitState, Satellite } from '../types.js';
import { makeRng } from '../utils/seed.js';

export const ORBITS = [
  { rx: 76, ry: 28, tilt: -28, direction: 1 },
  { rx: 111, ry: 33, tilt: 31, direction: -1 },
  { rx: 91, ry: 30, tilt: -61, direction: 1 },
  { rx: 176, ry: 57, tilt: 5, direction: -1 },
];
export const TAU = 2 * Math.PI;

/** Everything moves on one clock, this many times per second. Browsers draw the whole image again
 * at each movement: moving together, about a pixel at a time, looks fluid and costs far less
 * than sliding every part separately at 60 images per second. */
export const TICKS = 16;
/** Positions computed along a lap. */
export const WAYPOINTS = 64;

/** Seconds per lap, with the same whole number of ticks between any two waypoints. */
export function lapTime({ speed }: Pick<Satellite, 'speed'>, activity: number): number {
  return Math.max(1, Math.round(TICKS / WAYPOINTS / speed / (1 + activity * .06))) * WAYPOINTS / TICKS;
}

export function position(orbitIndex: number, angle: number): { x: number; y: number; depth: number } {
  const { rx, ry, tilt } = ORBITS[orbitIndex]!;
  const rotation = tilt * Math.PI / 180;
  const u = Math.cos(angle) * rx, v = Math.sin(angle) * ry;
  return {
    x: Math.round(200 + u * Math.cos(rotation) - v * Math.sin(rotation)),
    y: Math.round(100 + u * Math.sin(rotation) + v * Math.cos(rotation)),
    depth: Math.sin(angle) * Math.sqrt(rx * rx - ry * ry),
  };
}

/** The near half of each orbital plane, not the lower half of the entire image. */
export function frontClipPath(index: number): string {
  const rotation = ORBITS[index]!.tilt * Math.PI / 180;
  const ux = Math.cos(rotation) * 600, uy = Math.sin(rotation) * 600;
  const vx = -Math.sin(rotation) * 600, vy = Math.cos(rotation) * 600;
  const points = [[200 - ux, 100 - uy], [200 + ux, 100 + uy],
    [200 + ux + vx, 100 + uy + vy], [200 - ux + vx, 100 - uy + vy]];
  return `<clipPath id="front-${index}"><path d="${points.map((p, i) => `${i ? 'L' : 'M'}${p[0]!.toFixed(3)} ${p[1]!.toFixed(3)}`).join('')}z"/></clipPath>`;
}

export function createSatellites(username: string, state: OrbitState): Satellite[] {
  const capacity = state.orbitCapacity;
  return Array.from({ length: state.satelliteCount }, (_, id) => {
    const orbitIndex = Math.min(state.orbitCount - 1, Math.floor(id / capacity));
    const rng = makeRng(`${username}:orbit:${orbitIndex}`);
    const occupants = Math.min(capacity, state.satelliteCount - orbitIndex * capacity);
    // A lone satellite starts in front of Earth, so even the static seed is visible.
    const phase = rng() * (occupants === 1 ? Math.PI : TAU);
    const ownRng = makeRng(`${username}:satellite:${id}`);
    return {
      id, orbitIndex, angle: phase + (id % capacity) * TAU / occupants,
      speed: 1 / (44 + orbitIndex * 14),
      tier: Math.max(1, state.satelliteTier - (id % 5 === 4 ? 1 : 0)),
      variant: Math.floor(ownRng() * 3),
    };
  });
}

export const ORBIT_STYLES = ['dots', 'dashes', 'line', 'none'] as const;
export type OrbitStyle = typeof ORBIT_STYLES[number];

/** Every pixel the orbit crosses, in order, without the extra corner of stair steps. */
function trace(index: number): { x: number; y: number }[] {
  const pixels: { x: number; y: number }[] = [];
  for (let i = 0; i < 2880; i++) {
    const { x, y } = position(index, i * TAU / 2880), last = pixels.at(-1);
    if (last?.x === x && last.y === y) continue;
    const corner = pixels.at(-2);
    if (corner && Math.abs(corner.x - x) === 1 && Math.abs(corner.y - y) === 1) pixels.pop();
    pixels.push({ x, y });
  }
  return pixels;
}

export function orbitPath(index: number, style: OrbitStyle = 'dots'): string {
  if (style === 'none') return '';
  if (style === 'dots') {
    const points = new Set<string>();
    for (let i = 0; i < 360; i += 2) {
      const { x, y } = position(index, i * Math.PI / 180);
      points.add(`M${x} ${y}h1v1h-1z`);
    }
    return `<path d="${[...points].join('')}" fill="currentColor" opacity=".2"/>`;
  }
  const rows = new Map<number, Set<number>>();
  trace(index).forEach(({ x, y }, i) => {
    if (style === 'dashes' && i % 9 >= 5) return;
    rows.set(y, (rows.get(y) ?? new Set()).add(x));
  });
  let d = '';
  for (const [y, columns] of rows) for (const x of columns) {
    if (columns.has(x - 1)) continue;
    let end = x + 1;
    while (columns.has(end)) end++;
    d += `M${x} ${y}h${end - x}v1h-${end - x}z`;
  }
  return `<path d="${d}" fill="currentColor" opacity="${style === 'line' ? '.22' : '.32'}"/>`;
}
