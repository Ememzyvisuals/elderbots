import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openBot } from '../../brains/open.js';

test('Dr. Sbaitso asks the name first, then greets by name in capitals', () => {
  const bot = openBot('sbaitsoEn');
  assert.equal(bot.greeting(), 'PLEASE ENTER YOUR NAME.');
  assert.match(bot.respond('My name is Emmanuel'), /^HELLO EMMANUEL, MY NAME IS DOCTOR SBAITSO\./);
  assert.equal(bot.respond('I am sad today'), 'WHY DO YOU FEEL SAD?');
  assert.equal(bot.lastSpoken, 'WHY DO YOU FEEL SAD?');
});

test('session commands: SAY, HELP, repeats, empty lines and QUIT', () => {
  const bot = openBot('sbaitsoEn');
  bot.respond('Ada');
  assert.equal(bot.respond('say I am the king of Lagos'), 'I AM THE KING OF LAGOS');
  assert.match(bot.respond('help'), /TYPE QUIT/);
  bot.respond('my code is broken');
  assert.match(bot.respond('my code is broken'), /REPEAT|ALREADY|FIRST TIME/);
  assert.ok(bot.respond('').length > 0);
  assert.equal(bot.respond('quit'), 'GOODBYE ADA. COME BACK ANY TIME YOU HAVE A PROBLEM.');
  assert.equal(bot.respond('hello'), 'PLEASE ENTER YOUR NAME.');
});

test('swearing three times gives a parity error and a restart', () => {
  const bot = openBot('sbaitsoEn');
  bot.respond('Tunde');
  assert.doesNotMatch(bot.respond('you are stupid'), /PARITY/);
  assert.doesNotMatch(bot.respond('idiot'), /PARITY/);
  assert.equal(bot.respond('damn'), 'PARITY ERROR. SYSTEM RESTARTING... PLEASE ENTER YOUR NAME.');
  assert.match(bot.respond('Tunde'), /^HELLO TUNDE/);
});

test('Dokita Sabi, the Naija Sbaitso, knows Nigerian life', () => {
  const bot = openBot('sbaitsoNaija');
  assert.equal(bot.greeting(), 'ABEG TYPE YOUR NAME.');
  assert.match(bot.respond('Emeka'), /^HOW FAR EMEKA, NA ME BE DOKITA SABI/);
  assert.match(bot.respond('NEPA don take light again'), /NEPA|LIGHT|GENERATOR/);
  assert.match(bot.respond('I wan japa'), /JAPA|VISA/);
  assert.equal(bot.respond('I dey tire for this country'), 'WHY YOU DEY TIRE?');
  assert.match(bot.respond('you be mumu'), /MOUTH|INSULT|SUFFER/);
  assert.match(bot.respond('odabo'), /^ODABO EMEKA/);
});
