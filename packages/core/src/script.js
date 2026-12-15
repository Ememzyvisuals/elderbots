// Reader for the 1966 ELIZA script format, as printed in the appendix of
// Weizenbaum's January 1966 CACM paper. A script is plain data: a greeting
// list, then one S-expression rule per keyword, a MEMORY rule and a NONE rule.
//
// Format summary (see packages/brains/README.md for a friendlier guide):
//   (GREETING WORDS)
//   START
//   (KEYWORD [= SUBSTITUTE] [PRECEDENCE] [DLIST(/TAG ...)]
//       ((DECOMPOSITION) (REASSEMBLY) (REASSEMBLY) ...)
//       ...
//       [(=OTHERKEYWORD)])
//   (MEMORY KEYWORD (DECOMP = REASSEMBLY) x4)
//   (NONE ((0) (REASSEMBLY) ...))
//
// Words are upper-cased on reading, so scripts may be written in any case.

export const NONE = '__NONE__';

function tokenize(text) {
  const tokens = [];
  let line = 1;
  let i = 0;
  const ws = (c) => c <= ' ' || c === '\x7f';
  while (i < text.length) {
    const c = text[i];
    if (c === '\n') { line++; i++; continue; }
    if (ws(c)) { i++; continue; }
    if (c === ';') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '(') { tokens.push({ t: 'open', line }); i++; continue; }
    if (c === ')') { tokens.push({ t: 'close', line }); i++; continue; }
    if (c === '=') { tokens.push({ t: 'sym', v: '=', line }); i++; continue; }
    if (c >= '0' && c <= '9') {
      let v = '';
      while (i < text.length && text[i] >= '0' && text[i] <= '9') v += text[i++];
      tokens.push({ t: 'num', v, line });
      continue;
    }
    let v = '';
    while (i < text.length) {
      const d = text[i];
      if (d === '(' || d === ')' || d === ';' || d === '=' || ws(d)) break;
      v += d;
      i++;
    }
    tokens.push({ t: 'sym', v: v.toUpperCase(), line });
  }
  tokens.push({ t: 'eof', line });
  return tokens;
}

class Reader {
  constructor(text) {
    this.toks = tokenize(text);
    this.p = 0;
  }
  peek() { return this.toks[this.p]; }
  next() { return this.toks[this.p++]; }
  err(msg) { return new Error(`Script error near line ${this.peek().line}: ${msg}`); }
  expect(t) {
    const tok = this.next();
    if (tok.t !== t) throw this.err(`expected ${t === 'open' ? "'('" : "')'"}`);
    return tok;
  }

  // read "( a b (c d) )" into ["A", "B", "(C D)"]; sublists become one string
  list(prior = true) {
    if (prior) this.expect('open');
    const out = [];
    for (let tok = this.next(); tok.t !== 'close'; tok = this.next()) {
      if (tok.t === 'sym' || tok.t === 'num') out.push(tok.v);
      else if (tok.t === 'open') {
        const sub = [];
        for (let s = this.next(); s.t !== 'close'; s = this.next()) {
          if (s.t !== 'sym' && s.t !== 'num') throw this.err('expected a word inside a word list');
          sub.push(s.v);
        }
        out.push('(' + sub.join(' ') + ')');
      } else throw this.err("expected ')'");
    }
    return out;
  }
}

function checkIndexes(decomp, reassembly, where) {
  for (const w of reassembly) {
    if (/^\d+$/.test(w)) {
      const n = Number(w);
      if (n < 1 || n > decomp.length) {
        throw new Error(`Script error in ${where}: reassembly index ${n} is out of range for (${decomp.join(' ')})`);
      }
    }
  }
}

function readReassembly(r, keyword, refs) {
  r.expect('open');
  const tok = r.peek();
  if (tok.t === 'sym' && tok.v === 'PRE') {
    r.next();
    const rebuild = r.list();
    const ref = r.list();
    if (ref.length !== 2 || ref[0] !== '=') throw r.err('expected (=KEYWORD) in PRE rule');
    refs.push({ keyword, ref: ref[1] });
    r.expect('close');
    return { pre: rebuild, link: ref[1] };
  }
  const words = r.list(false);
  if (words.length === 1 && words[0] === 'NEWKEY') return { newkey: true };
  if (words.length && words[0] === '=') {
    if (words.length !== 2) throw r.err('expected a keyword after =');
    refs.push({ keyword, ref: words[1] });
    return { link: words[1] };
  }
  return { words };
}

function readKeywordRule(r, script, refs) {
  const tok = r.next();
  if (tok.t !== 'sym') throw r.err('expected a keyword');
  const keyword = tok.v === 'NONE' ? NONE : tok.v;
  if (script.rules.has(keyword)) throw r.err(`keyword ${tok.v} is defined twice`);
  const rule = { keyword, substitute: '', precedence: 0, tags: [], link: '', transforms: [] };
  if (r.peek().t === 'close') throw r.err(`keyword ${tok.v} has no body`);
  for (let t = r.next(); t.t !== 'close'; t = r.next()) {
    if (t.t === 'sym' && t.v === '=') {
      const s = r.next();
      if (s.t !== 'sym') throw r.err('expected a substitute word after =');
      rule.substitute = s.v;
    } else if (t.t === 'num') {
      rule.precedence = Number(t.v);
    } else if (t.t === 'sym' && t.v === 'DLIST') {
      rule.tags = r.list();
    } else if (t.t === 'open') {
      const p = r.peek();
      if (p.t === 'sym' && p.v === '=') {
        r.next();
        const k = r.next();
        if (k.t !== 'sym') throw r.err('expected a keyword after =');
        rule.link = k.v;
        refs.push({ keyword, ref: k.v });
        r.expect('close');
      } else {
        const decomposition = r.list();
        if (!decomposition.length) throw r.err('a decomposition pattern cannot be empty');
        const reassemblies = [];
        do {
          const ra = readReassembly(r, keyword, refs);
          if (ra.words) checkIndexes(decomposition, ra.words, tok.v);
          if (ra.pre) checkIndexes(decomposition, ra.pre, tok.v);
          reassemblies.push(ra);
        } while (r.peek().t === 'open');
        r.expect('close');
        rule.transforms.push({ decomposition, reassemblies });
      }
    } else throw r.err(`malformed rule for ${tok.v}`);
  }
  script.rules.set(keyword, rule);
}

function readMemoryRule(r, script) {
  r.next(); // MEMORY
  if (script.memory) throw r.err('only one MEMORY rule is allowed');
  const k = r.next();
  if (k.t !== 'sym') throw r.err('expected a keyword after MEMORY');
  const memory = { keyword: k.v, transforms: [] };
  for (let i = 0; i < 4; i++) {
    r.expect('open');
    const decomposition = [];
    let t;
    for (t = r.next(); !(t.t === 'sym' && t.v === '=') && t.t !== 'eof'; t = r.next()) decomposition.push(t.v);
    if (t.t === 'eof' || !decomposition.length) throw r.err('expected (decomposition = reassembly) in MEMORY rule');
    const reassembly = [];
    for (t = r.next(); t.t !== 'close' && t.t !== 'eof'; t = r.next()) reassembly.push(t.v);
    if (!reassembly.length) throw r.err('empty reassembly in MEMORY rule');
    checkIndexes(decomposition, reassembly, 'MEMORY');
    memory.transforms.push({ decomposition, reassembly });
  }
  r.expect('close');
  script.memory = memory;
}

export function parseScript(text) {
  const r = new Reader(text);
  const script = { greeting: r.list(), rules: new Map(), memory: null };
  if (r.peek().t === 'sym' && r.peek().v === 'START') r.next();
  const refs = [];
  for (;;) {
    const tok = r.next();
    if (tok.t === 'eof') break;
    if (tok.t !== 'open') throw r.err("expected '('");
    const p = r.peek();
    if (p.t === 'close') { r.next(); continue; } // the closing "()" of a script
    if (p.t !== 'sym') throw r.err('expected a keyword, MEMORY or NONE');
    if (p.v === 'MEMORY') readMemoryRule(r, script);
    else readKeywordRule(r, script, refs);
  }
  if (!script.rules.has(NONE)) throw new Error('Script error: no NONE rule (CACM 1966, page 41)');
  if (!script.memory) throw new Error('Script error: no MEMORY rule (CACM 1966, page 41)');
  if (!script.rules.has(script.memory.keyword)) {
    throw new Error(`Script error: MEMORY keyword ${script.memory.keyword} must also be a keyword rule`);
  }
  for (const { keyword, ref } of refs) {
    const target = script.rules.get(ref);
    if (!target) throw new Error(`Script error in ${keyword}: =${ref} points to a keyword that does not exist`);
    if (!target.transforms.length && !target.link) {
      throw new Error(`Script error in ${keyword}: =${ref} has no transformation rules`);
    }
  }
  // tags: DLIST(/FAMILY) on MOTHER means MOTHER belongs to tag FAMILY
  script.tags = new Map();
  for (const rule of script.rules.values()) {
    for (let t of rule.tags) {
      if (t === '/') continue;
      if (t.length > 1 && t[0] === '/') t = t.slice(1);
      if (!script.tags.has(t)) script.tags.set(t, []);
      script.tags.get(t).push(rule.keyword);
    }
  }
  return script;
}
