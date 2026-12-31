import { useState } from 'react';
import { QuizGame, type Review } from '../../pages/Game';

import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Home,
  Trophy,
  Sparkles,
  TrendingUp,
  Award,
} from 'lucide-react';

import {
  getLevelInfo,
  ACHIEVEMENTS,
  type GameReward,
} from '../../store/progressStore';

import {ShareDaily} from '../ExplorerHub';
export function ResultsScreen({
  day,
  score,
  correct,
  total,
  reward,
  review,
  onRestart,
  onHome,
}: {
  day?: number;
  score: number;
  correct: number;
  total: number;
  reward: GameReward | null;
  review?: Review[];
  onRestart: () => void;
  onHome: () => void;
}) {
  const [practising, setPractising] = useState(false);
  const [remaining, setRemaining] = useState<Review[] | null>(null);
  const missed = review?.filter(entry => !entry.ok) ?? [];
  const queue = remaining ?? missed;

  function showResults() {
    setPractising(false);
    window.scrollTo(0, 0);
  }

  if (practising) {
    return <QuizGame
      practice={queue.map(entry => entry.item)}
      onHome={showResults}
      onFinish={result => {
        setRemaining(result.review?.filter(entry => !entry.ok) ?? []);
        showResults();
      }}
    />;
  }

  const accuracy = total > 0
    ? Math.round((correct / total) * 100)
    : 0;

  const levelInfo = getLevelInfo(reward?.totalXP ?? 0);

  const unlocked = ACHIEVEMENTS.filter(item =>
    reward?.newAchievements.includes(item.id)
  );

  return (
    <main className="results">
      <div className="eyebrow">EXPEDITION COMPLETE</div>

      <h1>
        {accuracy === 100
          ? 'Perfect exploration!'
          : 'Nice exploring.'}
      </h1>

      <p>
        You answered {correct} of {total} questions correctly.
      </p>

      <div className="result-score">
        {score}
        <small>points</small>
      </div>

      <section
        style={{
          maxWidth: '520px',
          margin: '28px auto',
          padding: '24px',
          border: '1px solid rgba(232,188,88,0.35)',
          borderRadius: '16px',
          background: 'rgba(18,43,43,0.75)',
          textAlign: 'left',
        }}
      >
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <strong style={{ color: '#E8BC58' }}>
            <Sparkles size={17} style={{ verticalAlign: 'middle' }} /> XP EARNED
          </strong>

          <strong style={{ fontSize: '25px', color: '#E8BC58' }}>
            +{reward?.xpEarned ?? 0} XP
          </strong>
        </div>

        <div style={{ marginTop: '22px' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '12px',
          }}>
            <strong>
              Level {levelInfo.level} · {levelInfo.title}
            </strong>
            <span>{reward?.totalXP ?? 0} XP</span>
          </div>

          <div style={{
            height: '9px',
            background: '#263B3A',
            borderRadius: '20px',
            marginTop: '12px',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: `${levelInfo.progress}%`,
              background: '#E8BC58',
              borderRadius: '20px',
              transition: 'width 0.5s',
            }} />
          </div>

          <small style={{ color: '#A9C3C0' }}>
            {levelInfo.remaining > 0
              ? `${levelInfo.remaining} XP until next level`
              : 'Maximum level reached!'}
          </small>
        </div>

        {reward?.leveledUp && (
          <div style={{
            marginTop: '20px',
            padding: '13px',
            background: 'rgba(232,188,88,0.12)',
            borderRadius: '10px',
            color: '#E8BC58',
          }}>
            <Trophy size={20} style={{ verticalAlign: 'middle' }} />
            {' '}LEVEL UP! Welcome to Level {reward.level}.
          </div>
        )}

        {unlocked.length > 0 && (
          <div style={{ marginTop: '22px' }}>
            <strong>
              <Award size={17} style={{ verticalAlign: 'middle' }} />
              {' '}NEW ACHIEVEMENTS
            </strong>

            {unlocked.map(item => (
              <div key={item.id} style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                marginTop: '14px',
              }}>
                <span style={{ fontSize: '28px' }}>{item.icon}</span>
                <div>
                  <strong>{item.title}</strong>
                  <div style={{ color: '#A9C3C0', fontSize: '13px' }}>
                    {item.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '10px',
        marginBottom: '20px',
        flexWrap: 'wrap',
      }}>
        <span><TrendingUp size={16} style={{ verticalAlign: 'middle' }} /> {accuracy}% accuracy</span>
      </div>

      {missed.length > 0 && (
        <section className="result-review" aria-label="Missed questions">
          <h2>{queue.length ? 'Practise your mistakes' : 'All caught up!'}</h2>
          <p>{queue.length
            ? 'Retry the questions you missed at your own pace. Your original score and XP stay the same.'
            : 'You answered every missed question correctly in practice.'}</p>
          {!!queue.length && (
            <button className="primary" onClick={() => {
              window.scrollTo(0, 0);
              setPractising(true);
            }}>
              <RotateCcw size={17}/> Retry {queue.length} missed {queue.length === 1 ? 'question' : 'questions'}
            </button>
          )}
        </section>
      )}
      {!!review?.length && (
        <section className="result-review">
          <h2>Expedition review</h2>
          {review.map((entry,index) => (
            <div key={index} className={'review-entry '+(entry.ok?'':'missed')}>
              {entry.ok ? <CheckCircle2 aria-label="Correct" size={18}/> : <XCircle aria-label="Missed" size={18}/>}
              <div><strong>{entry.prompt}</strong><small>Correct answer: {entry.answer}</small></div>
            </div>
          ))}
        </section>
      )}
      <div className="result-actions">
        {day!==undefined ? <ShareDaily day={day} correct={correct}/> : <button className="primary" onClick={onRestart}>
          <RotateCcw /> Play again
        </button>}

        <button className="secondary" onClick={onHome}>
          <Home /> Home
        </button>
      </div>
    </main>
  );
}
