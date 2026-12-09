
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const LEVELS = [
  { level: 1, title: 'Novice Explorer', xp: 0 },
  { level: 2, title: 'Explorer', xp: 500 },
  { level: 3, title: 'Traveller', xp: 1200 },
  { level: 4, title: 'Navigator', xp: 2200 },
  { level: 5, title: 'World Explorer', xp: 3500 },
  { level: 6, title: 'Cartographer', xp: 5200 },
  { level: 7, title: 'Geographer', xp: 7500 },
  { level: 8, title: 'World Master', xp: 10500 },
  { level: 9, title: 'Atlas Legend', xp: 15000 },
  { level: 10, title: 'Earth Legend', xp: 20000 },
];

export const ACHIEVEMENTS = [
  { id: 'first_game', title: 'First Expedition', description: 'Complete your first game.', icon: '🌍' },
  { id: 'perfect', title: 'Perfect Run', description: 'Complete a game with 100% accuracy.', icon: '🏆' },
  { id: 'five_games', title: 'Dedicated Explorer', description: 'Complete 5 games.', icon: '🧭' },
  { id: 'ten_games', title: 'World Traveller', description: 'Complete 10 games.', icon: '✈️' },
  { id: 'hundred_correct', title: 'Geography Genius', description: 'Answer 100 questions correctly.', icon: '🎓' },
  { id: 'level_five', title: 'World Explorer', description: 'Reach level 5.', icon: '👑' },
];

export function getLevelInfo(totalXP: number) {
  const current =
    [...LEVELS].reverse().find(item => totalXP >= item.xp) ??
    LEVELS[0];

  const next = LEVELS.find(item => item.level === current.level + 1);

  return {
    ...current,
    nextXP: next?.xp ?? current.xp,
    progress: next
      ? Math.min(
          100,
          ((totalXP - current.xp) / (next.xp - current.xp)) * 100
        )
      : 100,
    remaining: next ? Math.max(0, next.xp - totalXP) : 0,
  };
}

export type GameReward = {
  xpEarned: number;
  totalXP: number;
  level: number;
  leveledUp: boolean;
  newAchievements: string[];
};

type ProgressState = {
  totalXP: number;
  gamesPlayed: number;
  correctAnswers: number;
  totalQuestions: number;
  bestScore: number;
  achievements: string[];

  recordGame: (result: {
    score: number;
    correct: number;
    total: number;
  }) => GameReward;
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      totalXP: 0,
      gamesPlayed: 0,
      correctAnswers: 0,
      totalQuestions: 0,
      bestScore: 0,
      achievements: [],

      recordGame: result => {
        const previous = get();
        const oldLevel = getLevelInfo(previous.totalXP).level;

        const isPerfect =
          result.total > 0 && result.correct === result.total;

        const xpEarned =
          result.score + 100 + (isPerfect ? 300 : 0);

        const totalXP = previous.totalXP + xpEarned;
        const gamesPlayed = previous.gamesPlayed + 1;
        const correctAnswers =
          previous.correctAnswers + result.correct;

        const unlocked = new Set(previous.achievements);

        if (gamesPlayed >= 1) unlocked.add('first_game');
        if (isPerfect) unlocked.add('perfect');
        if (gamesPlayed >= 5) unlocked.add('five_games');
        if (gamesPlayed >= 10) unlocked.add('ten_games');
        if (correctAnswers >= 100) unlocked.add('hundred_correct');

        const newLevel = getLevelInfo(totalXP).level;

        if (newLevel >= 5) unlocked.add('level_five');

        const newAchievements = [...unlocked].filter(
          id => !previous.achievements.includes(id)
        );

        set({
          totalXP,
          gamesPlayed,
          correctAnswers,
          totalQuestions: previous.totalQuestions + result.total,
          bestScore: Math.max(previous.bestScore, result.score),
          achievements: [...unlocked],
        });

        return {
          xpEarned,
          totalXP,
          level: newLevel,
          leveledUp: newLevel > oldLevel,
          newAchievements,
        };
      },
    }),
    {
      name: 'geosphere-progression',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

