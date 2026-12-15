// Output styles. 'teletype' keeps ELIZA's 1966 upper-case words exactly.
// 'sentence' turns them into modern sentence case for chat apps and games.

export function formatText(text, options = {}) {
  if (options.format !== 'sentence') return text;
  let s = text.toLowerCase();
  // tidy spacing around punctuation that scripts write as separate words
  s = s.replace(/\s+([?!.,;:])/g, '$1').replace(/\s+/g, ' ').trim();
  // the word "I" and its contractions
  s = s.replace(/\bi\b(?!-)/g, 'I');
  // proper nouns from the brain's own list
  for (const noun of options.properNouns || []) {
    const re = new RegExp(`(^|[^\\p{L}'])(${escapeRe(noun.toLowerCase())})(?=$|[^\\p{L}])`, 'gu');
    s = s.replace(re, (m, pre) => pre + noun);
  }
  // capital letter at the start of each sentence
  s = s.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (m, pre, c) => pre + c.toUpperCase());
  return s;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
