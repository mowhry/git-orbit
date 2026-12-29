import { HULL } from '../palette.mjs';

/** The original CubeSat. Each tier adds hardware to the previous one. */
export const led = [18, 11];
export function draw(tier, r) {
  const { outline, metal, bright, shadow } = HULL;
  r(13,7,8,11,outline); r(14,8,6,8,metal); r(14,8,6,2,bright);
  r(14,10,2,6,'#c9d3df'); r(19,10,1,7,shadow); r(15,16,5,1,shadow);
  r(10,11,4,2,shadow);r(20,11,4,2,shadow);
  const panelWidth=tier===1?7:9, left=tier===1?3:1, right=23;
  const top=tier>=3?7:9, height=tier>=3?10:7;
  for(const x of [left,right]) {
    r(x,top,panelWidth,height,outline);r(x+1,top+1,panelWidth-2,height-2,'#2459a0');
    r(x+1,top+1,panelWidth-2,1,'#6da6cb');
    for(let a=x+3;a<x+panelWidth-1;a+=3) r(a,top+1,1,height-2,'#173a6c');
    r(x+1,top+4,panelWidth-2,1,'#173a6c');
  }
  r(16,3,1,5,shadow);r(15,3,3,1,bright);r(16,2,1,1,'#ffd477');
  r(16,12,2,3,shadow);r(16,12,2,1,outline);
  if(tier>=2) { r(20,7,2,3,'#d5ad6e');r(14,18,5,1,outline);r(15,18,3,1,shadow); }
  if(tier>=3) { r(20,3,1,5,shadow);r(19,2,4,1,bright);r(20,3,3,1,metal);r(21,4,1,1,shadow);r(15,19,3,2,outline);r(16,19,1,1,'#62c7d0'); }
  if(tier===4) {r(0,5,11,2,outline);r(1,5,9,1,'#6e76bb');r(22,5,11,2,outline);r(23,5,9,1,'#6e76bb');r(14,10,1,6,'#e5b96f');r(18,17,2,1,'#e5b96f');}
}
