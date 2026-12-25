import { normalize, levenshtein } from './match.js';

const same = (a, b) => a === b || (b.length >= 4 && levenshtein(a, b) <= 1);

// True if the prompt contains the title (or an alternate title) as consecutive
// words, so players can't just type the answer. Titles of 3 letters or fewer
// ("Up") are not checked, because they appear in ordinary sentences.
export function mentionsTitle(prompt, item) {
  const words = normalize(prompt).split(' ').filter(Boolean);
  const titles = [item.answer, ...(item.alternates ?? [])];
  for (const title of titles.flatMap((t) => [t, t.split(/[:(]/)[0]])) {
    const tw = normalize(title).split(' ').filter(Boolean);
    if (!tw.length || tw.join('').length <= 3) continue;
    for (let i = 0; i + tw.length <= words.length; i++) {
      if (tw.every((w, j) => same(words[i + j], w))) return true;
    }
  }
  return false;
}
