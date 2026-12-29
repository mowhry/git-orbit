import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { calculateOrbitState, PRESETS, renderScene, resolveStyle, STYLE_CHOICES } from '../src/index.js';
import { SATELLITES } from '../src/renderer/assets.generated.js';
import { livery, LIVERIES, recolor } from '../src/renderer/liveries.js';
import { heading } from '../src/renderer/scene.js';
import { createSatellites, ORBITS, position, TAU } from '../src/renderer/orbit.js';
import { craftStyle, pick, STYLE_KEYS, type StyleOptions } from '../src/style.js';

const activity = { commits: 800, pullRequests: 50, reviews: 120, starsReceived: 75, accountAgeDays: 1800, currentStreak: 12 };
const state = calculateOrbitState(activity);
const full = calculateOrbitState({ ...activity, commits: 1e12, starsReceived: 1e6 });
const still = (options: StyleOptions, username = 'mowhry') => renderScene(username, state, { ...options, animation: false });
/** Base64 can contain any letters, so look at the markup alone. */
const markup = (svg: string) => svg.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, '');

test('no option, blank options and the classic preset all give the original look', () => {
  const blank = Object.fromEntries(STYLE_KEYS.map(key => [key, '']));
  assert.equal(still(blank), still({}));
  assert.equal(still({ preset: 'classic' }), still({}));
  assert.deepEqual(resolveStyle('mowhry'), { theme: 'transparent', body: 'earth', satellites: 'cubesat',
    colors: 'classic', orbits: 'dots', sky: 'stars' });
});

test('every advertised value renders a distinct, self-contained and lightweight scene', () => {
  for (const key of STYLE_KEYS) {
    const seen = new Set<string>();
    const values = STYLE_CHOICES[key].filter(value => value !== 'random');
    for (const value of values) {
      const svg = renderScene('mowhry', full, { [key]: value });
      const where = `${key}=${value}`;
      seen.add(svg);
      assert.ok(Buffer.byteLength(svg) < 250000, `${where} is too large: ${Buffer.byteLength(svg)}`);
      assert.doesNotMatch(markup(svg), /NaN|Infinity|undefined|<script|foreignObject|(?:href|src)="https?:/, where);
      const ids = [...markup(svg).matchAll(/ id="([^"]+)"/g)].map(match => match[1]!);
      assert.equal(new Set(ids).size, ids.length, `${where} repeats an id`);
      for (const [, target] of markup(svg).matchAll(/(?:href="|url\()#([^")]+)/g))
        assert.ok(ids.includes(target!), `${where} points at missing #${target}`);
      assert.doesNotMatch(renderScene('mowhry', full, { [key]: value, animation: false }),
        /<style|<animate|@keyframes|data:image/, `${where} static export`);
    }
    assert.equal(seen.size, values.length, `two ${key} values look the same`);
  }
});

test('the heaviest combination stays embeddable', () => {
  for (const body of STYLE_CHOICES.body) for (const sky of STYLE_CHOICES.sky) {
    const svg = renderScene('mowhry', full, { body, sky, satellites: 'mixed', colors: 'mixed', orbits: 'dashes', theme: 'dark' });
    assert.ok(Buffer.byteLength(svg) < 280000, `${body} + ${sky}: ${Buffer.byteLength(svg)}`);
  }
});

test('explicit options win over the preset', () => {
  const style = resolveStyle('mowhry', { preset: 'interstellar', colors: 'rose' });
  assert.equal(style.body, 'black-hole'); assert.equal(style.colors, 'rose');
});

test('presets only use values that users could type themselves', () => {
  for (const preset of Object.values(PRESETS)) for (const [key, value] of Object.entries(preset))
    assert.ok((STYLE_CHOICES[key as keyof StyleOptions] as readonly string[]).includes(value), `${key}=${value}`);
});

test('random looks are personal and never change between runs', () => {
  assert.deepEqual(resolveStyle('Mowhry', { preset: 'random' }), resolveStyle('mowhry', { preset: 'random' }));
  const looks = Array.from({ length: 60 }, (_, i) => resolveStyle(`user-${i}`, { preset: 'random' }));
  assert.ok(new Set(looks.map(look => JSON.stringify(look))).size > 50);
  assert.ok(looks.every(look => !Object.values(look).includes('random') && look.orbits !== 'none'));
});

test('mixed fleets vary craft by craft without moving anyone', () => {
  const style = resolveStyle('mowhry', { satellites: 'mixed', colors: 'mixed' });
  const fleet = Array.from({ length: 21 }, (_, id) => craftStyle('mowhry', id, style));
  assert.ok(new Set(fleet.map(craft => craft.type)).size > 3);
  assert.ok(new Set(fleet.map(craft => craft.color)).size > 3);
  const places = (svg: string) => svg.match(/class="flight-\d+" transform="[^"]+"/g);
  const [plain, mixed] = [{}, { satellites: 'mixed', colors: 'mixed' }].map(options => renderScene('mowhry', state, options));
  assert.deepEqual(places(mixed!), places(plain!));
});

test('a custom colour works with or without "#", and nothing else gets through', () => {
  assert.equal(still({ colors: '#FF8800' }), still({ colors: 'ff8800' }));
  assert.match(still({ colors: 'ff8800' }), /fill="#ff8800"/);
  for (const colors of ['#ff88', 'orange', '#ff8800"/><script>', 'constructor'])
    assert.throws(() => still({ colors }), /Unknown colors/);
  for (const key of STYLE_KEYS) assert.throws(() => still({ [key]: 'nope' }), new RegExp(`Unknown ${key} "nope". Choose `));
});

test('every livery is visible on every spacecraft, and tiers keep evolving', () => {
  for (const [name, { tiers, led }] of Object.entries(SATELLITES)) {
    assert.equal(new Set(tiers).size, 4, `${name} has four different tiers`);
    assert.ok(led[0]! >= 0 && led[0]! < 34 && led[1]! >= 0 && led[1]! < 24);
    for (const color of [...Object.keys(LIVERIES), '#ff8800']) for (const tier of tiers)
      assert.equal(recolor(tier, livery(color)) === tier, color === 'classic', `${name} ignores ${color}`);
  }
});

test('the GitHub Action exposes every style option and forwards it', async () => {
  const action = await readFile('action.yml', 'utf8');
  for (const key of STYLE_KEYS) {
    assert.match(action, new RegExp(`^  ${key}:$`, 'm'));
    assert.ok(action.includes(`ORBIT_${key.toUpperCase()}: \${{ inputs.${key} }}`));
    assert.ok(action.includes(`--${key} "$ORBIT_${key.toUpperCase()}"`));
  }
  assert.equal(action.split('"${style[@]}"').length - 1, 2, 'animated and static images share the style');
});

test('adding a value later leaves almost every random look alone', () => {
  const values = STYLE_CHOICES.body.filter(value => value !== 'random');
  let moved = 0;
  for (let i = 0; i < 1000; i++) {
    const before = pick(`user-${i}`, 'body', values), after = pick(`user-${i}`, 'body', [...values, 'brand-new']);
    if (after === before) continue;
    assert.equal(after, 'brand-new'); moved++;
  }
  assert.ok(moved > 30 && moved < 130, `${moved} of 1000 moved`);
});

test('craft with a front always face the way they travel', () => {
  for (const s of createSatellites('mowhry', full)) {
    const { facing, flips } = heading(s);
    const x = (t: number) => {
      const { rx, ry, tilt, direction } = ORBITS[s.orbitIndex]!, angle = s.angle + direction * TAU * t, r = tilt * Math.PI / 180;
      return Math.cos(angle) * rx * Math.cos(r) - Math.sin(angle) * ry * Math.sin(r);
    };
    assert.equal(Math.round(x(0) + 200), position(s.orbitIndex, s.angle).x);
    assert.ok(flips[0] >= 0 && flips[1] <= 1);
    for (let i = 0; i < 200; i++) {
      const t = (i + .5) / 200;
      if (flips.some(flip => Math.abs(t - flip) < .005)) continue;
      assert.equal(Math.sign(x(t + 1e-5) - x(t)), t > flips[0] && t < flips[1] ? -facing : facing, `craft ${s.id} at ${t}`);
    }
  }
  assert.match(renderScene('mowhry', state, { satellites: 'rocket' }), /\.face-0\{animation:face-0 [\d.]+s step-end infinite\}/);
  assert.doesNotMatch(renderScene('mowhry', state), /face-/);
});

test('stars stop at the synthwave horizon', () => {
  const field = still({ theme: 'synthwave' }).split('data-layer')[0]!;
  const rows = [...field.matchAll(/<g opacity="[\d.]+"><(?:rect|use)[^>]* y="(\d+)"/g)].map(match => Number(match[1]));
  assert.ok(rows.length > 10 && Math.max(...rows) < 170);
});
