#!/usr/bin/env node
// Chat with an Elderbots brain in the terminal.
//   node apps/terminal/chat.js naija      Mama Eliza, Pidgin and Nigerian English
//   node apps/terminal/chat.js en         the original 1966 DOCTOR script
//   add --teletype to print slowly, like the 1966 Teletype
// Commands: /trace shows how the last reply was made, /reset forgets, /quit leaves.
import readline from 'node:readline';
import { Eliza } from '../../packages/core/src/index.js';
import { elizaEn, elizaNaija } from '../../packages/brains/index.js';

const args = process.argv.slice(2);
const brain = args.includes('en') ? elizaEn : elizaNaija;
const teletype = args.includes('--teletype');
const bot = new Eliza(brain.script, brain.options);
const who = brain === elizaEn ? 'ELIZA' : 'MAMA ELIZA';

async function say(text) {
  if (!teletype) { console.log(`${who}: ${text}`); return; }
  process.stdout.write(`${who}: `);
  for (const ch of text) {
    process.stdout.write(ch);
    await new Promise((r) => setTimeout(r, 35)); // about 10 characters a second felt slow; this is kinder
  }
  process.stdout.write('\n');
}

console.log(`Elderbots: ${brain.name} (${brain.year}). Type /quit to leave.\n`);
await say(bot.greeting());
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: 'YOU: ' });
rl.prompt();
for await (const line of rl) {
  const text = line.trim();
  if (text === '/quit' || text === '/exit') break;
  if (text === '/reset') { bot.reset(); await say(bot.greeting()); }
  else if (text === '/trace') console.log(bot.lastTrace.map((t) => '  ' + t).join('\n'));
  else if (text) await say(bot.respond(text));
  rl.prompt();
}
rl.close();
