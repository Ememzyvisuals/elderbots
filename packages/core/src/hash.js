// The SLIP HASH function used by ELIZA to choose a MEMORY transformation.
// The IBM 7094 stored six 6-bit Hollerith (BCD) characters in a 36-bit word.
// HASH squares the low 35 bits and keeps the middle n bits (mid-square hash).

const BCD = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', null, '=', "'", null, null, null,
  '+', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', null, '.', ')', null, null, null,
  '-', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', null, '$', '*', null, null, null,
  ' ', '/', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', null, ',', '(', null, null, null,
];
const HOLLERITH = new Map();
BCD.forEach((c, i) => { if (c) HOLLERITH.set(c, i); });

// The last (up to) six characters chunk of a word, as a 36-bit BCD number.
export function lastChunkAsBcd(word) {
  const chars = [...word];
  let result = 0n;
  let count = 0;
  const append = (c) => {
    const code = HOLLERITH.has(c) ? HOLLERITH.get(c) : c.codePointAt(0) & 0x3f;
    result = (result << 6n) | BigInt(code);
  };
  if (chars.length) {
    for (let i = Math.floor((chars.length - 1) / 6) * 6; i < chars.length; i++, count++) append(chars[i]);
  }
  while (count++ < 6) append(' ');
  return result;
}

export function hash(d, n) {
  d &= 0x7ffffffffn; // low 35 bits; the top bit was the sign
  d = (d * d) & 0xffffffffffffffffn; // the C++ reference keeps 64 bits
  d >>= BigInt(35 - Math.floor(n / 2));
  return Number(d & ((1n << BigInt(n)) - 1n));
}

export function hashWord(word, n) {
  return hash(lastChunkAsBcd(word), n);
}
