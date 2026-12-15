// INRAC: the language behind Racter (William Chamberlain and Thomas Etter, 1983;
// MS-DOS release by Mindscape, 1984). This is a virtual machine that runs the
// original MS-DOS .RAC data files as they are.
//
// INRAC was never documented. This interpreter follows Greg Kennedy's reverse
// engineering notes (github.com/greg-kennedy/INRAC) and what the original data
// files themselves show. Where the meaning of an opcode is still unknown it is
// skipped, and the step is noted in the trace.

// ---------------------------------------------------------------------------
// Data files

/** Parse one MS-DOS .RAC file into { title, start, sections: [{ number, header, type, labels, lines }] }. */
export function parseRac(text) {
  const rows = String(text).replace(/\r/g, '').split('\n');
  let i = 0;
  const next = () => {
    if (i >= rows.length) throw new Error('INRAC: data file is shorter than its header says');
    return rows[i++];
  };
  const title = next().trim();
  const start = parseInt(next(), 10);
  const count = parseInt(next(), 10);
  next(); // total line count
  const sections = [];
  for (let s = 0; s < count; s++) {
    const header = next().trim();
    const type = parseInt(next(), 10);
    const lineCount = parseInt(next(), 10);
    sections.push({ number: start + s, header, type, lineCount, labels: [], lines: [] });
  }
  for (const sec of sections) {
    for (let k = 0; k < sec.lineCount; k++) {
      const tokens = next().trim().split(/\s+/).filter(Boolean);
      sec.labels.push(tokens.shift() ?? '');
      sec.lines.push(tokens);
    }
    delete sec.lineCount;
  }
  return { title, start, sections };
}

// ---------------------------------------------------------------------------
// Word lists: sections of type 1 (nouns), 2 (verbs) and 8 (adjectives)
//
// A word-list line holds one word and its forms. In verb lists a number gives
// the form of the word after it (1 he walks, 3 walked, 4 walking, 5 walked).
// In noun and adjective lists 1 joins words into a phrase ("church 1 mouse"),
// other numbers give a form ("2 mice" is the plural), and a final M or F gives
// a person's sex. A reference such as *11.2dog asks for form 2 of a dog word.

const WORD_TYPES = new Set([1, 2, 8]);

function parseEntry(tokens, type) {
  const words = [...tokens];
  let gender = '';
  if (type === 1 && words.length > 1 && /^[MF]$/.test(words[words.length - 1])) gender = words.pop();
  const prefix = [];
  let head = '';
  const forms = {};
  let pending = null;
  if (type === 2) {
    // a verb: the first word changes, the rest of the phrase stays ("cut off the ears of")
    if (words[0] === '2') words.shift();
    const phrase = [];
    while (words.length && !/^\d+$/.test(words[0])) phrase.push(words.shift());
    for (let k = 0; k + 1 < words.length; k += 2) (forms[Number(words[k])] ||= []).push(words[k + 1]);
    return { prefix: [], head: phrase[0] || '', tail: phrase.slice(1), forms, gender };
  }
  for (const w of words) {
    if (/^\d+$/.test(w)) { pending = Number(w); continue; }
    if (pending === null) {
      if (head) prefix.push(head);
      head = w;
    } else if (pending === 1 && type !== 2) {
      if (head) prefix.push(head);
      head = w;
    } else {
      (forms[pending] ||= []).push(w);
    }
    pending = null;
  }
  return { prefix, head, forms, gender };
}

const VOWEL = /[aeiou]/;
function plural(w) {
  if (/(s|x|z|ch|sh)$/i.test(w)) return w + 'es';
  if (/[^aeiou]y$/i.test(w)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
function thirdPerson(w) { return plural(w); }
function doubles(w) { return /^[^aeiou]*[aeiou][bdgmnprt]$/i.test(w); }
function past(w) {
  if (/e$/i.test(w)) return w + 'd';
  if (/[^aeiou]y$/i.test(w)) return w.slice(0, -1) + 'ied';
  if (doubles(w)) return w + w.slice(-1) + 'ed';
  return w + 'ed';
}
function ing(w) {
  if (/ie$/i.test(w)) return w.slice(0, -2) + 'ying';
  if (/[^e]e$/i.test(w) && w.length > 2) return w.slice(0, -1) + 'ing';
  if (doubles(w)) return w + w.slice(-1) + 'ing';
  return w + 'ing';
}
function adverb(w) {
  if (/ly$/i.test(w)) return w;
  if (/le$/i.test(w)) return w.slice(0, -1) + 'y';
  if (/[^aeiou]y$/i.test(w)) return w.slice(0, -1) + 'ily';
  if (/ic$/i.test(w)) return w + 'ally';
  return w + 'ly';
}

/** Give form `form` (a number, or undefined for the plain word) of a word-list entry. */
export function inflect(entry, type, form, pick = (a) => a[0]) {
  const { prefix, head, forms, tail = [] } = entry;
  const withPrefix = (w) => [...prefix, w, ...tail].join(' ');
  const explicit = (f) => (forms[f] ? pick(forms[f]) : null);
  if (!form) return withPrefix(head);
  if (type === 2) {
    if (form === 2) return withPrefix(head);
    if (form === 1) return withPrefix(explicit(1) ?? thirdPerson(head));
    if (form === 3) return withPrefix(explicit(3) ?? past(head));
    if (form === 4) return withPrefix(explicit(4) ?? ing(head));
    if (form === 5) return withPrefix(explicit(5) ?? explicit(3) ?? past(head));
    return withPrefix(explicit(form) ?? head);
  }
  if (form === 2 && type === 1) return withPrefix(explicit(2) ?? plural(head));
  if (form === 9) return withPrefix(explicit(9) ?? adverb(head));
  return withPrefix(explicit(form) ?? head);
}

// ---------------------------------------------------------------------------
// Matching

/** Labels and words: & stands for any run of letters, ? for one letter. */
function wild(pattern, item, prefixOk) {
  const p = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/&/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${p}${prefixOk ? '' : '$'}`, 'i').test(item);
}

const OPS = new Set(['C', 'S', 'D', 'A', 'a']);

class Halt extends Error {}

// ---------------------------------------------------------------------------
// The machine

export class Inrac {
  /**
   * @param {object} files  map of file name (without .RAC) to the text of the file
   * @param {object} [options]
   * @param {string} [options.boot='IV']   first file to load
   * @param {string} [options.start='*1A'] first instruction
   * @param {number} [options.seed]        seed for repeatable replies
   * @param {number} [options.maxSteps=60000] steps allowed for one reply
   */
  constructor(files, options = {}) {
    this.files = {};
    for (const [name, text] of Object.entries(files)) this.files[name.toUpperCase().replace(/\.RAC$/, '')] = text;
    this.boot = (options.boot || 'IV').toUpperCase();
    this.start = options.start || '*1A';
    this.seed = options.seed ?? null;
    this.maxSteps = options.maxSteps ?? 60000;
    this.trace = !!options.trace;
    this.reset();
  }

  reset() {
    this.rng = this.seed == null ? Math.random : lcg(this.seed);
    this.code = [];
    this.vars = [];
    this.saved = {};
    this.cond = false;
    this.words = [''];
    this.F = 0;
    this.out = '';
    this.mods = { NO_SPACE: true };
    this.log = [];
    this.loaded = [];
    this.finished = false;
    this.load(this.boot);
    this.machine = this.run([this.start]);
    this.greetingText = this.advance();
  }

  greeting() { return this.greetingText; }

  /** Send one line of input; returns what Racter says before he next waits for input. */
  respond(text) {
    if (this.finished) {
      const bye = this.lastWords;
      this.reset();
      return [bye, this.greetingText].filter(Boolean).join(' ');
    }
    this.pendingInput = String(text ?? '').trim() || '.';
    return this.advance();
  }

  get lastTrace() { return { loaded: [...this.loaded], notes: this.log.slice(-20), vars: this.dumpVars() }; }

  dumpVars() {
    const o = {};
    this.vars.forEach((v, i) => { if (v && v.text) o[i] = v.text; });
    return o;
  }

  advance() {
    this.out = '';
    this.mods = { NO_SPACE: true };
    this.steps = 0;
    let said;
    try {
      const r = this.machine.next(this.pendingInput);
      if (r.done) { this.finished = true; said = tidy(this.out); this.lastWords = said; }
      else said = r.value;
    } catch (e) {
      if (!(e instanceof Halt)) throw e;
      this.note(`stopped: ${e.message}`);
      said = tidy(this.out);
      this.machine = this.run(['*15A']);
      this.machine.next();
    }
    return said;
  }

  note(msg) { this.log.push(msg); if (this.log.length > 200) this.log.shift(); }

  load(name) {
    const key = name.toUpperCase();
    const text = this.files[key];
    if (text == null) { this.note(`no data file ${key}`); return; }
    const { sections } = parseRac(text);
    for (const sec of sections) {
      sec.word = WORD_TYPES.has(sec.type) && sec.number !== sec.type;
      sec.entries = sec.word ? sec.lines.map((l) => parseEntry(l, sec.type)) : null;
      this.code[sec.number] = sec;
    }
    this.loaded.push(key);
  }

  // ----- variables -------------------------------------------------------

  get(n) { return this.vars[n] || { text: '' }; }
  text(n) { return this.get(n).text || ''; }
  set(n, value) {
    this.vars[n] = typeof value === 'string' ? { text: value } : value;
    if (n === 1) this.splitInput(this.vars[1].text, true);
  }

  splitInput(text, keepF) {
    const words = [''];
    for (const w of String(text).trim().split(/\s+/).filter(Boolean)) {
      const m = /^(.+?)([.,!?;:]+)$/.exec(w);
      if (m) { words.push(m[1]); for (const ch of m[2]) words.push(ch); } else words.push(w);
    }
    this.words = words;
    this.F = keepF ? Math.min(this.F, words.length) : 0;
  }

  // ----- choosing lines and words -----------------------------------------

  pick(list) { return list[Math.floor(this.rng() * list.length)]; }

  /** Resolve a reference like 11.2dog, 2.8(20)N or 5()2 into a section, form and pattern. */
  parseRef(ref) {
    const m = /^(\d+)(?:\.(\d+|\(\d+\)))?(.*)$/.exec(ref);
    if (!m) return null;
    let form;
    if (m[2]) form = m[2][0] === '(' ? this.get(Number(m[2].slice(1, -1))).form : Number(m[2]);
    let rest = m[3];
    let exact = false;
    const same = /^\(\)(\d+)(.*)$/.exec(rest);
    let pattern = '';
    if (same) {
      const v = this.get(Number(same[1]));
      pattern = v.label || (v.text || '').split(' ')[0] || '';
      exact = !!v.label && !same[2];
      rest = same[2];
    }
    pattern = this.fillPattern(rest, pattern);
    return { section: Number(m[1]), form, pattern, exact };
  }

  /** (N) in a label stands for one letter of the label of variable N: the letter at the
   *  place it fills. So *8(9)(13) with labels A3 and U1I gives A1. */
  fillPattern(text, start = '') {
    let out = start;
    const re = /\((\d+)\)|([^(]+|\()/g;
    let m;
    while ((m = re.exec(text))) {
      if (m[1]) {
        const v = this.get(Number(m[1]));
        const src = v.label || (v.text || '').toUpperCase();
        out += src.charAt(out.length) || src.charAt(0) || '';
      } else out += m[2];
    }
    return out;
  }

  /** Find the lines of a section whose label matches. Exact label first, then labels that start with it. */
  candidates(sec, pattern) {
    const out = [];
    if (!pattern) return sec.labels.map((_, i) => i);
    for (let i = 0; i < sec.labels.length; i++) if (sec.labels[i] === pattern) out.push(i);
    if (out.length) return out;
    for (let i = 0; i < sec.labels.length; i++) if (wild(pattern, sec.labels[i], true)) out.push(i);
    return out;
  }

  choose(ref, avoid) {
    const r = this.parseRef(ref);
    const sec = r && this.code[r.section];
    if (!sec) { this.note(`no section for *${ref}`); return null; }
    let list = r.exact ? sec.labels.map((l, i) => (l === r.pattern ? i : -1)).filter((i) => i >= 0) : [];
    if (!list.length) list = this.candidates(sec, r.pattern);
    for (const a of [].concat(avoid || [])) {
      const v = this.get(a);
      const narrowed = list.filter((i) => !(v.section === r.section && v.index === i) && this.wordOf(sec, i, r.form) !== v.text);
      if (narrowed.length) list = narrowed;
    }
    if (!list.length) { this.note(`no line ${ref}`); return null; }
    const index = this.pick(list);
    return { sec, index, form: r.form, label: sec.labels[index] };
  }

  wordOf(sec, index, form) {
    if (!sec.word) return sec.lines[index].join(' ');
    return inflect(sec.entries[index], sec.type, form, (a) => this.pick(a));
  }

  /** The value a choice gives: the word for word lists, the line of code otherwise. */
  valueOf(c) {
    if (!c) return { text: '' };
    if (c.sec.word) {
      const e = c.sec.entries[c.index];
      return { text: this.wordOf(c.sec, c.index, c.form), form: c.form, label: c.label, section: c.sec.number, index: c.index, entry: e, type: c.sec.type, gender: e.gender || (/^[MF]/.test(c.label) ? c.label[0] : '') };
    }
    return { text: c.sec.lines[c.index].join(' '), code: true, label: c.label, section: c.sec.number, index: c.index };
  }

  // ----- output -----------------------------------------------------------

  emit(token) {
    if (this.out.length > 4000) throw new Halt('too much output');
    let t = token;
    if (t === 'CR') { this.out += '\n'; this.mods = { NO_SPACE: true }; return; }
    if (t.startsWith('<') && t.length > 1) {
      this.mods.NO_SPACE = true;
      t = t.slice(1);
      if (OPS.has(t)) return this.op(t);
    } else if (/^[.?!:;,]/.test(t)) this.mods.NO_SPACE = true;
    let keepTight = false;
    if (t.length > 1 && t.endsWith('>')) { keepTight = true; t = t.slice(0, -1); }
    let s = '';
    if (this.mods.A || this.mods.a) {
      const an = /^[aeiou]/i.test(t) || /^(hour|honest|heir)/i.test(t);
      s += (this.mods.A ? (an ? 'An ' : 'A ') : (an ? 'an ' : 'a '));
    }
    if (this.mods.UP) t = t.charAt(0).toUpperCase() + t.slice(1);
    else if (this.mods.DOWN) t = t.charAt(0).toLowerCase() + t.slice(1);
    this.out += (this.mods.NO_SPACE ? '' : ' ') + s + t;
    this.mods = keepTight ? { NO_SPACE: true } : {};
  }

  op(t) {
    if (t === 'C' || t === 'S') this.mods.UP = true;
    else if (t === 'D') this.mods.DOWN = true;
    else if (t === 'A') this.mods.A = true;
    else if (t === 'a') this.mods.a = true;
  }

  emitText(text) {
    for (const w of String(text).split(/\s+/).filter(Boolean)) this.emit(w);
  }

  pronoun(v, n) {
    const g = v.gender;
    const table = { M: ['he', 'him', 'his'], F: ['she', 'her', 'her'] }[g] || ['it', 'it', 'its'];
    return table[(n - 1) % 3] || v.text;
  }

  // ----- tests ------------------------------------------------------------

  test(expr) {
    let invert = false;
    if (expr.startsWith('-:')) { invert = true; expr = expr.slice(2); }
    return this.evaluate(expr) !== invert;
  }

  range(dir, num) {
    const n = this.words.length;
    if (!dir) return { from: 0, to: n - 1, step: 1 };
    if (num !== '' && num != null) {
      const at = dir === '+' ? this.F + Number(num) : this.F - Number(num);
      return { from: at, to: at, step: 1 };
    }
    return dir === '+' ? { from: Math.min(this.F + 1, n), to: n - 1, step: 1 } : { from: Math.max(this.F - 1, 0), to: 0, step: -1 };
  }

  scan(dir, num, check) {
    const { from, to, step } = this.range(dir, num);
    for (let i = from; step > 0 ? i <= to : i >= to; i += step) {
      if (i < 0 || i >= this.words.length) continue;
      const r = check(this.words[i], i);
      if (r) { this.F = i; return true; }
    }
    return false;
  }

  evaluate(expr) {
    let m;
    if ((m = /^\*(\d+)([+-])?(\d*)$/.exec(expr))) {
      const sec = this.code[Number(m[1])];
      if (!sec) return false;
      let found = null;
      const ok = this.scan(m[2], m[3], (w, i) => {
        if (!w) return false;
        for (let k = 0; k < sec.lines.length; k++) {
          const line = sec.lines[k];
          for (let j = 0; j < line.length; j++) {
            const t = line[j];
            if (/^\d+$/.test(t) || !wild(t, w, false)) continue;
            let form;
            if (j > 0 && /^\d+$/.test(line[j - 1]) && !(line[j - 1] === '1' && sec.type !== 2)) form = Number(line[j - 1]);
            found = { label: sec.labels[k], section: sec.number, index: k, i, form, entry: sec.entries?.[k], type: sec.type, word: !!sec.word };
            return true;
          }
        }
        return false;
      });
      this.found = found;
      if (!ok) this.F = this.words.length;
      return ok;
    }
    if ((m = /^=(.*)=(.*)$/.exec(expr))) return this.fillPattern(m[1]).toUpperCase() === m[2].toUpperCase();
    if ((m = /^(\d+)=(.*)$/.exec(expr))) {
      const a = this.text(Number(m[1])).toLowerCase();
      const b = /^\d+$/.test(m[2]) ? this.text(Number(m[2])).toLowerCase() : m[2].replace(/,/g, ' ').trim().toLowerCase();
      return a === b;
    }
    if ((m = /^(CAP|PUNC|Q|ROOT)([+-])?(\d*)$/.exec(expr))) {
      const tests = { CAP: (w) => /^[A-Z]/.test(w), PUNC: (w) => /[.?!,;]$/.test(w), Q: (w) => w.includes('?'), ROOT: () => false };
      return this.scan(m[2], m[3], tests[m[1]]);
    }
    if (/=/.test(expr)) { this.note(`unknown test ?${expr}`); return false; }
    if ((m = /^(.*?)([+-])(\d*)$/.exec(expr)) && m[1]) {
      const items = m[1].split(',').map((x) => (x === 'Q' ? '?' : x)).filter(Boolean);
      return this.scan(m[2], m[3], (w) => items.some((x) => wild(x, w, false)));
    }
    const items = expr.split(',').map((x) => (x === 'Q' ? '?' : x)).filter(Boolean);
    return this.scan(null, null, (w) => !!w && items.some((x) => wild(x, w, false)));
  }

  // ----- assignment ---------------------------------------------------------

  assign(spec) {
    let m;
    if ((m = /^\$\$(\d+)$/.exec(spec))) {
      const v = this.get(Number(m[1]));
      this.set(Number(m[1]), { text: v.label || '', code: true });
      return;
    }
    if ((m = /^(\d+)((?:'\d+)+)\*(.+)$/.exec(spec))) {
      const avoid = m[2].split("'").filter(Boolean).map(Number);
      this.set(Number(m[1]), this.valueOf(this.choose(m[3], avoid)));
      return;
    }
    if ((m = /^(\d+)\*(.+)$/.exec(spec))) { this.set(Number(m[1]), this.valueOf(this.choose(m[2]))); return; }
    if ((m = /^(\d+)\.(\d+|\((\d+)\))$/.exec(spec))) {
      const n = Number(m[1]);
      const v = this.get(n);
      const form = m[3] ? this.get(Number(m[3])).form : Number(m[2]);
      if (v.entry) this.set(n, { ...v, form, text: inflect(v.entry, v.type, form, (a) => this.pick(a)) });
      return;
    }
    if (!(m = /^(\d+)=(.*)$/.exec(spec))) { this.note(`unknown set >${spec}`); return; }
    const n = Number(m[1]);
    const right = m[2];
    if (right === '') return this.set(n, { text: '' });
    if (right === 'F') {
      const f = this.found && this.found.i === this.F ? this.found : null;
      return this.set(n, { text: this.words[this.F] || '', input: true, label: f?.label, section: f?.section, index: f?.index, form: f?.form, entry: f?.entry, type: f?.type });
    }
    if (right === 'L') return this.set(n, { text: this.words.slice(1, this.F).join(' '), input: true });
    if (right === 'R') return this.set(n, { text: this.words.slice(this.F + 1).join(' '), input: true });
    if ((m = /^C,(\d+)$/.exec(right))) {
      const v = this.get(Number(m[1]));
      return this.set(n, { ...v, text: v.text ? v.text.charAt(0).toUpperCase() + v.text.slice(1) : '' });
    }
    if (/^\d+$/.test(right)) return this.set(n, { ...this.get(Number(right)) });
    // a list: numbers are variables, words are words, quotes are kept as they are,
    // a comma is a space and a semicolon joins with no space
    let value = '';
    let input = false;
    const parts = right.split('"');
    parts.forEach((piece, i) => {
      if (i % 2) { value += piece; return; }
      value += piece.replace(/\d+/g, (d) => { const v = this.get(Number(d)); if (v.input) input = true; return v.text || ''; })
        .replace(/,/g, ' ').replace(/;/g, '');
    });
    this.set(n, { text: value.replace(/\s+/g, ' ').trim(), input, code: !input });
  }

  // ----- running ------------------------------------------------------------

  *run(tokens) {
    yield* this.exec(null, -1, tokens, 0);
  }

  /** Run tokens. Returns 'return' when a * (return) was hit. */
  *exec(section, line, buffer, depth) {
    if (depth > 60) throw new Halt('calls nested too deep');
    let queue = [...buffer];
    while (queue.length) {
      if (++this.steps > this.maxSteps) throw new Halt('too many steps');
      let token = queue.shift();
      // conditions: a bare / or \ ends the line unless the flag is set (or clear)
      if (token === '/' || token === '\\') {
        if (this.cond !== (token === '/')) { if (section == null) return; queue = []; }
        continue;
      }
      if (token.length > 1 && (token[0] === '/' || token[0] === '\\')) {
        const want = token[0] === '/';
        if (this.cond !== want) continue;
        token = token.slice(1);
      }
      if (token === '??') {
        const said = tidy(this.out);
        const input = yield said;
        this.out = '';
        this.mods = { NO_SPACE: true };
        this.steps = 0;
        this.set(1, { text: input ?? '', input: true });
        this.splitInput(input ?? '', false);
        continue;
      }
      const c = token[0];
      if (c === '$' && /^\$\d/.test(token)) { yield* this.variable(token, depth); continue; }
      if (c === '!' && /^!\d/.test(token)) {
        const m = /^!(\d+)(?:'(\d+))?\*(.+)$/.exec(token);
        if (m) {
          const v = this.valueOf(this.choose(m[3], m[2] ? Number(m[2]) : 0));
          this.set(Number(m[1]), v);
          if (v.code) yield* this.exec(v.section, v.index, v.text.split(' '), depth + 1); else this.emitText(v.text);
        } else this.emit(token);
        continue;
      }
      if (c === ':') { this.special(token.slice(1)); continue; }
      if (c === '%' && token.length > 1) { this.load(token.slice(1)); continue; }
      if (c === '>' && token.length > 1) { this.assign(token.slice(1)); continue; }
      if (c === '?' && token.length > 1) {
        // a few lines in the original files lack a space after a test, as in ?PUNC/>1=L
        const k = token.slice(2).search(/[/\\][>*#$?:%]/);
        if (k >= 0) { queue.unshift(token.slice(k + 2)); token = token.slice(0, k + 2); }
        this.cond = this.test(token.slice(1));
        continue;
      }
      if (c === '*') {
        if (token === '*') return 'return';
        if (!/^\*\d/.test(token)) { this.emit(token.slice(1).replace(/[A-Z]+$/, '') || token); continue; }
        const ch = this.choose(token.slice(1));
        if (!ch) continue;
        if (ch.sec.word) { this.emitText(this.valueOf(ch).text); continue; }
        yield* this.exec(ch.sec.number, ch.index, ch.sec.lines[ch.index], depth + 1);
        continue;
      }
      if (c === '#') {
        if (token === '#') {
          if (section == null) return;
          line += 1;
          const sec = this.code[section];
          if (!sec || line >= sec.lines.length) return;
          queue = [...sec.lines[line]];
        } else if (token === '##') {
          if (section == null) return;
          queue = [...this.code[section].lines[line]];
        } else if (token === '#RND') {
          queue = queue.length ? [this.pick(queue)] : [];
        } else if (token.startsWith('#*')) {
          const ch = this.choose(token.slice(2));
          if (!ch) return;
          if (ch.sec.word) { this.emitText(this.valueOf(ch).text); return; }
          section = ch.sec.number; line = ch.index; queue = [...ch.sec.lines[line]];
        } else this.emit(token);
        continue;
      }
      if (OPS.has(token)) { this.op(token); continue; }
      this.emit(token);
    }
  }

  *variable(token, depth) {
    const m = /^\$(\d+)(?:([./])(\d+))?(.*)$/.exec(token);
    const v = this.get(Number(m[1]));
    let text = v.text || '';
    if (m[2] === '.' && v.entry) text = inflect(v.entry, v.type, Number(m[3]), (a) => this.pick(a));
    else if (m[2] === '/') text = this.pronoun(v, Number(m[3]));
    else if (m[2] === '.' && v.label && v.section != null && this.code[v.section]?.word) text = this.wordOf(this.code[v.section], v.index, Number(m[3]));
    if (v.code && !m[2] && !v.entry) {
      yield* this.exec(null, -1, text.split(' ').filter(Boolean), depth + 1);
      if (m[4]) this.emit(`<${m[4]}`);
      return;
    }
    if (text) this.emitText(text + m[4]); else if (m[4] && m[4] !== '-') this.emit(m[4]);
  }

  special(t) {
    let m;
    if (t === 'ZAP') { this.vars.length = Math.min(this.vars.length, 10); return; }
    if (t === 'ZEROC') { this.vars = []; return; }
    if ((m = /^LOAD(.+)$/.exec(t))) {
      const saved = this.saved[m[1]];
      if (saved) saved.forEach((v, i) => { if (v) this.vars[i] = { ...v }; });
      return;
    }
    if ((m = /^PUT(.+)$/.exec(t))) { this.saved[m[1]] = this.vars.map((v) => (v ? { ...v } : v)); return; }
    if (/^F/.test(t)) {
      const n = this.words.length;
      if ((m = /^F=(\d+)$/.exec(t))) this.F = Number(m[1]);
      else if (t === 'F=E') this.F = n - 1;
      else if (t === 'F=E+1') this.F = n;
      else if ((m = /^F\+(\d+)$/.exec(t))) this.F += Number(m[1]);
      else if ((m = /^F-(\d+)$/.exec(t))) this.F -= Number(m[1]);
      this.F = Math.max(0, Math.min(this.F, n));
      return;
    }
    // :OUT (log file), :TALK, :SCREEN, :T and :D have no use here
  }
}

function tidy(s) {
  return String(s).replace(/([!?])\s*\./g, '$1').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\s+([.,!?;:])(?=\s|$)/g, '$1').trim();
}

function lcg(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return s / 4294967296;
  };
}

export function createInrac(files, options) { return new Inrac(files, options); }
