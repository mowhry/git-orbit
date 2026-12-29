import { HULL } from '../palette.mjs';

/** A polished ball trailing swept-back whips. Then: bigger with a third whip, paddles, gilded collar. */
export const directional = true;
export const led = [21, 6];
export function draw(tier, r) {
  const { outline, bright, light, metal, shadow, panelLight, panel, panelDark, brass, gold, lamp } = HULL;
  // Whips leave the ball towards the lower left, as if dragged by the flight.
  const whip = (x, y, steps, run) => {
    for (let i = 1; i <= steps; i++) r(x - i * run, y + i - 1, run, 1, tier === 4 ? brass : shadow);
    r(x - steps * run - 2, y + steps - 1, 2, 2, tier >= 3 ? gold : metal);
  };
  if (tier === 1) { whip(16, 11, 4, 2); whip(18, 14, 5, 1); }
  else { whip(15, 11, 5, 2); whip(16, 14, 6, 1); whip(20, 15, 6, 1); }
  if (tier >= 3) {
    const w = tier === 4 ? 9 : 7, h = tier === 4 ? 8 : 6, y = tier === 4 ? 1 : 3;
    r(12,6,15,1,shadow);
    for (const x of [13 - w, 26]) {
      const width = Math.min(w, 34 - x);
      r(x,y,width,h,outline);r(x+1,y+1,width-2,h-2,panel);r(x+1,y+1,width-2,1,panelLight);
      r(x+(width>>1),y+1,1,h-2,panelDark);
    }
  }
  if (tier === 4) { r(19,1,1,3,shadow);r(18,0,3,1,lamp); }
  const big = tier >= 2 ? 1 : 0, x = 15 - big, y = 5 - big, d = 9 + 2 * big;
  r(x+2,y-1,d-4,d+2,outline);r(x,y,d,d,outline);r(x-1,y+2,d+2,d-4,outline);
  r(x+2,y,d-4,d,metal);r(x+1,y+1,d-2,d-2,metal);r(x,y+2,d,d-4,metal);
  r(x+2,y,d-4,1,light);r(x+1,y+1,d-3,2,light);
  r(x,y+4,d,3+big,panel);r(x,y+4,d-2,1,panelLight);r(x+d-2,y+4,2,3+big,panelDark);
  if (tier === 4) { r(x,y+3,d,1,gold);r(x+1,y+8,d-2,1,brass); }
  r(x+2,y+d-1,d-4,1,shadow);r(x+d-4,y+d-2,3,1,shadow);
  r(x+2,y+1,2+big,2,bright);
}
