import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PRESETS, resolveStyle, STYLE_CHOICES } from '../src/index.js';
import { choose, contrast, current, editFileUrl, editReadmeUrl, fromHash, newFileUrl, newReadmeUrl, OPTIONS, readable, README_LINE, STAGES, STUDIO_URL, surprise, toHash, workflow, type Selection } from '../studio/model.js';

const template = await readFile('examples/profile-workflow.yml', 'utf8');
/** The `with:` inputs of the Orbit step, as the action would receive them. */
const inputs = (yaml: string) => Object.fromEntries([...yaml.split('- uses: mowhry/git-orbit@master')[1]!.split('- name:')[0]!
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
    assert.deepEqual(fromHash(toHash('octocat', selection)), { username: 'octocat', selection });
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

test('the README shows the same line as the studio, and shared links have their picture', async () => {
  assert.ok((await readFile('README.md', 'utf8')).includes(`\n${README_LINE}\n`));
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
