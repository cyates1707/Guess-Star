import { useEffect, useRef } from 'react';
import { useAutoFocus } from './useAutoFocus.js';
import { sfx, announce } from '../lib/sound.js';
import { burst, celebrate } from '../lib/fx.js';

// Runs once per mount (guarded against React StrictMode's double effects).
export function useOnce(fn, deps) {
  const done = useRef(null);
  const key = JSON.stringify(deps);
  useEffect(() => {
    if (done.current === key) return;
    done.current = key;
    fn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
import { CATEGORIES, categoryLabel } from '../lib/deck.js';
import { TIMER_OPTIONS, ROUNDS } from '../lib/settings.js';
import { speechSupported } from '../lib/speech.js';
import { WRONG_PENALTY } from '../lib/scoring.js';

export function Logo({ small }) {
  return (
    <h1 className={small ? 'logo small' : 'logo'}>
      <span className="logo-star">★</span>GUES<span className="logo-accent">STAR</span>
    </h1>
  );
}

function Choice({ selected, onSelect, children, autoRef }) {
  return (
    <button
      ref={autoRef}
      data-nav
      type="button"
      className={`chip ${selected ? 'selected' : ''}`}
      aria-pressed={selected}
      onClick={() => {
        sfx.select();
        onSelect();
      }}
    >
      {children}
    </button>
  );
}

export function Home({ mode, setMode, category, setCategory, onStart, onSettings }) {
  const startRef = useAutoFocus();
  return (
    <div className="screen home">
      <Logo />
      <p className="subtitle">Name the movie, TV show or song from the clue.</p>
      <div className="menu">
        <div className="menu-label">Mode</div>
        <div className="chip-row">
          <Choice selected={mode === 'solo'} onSelect={() => setMode('solo')}>👤 Solo</Choice>
          <Choice selected={mode === 'h2h'} onSelect={() => setMode('h2h')}>👥 Play with a Friend</Choice>
          <Choice selected={mode === 'challenge'} onSelect={() => setMode('challenge')}>🎨 Prompt Challenge</Choice>
        </div>
        <div className="menu-label">Category</div>
        <div className="chip-row">
          {CATEGORIES.map((c) => (
            <Choice key={c.id} selected={category === c.id} onSelect={() => setCategory(c.id)}>
              {c.icon} {c.label}
            </Choice>
          ))}
        </div>
        {mode === 'challenge' && (
          <p className="hint mode-note">Describe a secret title to an AI artist. Your friend guesses from the picture. Same phone or two phones.</p>
        )}
        <div className="btn-row center">
          <button ref={startRef} data-nav className="btn btn-gold btn-big" onClick={onStart}>▶ Start Game</button>
          <button data-nav className="btn btn-ghost" onClick={onSettings}>⚙ Settings</button>
        </div>
        <p className="hint">Arrow keys or remote to move · Enter / OK to select</p>
      </div>
    </div>
  );
}

export function Settings({ settings, update, onBack }) {
  const backRef = useAutoFocus();
  const idx = TIMER_OPTIONS.indexOf(settings.timer);
  const stepTimer = (d) => {
    const next = TIMER_OPTIONS[Math.max(0, Math.min(TIMER_OPTIONS.length - 1, (idx === -1 ? 1 : idx) + d))];
    update({ timer: next });
  };
  const setName = (i, name) => {
    const players = [...settings.players];
    players[i] = name.slice(0, 16);
    update({ players });
  };
  return (
    <div className="screen settings">
      <Logo small />
      <h2 className="title">Settings</h2>
      <div className="settings-grid">
        <div className="setting-label">Timer</div>
        <div className="stepper">
          <button data-nav className="btn btn-square" onClick={() => stepTimer(-1)} disabled={idx === 0} aria-label="Less time">−</button>
          <div className="stepper-value">{settings.timer}s</div>
          <button data-nav className="btn btn-square" onClick={() => stepTimer(1)} disabled={idx === TIMER_OPTIONS.length - 1} aria-label="More time">+</button>
        </div>

        <div className="setting-label">Microphone</div>
        <div>
          <button data-nav className={`chip ${settings.voice ? 'selected' : ''}`} onClick={() => update({ voice: !settings.voice })} disabled={!speechSupported}>
            {speechSupported ? (settings.voice ? '🎤 Always on' : 'Off') : 'Not supported in this browser'}
          </button>
        </div>

        <div className="setting-label">Sound effects</div>
        <div>
          <button data-nav className={`chip ${settings.sound ? 'selected' : ''}`} onClick={() => update({ sound: !settings.sound })}>
            {settings.sound ? '🔊 On' : 'Off'}
          </button>
        </div>

        <div className="setting-label">Announcer voice</div>
        <div>
          <button data-nav className={`chip ${settings.announcer ? 'selected' : ''}`} onClick={() => update({ announcer: !settings.announcer })}>
            {settings.announcer ? '📣 On' : 'Off'}
          </button>
        </div>

        {[0, 1].map((i) => (
          <div className="setting-pair" key={i}>
            <div className="setting-label">Player {i + 1} name</div>
            <input
              data-nav
              className="name-input"
              value={settings.players[i]}
              onChange={(e) => setName(i, e.target.value)}
              onBlur={(e) => !e.target.value.trim() && setName(i, `Player ${i + 1}`)}
              aria-label={`Player ${i + 1} name`}
            />
          </div>
        ))}
      </div>
      <p className="hint">
        {ROUNDS} rounds · correct = 100 + up to 100 speed bonus · wrong guess −{WRONG_PENALTY}
      </p>
      <button ref={backRef} data-nav className="btn btn-gold btn-big" onClick={onBack}>✓ Done</button>
    </div>
  );
}

export function Scorebar({ players, active, round, total, onHome }) {
  return (
    <div className="scorebar">
      <div className="scorebar-left">
        <button data-nav type="button" className="btn btn-ghost btn-small" onClick={onHome}>⌂ Home</button>
        <div className="round">Round <b>{round}</b>/{total}</div>
      </div>
      <div className="scores">
        {players.map((p, i) => (
          <div key={i} className={`score-pill ${players.length > 1 && i === active ? 'active' : ''}`}>
            <span className="score-name">{p.name}</span>
            <span key={p.score} className="score-val">{p.score}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Handoff({ player, round, total, header, onReady }) {
  const ref = useAutoFocus([player.name, round]);
  useOnce(() => announce(`${player.name}, you're up!`), [player.name, round]);
  return (
    <div className="screen handoff">
      {header}
      <div className="round-badge">Round {round} of {total}</div>
      <h2 className="handoff-name">{player.name}</h2>
      <p className="subtitle">You’re up. Pass the device.</p>
      <div className="btn-row center">
        <button ref={ref} data-nav className="btn btn-gold btn-big" onClick={onReady}>I’m Ready</button>
      </div>
    </div>
  );
}

export function Reveal({ item, result, header, isLast, onNext }) {
  const ref = useAutoFocus([item.id]);
  const verdict = result.correct ? 'Correct!' : result.passed ? 'Passed' : result.timedOut ? 'Time’s up!' : 'Missed';
  useOnce(() => {
    const title = item.artist ? `${item.answer}, by ${item.artist}` : item.answer;
    if (result.correct) {
      sfx.correct();
      burst();
      announce(`Correct! ${title}. Plus ${result.points}.`);
    } else {
      if (result.timedOut) sfx.timeUp();
      else sfx.pass();
      announce(`${result.timedOut ? 'Time is up!' : 'Passed.'} It was ${title}.`);
    }
  }, [item.id]);
  return (
    <div className="screen reveal">
      {header}
      <div className={`verdict ${result.correct ? 'good' : 'bad'}`}>{verdict}</div>
      <div className="answer-card flip">
        <div className="answer-emoji">{item.emoji}</div>
        <div className="answer-title">{item.answer}</div>
        <div className="answer-meta">
          {categoryLabel(item.category)} · {item.year}
          {item.artist ? ` · ${item.artist}` : ''}
        </div>
      </div>
      <div className={`points ${result.points >= 0 ? 'plus' : 'minus'}`}>
        {result.points >= 0 ? '+' : '−'}{Math.abs(result.points)} pts
        {result.wrong > 0 && <span className="points-note"> ({result.wrong} wrong × −{WRONG_PENALTY})</span>}
      </div>
      <div className="btn-row center">
        <button ref={ref} data-nav className="btn btn-gold btn-big" onClick={onNext}>
          {isLast ? 'Final Scores ▶' : 'Next ▶'}
        </button>
      </div>
    </div>
  );
}

export function Final({ players, rounds, onAgain, onHome }) {
  const ref = useAutoFocus();
  const ranked = players.map((p, i) => ({ ...p, i })).sort((a, b) => b.score - a.score);
  const tie = players.length > 1 && ranked[0].score === ranked[1].score;
  const headline = players.length === 1 ? 'Final Score' : tie ? 'It’s a Tie!' : `${ranked[0].name} Wins!`;
  useOnce(() => {
    sfx.fanfare();
    celebrate();
    announce(players.length === 1 ? `Game over! You scored ${ranked[0].score} points.` : tie ? 'It is a tie!' : `${ranked[0].name} wins with ${ranked[0].score} points!`);
  }, ['final']);
  return (
    <div className="screen final">
      <Logo small />
      <h2 className="final-head">{headline}</h2>
      <div className="board">
        {ranked.map((p, rank) => (
          <div key={p.i} className={`board-row ${rank === 0 && !tie ? 'winner' : ''}`}>
            <div className="board-rank">{players.length > 1 ? (tie ? '=' : rank + 1) : '★'}</div>
            <div className="board-name">{p.name}</div>
            <div className="board-stat">{p.correct}/{rounds} correct</div>
            <div className="board-score">{p.score}</div>
          </div>
        ))}
      </div>
      <div className="btn-row center">
        {onAgain && <button ref={ref} data-nav className="btn btn-gold btn-big" onClick={onAgain}>↻ Play Again</button>}
        <button ref={onAgain ? undefined : ref} data-nav className="btn btn-ghost" onClick={onHome}>Home</button>
      </div>
    </div>
  );
}

export function ConfirmQuit({ onQuit, onCancel }) {
  const ref = useAutoFocus();
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' || e.keyCode === 10009 || e.keyCode === 461) {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCancel]);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="quit-title" data-nav-scope>
      <div className="dialog">
        <h2 id="quit-title" className="dialog-title">Quit this game?</h2>
        <p className="subtitle">Scores from this game will be lost.</p>
        <div className="btn-row center">
          <button ref={ref} data-nav className="btn btn-gold btn-big" onClick={onCancel}>Keep Playing</button>
          <button data-nav className="btn btn-ghost" onClick={onQuit}>⌂ Quit to Home</button>
        </div>
      </div>
    </div>
  );
}

export function Names({ players, setName, onStart, onBack }) {
  const first = useAutoFocus();
  const second = useRef(null);
  return (
    <div className="screen names">
      <Logo small />
      <h2 className="title">Who’s playing?</h2>
      <form
        className="names-form"
        onSubmit={(e) => {
          e.preventDefault();
          onStart();
        }}
      >
        {[0, 1].map((i) => (
          <label key={i} className="name-row">
            <span className="name-tag">Player {i + 1}</span>
            <input
              ref={i === 0 ? first : second}
              data-nav
              className="name-input big"
              value={players[i]}
              placeholder={`Player ${i + 1}`}
              maxLength={16}
              autoComplete="off"
              enterKeyHint={i === 0 ? 'next' : 'go'}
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
          <button data-nav type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
        </div>
      </form>
    </div>
  );
}
