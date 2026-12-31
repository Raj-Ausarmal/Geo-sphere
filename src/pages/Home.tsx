import { useState } from "react";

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
  ArrowRight,
  Check,
  Sparkles,
  Map,
  ChevronDown,
} from "lucide-react";

import { useGameStore } from "../store/gameStore";

import {
  useProgressStore,
  getLevelInfo,
  ACHIEVEMENTS,
} from "../store/progressStore";

import { AtlasArt } from "../components/globe/AtlasArt";
import { countries } from "../data/countries";
import { pool } from "../utils/game";

import type {
  Difficulty,
  Mode,
  Region,
} from "../types";

// ==========================================
// GAME MODES
// ==========================================

export const modes: {
  id: Mode;
  title: string;
  copy: string;
  icon: typeof MapPin;
  color: string;
}[] = [
  {
    id: "locator",
    title: "Country locator",
    copy: "Find nations on a live 3D globe.",
    icon: MapPin,
    color: "mint",
  },
  {
    id: "capital",
    title: "Capitals",
    copy: "Travel from capital to capital.",
    icon: Landmark,
    color: "blue",
  },
  {
    id: "flag",
    title: "Flags",
    copy: "Recognise flags from around the world.",
    icon: Flag,
    color: "gold",
  },
  {
    id: "continent",
    title: "Continents",
    copy: "Place each nation on its continent.",
    icon: Globe2,
    color: "violet",
  },
  {
    id: "neighbour",
    title: "Borders",
    copy: "Discover who shares a border.",
    icon: Layers,
    color: "blue",
  },
  {
    id: "outline",
    title: "Silhouettes",
    copy: "Identify a country by its shape.",
    icon: Shapes,
    color: "mint",
  },
  {
    id: "speed",
    title: "Speed run",
    copy: "Race the clock in a 60-second sprint.",
    icon: Timer,
    color: "gold",
  },
  {
    id: "survival",
    title: "Survival",
    copy: "One mistake ends your expedition.",
    icon: Heart,
    color: "red",
  },
  {
    id: "memory",
    title: "Memory match",
    copy: "Pair national flags with country names.",
    icon: Brain,
    color: "violet",
  },
  {
    id: "distance",
    title: "Distance",
    copy: "Estimate distances between nations.",
    icon: Ruler,
    color: "blue",
  },
];

// ==========================================
// REGIONS
// ==========================================

const regions: Region[] = [
  "All",
  "Asia",
  "Europe",
  "Africa",
  "North America",
  "South America",
  "Oceania",
];

// ==========================================
// DIFFICULTY LEVELS
// ==========================================

const levels: Difficulty[] = [
  "Easy",
  "Medium",
  "Hard",
  "Expert",
];

// ==========================================
// HOME COMPONENT PROPERTIES
// ==========================================

import {ExplorerHub} from '../components/ExplorerHub';
interface HomeProps {
  onDaily: (date:number)=>void;
  onStart: () => void;
  onExplore: () => void;
  onCompetitive: () => void;
}

// ==========================================
// HOME COMPONENT
// ==========================================

export function Home({
  onDaily,
  onStart,
  onExplore,
  onCompetitive,
}: HomeProps) {
  const {
    mode,
    difficulty,
    region,
    set,
  } = useGameStore();

  const profile = useProgressStore();

  const level = getLevelInfo(profile.totalXP);

  const accuracy = profile.totalQuestions
    ? Math.round(
        (profile.correctAnswers /
          profile.totalQuestions) *
          100
      )
    : 0;

  const [badges, setBadges] = useState(false);

  const count = pool(
    region,
    difficulty,
    mode
  ).length;

  const selected =
    modes.find(item => item.id === mode) ??
    modes[0];

  const SelectedIcon = selected.icon;

  // ==========================================
  // GAME MODE INFORMATION
  // ==========================================

  function getModeSummary() {
    if (!count) {
      return "No eligible countries";
    }

    switch (mode) {
      case "speed":
        return "60-second sprint";

      case "survival":
        return "Play until your first mistake";

      case "memory":
        return "Match every pair";

      default:
        return `${Math.min(count, 10)} questions`;
    }
  }

  // ==========================================
  // SCROLL TO GAME MODES
  // ==========================================

  function scrollToExpeditions() {
    document
      .getElementById("expeditions")
      ?.scrollIntoView({
        behavior: "smooth",
      });
  }

  // ==========================================
  // USER INTERFACE
  // ==========================================

  return (
    <main className="dashboard">

      {/* NAVIGATION BAR */}

      <nav className="dash-nav">
        <div className="wordmark">
          <div className="logo-mark">
            <Globe2 size={23} />
          </div>

          <span>
            geo<span>sphere</span>
          </span>
        </div>

        <div className="nav-actions">
          <button
            className="nav-link"
            onClick={onExplore}
            aria-label="World atlas"
          >
            <Compass size={17} />
            World atlas
          </button>

          <button
            className="profile-chip"
            onClick={() => setBadges(!badges)}
            aria-expanded={badges}
          >
            <Award size={19} />
            Level {level.level}
          </button>
        </div>
      </nav>

      <div className="dash-content">

        {/* HERO SECTION */}

        <section className="dash-hero">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span />
              THE GEOGRAPHY EXPERIENCE
            </div>

            <h1>
              One planet.
              <br />
              <em>Endless discovery.</em>
            </h1>

            <p>
              Explore every corner of the world.
              Challenge what you know, master the map,
              and build your own explorer legacy.
            </p>

            <div className="hero-actions">

              {/* COMPETITIVE ARENA BUTTON */}

              <button
                className="competitive-launch"
                onClick={onCompetitive}
              >
                <Trophy size={19} />
                Competitive Arena
              </button>

              {/* EXPEDITION BUTTON */}

              <button
                className="primary"
                onClick={scrollToExpeditions}
              >
                Choose an expedition
                <ArrowRight size={18} />
              </button>

              {/* EXPLORE BUTTON */}

              <button
                className="secondary"
                onClick={onExplore}
              >
                <Compass size={17} />
                Explore freely
              </button>
            </div>
          </div>

          {/* EARTH ILLUSTRATION */}

          <div className="hero-planet">
            <div className="planet-orbit" />

            <AtlasArt />

            <div className="planet-tag">
              <span className="live-dot" />

              Interactive 3D atlas

              <small>
                Rotate · Zoom · Discover
              </small>
            </div>
          </div>
        </section>

        <ExplorerHub onDaily={onDaily}/>
        {/* PLAYER PROFILE */}

        <section className="profile-strip">

          {/* EXPLORER RANK */}

          <div className="profile-identity">
            <div className="avatar">
              {profile.avatar}
            </div>

            <div>
              <small>
                {profile.explorer} · RANK
              </small>

              <strong>
                {level.title}
              </strong>

              <div className="xp-bar">
                <span
                  style={{
                    width: `${level.progress}%`,
                  }}
                />
              </div>

              <small>
                {profile.totalXP.toLocaleString()} XP
                {" · "}
                {level.remaining > 0
                  ? `${level.remaining.toLocaleString()} to next rank`
                  : "Maximum rank reached"}
              </small>
            </div>
          </div>

          {/* BEST SCORE */}

          <div>
            <Trophy size={18} />

            <strong>
              {profile.bestScore.toLocaleString()}
            </strong>

            <small>
              BEST SCORE
            </small>
          </div>

          {/* COUNTRIES DISCOVERED */}

          <div>
            <Map size={18} />

            <strong>
              {profile.discoveredCountryIds.length}

              <span>
                {" / "}
                {countries.length}
              </span>
            </strong>

            <small>
              COUNTRIES FOUND
            </small>
          </div>

          {/* ACCURACY */}

          <div>
            <Sparkles size={18} />

            <strong>
              {accuracy}%
            </strong>

            <small>
              LIFETIME ACCURACY
            </small>
          </div>

          {/* ACHIEVEMENTS */}

          <button
            className="profile-achievements"
            onClick={() => setBadges(!badges)}
            aria-expanded={badges}
          >
            <Award size={19} />

            <strong>
              {profile.achievements.length}

              <span>
                {" / "}
                {ACHIEVEMENTS.length}
              </span>
            </strong>

            <small>
              ACHIEVEMENTS

              <ChevronDown
                size={12}
                style={{
                  transform: badges
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition: "transform 0.3s ease",
                }}
              />
            </small>
          </button>
        </section>

        {/* ACHIEVEMENT PANEL */}

        {badges && (
          <section className="achievement-panel">
            <h2>Your achievements</h2>

            <div className="achievement-grid">
              {ACHIEVEMENTS.map(achievement => {
                const unlocked =
                  profile.achievements.includes(
                    achievement.id
                  );

                return (
                  <article
                    key={achievement.id}
                    className={
                      unlocked ? "earned" : "locked"
                    }
                  >
                    <Award size={22} />

                    <div>
                      <strong>
                        {achievement.title}
                      </strong>

                      <small>
                        {achievement.description}
                      </small>
                    </div>

                    {unlocked && (
                      <Check size={16} />
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* EXPEDITION SECTION */}

        <section
          id="expeditions"
          className="expedition-section"
        >
          <div className="section-heading">
            <div>
              <h2>Pick your expedition</h2>

              <p>
                Ten different ways to master the world.
              </p>
            </div>

            <span>
              {modes.length} game modes
            </span>
          </div>

          <div className="expedition-layout">

            {/* GAME MODE CARDS */}

            <div className="expedition-grid">
              {modes.map(item => {
                const Icon = item.icon;

                const isSelected = mode === item.id;

                return (
                  <button
                    key={item.id}
                    aria-pressed={isSelected}
                    onClick={() =>
                      set({ mode: item.id })
                    }
                    className={
                      `expedition-card ${item.color}` +
                      (isSelected ? " chosen" : "")
                    }
                  >
                    <div className="mode-icon">
                      <Icon size={23} />
                    </div>

                    <div>
                      <strong>
                        {item.title}
                      </strong>

                      <p>
                        {item.copy}
                      </p>
                    </div>

                    {isSelected ? (
                      <Check
                        className="mode-check"
                        size={17}
                      />
                    ) : (
                      <ArrowRight
                        className="mode-arrow"
                        size={16}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* GAME CONFIGURATION */}

            <aside className="expedition-config">
              <div className="config-icon">
                <SelectedIcon size={25} />
              </div>

              <h3>
                {selected.title}
              </h3>

              <p>
                {selected.copy}
              </p>

              {/* DIFFICULTY SELECTION */}

              <label>
                Difficulty
              </label>

              <div className="difficulty-grid">
                {levels.map(item => (
                  <button
                    key={item}
                    aria-pressed={
                      difficulty === item
                    }
                    className={
                      difficulty === item
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      set({ difficulty: item })
                    }
                  >
                    {item}
                  </button>
                ))}
              </div>

              {/* REGION SELECTION */}

              <label htmlFor="region-select">
                Region
              </label>

              <select
                id="region-select"
                value={region}
                onChange={event =>
                  set({
                    region:
                      event.target.value as Region,
                  })
                }
              >
                {regions.map(item => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}
              </select>

              {/* GAME SUMMARY */}

              <p className="config-summary">
                {getModeSummary()}
              </p>

              {/* START GAME */}

              <button
                className="primary launch"
                disabled={!count}
                onClick={onStart}
              >
                <Play
                  size={18}
                  fill="currentColor"
                />

                Start expedition

                <ArrowRight size={17} />
              </button>
            </aside>
          </div>
        </section>
      </div>

      {/* FOOTER */}

      <footer className="dash-footer">
        GeoSphere

        <span>
          Explore with curiosity, play with purpose.
        </span>
      </footer>
    </main>
  );
}