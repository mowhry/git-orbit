import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { STYLE_CHOICES } from '../src/index.js';

test('the profile workflow can commit both SVGs and persistent progress', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'orbit-repository-'));
  try {
    const git = (...args: string[]) => execFileSync('git', ['-C', directory, ...args], { encoding: 'utf8' });
    git('init', '--quiet');
    await writeFile(join(directory, '.gitignore'), await readFile('.gitignore'));
    await mkdir(join(directory, 'output/.orbit-state'), { recursive: true });
    for (const file of ['output/orbit.svg', 'output/orbit-static.svg', 'output/.orbit-state/mowhry.json'])
      await writeFile(join(directory, file), 'workflow output');
    git('add', '--', 'output/orbit.svg', 'output/orbit-static.svg', 'output/.orbit-state');
    assert.deepEqual(git('ls-files').trim().split('\n'),
      ['output/.orbit-state/mowhry.json', 'output/orbit-static.svg', 'output/orbit.svg']);
    for (const file of ['.env', '.local/legacy-station/orbit.py', 'orbit.svg'])
      assert.equal(git('check-ignore', file).trim(), file);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('the guide matches the workflow and the options', async () => {
  const guide = await readFile('docs/GUIDE.md', 'utf8');
  assert.ok(guide.includes(await readFile('examples/profile-workflow.yml', 'utf8')), 'copy-paste workflow is out of date');
  for (const [option, values] of Object.entries(STYLE_CHOICES)) {
    const row = guide.split('\n').find(line => line.startsWith(`| \`${option}\` | \``))!;
    assert.deepEqual([...row.matchAll(/`([^`]+)`/g)].slice(1).map(match => match[1]).sort(), [...values].sort(), option);
  }
});

test('images and links between the pages lead somewhere', async () => {
  const pages = ['README.md', 'CONTRIBUTING.md', 'docs/GUIDE.md', 'docs/USAGE.md', 'docs/MAINTAINING.md'];
  const read = async (path: string) => (await readFile(path, 'utf8')).replace(/```[\s\S]*?```/g, '');
  const anchors = (text: string) => [...text.matchAll(/^#+ (.+)$/gm)].map(match => match[1]!.toLowerCase().replace(/[^\w\- ]/g, '').replaceAll(' ', '-'));
  let checked = 0;
  for (const page of pages) for (const [, link] of (await read(page)).matchAll(/(?:src="|\]\()(?!https?:)([^")]+)/g)) {
    if (link === 'output/orbit.svg') continue; // In the reader's own repository.
    const [path, anchor] = link!.split('#'), target = path ? join(dirname(page), path) : page;
    await access(target);
    if (anchor) assert.ok(anchors(await read(target)).includes(anchor), `${page}: ${link}`);
    checked++;
  }
  assert.ok(checked > 60);
});
