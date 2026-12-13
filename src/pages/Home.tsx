import {
  Globe2,
  MapPin,
  Flag,
  Landmark,
  Play,
  Compass,
  Trophy,
  Award,
  Layers,
  Timer,
  Heart,
  Brain,
  Ruler,
  Shapes,
} from 'lucide-react';

import { useGameStore } from '../store/gameStore';
import {
  useProgressStore,
  getLevelInfo,
} from '../store/progressStore';

import type { Difficulty, Mode, Region } from '../types';

const modes: {
  id: Mode;
  title: string;
  copy: string;
  icon: typeof MapPin;
}[] = [
  {
    id: 'locator',
    title: 'Country Locator',
    copy: 'Find countries on the interactive globe.',
    icon: MapPin,
  },
  {
    id: 'capital',
    title: 'Capital Challenge',
    copy: 'Match countries with their capitals.',
    icon: Landmark,
  },
  {
    id: 'flag',
    title: 'Flag Challenge',
    copy: 'Recognise national flags.',
    icon: Flag,
  },
  {
    id: 'continent',
    title: 'Continent Challenge',
    copy: 'Identify the continent of each country.',
    icon: Globe2,
  },
  {
    id: 'neighbour',
    title: 'Neighbour Challenge',
    copy: 'Discover which countries share borders.',
    icon: Layers,
  },
  {
    id: 'outline',
    title: 'Country Outline',
    copy: 'Identify countries from their shapes.',
    icon: Shapes,
  },
  {
    id: 'speed',
    title: 'Speed Run',
    copy: 'Answer as many questions as possible in 60 seconds.',
    icon: Timer,
  },
  {
    id: 'survival',
    title: 'Survival Mode',
    copy: 'One wrong answer and your game is over.',
    icon: Heart,
  },
  {
    id: 'memory',
    title: 'Memory Match',
    copy: 'Match country names with their flags.',
    icon: Brain,
  },
  {
    id: 'distance',
    title: 'Distance Challenge',
    copy: 'Test your knowledge of distances around the world.',
    icon: Ruler,
  },
];

const regions: Region[] = [
  'All',
  'Asia',
  'Europe',
  'Africa',
  'North America',
  'South America',
  'Oceania',
];

const levels: Difficulty[] = [
  'Easy',
  'Medium',
  'Hard',
  'Expert',
];

export function Home({
  onStart,
  onExplore,
}: {
  onStart: () => void;
  onExplore: () => void;
}) {
  const { mode, difficulty, region, set } = useGameStore();

  const progress = useProgressStore();

  const level = getLevelInfo(progress.totalXP);

  const accuracy =
    progress.totalQuestions > 0
      ? Math.round(
          (progress.correctAnswers / progress.totalQuestions) * 100
        )
      : 0;

  return (
    <main className="home">
      <nav>
        <span className="brand">
          <Globe2 />
          GeoSphere
        </span>

        <span className="nav-note">
          Explore. Discover. Master the world.
        </span>
      </nav>

      <section
        style={{
          maxWidth: '940px',
          margin: '30px auto',
          padding: '20px',
          border: '1px solid rgba(232,188,88,0.3)',
          borderRadius: '14px',
          background: 'rgba(18,43,43,0.65)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div className="eyebrow">YOUR EXPLORER PROFILE</div>

            <h2 style={{ margin: '8px 0' }}>
              {level.title}
            </h2>

            <span style={{ color: '#E8BC58' }}>
              Level {level.level}
            </span>
          </div>

          <div
            style={{
              textAlign: 'right',
              color: '#E8BC58',
            }}
          >
            <Trophy size={25} />

            <div style={{ fontSize: '23px', fontWeight: 700 }}>
              {progress.totalXP} XP
            </div>
          </div>
        </div>

        <div
          style={{
            height: '9px',
            background: '#263B3A',
            borderRadius: '20px',
            overflow: 'hidden',
            marginTop: '16px',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${level.progress}%`,
              background: '#E8BC58',
              borderRadius: '20px',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '8px',
            color: '#A9C3C0',
            fontSize: '12px',
          }}
        >
          <span>Level {level.level}</span>

          <span>
            {level.remaining > 0
              ? `${level.remaining} XP to next level`
              : 'Maximum level'}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '12px',
            marginTop: '22px',
          }}
        >
          <div>
            <strong style={{ fontSize: '23px' }}>
              {progress.gamesPlayed}
            </strong>

            <div style={{ color: '#A9C3C0', fontSize: '12px' }}>
              Games played
            </div>
          </div>

          <div>
            <strong style={{ fontSize: '23px' }}>
              {progress.correctAnswers}
            </strong>

            <div style={{ color: '#A9C3C0', fontSize: '12px' }}>
              Correct answers
            </div>
          </div>

          <div>
            <strong style={{ fontSize: '23px' }}>
              {accuracy}%
            </strong>

            <div style={{ color: '#A9C3C0', fontSize: '12px' }}>
              Accuracy
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid rgba(169,195,192,0.2)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ color: '#A9C3C0', fontSize: '13px' }}>
            <Award size={16} style={{ verticalAlign: 'middle' }} />
            {' '}
            {progress.achievements.length} achievements unlocked
          </span>

          <span style={{ color: '#E8BC58', fontSize: '13px' }}>
            Best score: {progress.bestScore}
          </span>
        </div>
      </section>

      <section className="hero">
        <div className="eyebrow">
          INTERACTIVE GEOGRAPHY
        </div>

        <h1>
          Know your world
          <br />
          <i>from every angle.</i>
        </h1>

        <p>
          Spin a living globe, trace borders,
          and turn curiosity into geography knowledge.
        </p>
      </section>

      <section className="setup">
        <div>
          <label>Choose your expedition</label>

          <div className="mode-grid">
            {modes.map(modeItem => {
              const Icon = modeItem.icon;

              return (
                <button
                  className={
                    mode === modeItem.id
                      ? 'mode selected'
                      : 'mode'
                  }
                  onClick={() => set({ mode: modeItem.id })}
                  key={modeItem.id}
                >
                  <Icon />

                  <strong>{modeItem.title}</strong>

                  <span>{modeItem.copy}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="chooser">
          <div>
            <label>Difficulty</label>

            <div className="pills">
              {levels.map(levelItem => (
                <button
                  className={
                    difficulty === levelItem ? 'active' : ''
                  }
                  onClick={() => set({ difficulty: levelItem })}
                  key={levelItem}
                >
                  {levelItem}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label>Region</label>

            <select
              value={region}
              onChange={event =>
                set({ region: event.target.value as Region })
              }
            >
              {regions.map(item => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="home-actions">
          <button className="primary start" onClick={onExplore}>
            <Compass />
            Explore the world
          </button>

          <button className="secondary start" onClick={onStart}>
            <Play fill="currentColor" />
            Play a quiz
          </button>
        </div>
      </section>
    </main>
  );
}