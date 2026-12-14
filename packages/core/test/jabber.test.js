import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Jabber, parseConversations, words } from '../src/jabber.js';
import { openBot } from '../../brains/open.js';
import { render } from '../../../tools/build-jabber.mjs';

test('jabber-data.js is up to date with the seed files (run npm run build:jabber)', () => {
  assert.equal(readFileSync(new URL('../../brains/jabber-data.js', import.meta.url), 'utf8'), render());
});

test('seed conversations become prompt and reply pairs', () => {
  const { pairs, openers } = parseConversations('# note\nHi.\nHello.\nHow are you?\n\nBye.\nSee you.\n');
  assert.deepEqual(openers, ['Hi.', 'Bye.']);
  assert.deepEqual(pairs.map((p) => [p.prompt, p.reply]), [['Hi.', 'Hello.'], ['Hello.', 'How are you?'], ['Bye.', 'See you.']]);
  assert.deepEqual(words("I'm fine, don't worry"), ['i', 'am', 'fine', 'do', 'not', 'worry']);
});

test('it answers with what people said, and learns new answers', () => {
  const bot = new Jabber('Hello.\nHi, who are you?\nI am Sam.\nNice to meet you, Sam.', { seed: 1, greeting: 'Hello.' });
  assert.equal(bot.greeting(), 'Hello.');
  assert.equal(bot.respond('Hello'), 'Hi, who are you?');
  // the person answers "Hi, who are you?" with "I am a teacher": it is learned
  bot.respond('I am a teacher');
  assert.ok(bot.export().pairs.some((p) => p.prompt === 'Hi, who are you?' && p.reply === 'I am a teacher'));
  // a new bot can be given what the first one learned
  const other = new Jabber('Hello.\nHello.', { seed: 1 });
  other.load(bot.export());
  assert.equal(other.respond('Hi, who are you?'), 'I am a teacher');
});

test('Jabber and Amebo answer from their seed chat', () => {
  const en = openBot('jabberEn', { seed: 3 });
  assert.equal(en.greeting(), 'Hello. Who are you?');
  assert.equal(en.respond('Are you a robot?'), 'No, I am a human. Are you a robot?');
  const ng = openBot('jabberNaija', { seed: 3 });
  assert.match(ng.greeting(), /Amebo/);
  assert.equal(ng.respond('NEPA don take light'), 'Again? Na wa for this country.');
  assert.equal(ng.respond('I dey hungry'), 'Go chop now.');
});
