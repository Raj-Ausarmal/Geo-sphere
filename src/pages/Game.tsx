import { useEffect, useMemo, useRef, useState } from 'react';

import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Volume2,
  VolumeX,
} from 'lucide-react';

import { Earth } from '../components/globe/Earth';
import type { GlobeControlsHandle } from '../components/globe/GlobeControls';

import { QuestionPanel } from '../components/game/QuestionPanel';
import { ScoreBoard } from '../components/game/ScoreBoard';
import { Timer } from '../components/game/Timer';
import { AnswerOptions } from '../components/game/AnswerOptions';

import { useGameStore } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';

import { pool, question } from '../utils/game';

import {
  getSoundEnabled,
  setSoundEnabled,
  playCorrectSound,
  playWrongSound,
} from '../utils/sounds';

const questionModes = [
  'capital',
  'flag',
  'continent',
  'neighbour',
  'outline',
] as const;

export function Game({
  onFinish,
}: {
  onFinish: (result: {
    score: number;
    correct: number;
    total: number;
  }) => void;
}) {
  const { mode, difficulty, region } = useGameStore();

  const discoverCountry = useProgressStore(
    state => state.discoverCountry
  );

  const globeRef = useRef<GlobeControlsHandle>(null);

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const finishedRef = useRef(false);

  const [soundOn, setSoundOn] = useState(getSoundEnabled);

  const toggleSound = () => {
    const next = !soundOn;

    setSoundOn(next);
    setSoundEnabled(next);
  };

  const questions = useMemo(
    () => pool(region, difficulty, mode).slice(0, 10),
    [region, difficulty, mode]
  );

  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [seconds, setSeconds] = useState(45);
  const [feedback, setFeedback] = useState<string>();

  const country = questions[idx];

  const progress = questions.length
    ? ((idx + 1) / questions.length) * 100
    : 0;

  // Generate questions only for supported question modes.
  const q = useMemo(() => {
    if (
      !country ||
      !questionModes.includes(
        mode as (typeof questionModes)[number]
      )
    ) {
      return undefined;
    }

    return question(
      country,
      mode as (typeof questionModes)[number]
    );
  }, [country, mode]);

  const answer = (ok: boolean) => {
    if (feedback || finishedRef.current || !country) return;

    setAnswered(a => a + 1);

    setFeedback(
      ok
        ? 'Correct — excellent work!'
        : 'Not quite — here is the correct answer.'
    );

    if (ok) {
      playCorrectSound();

      discoverCountry(country.id);

      setCorrect(c => c + 1);
      setScore(s => s + 100 + streak * 25);
      setStreak(s => s + 1);
    } else {
      playWrongSound();

      setStreak(0);
    }

    timeoutRef.current = setTimeout(() => {
      if (idx + 1 >= questions.length) {
        finishedRef.current = true;

        onFinish({
          score: score + (ok ? 100 + streak * 25 : 0),
          correct: correct + (ok ? 1 : 0),
          total: questions.length,
        });
      } else {
        setIdx(i => i + 1);
      }
    }, 1200);
  };

  useEffect(() => {
    setSeconds(45);
    setFeedback(undefined);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [idx]);

  useEffect(() => {
    if (feedback || finishedRef.current) return;

    const timer = setInterval(() => {
      setSeconds(s => Math.max(0, s - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [feedback, idx]);

  useEffect(() => {
    if (
      seconds === 0 &&
      !feedback &&
      !finishedRef.current
    ) {
      answer(false);
    }
  }, [seconds, feedback]);

  useEffect(() => {
    if (!country && !finishedRef.current) {
      finishedRef.current = true;

      onFinish({
        score,
        correct,
        total: questions.length,
      });
    }
  }, [
    country,
    score,
    correct,
    questions.length,
    onFinish,
  ]);

  const selected = (id: number) => {
    answer(id === country?.id);
  };

  const pick = (value: string) => {
    if (!country || !q) return;

    const correctAnswer =
      mode === 'capital'
        ? country.capital
        : mode === 'flag'
          ? country.code
          : mode === 'continent'
            ? country.region
            : q.answer;

    answer(value === correctAnswer);
  };

  if (!country) return null;

  const showOptions = questionModes.includes(
    mode as (typeof questionModes)[number]
  );

  return (
    <main className="game">
      <header>
        <span className="brand">GeoSphere</span>

        <ScoreBoard
          score={score}
          streak={streak}
          answered={answered}
          correct={correct}
        />

        <Timer seconds={seconds} />
      </header>

      <div className="question-progress">
        <div className="progress-info">
          <span>
            Question {idx + 1} of {questions.length}
          </span>

          <span>{Math.round(progress)}%</span>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="game-layout">
        <div className="globe-wrap">
          <Earth
            ref={globeRef}
            highlight={
              feedback && mode === 'locator'
                ? country.id
                : undefined
            }
            onCountry={
              mode === 'locator'
                ? selected
                : undefined
            }
            reset={0}
          />

          <div className="globe-tools">
            <button
              aria-label="Reset globe"
              title="Reset globe"
              onClick={() => globeRef.current?.reset()}
            >
              <RotateCcw />
            </button>

            <button
              aria-label="Zoom in"
              title="Zoom in"
              onClick={() => globeRef.current?.zoomIn()}
            >
              <ZoomIn />
            </button>

            <button
              aria-label="Zoom out"
              title="Zoom out"
              onClick={() => globeRef.current?.zoomOut()}
            >
              <ZoomOut />
            </button>

            <button
              aria-label={
                soundOn ? 'Mute sounds' : 'Enable sounds'
              }
              title={
                soundOn ? 'Mute sounds' : 'Enable sounds'
              }
              onClick={toggleSound}
            >
              {soundOn ? <Volume2 /> : <VolumeX />}
            </button>
          </div>

          <div className="globe-caption">
            DRAG TO ROTATE · SCROLL TO ZOOM
          </div>
        </div>

        <aside>
          <QuestionPanel
            mode={mode}
            country={country}
            index={idx}
            total={questions.length}
          />

          {showOptions && q && (
            <AnswerOptions
              options={q.choices}
              mode={mode}
              onPick={pick}
              answer={feedback ? q.answer : undefined}
              disabled={!!feedback}
            />
          )}

          <div
            className={
              feedback?.startsWith('Correct')
                ? 'feedback success'
                : feedback
                  ? 'feedback fail'
                  : 'feedback'
            }
            style={{
              fontSize: feedback?.startsWith('Correct')
                ? '32px'
                : '16px',

              fontWeight: feedback?.startsWith('Correct')
                ? 700
                : 400,

              lineHeight: 1.3,
            }}
          >
            {feedback}
          </div>
        </aside>
      </div>
    </main>
  );
}