// Open any Elderbots brain with the right engine.
//   import { openBot } from '@elderbots/brains/open.js';
//   const bot = openBot('parryNaija');  bot.respond('How far?')
import { Eliza } from '../core/src/engine.js';
import { Parry } from '../core/src/parry.js';
import { AimlBot } from '../core/src/aiml.js';
import { Inrac } from '../core/src/inrac.js';
import { Jabber } from '../core/src/jabber.js';
import { Sbaitso } from '../core/src/sbaitso.js';
import { brains } from './index.js';

const pick = (idOrBrain) => {
  const b = typeof idOrBrain === 'string' ? brains[idOrBrain] : idOrBrain;
  if (!b) throw new Error(`No brain called ${idOrBrain}. Try one of: ${Object.keys(brains).join(', ')}`);
  return b;
};

// Open a brain whose data is already in memory (ELIZA, PARRY, Dr. Sbaitso, Racter and the learning bots).
export function openBot(idOrBrain, options = {}) {
  const b = pick(idOrBrain);
  if (b.engine === 'parry') return new Parry(b.load(options.version), options);
  if (b.engine === 'jabber') { const { text, options: base } = b.load(); return new Jabber(text, { ...base, ...options }); }
  if (b.engine === 'inrac') { const { files, options: base } = b.load(); return new Inrac(files, { ...base, ...options }); }
  if (b.engine === 'sbaitso') return new Sbaitso(b.script, { ...b.options, ...options });
  if (b.engine === 'aiml') throw new Error(`${b.name} loads its data from a file. Use: await loadBot('${b.id}')`);
  return new Eliza(b.script, { ...b.options, ...options });
}

// Open any brain, loading its data first if it needs to (A.L.I.C.E. is about 7 MB).
export async function loadBot(idOrBrain, options = {}) {
  const b = pick(idOrBrain);
  if (b.engine === 'aiml') {
    const { categories, options: base } = await b.load();
    return new AimlBot(categories, { ...base, ...options });
  }
  return openBot(b, options);
}

export { brains };
