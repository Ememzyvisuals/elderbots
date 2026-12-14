import { Eliza } from '../../packages/core/src/index.js';
import { brains } from '../../packages/brains/index.js';

const $ = (id) => document.getElementById(id);
let bot;
let label;

function add(who, text, cls) {
  const div = document.createElement('div');
  div.className = 'line ' + cls;
  div.textContent = `${who}: ${text}`;
  $('log').appendChild(div);
  $('log').scrollTop = $('log').scrollHeight;
}

function start() {
  const b = brains[$('brain').value];
  bot = new Eliza(b.script, b.options);
  label = b.id === 'elizaEn' ? 'ELIZA' : 'Mama Eliza';
  $('about').textContent = `${b.year}, ${b.language}. ${b.character}.`;
  $('log').textContent = '';
  add(label, bot.greeting(), 'bot');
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
  add(label, bot.respond(text), 'bot');
};
start();
