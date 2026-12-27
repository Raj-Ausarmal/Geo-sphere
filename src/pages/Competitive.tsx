import { useState } from "react";
import {
  Trophy,
  Flame,
  Medal,
  Target,
  Crown,
  ArrowLeft,
  Zap,
} from "lucide-react";

import { countries } from "../data/countries";

type Player = {
  name: string;
  xp: number;
  streak: number;
  lastPlayed: number;
  dailyScore: number;
  bestScore: number;
  games: number;
};

type Question = {
  question: string;
  options: string[];
  answer: string;
};

const STORAGE_KEY = "geosphere-competitive-v1";

const ranks = [
  { name: "Bronze", xp: 0, color: "#CD7F32" },
  { name: "Silver", xp: 1000, color: "#A5B4C5" },
  { name: "Gold", xp: 3000, color: "#FBBF24" },
  { name: "Platinum", xp: 6000, color: "#2DD4BF" },
  { name: "Diamond", xp: 10000, color: "#38BDF8" },
  { name: "Master", xp: 16000, color: "#A78BFA" },
  { name: "Grandmaster", xp: 25000, color: "#FB7185" },
  { name: "Legendary", xp: 40000, color: "#F97316" },
];

function getRank(xp: number) {
  return [...ranks].reverse().find(rank => xp >= rank.xp)
    ?? ranks[0];
}

function getDay() {
  // Reset daily challenges at midnight in India.
  return Math.floor((Date.now() + 19800000) / 86400000);
}

function loadPlayers(): Player[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const data = saved ? JSON.parse(saved) : [];

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function seededRandom(seed: number) {
  let state = seed >>> 0;

  return function () {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function generateDailyQuestions(day: number): Question[] {
  const random = seededRandom(day);

  function shuffle<T>(items: T[]): T[] {
    const copy = [...items];

    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
  }

  const selected = shuffle(countries).slice(0, 10);

  return selected.map((country, index) => {
    const others = countries.filter(c => c.id !== country.id);

    let question: string;
    let answer: string;
    let wrong: string[];

    if (index % 3 === 0) {
      question = `What is the capital of ${country.name}?`;
      answer = country.capital;
      wrong = others.map(c => c.capital);
    } else if (index % 3 === 1) {
      question = `${country.capital} is the capital of which country?`;
      answer = country.name;
      wrong = others.map(c => c.name);
    } else {
      question = `Which continent is ${country.name} in?`;
      answer = country.region;
      wrong = others.map(c => c.region);
    }

    const distractors = shuffle(
      [...new Set(wrong)].filter(value => value !== answer)
    ).slice(0, 3);

    return {
      question,
      answer,
      options: shuffle([answer, ...distractors]),
    };
  });
}

export function Competitive({
  onBack,
}: {
  onBack: () => void;
}) {
  const [players, setPlayers] = useState<Player[]>(loadPlayers);

  const [name, setName] = useState("");
  const [activeName, setActiveName] = useState("");

  const [screen, setScreen] = useState<
    "lobby" | "playing" | "results"
  >("lobby");

  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [earnedXP, setEarnedXP] = useState(0);
  const [error, setError] = useState("");
  const [roundDay, setRoundDay] = useState(getDay);

  const today = getDay();

  const currentPlayer = players.find(
    player =>
      player.name.toLowerCase() === activeName.toLowerCase()
  );

  const leaderboard = [...players]
    .filter(player => player.lastPlayed === today)
    .sort((a, b) => b.dailyScore - a.dailyScore);

  function startChallenge() {
    const cleanName = name.trim();

    if (cleanName.length < 2 || cleanName.length > 20) {
      setError("Enter a player name between 2 and 20 characters.");
      return;
    }

    const latestPlayers = loadPlayers();
    setPlayers(latestPlayers);

    const existing = latestPlayers.find(
      player =>
        player.name.toLowerCase() === cleanName.toLowerCase()
    );

    const day = getDay();

    if (existing?.lastPlayed === day) {
      setError("You have already completed today's challenge.");
      return;
    }

    setActiveName(existing?.name ?? cleanName);
    setRoundDay(day);
    setQuestions(generateDailyQuestions(day));
    setIndex(0);
    setScore(0);
    setCorrect(0);
    setCombo(0);
    setSelected(null);
    setError("");
    setScreen("playing");
  }

  function handleAnswer(option: string) {
    if (selected !== null) return;

    setSelected(option);

    const isCorrect = option === questions[index].answer;

    if (isCorrect) {
      setScore(previous => previous + 100 + combo * 20);
      setCorrect(previous => previous + 1);
      setCombo(previous => previous + 1);
    } else {
      setCombo(0);
    }
  }

  function finishGame() {
    const latestPlayers = loadPlayers();

    const previous = latestPlayers.find(
      player =>
        player.name.toLowerCase() === activeName.toLowerCase()
    );

    if (previous && previous.lastPlayed >= roundDay) {
      setPlayers(latestPlayers);
      setError("This challenge has already been recorded.");
      setScreen("lobby");
      return;
    }

    const newStreak =
      previous?.lastPlayed === roundDay - 1
        ? previous.streak + 1
        : 1;

    const perfectBonus = correct === questions.length ? 500 : 0;
    const streakBonus = Math.min(newStreak * 25, 250);

    const reward = score + perfectBonus + streakBonus;

    const updatedPlayer: Player = {
      name: activeName,
      xp: (previous?.xp ?? 0) + reward,
      streak: newStreak,
      lastPlayed: roundDay,
      dailyScore: score,
      bestScore: Math.max(previous?.bestScore ?? 0, score),
      games: (previous?.games ?? 0) + 1,
    };

    const updatedPlayers = [
      ...latestPlayers.filter(
        player =>
          player.name.toLowerCase() !== activeName.toLowerCase()
      ),
      updatedPlayer,
    ];

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedPlayers)
      );
    } catch {
      setError("Unable to save progress. Check browser storage.");
      return;
    }

    setPlayers(updatedPlayers);
    setEarnedXP(reward);
    setScreen("results");
  }

  function nextQuestion() {
    if (selected === null) return;

    if (index + 1 === questions.length) {
      finishGame();
    } else {
      setIndex(previous => previous + 1);
      setSelected(null);
    }
  }

  if (screen === "playing") {
    const current = questions[index];

    return (
      <main className="competitive-page">
        <div className="competitive-container">
          <div className="competitive-top">
            <button
              className="comp-back"
              onClick={() => setScreen("lobby")}
            >
              <ArrowLeft size={18} />
              Exit
            </button>

            <span>{activeName}</span>

            <span>
              <Trophy size={18} /> {score}
            </span>
          </div>

          <div className="competitive-card">
            <div className="competitive-top">
              <span>
                Question {index + 1} of {questions.length}
              </span>

              <span className="combo-label">
                <Flame size={20} />
                {combo} Combo
              </span>
            </div>

            <div className="comp-progress">
              <div
                style={{
                  width: `${
                    ((index + (selected !== null ? 1 : 0)) /
                      questions.length) *
                    100
                  }%`,
                }}
              />
            </div>

            <h2>{current.question}</h2>

            <div className="comp-options">
              {current.options.map((option, i) => (
                <button
                  key={option}
                  disabled={selected !== null}
                  onClick={() => handleAnswer(option)}
                  className={
                    selected !== null
                      ? option === current.answer
                        ? "comp-option comp-correct"
                        : option === selected
                          ? "comp-option comp-wrong"
                          : "comp-option comp-muted"
                      : "comp-option"
                  }
                >
                  <span>{String.fromCharCode(65 + i)}</span>
                  {option}
                </button>
              ))}
            </div>

            {selected !== null && (
              <div className="comp-feedback">
                <strong>
                  {selected === current.answer
                    ? "Excellent! Correct answer."
                    : `Correct answer: ${current.answer}`}
                </strong>

                <button
                  className="comp-primary"
                  onClick={nextQuestion}
                >
                  {index + 1 === questions.length
                    ? "View results"
                    : "Next question →"}
                </button>
              </div>
            )}

            {error && <p className="comp-error">{error}</p>}
          </div>
        </div>
      </main>
    );
  }

  if (screen === "results") {
    const rank = getRank(currentPlayer?.xp ?? 0);

    return (
      <main className="competitive-page">
        <div className="competitive-container">
          <div className="competitive-card comp-results">
            <Crown size={65} color="#FBBF24" />

            <h1>Challenge Complete!</h1>

            <p>{activeName}</p>

            <div className="comp-score">{score}</div>

            <p>POINTS EARNED</p>

            <div className="comp-stat-grid">
              <div>
                <Target />
                <strong>{correct}/{questions.length}</strong>
                <small>Correct answers</small>
              </div>

              <div>
                <Zap />
                <strong>+{earnedXP}</strong>
                <small>XP earned</small>
              </div>

              <div>
                <Flame />
                <strong>{currentPlayer?.streak}</strong>
                <small>Day streak</small>
              </div>

              <div>
                <Medal />
                <strong style={{ color: rank.color }}>
                  {rank.name}
                </strong>
                <small>Current rank</small>
              </div>
            </div>

            <button
              className="comp-primary"
              onClick={() => {
                setName("");
                setError("");
                setScreen("lobby");
              }}
            >
              View Leaderboard
            </button>

            <button className="comp-back" onClick={onBack}>
              Return Home
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="competitive-page">
      <div className="competitive-container">
        <button className="comp-back" onClick={onBack}>
          <ArrowLeft size={18} />
          Back to Home
        </button>

        <div className="comp-heading">
          <Trophy size={48} color="#FBBF24" />
          <h1>Competitive Arena</h1>
          <p>One daily challenge. Ten questions. Compete for glory.</p>
        </div>

        <section className="competitive-card">
          <h2>Daily Challenge</h2>

          <p>
            Everyone receives the same questions today.
            A new challenge unlocks at midnight IST.
          </p>

          <input
            className="comp-input"
            placeholder="Enter your player name"
            value={name}
            maxLength={20}
            onChange={event => {
              setName(event.target.value);
              setError("");
            }}
          />

          {error && <p className="comp-error">{error}</p>}

          <button
            className="comp-primary"
            onClick={startChallenge}
          >
            <Zap size={19} />
            Start Daily Challenge
          </button>
        </section>

        <section className="competitive-card">
          <h2>
            <Trophy size={23} color="#FBBF24" />
            Today's Leaderboard
          </h2>

          <p>Players on this browser</p>

          {leaderboard.length === 0 ? (
            <p>No scores yet. Be the first to play!</p>
          ) : (
            leaderboard.map((player, position) => {
              const rank = getRank(player.xp);

              return (
                <div className="leaderboard-row" key={player.name}>
                  <span className="leader-position">
                    {position === 0
                      ? "🥇"
                      : position === 1
                        ? "🥈"
                        : position === 2
                          ? "🥉"
                          : `#${position + 1}`}
                  </span>

                  <div className="leader-name">
                    <strong>{player.name}</strong>

                    <small style={{ color: rank.color }}>
                      {rank.name} · {player.streak} day streak
                    </small>
                  </div>

                  <strong className="leader-score">
                    {player.dailyScore} pts
                  </strong>
                </div>
              );
            })
          )}
        </section>

        <section className="competitive-card">
          <h2>Rank Progression</h2>

          <div className="rank-grid">
            {ranks.map(rank => (
              <div key={rank.name}>
                <Medal size={28} color={rank.color} />

                <strong style={{ color: rank.color }}>
                  {rank.name}
                </strong>

                <small>{rank.xp.toLocaleString()} XP</small>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}