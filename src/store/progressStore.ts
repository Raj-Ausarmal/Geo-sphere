
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { countries } from '../data/countries';

import type { Review } from '../pages/Game';
import { streak, updateMastery, type Mastery, type DailyLog } from '../utils/challenge';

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
  { id: 'discover_10', title: 'Curious Explorer', description: 'Discover 10 countries.', icon: '🗺️' },
  { id: 'discover_25', title: 'Global Traveller', description: 'Discover 25 countries.', icon: '🌎' },
  { id: 'discover_50', title: 'Atlas Collector', description: 'Discover 50 countries.', icon: '🌐' },
  { id: 'discover_all', title: 'Master of the World', description: 'Discover every available country.', icon: '🏅' },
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
      ? Math.min(100, ((totalXP - current.xp) / (next.xp - current.xp)) * 100)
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
  explorer: string;
  avatar: string;
  mastery: Mastery;
  daily: DailyLog;
  draft?: {day:number; review:Review[]};
  totalXP: number;
  gamesPlayed: number;
  correctAnswers: number;
  totalQuestions: number;
  bestScore: number;
  achievements: string[];
  discoveredCountryIds: number[];

  recordGame: (result: {
    day?: number;
    review?: Review[];
    score: number;
    correct: number;
    total: number;
  }) => GameReward;

  discoverCountry: (countryId: number) => {
    newlyDiscovered: boolean;
    xpEarned: number;
    newAchievements: string[];
  };
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      explorer: 'Explorer',
      avatar: '🧭',
      mastery: {},
      daily: {},
      totalXP: 0,
      gamesPlayed: 0,
      correctAnswers: 0,
      totalQuestions: 0,
      bestScore: 0,
      achievements: [],
      discoveredCountryIds: [],

      discoverCountry: countryId => {
        const previous = get();

        if (
          !countries.some(country => country.id === countryId) ||
          previous.discoveredCountryIds.includes(countryId)
        ) {
          return {
            newlyDiscovered: false,
            xpEarned: 0,
            newAchievements: [],
          };
        }

        const discoveredCountryIds = [
          ...previous.discoveredCountryIds,
          countryId,
        ];

        const count = discoveredCountryIds.length;
        let xpEarned = 25;

        const unlocked = new Set(previous.achievements);

        if (count >= 10 && !unlocked.has('discover_10')) {
          unlocked.add('discover_10');
          xpEarned += 100;
        }

        if (count >= 25 && !unlocked.has('discover_25')) {
          unlocked.add('discover_25');
          xpEarned += 250;
        }

        if (count >= 50 && !unlocked.has('discover_50')) {
          unlocked.add('discover_50');
          xpEarned += 500;
        }

        if (
          count === countries.length &&
          !unlocked.has('discover_all')
        ) {
          unlocked.add('discover_all');
          xpEarned += 1000;
        }

        const newAchievements = [...unlocked].filter(
          id => !previous.achievements.includes(id)
        );

        set({
          discoveredCountryIds,
          totalXP: previous.totalXP + xpEarned,
          achievements: [...unlocked],
        });

        return {
          newlyDiscovered: true,
          xpEarned,
          newAchievements,
        };
      },

      recordGame: result => {
        const previous = get();
        const {day,review = []} = result;
        const daily = {...previous.daily};
        let bonus = 0;
        if (day !== undefined) {
          if (day in daily || result.total !== 10) {
            const {level} = getLevelInfo(previous.totalXP);
            return {xpEarned:0,totalXP:previous.totalXP,level,leveledUp:false,newAchievements:[]};
          }
          daily[day] = result.correct;
          bonus = 25 * Math.min(7, streak(daily,day));
        }
        const oldLevel = getLevelInfo(previous.totalXP).level;

        const isPerfect =
          result.total > 0 && result.correct === result.total;

        const xpEarned =
          result.score + bonus + 100 + (isPerfect ? 300 : 0);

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
          daily,
          draft: day === previous.draft?.day ? undefined : previous.draft,
          mastery: updateMastery(previous.mastery,review),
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
