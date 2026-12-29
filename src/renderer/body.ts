import { BODIES, BODY_NAMES } from './assets.generated.js';

export { BODY_NAMES };
export type Body = typeof BODY_NAMES[number];

export function bodyMotion(name: Body): string {
  const { frameCount, width, duration } = BODIES[name];
  return `@keyframes ${name}-turn{to{transform:translateX(-${frameCount * width}px)}}.${name}-turn{animation:${name}-turn ${duration}s steps(${frameCount},end) infinite}`;
}

/** Whatever sits at the centre of the scene, always centred on (200, 100). */
export function body(name: Body, animate: boolean): string {
  const { width, height, frameCount, dataUri, solid } = BODIES[name];
  const box = `x="${200 - width / 2}" y="${100 - height / 2}" width="${width}" height="${height}"`;
  const still = `<use href="#${name}" ${box}/>`;
  if (!animate) return still;
  // The nested viewport clips exactly one whole pixel frame. A disabled animation
  // naturally shows frame zero; the static symbol also covers unsupported image loads,
  // except under translucent or changing silhouettes, where it would show through.
  return `${solid ? still : ''}<svg ${box} viewBox="0 0 ${width} ${height}" overflow="hidden" aria-hidden="true"><image class="${name}-turn" width="${frameCount * width}" height="${height}" href="${dataUri}"/></svg>`;
}
