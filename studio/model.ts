import { DEFAULT_CONFIG } from '../src/progression/orbit-state.js';
import { PRESETS, resolveStyle, STYLE_CHOICES, type Style } from '../src/style.js';
import type { GitHubActivity, OrbitState } from '../src/types.js';
import type { Unknown } from './activity.js';

/** Everything the page knows, free of any DOM so that it can be tested in Node. */
export type Option = keyof Style;
export type Preset = keyof typeof PRESETS;
export interface Selection { preset: Preset; overrides: Partial<Record<Option, string>> }

export const OPTIONS: readonly Option[] = ['body', 'satellites', 'colors', 'theme', 'sky', 'orbits'];
export const PRESET_NAMES = Object.keys(PRESETS) as Preset[];
export const STUDIO_URL = 'https://mowhry.github.io/git-orbit/';
export const WORKFLOW_PATH = '.github/workflows/orbit.yml';
/** The image links to the studio, so that visitors can make their own. */
export const README_LINE = `[![My GitHub activity in orbit](output/orbit.svg)](${STUDIO_URL})`;

/** Sample activity for each stage of growth; the same numbers as fixtures/. */
export const STAGES = {
  new: { commits: 0, pullRequests: 0, reviews: 0, starsReceived: 0, accountAgeDays: 1, currentStreak: 0 },
  active: { commits: 800, pullRequests: 50, reviews: 120, starsReceived: 75, accountAgeDays: 1800, currentStreak: 12 },
  growing: { commits: 4500, pullRequests: 200, reviews: 400, starsReceived: 250, accountAgeDays: 2800, currentStreak: 21 },
  veteran: { commits: 38000, pullRequests: 2000, reviews: 1400, starsReceived: 1800, accountAgeDays: 4200, currentStreak: 35 },
};
export type Stage = keyof typeof STAGES;

export interface LegendItem { kind: 'satellites' | 'moons' | 'mothership' | 'stars'; earned: boolean; title: string; detail: string }
/** What each part of the picture stands for, with the figures of one account and what comes next.
 * Figures that could not be read are said to be missing, and points without them are a minimum. */
export function legend(activity: GitHubActivity, state: OrbitState, unknown: readonly Unknown[] = []): LegendItem[] {
  const count = (value: number, unit: string): string => `${value.toLocaleString('en-US')} ${unit}${value === 1 ? '' : 's'}`;
  const detail = (value: number, unit: string, thresholds: readonly number[], next: string, complete: string): string => {
    const goal = thresholds.find(threshold => threshold > value);
    return `${count(value, unit)}, ${goal ? `${next} at ${goal.toLocaleString('en-US')}` : complete}`;
  };
  const { satelliteCount, moonCount, mothershipLevel, score } = state;
  const partial = unknown.includes('pullRequests') || unknown.includes('reviews'), least = `at least ${count(score, 'point')}`;
  return [
    { kind: 'satellites', earned: true, title: `${partial ? 'At least ' : ''}${count(satelliteCount, 'satellite')}`,
      detail: partial ? least : detail(score, 'point', DEFAULT_CONFIG.satelliteThresholds, 'next', 'all here') },
    unknown.includes('pullRequests') ? { kind: 'moons', earned: false, title: 'Moons', detail: 'pull requests: no answer from GitHub' }
      : { kind: 'moons', earned: moonCount > 0, title: moonCount ? count(moonCount, 'moon') : 'No moon yet',
        detail: detail(activity.pullRequests, 'pull request', DEFAULT_CONFIG.moonThresholds, moonCount ? 'next' : 'first', 'all here') },
    { kind: 'mothership', earned: mothershipLevel > 0,
      title: mothershipLevel ? `Mothership, ${partial ? 'at least ' : ''}level ${mothershipLevel} of 8` : partial ? `Mothership, from ${DEFAULT_CONFIG.mothershipThresholds[1]!.toLocaleString('en-US')} points` : 'No mothership yet',
      detail: partial ? least : detail(score, 'point', DEFAULT_CONFIG.mothershipThresholds, mothershipLevel ? 'next part' : 'first part', 'complete') },
    { kind: 'stars', earned: state.starDensity > 0, title: 'Starry sky',
      detail: unknown.includes('starsReceived') ? 'stars received: no answer from GitHub'
        : detail(activity.starsReceived, 'GitHub star', DEFAULT_CONFIG.starThresholds, 'fuller', 'as full as it gets') },
  ];
}

/** Concrete values for every option. "mixed" stays as is; "random" never enters a selection. */
export function current({ preset, overrides }: Selection): Style {
  return resolveStyle('studio', { preset, ...overrides });
}

/** Pick one value, remembering it only when it differs from the preset. */
export function choose(selection: Selection, option: Option, value: string): Selection {
  const overrides = { ...selection.overrides, [option]: value };
  if (current({ preset: selection.preset, overrides: {} })[option] === current({ preset: selection.preset, overrides })[option])
    delete overrides[option];
  return { preset: selection.preset, overrides };
}

export function surprise(random: () => number): Selection {
  return OPTIONS.reduce<Selection>((selection, option) => {
    const values = (STYLE_CHOICES[option] as readonly string[]).filter(value =>
      value !== 'random' && value !== 'none' && value !== 'transparent' && value !== 'light');
    return choose(selection, option, values[Math.floor(random() * values.length)]!);
  }, { preset: 'classic', overrides: {} });
}

/** A link that reopens the page exactly as it is. With a guest instead of a username, it shows
 * someone's scene to other people, who are then invited to make their own. */
export function toHash(username: string, { preset, overrides }: Selection, guest = ''): string {
  const query = new URLSearchParams();
  if (username) query.set('user', username);
  else if (guest) query.set('view', guest);
  query.set('preset', preset);
  for (const option of OPTIONS) if (overrides[option]) query.set(option, overrides[option].replace('#', ''));
  return `#${query}`;
}

/** Links can be old or edited by hand: anything unknown is ignored, one value at a time. */
export function fromHash(hash: string): { username: string; guest: string; selection: Selection } {
  const query = new URLSearchParams(hash.replace(/^#/, '')), preset = query.get('preset') ?? '';
  let selection: Selection = { preset: PRESET_NAMES.find(name => name === preset) ?? 'classic', overrides: {} };
  for (const option of OPTIONS) {
    const value = query.get(option);
    if (!value || value === 'random') continue;
    try { selection = choose(selection, option, value); } catch { /* keep the preset's value */ }
  }
  return { username: query.get('user') ?? '', guest: query.get('view') ?? '', selection };
}

/** The published workflow with its style block rewritten, and its trigger when the default
 * branch has an unusual name; everything else is left alone. */
export function workflow(template: string, username: string, selection: Selection, branch = 'main'): string {
  const block = /( *)# ---- Your style ----\n[^]*?(?=\n *- name:)/;
  if (!block.test(template)) throw new Error('The workflow template has no style block.');
  const trigger = 'branches: [main, master]';
  if (!template.includes(trigger)) throw new Error('The workflow template has no push trigger.');
  const triggered = branch === 'main' || branch === 'master' ? template : template.replace(trigger, () => `branches: [${JSON.stringify(branch)}]`);
  return triggered.replace(block, (_, indent: string) => [
    '# ---- Your style ----',
    `# Change it here: ${STUDIO_URL}${toHash(username, selection)}`,
    `preset: ${selection.preset}`,
    ...OPTIONS.filter(option => selection.overrides[option]).map(option => {
      const value = selection.overrides[option]!;
      // Unquoted, some hex colours are numbers to YAML.
      return `${option}: ${option === 'colors' && /^#?[0-9a-f]{6}$/i.test(value) ? `'${value.replace('#', '')}'` : value}`;
    }),
  ].map(line => indent + line).join('\n'));
}

export const profileUrl = (username: string): string => `https://github.com/${username}/${username}`;
/** GitHub's own "new file" page, already filled in. Nothing is written until the user commits. */
export const newFileUrl = (username: string, branch: string, content: string, path = WORKFLOW_PATH): string =>
  `${profileUrl(username)}/new/${encodeURIComponent(branch)}?${new URLSearchParams({ filename: path, value: content })}`;
export const editFileUrl = (username: string, branch: string): string =>
  `${profileUrl(username)}/edit/${encodeURIComponent(branch)}/${WORKFLOW_PATH}`;
export const editReadmeUrl = (username: string, branch: string, path = 'README.md'): string =>
  `${profileUrl(username)}/edit/${encodeURIComponent(branch)}/${encodeURIComponent(path)}`;
export const newReadmeUrl = (username: string, branch: string): string =>
  newFileUrl(username, branch, `${README_LINE}\n`, 'README.md');
export const actionsUrl = (username: string): string => `${profileUrl(username)}/actions`;
export const newRepositoryUrl = (username: string): string =>
  `https://github.com/new?${new URLSearchParams({ name: username, visibility: 'public' })}`;

const luminance = (channels: number[]): number => channels
  .map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index]!, 0);
export const contrast = (a: string, b: string): number => {
  const [dark, light] = [a, b].map(hex => luminance(hex.match(/[0-9a-f]{2}/gi)!.map(pair => parseInt(pair, 16)))).sort((x, y) => x - y);
  return (light! + .05) / (dark! + .05);
};
/** The page borrows its accent from the fleet; very dark colours are lightened until text is readable. */
export function readable(hex: string, background: string): string {
  let color = hex;
  while (contrast(color, background) < 4.5)
    color = `#${color.match(/[0-9a-f]{2}/gi)!.map(pair => Math.min(255, parseInt(pair, 16) + 8).toString(16).padStart(2, '0')).join('')}`;
  return color;
}
