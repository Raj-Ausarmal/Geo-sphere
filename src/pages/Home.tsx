
import {
  Globe2,
  MapPin,
  Flag,
  Landmark,
  Play,
  Compass,
} from 'lucide-react';

import { useGameStore } from '../store/gameStore';
import type { Difficulty, Mode, Region } from '../types';

const modes: {
  id: Mode;
  title: string;
  copy: string;
  icon: typeof MapPin;
}[] = [
  {
    id: 'locator',
    title: 'Country locator',
    copy: 'Pin a country on the globe.',
    icon: MapPin,
  },
  {
    id: 'capital',
    title: 'Capital challenge',
    copy: 'Match nations to capitals.',
    icon: Landmark,
  },
  {
    id: 'flag',
    title: 'Flag challenge',
    copy: 'Recognise national flags.',
    icon: Flag,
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
  const {
    mode,
    difficulty,
    region,
    set,
  } = useGameStore();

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
                  onClick={() =>
                    set({ mode: modeItem.id })
                  }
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
              {levels.map(level => (
                <button
                  className={
                    difficulty === level ? 'active' : ''
                  }
                  onClick={() =>
                    set({ difficulty: level })
                  }
                  key={level}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label>Region</label>

            <select
              value={region}
              onChange={event =>
                set({
                  region: event.target.value as Region,
                })
              }
            >
              {regions.map(item => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="home-actions">
          <button
            className="primary start"
            onClick={onExplore}
          >
            <Compass />
            Explore the world
          </button>

          <button
            className="secondary start"
            onClick={onStart}
          >
            <Play fill="currentColor" />
            Play a quiz
          </button>
        </div>
      </section>
    </main>
  );
}