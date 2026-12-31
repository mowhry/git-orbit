import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PRESETS, resolveStyle, STYLE_CHOICES } from '../src/index.js';
import { estimate, readActivity } from '../studio/activity.js';
import { calculateOrbitState } from '../src/index.js';
import { choose, contrast, current, editFileUrl, editReadmeUrl, fromHash, legend, newFileUrl, newReadmeUrl, OPTIONS, readable, README_LINE, STAGES, STUDIO_URL, surprise, toHash, workflow, type Selection } from '../studio/model.js';

const template = await readFile('examples/profile-workflow.yml', 'utf8');
/** The `with:` inputs of the Orbit step, as the action would receive them. */
const inputs = (yaml: string) => Object.fromEntries([...yaml.split('- uses: mowhry/git-orbit@v1')[1]!.split('- name:')[0]!
  .matchAll(/^ {10}([a-z-]+): (.+)$/gm)].map(([, key, value]) => [key!, value!.replace(/^'|'$/g, '')]));

test('the page previews the same stages as the example gallery', async () => {
  for (const [name, activity] of Object.entries(STAGES))
    assert.deepEqual(activity, JSON.parse(await readFile(`fixtures/${name}.json`, 'utf8')), name);
});

test('only differences from the preset are remembered', () => {
  const preset: Selection = { preset: 'interstellar', overrides: {} };
  const changed = choose(preset, 'satellites', 'ufo');
  assert.deepEqual(changed.overrides, { satellites: 'ufo' });
  assert.deepEqual(choose(changed, 'satellites', PRESETS.interstellar.satellites), preset);
});

test('the generated workflow gives the action exactly the look on screen', () => {
  let state = 7;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const selections = [...Object.keys(PRESETS).map(preset => fromHash(`#preset=${preset}`).selection),
    ...Array.from({ length: 200 }, () => surprise(random)), choose({ preset: 'warp', overrides: {} }, 'colors', '#112233')];
  for (const selection of selections) {
    const { username: _user, 'output-dir': output, ...style } = inputs(workflow(template, 'mowhry', selection));
    assert.equal(output, 'output');
    assert.deepEqual(resolveStyle('mowhry', style), current(selection));
  }
});

test('the workflow changes nothing but the style, quotes colours and links back', () => {
  const selection = choose({ preset: 'warp', overrides: {} }, 'colors', '#112233');
  const yaml = workflow(template, 'mowhry', selection);
  const [head, tail] = [template.split('          # ----')[0]!, template.slice(template.indexOf('      - name: Save'))];
  assert.ok(yaml.startsWith(head) && yaml.endsWith(tail));
  assert.match(yaml, /\n {10}colors: '112233'\n/);
  assert.match(yaml, /# Change it here: https:\/\/mowhry\.github\.io\/git-orbit\/#user=mowhry&preset=warp&colors=112233\n/);
  assert.equal(workflow(template, 'mowhry', selection, 'master'), yaml);
  assert.equal(workflow(template, 'mowhry', selection, 'trunk'), yaml.replace('[main, master]', '["trunk"]'));
  assert.throws(() => workflow('name: other', 'mowhry', selection), /style block/);
});

test('shared links restore the look and ignore anything unknown', () => {
  let state = 3;
  for (let i = 0; i < 50; i++) {
    const selection = surprise(() => (state = state * 16807 % 2147483647) / 2147483647);
    assert.deepEqual(fromHash(toHash('octocat', selection)), { username: 'octocat', guest: '', selection });
  }
  assert.deepEqual(fromHash('#preset=__proto__&body=marz&sky=random&colors=%22onload&satellites=ufo&other=1').selection,
    { preset: 'classic', overrides: { satellites: 'ufo' } });
  assert.deepEqual(fromHash('').selection, { preset: 'classic', overrides: {} });
});

test('GitHub links carry the whole workflow without breaking out of the URL', () => {
  const yaml = workflow(template, 'octocat', surprise(() => .5));
  const url = new URL(newFileUrl('octocat', 'main', yaml));
  assert.equal(url.origin + url.pathname, 'https://github.com/octocat/octocat/new/main');
  assert.equal(url.searchParams.get('filename'), '.github/workflows/orbit.yml');
  assert.equal(url.searchParams.get('value'), yaml);
  assert.ok(url.href.length < 6000, `${url.href.length} characters`);
  assert.equal(editFileUrl('octocat', 'main'), 'https://github.com/octocat/octocat/edit/main/.github/workflows/orbit.yml');
});

test('the guide shows the same line as the studio, and shared links have their picture', async () => {
  assert.ok((await readFile('docs/GUIDE.md', 'utf8')).includes(`\n${README_LINE}\n`));
  const html = await readFile('studio/index.html', 'utf8'), png = await readFile('docs/social-preview.png');
  assert.ok(html.includes(`content="${STUDIO_URL}social-preview.png"`) && html.includes(`<link rel="canonical" href="${STUDIO_URL}">`));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], ['width', 'height'].map(side => Number(html.match(`og:image:${side}" content="(\\d+)"`)![1])));
});

test('README links edit the real file, or create one that shows the image', () => {
  assert.equal(editReadmeUrl('octocat', 'main', 'readme.md'), 'https://github.com/octocat/octocat/edit/main/readme.md');
  const url = new URL(newReadmeUrl('octocat', 'main'));
  assert.equal(url.searchParams.get('filename'), 'README.md');
  assert.equal(url.searchParams.get('value'), `${README_LINE}\n`);
});

test('the page accent stays readable whatever the fleet colour', () => {
  for (const color of ['#000000', '#000080', '#400000', '#737373', '#ffffff'])
    assert.ok(contrast(readable(color, '#0e1526'), '#0e1526') >= 4.5, color);
  assert.equal(readable('#6da6cb', '#0e1526'), '#6da6cb');
});

test('every option of the engine can be chosen on the page', () => {
  assert.deepEqual([...OPTIONS, 'preset'].sort(), Object.keys(STYLE_CHOICES).sort());
});

test('the page has every element its script looks up', async () => {
  const [html, script] = await Promise.all([readFile('studio/index.html', 'utf8'), readFile('studio/studio.ts', 'utf8')]);
  // The colour picker is the one control the script creates itself.
  for (const [, id] of script.matchAll(/\$(?:<\w+>)?\('([\w-]+)'\)/g))
    assert.ok(id === 'custom' || html.includes(`id="${id}"`), id);
});

test('a shared link shows an account without offering its install steps', () => {
  const selection = choose({ preset: 'warp', overrides: {} }, 'body', 'mars');
  assert.equal(toHash('', selection, 'octocat'), '#view=octocat&preset=warp&body=mars');
  assert.deepEqual(fromHash('#view=octocat&preset=warp&body=mars'), { username: '', guest: 'octocat', selection });
  assert.equal(toHash('mowhry', selection, 'octocat'), '#user=mowhry&preset=warp&body=mars');
});

const calendar = { total: { 2025: 226, 2026: 272 }, contributions: [
  { date: '2026-12-28', count: 2 }, { date: '2026-12-29', count: 5 }, { date: '2026-12-31', count: 0 }] };

test('the estimate never counts more contributions than the calendar', () => {
  const activity = estimate(calendar, 7, 0, 16, '2026-12-30');
  assert.deepEqual([activity.commits, activity.pullRequests, activity.reviews, activity.currentStreak], [491, 7, 0, 2]);
  assert.equal(calculateOrbitState(activity).satelliteCount, 5);
  const capped = estimate(calendar, 400, 400, 0, '2026-12-30');
  assert.deepEqual([capped.commits, capped.pullRequests, capped.reviews], [0, 400, 98]);
});

test('real activity: the profile first, then an estimate, and honest failures', async () => {
  const asked: string[] = [];
  const web = (answers: Record<string, unknown>) => async (url: string) => {
    asked.push(url);
    const key = Object.keys(answers).find(part => url.includes(part));
    if (!key) return new Response('', { status: 404 });
    return typeof answers[key] === 'number' ? new Response('', { status: answers[key] }) : Response.json(answers[key]);
  };
  const activity = { commits: 9, pullRequests: 1, reviews: 0, privateContributions: 330, starsReceived: 0, accountAgeDays: 5, currentStreak: 0 };
  assert.deepEqual(await readActivity('octocat', web({ '.orbit-state/octocat.json': { version: 1, activity } }), '2026-12-30'), { activity, source: 'profile', unknown: [] });
  assert.equal(asked.length, 1, 'nothing else is asked when the profile has the figures');

  const found = await readActivity('octocat', web({ jogruber: calendar, 'q=author': { total_count: 7 }, 'q=reviewed-by': 403, '/repos': [{ stargazers_count: 16 }] }), '2026-12-30');
  assert.ok(typeof found === 'object' && found.source === 'minimum', 'a refused search is not a zero');
  assert.deepEqual(found.unknown, ['reviews']);
  assert.deepEqual([found.activity.commits, found.activity.pullRequests, found.activity.reviews, found.activity.starsReceived], [491, 7, 0, 16]);
  const whole = await readActivity('octocat', web({ jogruber: calendar, 'search/issues': { total_count: 0 } }), '2026-12-30');
  assert.ok(typeof whole === 'object' && whole.source === 'minimum' && whole.unknown.join() === 'starsReceived', 'refused repositories are not zero stars');
  const all = await readActivity('octocat', web({ jogruber: calendar, 'search/issues': { total_count: 0 }, '/repos': [] }), '2026-12-30');
  assert.ok(typeof all === 'object' && all.source === 'estimate' && !all.unknown.length);
  assert.equal(await readActivity('nobody', web({}), '2026-12-30'), 'missing');
  assert.equal(await readActivity('octocat', web({ jogruber: 503 }), '2026-12-30'), 'unavailable');
  assert.equal(await readActivity('octocat', async () => { throw new Error('offline'); }, '2026-12-30'), 'unavailable');
});

test('the legend announces exactly what the engine will draw next', () => {
  const zero = STAGES.new, of = (activity: typeof zero) => legend(activity, calculateOrbitState(activity));
  assert.deepEqual(of(zero).map(({ title, detail }) => `${title}: ${detail}`), ['1 satellite: 0 points, next at 50', 'No moon yet: 0 pull requests, first at 1',
    'No mothership yet: 0 points, first part at 2,500', 'Starry sky: 0 GitHub stars, fuller at 10']);
  // Follow every "at N" to the end: the picture changes there, and not one step before.
  for (const [index, field, drawn] of [[0, 'commits', 'satelliteCount'], [1, 'pullRequests', 'moonCount'], [2, 'commits', 'mothershipLevel'], [3, 'starsReceived', 'starDensity']] as const) {
    let value = 0, steps = 0;
    for (let next; (next = of({ ...zero, [field]: value })[index]!.detail.match(/ at ([\d,]+)$/)); steps++) {
      const goal = Number(next[1]!.replaceAll(',', '')), at = (amount: number) => calculateOrbitState({ ...zero, [field]: amount })[drawn];
      assert.equal(at(goal - 1), at(value));
      assert.equal(at(goal), at(value) + 1);
      value = goal;
    }
    assert.equal(steps, [7, 3, 8, 5][index]);
  }
  assert.deepEqual(of({ ...zero, commits: 1e6, pullRequests: 1e4, starsReceived: 1e4 }).map(item => item.earned), [true, true, true, true]);
});

test('the legend never presents a missing figure as a zero', () => {
  const activity = { ...STAGES.new, commits: 6000 }, state = calculateOrbitState(activity);
  const [satellites, moons, ship, sky] = legend(activity, state, ['pullRequests', 'reviews', 'starsReceived']);
  assert.deepEqual([satellites!.title, satellites!.detail, ship!.title], ['At least 8 satellites', 'at least 6,000 points', 'Mothership, at least level 2 of 8']);
  for (const item of [moons!, sky!]) assert.doesNotMatch(`${item.title} ${item.detail}`, /\d|No moon/);
  assert.match(legend(STAGES.new, calculateOrbitState(STAGES.new), ['reviews'])[2]!.title, /^Mothership, from 2,500 points$/);
});

test('the version to release has notes', async () => {
  const { version } = JSON.parse(await readFile('package.json', 'utf8')) as { version: string };
  assert.match(await readFile('CHANGELOG.md', 'utf8'), new RegExp(`^## ${version.replaceAll('.', '\\.')} `, 'm'));
});
