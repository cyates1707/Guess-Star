import test from 'node:test';
import assert from 'node:assert/strict';
import { isMatch, normalize } from './match.js';
import { correctPoints } from './scoring.js';

const item = (answer, alternates = []) => ({ answer, alternates });

test('normalize strips case, punctuation and leading "The"', () => {
  assert.equal(normalize('The Lion King!'), 'lion king');
  assert.equal(normalize("  DON'T stop   believin' "), 'dont stop believin');
});

test('exact and forgiving matches', () => {
  assert.ok(isMatch('lion king', item('The Lion King')));
  assert.ok(isMatch('the lion kign', item('The Lion King')));
  assert.ok(isMatch('Jurasic Park', item('Jurassic Park')));
  assert.ok(isMatch('ET', item('E.T. the Extra-Terrestrial', ['E.T.'])));
  assert.ok(isMatch('pirates of the carribean', item('Pirates of the Caribbean: The Curse of the Black Pearl')));
  assert.ok(isMatch('single ladies', item('Single Ladies (Put a Ring on It)')));
  assert.ok(isMatch('Beyonce', item('Beyoncé')));
  assert.ok(isMatch('harry potter', item("Harry Potter and the Sorcerer's Stone", ['Harry Potter'])));
  assert.ok(isMatch('Toy Story', item('Toy Story')));
});

test('rejects wrong or empty guesses', () => {
  assert.ok(!isMatch('', item('Up')));
  assert.ok(!isMatch('us', item('Up')));
  assert.ok(!isMatch('Titanic', item('Jaws')));
  assert.ok(!isMatch('toy', item('Toy Story')));
});

test('faster answers score more', () => {
  assert.equal(correctPoints(15, 15), 200);
  assert.equal(correctPoints(0, 15), 100);
  assert.ok(correctPoints(10, 15) > correctPoints(5, 15));
});

import { findInSpeech } from './match.js';

test('spoken guesses find the title inside chatter', () => {
  const squid = item('Squid Game');
  assert.equal(findInSpeech('hmm octopus triangle what is it', squid), null);
  assert.ok(findInSpeech('oh wait my answer is squid game', squid));
  assert.ok(findInSpeech('I think it is the lion king', item('The Lion King')));
  assert.ok(findInSpeech("I'll always love you", item('I Will Always Love You', ["I'll Always Love You"])));
  assert.equal(findInSpeech('no idea at all', item('Frozen')), null);
});

test('looser typo tolerance', () => {
  assert.ok(isMatch('jurrasik park', item('Jurassic Park')));
  assert.ok(isMatch('pirates caribbean', item('Pirates of the Caribbean')));
  assert.ok(isMatch('bohemian rapsody', item('Bohemian Rhapsody')));
  assert.ok(!isMatch('toy', item('Toy Story')));
  assert.ok(!isMatch('Shrek', item('Frozen')));
});
