import movies from '../data/movies.json';
import tv from '../data/tv.json';
import songs from '../data/songs.json';

export const CATEGORIES = [
  { id: 'movies', label: 'Movies', icon: '🎬', items: movies },
  { id: 'tv', label: 'TV Shows', icon: '📺', items: tv },
  { id: 'songs', label: 'Songs', icon: '🎵', items: songs },
  { id: 'mixed', label: 'Mixed', icon: '🎲' },
];

export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Clue image files found at build time (see vite.config.js).
const CLUE_FILES = new Set(
  (typeof __CLUE_FILES__ !== 'undefined' ? __CLUE_FILES__ : []).map((f) => f.replace(/\.[a-z]+$/i, '').toLowerCase()),
);
export const hasImage = (item) => CLUE_FILES.has(item.clue.replace(/\.[a-z]+$/i, '').toLowerCase());

// Returns `count` unique clues, each tagged with its category.
// Titles with a real image come first; emoji-only titles fill the rest.
export function buildDeck(categoryId, count, { preferImages = true } = {}) {
  const pools = CATEGORIES.filter((c) => c.items && (categoryId === 'mixed' || c.id === categoryId));
  const all = pools.flatMap((c) => c.items.map((item) => ({ ...item, category: c.id })));
  if (!preferImages) return shuffle(all).slice(0, count);
  const withImage = shuffle(all.filter(hasImage));
  const emojiOnly = shuffle(all.filter((item) => !hasImage(item)));
  return [...withImage, ...emojiOnly].slice(0, count);
}
