import { HULL } from '../palette.mjs';

/** Deep-space probe: a big dish seen three-quarters on, its feed out front and a long boom behind. */
export const led = [18, 11];
export function draw(tier, r) {
  const { outline, bright, metal, shadow, panelLight, panel, panelDark, strut, brass, gold, lamp, glow } = HULL;
  const oval = (x, y, w, h, c) => { r(x + 2, y, w - 4, h, c); r(x + 1, y + 1, w - 2, h - 2, c); r(x, y + 3, w, h - 6, c); };
  const reach = [0, 6, 7, 8, 9][tier], left = [0, 6, 5, 4, 3][tier], tip = [0, 27, 30, 32, 33][tier];
  // Booms first, so the bus covers their roots.
  r(19, 11, tip - 20, 3, outline); r(19, 12, tip - 20, 1, metal);
  r(tip - 3, 10, 4, 5, outline); r(tip - 2, 11, 2, 3, bright); r(tip - 2, 13, 2, 1, shadow);
  if (tier >= 2) { r(16, 17, 5, 6, outline); r(17, 18, 3, 4, brass); r(17, 20, 3, 1, gold); }
  if (tier >= 3) { r(19, 2, 1, 7, shadow); r(19, 1, 1, 1, lamp); r(24, 8, 5, 5, outline); r(25, 9, 3, 3, metal); r(25, 9, 3, 1, bright); r(26, 10, 1, 1, glow); }
  if (tier === 4) { r(24, 12, 5, 5, outline); r(25, 13, 3, 3, strut); r(25, 12, 3, 1, bright); }
  r(14, 7, 8, 11, outline); r(15, 8, 6, 9, metal); r(15, 8, 6, 2, bright); r(20, 10, 1, 7, shadow); r(15, 16, 6, 1, shadow);
  // The golden record.
  if (tier === 4) { r(16, 13, 4, 3, gold); r(17, 14, 1, 1, outline); }
  oval(left - 1, 11 - reach, 12, 2 * reach + 3, outline);
  oval(left, 12 - reach, 10, 2 * reach + 1, bright);
  oval(left, 13 - reach, 8, 2 * reach - 1, panelLight);
  oval(left, 13 - reach, 7, 2 * reach - 1, panel);
  r(left + 2, 8, 3, 9, panelDark);
  // Feed on its mast, poking out in front of the dish.
  r(left - 3, 10, 4, 5, outline); r(left - 2, 11, 2, 3, gold); r(left, 12, 4, 1, bright);
}
