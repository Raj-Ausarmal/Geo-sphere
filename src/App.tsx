import { useState } from "react";

import { Home } from "./pages/Home";
import { Game, type GameResult } from "./pages/Game";
import { Explore } from "./pages/Explore";
import { Competitive } from "./pages/Competitive";

import { ResultsScreen } from "./components/game/ResultsScreen";
import { useProgressStore } from "./store/progressStore";

import type { GameReward } from "./store/progressStore";

type Screen =
  | "home"
  | "explore"
  | "game"
  | "results"
  | "competitive";

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");

  const [day, setDay] = useState<number>();
  const [result, setResult] = useState<GameResult>({
    score: 0,
    correct: 0,
    total: 10,
  });

  const [reward, setReward] = useState<GameReward | null>(null);

  function navigate(next: Screen) {
    window.scrollTo(0, 0);
    setScreen(next);
  }

  if (screen === "competitive") {
    return (
      <Competitive onBack={() => navigate("home")} />
    );
  }

  if (screen === "home") {
    return (
      <Home
        onStart={() => { setDay(undefined); navigate("game"); }}
        onDaily={date => { setDay(date); navigate("game"); }}
        onExplore={() => navigate("explore")}
        onCompetitive={() => navigate("competitive")}
      />
    );
  }

  if (screen === "explore") {
    return <Explore onHome={() => navigate("home")} />;
  }

  if (screen === "results") {
    return (
      <ResultsScreen
        {...result}
        reward={reward}
        onRestart={() => navigate("game")}
        onHome={() => navigate("home")}
      />
    );
  }

  return (
    <Game day={day}
      onHome={() => navigate("home")}
      onFinish={nextResult => {
        setResult(nextResult);

        const nextReward = useProgressStore
          .getState()
          .recordGame(nextResult);

        setReward(nextReward);
        navigate("results");
      }}
    />
  );
}