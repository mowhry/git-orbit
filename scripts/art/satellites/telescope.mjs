import { HULL } from '../palette.mjs';

/** Space telescope: a fat tube looking right, aperture door swung open, arrays above and below. */
export const led = [19, 12];
export function draw(tier, r) {
  const { outline, bright, light, metal, shadow, panelLight, panel, panelDark, strut, brass, gold, lamp, glow } = HULL;
  const back = [0, 9, 7, 6, 5][tier], front = [0, 21, 23, 24, 25][tier], half = [0, 3, 5, 6, 7][tier];
  const foil = tier >= 3, x = 16 - half, w = 2 * half + 1;
  // Mast and arrays.
  r(15, 5, 3, 15, shadow);
  for (const [y, h] of tier === 1 ? [[2, 3], [20, 3]] : [[1, 4], [20, 3]]) {
    r(x - 1, y - 1, w + 2, h + 2, outline); r(x, y, w, h, panel); r(x, y, w, 1, panelLight);
    for (const seam of tier === 1 ? [16] : [16 - 3, 16, 16 + 3]) r(seam, y, 1, h, panelDark);
    if (tier === 4) for (const cap of [x, x + w - 1]) r(cap, y, 1, h, strut);
  }
  // Door, hinged on the upper lip of the aperture.
  const door = [[front + 2, 6], [front + 3, 4], [front + 4, 2]].slice(0, tier === 1 ? 2 : 3);
  for (const [a, b] of door) r(a - 1, b - 1, 4, 4, outline);
  for (const [a, b] of door) { r(a, b, 2, 2, tier === 4 ? gold : metal); r(a, b, 1, 2, tier === 4 ? lamp : bright); }
  // Slim forward tube, then the fatter aft shroud.
  r(13, 8, front - 13, 9, outline); r(back - 1, 6, 15 - back, 13, outline);
  r(14, 9, front - 14, 7, metal); r(14, 9, front - 14, 2, bright); r(14, 15, front - 14, 1, shadow);
  r(back, 7, 13 - back, 11, foil ? gold : metal); r(back, 7, 13 - back, 2, foil ? lamp : bright); r(back, 16, 13 - back, 2, foil ? brass : shadow);
  if (tier >= 2) r(15, 9, 1, 7, foil ? shadow : brass);
  if (foil) r(21, 9, 2, 7, panel);
  if (tier === 4) { r(0, 8, 3, 9, outline); r(1, 9, 1, 7, bright); r(2, 11, 2, 3, metal); }
  // Aperture ring seen three-quarters on, with the mirror glinting inside.
  r(front - 1, 8, 6, 9, outline); r(front, 7, 4, 11, outline);
  r(front, 9, 4, 7, bright); r(front + 1, 8, 2, 9, light); r(front + 1, 9, 2, 7, outline);
  r(front + 1, 10, 1, 5, glow); if (tier === 4) r(front + 1, 11, 2, 3, lamp);
}
