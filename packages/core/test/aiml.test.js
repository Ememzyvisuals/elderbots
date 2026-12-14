import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AimlBot, readAiml, Graphmaster } from '../src/aiml.js';
import { loadBot } from '../../brains/open.js';
import { compile, SETS } from '../../../tools/build-aiml.mjs';

test('aiml/*.json are up to date with the AIML files (run npm run build:aiml)', () => {
  for (const name of Object.keys(SETS)) {
    assert.equal(readFileSync(new URL(`../../brains/aiml/${name}.json`, import.meta.url), 'utf8'), compile(SETS[name]), name);
  }
});

test('the Graphmaster gives _ over words over *', () => {
  const g = new Graphmaster();
  g.add('HELLO *', '*', '*', ['star']);
  g.add('HELLO THERE', '*', '*', ['word']);
  g.add('_ THERE', '*', '*', ['under']);
  assert.deepEqual(g.match(['HELLO', 'THERE'], ['X'], ['X']).template, ['under']);
  assert.deepEqual(g.match(['HELLO', 'YOU'], ['X'], ['X']).template, ['star']);
});

test('AIML templates: srai, star, set and get, that, condition, person', () => {
  const cats = readAiml(`<aiml>
    <category><pattern>HI</pattern><template><srai>HELLO</srai></template></category>
    <category><pattern>HELLO</pattern><template>Hello. Do you like tea?</template></category>
    <category><pattern>YES</pattern><that>DO YOU LIKE TEA</that><template>Good, me too.</template></category>
    <category><pattern>YES</pattern><template>Yes what?</template></category>
    <category><pattern>MY NAME IS *</pattern><template>Hi <set name="name"><formal><star/></formal></set>.</template></category>
    <category><pattern>WHO AM I</pattern><template><condition name="name"><li value="">I do not know.</li><li>You are <get name="name"/>.</li></condition></template></category>
    <category><pattern>I THINK *</pattern><template>Why do you think <person/>?</template></category>
  </aiml>`);
  const bot = new AimlBot(cats);
  assert.equal(bot.respond('Who am I?'), 'I do not know.');
  assert.equal(bot.respond('Hi!'), 'Hello. Do you like tea?');
  assert.equal(bot.respond('Yes'), 'Good, me too.');
  assert.equal(bot.respond('Yes'), 'Yes what?');
  assert.equal(bot.respond('My name is ada eze'), 'Hi Ada Eze.');
  assert.equal(bot.respond('Who am I?'), 'You are Ada Eze.');
  assert.equal(bot.respond('I think you hate me'), 'Why do you think I hate you?');
});

test('the original A.L.I.C.E. set loads and answers', async () => {
  const bot = await loadBot('aliceEn', { seed: 3 });
  assert.ok(bot.size > 95000);
  assert.match(bot.respond('What is your name?'), /ALICE/);
  assert.match(bot.respond('My name is Emmanuel'), /Emmanuel/);
  assert.equal(bot.respond('What is my name?'), 'You said your name is Emmanuel?');
  assert.equal(bot.respond('What is the capital of France?'), 'Paris.');
});

test('Ada, the Naija A.L.I.C.E., understands Pidgin on top of the original set', async () => {
  const bot = await loadBot('aliceNaija', { seed: 5 });
  assert.equal(bot.respond('Wetin be your name?'), 'My name na Ada. Wetin be your own?');
  assert.match(bot.respond('My name na Emeka'), /Emeka/);
  assert.match(bot.respond('I dey stay for Ikeja'), /Ikeja/);
  assert.equal(bot.respond('Where do I live?'), 'You talk say you dey Ikeja.');
  assert.match(bot.respond('NEPA don take light again'), /^NEPA, I mean PHCN/);
  assert.equal(bot.respond('What is the capital of France?'), 'Paris.');
});
