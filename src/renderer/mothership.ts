import { MOTHERSHIP } from './assets.generated.js';
import { TICKS } from './orbit.js';

/** One great ship for the accounts that outgrow the fleet. It flies in front of the body, turns
 * round at the edge of the scene, and comes back behind it. All times below are in ticks. */
const RX = 156, RY = 38, CENTER = 'translate(200 120)', SEGMENTS = 16;
/** How long each pose lasts while it turns round. */
const HOLD = 15;
/** Where the lap starts, and where still images show the ship. */
const START = 190;

/** Half a lap around 0,0: a pixel at a time, slowing down at both ends. */
const LAP = (() => {
  const times = [0], stops = [-RX];
  for (let i = 1; i <= SEGMENTS; i++) {
    stops.push(Math.round(-RX * Math.cos(Math.PI * i / SEGMENTS)));
    const pixels = stops[i]! - stops[i - 1]!;
    times.push(times[i - 1]! + pixels * Math.max(3, Math.round(92 / pixels)));
  }
  const half = times[SEGMENTS]!;
  const at = (t: number): { x: number; y: number } => {
    const i = Math.max(0, times.findIndex(time => time > t) - 1), done = (t - times[i]!) / (times[i + 1]! - times[i]!);
    return { x: stops[i]! + Math.floor(done * (stops[i + 1]! - stops[i]!) + 1e-9), y: Math.round(RY * Math.sin(Math.PI * (i + done) / SEGMENTS)) };
  };
  return { half, times, stops, at };
})();

const percent = (t: number): string => `${+(t * 100 / LAP.half).toFixed(4)}%`;
const move = (x: number, y = 0): string => `transform:translate(${x}px,${y}px)`;
const HALF = LAP.half / TICKS;

/** An animated group. The delay is written on the element, where the GIF export expects it. */
const group = (name: string, content: string, delay: number, hidden = false, extra = ''): string =>
  `<g class="ship-${name}" style="animation-delay:${delay}s"${hidden ? ' opacity="0"' : ''}${extra}>${content}</g>`;

/** Leaves its dock twice per half lap, and is back before the ship turns round. */
function shuttleTrip(index: number): string {
  const [dx, dy] = index ? [-9, -3] : [17, 2], n = Math.abs(dx!), m = Math.abs(dy!);
  let frames = `0%{${move(0)};animation-timing-function:step-end}`;
  for (const trip of [0, 1]) {
    let t = Math.round(trip * LAP.half / 2) + 180 + 60 * index;
    for (const [x, y, steps, wait] of [[0, 0, m, 8 * m], [0, dy, n, 6 * n], [dx, dy, 0, 160], [dx, dy, n, 6 * n], [0, dy, m, 8 * m], [0, 0, 0, 0]] as [number, number, number, number][]) {
      frames += `${percent(t)}{${move(x, y)};animation-timing-function:${steps ? `steps(${steps},end)` : 'step-end'}}`;
      t += wait;
    }
  }
  return `@keyframes ship-shuttle-${index}{${frames}to{${move(0)}}}.ship-shuttle-${index}{animation:ship-shuttle-${index} ${HALF}s infinite}`;
}

export interface Layers { defs: string; css: string; back: string; front: string }

/** `level` counts the sections built so far; there is no ship at level 0. */
export function mothership(level: number, animate: boolean): Layers {
  const art = MOTHERSHIP[level - 1];
  if (!art) return { defs: '', css: '', back: '', front: '' };
  const start = LAP.at(START), lights = art.lights.map((light, i) => animate ? group('light', light, [0, -1, -.5][i]!) : light).join('');
  const parts = `${art.side}${animate ? art.flames.map((flame, i) => group('flame', flame, -i / 2, i > 0)).join('') : art.flames[0] ?? ''}${
    animate ? art.windows.map((lit, i) => group('window', lit, i ? (i - 4) / 2 : 0, i > 0)).join('') : art.windows[0] ?? ''}${lights}${
    art.shuttles.map((shuttle, i) => animate ? group(`shuttle-${i}`, shuttle, -START / TICKS) : shuttle).join('')}`;
  if (!animate) return { defs: '', css: '', back: '', front: `<g transform="${CENTER}"><g transform="translate(${start.x} ${start.y})">${parts}</g></g>` };

  const { half, times, stops, at } = LAP, turn = art.turns.length * HOLD, delay = -START / TICKS;
  const x = stops.slice(0, -1).map((stop, i) => `${percent(times[i]!)}{transform:translateX(${stop}px);animation-timing-function:steps(${stops[i + 1]! - stop},end)}`).join('');
  let y = '', last: number | undefined;
  for (let t = 0; t < half; t++) if (at(t).y !== last) y += `${percent(t)}{transform:translateY(${last = at(t).y}px)}`;
  // While it turns, the side view gives way to narrower and narrower poses, then back.
  const poses = art.turns.map((_, i) => {
    const from = (art.turns.length - 1 - i) * HOLD, to = half - from - HOLD;
    return `@keyframes ship-pose-${i}{0%{opacity:0}${percent(from)}{opacity:1}${percent(from + HOLD)}{opacity:0}${percent(to)}{opacity:1}${from ? `${percent(to + HOLD)},to{opacity:0}` : 'to{opacity:1}'}}.ship-pose-${i}{animation:ship-pose-${i} ${HALF}s step-end infinite}`;
  }).join('');
  const css = `@keyframes ship-x{${x}to{transform:translateX(${RX}px)}}.ship-x{animation:ship-x ${HALF}s infinite}
@keyframes ship-y{${y}}.ship-y{animation:ship-y ${HALF}s step-end infinite}
@keyframes ship-side{0%{opacity:0}${percent(turn)}{opacity:1}${percent(half - turn)},to{opacity:0}}.ship-side{animation:ship-side ${HALF}s step-end infinite}${poses}
@keyframes ship-near{0%{opacity:1}50%,to{opacity:0}}.ship-near{animation:ship-near ${2 * HALF}s step-end infinite}
@keyframes ship-far{0%{opacity:0}50%,to{opacity:1}}.ship-far{animation:ship-far ${2 * HALF}s step-end infinite}
@keyframes ship-flame{0%{opacity:1}50%,to{opacity:0}}.ship-flame{animation:ship-flame 1s step-end infinite}
@keyframes ship-window{0%{opacity:1}25%,to{opacity:0}}.ship-window{animation:ship-window 2s step-end infinite}
@keyframes ship-light{0%{opacity:1}25%,to{opacity:0}}.ship-light{animation:ship-light 2s step-end infinite}${art.shuttles.map((_, i) => shuttleTrip(i)).join('')}`;
  const ship = group('side', '<use href="#ship"/>', delay) + art.turns.map((_, i) => group(`pose-${i}`, `<use href="#ship-turn-${i}"/>`, delay, true)).join('');
  // The way back is the way out turned over around the centre; the ship itself is only mirrored.
  const pass = (far: boolean): string => group(far ? 'far' : 'near', `<g transform="${CENTER}${far ? ' scale(-1 -1)' : ''}">${
    group('x', group('y', far ? `<g transform="scale(1 -1)">${ship}</g>` : ship, delay, false, ` transform="translate(0 ${start.y})"`), delay, false, ` transform="translate(${start.x} 0)"`)}</g>`, delay, far);
  return {
    defs: `<g id="ship">${parts}</g>${art.turns.map((pose, i) => `<g id="ship-turn-${i}">${pose}</g>`).join('')}`,
    css, back: pass(true), front: pass(false),
  };
}
