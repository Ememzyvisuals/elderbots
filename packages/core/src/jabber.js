// A learning chatbot in the style of Jabberwacky (Rollo Carpenter, 1988 onward).
//
// Jabberwacky had no rules about language. It kept every conversation it ever
// had, and when you said something it looked for a moment in its memory when
// it had said something like that itself, then answered with whatever the
// person said back at that moment. So it talked only with words people had
// taught it, and it got better (and stranger) the more people talked to it.
// The original code is not public; this engine works the same way.

const CONTRACTIONS = [
  [/\bwon't\b/g, 'will not'], [/\bcan't\b/g, 'can not'], [/n't\b/g, ' not'], [/'re\b/g, ' are'],
  [/'m\b/g, ' am'], [/'ll\b/g, ' will'], [/'ve\b/g, ' have'], [/'d\b/g, ' would'], [/'s\b/g, ' s'],
];

export function words(text) {
  let t = ` ${String(text).toLowerCase().replace(/[’`]/g, "'")} `;
  for (const [re, to] of CONTRACTIONS) t = t.replace(re, to);
  return t.replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '').split(/\s+/).filter(Boolean);
}

/** Turn a seed text into prompt and reply pairs. Conversations are separated by
 *  blank lines; each line is one turn, and every line answers the one before it.
 *  Lines starting with # are comments. */
export function parseConversations(text) {
  const pairs = [];
  const openers = [];
  for (const block of String(text).replace(/\r/g, '').split(/\n\s*\n/)) {
    const lines = block.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    if (!lines.length) continue;
    openers.push(lines[0]);
    for (let i = 1; i < lines.length; i++) pairs.push({ before: lines[i - 2] ?? null, prompt: lines[i - 1], reply: lines[i] });
  }
  return { pairs, openers };
}

function lcg(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
}

export class Jabber {
  /**
   * @param {object|string} brain  seed conversations (text) or { pairs, openers }
   * @param {object} [options]
   * @param {boolean} [options.learn=true]  learn from what people answer
   * @param {number} [options.seed]         seed for repeatable replies
   * @param {string} [options.greeting]
   * @param {string[]} [options.stopwords]  words that count for little when matching
   */
  constructor(brain, options = {}) {
    const b = typeof brain === 'string' ? parseConversations(brain) : brain;
    this.base = { pairs: b.pairs.map((p) => ({ ...p })), openers: [...(b.openers || [])] };
    this.learn = options.learn !== false;
    this.seed = options.seed;
    this.greetingLine = options.greeting ?? null;
    this.stop = new Set(options.stopwords || STOP);
    this.maxMemory = options.maxMemory ?? 20000;
    this.reset(true);
  }

  reset(full = false) {
    if (full) {
      this.pairs = this.base.pairs.map((p) => this.index({ ...p }));
      this.openers = [...this.base.openers];
      this.learned = 0;
    }
    this.rng = this.seed == null ? Math.random : lcg(this.seed);
    this.last = null; // what the bot said last
    this.lastUser = null;
    this.recent = [];
    this.lastTrace = null;
  }

  greeting() {
    const g = this.greetingLine ?? (this.openers.length ? this.openers[Math.floor(this.rng() * this.openers.length)] : null);
    if (g) this.remember(g);
    return g;
  }

  index(p) {
    p.w = words(p.prompt);
    p.b = p.before ? words(p.before) : [];
    return p;
  }

  weight(w) {
    if (!this.df || this.dfSize !== this.pairs.length) {
      this.df = new Map();
      for (const p of this.pairs) for (const x of new Set(p.w)) this.df.set(x, (this.df.get(x) || 0) + 1);
      this.dfSize = this.pairs.length;
    }
    const idf = Math.log(1 + this.pairs.length / (1 + (this.df.get(w) || 0)));
    return this.stop.has(w) ? idf * 0.3 : idf;
  }

  /** How alike two lines are: shared words weighted by rarity, plus shared word pairs. */
  similarity(a, b) {
    if (!a.length || !b.length) return 0;
    const sb = new Set(b);
    let shared = 0, total = 0;
    for (const w of new Set([...a, ...b])) {
      const k = this.weight(w);
      total += k;
      if (sb.has(w) && a.includes(w)) shared += k;
    }
    let score = total ? shared / total : 0;
    const bi = (x) => new Set(x.slice(1).map((w, i) => x[i] + ' ' + w));
    const ba = bi(a), bb = bi(b);
    if (ba.size && bb.size) {
      let n = 0;
      for (const x of ba) if (bb.has(x)) n++;
      score += 0.25 * (n / Math.max(ba.size, bb.size));
    }
    if (a.join(' ') === b.join(' ')) score += 0.5;
    return score;
  }

  remember(line) {
    this.last = line;
    this.recent.push(line.toLowerCase());
    if (this.recent.length > 12) this.recent.shift();
  }

  respond(input) {
    const text = String(input ?? '').trim();
    if (!text) return this.say(this.pickOpener(), { why: 'nothing said' });
    // learn: the person's line is an answer to what the bot said last
    if (this.learn && this.last) this.teach(this.last, text, this.lastUser);
    this.lastUser = text;
    const w = words(text);
    const lastW = this.last ? words(this.last) : [];
    let best = 0;
    const scored = [];
    for (const p of this.pairs) {
      let s = this.similarity(w, p.w);
      if (s <= 0) continue;
      if (lastW.length && p.b.length) s += 0.15 * this.similarity(lastW, p.b);
      if (this.recent.includes(p.reply.toLowerCase())) s *= 0.2;
      if (p.reply.toLowerCase() === text.toLowerCase()) s *= 0.3;
      scored.push([s, p]);
      if (s > best) best = s;
    }
    if (best < 0.18) return this.say(this.pickOpener(), { why: 'no close match, changing the subject', best });
    const top = scored.filter(([s]) => s >= best * 0.85);
    const [score, chosen] = top[Math.floor(this.rng() * top.length)];
    return this.say(chosen.reply, { why: 'learned answer', matched: chosen.prompt, score: Number(score.toFixed(3)), choices: top.length });
  }

  say(line, trace) {
    this.lastTrace = { ...trace, said: line, memory: this.pairs.length, learned: this.learned };
    this.remember(line);
    return line;
  }

  pickOpener() {
    const pool = this.openers.filter((o) => !this.recent.includes(o.toLowerCase()));
    const list = pool.length ? pool : this.openers;
    return list[Math.floor(this.rng() * list.length)] || '...';
  }

  /** Store that `reply` was said in answer to `prompt`. */
  teach(prompt, reply, before = null) {
    if (!reply || reply.length > 300) return;
    if (this.pairs.some((p) => p.prompt === prompt && p.reply === reply)) return;
    this.pairs.push(this.index({ before, prompt, reply, learned: true }));
    this.learned++;
    if (!this.openers.includes(reply) && /\?$/.test(reply) && this.openers.length < 2000) this.openers.push(reply);
    if (this.pairs.length > this.maxMemory) {
      const i = this.pairs.findIndex((p) => p.learned);
      if (i >= 0) this.pairs.splice(i, 1);
    }
  }

  /** What the bot has learned, as JSON-ready data. Feed it back with load(). */
  export() {
    return { version: 1, pairs: this.pairs.filter((p) => p.learned).map(({ before, prompt, reply }) => ({ before, prompt, reply })) };
  }

  load(data) {
    for (const p of data?.pairs || []) this.teach(p.prompt, p.reply, p.before ?? null);
  }
}

const STOP = ['i', 'you', 'a', 'an', 'the', 'is', 'are', 'am', 'to', 'of', 'and', 'it', 'do', 'what', 'that', 'in', 'my', 'your', 'me', 'be', 'not', 's'];

export function createJabber(brain, options) { return new Jabber(brain, options); }
