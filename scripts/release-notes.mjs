// Print the CHANGELOG section of one version, for the GitHub release.
import { readFile } from 'node:fs/promises';

const version = process.argv[2];
const changelog = await readFile(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
const section = changelog.split(/^## /m).slice(1).find(text => text.split(/\s/, 1)[0] === version);
const notes = section?.slice(section.indexOf('\n')).trim();
if (!notes) {
  console.error(`CHANGELOG.md has no notes for ${version}.`);
  process.exit(1);
}
console.log(notes);
