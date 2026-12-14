// Open any Elderbots brain with the right engine.
//   import { openBot } from '@elderbots/brains/open.js';
//   const bot = openBot('parryNaija');  bot.respond('How far?')
import { Eliza } from '../core/src/engine.js';
import { Parry } from '../core/src/parry.js';
import { brains } from './index.js';

export function openBot(idOrBrain, options = {}) {
  const b = typeof idOrBrain === 'string' ? brains[idOrBrain] : idOrBrain;
  if (!b) throw new Error(`No brain called ${idOrBrain}. Try one of: ${Object.keys(brains).join(', ')}`);
  if (b.engine === 'parry') return new Parry(b.load(options.version), options);
  return new Eliza(b.script, { ...b.options, ...options });
}

export { brains };
