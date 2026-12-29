import { PRESETS, resolveStyle, STYLE_CHOICES, type Style } from '../src/style.js';

/** Everything the page knows, free of any DOM so that it can be tested in Node. */
export type Option = keyof Style;
export type Preset = keyof typeof PRESETS;
export interface Selection { preset: Preset; overrides: Partial<Record<Option, string>> }

export const OPTIONS: readonly Option[] = ['body', 'satellites', 'colors', 'theme', 'sky', 'orbits'];
export const PRESET_NAMES = Object.keys(PRESETS) as Preset[];
export const STUDIO_URL = 'https://mowhry.github.io/git-orbit/';
export const WORKFLOW_PATH = '.github/workflows/orbit.yml';
export const README_LINE = '![My GitHub constellation](output/orbit.svg)';

/** Sample activity for each stage of growth; the same numbers as fixtures/. */
export const STAGES = {
  new: { commits: 0, pullRequests: 0, reviews: 0, starsReceived: 0, accountAgeDays: 1, currentStreak: 0 },
  active: { commits: 800, pullRequests: 50, reviews: 120, starsReceived: 75, accountAgeDays: 1800, currentStreak: 12 },
  growing: { commits: 4500, pullRequests: 200, reviews: 400, starsReceived: 250, accountAgeDays: 2800, currentStreak: 21 },
  veteran: { commits: 22000, pullRequests: 900, reviews: 1400, starsReceived: 1800, accountAgeDays: 4200, currentStreak: 35 },
};
export type Stage = keyof typeof STAGES;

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

/** A link that reopens the page exactly as it is. */
export function toHash(username: string, { preset, overrides }: Selection): string {
  const query = new URLSearchParams();
  if (username) query.set('user', username);
  query.set('preset', preset);
  for (const option of OPTIONS) if (overrides[option]) query.set(option, overrides[option].replace('#', ''));
  return `#${query}`;
}

/** Links can be old or edited by hand: anything unknown is ignored, one value at a time. */
export function fromHash(hash: string): { username: string; selection: Selection } {
  const query = new URLSearchParams(hash.replace(/^#/, '')), preset = query.get('preset') ?? '';
  let selection: Selection = { preset: PRESET_NAMES.find(name => name === preset) ?? 'classic', overrides: {} };
  for (const option of OPTIONS) {
    const value = query.get(option);
    if (!value || value === 'random') continue;
    try { selection = choose(selection, option, value); } catch { /* keep the preset's value */ }
  }
  return { username: query.get('user') ?? '', selection };
}

/** The published workflow with its style block rewritten; everything else is left alone. */
export function workflow(template: string, username: string, selection: Selection): string {
  const block = /( *)# ---- Your style ----\n[^]*?(?=\n *- name:)/;
  if (!block.test(template)) throw new Error('The workflow template has no style block.');
  return template.replace(block, (_, indent: string) => [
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
export const newFileUrl = (username: string, branch: string, content: string): string =>
  `${profileUrl(username)}/new/${encodeURIComponent(branch)}?${new URLSearchParams({ filename: WORKFLOW_PATH, value: content })}`;
export const editFileUrl = (username: string, branch: string): string =>
  `${profileUrl(username)}/edit/${encodeURIComponent(branch)}/${WORKFLOW_PATH}`;
export const editReadmeUrl = (username: string, branch: string): string =>
  `${profileUrl(username)}/edit/${encodeURIComponent(branch)}/README.md`;
export const newRepositoryUrl = (username: string): string =>
  `https://github.com/new?${new URLSearchParams({ name: username, visibility: 'public' })}`;
