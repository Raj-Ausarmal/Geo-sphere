
import { useState } from 'react';

import { Home } from './pages/Home';
import { Game, type GameResult } from './pages/Game';
import { Explore } from './pages/Explore';

import { ResultsScreen } from './components/game/ResultsScreen';
import { useProgressStore } from './store/progressStore';

import type { GameReward } from './store/progressStore';

type Screen = 'home' | 'explore' | 'game' | 'results';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');

  const [result, setResult] = useState<GameResult>({
    score: 0,
    correct: 0,
    total: 10,
  });

  const [reward, setReward] = useState<GameReward | null>(null);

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
        reward={reward}
        onRestart={() => setScreen('game')}
        onHome={() => setScreen('home')}
      />
    );
  }

  return (
    <Game onHome={() => setScreen('home')}
      onFinish={nextResult => {
        setResult(nextResult);

        const nextReward = useProgressStore
          .getState()
          .recordGame(nextResult);

        setReward(nextReward);
        setScreen('results');
      }}
    />
  );
}
