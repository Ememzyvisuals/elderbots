import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Inrac, parseRac, inflect } from '../src/inrac.js';
import { openBot } from '../../brains/open.js';
import { racterFiles } from '../../brains/racter-data.js';
import { render } from '../../../tools/build-racter.mjs';

test('racter-data.js is up to date with the .RAC files (run npm run build:racter)', () => {
  assert.equal(readFileSync(new URL('../../brains/racter-data.js', import.meta.url), 'utf8'), render());
});

test('the original data files load: 21 files, all sections and lines', () => {
  assert.equal(Object.keys(racterFiles).length, 21);
  const iv = parseRac(racterFiles.IV);
  assert.equal(iv.sections.length, 2);
  assert.equal(iv.sections[0].lines.length + iv.sections[1].lines.length, 52);
  const bill = parseRac(racterFiles.BILL);
  assert.deepEqual(bill.sections.map((s) => [s.number, s.type, s.lines.length]), [[11, 1, 138], [12, 2, 92], [13, 8, 96], [14, 5, 85], [15, 5, 2]]);
});

test('word lists give the right forms', () => {
  const entry = (type, line) => new Inrac({ T: `T\n 5 \n 1 \n 1 \nSEC 5 w\n ${type} \n 1 \nx ${line}\n` }, { boot: 'T', start: '*5x' }).code[5].entries[0];
  assert.equal(inflect(entry(2, '2 cut off the ears of 3 cut 5 cut'), 2, 3), 'cut off the ears of');
  assert.equal(inflect(entry(2, '2 gouge out the eyes of'), 2, 3), 'gouged out the eyes of');
  assert.equal(inflect(entry(2, 'run 3 ran 4 running 5 run'), 2, 4), 'running');
  assert.equal(inflect(entry(2, 'walk'), 2, 1), 'walks');
  assert.equal(inflect(entry(1, 'church 1 mouse 2 mice'), 1, 2), 'church mice');
  assert.equal(inflect(entry(1, 'church 1 mouse 2 mice'), 1), 'church mouse');
  assert.equal(inflect(entry(1, 'baby 2 babies'), 1, 2), 'babies');
  assert.equal(inflect(entry(8, 'angry'), 8, 9), 'angrily');
});

test('Racter: the 1984 interview opens as it did', () => {
  const bot = openBot('racterEn', { seed: 2 });
  assert.equal(bot.greeting(), "Hello, I'm Racter. You are?");
  assert.match(bot.respond('Emmanuel'), /^Hello, Emmanuel\. I believe you're interviewing me\. What would you like to know\?/);
  assert.match(bot.respond('What is your name?'), /my name is/i);
});

test('Racter talks for a long session without getting stuck', () => {
  const lines = ['Emmanuel', 'Who are you?', 'What is love?', 'Why do computers think?', 'Where is Paris?', 'Tell me a joke', 'no', 'yes', 'Do you dream?', 'Which is better, cats or dogs?', 'I hate traffic', 'Can you sing?', 'What time is it?', 'Is God real?', 'bye', 'no'];
  for (const id of ['racterEn', 'racterNaija']) {
    for (let seed = 1; seed <= 6; seed++) {
      const bot = openBot(id, { seed });
      for (const l of lines) assert.ok(bot.respond(l).length > 0, `${id} seed ${seed}: ${l}`);
      assert.ok(!bot.log.some((x) => x.startsWith('stopped')), `${id} seed ${seed} stopped`);
    }
  }
});

test('Akpos, the Naija Racter, greets in Pidgin and tells Naija stories', () => {
  const bot = openBot('racterNaija', { seed: 2 });
  assert.equal(bot.greeting(), 'How far, na me be Akpos. Who you be?');
  assert.match(bot.respond('Emeka'), /^How far, Emeka\. I sabi say na interview you dey do me\./);
  let said = '';
  for (const l of ['Who is Fela?', 'Tell me a story', 'I dey happy', 'Why you dey here?', 'Who is Moremi?']) said += ' ' + bot.respond(l);
  assert.match(said, /Fela|Moremi|Okonkwo|Akpos|Achebe|Soyinka|Azikiwe|Ekwensi|Amina|Sango/);
});
