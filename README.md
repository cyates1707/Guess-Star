# Guesstar

Social guessing game: name the movie, TV show or song from a clue image. Static React + Vite site, no backend.

## Run

```bash
npm install
npm run dev      # local dev server
npm test         # answer-matching and scoring tests
npm run build    # static site in dist/
```

## Play

- **Modes:** Solo, or Head-to-Head (2 players alternate on one screen; 10 rounds each).
- **Categories:** Movies, TV Shows, Songs, Mixed.
- **Controls:** arrow keys / TV remote D-pad to move, Enter / OK to select. Touch and mouse also work.
- **Guessing:** type, or tap 🎤 Speak where the browser supports speech recognition (Chrome, Edge, Safari).
  Matching ignores case, punctuation, a leading "The", accents and small typos, and accepts alternate titles.
- **Scoring:** correct = 100 + up to 100 speed bonus (scaled by time left). Each wrong guess −10. Pass or time-out = 0.
- **Timer:** 15s default; change in Settings (10–60s).

## Content

- `src/data/movies.json`, `tv.json`, `songs.json`: 25 titles each with `answer`, `alternates`, `year`, `emoji`, `clue` (and `artist` for songs).
- Clue images: drop a file at the `clue` path under `public/` (e.g. `public/clues/movies/jaws.jpg`). `.jpg`, `.png`, `.webp`, `.jpeg` all work. It replaces the emoji placeholder automatically.

## Deploy

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`.
One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
