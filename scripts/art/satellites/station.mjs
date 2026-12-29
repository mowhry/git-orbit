import { HULL } from '../palette.mjs';

/** Modular station: tall solar wings on a long truss, with pressurised modules in the middle. */
export const led = [19, 12];
export function draw(tier, r) {
  const { outline, bright, metal, shadow, panelLight, panel, panelDark, strut, brass, gold, lamp, glow } = HULL;
  // One wing is a single column; the truss painted over it later splits it into an upper and a lower array.
  const wing = (x, w, reach) => {
    r(x, 12 - reach, w, 2 * reach + 1, outline); r(x + 1, 13 - reach, w - 2, 2 * reach - 1, panel);
    r(x + 1, 13 - reach, 1, 2 * reach - 1, panelLight);
    const seam = reach === 7 ? 5 : reach - 3;
    for (const y of [12 - seam, 12 + seam]) r(x + 1, y, w - 2, 1, panelDark);
  };
  if (tier <= 2) for (const x of [3, 25]) wing(x, 6, tier === 1 ? 7 : 9);
  else for (const [x, reach] of [[0, tier === 3 ? 7 : 11], [6, tier === 3 ? 9 : 11], [23, tier === 3 ? 9 : 11], [29, tier === 3 ? 7 : 11]]) wing(x, 5, reach);
  const end = tier <= 2 ? 3 : 0, span = 34 - 2 * end;
  r(end, 10, span, 5, outline); r(end + 1, 11, span - 2, 2, metal); r(end + 1, 13, span - 2, 1, shadow);
  r(11, 8, 12, 8, outline); r(12, 9, 10, 6, metal); r(12, 9, 10, 2, bright); r(12, 14, 10, 1, shadow); r(15, 9, 1, 6, shadow);
  r(13, 12, 1, 1, outline); r(17, 12, 1, 1, outline);
  if (tier >= 2) { r(14, 16, 6, 5, outline); r(15, 15, 4, 5, metal); r(15, 15, 1, 5, bright); r(18, 15, 1, 5, shadow); r(15, 17, 4, 1, brass); }
  if (tier >= 3) { r(13, 3, 8, 6, outline); r(14, 4, 6, 4, metal); r(14, 4, 6, 1, bright); r(15, 5, 4, 2, glow); r(16, 8, 2, 1, shadow); }
  if (tier === 4) { r(15, 20, 4, 4, outline); r(16, 20, 2, 3, gold); r(16, 0, 1, 4, shadow); r(16, 0, 1, 1, lamp); r(1, 11, 9, 1, strut); r(24, 11, 9, 1, strut); }
}
