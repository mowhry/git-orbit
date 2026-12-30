import { HULL } from './palette.mjs';

/** Moons share the colours of the world they orbit, so that the scene keeps a single palette. */
const OUTLINE = HULL.outline;
/** One palette per kind of world: ramp from night to full light, then the accent of the main moon and its brightest point. */
const FAMILIES = {
  ice:    { ramp: ['#294466', '#4b7fa8', '#8dbbd6', '#cbe4ee', '#f6fcff'], accent: '#4f8cb8', spark: '#f6fcff' },
  sand:   { ramp: ['#4a3547', '#8f5f4c', '#c08c5c', '#e6c088', '#fbeccb'], accent: '#a5603f', spark: '#fbeccb' },
  ember:  { ramp: ['#261d2a', '#40323f', '#64505b', '#8f7679', '#bb9d95'], accent: '#ec7a2b', spark: '#ffd75f', glows: true },
  violet: { ramp: ['#2b1a68', '#5a35b4', '#8a62dc', '#b79cf4', '#e9e0ff'], accent: '#62d6f0', spark: '#c4faf4', glows: true },
  rust:   { ramp: ['#40272f', '#6d4a48', '#9c7366', '#c6a392', '#eedccf'], accent: '#ad5a3a', spark: '#fbf3e6' },
  silver: { ramp: ['#343a52', '#666d85', '#a0a6b6', '#d2d5db', '#f8f6ee'], accent: '#c99a55', spark: '#ffd477' },
};
const FAMILY_OF = { earth: 'ice', neptune: 'ice', saturn: 'sand', jupiter: 'sand', lava: 'ember', sun: 'ember', 'black-hole': 'ember', wormhole: 'violet', alien: 'violet', mars: 'rust', moon: 'silver', pulsar: 'silver' };

/** Marks: [x, y, w, h, tone]. A number shifts the shade, 'a' is the accent and 's' the spark. */
const pit = (x, y) => [[x, y, 2, 2, -1], [x + 1, y + 2, 1, 1, 1], [x + 2, y + 1, 1, 1, 1]];
/** A thin line that follows the round of the ball: height of its middle, slope, and the columns it covers. */
const line = (size, y, slope, tone, from = 0, to = size) => Array.from({ length: to - from }, (_, i) => { const u = (from + i + .5) / size * 2 - 1;
  return [from + i, Math.round(y - slope * u * size / 2 + (1 - u * u) * size * .1 - size * .05), 1, 1, tone]; });
const MARKS = {
  small: line(8, 4, .3, 'a', 2, 5), second: line(12, 6, .3, 'a', 2, 9),
  ice: [...line(20, 9, .3, 'a'), [13, 3, 1, 2, 'a'], [12, 5, 1, 2, 'a'], [11, 7, 1, 2, 'a'], [10, 9, 1, 2, 'a'], [9, 11, 1, 2, 'a'], [8, 13, 1, 3, 'a']],
  sand: [...line(20, 8, .3, 'a'), ...line(20, 9, .3, 'a', 4, 13), ...line(20, 13, .3, 'a')],
  ember: [...line(20, 10, .3, 'a'), [10, 4, 1, 2, 'a'], [9, 6, 1, 3, 'a'], [8, 9, 1, 3, 'a'], ...line(20, 10, .3, 's', 7, 11)],
  violet: [...line(20, 10, .3, 'a'), ...line(20, 10, .3, 's', 7, 10), ...pit(12, 5)],
  rust: [...line(20, 10, .3, 'a', 3, 16), ...line(20, 11, .3, 'a', 6, 11), [7, 0, 6, 1, 's'], [6, 1, 7, 1, 's'], [7, 2, 4, 1, 's']],
  silver: [...line(20, 11, .3, 'a'), ...pit(10, 4), ...pit(5, 6), ...pit(7, 14)],
};

/** A clean ball lit from the upper left, centred on 0,0, as { "x,y": colour }. `dim` leaves the brightest shade to the main moon. */
function ball({ ramp, accent, spark, glows }, size, marks, dim) {
  const r = size / 2, cells = new Map();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (x + .5 - r) / r, ny = (y + .5 - r) / r, d = nx * nx + ny * ny;
    if (d > (size > 8 ? 1 : .97)) continue;
    const light = -.55 * nx - .55 * ny + .63 * Math.sqrt(Math.max(0, 1 - d));
    let shade = light > .9 ? 4 : light > .58 ? 3 : light > .2 ? 2 : light > -.18 ? 1 : 0, colour;
    if (dim) shade = Math.min(3, shade);
    for (const [a, b, w, h, tone] of marks) if (x >= a && x < a + w && y >= b && y < b + h) {
      if (typeof tone === 'number') { if (shade) shade = Math.max(1, Math.min(4, shade + tone)); }
      else if (glows || shade > 1) colour = tone === 'a' ? accent : spark;
    }
    cells.set(`${x - r},${y - r}`, colour ?? ramp[shade]);
  }
  for (const k of [...cells.keys()]) { const [x, y] = k.split(',').map(Number);
    for (const e of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (!cells.has(e)) cells.set(e, OUTLINE); }
  return cells;
}
function paint(cells) {
  const byColour = new Map();
  for (const [x, y, c] of [...cells].map(([k, c]) => [...k.split(',').map(Number), c]).sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
    const list = byColour.get(c) ?? byColour.set(c, []).get(c), last = list.at(-1);
    if (last && last[1] === y && last[0] + last[2] === x) last[2]++; else list.push([x, y, 1]);
  }
  return [...byColour].map(([c, list]) => `<path fill="${c}" d="${list.map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}z`).join('')}"/>`).join('');
}
/** The moons of one world, around 0,0: 8, 12, then 20 pixels wide. */
export function moons(body) {
  const name = FAMILY_OF[body], f = FAMILIES[name];
  if (!f) throw new Error(`${body}: choose the colours of its moons in scripts/art/moons.mjs.`);
  return [ball(f, 8, f.glows ? MARKS.small : [], true), ball(f, 12, MARKS.second, true), ball(f, 20, MARKS[name])].map(paint);
}
