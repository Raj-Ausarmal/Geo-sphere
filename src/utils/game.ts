import { countries } from '../data/countries';
import { featureCenter, features, adjacentCountryIds } from '../components/globe/geo';
import type { Country, Difficulty, Question, Region, Mode } from '../types';

export type QuizMode = 'locator' | 'capital' | 'flag' | 'continent' | 'neighbour' | 'outline' | 'distance';
export const shuffle = <T,>(items: T[], random = Math.random): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
const continents = ['Asia', 'Europe', 'Africa', 'North America', 'South America', 'Oceania'];
const common = new Set([36,32,76,124,156,818,250,276,356,380,392,484,554,643,724,826,840,710,764,792,410,360,682,608]);
const available = new Set(features.map(f => Number(f.id)));
export const timeLimit = {Easy: 60, Medium: 45, Hard: 30, Expert: 20};
const hasNeighbour = (c: Country) => adjacentCountryIds(c.id).some(id=>countries.some(x=>x.id===id));
export function pool(region: Region, difficulty: Difficulty, mode?: Mode): Country[] {
  let base = countries.filter(c => (region === 'All' || c.region === region) && available.has(c.id));
  if (mode === 'neighbour') base = base.filter(hasNeighbour);
  if (mode === 'distance') base = base.filter(c => !!featureCenter(c.id));
  const preferred = difficulty === 'Easy' ? base.filter(c => common.has(c.id)) : difficulty === 'Expert' ? base.filter(c => !common.has(c.id)) : base;
  return shuffle(preferred.length >= Math.min(6, base.length) ? preferred : base);
}
export function actualMode(mode: Mode, country: Country): QuizMode {
  if (mode !== 'speed' && mode !== 'survival' && mode !== 'memory') return mode;
  if (mode === 'memory') return 'flag';
  return shuffle<QuizMode>(['capital','flag','continent','outline','distance', ...(hasNeighbour(country) ? ['neighbour' as const] : [])])[0];
}
export function calculateDistance(lat1:number, lon1:number, lat2:number, lon2:number):number {
  const rad = Math.PI / 180;
  const a = Math.sin((lat2-lat1)*rad/2)**2 + Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin((lon2-lon1)*rad/2)**2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1,a)));
}
function uniqueChoices(answer: string, values: string[], random: () => number) {
  return shuffle([answer, ...shuffle([...new Set(values)].filter(v=>v!==answer),random).slice(0,3)],random);
}
export function question(country: Country, kind: QuizMode, difficulty: Difficulty = 'Medium', random = Math.random): Question {
  const mix = <T,>(list:T[]) => shuffle(list, random);
  const sameRegion = countries.filter(c=>c.region===country.region && c.id!==country.id);
  const other = countries.filter(c=>c.id!==country.id);
  const distractors = difficulty === 'Hard' || difficulty === 'Expert' ? [...mix(sameRegion), ...mix(other)] : mix(other);
  const pick = (answer:string, values:string[], prompt?:string, explanation?:string):Question=> ({
    country, answer, choices: uniqueChoices(answer,values,random), prompt, explanation
  });
  if (kind==='capital') return pick(country.capital, distractors.slice(0,12).map(c=>c.capital), undefined, country.capital+' is the capital of '+country.name+'.');
  if (kind==='flag') return pick(country.code, distractors.slice(0,12).map(c=>c.code), undefined, 'The correct flag belongs to '+country.name+'.');
  if (kind==='continent') return pick(country.region,continents,undefined,country.name+' is classified in '+country.region+' in this atlas.');
  if (kind==='neighbour') {
    const ids = adjacentCountryIds(country.id);
    const valid = other.filter(c=>ids.includes(c.id));
    if (!valid.length) return question(country,'capital',difficulty,random);
    const answer = mix(valid)[0];
    return pick(answer.name, distractors.filter(c=>!ids.includes(c.id)).slice(0,12).map(c=>c.name),undefined,answer.name+' shares a mapped land border with '+country.name+'.');
  }
  if (kind==='distance') {
    const first = featureCenter(country.id)!;
    const target = mix(other.filter(c=>!!featureCenter(c.id)))[0];
    const second = featureCenter(target.id)!;
    const distance = Math.max(100, Math.round(calculateDistance(first[1],first[0],second[1],second[0])/100)*100);
    const format=(n:number)=>n.toLocaleString('en-US')+' km';
    const values = [...new Set([Math.max(100,Math.round(distance*.45/100)*100), Math.round(distance*.7/100)*100, Math.round(distance*1.35/100)*100, Math.round(distance*1.8/100)*100].filter(n=>n>0 && n<=20000 && n!==distance))];
    for(let n=100;values.length<3 && n<=20000;n+=700){if(n!==distance&&!values.includes(n)) values.push(n);}
    return pick(format(distance),values.map(format), 'How far apart are '+country.name+' and '+target.name+'?', 'Approximately '+format(distance)+' between geographic centres, as the crow flies.');
  }
  return pick(country.name,distractors.slice(0,12).map(c=>c.name),undefined,country.name+' • '+country.capital+' • '+country.region);
}
export interface MemoryCard {id:string;countryId:number;value:string;type:'name'|'flag';matched:boolean}
export function createMemoryCards(region:Region,difficulty:Difficulty):MemoryCard[]{
  return shuffle(pool(region,difficulty).slice(0,{Easy:3,Medium:4,Hard:5,Expert:6}[difficulty]).flatMap(c=>[
    {id:c.id+'-name',countryId:c.id,value:c.name,type:'name' as const,matched:false},
    {id:c.id+'-flag',countryId:c.id,value:c.code,type:'flag' as const,matched:false}
  ]));
}
