import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Eliza, parseScript } from '../../core/src/index.js';
import { brains, elizaNaija } from '../index.js';
import { render } from '../../../tools/build-brains.mjs';

test('index.js is up to date with the .eliza scripts (run npm run build:brains)', () => {
  assert.equal(readFileSync(new URL('../index.js', import.meta.url), 'utf8'), render());
});

test('every brain parses', () => {
  for (const b of Object.values(brains).filter((x) => x.engine === 'eliza')) assert.ok(parseScript(b.script).rules.size > 10, b.name);
});

const NAIJA = [
  ['How far Mama', 'How far! I dey here for you. Wetin dey happen?'],
  ['My brother no dey pick my call since last week', 'Gist me more about your family.'],
  ['E don tey', 'Make we yarn more about why your brother no dey pick your call since last week.'],
  ['I think say he dey vex with me', 'You really think say he dey vex with you?'],
  ['Maybe', 'You no sure?'],
  ['Sapa don hold me well well', 'Money matter no be small matter. Wetin dey happen with the money?'],
  ['I no sabi wetin to do', 'If you sabi wetin to do, wetin go change?'],
  ['You no dey hear me?', 'Why you think say I no dey hear you?'],
];

test('Mama Eliza holds a conversation in Pidgin, with memory', () => {
  const bot = new Eliza(elizaNaija.script, elizaNaija.options);
  assert.match(bot.greeting(), /^Ehen, you don come\. I be Mama Eliza\./);
  for (const [say, want] of NAIJA) assert.equal(bot.respond(say), want, `input: ${say}`);
});

test('Pidgin "am" (him, her, it) is not swapped like English "I am"', () => {
  const bot = new Eliza(elizaNaija.script, elizaNaija.options);
  assert.equal(bot.respond('I like am'), 'You talk say you like am?');
});

test('curly apostrophes from phone keyboards still match', () => {
  const bot = new Eliza(elizaNaija.script, elizaNaija.options);
  assert.equal(bot.respond('I’m happy today'), 'Ehen! I like am. Wetin make you happy?');
});
