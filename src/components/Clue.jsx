import { useMemo, useState } from 'react';

const EXTENSIONS = ['.jpg', '.png', '.webp', '.jpeg'];
const missing = new Set(); // image paths already known not to exist

function imageCandidates(path) {
  const base = path.replace(/\.[a-z0-9]+$/i, '');
  return [...new Set([path, ...EXTENSIONS.map((ext) => base + ext)])].filter((p) => !missing.has(p));
}

function splitEmoji(text) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    return [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  }
  return [text];
}

// Shows public/<item.clue> (any of .jpg/.png/.webp/.jpeg) if the file exists,
// otherwise the emoji placeholder. Mount with key={item.id}.
export default function Clue({ item }) {
  const candidates = useMemo(() => imageCandidates(item.clue), [item.clue]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const src = candidates[index];

  return (
    <div className="clue">
      {!loaded && (
        <div className="clue-emoji" role="img" aria-label="Emoji clue">
          {splitEmoji(item.emoji).map((e, i) => (
            <span key={i} style={{ animationDelay: `${i * 120}ms` }}>{e}</span>
          ))}
        </div>
      )}
      {src && (
        <img
          key={src}
          className={loaded ? 'clue-img show' : 'clue-img'}
          src={import.meta.env.BASE_URL + src}
          alt="Clue"
          onLoad={() => setLoaded(true)}
          onError={() => {
            missing.add(src);
            setIndex((i) => i + 1);
          }}
        />
      )}
    </div>
  );
}
