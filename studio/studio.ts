import { validateUsername } from '../src/github/activity.js';
import { calculateOrbitState } from '../src/progression/orbit-state.js';
import { BODIES, SATELLITES } from '../src/renderer/assets.generated.js';
import { livery, recolor } from '../src/renderer/liveries.js';
import { renderScene } from '../src/renderer/scene.js';
import { STYLE_CHOICES } from '../src/style.js';
import { choose, current, editFileUrl, editReadmeUrl, fromHash, newFileUrl, newRepositoryUrl, OPTIONS, PRESET_NAMES, README_LINE,
  STAGES, STUDIO_URL, surprise, toHash, workflow, WORKFLOW_PATH, type Option, type Preset, type Selection, type Stage } from './model.js';

/** What GitHub says about the profile repository. "unknown" also covers rate limits and outages. */
type Profile = { state: 'none' | 'checking' | 'missing' | 'unknown' } | { state: 'ready'; branch: string; installed: boolean };

const TITLES: Record<Option, [title: string, hint: string]> = {
  body: ['Planet', 'What your satellites orbit.'],
  satellites: ['Satellites', 'They evolve as you contribute.'],
  colors: ['Colours', 'The livery of your fleet.'],
  theme: ['Background', 'Transparent blends into light and dark pages.'],
  sky: ['Sky', 'Nebulas and galaxies are shaped by your username.'],
  orbits: ['Orbits', 'The lines satellites follow.'],
};
const STAGE_LABELS: Record<Stage, string> = { new: '1 satellite', active: '8', growing: '14', veteran: '21' };
const LABELS: Record<string, string> = { neptune: 'Ice giant', lava: 'Lava world', alien: 'Alien world', sun: 'Star',
  cubesat: 'CubeSat', ufo: 'UFO', none: 'Hidden' };

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const label = (value: string): string => LABELS[value] ?? (value[0]!.toUpperCase() + value.slice(1)).replaceAll('-', ' ');

let { username, selection } = fromHash(location.hash);
let stage: Stage = 'active';
let profile: Profile = { state: 'none' };
let template = '';
let custom = '#ff8800';

/** The name that seeds the scene: the typed one as soon as it is valid. */
function owner(): string | undefined {
  try { return validateUsername(username); } catch { return undefined; }
}
const seed = (): string => owner() ?? 'octocat';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, properties: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

/** Scenes are shown as images, like on GitHub: their ids and animations stay out of the page. */
async function show(holder: HTMLElement, svg: string, alt: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const image = element('img', { src: url, alt, width: 800, height: 400 });
  const turn = holder.dataset.turn = String(Number(holder.dataset.turn ?? 0) + 1);
  // Swap only once decoded, so that the previous picture stays up in the meantime.
  try { await image.decode(); } catch { /* the browser will still try to display it */ }
  if (holder.dataset.turn === turn) holder.replaceChildren(image);
  URL.revokeObjectURL(url);
}

const sprite = (markup: string, className: string): HTMLElement => {
  const holder = element('span', { className });
  // Our own generated artwork, never user input.
  holder.innerHTML = markup.replace(/^<symbol id="[^"]+"/, '<svg aria-hidden="true" shape-rendering="crispEdges"').replace(/<\/symbol>$/, '</svg>');
  return holder;
};
const craft = (type: string, color: string): string =>
  recolor(SATELLITES[type as keyof typeof SATELLITES].tiers[2]!, livery(color));

function fleet(items: [type: string, color: string][]): HTMLElement {
  return element('span', { className: 'art fleet' }, ...items.map(([type, color]) => sprite(craft(type, color), 'craft')));
}

/** The picture on each choice. Scenes are filled in later by drawScenes(). */
function art(option: Option, value: string): HTMLElement {
  const style = current(selection), color = style.colors === 'mixed' ? 'classic' : style.colors;
  const type = style.satellites === 'mixed' ? 'cubesat' : style.satellites;
  if (option === 'body') return sprite(BODIES[value as keyof typeof BODIES].symbol, 'art body');
  if (option === 'satellites') return value === 'mixed'
    ? fleet([['ufo', color], ['rocket', color], ['astronaut', color], ['station', color]]) : sprite(craft(value, color), 'art');
  if (option === 'colors') return value === 'mixed'
    ? fleet([[type, 'gold'], [type, 'crimson'], [type, 'emerald'], [type, 'violet']]) : sprite(craft(type, value), 'art');
  return element('span', { className: 'art scene' });
}

function choice(name: string, value: string, text: string, picture?: HTMLElement): HTMLLabelElement {
  const input = element('input', { type: 'radio', name, value });
  return element('label', { className: 'choice' }, input, ...(picture ? [picture] : []), element('span', { className: 'name' }, text));
}

function group(name: string, title: string, hint: string, choices: HTMLElement[]): HTMLFieldSetElement {
  return element('fieldset', { name }, element('legend', {}, title), element('p', { className: 'note' }, hint),
    element('div', { className: `choices ${name}` }, ...choices));
}

function build(): void {
  const form = $('options');
  form.append(group('preset', 'Start from a look', 'Then change anything you like.',
    PRESET_NAMES.map(name => choice('preset', name, label(name), element('span', { className: 'art scene' })))));
  for (const option of OPTIONS) {
    const values = STYLE_CHOICES[option].filter(value => value !== 'random');
    const choices: HTMLElement[] = values.map(value => choice(option, value, label(value), element('span', { className: 'art' })));
    if (option === 'colors') {
      const picker = element('input', { type: 'color', id: 'custom', value: custom, ariaLabel: 'Pick a custom colour' });
      const card = choice('colors', 'custom', 'Custom', element('span', { className: 'art' }));
      choices.push(element('div', { className: 'custom' }, card, picker));
    }
    form.append(group(option, ...TITLES[option], choices));
  }
  $('stages').append(...Object.entries(STAGE_LABELS).map(([value, text]) => choice('stage', value, text)));
  $('pages').append(choice('page', 'dark', 'Dark page'), choice('page', 'light', 'Light page'));
  check('stage', stage);
  check('page', matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
}

function check(name: string, value: string): void {
  for (const input of document.querySelectorAll<HTMLInputElement>(`input[type=radio][name="${name}"]`)) input.checked = input.value === value;
}

let scenes = 0;
/** Pictures of whole scenes take a moment: draw them one by one, after the preview. */
function drawScenes(): void {
  const run = ++scenes, state = calculateOrbitState(STAGES.active), name = seed();
  const jobs = [...document.querySelectorAll<HTMLInputElement>('#options input[type=radio]')].flatMap(({ name: option, value, nextElementSibling }) => {
    const holder = nextElementSibling as HTMLElement;
    if (!holder.classList.contains('scene')) return [];
    const style = option === 'preset' ? { preset: value } : { ...current(selection), [option]: value };
    const key = JSON.stringify([name, style]);
    return holder.dataset.key === key ? [] : [() => { holder.dataset.key = key; void show(holder, renderScene(name, state, { ...style, animation: false }), ''); }];
  });
  const next = (): void => { if (run !== scenes || !jobs.length) return; jobs.shift()!(); setTimeout(next); };
  setTimeout(next, 80);
}

function drawChoices(): void {
  const style = current(selection), isCustom = style.colors.startsWith('#');
  if (isCustom) custom = style.colors;
  $<HTMLInputElement>('custom').value = custom;
  check('preset', selection.preset);
  for (const option of OPTIONS) {
    check(option, option === 'colors' && isCustom ? 'custom' : style[option]);
    for (const input of document.querySelectorAll<HTMLInputElement>(`#options input[type=radio][name="${option}"]`)) {
      const holder = input.nextElementSibling as HTMLElement, value = input.value === 'custom' ? custom : input.value;
      const key = option === 'satellites' ? style.colors : option === 'colors' ? `${style.satellites}${value}` : 'fixed';
      if (holder.dataset.look === key) continue;
      const picture = art(option, value);
      picture.dataset.look = key;
      holder.replaceWith(picture);
    }
  }
  const accent = livery(style.colors === 'mixed' ? 'classic' : style.colors).panel[0];
  document.documentElement.style.setProperty('--accent', accent);
}

function step(title: string, detail: string, ...actions: HTMLElement[]): HTMLLIElement {
  return element('li', {}, element('strong', {}, title), element('span', { className: 'note' }, detail), element('span', { className: 'actions' }, ...actions));
}
const link = (text: string, href: string, className = 'primary'): HTMLAnchorElement =>
  element('a', { href, className, target: '_blank', rel: 'noopener' }, text);
const copy = (text: string, what: string, className = 'primary'): HTMLButtonElement => {
  const button = element('button', { type: 'button', className }, text);
  button.dataset.copy = what;
  return button;
};

function drawInstall(): void {
  const name = owner(), status = $('status'), steps = $('steps');
  $<HTMLInputElement>('username').setAttribute('aria-invalid', String(Boolean(username) && !name));
  steps.replaceChildren();
  if (!name) {
    status.textContent = username ? 'That is not a valid GitHub username.' : 'Your install steps appear here. Nothing is sent to GitHub until you commit.';
    return;
  }
  if (!template) { status.textContent = 'Loading the workflow…'; return; }
  const branch = profile.state === 'ready' ? profile.branch : 'main';
  const readme = step('Show it in your README', 'Copy this line, paste it where you want the image, and commit.',
    element('code', {}, README_LINE), copy('Copy line', 'readme', 'secondary'), link('Open my README', editReadmeUrl(name, branch), 'secondary'));
  const add = step('Add the workflow', 'GitHub opens with the file filled in. Choose “Commit changes” and it starts.',
    link('Add to GitHub', newFileUrl(name, branch, workflow(template, name, selection))));
  switch (profile.state) {
    case 'checking': status.textContent = 'Looking for your profile repository…'; return;
    case 'missing':
      status.textContent = `There is no public repository named ${name}/${name} yet. GitHub shows its README on your profile.`;
      steps.append(step('Create your profile repository', 'Keep it public and turn on “Add README”, then come back here.',
        link('Create repository', newRepositoryUrl(name))));
      return;
    case 'ready':
      if (profile.installed) {
        status.textContent = 'You already have a constellation. Update it in two steps.';
        steps.append(step('Copy your new workflow', 'It contains the look on screen.', copy('Copy workflow', 'workflow')),
          step('Replace the file', 'Select everything in the editor, paste, and commit. The image is redrawn right away.',
            link('Open the file on GitHub', editFileUrl(name, branch))));
      } else {
        status.textContent = 'Your profile repository is ready.';
        steps.append(add, readme);
      }
      return;
    default:
      status.textContent = `GitHub could not be checked. If ${WORKFLOW_PATH} already exists, copy the workflow and replace that file instead.`;
      steps.append(add, readme);
  }
}

let preview = 0;
function draw(): void {
  const style = current(selection), state = calculateOrbitState(STAGES[stage]);
  history.replaceState(null, '', toHash(username, selection));
  drawChoices();
  drawInstall();
  cancelAnimationFrame(preview);
  preview = requestAnimationFrame(() => void show($('preview'), renderScene(seed(), state, { ...style }),
    `${label(style.body)} with ${state.satelliteCount} ${state.satelliteCount === 1 ? 'satellite' : 'satellites'}, preview`));
  drawScenes();
}

let lookup: AbortController | undefined;
let waiting: ReturnType<typeof setTimeout> | undefined;
/** Two public, anonymous requests: they decide which steps to show. */
function lookUp(delay: number): void {
  lookup?.abort();
  clearTimeout(waiting);
  const name = owner(), request = lookup = new AbortController();
  profile = { state: name ? 'checking' : 'none' };
  if (!name) return;
  const get = (path: string): Promise<Response> => fetch(`https://api.github.com/repos/${name}/${name}${path}`, { signal: request.signal });
  waiting = setTimeout(async () => {
    let found: Profile = { state: 'unknown' };
    try {
      const repository = await get('');
      if (repository.status === 404) found = { state: 'missing' };
      else if (repository.ok) {
        const { default_branch: branch } = await repository.json() as { default_branch: string };
        const file = await get(`/contents/${WORKFLOW_PATH}`);
        if (file.ok || file.status === 404) found = { state: 'ready', branch, installed: file.ok };
      }
    } catch { /* offline or blocked: stay on "unknown" */ }
    if (request.signal.aborted) return;
    profile = found;
    drawInstall();
  }, delay);
}

let hiding: ReturnType<typeof setTimeout> | undefined;
function toast(message: string): void {
  $('toast').textContent = message;
  $('toast').classList.add('visible');
  clearTimeout(hiding);
  hiding = setTimeout(() => $('toast').classList.remove('visible'), 2600);
}

async function copyText(what: string): Promise<void> {
  if (what === 'workflow' && !template) { toast('The workflow is still loading'); return; }
  const [text, done] = what === 'readme' ? [README_LINE, 'Line copied']
    : what === 'link' ? [STUDIO_URL + toHash(username, selection), 'Link copied']
      : [workflow(template, owner() ?? '', selection), 'Workflow copied'];
  try { await navigator.clipboard.writeText(text); toast(done); } catch {
    // Clipboard refused: show the text itself, already selected.
    const area = $<HTMLTextAreaElement>('manual-text');
    area.value = text;
    $<HTMLDialogElement>('manual').showModal();
    area.select();
  }
}

build();
draw();
lookUp(0);
drawInstall();

$('options').addEventListener('submit', event => event.preventDefault());
document.addEventListener('change', event => {
  const input = event.target as HTMLInputElement;
  if (input.type !== 'radio') return;
  if (input.name === 'stage') stage = input.value as Stage;
  else if (input.name === 'page') { $('preview').dataset.page = input.value; return; }
  else if (input.name === 'preset') selection = { preset: input.value as Preset, overrides: {} };
  else selection = choose(selection, input.name as Option, input.value === 'custom' ? custom : input.value);
  draw();
});
$('custom').addEventListener('input', event => {
  selection = choose(selection, 'colors', (event.target as HTMLInputElement).value);
  draw();
});
$('username').addEventListener('input', event => {
  username = (event.target as HTMLInputElement).value.trim().replace(/^@/, '');
  lookUp(600);
  draw();
});
$('surprise').addEventListener('click', () => { selection = surprise(Math.random); draw(); });
$('jump').addEventListener('click', () => { $('install').scrollIntoView(); $('username').focus({ preventScroll: true }); });
document.addEventListener('click', event => {
  const what = (event.target as HTMLElement).closest<HTMLElement>('[data-copy]')?.dataset.copy;
  if (what) void copyText(what);
});
// Coming back from GitHub is the moment the repository or the file may have appeared.
addEventListener('focus', () => {
  if (profile.state === 'missing' || (profile.state === 'ready' && !profile.installed)) { lookUp(0); }
});
addEventListener('hashchange', () => {
  ({ username, selection } = fromHash(location.hash));
  $<HTMLInputElement>('username').value = username;
  lookUp(0);
  draw();
});
$<HTMLInputElement>('username').value = username;
$('preview').dataset.page = document.querySelector<HTMLInputElement>('input[name=page]:checked')!.value;
fetch('profile-workflow.yml').then(async response => {
  if (!response.ok) throw new Error(String(response.status));
  template = await response.text();
  drawInstall();
}).catch(() => { $('status').textContent = 'The workflow could not be loaded. Reload the page to try again.'; });
