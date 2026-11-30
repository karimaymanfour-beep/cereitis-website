// Deletes the SAMPLE articles and sample authors that ship with the starter site.
// Run with: npm run remove-samples
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const removed = [];

for (const dir of ['src/content/publications', 'src/assets/authors']) {
  for (const name of await readdir(join(root, dir))) {
    if (name.startsWith('sample-')) {
      await rm(join(root, dir, name), { recursive: true, force: true });
      removed.push(`${dir}/${name}`);
    }
  }
}

const authorsFile = join(root, 'src/data/authors.json');
const authors = JSON.parse(await readFile(authorsFile, 'utf8'));
const kept = authors.filter((a) => !a.id.startsWith('sample-'));
await writeFile(authorsFile, `${JSON.stringify(kept, null, 2)}\n`);
authors.filter((a) => a.id.startsWith('sample-')).forEach((a) => removed.push(`author: ${a.id}`));

console.log(removed.length ? `Removed:\n  ${removed.join('\n  ')}` : 'No sample content found.');
