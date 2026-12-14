import { loadBot, brains } from '../../packages/brains/open.js';

const $ = (id) => document.getElementById(id);
let bot;
let label;

// Dr. Sbaitso read every reply aloud; bots with lastSpoken do the same here
function speak(text) {
  if (!text || !('speechSynthesis' in window) || !bot || bot.lastSpoken === undefined) return;
  const u = new SpeechSynthesisUtterance(text.toLowerCase());
  u.rate = 0.9; u.pitch = 0.6;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function add(who, text, cls) {
  const div = document.createElement('div');
  div.className = 'line ' + cls;
  div.textContent = `${who}: ${text}`;
  $('log').appendChild(div);
  $('log').scrollTop = $('log').scrollHeight;
}

async function start() {
  const b = brains[$('brain').value];
  $('about').textContent = 'Loading...';
  bot = await loadBot(b.id);
  // the learning bots keep what they learned in this browser
  if (bot.load) { try { bot.load(JSON.parse(localStorage.getItem(`elderbots:${b.id}`) || 'null')); } catch {} }
  label = { elizaEn: 'ELIZA', elizaNaija: 'Mama Eliza', parryEn: 'PARRY', parryNaija: 'Pere', aliceEn: 'A.L.I.C.E.', aliceNaija: 'Ada', racterEn: 'Racter', racterNaija: 'Akpos', jabberEn: 'Jabber', jabberNaija: 'Amebo', sbaitsoEn: 'Dr. Sbaitso', sbaitsoNaija: 'Dokita Sabi' }[b.id] || b.name;
  $('about').textContent = `${b.year}, ${b.language}. ${b.character}.`;
  $('log').textContent = '';
  const hello = bot.greeting();
  if (hello) { add(label, hello, 'bot'); speak(hello); }
  $('say').focus();
}

for (const [id, b] of Object.entries(brains)) {
  const opt = document.createElement('option');
  opt.value = id;
  opt.textContent = b.name;
  $('brain').appendChild(opt);
}
$('brain').value = 'elizaNaija';
$('brain').onchange = start;
$('reset').onclick = start;
$('form').onsubmit = (e) => {
  e.preventDefault();
  const text = $('say').value.trim();
  if (!text) return;
  $('say').value = '';
  add('You', text, 'you');
  const reply = bot.respond(text);
  add(label, reply, 'bot');
  speak(bot.lastSpoken);
  if (bot.export) { try { localStorage.setItem(`elderbots:${$('brain').value}`, JSON.stringify(bot.export())); } catch {} }
};
start();
