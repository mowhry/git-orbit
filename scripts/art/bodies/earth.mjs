/** The original Earth. Its pixels are part of the project's identity: keep them stable. */
export const label = 'Earth';
export const width = 72, height = 72, frameCount = 192, duration = 24;

const polygons = [
  // Deliberately simplified geographic silhouettes, longitude / latitude.
  [[-166,68],[-139,70],[-125,58],[-110,53],[-97,50],[-83,57],[-54,54],[-62,46],[-78,40],[-82,26],[-97,18],[-108,25],[-117,32],[-127,48],[-150,58]],
  [[-96,22],[-85,23],[-78,10],[-71,8],[-77,6],[-86,15]],
  [[-80,10],[-66,10],[-52,3],[-35,-7],[-40,-20],[-52,-35],[-70,-55],[-75,-38],[-71,-17],[-81,-5]],
  [[-54,82],[-25,76],[-42,60],[-58,65]],
  [[-17,36],[10,37],[26,32],[34,30],[43,12],[51,11],[42,-2],[36,-18],[20,-35],[12,-24],[7,-4],[-8,5],[-17,15]],
  [[-10,36],[-10,44],[-1,44],[-5,49],[7,54],[9,61],[24,71],[37,69],[30,58],[43,48],[29,41],[24,36],[16,40],[12,45],[5,43],[2,38]],
  [[-10,50],[-5,59],[0,57],[2,51]],
  [[28,70],[65,76],[110,70],[165,66],[170,52],[145,45],[137,34],[115,22],[106,7],[100,4],[89,21],[76,9],[68,23],[53,27],[44,13],[35,30],[38,45]],
  [[112,-12],[139,-10],[153,-25],[145,-39],[116,-34]],
  [[47,-13],[51,-16],[47,-26],[44,-23]],
];
function inside(x,y,points) {
  let hit=false;
  for (let i=0,j=points.length-1;i<points.length;j=i++) {
    const [xi,yi]=points[i], [xj,yj]=points[j];
    if ((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi) hit=!hit;
  }
  return hit;
}
function earthPixels(rotation=0) {
const rows=Array.from({length:72},()=>Array(72).fill(null));
for (let y=0;y<72;y++) for(let x=0;x<72;x++) {
  const nx=(x-35.5)/32, ny=(y-35.5)/32, d=nx*nx+ny*ny;
  if (d>1.16) continue;
  let color;
  if (d>1.05) color='#183454';
  else if (d>1) color=nx-ny<0.5?'#4b91b2':'#294466';
  else {
    const z=Math.sqrt(1-d), lat=Math.asin(-ny)*180/Math.PI;
    // Rotate the geography on a sphere, leaving the light and atmosphere stationary.
    const lon=((Math.atan2(nx,z)*180/Math.PI-25+rotation+180)%360+360)%360-180;
    const light=-0.42*nx-0.48*ny+0.77*z;
    const shade=light>0.65?3:light>0.3?2:light>0?1:0;
    const land=polygons.some(p=>inside(lon,lat,p));
    color=(land?['#24545c','#387968','#67a87b','#9bc686']:['#172b50','#22416b','#2d6391','#468faf'])[shade];
    if (lat>75 || lat < -73) color=['#3d607b','#779baa','#bed3ce','#e0e8db'][shade];
    // Narrow broken cloud bands; deterministic and deliberately sparse.
    const band=Math.sin(lon*0.085+lat*0.12)+Math.sin(lon*0.17-lat*0.09);
    if ((band>1.72 && Math.abs(lat)<65) || (lat>55 && lon>-45 && lon<0 && band>0.5))
      color=shade>2?'#dce8df':shade>1?'#9dbec2':'#456b84';
    // Sparse, ordered dither at the terminator.
    if (light<0.25 && light>0.1 && (x+2*y)%4===0) color=land?'#24545c':'#172b50';
  }
  rows[y][x]=color;
}
return rows;
}
export const frame = index => earthPixels(index * 360 / frameCount);
