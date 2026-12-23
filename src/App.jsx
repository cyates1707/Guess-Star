import { useCallback, useEffect, useState } from 'react';
import Play from './components/Play.jsx';
import Gate, { isUnlocked } from './components/Gate.jsx';
import { Home, Settings, Handoff, Reveal, Final, Scorebar, ConfirmQuit, Names } from './components/Menus.jsx';
import { ChallengeSetup, ChallengeGame } from './components/Challenge.jsx';
import { buildDeck } from './lib/deck.js';
import { loadSettings, saveSettings, ROUNDS } from './lib/settings.js';
import { isBackKey } from './lib/spatialNav.js';
import { configureSound, stopAnnouncer } from './lib/sound.js';

export default function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [screen, setScreen] = useState('home');
  const [mode, setMode] = useState('solo');
  const [category, setCategory] = useState('mixed');
  const [game, setGame] = useState(null);
  const [chal, setChal] = useState(null); // Prompt Challenge session
  const [confirmQuit, setConfirmQuit] = useState(false);
  // Passcode screen on the public build only; local `npm run dev` skips it.
  const [unlocked, setUnlocked] = useState(() => !import.meta.env.PROD || isUnlocked());

  useEffect(() => configureSound({ sound: settings.sound, announcer: settings.announcer }), [settings.sound, settings.announcer]);

  const updateSettings = (patch) =>
    setSettings((s) => {
      const next = { ...s, ...patch };
      saveSettings(next);
      return next;
    });

  const setName = (i, name) => {
    const players = [...settings.players];
    players[i] = name.slice(0, 16);
    updateSettings({ players });
  };

  const startGame = () => {
    const count = mode === 'h2h' ? 2 : 1;
    const names = (mode === 'h2h' ? settings.players : [settings.players[0]]).map(
      (n, i) => n.trim() || `Player ${i + 1}`,
    );
    setConfirmQuit(false);
    setGame({
      players: names.map((name) => ({ name, score: 0, correct: 0 })),
      deck: buildDeck(category, ROUNDS * count),
      turn: 0,
      last: null,
    });
    setScreen(count > 1 ? 'handoff' : 'play');
  };

  const goHome = () => {
    stopAnnouncer();
    setConfirmQuit(false);
    setGame(null);
    chal?.conn?.close();
    setChal(null);
    setScreen('home');
  };

  // TV remote / keyboard Back key.
  useEffect(() => {
    const onKey = (e) => {
      if (!isBackKey(e)) return;
      if (screen === 'settings' || screen === 'final' || screen === 'names' || screen === 'challenge-setup') {
        e.preventDefault();
        if (screen === 'final') goHome();
        else setScreen('home');
      } else if ((game && ['play', 'reveal', 'handoff'].includes(screen)) || screen === 'challenge') {
        e.preventDefault();
        setConfirmQuit(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, game]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTurnDone = useCallback((result) => {
    setGame((g) => {
      const active = g.turn % g.players.length;
      const players = g.players.map((p, i) =>
        i === active ? { ...p, score: p.score + result.points, correct: p.correct + (result.correct ? 1 : 0) } : p,
      );
      return { ...g, players, last: result };
    });
    setScreen('reveal');
  }, []);

  const nextTurn = () => {
    const turn = game.turn + 1;
    if (turn >= game.deck.length) {
      setScreen('final');
      return;
    }
    setGame({ ...game, turn, last: null });
    setScreen(game.players.length > 1 ? 'handoff' : 'play');
  };

  let content;
  if (!unlocked) {
    content = <Gate onUnlock={() => setUnlocked(true)} />;
  } else if (screen === 'names') {
    content = (
      <Names
        players={settings.players}
        setName={setName}
        onStart={startGame}
        onBack={() => setScreen('home')}
      />
    );
  } else if (screen === 'challenge-setup') {
    content = (
      <ChallengeSetup
        players={settings.players}
        setName={setName}
        category={category}
        onStart={(setup) => {
          setChal({ ...setup, key: Date.now() });
          if (setup.myName) setName(0, setup.myName);
          setScreen('challenge');
        }}
        onBack={() => setScreen('home')}
      />
    );
  } else if (screen === 'challenge' && chal) {
    content = (
      <ChallengeGame
        key={chal.key}
        setup={chal}
        settings={settings}
        onVoiceChange={(voice) => updateSettings({ voice })}
        paused={confirmQuit}
        onShowHome={() => setConfirmQuit(true)}
        onHome={goHome}
        onAgainLocal={() => setChal({ ...chal, key: Date.now() })}
      />
    );
  } else if (screen === 'settings') {
    content = <Settings settings={settings} update={updateSettings} onBack={() => setScreen('home')} />;
  } else if (!game || screen === 'home') {
    content = (
      <Home
        mode={mode}
        setMode={setMode}
        category={category}
        setCategory={setCategory}
        onStart={() => (mode === 'challenge' ? setScreen('challenge-setup') : mode === 'h2h' ? setScreen('names') : startGame())}
        onSettings={() => setScreen('settings')}
      />
    );
  } else {
    const n = game.players.length;
    const active = game.turn % n;
    const round = Math.floor(game.turn / n) + 1;
    const item = game.deck[game.turn];
    const header = (
      <Scorebar players={game.players} active={active} round={round} total={ROUNDS} onHome={() => setConfirmQuit(true)} />
    );
    if (screen === 'handoff') {
      content = <Handoff player={game.players[active]} round={round} total={ROUNDS} header={header} onReady={() => setScreen('play')} />;
    } else if (screen === 'play') {
      content = (
        <Play
          key={game.turn}
          item={item}
          seconds={settings.timer}
          voiceEnabled={settings.voice}
          onVoiceChange={(voice) => updateSettings({ voice })}
          header={header}
          onDone={onTurnDone}
          paused={confirmQuit}
        />
      );
    } else if (screen === 'reveal') {
      content = (
        <Reveal
          item={item}
          result={game.last}
          header={header}
          isLast={game.turn + 1 >= game.deck.length}
          onNext={nextTurn}
        />
      );
    } else {
      content = <Final players={game.players} rounds={ROUNDS} onAgain={startGame} onHome={goHome} />;
    }
  }

  return (
    <main className="app">
      <div className="stage" inert={confirmQuit}>{content}</div>
      {confirmQuit && <ConfirmQuit onQuit={goHome} onCancel={() => setConfirmQuit(false)} />}
    </main>
  );
}
