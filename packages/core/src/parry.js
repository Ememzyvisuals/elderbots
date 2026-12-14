// PARRY engine.
//
// A port of the structure of Kenneth Colby's PARRY (Stanford, 1971 to 1975),
// built from the MLISP source in the CMU AI Repository (see originals/parry-1972).
// The input side uses the original data files: irregular words, idioms,
// suffixes, the synonym dictionary, simple and compound sentence patterns,
// negation pairs and the concept table. The affect model (fear, anger,
// mistrust, hurt) and the flare chain that leads toward the delusion follow
// OPAR3 and PMEM2 (RAISE, MODIFVAR, FLRECORD, LEADON, DELREF, MISCQ, MISCS).
//
// The original reply text lived in a file called PDAT, which is not in the
// surviving archive. Each brain therefore supplies its own reply text, keyed
// by the original concept numbers.

const PD = new Set(['MY', 'YOUR', 'HIS', 'HER', 'THEIR', 'OUR', 'ITS']);
const QWORDS = ['HOW', 'WHO', 'WHOM', 'WHAT', 'WHEN', 'WHERE', 'WHY', 'WHICH'];
const ANAPH_CODES = {
  '0010': 'GO_ON', '0020': 'HOW_KNOW', '0021': 'ELAB', '0030': 'WHY', '0031': 'HOW',
  '0032': 'WHERE', '0033': 'WHEN', '0034': 'HOW_LONG', '0035': 'WHO', '0036': 'WHAT',
  '0037': 'YOU_DO', '0038': 'THEY_DO', '0040': 'HOW_MUCH',
};
// Relations in the concept table that answer a follow-up question about another concept.
const RELATION_TO_ANAPH = {
  REASON: 'WHY', REASON_THAT: 'WHY', MANNER: 'HOW', DURATION: 'HOW_LONG', HOW_LONG: 'HOW_LONG',
  TIME_OF: 'WHEN', START_OF: 'WHEN', LOCATION: 'WHERE', ELABORATE: 'ELAB', NO_TIMES: 'HOW_MUCH',
  WANT: 'ELAB', LIKE: 'ELAB', HELP: 'ELAB', ASSESS: 'ELAB',
};
// Named reply groups, by their numbers in the concept table.
export const GROUPS = {
  HELLO: '0042', MADEXIT: '0043', FEAREXIT: '4443', EXIT: '0044', BYE: '0045', BYEFEDUP: '4446',
  ACCUSE: '2480', SORRY: '2482', HOSTILEREPLIES: '2500', ANGER: '2510', AFRAID: '2550', THREATQ: '2560',
  FEELER: '2590', SILENCE: '2600', CHANGESUBJ: '2610', MOVEON: '2609', DEFENSEREPLIES: '2611',
  SENSREPLIES: '2612', PANIC: '2615', SUSPREPLIES: '2616', NEXTFL: '2617', MANY: '2621', MUCH: '2622',
  LONG: '2623', OFTEN: '2624', WHY: '2625', ALREADYSAID: '2626', KNOWNOTHING: '2627', UNKNOWN: '2620',
  QREPLIES: '2630', SREPLIES: '2640', BELIEVEREPLIES: '2650', MAFIASET: '2671', EXHAUST: '2672',
  REPEAT: '3190', LEADIN: '0801',
};
// Topics that never trigger the angry or fearful mode (ANGERFEARMODE).
const MODE_EXEMPT = new Set(['MAFIA', 'BYE', 'IYOUME', 'STRONGFEELINGS', 'FEELINGS', 'GAMES']);

// Emotional effect of some input concepts. The numbers follow the size of the
// jumps used in the original code (SWEARER 0.3, EXHAUSTER 0.15, sensitive 0.2).
const DEFAULT_EFFECTS = {
  '3000': { a: 0.25, h: 0.1 }, '3020': { a: 0.1 }, '3110': { a: 0.15, h: 0.15 }, '3060': { h: 0.2 },
  '2996': { a: 0.1 }, '3150': { a: 0.1, h: 0.05 }, '3180': { a: 0.15 }, '2150': { h: 0.15, f: 0.05 },
  '2010': { h: 0.15 }, '2000': { h: 0.1 }, '5094': { h: 0.15, a: 0.1 }, '5904': { a: 0.2, h: 0.1 },
  '2860': { a: 0.05 }, '2700': { f: 0.15 }, '5087': { f: 0.2 }, '3130': { f: 0.3 },
  '2992': { a: 0.15, h: 0.1 }, '2993': { a: 0.15, h: 0.1 }, '4840': { h: 0.1 }, '2400': { h: 0.1 },
  '3030': { calm: 1.5 }, '3050': { calm: 1 }, '2880': { calm: 1 }, '2840': { calm: 1 }, '2720': { calm: 1 },
  '3140': { calm: 2 }, '2482': { calm: 1.5 }, '3210': { calm: 1 }, '2690': { calm: 0.5 },
};

function parseLispList(text) {
  // Minimal reader for the one-line S-expressions in the PARRY data files.
  const out = [];
  for (const raw of text.split('\n')) {
    const line = raw.replace(/~.*$/, '').trim();
    if (!line.startsWith('(')) continue;
    const stack = [[]];
    for (const tok of line.match(/\(|\)|[^\s()]+/g) || []) {
      if (tok === '(') stack.push([]);
      else if (tok === ')') { const l = stack.pop(); if (!stack.length) break; stack[stack.length - 1].push(l); }
      else stack[stack.length - 1].push(tok);
    }
    if (stack[0].length) out.push(stack[0][0]);
  }
  return out;
}

// Build the engine tables from the original PARRY data files.
export function parseParryData(files) {
  const words = (s) => s.split(/\s+/).map((w) => w.trim()).filter(Boolean);
  const irregular = new Map();
  for (const e of parseLispList(files.IRREG || '')) irregular.set(e[0], e.slice(1));
  const idioms = [];
  for (const e of parseLispList(files.IDIOM || '')) idioms.push({ from: e[0], to: e.slice(1) });
  idioms.sort((a, b) => b.from.length - a.from.length);
  const suffixes = parseLispList(files.SUFFIX || '').map((e) => ({ suffix: e[0], adds: e.slice(1) }))
    .sort((a, b) => b.suffix.length - a.suffix.length);
  const synonyms = new Map();
  for (const e of parseLispList(files.SYNONM || '')) if (e.length >= 2) synonyms.set(e[0], e[1]);
  const spats = new Map();
  for (const e of parseLispList(files.SPATS || '')) spats.set(e[0].join(' '), e[1]);
  const cpats = new Map();
  for (const e of parseLispList(files.CPATS || '')) cpats.set(e[0].join(' '), e[1]);
  const negate = new Map();
  for (const e of parseLispList(files.NEGATE || '')) { negate.set(e[0], e[1]); if (!negate.has(e[1])) negate.set(e[1], e[0]); }
  const same = new Map();
  for (const e of parseLispList(files.SAME || '')) same.set(e[0], e[1]);
  const filler = new Set(words(files.FILLER || ''));
  const starters = new Set(words(files.STARTR || ''));
  const stoppers = new Set(words(files.STOPPR || ''));
  // Concept table: code -> { topic, form }
  const concepts = new Map();
  for (const raw of (files.TOPICS || '').split('\n')) {
    const m = raw.match(/^\((\w+)\)\s+(\w+)\s+\((.*)\)\s*$/);
    if (m) concepts.set(m[2], { topic: m[1], form: words(m[3]) });
  }
  return { irregular, idioms, suffixes, synonyms, spats, cpats, negate, same, filler, starters, stoppers, concepts };
}

// Follow-up links (why, how long, where...) worked out from the concept table.
function buildAnaphLinks(concepts) {
  const links = new Map();
  for (const [code, { form }] of concepts) {
    const kind = RELATION_TO_ANAPH[form[0]];
    if (!kind) continue;
    const target = form.find((w, i) => i > 0 && /^\d{4}$/.test(w));
    if (!target) continue;
    if (!links.has(target)) links.set(target, {});
    const l = links.get(target);
    if (!l[kind]) l[kind] = code;
  }
  return links;
}

// Reply file: one concept per line, "CODE | reply | reply", ";" starts a comment.
export function parseReplies(text) {
  const replies = new Map();
  for (const raw of text.split('\n')) {
    const line = raw.replace(/^\s*;.*$/, '').trim();
    if (!line) continue;
    const parts = line.split('|').map((s) => s.trim());
    const code = parts.shift();
    if (!/^[A-Z0-9_]+$/.test(code)) throw new Error(`Bad reply line: ${raw}`);
    replies.set(code, parts.filter(Boolean));
  }
  return replies;
}

function lcg(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
}

export class Parry {
  // brain: { data: parseParryData(...), replies: Map, flares, sensitive, delusion, stories,
  //          extraSynonyms, extraIdioms, extraPatterns, intro, effects }
  constructor(brain, options = {}) {
    this.brain = brain;
    this.data = brain.data;
    this.replies = brain.replies;
    this.version = options.version || brain.version || 'strong';
    this.random = options.random || lcg(options.seed ?? 1972);
    this.format = options.format || brain.format || 'sentence';
    this.effects = { ...DEFAULT_EFFECTS, ...(brain.effects || {}) };
    this.synonyms = new Map([...this.data.synonyms, ...Object.entries(brain.extraSynonyms || {})]);
    this.idioms = [...(brain.extraIdioms || []).map(([from, to]) => ({ from: from.split(' '), to: to ? to.split(' ') : [] })), ...this.data.idioms]
      .sort((a, b) => b.from.length - a.from.length);
    this.spats = new Map([...this.data.spats, ...Object.entries(brain.extraPatterns || {})]);
    this.anaph = buildAnaphLinks(this.data.concepts);
    this.flareSets = brain.flares; // [{ name, words, weight, next, story, lead }]
    this.flareByWord = new Map();
    for (const f of this.flareSets) for (const w of f.words) this.flareByWord.set(w, f.name);
    this.sensitiveByWord = new Map();
    for (const s of brain.sensitive || []) for (const w of s.words) this.sensitiveByWord.set(w, s);
    this.setByWord = new Map();
    for (const [name, s] of Object.entries(brain.stories || {})) for (const w of s.words) this.setByWord.set(w, name);
    this.reset();
  }

  reset() {
    const base = this.version === 'strong' ? 5 : 0;
    this.anger = this.anger0 = base; this.fear = this.fear0 = base;
    this.mistrust = this.mistrust0 = base; this.hurt = this.hurt0 = 0;
    this.fj = this.aj = this.hj = 0;
    this.flare = null;
    this.liveFlares = this.flareSets.map((f) => f.name);
    this.deadFlares = [];
    this.flareUsed = new Set();
    this.storyPos = new Map();
    this.delflag = false; this.delend = false; this.delPos = 0; this.delRepeats = 0;
    this.used = new Map();
    this.exhaustNo = 0; this.swearNo = 0; this.inputNo = 0;
    this.lastCode = null; this.lastTopic = null; this.ended = false;
    this.anaphWords = {};
    this.lastTrace = null;
  }

  get mood() {
    const r = (x) => Math.round(x * 10) / 10;
    return { fear: r(this.fear), anger: r(this.anger), mistrust: r(this.mistrust), hurt: r(this.hurt) };
  }

  greeting() { return this.brain.intro ? this.out(this.brain.intro) : null; }

  // ---------- input side (FRONT) ----------
  tokenize(text) {
    let t = ` ${text.toUpperCase()} `.replace(/[‘’`]/g, "'");
    const question = /\?/.test(t);
    t = t.replace(/[,;:]/g, ' COMMA ').replace(/[^A-Z0-9' ]+/g, ' ');
    let raw = t.split(/\s+/).filter(Boolean);
    const out = [];
    for (const w of raw) {
      const ir = this.data.irregular.get(w) || this.data.irregular.get(w.replace(/'/g, ''))
        || (this.brain.extraIrregular && this.brain.extraIrregular[w]);
      if (ir) out.push(...(Array.isArray(ir) ? ir : ir.split(' ')));
      else out.push(w);
    }
    return { words: out.filter(Boolean), question };
  }

  applyIdioms(words) {
    const out = [];
    let i = 0;
    outer: while (i < words.length) {
      for (const { from, to } of this.idioms) {
        if (i + from.length > words.length) continue;
        const caught = [];
        let ok = true;
        for (let k = 0; k < from.length; k++) {
          const p = from[k]; const w = words[i + k];
          if (p === 'any') { caught.push(w); continue; }
          if (p === 'PD') { if (PD.has(w)) continue; ok = false; break; }
          if (p !== w && p !== w.replace(/S$/, '')) { ok = false; break; }
        }
        if (!ok) continue;
        for (const x of to) out.push(x === 'any' ? caught.shift() : x);
        i += from.length;
        continue outer;
      }
      out.push(words[i]); i++;
    }
    return out;
  }

  canon(word) {
    if (word === 'COMMA') return ['COMMA'];
    if (/^\d+$/.test(word)) return ['NUMBR'];
    const hit = this.synonyms.get(word);
    if (hit) return [hit];
    for (const { suffix, adds } of this.data.suffixes) {
      if (word.length - suffix.length < 2 || !word.endsWith(suffix)) continue;
      const stem = word.slice(0, -suffix.length);
      const tries = [stem, `${stem}E`, stem.replace(/(.)\1$/, '$1'), stem.replace(/I$/, 'Y'), stem.replace(/'$/, '')];
      for (const s of tries) {
        const h = this.synonyms.get(s) || this.data.irregular.get(s)?.[0] && this.synonyms.get(this.data.irregular.get(s)[0]);
        if (h) return [h, ...adds.map((a) => this.synonyms.get(a) || a)];
      }
    }
    if (this.data.spats.has(word)) return [word];
    return [];
  }

  analyse(text) {
    const { words, question } = this.tokenize(text);
    const idiomed = this.applyIdioms(words);
    const canon = [];
    for (const w of idiomed) canon.push(...this.canon(w));
    const final = this.applyIdioms(canon);
    // Split into fragments at commas, AND, starters and after stoppers.
    const frags = [];
    let cur = [];
    const flush = () => { if (cur.length) frags.push(cur); cur = []; };
    for (const w of final) {
      if (w === 'COMMA' || w === 'AND') { flush(); continue; }
      if (this.data.starters.has(w) && cur.length > 1) flush();
      cur.push(w);
      if (this.data.stoppers.has(w) && cur.length > 1) flush();
    }
    flush();
    return { raw: words, canon: final, frags, question };
  }

  matchFragment(frag) {
    let negated = false;
    const ws = frag.filter((w) => { if (w === 'NOT') { negated = !negated; return false; } return true; });
    const tryKey = (arr) => this.spats.get(arr.join(' '));
    let code = ws.length ? tryKey(ws) : undefined;
    if (!code) {
      // Delete words one, two, then three at a time, as the original matcher did.
      const n = ws.length;
      const maxDel = Math.min(3, n - 1);
      outer: for (let d = 1; d <= maxDel; d++) {
        const idx = [...Array(d).keys()];
        while (true) {
          const keep = ws.filter((_, i) => !idx.includes(i));
          const c = tryKey(keep);
          if (c) { code = c; break outer; }
          let k = d - 1;
          while (k >= 0 && idx[k] === n - d + k) k--;
          if (k < 0) break;
          idx[k]++;
          for (let j = k + 1; j < d; j++) idx[j] = idx[j - 1] + 1;
        }
      }
    }
    if (!code) return null;
    if (negated) {
      const bare = code.replace(/^P/, '');
      const neg = this.data.negate.get(code) || this.data.negate.get(bare);
      if (neg) code = neg;
    }
    return code;
  }

  combine(codes) {
    if (!codes.length) return null;
    if (codes.length === 1) return codes[0];
    const c = this.data.cpats.get(codes.join(' '));
    if (c) return c;
    for (let i = codes.length - 2; i >= 0; i--) {
      const p = this.data.cpats.get(`${codes[i]} ${codes[i + 1]}`);
      if (p) return p;
    }
    const vital = codes.filter((c2) => !this.data.filler.has(c2) && !this.data.filler.has(c2.replace(/^P/, '')));
    return vital.length ? vital[vital.length - 1] : codes[codes.length - 1];
  }

  // ---------- output side ----------
  out(text) {
    let t = text.replace(/\{flare\}/g, this.flareWord || 'them');
    if (this.format === 'teletype') t = t.toUpperCase();
    return t;
  }

  hasReply(code) { return this.replies.has(code) && this.replies.get(code).length > 0; }

  // CHOOSE: next unused reply of a concept; null when the concept is used up.
  choose(code) {
    if (!code) return null;
    let c = code.replace(/^P/, '');
    if (!this.hasReply(c) && this.data.same.get(c)) c = this.data.same.get(c);
    if (!this.hasReply(c)) return null;
    const list = this.replies.get(c);
    const n = this.used.get(c) || 0;
    if (n >= list.length) return null;
    this.used.set(c, n + 1);
    this.lastCode = c;
    return list[n];
  }

  // CHOOSE for groups: cycle forever, falling back to EXHAUST then the fed-up exit.
  chooseGroup(name) {
    const code = GROUPS[name] || name;
    const list = this.replies.get(code);
    if (!list || !list.length) return null;
    const n = this.used.get(code) || 0;
    this.used.set(code, n + 1);
    this.lastCode = code;
    return list[n % list.length];
  }

  exit(group) { this.ended = true; return this.chooseGroup(group) || '...'; }

  // ---------- affect model ----------
  raise() {
    const weak = this.version === 'weak';
    if (this.hj) {
      const hj = weak ? this.hj * 0.5 : this.hj;
      this.hurt += hj * (20 - this.hurt);
      this.mistrust += 0.5 * hj * (20 - this.mistrust);
      this.mistrust0 += 0.1 * hj * (20 - this.mistrust0);
      this.hurt0 = Math.max(this.hurt / 2, this.hurt0);
      this.fear0 = Math.max(this.fear0, this.hurt0 / 2); this.fear = Math.max(this.fear, this.fear0);
      this.anger0 = Math.max(this.anger0, this.hurt0 / 2); this.anger = Math.max(this.anger, this.anger0);
    }
    if (this.fj) {
      let fj = this.fj + this.hurt / 50;
      if (weak) fj *= 0.3;
      this.fear += fj * (20 - this.fear);
      this.mistrust += 0.5 * fj * (20 - this.mistrust);
      this.mistrust0 += 0.1 * fj * (20 - this.mistrust0);
    }
    if (this.aj) {
      let aj = this.aj + this.hurt / 50;
      if (weak) aj *= 0.7;
      this.anger += aj * (20 - this.anger);
      this.mistrust += 0.5 * aj * (20 - this.mistrust);
      this.mistrust0 += 0.1 * aj * (20 - this.mistrust0);
    }
  }

  modifvar() {
    this.anger = Math.max(this.anger - 1, this.anger0);
    this.hurt = Math.max(this.hurt - 0.5, this.hurt0);
    if (this.delflag) this.fear = Math.max(this.fear - 0.1, this.fear0 + 5);
    else if (this.flare) this.fear = Math.max(this.fear - 0.2, this.fear0 + 3);
    else this.fear = Math.max(this.fear - 0.3, this.fear0);
    this.mistrust = Math.max(this.mistrust - 0.05, this.mistrust0);
    this.fj = this.aj = this.hj = 0;
  }

  flareSet(name) { return this.flareSets.find((f) => f.name === name); }

  // CHECKFLARE: highest-weight flare word in the input from the given list.
  checkFlare(words, list) {
    let best = null;
    for (const w of words) {
      const name = this.flareByWord.get(w);
      if (!name || !list.includes(name)) continue;
      const f = this.flareSet(name);
      if (!best || f.weight > best.weight) best = { ...f, word: w };
    }
    if (!best) return null;
    if (this.flare && best.weight <= 1) return null;
    return best;
  }

  flmod(name) {
    this.liveFlares = this.liveFlares.filter((n) => n !== name);
    if (!this.deadFlares.includes(name)) this.deadFlares.unshift(name);
    // FIXPTRS: anything that pointed at this set now points past it.
    for (const f of this.flareSets) if (f.next === name && f.name !== name) f._next = this.flareSet(name).next;
  }

  nextOf(name) { const f = this.flareSet(name); return f._next || f.next; }

  // FLSTMT: the next statement about a flare topic, or lead on to the next one.
  flstmt(name) {
    if (name === 'MAFIASET' && !this.delend && this.version !== 'weak') { this.delflag = true; return this.delstmt(); }
    const f = this.flareSet(name);
    let pos = this.storyPos.get(name) || 0;
    while (f && pos < f.story.length) {
      const code = f.story[pos++];
      this.storyPos.set(name, pos);
      this.flare = name;
      this.flareWord = f.lead;
      const r = this.choose(code);
      if (r) return r;
    }
    return this.leadon(name);
  }

  leadon(oldName) {
    const next = this.nextOf(oldName);
    if (!next) return this.chooseGroup('CHANGESUBJ');
    this.flmod(oldName);
    if (next === 'MAFIASET') {
      if (this.delend) { this.flare = null; return this.chooseGroup('FEELER'); }
      if (this.version === 'weak' || this.fear > 17 || this.anger > 17 || this.fear + this.anger + this.mistrust > 40) {
        return this.chooseGroup('CHANGESUBJ');
      }
      this.delflag = true; this.flare = null;
      return this.delstmt();
    }
    this.flare = next;
    const f = this.flareSet(next);
    if (this.flareUsed.has(next)) return this.flstmt(next);
    this.flareUsed.add(next);
    this.flareWord = f.lead;
    return this.chooseGroup('NEXTFL');
  }

  delstmt() {
    if (this.version === 'weak') return this.flstmt('RACKETSET');
    const story = this.brain.delusion.story;
    this.delflag = true; this.flare = null;
    while (this.delPos < story.length) {
      const r = this.choose(story[this.delPos++]);
      if (r) return r;
    }
    this.delend = true; this.delflag = false;
    return this.chooseGroup('MAFIASET');
  }

  // ANGERFEARMODE
  moodReply(topic, question, code) {
    if (this.delflag && code && ANAPH_CODES[code]) return null;
    if (topic && (MODE_EXEMPT.has(topic) || this.flareSets.some((f) => f.name === topic))) return null;
    if (this.fear >= 14) {
      if (this.fear > 18.4) return this.exit('FEAREXIT');
      return this.chooseGroup(question ? 'THREATQ' : 'AFRAID');
    }
    if (this.anger >= 14) return this.chooseGroup(this.anger > 17.5 ? 'ANGER' : 'HOSTILEREPLIES');
    return null;
  }

  keywordReply(words) {
    for (const w of words) {
      const set = this.setByWord.get(w);
      if (!set) continue;
      for (const c of this.brain.stories[set].story) { const r = this.choose(c); if (r) return r; }
    }
    return null;
  }

  // ---------- main loop (REACT) ----------
  respond(text) {
    if (this.ended) return this.out(this.brain.ended || '...');
    this.inputNo++;
    const a = this.analyse(text);
    const frags = a.frags.map((f) => this.matchFragment(f)).filter(Boolean);
    let code = this.combine(frags);
    let bare = code ? code.replace(/^P/, '') : null;
    if (bare && !this.data.concepts.has(bare) && this.data.same.get(bare)) bare = this.data.same.get(bare);
    const concept = bare ? this.data.concepts.get(bare) : null;
    const topic = concept ? concept.topic : null;
    const words = [...new Set([...a.raw, ...a.canon])];
    const trace = { input: text, canon: a.canon.join(' '), frags: a.frags.map((f) => f.join(' ')), codes: frags, code: bare, topic };
    let reply = null;

    // Affect: emotional effect of the input concept.
    const eff = bare && this.effects[bare];
    if (eff) {
      if (eff.a) this.aj = Math.max(this.aj, eff.a);
      if (eff.f) this.fj = Math.max(this.fj, eff.f);
      if (eff.h) this.hj = Math.max(this.hj, eff.h);
      if (eff.calm) {
        this.anger = Math.max(this.anger - eff.calm, this.anger0);
        this.fear = Math.max(this.fear - eff.calm / 2, this.fear0);
      }
    }
    if (bare === '2410' || words.some((w) => this.brain.swearWords?.includes(w))) {
      this.swearNo++; this.aj = Math.max(this.aj, 0.3);
      if (this.swearNo >= 5) reply = this.exit('MADEXIT');
    }
    // Sensitive topics raise hurt and anger.
    for (const w of words) {
      const s = this.sensitiveByWord.get(w);
      if (s) { this.hj = Math.max(this.hj, s.weight / 40); this.aj = Math.max(this.aj, 0.2); trace.sensitive = s.name; break; }
    }
    // Delusion words (DELREF / DELCHECK).
    const del = this.brain.delusion;
    const delHit = words.find((w) => del.strong.includes(w)) || (this.mistrust > 10 && words.find((w) => del.ambiguous.includes(w)));
    if (delHit && this.version !== 'weak') {
      this.fj = Math.max(this.fj, this.delflag ? 0.1 : 0.25);
      if (!this.delend) this.delflag = true;
      this.flare = null;
      trace.delusion = delHit;
    }
    // Flares (FLAREREF).
    let flareReply = null;
    const fresh = this.checkFlare(words, this.liveFlares);
    if (fresh) {
      this.flmod(fresh.name);
      this.fj = Math.max(this.fj, fresh.weight / 100);
      if (fresh.name === 'MAFIASET' && !this.delend && this.version !== 'weak') this.delflag = true;
      this.flare = fresh.name; this.flareWord = fresh.lead;
      trace.flare = fresh.name;
    } else {
      const old = this.checkFlare(words, this.deadFlares);
      if (old) { this.flare = old.name; this.flareWord = old.lead; trace.flare = old.name; flareReply = true; }
    }
    this.raise();

    if (!reply) reply = this.moodReply(topic, a.question, bare);
    if (reply) trace.path = 'mood';

    // Follow-up questions about the last thing PARRY said.
    if (!reply && bare && ANAPH_CODES[bare]) {
      const kind = ANAPH_CODES[bare];
      if (kind === 'GO_ON' || kind === 'ELAB') {
        reply = this.flare ? this.flstmt(this.flare) : this.delflag ? this.delstmt() : null;
      }
      if (!reply && this.lastCode) {
        const link = this.anaph.get(this.lastCode)?.[kind === 'HOW' ? 'HOW' : kind];
        if (link) reply = this.choose(link);
      }
      if (!reply && this.flare && ['WHY', 'WHO', 'WHAT', 'THEY_DO', 'YOU_DO', 'HOW'].includes(kind)) reply = this.flstmt(this.flare);
      if (!reply && this.delflag) reply = this.delstmt();
      if (!reply) reply = this.chooseGroup(kind === 'WHY' ? 'WHY' : kind === 'HOW_LONG' ? 'LONG' : kind === 'HOW_MUCH' ? 'MUCH' : 'UNKNOWN');
      if (reply) trace.path = `anaph ${kind}`;
    }

    // A flare topic or delusion word in the input: talk about it.
    if (!reply && (trace.flare || trace.delusion) && (!bare || ['MAFIA', 'GANGSTERSET', 'BOOKIESET', 'HORSERACINGSET', 'GAMBLERSET', 'RACKETSET', 'MONEYSET', 'POLICESET', 'ITALIANSET', 'PERSONSET', 'HORSESET', 'CHEATSET', 'HOBBIES', 'GAMES', 'GAMBLINGSET', 'YOU', 'STRONGFEELINGS', 'IYOUME'].includes(topic))) {
      if (bare && topic !== 'GAMES' && this.hasReply(bare) && (this.used.get(bare) || 0) < this.replies.get(bare).length && !flareReply) reply = this.choose(bare);
      else if (trace.delusion && this.delflag) reply = this.delstmt();
      else if (this.flare) reply = this.flstmt(this.flare);
      if (reply) trace.path = 'flare';
    }

    // "Tell me about your family": a general request plus a topic word.
    if (!reply && (bare === '4890' || (bare === '0010' && !this.flare && !this.delflag))) {
      reply = this.keywordReply(words);
      if (reply) trace.path = 'keyword';
    }

    // Normal input: the reply for the concept the input matched.
    if (!reply && bare) {
      reply = this.choose(bare);
      if (reply) trace.path = 'memory';
      if (!reply && this.hasReply(bare)) {
        // REACT3: replies used up. Tell more of the story, else "already told you".
        if (this.flare) reply = this.flstmt(this.flare);
        else if (this.delflag) reply = this.delstmt();
        if (!reply) {
          this.exhaustNo++; this.aj = Math.max(this.aj, 0.15); this.raise();
          reply = this.exhaustNo >= 9 ? this.exit('MADEXIT') : this.chooseGroup('EXHAUST');
        }
        trace.path = 'exhausted';
      }
    }

    // KEYWD: no pattern, but a word from a known topic set.
    if (!reply && (!bare || !this.hasReply(bare))) {
      reply = this.keywordReply(words);
      if (reply) trace.path = 'keyword';
    }

    // MISCQ / MISCS: nothing recognised.
    if (!reply) {
      trace.path = trace.path || (a.question ? 'miscq' : 'miscs');
      const c = a.canon;
      if (a.question) {
        if (c.includes('HOW') || c.includes('HWMCH') || c.includes('HWMNY') || c.includes('HWLNG')) {
          if (c.includes('HWMNY')) reply = this.chooseGroup('MANY');
          else if (c.includes('HWLNG')) reply = this.chooseGroup('LONG');
          else if (c.includes('HWMCH')) reply = this.chooseGroup('MUCH');
        }
        if (!reply && this.flare && this.random() < 0.5) reply = this.flstmt(this.flare);
        if (!reply && this.delflag && this.random() < 0.5) reply = this.delstmt();
        if (!reply && c.includes('WHY')) reply = this.chooseGroup('WHY');
        if (!reply && QWORDS.some((q) => c.includes(q) || a.raw.includes(q))) reply = this.chooseGroup('UNKNOWN');
        if (!reply && (a.raw.includes('TELL') || c.includes('TELL'))) reply = this.chooseGroup('KNOWNOTHING');
        if (!reply) reply = this.chooseGroup('QREPLIES');
      } else {
        if (['HI', 'HELLO'].includes(a.raw[0]) || ['MORNING', 'AFTERNOON', 'EVENING'].includes(a.raw[1])) reply = this.chooseGroup('HELLO');
        else if ((a.raw.includes('ALREADY') || a.raw.includes('BEFORE')) && (a.raw.includes('SAID') || a.raw.includes('MENTIONED'))) reply = this.chooseGroup('ALREADYSAID');
        else if (this.flare && this.random() < 0.6) reply = this.flstmt(this.flare);
        else if (this.delflag && this.random() < 0.6) reply = this.delstmt();
        else if (!this.flare && !this.delflag && this.inputNo > 2 && this.random() < 0.35) {
          // PARRY brings up one of his topics himself (CHOOSELEAD).
          const leads = this.brain.leads.filter((n) => this.liveFlares.includes(n));
          if (leads.length) {
            const name = leads[Math.floor(this.random() * leads.length)];
            this.flmod(name); this.flare = name; this.flareUsed.add(name);
            this.flareWord = this.flareSet(name).lead;
            reply = this.chooseGroup('NEXTFL');
          }
        }
        if (!reply) reply = this.chooseGroup('SREPLIES');
      }
    }

    if (bare && ['0043', '0044', '0045', '0046', '4446', '4447', '5084'].includes(bare)) this.ended = true;
    this.modifvar();
    trace.mood = this.mood; trace.reply = reply;
    this.lastTrace = trace;
    this.lastTopic = topic;
    return this.out(reply || '...');
  }
}

export function createParry(brain, options) { return new Parry(brain, options); }
