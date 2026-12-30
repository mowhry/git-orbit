import { BODIES, BODY_NAMES } from './assets.generated.js';

export { BODY_NAMES };
export type Body = typeof BODY_NAMES[number];

export function bodyMotion(name: Body): string {
  const { frameCount, rows, width, height, duration } = BODIES[name], columns = frameCount / rows;
  // One animation runs along a line of frames, the other moves on to the next line.
  return `@keyframes ${name}-turn{to{transform:translateX(-${columns * width}px)}}.${name}-turn{animation:${name}-turn ${duration / rows}s steps(${columns},end) infinite}`
    + `@keyframes ${name}-line{to{transform:translateY(-${rows * height}px)}}.${name}-line{animation:${name}-line ${duration}s steps(${rows},end) infinite}`;
}

/** Whatever sits at the centre of the scene, always centred on (200, 100). */
export function body(name: Body, animate: boolean): string {
  const { width, height, frameCount, rows, dataUri, solid } = BODIES[name];
  const box = `x="${200 - width / 2}" y="${100 - height / 2}" width="${width}" height="${height}"`;
  const still = `<use href="#${name}" ${box}/>`;
  if (!animate) return still;
  // The nested viewport clips exactly one whole pixel frame. A disabled animation
  // naturally shows frame zero; the static symbol also covers unsupported image loads,
  // except under translucent or changing silhouettes, where it would show through.
  return `${solid ? still : ''}<svg ${box} viewBox="0 0 ${width} ${height}" overflow="hidden" aria-hidden="true"><g class="${name}-line"><image class="${name}-turn" width="${frameCount / rows * width}" height="${rows * height}" href="${dataUri}"/></g></svg>`;
}
