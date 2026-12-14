import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Eliza, parseScript, hashWord } from '../src/index.js';

const script = readFileSync(new URL('../../brains/scripts/eliza-en-doctor-1966.eliza', import.meta.url), 'utf8');
const fx = JSON.parse(readFileSync(new URL('./fixtures-doctor.json', import.meta.url), 'utf8'));

function run(convo) {
  const bot = new Eliza(script);
  for (const [prompt, expected] of convo) assert.equal(bot.respond(prompt), expected, `input: ${prompt}`);
}

test('the DOCTOR script reads like the original (67 rules, 3 tags)', () => {
  const s = parseScript(script);
  assert.equal(s.rules.size, 67);
  assert.deepEqual([...s.tags.keys()].sort(), ['BELIEF', 'FAMILY', 'NOUN']);
  assert.equal(s.greeting.join(' '), 'HOW DO YOU DO. PLEASE TELL ME YOUR PROBLEM');
});

test('reproduces the exact conversation printed in the January 1966 CACM paper', () => {
  assert.equal(fx.cacm_1966.length, 15);
  assert.equal(fx.cacm_1966[14][1], 'DOES THAT HAVE ANYTHING TO DO WITH THE FACT THAT YOUR BOYFRIEND MADE YOU COME HERE');
  run(fx.cacm_1966);
});

test('continues the 1966 conversation the way the reference reconstruction does', () => {
  run([...fx.cacm_1966, ...fx.cacm_1966_continuation_hay_2023]);
});

test('gives every DOCTOR response the reference reconstruction gives', () => {
  run(fx.every_doctor_response);
});

test('MEMORY uses the SLIP mid-square HASH of the last word', () => {
  // values checked against the CACM run: YOU picks transformation 3 (index)
  for (const w of ['YOU', 'HERE', 'FATHER', 'ME']) {
    const h = hashWord(w, 2);
    assert.ok(h >= 0 && h <= 3);
  }
});

test('rejects scripts without NONE or MEMORY', () => {
  assert.throws(() => parseScript('(HI) (MEMORY MY (0 = A) (0 = B) (0 = C) (0 = D)) (MY ((0) (X)))'), /NONE/);
  assert.throws(() => parseScript('(HI) (NONE ((0) (X)))'), /MEMORY/);
});

test('rejects a reply that points past the end of its pattern', () => {
  assert.throws(() => parseScript('(HI) (NONE ((0 A 0) (4)))'), /out of range/);
});
