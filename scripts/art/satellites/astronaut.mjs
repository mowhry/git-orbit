import { HULL } from '../palette.mjs';

/** A waving spacewalker. Then: life-support pack and tether, free-flying jetpack, flag and gold visor. */
export const led = [19, 13];
export function draw(tier, r) {
  const { outline, bright, light, metal, shadow, panelLight, panel, panelDark, brass, gold, lamp } = HULL;
  if (tier === 2) {
    r(8,17,5,1,brass);r(6,18,2,1,brass);r(3,19,3,1,brass);r(1,18,2,1,brass);r(0,15,1,3,brass);r(0,13,2,2,gold);
    r(9,6,16,10,outline);r(10,7,14,8,panel);r(10,7,14,1,panelLight);
  }
  if (tier >= 3) {
    r(8,14,18,2,shadow);
    for (const x of [5, 25]) {
      r(x,9,5,10,outline);r(x+1,10,3,8,panel);r(x+1,10,1,8,panelLight);
      r(x+1,19,3,3,lamp);r(x+2,22,1,2,gold);
    }
  }
  if (tier === 4) { r(26,0,8,6,outline);r(27,1,6,4,panel);r(27,1,6,1,panelLight);r(27,3,6,1,bright);r(25,0,1,9,brass); }
  // Legs, one bent: weightless rather than standing
  r(12,15,5,7,outline);r(13,15,3,6,light);r(13,18,3,1,panel);r(13,20,3,1,shadow);
  r(18,15,5,5,outline);r(18,15,4,4,metal);r(19,17,3,1,panel);r(20,18,2,1,shadow);
  // Arms
  r(9,10,5,5,outline);r(10,11,4,3,light);r(11,11,1,3,panel);
  r(21,9,4,4,outline);r(23,5,4,7,outline);r(21,10,4,2,light);r(24,6,2,5,light);r(24,8,2,1,panel);
  // Torso
  r(13,9,9,8,outline);r(14,10,7,6,bright);r(20,10,1,6,metal);r(14,15,7,1,panel);r(16,12,4,2,shadow);
  // Helmet
  r(13,1,9,10,outline);r(12,2,11,8,outline);r(14,2,7,8,bright);r(13,3,9,6,bright);r(21,4,1,5,metal);r(14,9,7,1,metal);
  const [top, mid, low] = tier === 4 ? [lamp, gold, brass] : [panelLight, panel, panelDark];
  r(14,4,7,4,mid);r(14,4,7,1,top);r(15,5,2,1,bright);r(14,7,7,1,low);
  if (tier === 4) r(16,2,3,1,panel);
}
