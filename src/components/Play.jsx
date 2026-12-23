import { useCallback, useEffect, useRef, useState } from 'react';
import Clue from './Clue.jsx';
import { isMatch, findInSpeech } from '../lib/match.js';
import { correctPoints, WRONG_PENALTY } from '../lib/scoring.js';
import { listen, speechSupported } from '../lib/speech.js';
import { categoryLabel } from '../lib/deck.js';
import { sfx, stopAnnouncer } from '../lib/sound.js';

const TICK_MS = 100;
const RING_R = 54;
const RING_C = 2 * Math.PI * RING_R;

export default function Play({ item, seconds, voiceEnabled, onVoiceChange, header, onDone, paused = false }) {
  const totalMs = seconds * 1000;
  const [remaining, setRemaining] = useState(totalMs);
  const [guess, setGuess] = useState('');
  const [wrong, setWrong] = useState(0);
  const [flash, setFlash] = useState(null); // last wrong guess text
  const showMic = speechSupported; // button always shown so the mic can be turned back on
  const [micOn, setMicOn] = useState(speechSupported && voiceEnabled); // on by default
  const [heard, setHeard] = useState('');
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const doneRef = useRef(false);
  const startRef = useRef(performance.now());
  const inputRef = useRef(null);
  const wrongRef = useRef(0);
  const pausedRef = useRef(paused);

  // Freeze the clock while the quit dialog is open.
  useEffect(() => {
    pausedRef.current = paused;
    if (!paused) return undefined;
    const pausedAt = performance.now();
    return () => {
      startRef.current += performance.now() - pausedAt;
    };
  }, [paused]);

  const finish = useCallback(
    (result) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const penalty = wrongRef.current * WRONG_PENALTY;
      onDone({ ...result, wrong: wrongRef.current, points: (result.points ?? 0) - penalty });
    },
    [onDone],
  );

  const finishCorrect = useCallback(
    (guessText) => {
      const secondsLeft = Math.max(0, totalMs - (performance.now() - startRef.current)) / 1000;
      finish({ correct: true, guess: guessText, points: correctPoints(secondsLeft, seconds), secondsLeft });
    },
    [finish, totalMs, seconds],
  );

  useEffect(() => {
    stopAnnouncer(); // never talk over the mic
    inputRef.current?.focus({ preventScroll: true });
    const id = setInterval(() => {
      if (pausedRef.current) return;
      const left = Math.max(0, totalMs - (performance.now() - startRef.current));
      setRemaining(left);
      if (left <= 0) finish({ correct: false, timedOut: true });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [totalMs, finish]);

  // Always-on listening. Only speech containing the right title scores;
  // anything else is ignored with no penalty. Restarts when the browser
  // ends a recognition session, backing off if it keeps ending at once.
  useEffect(() => {
    if (!micOn) return undefined;
    let stop = null;
    let active = true;
    let restartTimer = null;
    let startedAt = 0;
    let quickEnds = 0;
    const giveUp = (message) => {
      setMicError(message);
      active = false;
      setMicOn(false);
      setListening(false);
    };
    const start = () => {
      if (!active || doneRef.current) return;
      stop = listen({
        onStart: () => {
          startedAt = performance.now();
          setListening(true);
        },
        onSpeech: (alts, isFinal) => {
          quickEnds = 0;
          if (doneRef.current || pausedRef.current) return;
          setHeard(alts[0]);
          for (const alt of alts) {
            const hit = findInSpeech(alt, item);
            if (hit) {
              finishCorrect(hit);
              return;
            }
          }
          if (isFinal) setHeard(alts[0]);
        },
        onError: (err) => {
          if (err === 'not-allowed' || err === 'service-not-allowed') {
            giveUp('Mic blocked. Allow the microphone for this site in your browser settings, then tap Mic.');
          } else if (err === 'audio-capture') {
            giveUp('No microphone found, or another app is using it. Close other apps, then tap Mic.');
          } else if (err === 'network') {
            giveUp('Voice needs an internet connection. Type your guess.');
          } else if (err === 'language-not-supported') {
            giveUp('Voice is not supported for this language. Type your guess.');
          } else if (err === 'start-failed') {
            quickEnds += 1;
          }
          // 'no-speech' and 'aborted' are normal: the restart below handles them.
        },
        onEnd: () => {
          setListening(false);
          if (!active || doneRef.current) return;
          quickEnds = performance.now() - startedAt < 1500 ? quickEnds + 1 : 0;
          if (quickEnds >= 6) {
            giveUp('The microphone keeps stopping on this device. Type your guess, or tap Mic to try again.');
            return;
          }
          restartTimer = setTimeout(start, quickEnds > 1 ? 800 : 250);
        },
      });
    };
    setMicError('');
    start();
    return () => {
      active = false;
      clearTimeout(restartTimer);
      stop?.();
      setListening(false);
    };
  }, [micOn, item, finishCorrect]);

  // Typed guesses: a wrong one costs points.
  const submit = (text) => {
    if (doneRef.current || pausedRef.current) return;
    const value = text.trim();
    if (!value) return;
    if (isMatch(value, item)) {
      finishCorrect(value);
      return;
    }
    wrongRef.current += 1;
    sfx.wrong();
    setWrong(wrongRef.current);
    setFlash(value);
    setGuess('');
    inputRef.current?.focus({ preventScroll: true });
  };

  const secondsLeft = Math.ceil(remaining / 1000);
  const pct = (remaining / totalMs) * 100;
  const urgent = secondsLeft <= 5;

  // Countdown ticks for the last five seconds.
  useEffect(() => {
    if (secondsLeft > 5 || secondsLeft <= 0 || doneRef.current) return;
    if (secondsLeft === 1) sfx.lastTick();
    else sfx.tick();
  }, [secondsLeft]);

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
            <svg className="ring" viewBox="0 0 120 120" aria-hidden="true">
              <circle className="ring-track" cx="60" cy="60" r={RING_R} />
              <circle
                className="ring-fill"
                cx="60"
                cy="60"
                r={RING_R}
                strokeDasharray={RING_C}
                strokeDashoffset={RING_C * (1 - pct / 100)}
              />
            </svg>
            <div key={secondsLeft} className="timer-num">{secondsLeft}</div>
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
              placeholder={micOn ? 'Say it or type it' : 'Type your guess'}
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
                <button data-nav type="button" className={`btn ${micOn ? 'btn-live' : ''}`} onClick={() => {
                    const next = !micOn;
                    setMicOn(next);
                    setMicError('');
                    onVoiceChange?.(next); // remembered for later rounds and games
                  }}
                  aria-pressed={micOn}
                >
                  {micOn ? '🎤 Mic on' : '🎤 Mic off'}
                </button>
              )}
              <button data-nav type="button" className="btn btn-ghost" onClick={() => finish({ correct: false, passed: true })}>
                Pass
              </button>
            </div>
          </form>
          <div className="feedback" aria-live="polite">
            {micError && <div className="mic-error">{micError}</div>}
            {micOn && <div className="heard">🎤 {heard ? `Heard: “${heard}”` : (listening ? 'Listening…' : 'Starting the mic…')}</div>}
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
