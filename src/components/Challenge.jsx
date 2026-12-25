import { useCallback, useEffect, useRef, useState } from 'react';
import Play from './Play.jsx';
import Clue from './Clue.jsx';
import { Logo, Scorebar, Final, useOnce } from './Menus.jsx';
import { useAutoFocus } from './useAutoFocus.js';
import { buildDeck, categoryLabel } from '../lib/deck.js';
import { newDuel, reduce, giverOf, guesserOf, DUEL_ROUNDS, PROMPT_SECONDS, GIVER_BONUS } from '../lib/duel.js';
import { mentionsTitle } from '../lib/promptGuard.js';
import { buildImageUrl, preloadImage } from '../lib/imageGen.js';
import { createRoom, joinRoom } from '../lib/online.js';
import { sfx, announce } from '../lib/sound.js';
import { burst } from '../lib/fx.js';
import { WRONG_PENALTY } from '../lib/scoring.js';

const cleanName = (n, fallback) => (n || '').trim().slice(0, 16) || fallback;

/* ---------- Setup: same phone, host online, or join online ---------- */

export function ChallengeSetup({ players, setName, category, onStart, onBack }) {
  const [step, setStep] = useState('choose'); // choose | local | host | join
  const [code, setCode] = useState('');
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const cancelRef = useRef(null);
  const playersRef = useRef(players);
  playersRef.current = players;
  const first = useAutoFocus([step]);
  const second = useRef(null);

  useEffect(() => () => cancelRef.current?.(), []);

  const reset = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    setStep('choose');
    setCode('');
    setStatus('');
    setError('');
  };

  const startLocal = () =>
    onStart({ names: [cleanName(players[0], 'Player 1'), cleanName(players[1], 'Player 2')], category, me: null, conn: null, isHost: true });

  const host = () => {
    setStep('host');
    setStatus('Getting a room code…');
    setError('');
    cancelRef.current = createRoom({
      onCode: (c) => {
        setCode(c);
        setStatus('Waiting for your friend to join…');
      },
      onConnected: (conn, friend) => {
        cancelRef.current = null;
        onStart({ names: [cleanName(playersRef.current[0], 'Player 1'), cleanName(friend, 'Friend')], category, me: 0, conn, isHost: true });
      },
      onError: (msg) => {
        setError(msg);
        setStatus('');
      },
    });
  };

  const join = (e) => {
    e?.preventDefault();
    if (typed.trim().length < 4) return;
    setStatus('Connecting…');
    setError('');
    const myName = cleanName(playersRef.current[0], 'Player 2');
    cancelRef.current = joinRoom(typed.trim(), myName, {
      onConnected: (conn) => {
        cancelRef.current = null;
        onStart({ names: null, category, me: 1, conn, isHost: false, myName });
      },
      onError: (msg) => {
        setError(msg);
        setStatus('');
      },
    });
  };

  return (
    <div className="screen names">
      <Logo small />
      <h2 className="title">Prompt Challenge</h2>

      {step === 'choose' && (
        <>
          <p className="subtitle">One of you describes a secret title. An AI artist draws it. The other guesses.</p>
          <div className="btn-row center col">
            <button ref={first} data-nav className="btn btn-gold btn-big" onClick={() => setStep('local')}>📱 Same phone</button>
            <button data-nav className="btn btn-gold btn-big" onClick={host}>🌐 Host an online game</button>
            <button data-nav className="btn btn-gold btn-big" onClick={() => setStep('join')}>🔑 Join with a code</button>
            <button data-nav className="btn btn-ghost" onClick={onBack}>Back</button>
          </div>
        </>
      )}

      {step === 'local' && (
        <form className="names-form" onSubmit={(e) => { e.preventDefault(); startLocal(); }}>
          {[0, 1].map((i) => (
            <label key={i} className="name-row">
              <span className="name-tag">Player {i + 1}</span>
              <input
                ref={i === 0 ? first : second}
                data-nav
                className="name-input big"
                value={players[i]}
                maxLength={16}
                autoComplete="off"
                onFocus={(e) => e.target.select()}
                onChange={(e) => setName(i, e.target.value)}
                onKeyDown={(e) => {
                  if (i === 0 && e.key === 'Enter') {
                    e.preventDefault();
                    second.current?.focus();
                  }
                }}
              />
            </label>
          ))}
          <div className="btn-row center">
            <button data-nav type="submit" className="btn btn-gold btn-big">▶ Start</button>
            <button data-nav type="button" className="btn btn-ghost" onClick={reset}>Back</button>
          </div>
        </form>
      )}

      {step === 'host' && (
        <div className="names-form">
          <label className="name-row">
            <span className="name-tag">Your name</span>
            <input
              data-nav
              className="name-input big"
              value={players[0]}
              maxLength={16}
              autoComplete="off"
              onChange={(e) => setName(0, e.target.value)}
            />
          </label>
          {code && (
            <div className="code-box" aria-live="polite">
              <div className="code-label">Room code</div>
              <div className="code">{code}</div>
              <p className="hint">Your friend opens Guesstar, picks Prompt Challenge, then Join with a code.</p>
            </div>
          )}
          {status && <p className="subtitle">{status}</p>}
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="btn-row center">
            <button ref={first} data-nav className="btn btn-ghost" onClick={reset}>Cancel</button>
          </div>
        </div>
      )}

      {step === 'join' && (
        <form className="names-form" onSubmit={join}>
          <label className="name-row">
            <span className="name-tag">Your name</span>
            <input
              ref={first}
              data-nav
              className="name-input big"
              value={players[0]}
              maxLength={16}
              autoComplete="off"
              onFocus={(e) => e.target.select()}
              onChange={(e) => setName(0, e.target.value)}
            />
          </label>
          <label className="name-row">
            <span className="name-tag">Room code</span>
            <input
              data-nav
              className="name-input big code-input"
              value={typed}
              maxLength={4}
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="ABCD"
              onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            />
          </label>
          {status && <p className="subtitle">{status}</p>}
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="btn-row center">
            <button data-nav type="submit" className="btn btn-gold btn-big" disabled={typed.length < 4 || !!status}>Join</button>
            <button data-nav type="button" className="btn btn-ghost" onClick={reset}>Back</button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ---------- Small screens ---------- */

function Cover({ title, line, button, onReady, header }) {
  const ref = useAutoFocus();
  return (
    <div className="screen handoff">
      {header}
      <h2 className="handoff-name small">{title}</h2>
      <p className="subtitle">{line}</p>
      <div className="btn-row center">
        <button ref={ref} data-nav className="btn btn-gold btn-big" onClick={onReady}>{button}</button>
      </div>
    </div>
  );
}

function Wait({ header, text, picture }) {
  return (
    <div className="screen handoff">
      {header}
      {picture && <div className="clue-panel small-panel"><Clue item={{ imageUrl: picture }} /></div>}
      <h2 className="handoff-name small">{text}</h2>
      <p className="subtitle"><span className="dots" /></p>
    </div>
  );
}

/* ---------- The giver writes the prompt ---------- */

function Give({ item, error, paused, header, onSubmit, onSkip }) {
  const [text, setText] = useState('');
  const [guardError, setGuardError] = useState('');
  const [left, setLeft] = useState(PROMPT_SECONDS);
  const textRef = useRef('');
  const pausedRef = useRef(paused);
  const doneRef = useRef(false);
  const inputRef = useRef(null);
  textRef.current = text;
  pausedRef.current = paused;

  const submit = useCallback(
    (auto = false) => {
      if (doneRef.current) return;
      const value = textRef.current.trim();
      if (!value) {
        if (auto) {
          doneRef.current = true;
          onSkip();
        } else setGuardError('Write something first.');
        return;
      }
      if (mentionsTitle(value, item)) {
        if (auto) {
          doneRef.current = true;
          onSkip();
        } else {
          sfx.wrong();
          setGuardError('That gives away the title. Describe it without saying it.');
        }
        return;
      }
      doneRef.current = true;
      sfx.select();
      onSubmit(value);
    },
    [item, onSkip, onSubmit],
  );

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    let last = performance.now();
    let remaining = PROMPT_SECONDS;
    const id = setInterval(() => {
      const now = performance.now();
      if (!pausedRef.current) remaining -= (now - last) / 1000;
      last = now;
      const whole = Math.max(0, Math.ceil(remaining));
      setLeft(whole);
      if (remaining <= 5 && remaining > 0 && Math.ceil(remaining) !== Math.ceil(remaining + 0.2)) sfx.tick();
      if (remaining <= 0) {
        clearInterval(id);
        submit(true);
      }
    }, 200);
    return () => clearInterval(id);
  }, [submit]);

  const shown = guardError || error;
  return (
    <div className="screen give">
      {header}
      <div className="give-label">Your secret {categoryLabel(item.category).replace(/s$/, '').toLowerCase()}</div>
      <div className="give-title">{item.answer}</div>
      {item.artist && <div className="give-meta">by {item.artist}</div>}
      <p className="subtitle">Describe it so your friend can guess. Don’t say the title.</p>
      <div className={`prompt-bar ${left <= 5 ? 'low' : ''}`} aria-hidden="true">
        <div className="prompt-bar-fill" style={{ width: `${(left / PROMPT_SECONDS) * 100}%` }} />
      </div>
      <div className="prompt-time">{left}s</div>
      <form
        className="prompt-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(false);
        }}
      >
        <input
          ref={inputRef}
          data-nav
          className="guess-input"
          value={text}
          maxLength={300}
          autoComplete="off"
          autoCorrect="off"
          placeholder="e.g. a lonely robot cleaning an empty city"
          aria-label="Picture description"
          onChange={(e) => {
            setText(e.target.value);
            setGuardError('');
          }}
        />
        <div className="btn-row center">
          <button data-nav type="submit" className="btn btn-gold btn-big">🎨 Make Picture</button>
          <button data-nav type="button" className="btn btn-ghost" onClick={onSkip}>Skip</button>
        </div>
      </form>
      {shown && <p className="error-text" role="alert">{shown}</p>}
    </div>
  );
}

/* ---------- Making the picture (runs on the giver's device) ---------- */

function Making({ prompt, header, onReady, onFailed }) {
  useEffect(() => {
    let cancelled = false;
    const url = buildImageUrl(prompt, Math.floor(Math.random() * 1e6));
    preloadImage(url)
      .then(() => !cancelled && onReady(url))
      .catch(() => !cancelled && onFailed());
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prompt]);
  return (
    <div className="screen handoff">
      {header}
      <h2 className="handoff-name small">Painting…</h2>
      <p className="subtitle">The AI artist is drawing “{prompt.length > 80 ? `${prompt.slice(0, 80)}…` : prompt}”</p>
      <p className="subtitle"><span className="dots" /></p>
      <p className="hint">Free image service. Can take up to a minute.</p>
    </div>
  );
}

/* ---------- Reveal ---------- */

function ChallengeReveal({ duel, header, onNext }) {
  const ref = useAutoFocus([duel.round]);
  const item = duel.deck[duel.round];
  const { result } = duel;
  const giver = duel.players[giverOf(duel)];
  const guesser = duel.players[guesserOf(duel)];
  const verdict = result.skipped ? 'No picture' : result.correct ? 'Correct!' : result.passed ? 'Passed' : result.timedOut ? 'Time’s up!' : 'Missed';
  const isLast = duel.round + 1 >= duel.total;
  useOnce(() => {
    const title = item.artist ? `${item.answer}, by ${item.artist}` : item.answer;
    if (result.correct) {
      sfx.correct();
      burst();
      announce(`Correct! ${title}.`);
    } else {
      if (result.timedOut) sfx.timeUp();
      else sfx.pass();
      announce(`It was ${title}.`);
    }
  }, [duel.round]);
  return (
    <div className="screen reveal">
      {header}
      <div className={`verdict ${result.correct ? 'good' : 'bad'}`}>{verdict}</div>
      <div className="answer-card flip">
        {duel.imageUrl && <img className="reveal-pic" src={duel.imageUrl} alt="The picture" />}
        <div className="answer-title">{item.answer}</div>
        <div className="answer-meta">
          {categoryLabel(item.category)} · {item.year}
          {item.artist ? ` · ${item.artist}` : ''}
        </div>
        {duel.prompt && <div className="answer-prompt">“{duel.prompt}” — {giver.name}</div>}
      </div>
      {!result.skipped && (
        <div className="points plus">
          {guesser.name} {result.points >= 0 ? '+' : '−'}{Math.abs(result.points)}
          {result.wrong > 0 && <span className="points-note"> ({result.wrong} wrong × −{WRONG_PENALTY})</span>}
          {result.giverPoints > 0 && <span className="points-note"> · {giver.name} +{GIVER_BONUS}</span>}
        </div>
      )}
      <div className="btn-row center">
        <button ref={ref} data-nav className="btn btn-gold btn-big" onClick={onNext}>
          {isLast ? 'Final Scores ▶' : 'Next ▶'}
        </button>
      </div>
    </div>
  );
}

/* ---------- The game ---------- */

export function ChallengeGame({ setup, settings, onVoiceChange, paused, onShowHome, onHome, onAgainLocal }) {
  const { conn, me, isHost, category } = setup;
  const online = !!conn;
  const [duel, setDuel] = useState(() =>
    setup.names ? newDuel(setup.names, buildDeck(category, DUEL_ROUNDS, { preferImages: false })) : null,
  );
  const [gone, setGone] = useState(false);
  const [covered, setCovered] = useState(''); // same-phone cover already dismissed for this key
  const duelRef = useRef(duel);
  duelRef.current = duel;

  // Host (or same phone) owns the state. The guest sends actions and mirrors the state.
  const dispatch = useCallback(
    (a) => {
      if (online && !isHost) conn.send({ t: 'act', a });
      else setDuel((s) => reduce(s, a));
    },
    [conn, online, isHost],
  );

  useEffect(() => {
    if (!online) return undefined;
    const offMsg = conn.onMessage((m) => {
      if (m?.t === 'state' && !isHost) setDuel(m.s);
      if (m?.t === 'act' && isHost) setDuel((s) => reduce(s, m.a));
      // The guest asks for the current state once it is listening.
      if (m?.t === 'ready' && isHost && duelRef.current) conn.send({ t: 'state', s: duelRef.current });
    });
    // Ask until the host answers, in case our first message arrived before it was listening.
    let ask = null;
    if (!isHost) {
      conn.send({ t: 'ready' });
      ask = setInterval(() => (duelRef.current ? clearInterval(ask) : conn.send({ t: 'ready' })), 700);
    }
    const offClose = conn.onClose(() => setGone(true));
    return () => {
      clearInterval(ask);
      offMsg();
      offClose();
    };
  }, [conn, online, isHost]);

  useEffect(() => {
    if (online && isHost && duel) conn.send({ t: 'state', s: duel });
  }, [duel, conn, online, isHost]);

  if (gone) {
    return (
      <div className="screen handoff">
        <h2 className="handoff-name small">Your friend left</h2>
        <p className="subtitle">The connection closed.</p>
        <div className="btn-row center"><button data-nav className="btn btn-gold btn-big" onClick={onHome}>⌂ Home</button></div>
      </div>
    );
  }
  if (!duel) {
    return (
      <div className="screen handoff">
        <h2 className="handoff-name small">Connected</h2>
        <p className="subtitle">Waiting for the host to start<span className="dots" /></p>
      </div>
    );
  }

  const giver = giverOf(duel);
  const guesser = guesserOf(duel);
  const item = duel.deck[duel.round];
  const round = duel.round;
  const header = (
    <Scorebar players={duel.players} active={duel.phase === 'give' || duel.phase === 'making' ? giver : guesser} round={round + 1} total={duel.total} onHome={onShowHome} />
  );
  const iAm = (i) => me === null || me === i; // same phone: this device is everybody
  const name = (i) => duel.players[i].name;
  const coverKey = `${round}-${duel.phase}-${duel.attempt}`;
  const cover = (who, line, button) => (
    <Cover
      header={header}
      title={`Pass to ${name(who)}`}
      line={line}
      button={button}
      onReady={() => setCovered(coverKey)}
    />
  );

  if (duel.phase === 'give') {
    if (!iAm(giver)) return <Wait header={header} text={`${name(giver)} is writing a prompt`} />;
    if (me === null && covered !== coverKey) return cover(giver, `${name(guesser)}, look away. ${name(giver)} sees the secret title.`, 'I’m Ready');
    return (
      <Give
        key={coverKey}
        item={item}
        error={duel.error}
        paused={paused}
        header={header}
        onSubmit={(prompt) => dispatch({ type: 'SUBMIT_PROMPT', round, prompt })}
        onSkip={() => dispatch({ type: 'SKIP', round })}
      />
    );
  }

  if (duel.phase === 'making') {
    if (!iAm(giver)) return <Wait header={header} text={`${name(giver)}’s picture is being painted`} />;
    return (
      <Making
        key={coverKey}
        prompt={duel.prompt}
        header={header}
        onReady={(url) => dispatch({ type: 'IMAGE_READY', round, url })}
        onFailed={() => dispatch({ type: 'IMAGE_FAILED', round, error: 'The picture could not be made. Try again, or word it differently.' })}
      />
    );
  }

  if (duel.phase === 'guess') {
    if (!iAm(guesser)) return <Wait header={header} text={`${name(guesser)} is guessing`} picture={duel.imageUrl} />;
    if (me === null && covered !== coverKey) return cover(guesser, `${name(giver)}, look away. ${name(guesser)} guesses from the picture.`, 'Show Picture');
    return (
      <Play
        key={round}
        item={{ ...item, imageUrl: duel.imageUrl }}
        seconds={settings.timer}
        voiceEnabled={settings.voice}
        onVoiceChange={onVoiceChange}
        header={header}
        paused={paused}
        onDone={(result) => dispatch({ type: 'GUESS_DONE', round, result })}
      />
    );
  }

  if (duel.phase === 'reveal') {
    return <ChallengeReveal duel={duel} header={header} onNext={() => dispatch({ type: 'NEXT', round })} />;
  }

  const again = !online
    ? onAgainLocal
    : isHost
      ? () => setDuel(newDuel(duel.players.map((p) => p.name), buildDeck(category, DUEL_ROUNDS, { preferImages: false })))
      : null;
  return <Final players={duel.players} rounds={duel.total / 2} onAgain={again} onHome={onHome} />;
}
