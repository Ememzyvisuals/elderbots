#!/usr/bin/env node
// Chat with an Elderbots brain in the terminal.
//   node apps/terminal/chat.js elizaNaija    Mama Eliza, Pidgin and Nigerian English
//   node apps/terminal/chat.js elizaEn       the original 1966 DOCTOR script
//   node apps/terminal/chat.js parryEn       PARRY, Colby's paranoid patient
//   node apps/terminal/chat.js parryNaija    Pere, the Naija PARRY
//   node apps/terminal/chat.js sbaitso       Dr. Sbaitso style, 1991 (sabi for Dokita Sabi)
//   (the short names naija and en still work for ELIZA)
//   add --teletype to print slowly, like a 1960s Teletype
// Commands: /trace shows how the last reply was made, /mood shows PARRY's
// fear, anger, mistrust and hurt, /reset forgets, /quit leaves.
import readline from 'node:readline';
import { loadBot, brains } from '../../packages/brains/open.js';

const args = process.argv.slice(2);
const short = { naija: 'elizaNaija', en: 'elizaEn', parry: 'parryEn', pere: 'parryNaija', alice: 'aliceEn', ada: 'aliceNaija', racter: 'racterEn', akpos: 'racterNaija', jabber: 'jabberEn', amebo: 'jabberNaija', sbaitso: 'sbaitsoEn', sabi: 'sbaitsoNaija' };
const id = args.map((a) => short[a] || a).find((a) => brains[a]) || 'elizaNaija';
const brain = brains[id];
const teletype = args.includes('--teletype');
const bot = await loadBot(id);
const who = { elizaEn: 'ELIZA', elizaNaija: 'MAMA ELIZA', parryEn: 'PARRY', parryNaija: 'PERE', aliceEn: 'ALICE', aliceNaija: 'ADA', racterEn: 'RACTER', racterNaija: 'AKPOS', jabberEn: 'JABBER', jabberNaija: 'AMEBO', sbaitsoEn: 'DR. SBAITSO', sbaitsoNaija: 'DOKITA SABI' }[id] || brain.name.toUpperCase();

async function say(text) {
  if (!text) return;
  if (!teletype) { console.log(`${who}: ${text}`); return; }
  process.stdout.write(`${who}: `);
  for (const ch of text) {
    process.stdout.write(ch);
    await new Promise((r) => setTimeout(r, 35));
  }
  process.stdout.write('\n');
}

function trace() {
  const t = bot.lastTrace;
  if (!t) return '  (nothing yet)';
  if (Array.isArray(t)) return t.map((x) => '  ' + x).join('\n');
  return Object.entries(t).map(([k, v]) => `  ${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n');
}

console.log(`Elderbots: ${brain.name} (${brain.year}). Type /quit to leave.\n`);
{ const g = bot.greeting(); if (g) await say(g); }
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: 'YOU: ' });
rl.prompt();
for await (const line of rl) {
  const text = line.trim();
  if (text === '/quit' || text === '/exit') break;
  if (text === '/reset') { bot.reset(); { const g = bot.greeting(); if (g) await say(g); } }
  else if (text === '/trace') console.log(trace());
  else if (text === '/mood') console.log(bot.mood ? `  ${JSON.stringify(bot.mood)}` : '  This bot has no moods.');
  else if (text) await say(bot.respond(text));
  rl.prompt();
}
rl.close();
