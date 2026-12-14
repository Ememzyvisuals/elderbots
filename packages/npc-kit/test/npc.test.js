import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Npc, converse, nearest } from '../src/index.js';
import { createElderbotsServer } from '../server/server.js';

test('an NPC greets, hears and replies with a typing delay', async () => {
  const mama = await Npc.create('elizaNaija', { name: 'Mama Eliza' });
  const said = [];
  mama.on('say', (l) => said.push(l));
  assert.match(mama.greet().text, /Mama Eliza/);
  const line = mama.hear('My oga no dey pay salary');
  assert.equal(line.from, 'Mama Eliza');
  assert.ok(line.text.length > 0);
  assert.ok(line.delay >= 400 && line.delay <= 3500);
  assert.equal(said.length, 2);
  assert.equal(mama.history.length, 3);
});

test('PARRY NPCs report their mood, Sbaitso NPCs the line to speak', async () => {
  const pere = await Npc.create('parryNaija');
  const l = pere.hear('You be thief');
  assert.ok(l.mood && typeof l.mood.anger === 'number');
  const sabi = await Npc.create('sbaitsoNaija');
  sabi.greet();
  assert.match(sabi.hear('Emeka').spoken, /EMEKA/);
});

test('two NPCs can chat with each other', async () => {
  const a = await Npc.create('elizaNaija', { name: 'Mama Eliza' });
  const b = await Npc.create('jabberNaija', { name: 'Amebo', botOptions: { seed: 2 } });
  const lines = converse(a, b, { turns: 6 });
  assert.equal(lines.length, 6);
  assert.deepEqual(lines.map((l) => l.from), ['Mama Eliza', 'Amebo', 'Mama Eliza', 'Amebo', 'Mama Eliza', 'Amebo']);
  assert.ok(lines.every((l) => l.text));
});

test('nearest finds the closest NPC in range', () => {
  const npcs = [{ p: { x: 0, z: 5 } }, { p: { x: 1, z: 1 } }, { p: { x: 9, z: 9 } }];
  assert.equal(nearest({ x: 0, z: 0 }, npcs, 3, (n) => n.p), npcs[1]);
  assert.equal(nearest({ x: 50, z: 50 }, npcs, 3, (n) => n.p), null);
});

test('the NPC server answers game engines over HTTP', async () => {
  const server = createElderbotsServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = async (path, body) => (await fetch(base + path, { method: 'POST', body: JSON.stringify(body) })).json();
  try {
    const bots = await (await fetch(base + '/bots')).json();
    assert.ok(bots.some((b) => b.id === 'racterNaija') && bots.length >= 12);
    const hello = await post('/chat', { bot: 'sbaitsoEn', session: 'npc-1' });
    assert.equal(hello.reply, 'PLEASE ENTER YOUR NAME.');
    const r = await post('/chat', { session: 'npc-1', text: 'Ada' });
    assert.match(r.reply, /^HELLO ADA/);
    assert.equal(r.spoken, r.reply);
    const p = await post('/chat', { bot: 'parryEn', session: 'npc-2', text: 'Are you crazy?' });
    assert.ok(p.mood && p.reply);
    const bad = await fetch(base + '/chat', { method: 'POST', body: JSON.stringify({ bot: 'nobody', session: 'x' }) });
    assert.equal(bad.status, 404);
    assert.equal((await post('/reset', { session: 'npc-1' })).reply, 'PLEASE ENTER YOUR NAME.');
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
