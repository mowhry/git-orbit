import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { calculateOrbitState, renderScene, normalizeActivity, PRESETS, STYLE_CHOICES } from '../src/index.js';
import { SATELLITES } from '../src/renderer/assets.generated.js';
import { livery, LIVERY_NAMES, recolor } from '../src/renderer/liveries.js';

await mkdir('examples/constellations', { recursive: true });
for (const name of ['new', 'active', 'growing', 'veteran', 'extreme']) {
  const activity = normalizeActivity(JSON.parse(await readFile(`fixtures/${name}.json`, 'utf8')));
  const state = calculateOrbitState(activity);
  for (const theme of ['transparent', 'dark', 'light'] as const) {
    await writeFile(`examples/constellations/${name}-${theme}.svg`, renderScene('mowhry', state, { theme }));
  }
  await writeFile(`examples/constellations/${name}-static.svg`, renderScene('mowhry', state, { animation: false }));
  console.log(`${name}: ${state.satelliteCount} satellites, ${state.orbitCount} orbits, tier ${state.satelliteTier}`);
}
await writeFile('examples/constellations/index.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Git Orbit — examples</title><style>body{margin:40px auto;max-width:1000px;padding:0 24px;background:#090e1c;color:#d5deeb;font:16px system-ui}h1{font-weight:500}p{color:#8d9ab0}img{width:100%;display:block}section{margin:40px 0;border:1px solid #263247;border-radius:12px;overflow:hidden}h2{padding:0 24px;font-size:16px;font-weight:500}.light{background:#f5f6f8;color:#263247}a{color:#99d5df}</style><h1>Git Orbit</h1><p>Four stages of growth. Sample data, same “mowhry” seed.</p>${['new', 'active', 'growing', 'veteran'].map((name, i) => `<section><h2>${['Stage 1 · First satellite', 'Stage 2 · Active constellation', 'Stage 3 · Expanding', 'Stage 4 · Mature constellation'][i]}</h2><img src="${name}-dark.svg" alt="${name}"></section>`).join('')}<section class="light"><h2>On a light background</h2><img src="active-transparent.svg" alt="Transparent on a light background"></section><p><a href="active-static.svg">Static version</a> · <a href="active-transparent.svg">Transparent SVG</a></p></html>`);

// The top of the README is the only animated picture there: a dozen at once keep a computer busy.
// Style gallery: one still per preset and per option value shows what each choice changes.
await mkdir('examples/presets', { recursive: true });
await mkdir('examples/styles', { recursive: true });
const active = calculateOrbitState(normalizeActivity(JSON.parse(await readFile('fixtures/active.json', 'utf8'))));
const presets = Object.keys(PRESETS).filter(name => name !== 'classic');
for (const preset of presets) await writeFile(`examples/presets/${preset}.svg`, renderScene('mowhry', active, { preset, animation: false }));
await writeFile('examples/hero.svg', renderScene('mowhry', active, { preset: 'interstellar' }));

const { preset: _presets, ...options } = STYLE_CHOICES;
const titles = { theme: 'Background', body: 'Central body', satellites: 'Satellites', colors: 'Colours', orbits: 'Orbits', sky: 'Sky' };
const card = (file: string, flags: string) => `<figure><img loading="lazy" src="${file}" alt=""><figcaption><code>${flags}</code></figcaption></figure>`;
let gallery = `<h2>Presets</h2><div>${presets.map(name => card(`../presets/${name}.svg`, `--preset ${name}`)).join('')}</div>`;
for (const [key, choices] of Object.entries(options) as [keyof typeof options, readonly string[]][]) {
  const values = [...choices.filter(value => value !== 'random'), ...(key === 'colors' ? ['ff8800'] : [])];
  for (const value of values)
    await writeFile(`examples/styles/${key}-${value}.svg`, renderScene('mowhry', active,
      { theme: 'dark', [key]: value, animation: false }));
  gallery += `<h2>${titles[key]}</h2><div>${values.map(value => card(`${key}-${value}.svg`, `--${key} ${value}`)).join('')}</div>`;
}
// One craft per livery, for the README.
for (const color of [...LIVERY_NAMES, 'ff8800']) {
  const craft = recolor(SATELLITES.cubesat.tiers[2]!, livery(color === 'ff8800' ? '#ff8800' : color)).replace(/^<symbol[^>]*>|<\/symbol>$/g, '');
  await writeFile(`examples/styles/swatch-${color}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="24" viewBox="0 0 34 24" shape-rendering="crispEdges">${craft}</svg>\n`);
}
await writeFile('examples/styles/index.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Git Orbit — styles</title><style>body{margin:40px auto;max-width:1200px;padding:0 24px;background:#05070f;color:#d5deeb;font:16px system-ui}h1,h2{font-weight:500}h2{margin:48px 0 16px;font-size:20px}p{color:#8d9ab0}div{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr));gap:16px}figure{margin:0;border:1px solid #263247;border-radius:8px;overflow:hidden}img{width:100%;display:block}figcaption{padding:10px 14px;border-top:1px solid #263247}code{color:#99d5df}</style><h1>Git Orbit — styles</h1><p>Every option can be combined with the others. Sample data, same “mowhry” seed. “random” draws a value from the username.</p>${gallery}</html>\n`);
console.log(`styles: ${presets.length} presets and one still per option value`);
