import test from 'node:test';
import assert from 'node:assert/strict';
import { newDuel, reduce, GIVER_BONUS } from './duel.js';
import { mentionsTitle } from './promptGuard.js';

const deck = [{ id: 'a', answer: 'Shrek' }, { id: 'b', answer: 'The Lion King' }];
const fresh = () => newDuel(['Ann', 'Ben'], deck);

test('a full round scores both players and swaps roles', () => {
  let s = fresh();
  s = reduce(s, { type: 'SUBMIT_PROMPT', round: 0, prompt: 'a green ogre' });
  assert.equal(s.phase, 'making');
  s = reduce(s, { type: 'IMAGE_READY', round: 0, url: 'u' });
  assert.equal(s.phase, 'guess');
  s = reduce(s, { type: 'GUESS_DONE', round: 0, result: { correct: true, points: 180, wrong: 0 } });
  assert.equal(s.phase, 'reveal');
  assert.equal(s.players[1].score, 180); // round 0: Ann gives, Ben guesses
  assert.equal(s.players[0].score, GIVER_BONUS);
  s = reduce(s, { type: 'NEXT', round: 0 });
  assert.equal(s.round, 1);
  assert.equal(s.phase, 'give');
  s = reduce(s, { type: 'SUBMIT_PROMPT', round: 1, prompt: 'x' });
  s = reduce(s, { type: 'IMAGE_READY', round: 1, url: 'u' });
  s = reduce(s, { type: 'GUESS_DONE', round: 1, result: { correct: true, points: 100, wrong: 0 } });
  assert.equal(s.players[0].score, GIVER_BONUS + 100); // round 1: Ben gives, Ann guesses
  s = reduce(s, { type: 'NEXT', round: 1 });
  assert.equal(s.phase, 'final');
});

test('wrong or repeated actions are ignored', () => {
  let s = fresh();
  assert.equal(reduce(s, { type: 'IMAGE_READY', round: 0, url: 'u' }), s);
  assert.equal(reduce(s, { type: 'SUBMIT_PROMPT', round: 5, prompt: 'x' }), s);
  s = reduce(s, { type: 'SUBMIT_PROMPT', round: 0, prompt: 'x' });
  assert.equal(reduce(s, { type: 'SUBMIT_PROMPT', round: 0, prompt: 'y' }), s);
});

test('failed picture returns to the giver; skip scores nothing', () => {
  let s = reduce(fresh(), { type: 'SUBMIT_PROMPT', round: 0, prompt: 'x' });
  s = reduce(s, { type: 'IMAGE_FAILED', round: 0, error: 'nope' });
  assert.equal(s.phase, 'give');
  assert.equal(s.error, 'nope');
  s = reduce(s, { type: 'SKIP', round: 0 });
  assert.equal(s.phase, 'reveal');
  assert.equal(s.players[0].score + s.players[1].score, 0);
});

test('prompts that contain the title are caught', () => {
  const lion = { answer: 'The Lion King', alternates: [] };
  assert.ok(mentionsTitle('it is the lion king movie', lion));
  assert.ok(mentionsTitle('LION KING!', lion));
  assert.ok(mentionsTitle('a lyon king cartoon', lion));
  assert.ok(!mentionsTitle('a lion who becomes a king of the savanna', lion));
  assert.ok(mentionsTitle('a green ogre named shrek', { answer: 'Shrek', alternates: [] }));
  assert.ok(!mentionsTitle('a house floating up into the sky', { answer: 'Up', alternates: [] }));
});
