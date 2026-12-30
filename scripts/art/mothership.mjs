import { HULL } from './palette.mjs';

/**
 * One great ship for the accounts that outgrow the fleet. Each level adds a section: core, engines,
 * wings, habitat ring, tanks, dish and dock, second wings and command deck, golden flagship.
 * Drawn around 0,0, flying to the right.
 */
export const LEVELS = 8;
const C = { ...HULL, shade: '#8794b0', deep: '#434f6c', amber: '#a87b45', ice: '#d6fbff', red: '#ff6b6b', green: '#7be08a',
  slot: '#22304f', farSlot: '#2c3856' };
/** Widths of the ship while it turns round, from the side view to almost end on. */
const TURN = [.82, .5, .18];
const square = v => v * v;
const key = (x, y) => x + ',' + y;

/** Many rectangles in one path, each placed from the one before: much shorter than absolute positions. */
const shape = (list, fill) => { let px = 0, py = 0;
  return list.length ? `<path fill="${fill}" d="${list.map(([x, y, w = 1, h = 1], i) => { const d = `${i ? 'm' : 'M'}${x - px}${y - py < 0 ? '' : ' '}${y - py}h${w}v${h}h${-w}z`; px = x; py = y; return d; }).join('')}"/>` : ''; };

/** A small canvas: parts are stamped one after the other, each with its own dark outline. */
function canvas() {
  const px = new Map();
  const part = (paint, outlined = true) => {
    const own = new Map();
    paint((x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) c ? own.set(key(i, j), c) : own.delete(key(i, j)); });
    if (outlined) for (const k of own.keys()) { const [x, y] = k.split(',').map(Number);
      for (const [i, j] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (!own.has(key(i, j))) px.set(key(i, j), C.outline); }
    for (const [k, c] of own) px.set(k, c);
  };
  /** Painted from the most to the least common colour: a rectangle may run under the colours that come later. */
  const svg = () => {
    const count = {}, cells = [...px].map(([k, c]) => (count[c] = (count[c] ?? 0) + 1, [...k.split(',').map(Number), c])).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const order = Object.keys(count).sort((a, b) => (b === C.outline) - (a === C.outline) || count[b] - count[a]), rank = Object.fromEntries(order.map((c, i) => [c, i]));
    return order.map((c, n) => {
      const done = new Set(), free = (x, y) => rank[px.get(key(x, y))] >= n, list = [];
      for (const [x, y, own] of cells) {
        if (own !== c || done.has(key(x, y))) continue;
        let best = [0];
        for (let w = 1, h = 99; free(x + w - 1, y); w++) {
          let d = 0, gain = 0; while (d < h && free(x + w - 1, y + d)) d++; h = d;
          for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (px.get(key(x + i, y + j)) === c && !done.has(key(x + i, y + j))) gain++;
          if (gain > best[0]) best = [gain, w, h];
        }
        const [, w, h] = best; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) done.add(key(x + i, y + j));
        list.push([x, y, w, h]);
      }
      return shape(list, c);
    }).join('');
  };
  return { part, svg, px };
}

/** Where every section sits. x grows towards the nose, y = 0 is the axis. */
function plan(level) {
  const has = n => level >= n, big = has(7), s = { level, has, big };
  let x = 0;
  if (has(2)) x += big ? 9 : 7;
  if (has(5)) { s.tank = x; x += big ? 11 : 9; }
  if (has(3)) { s.wing = x; x += big ? 18 : 11; }
  if (has(4)) { s.ring = x + 5; x += 11; }
  s.hull = x; s.hullLength = big ? 26 : has(4) ? 23 : 17; x += s.hullLength;
  s.shift = -Math.round(x / 2); s.ry = big ? 17 : 14;
  return s;
}

function ringPixels(rx, ry, thick) {
  const list = [];
  for (let y = -ry; y <= ry; y++) for (let x = 0; x <= rx; x++)
    if (square(x / (rx + .5)) + square(y / (ry + .5)) <= 1 && square(x / Math.max(.6, rx - thick + .5)) + square(y / (ry - 2.5)) >= 1) list.push([x, y]);
  return list;
}

const shuttle = (r, x, y) => { r(x + 1, y, 5, 1, C.bright); r(x, y + 1, 7, 1, C.light); r(x + 4, y, 1, 1, C.glow); r(x, y + 2, 6, 1, C.shadow); r(x, y - 1, 2, 1, C.panelLight); };

/** Draw the ship. `squeeze` (1 = side view) narrows it while it turns, and opens the ring. */
function ship(level, squeeze = 1) {
  const s = plan(level), { has, big, hull: H, hullLength: L } = s, { part, svg, px } = canvas();
  const X = x => Math.round((x + s.shift) * squeeze);
  // Drawn as in the side view, columns brought together by the turn.
  const flat = (paint, outlined) => part(r => paint((x, y, w, h, c) => { const a = X(x), b = X(x + w); if (b > a) r(a, y, b - a, h, c); }), outlined);
  const open = Math.sqrt(1 - squeeze * squeeze), rx = Math.round(6 + open * (s.ry - 6)), ringX = X(s.ring ?? 0);
  const arc = near => part(r => {
    const rows = {};
    for (const [x, y] of ringPixels(rx, s.ry, open > .8 ? 3 : 4)) {
      const t = y / s.ry; (rows[y] ??= []).push(x);
      r(ringX + (near ? x : -x), y, 1, 1, near ? (t < -.55 ? C.bright : t < .25 ? C.light : t < .6 ? C.metal : t < .85 ? C.shade : C.shadow) : t < -.8 ? C.metal : t < .5 ? C.shadow : C.deep);
    }
    for (let y = 5 - s.ry; y <= s.ry - 5; y++) {
      const max = Math.max(...rows[y]), min = Math.min(...rows[y]);
      if (near) { r(ringX + max, y, 1, 1, y < 2 ? C.shade : C.shadow); r(ringX + min, y, 1, 1, y < 4 ? C.bright : C.metal); }
      r(ringX + (near ? max - 1 : 1 - max), y, 1, 1, near ? C.slot : C.farSlot);
    }
    if (has(8) && near) for (const y of [-s.ry + 4, s.ry - 4]) for (const x of rows[y]) r(ringX + x, y, 1, 1, y < 0 ? C.lamp : C.brass);
  });
  if (has(4)) {
    arc(false);
    flat(r => { r(s.ring - 1, 3 - s.ry, 1, 2 * s.ry - 5, C.metal); r(s.ring, 3 - s.ry, 1, 2 * s.ry - 5, C.shadow); });
  }
  // Swept solar wings
  const wing = (x, w, reach) => { for (const side of [-1, 1]) flat(r => {
    r(x + 2, side < 0 ? -3 : 2, 2, 2, C.brass);
    for (let d = 4; d <= reach; d++) {
      const at = x - Math.floor((d - 4) / 3), y = side * d, seam = (d - 4) % 3 === 2;
      r(at, y, w, 1, seam ? C.panelDark : C.panel);
      if (squeeze < 1) { if (!seam && side < 0 && (d - 4) % 3 === 1) r(at, y, w - 1, 1, C.panelLight); }
      else if (!seam) { r(at + 2, y, 1, 1, C.panelDark); r(at + 5, y, 1, 1, C.panelDark); if ((d - 4) % 3 === (side < 0 ? 1 : 0)) { r(at, y, 2, 1, C.panelLight); if (side < 0) r(at + 3, y, 2, 1, C.panelLight); } }
      r(at + w - 1, y, 1, 1, side < 0 ? C.metal : C.shadow);
    }
  }); };
  if (big) { wing(s.wing + 2, 8, 15); wing(s.wing + 11, 8, 15); } else if (has(3)) wing(s.wing + 2, 8, 12);
  // Backbone
  if (has(2)) flat(r => { r(4, -1, H - 3, 1, C.light); r(4, 0, H - 3, 1, C.shade); r(4, 1, H - 3, 1, C.deep); if (squeeze === 1) for (let x = 6; x < H; x += 3) r(x, -1, 1, 2, C.shadow); });
  if (has(4)) flat(r => { r(s.ring - 2, -2, 4, 5, C.metal); r(s.ring - 2, -2, 4, 1, C.bright); r(s.ring - 2, 2, 4, 1, C.shadow); });
  if (has(5)) {
    const w = big ? 9 : 7;
    for (const y of [-7, 3]) flat(r => {
      r(s.tank + 1, y, w - 2, 5, C.gold); r(s.tank, y + 1, w, 3, C.gold); r(s.tank + 1, y, w - 2, 1, C.lamp); r(s.tank + 1, y + 1, 2, 1, C.bright);
      r(s.tank, y + 3, w, 1, C.brass); r(s.tank + 1, y + 4, w - 2, 1, C.amber); r(s.tank + w - 3, y, 1, 5, C.amber);
    });
  }
  if (has(2)) {
    const h = big ? 7 : 4;
    flat(r => { r(3, 1 - h, 5, 2 * h - 1, C.metal); r(3, 1 - h, 5, 1, C.bright); r(3, 2 - h, 2, 2 * h - 3, C.light); r(7, 2 - h, 1, 2 * h - 3, C.shadow); r(3, h - 1, 5, 1, C.deep); r(5, -1, 2, 3, C.panel); r(5, -1, 2, 1, C.panelLight); });
    for (const y of big ? [-6, -1, 4] : [-3, 1]) flat(r => { r(0, y, 3, 3, C.shadow); r(0, y, 3, 1, C.shade); r(0, y + 2, 3, 1, C.deep); });
  }
  if (has(6)) {
    // Docking arm below, dish above
    flat(r => { r(H + 6, 6, 1, 5, C.metal); r(H + 7, 6, 1, 5, C.shadow); r(H + 3, 9, 10, 1, C.light); r(H + 3, 10, 10, 1, C.shadow); r(H + 2, 9, 2, 3, C.brass); r(H + 12, 9, 2, 3, C.brass); r(H + 2, 9, 2, 1, C.lamp); r(H + 12, 9, 2, 1, C.lamp); });
    flat(r => { r(H + 5, -8, 1, 3, C.shade); r(H + 1, -12, 9, 1, C.bright); r(H + 2, -11, 7, 1, C.light); r(H + 7, -11, 2, 1, C.shade); r(H + 3, -10, 5, 1, C.metal); r(H + 6, -10, 2, 1, C.shadow); r(H + 4, -9, 3, 1, C.shadow); r(H + 5, -14, 1, 2, C.shade); r(H + 5, -15, 1, 1, C.gold); });
  }
  if (big) flat(r => {
    r(H + 12, -10, 7, 5, C.metal); r(H + 11, -9, 1, 4, C.light); r(H + 12, -10, 6, 1, C.bright); r(H + 19, -8, 1, 3, C.shade); r(H + 20, -7, 1, 2, C.shade);
    r(H + 13, -8, 7, 1, C.glow); r(H + 17, -8, 2, 1, C.ice); r(H + 13, -7, 7, 1, C.panelDark); r(H + 14, -14, 1, 4, C.metal); r(H + 16, -12, 1, 2, C.shade);
  });
  // Main hull
  flat(r => {
    const half = has(4) ? 6 : 5, end = L - 9;
    for (let i = 0; i < L; i++) {
      const nose = Math.max(0, i - end), tail = Math.max(0, 2 - i), top = tail - half + Math.floor(nose * nose / 13), low = half - tail - Math.floor(nose * nose / 18);
      for (let y = top; y <= low; y++) r(H + i, y, 1, 1, y === top ? C.bright : y === low ? C.deep : y === low - 1 ? C.shadow : y < -1 ? C.light : y < 2 ? C.metal : C.shade);
    }
    for (const x of [6, 13]) r(H + x, 1 - half, 1, 2 * half - 2, C.shade);
    if (!big) r(H + 8, -3, 4, 1, C.metal);
    r(H + 1, 2, L - 4, 1, has(8) ? C.gold : C.panel); r(H + 1, 3, L - 5, 1, has(8) ? C.panel : C.panelDark);
    r(H + 1, -1, L - 9, 1, C.outline); r(H + 1, 0, L - 9, 1, C.shade);
    for (let x = 2; x < L - 9; x += 3) r(H + x, -1, 2, 1, C.lamp);
    if (big && squeeze === 1) for (const x of [2, 4, 8, 10, 15, 17]) r(H + x, -3, 1, 1, C.panel);
    r(H + L - 6, -2, 4, 1, C.panelDark); r(H + L - 6, -1, 5, 1, C.glow); r(H + L - 5, -2, 2, 1, C.ice);
    if (big) { r(H + 14, 4, 5, 2, C.outline); r(H + 15, 4, 3, 1, C.glow); r(H + 15, 5, 3, 1, C.panel); }
  });
  if (has(4)) arc(true);
  s.docks = has(8) ? [[H + 4, 13], [s.tank - 1, -10]] : has(6) ? [[H + 4, 13]] : [];
  if (squeeze < 1) for (const [x, y] of s.docks) flat(r => shuttle(r, x, y));
  return { svg: svg(), px, plan: s, X };
}

/** Everything the renderer animates, one piece of SVG for each state. */
export function draw(level) {
  const { svg, plan: s, X, px } = ship(level), slots = [...px].map(([k, c]) => [...k.split(',').map(Number), c]);
  const flame = long => { const a = [], b = [], c = []; for (const y of s.big ? [-6, -1, 4] : [-3, 1]) { const x = X(0); a.push([x - 2, y, 2, 3]); b.push([x - 2, y + 1, 2]); c.push([x - 4 - long, y + 1, 2 + long]); } return shape(a, C.glow) + shape(b, C.ice) + shape(c, C.panelLight); };
  // The ring turns: its lit windows slide down the near side and up the far side.
  const lit = (slot, dir, f) => slots.filter(([, y, c]) => c === slot && ((y * dir - f) % 4 + 4) % 4 < 2);
  const tip = s.big ? 15 : 12, wing = X((s.wing ?? 0) + 2) - Math.floor((tip - 4) / 3);
  return {
    side: svg,
    turns: TURN.map(squeeze => ship(level, squeeze).svg),
    flames: s.has(2) ? [flame(1), flame(0)] : [],
    windows: s.has(4) ? [0, 1, 2, 3].map(f => shape(lit(C.slot, 1, f).map(([x, y]) => [x, y]), C.lamp) + shape(lit(C.farSlot, -1, f).map(([x, y]) => [x, y]), C.amber)) : [],
    lights: [...s.has(3) ? [shape([[wing, -tip - 1, 2]], C.red), shape([[wing, tip + 1, 2]], C.green)] : [],
      ...s.big ? [shape([[X(s.hull + 14), -15], [X(s.hull + s.hullLength - 1), 1]], C.ice)] : []],
    shuttles: s.docks.map(([x, y]) => { const c = canvas(); c.part(r => shuttle(r, X(x), y)); return c.svg(); }),
  };
}
