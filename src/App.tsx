
import { useState } from 'react';
import { Home } from './pages/Home';
import { Game } from './pages/Game';
import { Explore } from './pages/Explore';
import { ResultsScreen } from './components/game/ResultsScreen';

type Screen = 'home' | 'explore' | 'game' | 'results';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');

  const [result, setResult] = useState({
    score: 0,
    correct: 0,
    total: 10,
  });

  if (screen === 'home') {
    return (
      <Home
        onStart={() => setScreen('game')}
        onExplore={() => setScreen('explore')}
      />
    );
  }

  if (screen === 'explore') {
    return <Explore onHome={() => setScreen('home')} />;
  }

  if (screen === 'results') {
    return (
      <ResultsScreen
        {...result}
        onRestart={() => setScreen('game')}
        onHome={() => setScreen('home')}
      />
    );
  }

  return (
    <Game
      onFinish={nextResult => {
        setResult(nextResult);
        setScreen('results');
      }}
    />
  );
}