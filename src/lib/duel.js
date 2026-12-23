// Prompt Challenge rules. One player (the giver) sees a secret title and has
// 30 seconds to describe it for an AI image generator. The other player
// (the guesser) sees the picture and guesses. Roles swap every round.
// Pure functions only, so the same logic runs on one phone or two.

export const DUEL_ROUNDS = 6;
export const PROMPT_SECONDS = 30;
export const GIVER_BONUS = 50;

export const giverOf = (s) => s.round % 2;
export const guesserOf = (s) => 1 - giverOf(s);

export function newDuel(names, deck) {
  return {
    players: names.map((name) => ({ name, score: 0, correct: 0 })),
    deck,
    total: deck.length,
    round: 0,
    phase: 'give', // give -> making -> guess -> reveal -> (next round | final)
    prompt: '',
    imageUrl: '',
    error: '',
    attempt: 0,
    result: null,
  };
}

function finish(s, result) {
  const giver = giverOf(s);
  const giverPoints = result.correct ? GIVER_BONUS : 0;
  const players = s.players.map((p, i) => {
    if (i === 1 - giver) return { ...p, score: p.score + (result.points ?? 0), correct: p.correct + (result.correct ? 1 : 0) };
    if (i === giver) return { ...p, score: p.score + giverPoints };
    return p;
  });
  return { ...s, players, phase: 'reveal', result: { ...result, giverPoints } };
}

// Actions carry the round they were made in, so late or repeated messages
// from the other phone are ignored.
export function reduce(s, a) {
  if (!s) return s;
  if (a.type === 'NEXT') {
    if (s.phase !== 'reveal' || a.round !== s.round) return s;
    const round = s.round + 1;
    if (round >= s.total) return { ...s, phase: 'final' };
    return { ...s, round, phase: 'give', prompt: '', imageUrl: '', error: '', attempt: 0, result: null };
  }
  if (a.round !== s.round) return s;
  switch (a.type) {
    case 'SUBMIT_PROMPT':
      return s.phase === 'give' ? { ...s, phase: 'making', prompt: a.prompt, error: '' } : s;
    case 'IMAGE_READY':
      return s.phase === 'making' ? { ...s, phase: 'guess', imageUrl: a.url } : s;
    case 'IMAGE_FAILED':
      return s.phase === 'making'
        ? { ...s, phase: 'give', attempt: s.attempt + 1, error: a.error || 'The picture could not be made. Try again.' }
        : s;
    case 'SKIP':
      return s.phase === 'give' ? finish(s, { correct: false, skipped: true, points: 0, wrong: 0 }) : s;
    case 'GUESS_DONE':
      return s.phase === 'guess' ? finish(s, a.result) : s;
    default:
      return s;
  }
}
