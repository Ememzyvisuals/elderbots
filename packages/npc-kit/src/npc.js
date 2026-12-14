// Game characters that talk with an Elderbots brain. No LLM, no network.
//
//   import { Npc } from '@elderbots/npc-kit';
//   const mama = await Npc.create('elizaNaija', { name: 'Mama Eliza' });
//   mama.on('say', (line) => showBubble(line.text));
//   mama.greet();
//   mama.hear('How far?');            // the reply comes back and is sent to 'say'
//
// Every line comes with a delay (how long a person would take to type it), so a
// game can show "..." first and the reply after, and the line to speak aloud.
import { loadBot, brains } from '../../brains/open.js';

const DEFAULTS = {
  charsPerSecond: 28, // typing speed used for the reply delay
  minDelay: 400, // ms
  maxDelay: 3500, // ms
  historySize: 50,
};

export class Npc {
  // Open a brain by id (see brains) and wrap it in an Npc.
  static async create(brainId, options = {}) {
    const bot = await loadBot(brainId, options.botOptions);
    return new Npc(bot, { brainId, ...options });
  }

  constructor(bot, options = {}) {
    this.bot = bot;
    this.options = { ...DEFAULTS, ...options };
    const b = brains[this.options.brainId];
    this.name = this.options.name || (b ? b.name : 'NPC');
    this.history = [];
    this.listeners = new Map();
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    const list = this.listeners.get(event) || [];
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  }

  emit(event, data) {
    for (const fn of this.listeners.get(event) || []) fn(data);
  }

  delayFor(text) {
    const o = this.options;
    return Math.round(Math.min(o.maxDelay, Math.max(o.minDelay, (text.length / o.charsPerSecond) * 1000)));
  }

  line(text, to) {
    const line = {
      from: this.name,
      to,
      text,
      spoken: this.bot.lastSpoken ?? text, // Dr. Sbaitso sets this; others speak their text
      delay: this.delayFor(text),
      mood: this.bot.mood ? { ...this.bot.mood } : undefined, // PARRY and Pere
    };
    this.remember({ from: this.name, text });
    this.emit('say', line);
    return line;
  }

  remember(entry) {
    this.history.push(entry);
    if (this.history.length > this.options.historySize) this.history.shift();
  }

  // The bot's opening line, or null if this bot waits to be spoken to.
  greet(to) {
    const text = this.bot.greeting();
    return text ? this.line(text, to) : null;
  }

  // Someone (the player or another NPC) says something to this NPC.
  hear(text, from = 'player') {
    this.remember({ from, text });
    this.emit('hear', { from, text });
    return this.line(this.bot.respond(text), from);
  }

  reset() {
    this.bot.reset();
    this.history = [];
    this.emit('reset', {});
  }

  get mood() {
    return this.bot.mood;
  }

  // What the bot did to make its last reply (keywords, rules, AIML patterns).
  get trace() {
    return this.bot.lastTrace;
  }

  // Learning bots (Jabber, Amebo) can save and load what they learned.
  save() {
    return this.bot.export ? this.bot.export() : null;
  }

  load(data) {
    if (this.bot.load && data) this.bot.load(data);
  }
}

// Two NPCs talk to each other: a opens (with its greeting or the opener), then
// they take turns. Returns the lines in order. Good for background chatter.
export function converse(a, b, { turns = 6, opener } = {}) {
  const lines = [];
  let last = opener ? a.line(opener, b.name) : a.greet(b.name) || a.line('Hello.', b.name);
  lines.push(last);
  let speaker = b;
  let listener = a;
  for (let i = 1; i < turns; i++) {
    last = speaker.hear(last.text, listener.name);
    lines.push(last);
    [speaker, listener] = [listener, speaker];
  }
  return lines;
}

// The closest NPC within radius of a position, or null. getPosition(npc) must
// return {x, y, z} (or {x, z} for flat worlds).
export function nearest(position, npcs, radius, getPosition) {
  let best = null;
  let bestD = radius * radius;
  for (const npc of npcs) {
    const p = getPosition(npc);
    const dx = p.x - position.x;
    const dy = (p.y ?? 0) - (position.y ?? 0);
    const dz = (p.z ?? 0) - (position.z ?? 0);
    const d = dx * dx + dy * dy + dz * dz;
    if (d <= bestD) { best = npc; bestD = d; }
  }
  return best;
}

export { brains };
