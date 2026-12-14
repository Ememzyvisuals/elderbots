// Compiles AIML files into compact JSON brains:
//   originals/alice-2011/*.aiml          -> packages/brains/aiml/alice.json
//   packages/brains/scripts/naija-alice/*.aiml -> packages/brains/aiml/naija-alice.json
// The engine can read AIML directly (readAiml), but one JSON file loads
// faster in browsers and game engines.
// Run: npm run build:aiml
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readAiml } from '../packages/core/src/aiml.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SETS = {
  alice: 'originals/alice-2011',
  'naija-alice': 'packages/brains/scripts/naija-alice',
};

export function compile(dir) {
  const files = readdirSync(join(root, dir)).filter((f) => f.endsWith('.aiml')).sort();
  const cats = [];
  for (const f of files) {
    const buf = readFileSync(join(root, dir, f));
    const head = buf.subarray(0, 200).toString('latin1');
    const text = buf.toString(/encoding="ISO-8859-1"/i.test(head) ? 'latin1' : 'utf8');
    cats.push(...readAiml(text));
  }
  return JSON.stringify(cats);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(root, 'packages/brains/aiml'), { recursive: true });
  for (const [name, dir] of Object.entries(SETS)) {
    const json = compile(dir);
    writeFileSync(join(root, 'packages/brains/aiml', `${name}.json`), json);
    console.log(`wrote packages/brains/aiml/${name}.json (${JSON.parse(json).length} categories, ${(json.length / 1e6).toFixed(1)} MB)`);
  }
}
