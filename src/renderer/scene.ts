import type { OrbitState, RenderOptions, Satellite } from '../types.js';
import { BODIES, EFFECTS, SATELLITES } from './assets.generated.js';
import { createSatellites, orbitPath, position, frontClipPath, lapTime, ORBITS, TAU, TICKS, WAYPOINTS } from './orbit.js';
import { craftStyle, resolveStyle, type SatelliteType } from '../style.js';
import { body, bodyMotion } from './body.js';
import { livery, recolor } from './liveries.js';
import { MAX_MOONS, moons } from './moons.js';
import { mothership } from './mothership.js';
import { sky } from './sky.js';
import { stars } from './stars.js';
import { escapeXml } from './svg.js';
import { background, THEMES } from './themes.js';

type Point = ReturnType<typeof position>;
type Craft = Satellite & { type: SatelliteType; color: string };

function motion(s: Craft, activity: number): string {
  const frames = Array.from({ length: WAYPOINTS + 1 }, (_, i) => {
    const { x, y } = position(s.orbitIndex, s.angle + ORBITS[s.orbitIndex]!.direction * TAU * i / WAYPOINTS);
    return `${(i * 100 / WAYPOINTS).toFixed(4)}%{transform:translate(${x}px,${y}px)}`;
  }).join('');
  const duration = lapTime(s, activity);
  const turn = SATELLITES[s.type].directional ? heading(s) : undefined;
  return `@keyframes orbit-${s.id}{${frames}}.flight-${s.id}{animation:orbit-${s.id} ${duration}s steps(${duration * TICKS / WAYPOINTS},end) infinite}${turn
    // Stepped, so the craft turns around at once instead of being squashed flat.
    ? `@keyframes face-${s.id}{0%,100%{transform:scaleX(${turn.facing})}${turn.flips.map((t, i) =>
      `${(t * 100).toFixed(3)}%{transform:scaleX(${i ? turn.facing : -turn.facing})}`).join('')}}.face-${s.id}{animation:face-${s.id} ${duration}s step-end infinite}` : ''}`;
}

/** Which way a craft first travels on screen (1 right, -1 left), and when in its lap that reverses. */
export function heading({ orbitIndex, angle }: Pick<Satellite, 'orbitIndex' | 'angle'>): { facing: 1 | -1; flips: [number, number] } {
  const { rx, ry, tilt, direction } = ORBITS[orbitIndex]!, rotation = tilt * Math.PI / 180;
  // On a tilted ellipse x = A cos(angle + shift): it turns back twice, half a lap apart.
  const at = direction * (angle + Math.atan2(ry * Math.sin(rotation), rx * Math.cos(rotation)));
  const lap = ((at / TAU) % 1 + 1) % 1, first = lap < .5 ? .5 - lap : 1 - lap;
  return { facing: lap < .5 ? -1 : 1, flips: [first, first + .5] };
}

/** Symbol id of a sprite. Classic CubeSats keep the ids they have always had. */
function spriteId({ type, tier, color }: Pick<Craft, 'type' | 'tier' | 'color'>): string {
  const base = type === 'cubesat' ? `satellite-tier-${tier}` : `satellite-${type}-${tier}`;
  return color === 'classic' ? base : `${base}-${color.replace('#', '')}`;
}

/** Only the sprites this scene shows, each painted in the livery that needs it. */
function sprites(crafts: Craft[]): string {
  const used = new Map<string, Pick<Craft, 'type' | 'tier' | 'color'>>();
  // The original look has always embedded its four tiers; keep those images byte-identical.
  if (crafts.every(c => c.type === 'cubesat' && c.color === 'classic'))
    for (const tier of [1, 2, 3, 4]) used.set(`${tier}`, { type: 'cubesat', tier, color: 'classic' });
  else for (const craft of crafts) used.set(spriteId(craft), craft);
  return [...used.values()].map(craft => recolor(SATELLITES[craft.type].tiers[craft.tier - 1]!, livery(craft.color))
    .replace(/id="[^"]+"/, `id="${spriteId(craft)}"`)).join('');
}

function satellite(s: Craft, state: OrbitState, animate: boolean): string {
  const p = position(s.orbitIndex, s.angle);
  const accents = livery(s.color).leds, { led: [ledX, ledY], directional } = SATELLITES[s.type];
  const led = state.activityLevel > 1 ? (s.color === 'classic' ? '#a8f2de' : accents[0]) : accents[s.variant];
  return `<g class="flight-${s.id}" transform="translate(${p.x} ${p.y})">${directional ? `<g class="face-${s.id}" transform="scale(${heading(s).facing} 1)">` : ''}<g transform="translate(-17 -12)">
<use href="#${spriteId(s)}" width="34" height="24"/>
<rect x="${ledX}" y="${ledY}" width="1" height="1" fill="${led}"${animate ? ' class="led"' : ''}/>
${s.variant === 1 && s.type === 'cubesat' ? '<rect x="13" y="14" width="1" height="2" fill="#e8bd73"/>' : ''}
${animate && state.activityLevel >= 2 && s.id % 3 === 0 ? `<use href="#signal" x="18" y="0" width="6" height="6" color="${led}" opacity="0" class="radio" style="animation-delay:-${s.id}s"/>` : ''}
</g>${directional ? '</g>' : ''}</g>`;
}

function communications(satellites: Satellite[], level: number, activity: number, color: string): string {
  if (satellites.length < 2 || !level) return '';
  return satellites.slice(0, level).map((a, index) => {
    const b = satellites[(index + 1) % satellites.length]!;
    // Matching trajectory samples ensure the signal follows both moving endpoints.
    const frames: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const time = i / 40 * 12.5;
      const [pa, pb] = [a, b].map(s => position(s.orbitIndex, s.angle + time / lapTime(s, activity) * ORBITS[s.orbitIndex]!.direction * TAU)) as [Point, Point];
      const t = Math.max(0, Math.min(1, (i / 40 - .55) / .3));
      frames.push(`${i * 2.5}%{transform:translate(${Math.round(pa.x + (pb.x - pa.x) * t)}px,${Math.round(pa.y + (pb.y - pa.y) * t)}px);opacity:${i > 22 && i < 34 ? '.6' : '0'}}`);
    }
    // One short exchange on load: no permanent web of lines across the scene.
    return `<style>@keyframes relay-${index}{${frames.join('')}}</style><rect width="1" height="1" fill="${color}" opacity="0" style="animation:relay-${index} 12.5s steps(5,end)"/>`;
  }).join('');
}

export function renderScene(username: string, state: OrbitState, options: RenderOptions = {}): string {
  username = username.toLowerCase();
  if (!Number.isInteger(state.satelliteCount) || state.satelliteCount < 1 || state.satelliteCount > 21
    || !Number.isInteger(state.orbitCount) || state.orbitCount < 1 || state.orbitCount > 4
    || !Number.isInteger(state.orbitCapacity) || state.orbitCapacity < 1 || state.orbitCapacity > 6
    || state.satelliteCount > state.orbitCount * state.orbitCapacity
    || !Number.isInteger(state.satelliteTier) || state.satelliteTier < 1 || state.satelliteTier > 4
    || !Number.isInteger(state.starDensity) || state.starDensity < 0 || state.starDensity > 5) {
    throw new Error('Invalid constellation state.');
  }
  if (![state.activityLevel, state.communicationLevel].every(n => Number.isInteger(n) && n >= 0 && n <= 3)
    || !Number.isInteger(state.mothershipLevel) || state.mothershipLevel < 0 || state.mothershipLevel > 8
    || !Number.isInteger(state.moonCount) || state.moonCount < 0 || state.moonCount > MAX_MOONS)
    throw new Error('Invalid constellation effects.');
  const animate = options.animation ?? true, style = resolveStyle(username, options);
  const { theme, orbits } = style;
  const satellites: Craft[] = createSatellites(username, state).map(s => ({ ...s, ...craftStyle(username, s.id, style) }));
  const vehicles = satellites.map(s => satellite(s, state, animate)).join('');
  const orbitIndices = Array.from({ length: state.orbitCount }, (_, i) => i);
  const paths = orbitIndices.map(i => orbitPath(i, orbits));
  const foreground = orbitIndices.map(i => `<g clip-path="url(#front-${i})">${paths[i]}${satellites
    .filter(s => s.orbitIndex === i).map(s => satellite(s, state, animate)).join('')}</g>`).join('');
  const ship = mothership(state.mothershipLevel, animate);
  const family = moons(state.moonCount, style.body, satellites.map(s => position(s.orbitIndex, s.angle)), animate);
  const animation = animate ? `<style>
${satellites.map(s => motion(s, state.activityLevel)).join('')}
${bodyMotion(style.body)}${ship.css}${family.css}
@keyframes twinkle{0%,100%{opacity:.25}50%{opacity:.7}}.twinkle{animation:twinkle 11s steps(22,end) infinite}
@keyframes led{0%,87.5%,100%{opacity:.85}90.625%{opacity:.3}}.led{animation:led 8s steps(2,end) infinite}
@keyframes radio{0%,75%,100%{opacity:0}81.25%{opacity:.5}}.radio{animation:radio 16s steps(4,end) infinite}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 400 200" role="img" aria-labelledby="title desc" shape-rendering="crispEdges" style="image-rendering:pixelated;color:${THEMES[theme].ink}">
<title id="title">${escapeXml(username)}'s Git Orbit</title><desc id="desc">A pixel-art ${BODIES[style.body].label} with ${state.satelliteCount} satellites across ${state.orbitCount} orbital layers${state.moonCount ? `, ${state.moonCount} ${state.moonCount === 1 ? 'moon' : 'moons'}` : ''}${state.mothershipLevel ? ' and a mothership' : ''}, grown from GitHub activity.</desc>
<defs>${BODIES[style.body].symbol}${sprites(satellites)}${EFFECTS}${orbitIndices.map(frontClipPath).join('')}${ship.defs}${family.defs}</defs>
${animation}${background(theme)}${sky(username, style.sky, theme, animate)}
${stars(username, state.starDensity, animate)}
${paths.join('')}
<g data-layer="back">${vehicles}</g>
${animate ? communications(satellites, state.communicationLevel, state.activityLevel, livery(satellites[0]!.color).leds[0]) : ''}
${ship.back}${family.back}${body(style.body, animate)}${ship.front}${family.front}
<g data-layer="front">${foreground}</g>
</svg>\n`;
}

export function renderError(message = 'No signal'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 400 200" role="img" aria-label="${escapeXml(message)}" shape-rendering="crispEdges"><defs>${BODIES.earth.symbol}</defs><use href="#earth" x="164" y="58" width="72" height="72"/><text x="200" y="151" text-anchor="middle" font-family="monospace" font-size="9" fill="#7185a0">${escapeXml(message)}</text></svg>\n`;
}
