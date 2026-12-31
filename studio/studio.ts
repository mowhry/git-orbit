import { validateUsername } from '../src/github/activity.js';
import { calculateOrbitState } from '../src/progression/orbit-state.js';
import { BODIES, MOTHERSHIP, SATELLITES } from '../src/renderer/assets.generated.js';
import { livery, recolor } from '../src/renderer/liveries.js';
import { renderScene } from '../src/renderer/scene.js';
import { craftStyle, STYLE_CHOICES } from '../src/style.js';
import type { GitHubActivity, OrbitState } from '../src/types.js';
import { readActivity, type Reading } from './activity.js';
import { record } from './gif.js';
import { actionsUrl, choose, current, editFileUrl, editReadmeUrl, fromHash, legend, newFileUrl, newReadmeUrl, newRepositoryUrl, OPTIONS,
  PRESET_NAMES, readable, README_LINE, STAGES, STUDIO_URL, surprise, toHash, workflow, WORKFLOW_PATH, type Option, type Preset, type Selection, type Stage } from './model.js';

/** What GitHub says about the profile repository. "unknown" also covers rate limits and outages. */
type Profile = { state: 'none' | 'checking' | 'missing' | 'organization' | 'unknown' } | { state: 'ready'; branch: string; installed: boolean; readme: string | undefined };

const TITLES: Record<Option, [title: string, hint: string]> = {
  body: ['Planet', 'What your satellites orbit.'],
  satellites: ['Satellites', 'They evolve as you contribute.'],
  colors: ['Colours', 'The livery of your fleet.'],
  theme: ['Background', 'Transparent blends into light and dark pages.'],
  sky: ['Sky', 'Nebulas and galaxies are shaped by your username.'],
  orbits: ['Orbits', 'The lines satellites follow.'],
};
/** What an account has earned, in words. */
function earned({ satelliteCount, moonCount, mothershipLevel }: OrbitState): string {
  const parts = [`${satelliteCount} ${satelliteCount === 1 ? 'satellite' : 'satellites'}`];
  if (moonCount) parts.push(`${moonCount} ${moonCount === 1 ? 'moon' : 'moons'}`);
  if (mothershipLevel) parts.push(`a mothership (level ${mothershipLevel} of 8)`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]!;
}
const STAGE_LABELS: Record<Stage, string> = { new: 'New', active: 'Active', growing: 'Big', veteran: 'Huge' };
const LABELS: Record<string, string> = { neptune: 'Ice giant', lava: 'Lava world', alien: 'Alien world', sun: 'Star',
  cubesat: 'CubeSat', ufo: 'UFO', none: 'Hidden' };

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const label = (value: string): string => LABELS[value] ?? (value[0]!.toUpperCase() + value.slice(1)).replaceAll('-', ' ');

let { username, guest, selection } = fromHash(location.hash);
let stage: Stage | 'mine' = 'active';
/** Real activity of the account on screen; undefined while it is being read. */
let reading: Reading | undefined;
/** The visitor chose what to preview since the name changed: leave that choice alone. */
let picked = false;
let profile: Profile = { state: 'none' };
let template = '', templateFailed = false;
/** The look whose workflow was committed during this visit. */
let added = '';
let custom = '#ff8800';

const valid = (name: string): string | undefined => { try { return validateUsername(name); } catch { return undefined; } };
/** Whose install steps to show: the typed name, as soon as it is valid. */
const owner = (): string | undefined => valid(username);
/** Whose activity to show: the same, or the account of a shared link. */
const shown = (): string | undefined => owner() ?? (username ? undefined : valid(guest));
const seed = (): string => shown() ?? 'octocat';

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
const craft = (type: string, color: string, tier = 3): string =>
  recolor(SATELLITES[type as keyof typeof SATELLITES].tiers[tier - 1]!, livery(color));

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
  form.append(group('preset', 'Start from a look', 'Then change anything you like: your progress stays. Click it again to undo your changes.',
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
  $('stages').append(choice('stage', 'mine', 'Yours'), ...Object.entries(STAGE_LABELS).map(([value, text]) => choice('stage', value, text)));
  $('pages').append(choice('page', 'dark', 'Dark page'), choice('page', 'light', 'Light page'));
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
  document.documentElement.style.setProperty('--accent', readable(accent, '#0e1526'));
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
    status.textContent = username ? 'That is not a valid GitHub username.' : 'Enter your GitHub username above to get your install steps. Nothing changes on GitHub until you commit.';
    return;
  }
  if (!template) {
    status.textContent = templateFailed ? 'The workflow could not be loaded. Reload the page to try again.' : 'Loading the workflow…';
    return;
  }
  const branch = defaultBranch();
  const wait = 'Wait until the run is green, about a minute.', run = link('See the run', actionsUrl(name), 'secondary');
  const showIt = (title: string): HTMLLIElement => profile.state === 'ready' && !profile.readme
    ? step(title, `${wait} Your repository has no README yet: GitHub opens a new one with the image in it. Commit it. The image links here, so that visitors can make their own.`,
      run, link('Create my README', newReadmeUrl(name, branch), 'secondary'))
    : step(title, `${wait} Then copy this line, paste it where you want the image, and commit. The image links here, so that visitors can make their own.`, element('code', {}, README_LINE),
      run, copy('Copy line', 'readme', 'secondary'), link('Open my README', editReadmeUrl(name, branch, profile.state === 'ready' ? profile.readme : undefined), 'secondary'));
  const readme = showIt('Show it in your README');
  const add = step('Add the workflow', 'GitHub opens with the file filled in. Choose “Commit changes” and it starts.',
    link('Add to GitHub', newFileUrl(name, branch, workflow(template, name, selection, branch))));
  const create = (detail: string): HTMLLIElement => step('Create your profile repository', detail, link('Create repository', newRepositoryUrl(name)));
  switch (profile.state) {
    case 'checking': status.textContent = 'Looking for your profile repository…'; return;
    case 'organization': status.textContent = `${name} is an organization. Git Orbit only draws personal accounts for now.`; return;
    case 'missing':
      status.textContent = `There is no public repository named ${name}/${name} yet. GitHub shows its README on your profile.`;
      steps.append(create('Keep it public and turn on “Add README”, then come back here.'));
      return;
    case 'ready':
      if (profile.installed && added === toHash(username, selection)) {
        status.textContent = 'Workflow added. One step left.';
        steps.append(readme);
      } else if (profile.installed) {
        status.textContent = 'You already use Git Orbit. To give it the look on screen:';
        steps.append(step('Copy your new workflow', 'It contains the look on screen.', copy('Copy workflow', 'workflow')),
          step('Replace the file', 'Select everything in the editor, paste, and commit. The image is redrawn right away.',
            link('Open the file on GitHub', editFileUrl(name, branch))),
          showIt('Not on your profile yet?'));
      } else {
        status.textContent = 'Your profile repository is ready.';
        steps.append(add, readme);
      }
      return;
    default:
      status.textContent = `GitHub could not be checked. If ${WORKFLOW_PATH} already exists, copy the workflow and replace that file instead.`;
      steps.append(create(`Skip this if you already have ${name}/${name}. Keep it public and turn on “Add README”.`), add, readme);
  }
}

/** Say whose activity is on screen, and how exact it is. */
function drawSource(state: OrbitState): void {
  const name = shown(), found = typeof reading === 'object' ? reading : undefined;
  const mine = document.querySelector<HTMLInputElement>('input[name=stage][value=mine]')!;
  mine.closest('label')!.hidden = !found;
  mine.nextElementSibling!.textContent = owner() ? 'Yours' : name ?? '';
  check('stage', stage);
  const atLeast = found?.unknown.some(figure => figure !== 'starsReceived') ? 'at least ' : '';
  const satellites = earned(state);
  const message = username && !owner() ? 'That is not a valid GitHub username.'
    : !name ? 'Sample activity. Enter your username to see yours.'
    : !reading ? 'Reading the public activity of this account…'
      : reading === 'missing' ? `GitHub has no personal account named ${name}.`
        : !found ? `The activity of ${name} could not be read right now, so this is a sample. ${owner() ? 'The image on your profile uses exact figures.' : 'Enter your username to see yours.'}`
          : stage !== 'mine' ? 'Sample activity, to see how it grows.'
            : !owner() ? `This is the activity of ${name}: ${atLeast}${satellites}. Enter your username to see yours.`
              : found.source === 'profile' ? `Your activity, as saved on your profile: ${satellites}.`
                : `Your activity, estimated from public figures: ${atLeast}${satellites}. The image on your profile uses exact figures.`;
  // Screen readers announce this line each time it is written.
  if ($('source').textContent !== message) $('source').textContent = message;
}

let activityRequest: AbortController | undefined;
let pause: ReturnType<typeof setTimeout> | undefined;
const known = new Map<string, Reading>();
/** Show the real activity as soon as a name is known. */
function readShown(delay: number, retry = false): void {
  activityRequest?.abort();
  clearTimeout(pause);
  const name = shown(), request = activityRequest = new AbortController();
  const finish = (result: Reading): void => { reading = result; if (!picked && typeof result === 'object') stage = 'mine'; };
  reading = undefined;
  if (!retry) { picked = false; stage = 'active'; }
  if (!name) return;
  if (known.has(name)) { finish(known.get(name)!); return; }
  pause = setTimeout(async () => {
    const limit = setTimeout(() => request.abort(), 12000);
    const result = await readActivity(name, url => fetch(url, { signal: request.signal }), new Date().toISOString().slice(0, 10));
    clearTimeout(limit);
    if (activityRequest !== request) return;
    if (result !== 'unavailable' && !(typeof result === 'object' && result.source === 'minimum')) known.set(name, result);
    finish(result);
    drawScene();
  }, delay);
}

/** What the large picture shows. */
const activity = (): GitHubActivity => stage !== 'mine' ? STAGES[stage] : typeof reading === 'object' ? reading.activity : STAGES.active;

/** Under the picture: what each part of it stands for. */
function drawLegend(state: OrbitState): void {
  const style = current(selection), drawing = (box: string, markup: string): string => `<symbol id="legend" viewBox="${box}">${markup}</symbol>`;
  // The first craft of the fleet: with a mixed one, a craft that is really in the picture.
  const { type, color } = craftStyle(seed(), 0, style), moon = Math.max(0, state.moonCount - 1);
  const pictures = {
    satellites: craft(type, color, state.satelliteTier),
    moons: drawing(['-7 -7 14 14', '-10 -10 20 20', '-13 -13 26 26'][moon]!, BODIES[style.body as keyof typeof BODIES].moons[moon]!),
    mothership: drawing(state.mothershipLevel < 3 ? '-18 -10 36 20' : state.mothershipLevel < 7 ? '-36 -20 72 40' : '-40 -22 80 44', MOTHERSHIP[Math.max(0, state.mothershipLevel - 1)]!.side),
    stars: drawing('0 0 34 24', '<path fill="currentColor" d="M16 8h1v7h-1zM13 11h7v1h-7zM5 5h1v1h-1zM27 4h1v1h-1zM28 17h1v1h-1zM8 19h1v1h-1z"/>'),
  };
  $('legend').replaceChildren(...legend(activity(), state, stage === 'mine' && typeof reading === 'object' ? reading.unknown : []).map(({ kind, earned, title, detail }) =>
    element('li', { className: earned ? '' : 'later' }, sprite(pictures[kind], 'picture'), element('strong', {}, title), element('span', { className: 'note' }, detail))));
}

let preview = 0;
/** The large picture and the line about it. The install steps, and the focus in them, stay in place. */
function drawScene(): void {
  const style = current(selection), state = calculateOrbitState(activity());
  drawSource(state);
  drawLegend(state);
  cancelAnimationFrame(preview);
  preview = requestAnimationFrame(() => void show($('preview'), renderScene(seed(), state, { ...style }),
    `${label(style.body)} with ${earned(state)}, preview`));
}

let saving: ReturnType<typeof setTimeout> | undefined;
function draw(): void {
  // Browsers limit how often the address may change, and dragging the colour picker draws many times a second.
  clearTimeout(saving);
  saving = setTimeout(() => history.replaceState(null, '', toHash(username, selection, guest)), 200);
  drawChoices();
  drawInstall();
  drawScene();
  drawScenes();
}

let lookup: AbortController | undefined;
let waiting: ReturnType<typeof setTimeout> | undefined;
const defaultBranch = (): string => profile.state === 'ready' ? profile.branch : 'main';
/** Three public, anonymous requests: they decide which steps to show. A recheck leaves the
 * current steps in place, and the keyboard focus with them, unless something changed. */
function lookUp(delay: number, recheck = false): void {
  lookup?.abort();
  clearTimeout(waiting);
  const name = owner(), request = lookup = new AbortController();
  if (!recheck) { profile = { state: name ? 'checking' : 'none' }; added = ''; }
  if (!name) return;
  const get = (path: string): Promise<Response> => fetch(`https://api.github.com/repos/${name}/${name}${path}`, { signal: request.signal });
  waiting = setTimeout(async () => {
    let found: Profile = { state: 'unknown' };
    try {
      const repository = await get('');
      if (repository.status === 404) found = { state: 'missing' };
      else if (repository.ok) {
        const { default_branch: branch, owner: account } = await repository.json() as { default_branch: string; owner?: { type?: string } };
        if (account?.type === 'Organization') found = { state: 'organization' };
        else {
          // An empty repository answers 404 to both.
          const [file, root] = await Promise.all([get(`/contents/${WORKFLOW_PATH}`), get('/contents/')]);
          if ([file, root].every(({ ok, status }) => ok || status === 404)) {
            const names = root.ok ? (await root.json() as { name: string }[]).map(entry => entry.name) : [];
            found = { state: 'ready', branch, installed: file.ok, readme: names.find(entry => /^readme\.md$/i.test(entry)) };
          }
        }
      }
    } catch { /* offline or blocked: stay on "unknown" */ }
    if (request.signal.aborted) return;
    if (recheck && (found.state === 'unknown' || JSON.stringify(found) === JSON.stringify(profile))) return;
    if (recheck && found.state === 'ready' && found.installed && profile.state === 'ready' && !profile.installed) added = toHash(username, selection);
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
  // An open dialog would hide the confirmation.
  $<HTMLDialogElement>('sharing').close();
  if (what === 'workflow' && !template) { toast('The workflow is still loading'); return; }
  const [text, done] = what === 'readme' ? [README_LINE, 'Line copied']
    : what === 'link' ? [STUDIO_URL + toHash('', selection, shown()), 'Link copied. Paste it anywhere.']
      : [workflow(template, owner() ?? '', selection, defaultBranch()), 'Workflow copied'];
  try { await navigator.clipboard.writeText(text); toast(done); } catch {
    // Clipboard refused: show the text itself, already selected.
    const area = $<HTMLTextAreaElement>('manual-text');
    area.value = text;
    $<HTMLDialogElement>('manual').showModal();
    area.select();
  }
}

/** Draw the scene on screen as a GIF, on the page color chosen for the preview. */
async function downloadGif(): Promise<void> {
  const button = $<HTMLButtonElement>('gif'), text = button.textContent, name = seed();
  button.disabled = true;
  try {
    const svg = renderScene(name, calculateOrbitState(activity()), { ...current(selection) });
    const file = await record(svg, getComputedStyle($('preview')).backgroundColor, done => { button.textContent = `Drawing… ${Math.round(done * 100)}%`; });
    const url = URL.createObjectURL(file);
    element('a', { href: url, download: `git-orbit-${name}.gif` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    $<HTMLDialogElement>('sharing').close();
    toast('GIF downloaded');
  } catch {
    $<HTMLDialogElement>('sharing').close();
    toast('This browser could not draw the GIF');
  } finally {
    button.disabled = false;
    button.textContent = text;
  }
}

// On narrow screens the steps come after the choices, for the eye and the keyboard alike.
const narrow = matchMedia('(max-width: 900px)');
const place = (): void => { (narrow.matches ? document.querySelector('main')! : document.querySelector('.stage')!).append($('install')); };
narrow.addEventListener('change', place);

place();
build();
lookUp(0);
readShown(0);
draw();

$('options').addEventListener('submit', event => event.preventDefault());
document.addEventListener('change', event => {
  const input = event.target as HTMLInputElement;
  if (input.type !== 'radio') return;
  if (input.name === 'stage') { stage = input.value as Stage | 'mine'; picked = true; }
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
  lookUp(700);
  readShown(700);
  draw();
});
$('surprise').addEventListener('click', () => { selection = surprise(Math.random); draw(); });
$('share').addEventListener('click', () => $<HTMLDialogElement>('sharing').showModal());
$('gif').addEventListener('click', () => void downloadGif());
$('jump').addEventListener('click', () => {
  if (!owner()) { scrollTo(0, 0); $('username').focus(); return; }
  $('install').scrollIntoView();
  $('steps').querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
});
document.addEventListener('click', event => {
  // A radio that is already checked sends no "change": clicking the current look again restores it.
  const input = event.target as HTMLInputElement;
  if (input.name === 'preset' && input.value === selection.preset && Object.keys(selection.overrides).length) {
    selection = { preset: selection.preset, overrides: {} };
    draw();
  }
  const what = (event.target as HTMLElement).closest<HTMLElement>('[data-copy]')?.dataset.copy;
  if (what) void copyText(what);
});
// Coming back from GitHub is the moment the repository or the file may have appeared.
addEventListener('focus', () => {
  if (reading === 'unavailable') { readShown(0, true); drawScene(); }
  if (profile.state === 'missing' || profile.state === 'unknown' || (profile.state === 'ready' && !(profile.installed && profile.readme))) lookUp(0, true);
});
addEventListener('hashchange', () => {
  clearTimeout(saving);
  ({ username, guest, selection } = fromHash(location.hash));
  $<HTMLInputElement>('username').value = username;
  lookUp(0);
  readShown(0);
  draw();
});
$<HTMLInputElement>('username').value = username;
$('preview').dataset.page = document.querySelector<HTMLInputElement>('input[name=page]:checked')!.value;
fetch('profile-workflow.yml').then(async response => {
  if (!response.ok) throw new Error(String(response.status));
  template = await response.text();
  drawInstall();
}).catch(() => { templateFailed = true; drawInstall(); });
