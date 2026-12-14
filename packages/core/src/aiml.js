// AIML engine (AIML 1.0, the language of A.L.I.C.E.).
//
// Richard Wallace's A.L.I.C.E. (1995 onward) answers by matching the input
// against tens of thousands of categories. Each category has a pattern, an
// optional <that> (what the bot said last) and an optional topic. Patterns
// are matched word by word through a tree called the Graphmaster, where "_"
// beats an exact word and an exact word beats "*". The template then builds
// the reply, often by sending a simpler sentence back through the matcher
// with <srai>.
//
// Templates are stored as compact trees: a string is text, and an element is
// [tag, attributes or 0, ...children].

// ---------- a small XML reader ----------
const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ' };
function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function parseXml(text) {
  const root = ['#root', 0];
  const stack = [root];
  let i = 0;
  const n = text.length;
  while (i < n) {
    const lt = text.indexOf('<', i);
    if (lt < 0) { pushText(stack[stack.length - 1], text.slice(i)); break; }
    if (lt > i) pushText(stack[stack.length - 1], text.slice(i, lt));
    if (text.startsWith('<!--', lt)) { const e = text.indexOf('-->', lt + 4); i = e < 0 ? n : e + 3; continue; }
    if (text.startsWith('<![CDATA[', lt)) {
      const e = text.indexOf(']]>', lt + 9);
      stack[stack.length - 1].push(text.slice(lt + 9, e < 0 ? n : e));
      i = e < 0 ? n : e + 3; continue;
    }
    if (text[lt + 1] === '?' || text[lt + 1] === '!') { const e = text.indexOf('>', lt); i = e < 0 ? n : e + 1; continue; }
    const gt = findTagEnd(text, lt);
    const body = text.slice(lt + 1, gt);
    i = gt + 1;
    if (body[0] === '/') {
      const name = body.slice(1).trim().toLowerCase();
      // Close up to the matching tag, forgiving stray tags.
      for (let k = stack.length - 1; k > 0; k--) if (stack[k][0] === name) { stack.length = k; break; }
      continue;
    }
    const selfClose = body.endsWith('/');
    const inner = selfClose ? body.slice(0, -1) : body;
    const m = inner.match(/^\s*([^\s/>]+)/);
    if (!m) continue;
    const tag = m[1].toLowerCase();
    let attrs = 0;
    const re = /([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
    let a;
    while ((a = re.exec(inner.slice(m[0].length)))) { attrs ||= {}; attrs[a[1].toLowerCase()] = decode(a[3] ?? a[4]); }
    const el = [tag, attrs];
    stack[stack.length - 1].push(el);
    if (!selfClose) stack.push(el);
  }
  return root;
}
function findTagEnd(text, from) {
  let q = null;
  for (let k = from + 1; k < text.length; k++) {
    const c = text[k];
    if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '>') return k;
  }
  return text.length - 1;
}
function pushText(el, s) {
  if (!s) return;
  const t = decode(s);
  if (typeof el[el.length - 1] === 'string' && el.length > 2) el[el.length - 1] += t; else el.push(t);
}

const kids = (el) => el.slice(2);
function textOf(el) {
  if (typeof el === 'string') return el;
  return kids(el).map(textOf).join('');
}
function compact(node) {
  // Drop pure-whitespace text between elements, keep words.
  if (typeof node === 'string') return node;
  const out = [node[0], node[1]];
  for (const c of kids(node)) {
    if (typeof c === 'string') { if (c.trim() || out.length > 2) out.push(c.replace(/\s+/g, ' ')); }
    else out.push(compact(c));
  }
  while (out.length > 2 && typeof out[out.length - 1] === 'string' && !out[out.length - 1].trim()) out.pop();
  return out;
}

// Read AIML text into a list of categories: [pattern, that, topic, template].
export function readAiml(xml) {
  const root = parseXml(xml);
  const out = [];
  const visit = (el, topic) => {
    for (const c of kids(el)) {
      if (typeof c === 'string') continue;
      if (c[0] === 'topic') visit(c, (c[1] && c[1].name) || '*');
      else if (c[0] === 'category') {
        let pattern = '', that = '*', tTopic = topic, template = null;
        for (const p of kids(c)) {
          if (typeof p === 'string') continue;
          if (p[0] === 'pattern') pattern = patternText(p);
          else if (p[0] === 'that') that = patternText(p);
          else if (p[0] === 'topic') tTopic = patternText(p);
          else if (p[0] === 'template') template = compact(p);
        }
        if (pattern && template) out.push([norm(pattern), norm(that) || '*', norm(tTopic) || '*', template.slice(2)]);
      } else visit(c, topic);
    }
  };
  visit(root, '*');
  return out;
}
function patternText(p) {
  // <bot name="name"/> inside a pattern means the bot's name.
  return kids(p).map((c) => (typeof c === 'string' ? c : c[0] === 'bot' ? 'BOTNAME_' + (c[1]?.name || '').toUpperCase() : textOf(c))).join('');
}
const norm = (s) => s.toUpperCase().replace(/\s+/g, ' ').trim();

// ---------- input cleaning ----------
// Contractions and common forms, applied before matching (like Program AB's
// normal.txt). Patterns in the ALICE set are written without apostrophes.
export const DEFAULT_SUBSTITUTIONS = [
  ["what's", 'what is'], ["where's", 'where is'], ["who's", 'who is'], ["how's", 'how is'], ["when's", 'when is'],
  ["it's", 'it is'], ["that's", 'that is'], ["there's", 'there is'], ["he's", 'he is'], ["she's", 'she is'],
  ["i'm", 'i am'], ["you're", 'you are'], ["we're", 'we are'], ["they're", 'they are'],
  ["i've", 'i have'], ["you've", 'you have'], ["we've", 'we have'], ["they've", 'they have'],
  ["i'll", 'i will'], ["you'll", 'you will'], ["he'll", 'he will'], ["she'll", 'she will'], ["we'll", 'we will'], ["they'll", 'they will'], ["it'll", 'it will'],
  ["i'd", 'i would'], ["you'd", 'you would'], ["he'd", 'he would'], ["she'd", 'she would'], ["we'd", 'we would'], ["they'd", 'they would'],
  ["can't", 'can not'], ["cannot", 'can not'], ["won't", 'will not'], ["don't", 'do not'], ["doesn't", 'does not'], ["didn't", 'did not'],
  ["isn't", 'is not'], ["aren't", 'are not'], ["wasn't", 'was not'], ["weren't", 'were not'], ["haven't", 'have not'], ["hasn't", 'has not'],
  ["hadn't", 'had not'], ["shouldn't", 'should not'], ["wouldn't", 'would not'], ["couldn't", 'could not'], ["mustn't", 'must not'],
  ["let's", 'let us'], ['wanna', 'want to'], ['gonna', 'going to'], ['gotta', 'got to'], ['u', 'you'], ['ur', 'your'], ['r', 'are'], ['pls', 'please'], ['plz', 'please'], ['thx', 'thanks'],
  ['dont', 'do not'], ['cant', 'can not'], ['wont', 'will not'], ['im', 'i am'], ['ive', 'i have'], ['whats', 'what is'], ['youre', 'you are'], ['isnt', 'is not'], ['doesnt', 'does not'], ['didnt', 'did not'],
];
const PERSON = { I: 'you', ME: 'you', MY: 'your', MINE: 'yours', MYSELF: 'yourself', AM: 'are', WAS: 'were', YOU: 'I', YOUR: 'my', YOURS: 'mine', YOURSELF: 'myself', ARE: 'am', "I'M": "you're", "YOU'RE": "I'm", WERE: 'was' };
const PERSON2 = { I: 'he or she', ME: 'him or her', MY: 'his or her', MINE: 'his or hers', MYSELF: 'himself or herself', YOU: 'I', YOUR: 'my', YOURS: 'mine', HE: 'you', SHE: 'you', HIM: 'you', HER: 'your', HIS: 'your' };
const GENDER = { HE: 'she', SHE: 'he', HIM: 'her', HER: 'him', HIS: 'her', HIMSELF: 'herself', HERSELF: 'himself' };
function swapWords(text, table) {
  return text.split(/(\s+)/).map((w) => {
    const k = w.toUpperCase().replace(/[^A-Z']/g, '');
    const r = table[k];
    if (!r) return w;
    return /^[A-Z]/.test(w) && w !== w.toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r;
  }).join('');
}

function lcg(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
}

// ---------- the Graphmaster ----------
const THAT = '<THAT>';
const TOPIC = '<TOPIC>';
function node() { return { w: null, u: null, s: null, t: null }; }

export class Graphmaster {
  constructor() { this.root = node(); this.size = 0; }

  add(pattern, that, topic, template) {
    const path = [...pattern.split(' '), THAT, ...that.split(' '), TOPIC, ...topic.split(' ')];
    let n = this.root;
    for (const w of path) {
      if (w === '_') n = n.u ||= node();
      else if (w === '*') n = n.s ||= node();
      else { n.w ||= new Map(); if (!n.w.has(w)) n.w.set(w, node()); n = n.w.get(w); }
    }
    if (!n.t) this.size++;
    n.t = template;
  }

  match(words, thatWords, topicWords) {
    const path = [...words, THAT, ...thatWords, TOPIC, ...topicWords];
    const caps = [];
    const res = this.walk(this.root, path, 0, caps);
    if (!res) return null;
    const stars = { star: [], thatstar: [], topicstar: [] };
    for (const c of caps) stars[c.sec].push(c.words.join(' '));
    return { template: res, ...stars };
  }

  walk(n, path, i, caps) {
    if (i === path.length) return n.t;
    const w = path[i];
    const sec = section(path, i);
    if (n.u && w !== THAT && w !== TOPIC) { const r = this.wild(n.u, path, i, caps, sec); if (r) return r; }
    const exact = n.w && n.w.get(w);
    if (exact) { const r = this.walk(exact, path, i + 1, caps); if (r) return r; }
    if (n.s && w !== THAT && w !== TOPIC) { const r = this.wild(n.s, path, i, caps, sec); if (r) return r; }
    return null;
  }

  wild(child, path, i, caps, sec) {
    for (let j = i + 1; j <= path.length; j++) {
      if (path[j - 1] === THAT || path[j - 1] === TOPIC) break;
      caps.push({ sec, words: path.slice(i, j) });
      const r = this.walk(child, path, j, caps);
      if (r) return r;
      caps.pop();
    }
    return null;
  }
}
function section(path, i) {
  let s = 'star';
  for (let k = 0; k < i; k++) { if (path[k] === THAT) s = 'thatstar'; else if (path[k] === TOPIC) s = 'topicstar'; }
  return s;
}

// ---------- the bot ----------
export class AimlBot {
  // categories: arrays from readAiml, in load order (later ones win).
  // options: { properties, substitutions, seed, random, predicates, maxDepth, defaultReply }
  constructor(categories, options = {}) {
    this.properties = { name: 'ALICE', ...(options.properties || {}) };
    this.graph = new Graphmaster();
    const fill = (p) => (p.includes('BOTNAME_') ? p.replace(/BOTNAME_(\w+)/g, (x, k) => this.normalize(this.properties[k.toLowerCase()] || k)) : p);
    // categories may be one list or several lists (base set, then layers on top).
    const lists = Array.isArray(categories[0]?.[0]) ? categories : [categories];
    for (const list of lists) for (const c of list) this.graph.add(fill(c[0]), fill(c[1]), fill(c[2]), c[3]);
    this.subs = (options.substitutions || DEFAULT_SUBSTITUTIONS).map(([a, b]) => [new RegExp(`(^|[^a-z'])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^a-z'])`, 'gi'), `$1${b}`]);
    this.random = options.random || lcg(options.seed ?? 1995);
    this.maxDepth = options.maxDepth || 60;
    this.defaultReply = options.defaultReply || 'I have no answer for that.';
    this.initialPredicates = options.predicates || {};
    this.greetingText = options.greeting || null;
    this.reset();
  }

  reset() {
    this.predicates = new Map(Object.entries({ topic: '', ...this.initialPredicates }));
    this.inputs = [];
    this.outputs = []; // each: list of sentences
    this.lastTrace = [];
  }

  greeting() { return this.greetingText; }

  get size() { return this.graph.size; }

  // Split into sentences and normalize each into upper-case words.
  sentences(text) {
    let t = ` ${text} `;
    for (const [re, to] of this.subs) t = t.replace(re, to);
    return t.split(/[.!?;]+(?=\s|$)|\n+/).map((s) => this.normalize(s)).filter(Boolean);
  }

  normalize(s) {
    let t = String(s).toUpperCase().replace(/[‘’`]/g, "'");
    return t.replace(/'/g, '').replace(/[^A-Z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  that(n = 1, m = 1) {
    const out = this.outputs[this.outputs.length - n];
    if (!out || !out.length) return '';
    return out[out.length - m] ?? '';
  }

  respond(text) {
    this.lastTrace = [];
    const parts = this.sentences(text);
    if (!parts.length) parts.push('');
    const replies = [];
    for (const s of parts) {
      this.inputs.push(s);
      const r = this.reply(s, 0).trim();
      if (r) replies.push(r);
    }
    let answer = replies.join(' ').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
    if (!answer) answer = this.defaultReply;
    const said = answer.split(/(?<=[.!?])\s+/).map((x) => this.normalize(x)).filter(Boolean);
    this.outputs.push(said.length ? said : ['']);
    return answer;
  }

  reply(sentence, depth) {
    if (depth > this.maxDepth) return '';
    const words = sentence ? sentence.split(' ') : ['UNKNOWN'];
    const thatText = this.normalize(this.that()) || 'UNKNOWN';
    const topicText = this.normalize(this.predicates.get('topic') || '') || 'UNKNOWN';
    const m = this.graph.match(words, thatText.split(' '), topicText.split(' '));
    if (!m) return '';
    this.lastTrace.push(`${'  '.repeat(depth)}${sentence}`);
    return this.evalList(m.template, { m, depth });
  }

  evalList(list, ctx) {
    let out = '';
    for (const c of list) out += typeof c === 'string' ? c : this.evalEl(c, ctx);
    return out;
  }

  star(arr, attrs) {
    const i = parseInt((attrs && attrs.index) || '1', 10) || 1;
    return arr[i - 1] ?? '';
  }

  evalEl(el, ctx) {
    const [tag, attrs] = el;
    const body = () => this.evalList(el.slice(2), ctx);
    switch (tag) {
      case 'star': return this.star(ctx.m.star, attrs).toLowerCase();
      case 'thatstar': return this.star(ctx.m.thatstar, attrs).toLowerCase();
      case 'topicstar': return this.star(ctx.m.topicstar, attrs).toLowerCase();
      case 'srai': return this.reply(this.normalize(body()), ctx.depth + 1);
      case 'sr': return this.reply(this.normalize(this.star(ctx.m.star, attrs)), ctx.depth + 1);
      case 'set': { const v = body().trim(); this.predicates.set((attrs && attrs.name) || 'it', v); return v; }
      case 'get': return this.predicates.get((attrs && attrs.name) || '') ?? '';
      case 'bot': return String(this.properties[(attrs && attrs.name) || ''] ?? '');
      case 'think': body(); return '';
      case 'random': {
        const items = el.slice(2).filter((c) => Array.isArray(c) && c[0] === 'li');
        if (!items.length) return '';
        return this.evalList(items[Math.floor(this.random() * items.length)].slice(2), ctx);
      }
      case 'condition': return this.condition(el, ctx);
      case 'person': return swapWords(el.length > 2 ? body() : this.star(ctx.m.star).toLowerCase(), PERSON);
      case 'person2': return swapWords(el.length > 2 ? body() : this.star(ctx.m.star).toLowerCase(), PERSON2);
      case 'gender': return swapWords(el.length > 2 ? body() : this.star(ctx.m.star).toLowerCase(), GENDER);
      case 'formal': return body().toLowerCase().replace(/(^|\s)(\S)/g, (x, a, b) => a + b.toUpperCase());
      case 'uppercase': return body().toUpperCase();
      case 'lowercase': return body().toLowerCase();
      case 'sentence': { const b = body().trim(); return b ? b[0].toUpperCase() + b.slice(1) : ''; }
      case 'that': {
        const [n, s] = String((attrs && attrs.index) || '1,1').split(',').map((x) => parseInt(x, 10) || 1);
        return this.that(n, s).toLowerCase();
      }
      case 'input': {
        const n = parseInt((attrs && attrs.index) || '1', 10) || 1;
        return (this.inputs[this.inputs.length - n] || '').toLowerCase();
      }
      case 'date': return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      case 'size': return String(this.graph.size);
      case 'id': return 'you';
      case 'version': return 'Elderbots AIML 1.0';
      case 'br': return ' ';
      case 'learn': case 'system': case 'javascript': case 'gossip': case 'img': return '';
      default: return body(); // a, em, p, ul, li and anything unknown: keep the text
    }
  }

  condition(el, ctx) {
    const attrs = el[1] || {};
    const test = (name, value) => valueMatches(this.predicates.get(name) ?? '', value);
    if (attrs.name && attrs.value !== undefined) return test(attrs.name, attrs.value) ? this.evalList(el.slice(2), ctx) : '';
    for (const li of el.slice(2)) {
      if (!Array.isArray(li) || li[0] !== 'li') continue;
      const la = li[1] || {};
      const name = la.name || attrs.name;
      if (la.value === undefined) return this.evalList(li.slice(2), ctx);
      if (name && test(name, la.value)) return this.evalList(li.slice(2), ctx);
    }
    return '';
  }
}

function valueMatches(actual, pattern) {
  const a = String(actual).toUpperCase().trim();
  const p = String(pattern).toUpperCase().trim();
  if (p === '*') return a !== '';
  if (!p.includes('*')) return a === p;
  const re = new RegExp('^' + p.split('*').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
  return re.test(a);
}

export function createAimlBot(categories, options) { return new AimlBot(categories, options); }
