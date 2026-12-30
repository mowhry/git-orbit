#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { calculateOrbitState, DEFAULT_CONFIG } from './progression/orbit-state.js';
import type { ProgressionConfig } from './progression/orbit-state.js';
import { renderScene, renderError } from './renderer/scene.js';
import { normalizeActivity, validateUsername } from './github/activity.js';
import { collectActivity, GitHubError } from './github/client.js';
import { ActivityService, FileSnapshotStore } from './github/store.js';
import { STYLE_CHOICES, STYLE_KEYS, resolveStyle, type StyleOptions } from './style.js';
import type { GitHubActivity } from './types.js';

const styleHelp = STYLE_KEYS.map(key => {
  const words = STYLE_CHOICES[key].map((choice, i, all) => i < all.length - 1 ? `${choice},` : choice);
  if (key === 'colors') words.push('or', '#rrggbb');
  const lines = [''];
  for (const word of words) {
    if (`${lines.at(-1)} ${word}`.length > 56) lines.push('');
    lines[lines.length - 1] = `${lines.at(-1)} ${word}`.trim();
  }
  return `  --${key.padEnd(18)}${lines.join(`\n${' '.repeat(22)}`)}`;
}).join('\n');

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    demo: { type: 'boolean' }, fixture: { type: 'string' }, output: { type: 'string', short: 'o' },
    static: { type: 'boolean' },
    cache: { type: 'string', default: '.cache/orbit' }, refresh: { type: 'boolean' },
    config: { type: 'string' }, help: { type: 'boolean', short: 'h' },
    preset: { type: 'string' }, theme: { type: 'string' }, body: { type: 'string' }, satellites: { type: 'string' },
    colors: { type: 'string' }, orbits: { type: 'string' }, sky: { type: 'string' },
  } });
  if (values.help) {
    console.log(`git-orbit <username> [options]

Generate a pixel-art GitHub constellation. SVG goes to stdout by default.

  --demo              Simulated example, no network or token
  --fixture PATH      Activity JSON or saved GitHub snapshot
  -o, --output PATH   Write SVG to a file (creates parent directories)
  --static            No animation
  --cache DIR         Persistent activity cache (default: .cache/orbit)
  --refresh           Refresh the cached GitHub snapshot
  --config PATH       JSON overrides for progression weights/thresholds
  -h, --help          Show this help

Style (the first value is the default; "random" is drawn from the username):
${styleHelp}

A preset sets several options at once; options given explicitly win over it.

Live data requires GITHUB_TOKEN or GH_TOKEN. No token is embedded in the image.
Example: node dist/src/cli.js mowhry --demo --body black-hole --colors gold -o orbit.svg`);
    return;
  }
  if (positionals.length !== 1) throw new Error('Provide one GitHub username. See --help.');
  const username = validateUsername(positionals[0]!);
  const style: StyleOptions = Object.fromEntries(STYLE_KEYS.map(key => [key, values[key]]));
  resolveStyle(username, style); // Report a typo before any network request.
  if (values.demo && values.fixture) throw new Error('Choose either --demo or --fixture.');
  let config: ProgressionConfig = DEFAULT_CONFIG;
  if (values.config) {
    const custom = JSON.parse(await readFile(values.config, 'utf8')) as Partial<ProgressionConfig>;
    config = { ...DEFAULT_CONFIG, ...custom, weights: { ...DEFAULT_CONFIG.weights, ...custom.weights } };
  }
  let svg: string;
  try {
    let activity: GitHubActivity;
    if (values.demo) {
      activity = { commits: 800, pullRequests: 50, reviews: 120, starsReceived: 75, accountAgeDays: 1800, currentStreak: 12 };
      console.error('git-orbit: offline demo — simulated activity.');
    } else if (values.fixture) {
      const fixture = JSON.parse(await readFile(values.fixture, 'utf8')) as Record<string, unknown>;
      activity = normalizeActivity(fixture.activity ?? fixture);
    } else {
      const service = new ActivityService(name => collectActivity(name, { retryDelays: [1000, 4000, 10000] }), new FileSnapshotStore(values.cache!));
      const result = await service.get(username, values.refresh);
      activity = result.snapshot.activity;
      console.error(`git-orbit: ${result.source} GitHub snapshot from ${result.snapshot.fetchedAt}.`);
    }
    svg = renderScene(username, calculateOrbitState(activity, config), { ...style, animation: !values.static });
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
    console.error(`git-orbit: ${error.message}`);
    svg = renderError(error.code === 'not_found' ? 'No signal — user not found' : 'No signal — GitHub unavailable');
    process.exitCode = 1;
  }
  if (values.output) {
    // A failed refresh must not replace a working committed image.
    if (process.exitCode) return;
    await mkdir(dirname(values.output), { recursive: true });
    await writeFile(values.output, svg);
    console.error(`git-orbit: wrote ${values.output}.`);
  } else process.stdout.write(svg);
}

main().catch(error => { console.error(`git-orbit: ${(error as Error).message}`); process.exitCode = 1; });
