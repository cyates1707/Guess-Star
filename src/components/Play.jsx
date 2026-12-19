import { useCallback, useEffect, useRef, useState } from 'react';
import Clue from './Clue.jsx';
import { isMatch } from '../lib/match.js';
import { correctPoints, WRONG_PENALTY } from '../lib/scoring.js';
import { listen, speechSupported } from '../lib/speech.js';
import { categoryLabel } from '../lib/deck.js';

const TICK_MS = 100;

export default function Play({ item, seconds, voiceEnabled, header, onDone }) {
  const totalMs = seconds * 1000;
  const [remaining, setRemaining] = useState(totalMs);
  const [guess, setGuess] = useState('');
  const [wrong, setWrong] = useState(0);
  const [flash, setFlash] = useState(null); // last wrong guess text
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const doneRef = useRef(false);
  const startRef = useRef(performance.now());
  const stopListenRef = useRef(null);
  const inputRef = useRef(null);
  const wrongRef = useRef(0);

  const finish = useCallback(
    (result) => {
      if (doneRef.current) return;
      doneRef.current = true;
      stopListenRef.current?.();
      const penalty = wrongRef.current * WRONG_PENALTY;
      onDone({ ...result, wrong: wrongRef.current, points: (result.points ?? 0) - penalty });
    },
    [onDone],
  );

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    const id = setInterval(() => {
      const left = Math.max(0, totalMs - (performance.now() - startRef.current));
      setRemaining(left);
      if (left <= 0) finish({ correct: false, timedOut: true });
    }, TICK_MS);
    return () => {
      clearInterval(id);
      stopListenRef.current?.();
    };
  }, [totalMs, finish]);

  // Accepts one guess or several speech alternatives.
  const submit = (attempts) => {
    if (doneRef.current) return;
    const list = (Array.isArray(attempts) ? attempts : [attempts]).map((s) => s.trim()).filter(Boolean);
    if (!list.length) return;
    const hit = list.find((a) => isMatch(a, item));
    if (hit) {
      const secondsLeft = Math.max(0, totalMs - (performance.now() - startRef.current)) / 1000;
      finish({ correct: true, guess: hit, points: correctPoints(secondsLeft, seconds), secondsLeft });
      return;
    }
    wrongRef.current += 1;
    setWrong(wrongRef.current);
    setFlash(list[0]);
    setGuess('');
    inputRef.current?.focus({ preventScroll: true });
  };

  const toggleMic = () => {
    if (listening) {
      stopListenRef.current?.();
      stopListenRef.current = null;
      setListening(false);
      return;
    }
    setMicError('');
    setListening(true);
    stopListenRef.current = listen({
      onInterim: (text) => setGuess(text),
      onFinal: (alts) => {
        setGuess(alts[0] ?? '');
        submit(alts);
      },
      onError: (err) => {
        setMicError(err === 'not-allowed' ? 'Microphone blocked. Type your guess.' : 'Didn\u2019t catch that. Try again or type.');
      },
      onEnd: () => {
        setListening(false);
        stopListenRef.current = null;
      },
    });
  };

  const secondsLeft = Math.ceil(remaining / 1000);
  const pct = (remaining / totalMs) * 100;
  const urgent = secondsLeft <= 5;
  const showMic = voiceEnabled && speechSupported;

  return (
    <div className="screen play">
      {header}
      <div className="play-body">
        <div className="clue-panel">
          <div className="clue-tag">{categoryLabel(item.category)}</div>
          <Clue key={item.id} item={item} />
        </div>
        <div className="guess-panel">
          <div className={`timer ${urgent ? 'urgent' : ''}`} aria-live="off">
            <div className="timer-num">{secondsLeft}</div>
            <div className="timer-bar"><div style={{ width: `${pct}%` }} /></div>
          </div>
          <form
            className="guess-form"
            onSubmit={(e) => {
              e.preventDefault();
              submit(guess);
            }}
          >
            <input
              ref={inputRef}
              data-nav
              className="guess-input"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder={listening ? 'Listening…' : 'Type your guess'}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-label="Your guess"
            />
            <div className="btn-row">
              <button data-nav type="submit" className="btn btn-gold">Guess</button>
              {showMic && (
                <button data-nav type="button" className={`btn ${listening ? 'btn-live' : ''}`} onClick={toggleMic}>
                  {listening ? '● Stop' : '🎤 Speak'}
                </button>
              )}
              <button data-nav type="button" className="btn btn-ghost" onClick={() => finish({ correct: false, passed: true })}>
                Pass
              </button>
            </div>
          </form>
          <div className="feedback" aria-live="polite">
            {micError && <div className="mic-error">{micError}</div>}
            {flash && (
              <div key={wrong} className="wrong-flash">
                ✗ “{flash}” <span className="penalty">−{WRONG_PENALTY}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
