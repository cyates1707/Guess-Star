// Forgiving answer matching: case, accents, punctuation, leading articles,
// number words, subtitles and small typos are all tolerated.

const NUMBER_WORDS = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
};

export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '')
    .split(' ')
    .map((w) => NUMBER_WORDS[w] ?? w)
    .join(' ');
}

const compact = (text) => normalize(text).replace(/ /g, '');

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[b.length];
}

// Allowed edits grow with title length; very short titles must be exact.
function tolerance(len) {
  if (len <= 3) return 0;
  if (len <= 6) return 1;
  if (len <= 12) return 2;
  return 3;
}

export function candidatesFor(item) {
  const list = [item.answer, ...(item.alternates ?? [])];
  // Accept the part before a subtitle ("Pirates of the Caribbean: ...")
  // or a parenthetical ("Single Ladies (Put a Ring on It)").
  for (const title of [...list]) {
    const main = title.split(/[:(]/)[0];
    if (main && main !== title) list.push(main);
  }
  return [...new Set(list.map(compact).filter(Boolean))];
}

export function isMatch(guess, item) {
  const g = compact(guess);
  if (!g) return false;
  return candidatesFor(item).some((c) => g === c || levenshtein(g, c) <= tolerance(c.length));
}
