import { BODIES } from './assets.generated.js';
import type { Body } from './body.js';
import type { Layers } from './mothership.js';
import { TAU, TICKS, WAYPOINTS } from './orbit.js';

/** One to three moons on concentric orbits: small, second, main. */
export const MAX_MOONS = 3;
const TILT = -19 * Math.PI / 180, FLAT = .34;
/** Seconds per lap. The main moon keeps pace with the mothership, on the other side of the world. */
const LAPS = [48, 92, 184], SHIP = Math.PI * .87;

type Point = { x: number; y: number };

export function moons(count: number, name: Body, satellites: Point[], animate: boolean): Layers {
  const { moons: art, width } = BODIES[name], out: Layers = { defs: '', css: '', back: '', front: '' };
  const inner = Math.max(57, width / 2 + 12), radii = [inner, Math.max(97, inner + 22), Math.max(124, inner + 48)];
  const at = (radius: number, angle: number): Point => {
    const u = Math.cos(angle) * radius, v = Math.sin(angle) * Math.round(radius * FLAT);
    return { x: Math.round(200 + u * Math.cos(TILT) - v * Math.sin(TILT)), y: Math.round(100 + u * Math.sin(TILT) + v * Math.cos(TILT)) };
  };
  // The second moon only catches up with the ship behind the world, out of sight.
  const second = 2 * SHIP + Math.PI / 2, main = SHIP + Math.PI;
  // The small one starts where it is easiest to see: away from the world, the satellites and other moons.
  const others = [...satellites, at(radii[1]!, second), at(radii[2]!, main)];
  const room = (angle: number): number => {
    const { x, y } = at(inner, angle), distance = (p: Point): number => (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
    return Math.min(distance({ x: 200, y: 100 }) / 4, ...others.map(distance));
  };
  const best = Array.from({ length: 64 }, (_, i) => i * TAU / 64).reduce((a, b) => room(b) > room(a) ? b : a);
  const starts = [best, second, main];
  const ux = Math.cos(TILT) * 600, uy = Math.sin(TILT) * 600, corner = (x: number, y: number): string => `${x.toFixed(3)} ${y.toFixed(3)}`;
  if (count) out.defs = `<clipPath id="moonlet-near"><path d="M${corner(200 - ux, 100 - uy)}L${corner(200 + ux, 100 + uy)}L${corner(200 + ux - uy, 100 + uy + ux)}L${corner(200 - ux - uy, 100 - uy + ux)}z"/></clipPath>`;
  for (let i = 0; i < count; i++) {
    const id = `moonlet-${i}`, stops = Array.from({ length: WAYPOINTS + 1 }, (_, n) => at(radii[i]!, starts[i]! - TAU * n / WAYPOINTS));
    const moon = `<g class="${id}" transform="translate(${stops[0]!.x} ${stops[0]!.y})"><use href="#${id}"/></g>`;
    out.defs += `<g id="${id}">${art[i]}</g>`;
    if (animate) out.css += `@keyframes ${id}{${stops.map(({ x, y }, n) => `${(n * 100 / WAYPOINTS).toFixed(4)}%{transform:translate(${x}px,${y}px)}`).join('')}}.${id}{animation:${id} ${LAPS[i]}s steps(${LAPS[i]! * TICKS / WAYPOINTS},end) infinite}`;
    out.back = moon + out.back;
    out.front += moon;
  }
  if (count) out.front = `<g clip-path="url(#moonlet-near)">${out.front}</g>`;
  return out;
}
