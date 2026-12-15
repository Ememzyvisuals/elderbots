// Elderbots in a modern chat window: the same rule-based bots as the museum,
// with a model picker, a side menu, dictation and replies read aloud.
import { brains } from 'elderbots/brains/index.js';
import { loadBot } from 'elderbots/brains/open.js';

const ORDER = ['eliza', 'parry', 'racter', 'sbaitso', 'alice', 'jabber'];
const SHOW = {
  eliza: { en: 'ELIZA', naija: 'Mama Eliza' },
  parry: { en: 'PARRY', naija: 'Pere' },
  racter: { en: 'Racter', naija: 'Akpos' },
  sbaitso: { en: 'Dr. Sbaitso', naija: 'Dokita Sabi' },
  alice: { en: 'A.L.I.C.E.', naija: 'Ada' },
  jabber: { en: 'Jabber', naija: 'Amebo' },
};
const STARTERS = {
  en: ['I feel tired today', 'My boss is always on my case', 'Do you remember me?', 'What are you?'],
  naija: ['How far?', 'Sapa don hold me this month', 'Traffic for Lagos no easy', 'My mama dey call me'],
};
const ABOUT = {
  elizaEn: 'The therapist Joseph Weizenbaum built at MIT',
  elizaNaija: 'A Lagos market auntie who answers with questions',
  parryEn: 'A patient who thinks the Mafia is after him',
  parryNaija: 'A store clerk from Ikeja who thinks the cabal is after him',
  racterEn: 'A storyteller who wanders off into strange tales',
  racterNaija: 'A raconteur with mad stories and proverbs',
  sbaitsoEn: 'The Sound Blaster doctor who talks back',
  sbaitsoNaija: 'A Computer Village doctor who talks Pidgin',
  aliceEn: 'Three time winner of the Loebner Prize',
  aliceNaija: 'A Yaba girl with the whole A.L.I.C.E. brain',
  jabberEn: 'Learns to talk from what people tell it',
  jabberNaija: 'The street gossip who repeats what you tell am',
};

// every bot in display order: Original first, then Naija
const list = [];
for (const lang of ['en', 'naija']) {
  for (const key of ORDER) {
    const id = key + (lang === 'en' ? 'En' : 'Naija');
    const b = brains[id];
    if (!b) continue;
    list.push({ id, key, lang, name: SHOW[key][lang], year: b.year, about: ABOUT[id] || b.name });
  }
}
const byId = Object.fromEntries(list.map((b) => [b.id, b]));

const $ = (s) => document.querySelector(s);
const app = $('#app'), thread = $('#thread'), empty = $('#empty'), say = $('#say'), form = $('#composer');
const menuBtn = $('#menu'), scrim = $('#scrim'), modelBtn = $('#model'), modelMenu = $('#model-menu');
const micBtn = $('#mic'), voiceBtn = $('#voice');

const chats = new Map(); // id -> { bot, log: [{who, text}] , started }
let current = null;
let readAloud = false;
let pending = 0;

// ------------------------------------------------------------ greeting
function greet() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

// --------------------------------------------------------------- menus
function renderSide() {
  const nav = $('#bot-list');
  nav.innerHTML = '';
  for (const lang of ['en', 'naija']) {
    const h = document.createElement('h2');
    h.textContent = lang === 'en' ? 'Original' : 'Naija';
    nav.append(h);
    for (const b of list.filter((x) => x.lang === lang)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bot';
      btn.dataset.id = b.id;
      btn.innerHTML = `<span class="n"></span><span class="y">${b.year}</span>`;
      btn.querySelector('.n').textContent = b.name;
      btn.addEventListener('click', () => { pick(b.id); closeSide(); });
      nav.append(btn);
    }
  }
}

function renderModelMenu() {
  modelMenu.innerHTML = '';
  for (const lang of ['en', 'naija']) {
    const h = document.createElement('h3');
    h.textContent = lang === 'en' ? 'Original' : 'Naija';
    modelMenu.append(h);
    for (const b of list.filter((x) => x.lang === lang)) {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'opt';
      opt.setAttribute('role', 'option');
      opt.dataset.id = b.id;
      opt.innerHTML = '<span class="n"></span><span class="y"></span><span class="d"></span>';
      opt.querySelector('.n').textContent = b.name;
      opt.querySelector('.y').textContent = b.year;
      opt.querySelector('.d').textContent = b.about;
      opt.addEventListener('click', () => { pick(b.id); closeModelMenu(); say.focus(); });
      modelMenu.append(opt);
    }
  }
}

function openModelMenu() {
  modelMenu.hidden = false;
  modelBtn.setAttribute('aria-expanded', 'true');
  modelMenu.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
}
function closeModelMenu() { modelMenu.hidden = true; modelBtn.setAttribute('aria-expanded', 'false'); }
modelBtn.addEventListener('click', (e) => { e.stopPropagation(); modelMenu.hidden ? openModelMenu() : closeModelMenu(); });
document.addEventListener('click', (e) => { if (!modelMenu.hidden && !modelMenu.contains(e.target)) closeModelMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModelMenu(); closeSide(); } });

function openSide() { app.classList.add('open'); scrim.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); }
function closeSide() { app.classList.remove('open'); scrim.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', openSide);
$('#close-side').addEventListener('click', closeSide);
scrim.addEventListener('click', closeSide);

// ---------------------------------------------------------------- chat
function bubble(who, text, extra = '') {
  const div = document.createElement('div');
  div.className = `msg from-${who}${extra ? ' ' + extra : ''}`;
  if (who === 'bot') {
    const w = document.createElement('div');
    w.className = 'who';
    w.textContent = current.name;
    div.append(w);
  }
  const p = document.createElement('p');
  p.textContent = text;
  div.append(p);
  thread.append(div);
  return div;
}

function scrollDown() { thread.scrollTop = thread.scrollHeight; }

function draw() {
  const c = chats.get(current.id);
  thread.querySelectorAll('.msg').forEach((m) => m.remove());
  const started = c && c.log.length > 0;
  empty.hidden = started;
  if (started) for (const m of c.log) bubble(m.who, m.text);
  scrollDown();
}

function setHeader() {
  const b = current;
  $('#pill-bot').textContent = b.name;
  $('#pill-year').textContent = b.year;
  $('#model-name').textContent = b.name;
  say.placeholder = b.lang === 'naija' ? `Yarn ${b.name} something` : `Say something to ${b.name}`;
  $('#greeting').textContent = greet();
  $('#intro').textContent = `You are talking to ${b.name}, ${b.year}. ${b.about}.`;
  const starters = $('#starters');
  starters.innerHTML = '';
  for (const s of STARTERS[b.lang]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = s;
    btn.addEventListener('click', () => send(s));
    starters.append(btn);
  }
  document.querySelectorAll('.bot').forEach((x) => x.setAttribute('aria-current', String(x.dataset.id === b.id)));
  document.querySelectorAll('.opt').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.id === b.id)));
  document.title = `${b.name} | Elderbots chat`;
  const url = new URL(location.href);
  url.searchParams.set('bot', b.id);
  history.replaceState(null, '', url);
}

async function ensureBot(id) {
  let c = chats.get(id);
  if (c?.bot) return c;
  if (!c) { c = { bot: null, log: [], opener: null, loading: null }; chats.set(id, c); }
  if (!c.loading) {
    c.loading = loadBot(id).then((bot) => {
      c.bot = bot;
      c.opener = typeof bot.greeting === 'function' ? bot.greeting() : null;
      return c;
    });
  }
  return c.loading;
}

async function pick(id) {
  if (!byId[id]) return;
  current = byId[id];
  setHeader();
  draw();
  const c = chats.get(id);
  const opener = $('#opener');
  if (!c?.bot) opener.textContent = id.startsWith('alice') ? `Loading ${current.name}. Its rule book is big, so give it a moment.` : '';
  const ready = await ensureBot(id);
  if (current.id !== id) return;
  opener.textContent = ready.opener ? `"${ready.opener}"` : '';
}

function newChat() {
  const c = chats.get(current.id);
  if (c?.bot) { c.bot.reset?.(); c.log = []; c.opener = typeof c.bot.greeting === 'function' ? c.bot.greeting() : null; }
  draw();
  $('#opener').textContent = c?.opener ? `"${c.opener}"` : '';
  closeSide();
  say.focus();
}
$('#new-chat').addEventListener('click', newChat);
$('#plus').addEventListener('click', newChat);

async function send(text) {
  text = text.trim();
  if (!text || !current) return;
  const b = current;
  say.value = '';
  sync();
  const c = await ensureBot(b.id);
  if (c.log.length === 0 && c.opener) c.log.push({ who: 'bot', text: c.opener });
  c.log.push({ who: 'me', text });
  if (current.id === b.id) draw();

  const typing = document.createElement('div');
  typing.className = 'msg from-bot';
  typing.innerHTML = '<div class="who"></div><span class="dots" aria-label="Typing"><i></i><i></i><i></i></span>';
  typing.querySelector('.who').textContent = b.name;
  if (current.id === b.id) { thread.append(typing); scrollDown(); }
  pending++;

  let reply;
  try { reply = c.bot.respond(text); } catch (err) { reply = null; console.error(err); }
  if (reply && typeof reply.then === 'function') reply = await reply;
  const words = String(reply ?? '').split(/\s+/).length;
  await new Promise((r) => setTimeout(r, Math.min(450 + words * 35, 1400)));
  pending--;
  typing.remove();
  const out = reply ? String(reply) : '...';
  c.log.push({ who: 'bot', text: out });
  if (current.id === b.id) { bubble('bot', out); scrollDown(); }
  if (readAloud) speak(c.bot.lastSpoken || out);
}

// ------------------------------------------------------------- composer
function sync() {
  form.classList.toggle('has-text', say.value.trim().length > 0);
  say.style.height = 'auto';
  say.style.height = Math.min(say.scrollHeight, 180) + 'px';
  voiceBtn.setAttribute('aria-label', form.classList.contains('has-text') ? 'Send' : (readAloud ? 'Stop reading replies aloud' : 'Read replies aloud'));
}
say.addEventListener('input', sync);
say.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(say.value); }
});
form.addEventListener('submit', (e) => { e.preventDefault(); send(say.value); });
voiceBtn.addEventListener('click', () => {
  if (form.classList.contains('has-text')) { send(say.value); return; }
  readAloud = !readAloud;
  voiceBtn.setAttribute('aria-pressed', String(readAloud));
  if (!readAloud) speechSynthesis?.cancel();
  sync();
});

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.toLowerCase() === text ? text : text.replace(/\b[A-Z]{2,}\b/g, (w) => w.toLowerCase()));
  u.rate = current.key === 'sbaitso' ? 0.9 : 1;
  speechSynthesis.speak(u);
}

// dictation, where the browser has it
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!Rec) micBtn.hidden = true;
else {
  let rec = null;
  micBtn.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new Rec();
    rec.lang = current.lang === 'naija' ? 'en-NG' : 'en-US';
    rec.interimResults = true;
    const before = say.value ? say.value.replace(/\s*$/, ' ') : '';
    rec.onresult = (e) => {
      say.value = before + Array.from(e.results).map((r) => r[0].transcript).join('');
      sync();
    };
    rec.onend = () => { rec = null; micBtn.setAttribute('aria-pressed', 'false'); say.focus(); };
    micBtn.setAttribute('aria-pressed', 'true');
    rec.start();
  });
}

// ---------------------------------------------------------------- start
renderSide();
renderModelMenu();
const want = new URLSearchParams(location.search).get('bot');
pick(byId[want] ? want : 'elizaEn');
sync();
window.elderbotsChat = { send, pick, get current() { return current; }, chats };
