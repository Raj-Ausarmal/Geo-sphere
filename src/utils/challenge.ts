import { countries } from '../data/countries';
import { adjacentCountryIds, features } from '../components/globe/geo';
import { shuffle, question, type QuizMode } from './game';
import type { Country, Question } from '../types';

export const DAY = 86400000;
export const today = () => Math.floor(Date.now() / DAY);
export type DailyLog = Record<number, number>;
export type Accuracy = { hits: number; attempts: number };
export type Mastery = Record<number, Accuracy>;

export function streak(log: DailyLog, day: number) {
  let cursor = day in log ? day : day - 1;
  const start = cursor;
  while (cursor in log) cursor--;
  return start - cursor;
}

export function dailyQuestions(day: number) {
  // One deterministic stream for country order, options and distractors.
  let seed = day;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const available = new Set(features.map(f => Number(f.id)));
  const kinds: QuizMode[] = ['capital','outline','continent','neighbour','distance'];
  return shuffle(countries.filter(c => available.has(c.id)), random).slice(0,10).map((c,i) => {
    let kind = kinds[i % kinds.length];
    if (kind === 'neighbour' && !countries.some(x => adjacentCountryIds(c.id).includes(x.id))) kind = 'capital';
    return {c, kind, q: question(c, kind, 'Medium', random)};
  });
}

export function hints({c,kind,q}: {c:Country; kind:QuizMode; q:Question}) {
  const clues: string[] = [];
  if (kind !== 'continent') clues.push('Continent · ' + c.region);
  if (kind !== 'capital' && c.capital !== c.name) clues.push('Capital · ' + c.capital);
  const ids = adjacentCountryIds(c.id);
  const neighbour = countries.find(x => ids.includes(x.id) && x.name !== q.answer);
  if (neighbour) clues.push('Shares a border with ' + neighbour.name);
  if (kind === 'capital') clues.push('The capital starts with ' + q.answer[0] + '.');
  if (kind === 'distance') {
    const km = Number(q.answer.replace(/[^0-9]/g,''));
    clues.push(km < 5000 ? 'Under 5,000 km' : km < 10000 ? 'Between 5,000 and 10,000 km' : 'At least 10,000 km');
  }
  if (kind === 'flag') clues.push('Look for the flag in position ' + (q.choices.indexOf(q.answer)+1 <= 2 ? '1 or 2.' : '3 or 4.'));
  if (kind === 'neighbour') clues.push('The neighbour starts with ' + q.answer[0] + '.');
  if (kind === 'continent' && !clues.length) clues.push('The continent starts with ' + q.answer[0] + '.');
  return clues;
}

export function updateMastery(previous: Mastery, answers: {item:{c:Country};ok:boolean}[]) {
  const next = {...previous};
  for (const {item,ok} of answers) {
    const id = item.c.id;
    const old = next[id] ?? {hits:0,attempts:0};
    next[id] = {hits:old.hits + Number(ok), attempts:old.attempts + 1};
  }
  return next;
}
