import { countries } from '../data/countries';
import type {
  Country,
  Difficulty,
  Question,
  Region,
  Mode,
} from '../types';

export const shuffle = <T,>(a: T[]): T[] =>
  [...a].sort(() => Math.random() - 0.5);

const continents: Exclude<Region, 'All'>[] = [
  'Asia',
  'Europe',
  'Africa',
  'North America',
  'South America',
  'Oceania',
];

const neighbours: Record<number, number[]> = {
  4: [586, 364, 156],
  36: [],
  32: [76, 858, 152],
  40: [276, 380, 756],
  50: [356],
  56: [250, 276, 528],
  76: [32, 858, 170, 862, 604],
  124: [840],
  152: [32, 604],
  156: [4, 356, 586, 643, 704],
  170: [76, 218, 604, 862],
  180: [],
  208: [276],
  218: [170, 604],
  818: [376],
  246: [578, 752, 643],
  250: [276, 380, 724, 756, 56],
  276: [40, 56, 208, 250, 528, 616, 756],
  288: [],
  300: [792],
  356: [50, 156, 586],
  360: [],
  364: [4, 368, 792, 586],
  368: [364, 792, 682],
  372: [826],
  376: [818],
  380: [40, 250, 756],
  392: [],
  404: [],
  410: [],
  484: [840],
  504: [724],
  528: [56, 276],
  554: [],
  566: [],
  578: [246, 752, 643],
  586: [4, 156, 356, 364],
  604: [152, 170, 218, 76],
  608: [],
  616: [276, 643, 804],
  620: [724],
  642: [804],
  643: [156, 246, 578, 616, 804],
  682: [368, 784],
  710: [],
  724: [250, 504, 620],
  752: [246, 578],
  756: [40, 250, 276, 380],
  764: [],
  784: [682],
  792: [364, 368, 300],
  804: [616, 642, 643],
  826: [372],
  840: [124, 484],
  858: [32, 76],
  862: [170, 76],
  704: [156],
};

export function pool(
  region: Region,
  difficulty: Difficulty,
  mode?: Mode
): Country[] {
  let base =
    region === 'All'
      ? countries
      : countries.filter(c => c.region === region);

  if (mode === 'neighbour') {
    base = base.filter(c =>
      (neighbours[c.id] ?? []).some(id =>
        countries.some(country => country.id === id)
      )
    );
  }

  const count = {
    Easy: 20,
    Medium: 35,
    Hard: 48,
    Expert: base.length,
  }[difficulty];

  return shuffle(base).slice(0, count);
}

export function question(
  country: Country,
  kind: 'capital' | 'flag' | 'continent' | 'neighbour' | 'outline'
): Question {
  // CAPITAL AND FLAG
  if (kind === 'capital' || kind === 'flag') {
    const answer =
      kind === 'capital' ? country.capital : country.code;

    const options = shuffle(
      countries.filter(c => c.id !== country.id)
    )
      .slice(0, 3)
      .map(c =>
        kind === 'capital' ? c.capital : c.code
      );

    return {
      country,
      choices: shuffle([answer, ...options]),
      answer,
    };
  }

  // CONTINENT
  if (kind === 'continent') {
    const answer = country.region;

    const options = shuffle(
      continents.filter(c => c !== answer)
    ).slice(0, 3);

    return {
      country,
      choices: shuffle([answer, ...options]),
      answer,
    };
  }

  // NEIGHBOUR
  if (kind === 'neighbour') {
    const validNeighbours = (neighbours[country.id] ?? [])
      .map(id => countries.find(c => c.id === id))
      .filter((c): c is Country => c !== undefined);

    if (validNeighbours.length === 0) {
      throw new Error(
        `No available neighbouring countries for ${country.name}`
      );
    }

    const correctNeighbour = shuffle(validNeighbours)[0];

    const wrongOptions = shuffle(
      countries.filter(c =>
        c.id !== country.id &&
        !validNeighbours.some(n => n.id === c.id)
      )
    )
      .slice(0, 3)
      .map(c => c.name);

    const answer = correctNeighbour.name;

    return {
      country,
      choices: shuffle([answer, ...wrongOptions]),
      answer,
    };
  }

  // COUNTRY OUTLINE
  const answer = country.name;

  const options = shuffle(
    countries.filter(c => c.id !== country.id)
  )
    .slice(0, 3)
    .map(c => c.name);

  return {
    country,
    choices: shuffle([answer, ...options]),
    answer,
  };
}

// MEMORY MATCH CARD
export interface MemoryCard {
  id: string;
  countryId: number;
  value: string;
  type: 'name' | 'flag';
  matched: boolean;
}

export function createMemoryCards(
  region: Region,
  difficulty: Difficulty
): MemoryCard[] {
  const available = pool(region, difficulty);

  const pairCount = Math.min(available.length, 6);

  const selected = shuffle(available).slice(0, pairCount);

  const cards: MemoryCard[] = [];

  selected.forEach(country => {
    cards.push({
      id: `${country.id}-name`,
      countryId: country.id,
      value: country.name,
      type: 'name',
      matched: false,
    });

    cards.push({
      id: `${country.id}-flag`,
      countryId: country.id,
      value: country.code,
      type: 'flag',
      matched: false,
    });
  });

  return shuffle(cards);
}

// DISTANCE CALCULATION
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadius = 6371;

  const toRadians = (degrees: number) =>
    (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return (
    earthRadius *
    2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  );
}