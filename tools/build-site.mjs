// Build the Elderbots website (the 3D museum and Modern chat) into dist/ as a static site.
// Run: npm run build:site   (Vercel runs this too, see vercel.json)
import { cp, mkdir, rm, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

// the site itself
await cp(join(root, 'apps/museum'), dist, { recursive: true });

// the engines and the brains the pages import (no tests, no build sources)
await cp(join(root, 'packages/core/src'), join(dist, 'packages/core/src'), { recursive: true });
await mkdir(join(dist, 'packages/brains'), { recursive: true });
for (const f of await readdir(join(root, 'packages/brains'))) {
  if (f.endsWith('.js')) await cp(join(root, 'packages/brains', f), join(dist, 'packages/brains', f));
}
await cp(join(root, 'packages/brains/aiml'), join(dist, 'packages/brains/aiml'), { recursive: true });

// in the repo the pages reach ../../packages/, on the site it sits beside them
for (const f of await readdir(dist)) {
  if (!f.endsWith('.html')) continue;
  const p = join(dist, f);
  const html = await readFile(p, 'utf8');
  // a version on the page's own script and style, so a browser never mixes a new page with an old script
  const v = Date.now().toString(36);
  await writeFile(p, html
    .replaceAll('"elderbots/": "../../packages/"', '"elderbots/": "./packages/"')
    .replace(/(src|href)="([a-z-]+\.(?:js|css))"/g, `$1="$2?v=${v}"`));
}
console.log('Built the site into dist/');
