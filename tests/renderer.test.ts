import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrbitState, renderScene, renderError } from '../src/index.js';
import { createSatellites, position, ORBITS, TAU, TICKS, WAYPOINTS } from '../src/renderer/orbit.js';
import { readFile } from 'node:fs/promises';

const activity = { commits: 800, pullRequests: 50, reviews: 120, starsReceived: 75, accountAgeDays: 1800, currentStreak: 12 };
test('same normalized username and state produce identical SVG bytes', () => {
  const state = calculateOrbitState(activity);
  assert.equal(renderScene('mowhry', state), renderScene('mowhry', state));
  assert.equal(renderScene('MOWHRY', state), renderScene('mowhry', state));
  assert.deepEqual(createSatellites('Mowhry', state), createSatellites('mowhry', state));
  assert.notEqual(renderScene('mowhry', state), renderScene('octocat', state));
});
test('all satellites remain within the canvas for the entire orbit', () => {
  const state = calculateOrbitState({ ...activity, commits: 1e12 });
  for (const s of createSatellites('mowhry', state)) for (let i = 0; i < 360; i++) {
    const p = position(s.orbitIndex, TAU * i / 360);
    assert.ok(p.x >= 17 && p.x <= 383 && p.y >= 12 && p.y <= 188);
  }
});
test('the first satellite is visible in front of Earth, for every tested seed', () => {
  const state = calculateOrbitState({ ...activity, commits: 0, pullRequests: 0, reviews: 0 });
  for (let i = 0; i < 100; i++) {
    const s = createSatellites(`user-${i}`, state)[0]!;
    assert.ok(position(s.orbitIndex, s.angle).depth >= 0);
  }
});
test('separate foreground and background preserve Earth occlusion', () => {
  const svg = renderScene('mowhry', calculateOrbitState(activity));
  assert.ok(svg.indexOf('data-layer="back"') < svg.indexOf('href="#earth"'));
  assert.ok(svg.indexOf('data-layer="front"') > svg.indexOf('href="#earth"'));
  assert.match(svg, /clip-path="url\(#front-0\)"/);
  assert.match(svg, /clip-path="url\(#front-1\)"/);
});
test('orbital planes have distinct axes, alternate directions and close seamlessly', () => {
  assert.equal(new Set(ORBITS.map(o => o.tilt)).size, 4);
  assert.deepEqual(new Set(ORBITS.map(o => o.direction)), new Set([1, -1]));
  for (let i = 0; i < ORBITS.length; i++) {
    const rotation = ORBITS[i]!.tilt * Math.PI / 180;
    const a = position(i, 0), b = position(i, TAU);
    assert.equal(a.x, b.x); assert.equal(a.y, b.y);
    for (const angle of [Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4, Math.PI * 7 / 4]) {
      const p = position(i, angle);
      const nearSide = -(p.x - 200) * Math.sin(rotation) + (p.y - 100) * Math.cos(rotation);
      assert.equal(Math.sign(nearSide), Math.sign(p.depth), 'clip half-plane must agree with 3D depth');
    }
  }
  // An inclined orbit can be in front while ABOVE the screen's horizontal midpoint.
  const p = position(0, Math.PI / 6);
  assert.ok(p.depth > 0 && p.y < 100);
});
test('static export contains no animations; transparent export has no background', () => {
  const svg = renderScene('mowhry', calculateOrbitState(activity), { animation: false });
  assert.doesNotMatch(svg, /<style|<animate|@keyframes|<script|foreignObject/);
  assert.doesNotMatch(svg, /fill="#090e1c"/);
  assert.doesNotMatch(svg, /data:image/);
});
test('animated SVG is self-contained and lightweight even at the cap', () => {
  const svg = renderScene('mowhry', calculateOrbitState({ ...activity, commits: 1e12 }));
  assert.doesNotMatch(svg, /<script|foreignObject|(?:href|src)="https?:/);
  assert.match(svg, /prefers-reduced-motion/);
  assert.ok(Buffer.byteLength(svg) < 210000, `SVG too large: ${Buffer.byteLength(svg)}`);
  // Binary base64 can contain the letters "NaN" without a malformed SVG number.
  const markup = svg.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, '');
  assert.doesNotMatch(markup, /NaN|Infinity|undefined/);
});
test('untrusted labels cannot inject markup', () => {
  const name = '<script>alert("x")</script>';
  assert.doesNotMatch(renderScene(name, calculateOrbitState(activity)), /<script>/);
  assert.doesNotMatch(renderError(name), /<script>/);
});

test('reviewed example SVGs remain byte-identical to the renderer', async () => {
  for (const name of ['new', 'active', 'growing', 'veteran', 'extreme']) {
    const metrics = JSON.parse(await readFile(`fixtures/${name}.json`, 'utf8'));
    const expected = await readFile(`examples/constellations/${name}-static.svg`, 'utf8');
    assert.equal(renderScene('mowhry', calculateOrbitState(metrics), { animation: false }), expected);
  }
});

test('everything moves on one clock, so that browsers redraw the image as rarely as possible', () => {
  for (const activityLevel of [0, 1, 2, 3]) for (const body of ['earth', 'saturn', 'sun', 'pulsar']) {
    const svg = renderScene('mowhry', { satelliteCount: 21, orbitCount: 4, orbitCapacity: 6, satelliteTier: 4, starDensity: 5, activityLevel, communicationLevel: 3, score: 0, mothershipLevel: 8, moonCount: 3 },
      { body, sky: 'meteors', satellites: 'mixed' });
    const rules = [...svg.matchAll(/animation:([\w-]+) ([\d.]+)s (steps\((\d+),end\)|\S+)/g)];
    assert.ok(rules.length > 25);
    for (const [rule, name, duration, timing, steps] of rules) {
      // Without a timing of its own, an animation must give a stepped one to each of its frames.
      if (timing!.startsWith('infinite')) {
        const frames = svg.match(new RegExp(`@keyframes ${name}\\{((?:[^{}]+\\{[^}]*\\})+)\\}`))![1]!.match(/[^{}]+\{[^}]*\}/g)!.filter(frame => !frame.startsWith('to{'));
        assert.ok(frames.length > 4);
        for (const frame of frames) assert.match(frame, /animation-timing-function:(steps\(\d+,end\)|step-end)\}/, rule);
      } else assert.match(timing!, /^(steps\(\d+,end\)|step-end)$/, rule);
      assert.ok(Number.isInteger(Number(duration) * TICKS), rule);
      if (name!.startsWith('orbit-')) assert.equal(Number(duration) * TICKS / WAYPOINTS, Number(steps), rule);
    }
  }
});

test('the mothership grows section by section, and still images keep one ship in front of the world', () => {
  const state = calculateOrbitState({ commits: 5000, pullRequests: 1500, reviews: 0, starsReceived: 0, accountAgeDays: 900 });
  const draw = (mothershipLevel: number, animation: boolean) => renderScene('mowhry', { ...state, mothershipLevel }, { animation });
  assert.doesNotMatch(draw(0, true), /ship-|mothership/);
  let size = 0;
  for (let level = 1; level <= 8; level++) {
    const still = draw(level, false), moving = draw(level, true);
    assert.ok(still.length > size, `level ${level} adds something`);
    size = still.length;
    assert.doesNotMatch(still, /<style|class="ship/);
    assert.match(moving, /and a mothership/);
    const ids = [...moving.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, id] of moving.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
    for (const [, name] of moving.matchAll(/animation:([\w-]+) /g)) assert.ok(moving.includes(`@keyframes ${name}{`), name);
  }
  assert.throws(() => draw(9, true));
  assert.throws(() => renderScene('mowhry', { ...state, moonCount: 4 }));
});
