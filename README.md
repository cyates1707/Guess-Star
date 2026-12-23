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

- **Modes:** Solo, or Play with a Friend (2 players alternate on one screen; 10 rounds each).
- **Categories:** Movies, TV Shows, Songs, Mixed.
- **Controls:** arrow keys / TV remote D-pad to move, Enter / OK to select. Touch and mouse also work.
- **Guessing:** type, or just say it. Where the browser supports speech recognition (Chrome, Edge, Safari) the mic is on by default and listens all round.
  Only speech that contains the right title scores ("my answer is Frozen" works); other talk is ignored with no penalty.
  The 🎤 button turns the mic off or on, and the choice is remembered.
  Matching ignores case, punctuation, a leading "The" and accents, accepts alternate titles, and allows about 1 wrong letter in 4
  (`TYPO_RATIO` in `src/lib/match.js`).
- **Scoring:** correct = 100 + up to 100 speed bonus (scaled by time left). Each wrong typed guess −10. Pass or time-out = 0.
- **Timer:** 15s default; change in Settings (10–60s).
- **Sound:** game-show effects generated in the browser (no audio files) and an announcer using the browser's built-in voice. Both can be turned off in Settings.

## Content

- `src/data/movies.json`, `tv.json`, `songs.json`: 25 titles each with `answer`, `alternates`, `year`, `emoji`, `clue` (and `artist` for songs).
- Clue images: drop a file at the `clue` path under `public/` (e.g. `public/clues/movies/jaws.jpg`). `.jpg`, `.png`, `.webp`, `.jpeg` all work. It replaces the emoji placeholder automatically.

## Deploy

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`.
One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The public site asks for a passcode (capitals and spaces ignored) and remembers it per browser.
It only keeps casual visitors out: the check runs in the browser. Change it in `src/components/Gate.jsx`. Don't write the passcode in this public repo.
`npm run dev` skips the passcode.
