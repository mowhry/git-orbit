// Assemble the studio into _site/. The browser runs the compiled engine as is, so there is
// no bundler: only the modules the page really imports are copied. Use --serve to try it.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)), site = join(root, '_site');
await rm(site, { recursive: true, force: true });
await mkdir(site);
for (const [from, to] of [['studio/index.html', 'index.html'], ['studio/studio.css', 'studio.css'],
  ['examples/profile-workflow.yml', 'profile-workflow.yml'], ['assets/bodies/saturn.svg', 'favicon.svg'],
  ['docs/social-preview.png', 'social-preview.png']])
  await cp(join(root, from), join(site, to));

const modules = new Set(['studio/studio.js']);
for (const path of modules) {
  const code = await readFile(join(root, 'dist', path), 'utf8');
  for (const [, target] of code.matchAll(/^\s*(?:import|export)\b[^;]*?\bfrom\s+'([^']+)'/gm)) {
    if (!target.startsWith('.')) throw new Error(`${path} imports ${target}, which browsers cannot load.`);
    modules.add(posix.join(posix.dirname(path), target));
  }
  await mkdir(join(site, dirname(path)), { recursive: true });
  await writeFile(join(site, path), code);
}
console.log(`_site: ${modules.size} modules`);

if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.yml': 'text/plain', '.png': 'image/png' };
  const port = Number(process.env.PORT ?? 4000);
  createServer(async (request, response) => {
    try {
      const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname)).replace(/\/$/, '/index.html');
      const body = await readFile(join(site, path));
      response.writeHead(200, { 'Content-Type': `${types[extname(path)] ?? 'application/octet-stream'}; charset=utf-8` }).end(body);
    } catch { response.writeHead(404).end('Not found\n'); }
  }).listen(port, '127.0.0.1', () => console.log(`Studio: http://127.0.0.1:${port}/`));
}
