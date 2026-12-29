import { HULL } from '../palette.mjs';

/** A flying saucer. Then: wider with an aerial, a pilot on board, gilded rim and tractor beam. */
export const led = [17, 13];
export function draw(tier, r) {
  const { outline, bright, light, metal, shadow, panelLight, panel, panelDark, brass, gold, lamp, glow } = HULL;
  const row = (y, half, h, colour) => r(17 - half, y, 2 * half + 1, h, colour);
  const w = [0, 8, 11, 13, 16][tier], dome = [0, 3, 4, 5, 5][tier], top = [0, 6, 4, 2, 2][tier];
  // Gaps between the scanlines let the background through, so the beam reads as light.
  if (tier === 4) for (let i = 0; i < 3; i++) { row(18 + i * 2, 4 + i, 1, glow); row(18 + i * 2, 1 + i, 1, lamp); }
  if (tier === 2) { r(17,1,1,2,shadow);r(16,0,3,1,lamp); }
  row(top - 1, dome - 2, 1, outline); row(top, dome - 1, 1, outline); row(top + 1, dome, 9 - top, outline);
  row(top, dome - 2, 1, glow); row(top + 1, dome - 1, 9 - top, glow);
  if (tier >= 3) { row(4,1,1,panelDark);row(5,2,3,panelDark);r(15,6,2,1,bright);r(18,6,2,1,bright);row(8,1,2,panelDark); }
  r(19 - dome, top + 1, 1, 9 - top - 2, bright); r(20 - dome, top, 1, 1, bright);
  // Polished top, livery band with lamps, shaded belly
  row(9, w - 4, 1, outline); row(10, w - 1, 1, outline); row(11, w, 5, outline); row(16, w - 2, 1, outline); row(17, w - 5, 1, outline);
  row(10, w - 4, 1, bright); row(11, w - 2, 1, tier === 4 ? gold : light);
  row(12, w - 1, 3, panel); row(12, w - 1, 1, panelLight); row(14, w - 1, 1, panelDark);
  row(15, w - 3, 1, tier === 4 ? brass : metal); row(16, w - 5, 1, shadow);
  const size = tier >= 3 ? 2 : 1;
  for (let x = 4; x < w - 1; x += 4) { r(17 + x, 13, size, 1, lamp); r(18 - x - size, 13, size, 1, lamp); }
}
