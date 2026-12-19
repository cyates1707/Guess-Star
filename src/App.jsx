import { useCallback, useEffect, useState } from 'react';
import Play from './components/Play.jsx';
import { Home, Settings, Handoff, Reveal, Final, Scorebar } from './components/Menus.jsx';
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

  useEffect(() => configureSound({ sound: settings.sound, announcer: settings.announcer }), [settings.sound, settings.announcer]);

  const updateSettings = (patch) =>
    setSettings((s) => {
      const next = { ...s, ...patch };
      saveSettings(next);
      return next;
    });

  const startGame = () => {
    const count = mode === 'h2h' ? 2 : 1;
    const names = mode === 'h2h' ? settings.players : [settings.players[0] || 'You'];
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
    setGame(null);
    setScreen('home');
  };

  // TV remote / keyboard Back key.
  useEffect(() => {
    const onKey = (e) => {
      if (!isBackKey(e)) return;
      if (screen === 'settings' || screen === 'final') {
        e.preventDefault();
        setScreen('home');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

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
  if (screen === 'settings') {
    content = <Settings settings={settings} update={updateSettings} onBack={() => setScreen('home')} />;
  } else if (!game || screen === 'home') {
    content = (
      <Home
        mode={mode}
        setMode={setMode}
        category={category}
        setCategory={setCategory}
        onStart={startGame}
        onSettings={() => setScreen('settings')}
      />
    );
  } else {
    const n = game.players.length;
    const active = game.turn % n;
    const round = Math.floor(game.turn / n) + 1;
    const item = game.deck[game.turn];
    const header = <Scorebar players={game.players} active={active} round={round} total={ROUNDS} />;
    if (screen === 'handoff') {
      content = <Handoff player={game.players[active]} round={round} total={ROUNDS} onReady={() => setScreen('play')} onQuit={goHome} />;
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
          onQuit={goHome}
        />
      );
    } else {
      content = <Final players={game.players} rounds={ROUNDS} onAgain={startGame} onHome={goHome} />;
    }
  }

  return <main className="app">{content}</main>;
}
