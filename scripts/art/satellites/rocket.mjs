import { HULL } from '../palette.mjs';

/** Retro rocket flying to the right: livery nose and fins, porthole, and a flame that grows by tier. */
export const directional = true;
export const led = [12, 12];
export function draw(tier, r) {
  const { outline, bright, metal, shadow, panelLight, panel, panelDark, gold, lamp, glow } = HULL;
  const L = 11, R = [0, 19, 21, 22, 24][tier], w = R - L + 1;
  const ink = ([x, y, w, h]) => r(x - 1, y - 1, w + 2, h + 2, outline);
  const mirror = list => list.flatMap(([x, y, w, h]) => [[x, y, w, h], [x, 25 - y - h, w, h]]);
  const fins = mirror([[[L, 6, 4, 3], [L - 2, 5, 4, 2]], [[L, 6, 5, 3], [L - 2, 4, 5, 2], [L - 4, 3, 4, 1]],
    [[L, 4, 5, 2], [L - 2, 3, 5, 1], [L - 4, 2, 5, 1]], [[L, 4, 7, 2], [L - 3, 3, 8, 1], [L - 6, 2, 8, 1]]][tier - 1]);
  const nose = [[R + 1, 9, 3, 7], [R + 4, 10, 2, 5], [R + 6, 11, tier === 1 ? 1 : 2, 3]];
  const boosters = tier >= 3 ? mirror([[L, 5, tier === 3 ? 9 : 12, 3]]) : [];
  for (const shape of [...fins, ...boosters, ...nose, [L, 9, w, 7]]) ink(shape);
  // Strap-on boosters sit under the fins, so the fin roots merge into them.
  for (const [x, y, len, h] of boosters) { r(x, y, len - 2, h, metal); r(x + len - 2, y, 2, h, panelLight); r(x - 4, y + 1, 4, 1, lamp); }
  for (const f of fins) r(...f, f[1] < 12 ? panel : panelDark);
  r(L, 9, w, 7, metal); r(L, 9, w, 2, bright); r(L, 15, w, 1, shadow);
  for (const n of nose) r(...n, panel);
  r(R + 1, 9, 3, 2, panelLight); r(R + 4, 10, 2, 1, panelLight);
  r(R - 5, 10, 5, 5, shadow); r(R - 4, 11, 3, 3, glow); r(R - 4, 11, 1, 1, bright);
  if (tier >= 2) r(L + 2, 9, 2, 7, tier === 4 ? gold : panel);
  if (tier === 4) r(L + 5, 11, 2, 3, shadow);
  r(L - 3, 9, 3, 7, outline); r(L - 2, 10, 2, 5, shadow);
  const f = [0, 4, 5, 6, 8][tier];
  if (tier === 4) r(L - 5, 10, 3, 5, gold);
  r(L - 1 - f, 11, f - 1, 3, gold); r(L - 2 - f, 12, f, 1, lamp);
}
