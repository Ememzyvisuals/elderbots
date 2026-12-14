// The ELIZA algorithm, ported from the description in Weizenbaum's 1966 CACM
// paper and the original MAD-SLIP source found in his MIT archive in 2021.
// Details the paper leaves out (the HASH that picks a MEMORY transformation,
// the LIMIT counter that decides when a memory is recalled, BUT as a clause
// delimiter, the built-in "no match" messages) follow the original code, as
// decoded by Anthony Hay's CC0 reconstruction (github.com/anthay/ELIZA).

import { parseScript, NONE } from './script.js';
import { hashWord } from './hash.js';
import { formatText } from './format.js';

// Messages hard-coded in Weizenbaum's ELIZA, picked by the LIMIT counter.
export const NOMATCH_1966 = ['PLEASE CONTINUE', 'HMMM', 'GO ON , PLEASE', 'I SEE'];

const DEFAULTS = {
  delimiters: [',', '.', 'BUT'], // clause delimiters; one-character ones also split words
  stripChars: '', // characters removed from input before anything else
  nomatch: NOMATCH_1966,
  useNomatch: true, // on a script error use the built-in messages, as JW did
  newkeyFailUsesNone: true, // NEWKEY with an empty keystack falls back to NONE
  transformationLimit: 500, // guard against scripts that link in a loop
  format: 'teletype', // 'teletype' = 1966 upper case; 'sentence' = modern sentence case
  properNouns: [], // words to keep capitalised in 'sentence' format, e.g. Lagos
  properTags: [], // DLIST tags whose members are proper nouns, e.g. ['PERSON', 'PLACE']
};

// Modern keyboards type characters the 1966 Teletype never had. Map them the
// way Anthony Hay's reference does: ? and ! end a clause like a full stop,
// colons, semicolons and long dashes act as commas, fancy quotes go away.
const INPUT_MAP = {
  '\u2019': "'", '\u02bc': "'",
  '\u2018': ' ', '`': ' ', '"': ' ', '\u00ab': ' ', '\u00bb': ' ', '\u201a': ' ', '\u201b': ' ',
  '\u201c': ' ', '\u201d': ' ', '\u201e': ' ', '\u201f': ' ', '\u2039': ' ', '\u203a': ' ',
  '!': '.', '?': '.', '\u00a1': ' ', '\u00bf': ' ',
  ':': ',', ';': ',', '\u2013': ',', '\u2014': ',',
  '\u00df': 'SS', '\ufb00': 'FF', '\ufb01': 'FI', '\ufb02': 'FL', '\ufb03': 'FFI', '\ufb04': 'FFL', '\ufb05': 'ST', '\ufb06': 'ST',
};

export function normalizeInput(text) {
  let out = '';
  for (const ch of String(text)) out += INPUT_MAP[ch] ?? ch.toUpperCase();
  return out;
}

function splitInput(text, punctuation) {
  const out = [];
  let word = '';
  for (const ch of text) {
    if (ch === ' ' || ch === '\t' || ch === '\n' || punctuation.includes(ch)) {
      if (word) { out.push(word); word = ''; }
      if (ch !== ' ' && ch !== '\t' && ch !== '\n') out.push(ch);
    } else word += ch;
  }
  if (word) out.push(word);
  return out;
}

function inList(word, group, tags) {
  // group is "(*SAD HAPPY)", "(* WANT NEED)" or "(/FAMILY NOUN)"
  let body = group.slice(1, -1).trim();
  if (body[0] === '*') {
    return body.slice(1).split(/\s+/).filter(Boolean).includes(word);
  }
  if (body[0] === '/') {
    for (const tag of body.slice(1).split(/\s+/).filter(Boolean)) {
      const members = tags.get(tag);
      if (members && members.includes(word)) return true;
    }
  }
  return false;
}

// Match words against a decomposition pattern. 0 matches any number of words
// (as few as possible), n matches exactly n words, anything else matches one
// word. Returns the list of matched parts, or null.
export function match(pattern, words, tags, pi = 0, wi = 0) {
  if (pi === pattern.length) return wi === words.length ? [] : null;
  const pat = pattern[pi];
  if (/^\d+$/.test(pat)) {
    const n = Number(pat);
    if (n === 0) {
      for (let end = wi; end <= words.length; end++) {
        const rest = match(pattern, words, tags, pi + 1, end);
        if (rest) return [words.slice(wi, end).join(' '), ...rest];
      }
      return null;
    }
    if (words.length - wi < n) return null;
    const rest = match(pattern, words, tags, pi + 1, wi + n);
    return rest ? [words.slice(wi, wi + n).join(' '), ...rest] : null;
  }
  if (wi === words.length) return null;
  const w = words[wi];
  if (pat[0] === '(') { if (!inList(w, pat, tags)) return null; }
  else if (pat !== w) return null;
  const rest = match(pattern, words, tags, pi + 1, wi + 1);
  return rest ? [w, ...rest] : null;
}

export function reassemble(rule, parts) {
  const out = [];
  for (const r of rule) {
    if (/^\d+$/.test(r)) {
      const n = Number(r);
      if (n === 0 || n > parts.length) out.push('HMMM');
      else out.push(...parts[n - 1].split(' ').filter(Boolean));
    } else out.push(r);
  }
  return out;
}

export class Eliza {
  constructor(script, options = {}) {
    this.script = typeof script === 'string' ? parseScript(script) : script;
    this.options = { ...DEFAULTS, ...options };
    this.delimiters = this.options.delimiters.map((d) => d.toUpperCase());
    this.punctuation = this.delimiters.filter((d) => d.length === 1).join('');
    // members of proper-noun tags join the proper noun list, so adding a name
    // to a script is enough for it to be capitalised in replies
    const fromTags = [];
    for (const tag of this.options.properTags) {
      for (const w of this.script.tags.get(tag) || []) {
        fromTags.push(w.toLowerCase().replace(/(^|-)(\p{Ll})/gu, (m, a, c) => a + c.toUpperCase()));
      }
    }
    this.formatOptions = { ...this.options, properNouns: [...this.options.properNouns, ...fromTags] };
    this.reset();
  }

  // forget the conversation: memories, the LIMIT counter and rule rotation
  reset() {
    this.limit = 1;
    this.memories = [];
    this.next = new Map(); // transform -> index of the next reassembly to use
    this.lastTrace = [];
  }

  format(words) {
    const text = Array.isArray(words) ? words.join(' ') : words;
    return formatText(text, this.formatOptions);
  }

  greeting() {
    return this.format(this.script.greeting);
  }

  respond(input) {
    const trace = (this.lastTrace = []);
    const o = this.options;
    let text = String(input);
    if (o.stripChars) for (const c of o.stripChars) text = text.split(c).join(' ');
    let words = splitInput(normalizeInput(text), this.punctuation);

    // JW's "certain counting mechanism": LIMIT cycles 1, 2, 3, 4
    this.limit = (this.limit % 4) + 1;
    const nomatch = () => this.format(o.nomatch[this.limit - 1]);

    // scan for keywords, keep the first clause that has one, substitute words
    const keystack = [];
    let topRank = 0;
    for (let i = 0; i < words.length; ) {
      const w = words[i];
      if (this.delimiters.includes(w)) {
        if (!keystack.length) { words = words.slice(i + 1); i = 0; continue; }
        words = words.slice(0, i);
        break;
      }
      const rule = this.script.rules.get(w);
      if (rule) {
        if (rule.transforms.length || rule.link) {
          if (rule.precedence > topRank) { keystack.unshift(w); topRank = rule.precedence; }
          else keystack.push(w);
        }
        if (rule.substitute) words[i] = rule.substitute;
      }
      i++;
    }
    trace.push(`words: ${words.join(' ')}`, `keystack: ${keystack.join(' ') || '(empty)'}`);

    // no keyword: recall a memory, but only when LIMIT is 4
    if (!keystack.length && this.limit === 4 && this.memories.length) {
      trace.push('recalling a memory');
      return this.format(this.memories.shift());
    }

    let count = 0;
    while (keystack.length) {
      const key = keystack.shift();
      const rule = this.script.rules.get(key);
      if (!rule) { if (o.useNomatch) return nomatch(); break; }
      if (o.transformationLimit && count++ > o.transformationLimit) return '--transformation limit reached--';
      this.makeMemory(key, words);
      trace.push(`keyword: ${key}`);

      const result = this.transform(rule, words);
      if (result.done) return this.format(result.words);
      if (result.fail) { if (o.useNomatch) return nomatch(); break; }
      if (result.pre) words = result.pre;
      if (result.link) { keystack.unshift(result.link); continue; }
      // NEWKEY
      if (!keystack.length) {
        if (!o.newkeyFailUsesNone && o.useNomatch) return nomatch();
        break;
      }
    }

    // last resort: NONE always answers
    const none = this.transform(this.script.rules.get(NONE), words);
    trace.push('keyword: NONE');
    return none.done ? this.format(none.words) : nomatch();
  }

  transform(rule, words) {
    for (const t of rule.transforms) {
      const parts = match(t.decomposition, words, this.script.tags);
      if (!parts) continue;
      const i = this.next.get(t) || 0;
      this.next.set(t, (i + 1) % t.reassemblies.length);
      const ra = t.reassemblies[i];
      this.lastTrace.push(`decomposition: (${t.decomposition.join(' ')})`);
      if (ra.newkey) return { newkey: true };
      if (ra.pre) return { pre: reassemble(ra.pre, parts), link: ra.link };
      if (ra.link) return { link: ra.link };
      return { done: true, words: reassemble(ra.words, parts) };
    }
    if (rule.link) return { link: rule.link };
    return { fail: true };
  }

  makeMemory(key, words) {
    const mem = this.script.memory;
    if (key !== mem.keyword || !words.length) return;
    // JW's paper says "at random"; his code uses HASH of the last input word
    const t = mem.transforms[hashWord(words[words.length - 1], 2)];
    const parts = match(t.decomposition, words, this.script.tags);
    if (parts) this.memories.push(reassemble(t.reassembly, parts).join(' '));
  }
}

export function createBot(script, options) {
  return new Eliza(script, options);
}
