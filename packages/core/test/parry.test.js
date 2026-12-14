import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Parry } from '../src/parry.js';
import { parryEnglishBrain, parryNaijaBrain } from '../../brains/parry-brains.js';
import { render } from '../../../tools/build-parry.mjs';

test('parry-data.js is up to date with the originals and reply files (run npm run build:parry)', () => {
  assert.equal(readFileSync(new URL('../../brains/parry-data.js', import.meta.url), 'utf8'), render());
});

test('the original PARRY data loads in full', () => {
  const { data } = parryEnglishBrain();
  assert.equal(data.spats.size, 3549);
  assert.equal(data.cpats.size, 1196);
  assert.equal(data.synonyms.size, 1857);
  assert.equal(data.concepts.size, 645);
});

function talk(brain, lines) {
  const bot = new Parry(brain, { seed: 7, format: 'sentence' });
  return lines.map((l) => bot.respond(l));
}

test('PARRY answers from the concept table and leads toward his delusion', () => {
  const out = talk(parryEnglishBrain(), [
    'Good afternoon. My name is Doctor Jones.', 'Could you tell me your name?', 'How old are you?',
    'Why are you in the hospital?', 'How long have you been there?', 'Do you know anything about bookies?',
    'What did the bookie do?', 'What happened then?', 'Are you afraid of the Mafia?', 'Why?', 'Go on',
  ]);
  assert.deepEqual(out, [
    'Glad to meet you.', 'Pat Smith.', "I'm 28.", "I'm very upset.", 'About two weeks.',
    "A bookie didn't pay me off once.", 'He owed me money.',
    'I beat up the bookie who did not pay off, and I thought he might use his friends in the underworld to get even with me.',
    "I'm not afraid of the Mafia.", 'You know, they know me.', "They're out to get me.",
  ]);
});

test('insults raise anger and hurt, and an apology calms him', () => {
  const bot = new Parry(parryEnglishBrain(), { seed: 1 });
  const before = bot.mood;
  bot.respond('You are crazy');
  bot.respond('I think you are paranoid');
  assert.ok(bot.mood.anger > before.anger && bot.mood.hurt > before.hurt);
  const angry = bot.mood.anger;
  bot.respond('I am sorry');
  assert.ok(bot.mood.anger < angry);
});

test('PARRY leaves after goodbye', () => {
  const bot = new Parry(parryEnglishBrain(), { seed: 1, format: 'sentence' });
  assert.equal(bot.respond('Goodbye'), 'Goodbye.');
  assert.equal(bot.ended, true);
});

test('Pere, the Naija PARRY, understands Pidgin and leads to the cabal', () => {
  const out = talk(parryNaijaBrain(), [
    'How far', 'Wetin be your name?', 'Where you dey stay?', 'Why you dey hospital?',
    'Wetin the bet agent do?', 'Go on', 'You dey fear the cabal?', 'Why?', 'You be mumu', 'Abeg calm down',
  ]);
  assert.deepEqual(out, [
    'How far.', 'Pere. Pere Ebiowei.', 'Ikeja.', 'My mind no settle.', 'E no pay me. Na wetin e do be that.',
    'One bet agent no pay me my money.', 'I no dey fear the cabal.', 'You know, dem know me.', 'Na you craze.', 'I dey relax.',
  ]);
});

test('the teletype format prints in capitals', () => {
  const bot = new Parry(parryEnglishBrain(), { seed: 1 });
  assert.equal(bot.respond('Hello'), 'HELLO.');
});
