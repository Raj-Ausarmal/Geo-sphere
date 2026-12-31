import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const loadText = p => readFileSync(new URL(p,import.meta.url),'utf8');
const asModule = text => 'data:text/javascript;base64,'+Buffer.from(text).toString('base64');
const countrySource = stripTypeScriptTypes(loadText('../src/data/countries.ts'));
const countryUrl = asModule(countrySource);
const geoUrl = asModule('import {countries} from '+JSON.stringify(countryUrl)+'; export const features=countries.map(c=>({id:c.id})); export const adjacentCountryIds=id=>id===356?[586,50,156,524,64]:id===586?[356,156,4,364]:[];export const featureCenter=id=>[id%90,id%60];');
const utilSource = stripTypeScriptTypes(loadText('../src/utils/game.ts')).replace("'../data/countries'",JSON.stringify(countryUrl)).replace("'../components/globe/geo'",JSON.stringify(geoUrl));
const {countries}=await import(countryUrl);
const {shuffle,pool,question,calculateDistance,createMemoryCards,actualMode}=await import(asModule(utilSource));
const india=countries.find(c=>c.id===356);
test('country metadata IDs and ISO codes are unique',()=>{assert.equal(new Set(countries.map(c=>c.id)).size,countries.length);assert.equal(new Set(countries.map(c=>c.code)).size,countries.length);assert.ok(countries.length>=150);});
test('shuffle preserves items and does not mutate source',()=>{const original=[1,2,3,4];assert.deepEqual(shuffle(original).sort(),original);assert.deepEqual(original,[1,2,3,4]);});
test('regional pool only includes eligible countries',()=>{const sample=pool('Asia','Expert','capital');assert.ok(sample.length);assert.ok(sample.every(c=>c.region==='Asia'));});
test('quiz modes generate exactly four unique options including answer',()=>{for(const mode of ['capital','flag','continent','neighbour','outline','distance']){for(let i=0;i<10;i++){const q=question(india,mode,'Hard');assert.equal(q.choices.length,4,mode);assert.equal(new Set(q.choices).size,4,mode);assert.ok(q.choices.includes(q.answer),mode);}}});
test('distance uses great circle measurement',()=>{assert.equal(calculateDistance(0,0,0,0),0);assert.ok(Math.abs(calculateDistance(0,0,0,90)-10007.5)<1);assert.ok(Number.isFinite(calculateDistance(0,0,0,180)));});
test('memory cards form proper name and flag pairs at all levels',()=>{for(const difficulty of ['Easy','Medium','Hard','Expert']){const cards=createMemoryCards('All',difficulty);assert.equal(cards.length%2,0);for(const c of cards){const other=cards.filter(x=>x.countryId===c.countryId);assert.equal(other.length,2);assert.notEqual(other[0].type,other[1].type);}}});
test('mixed modes generate implemented question types',()=>{for(const mode of ['survival','speed'])for(let i=0;i<30;i++)assert.ok(['capital','flag','continent','outline','distance','neighbour'].includes(actualMode(mode,india)));});

// Exercise the actual world polygons and projection instead of the quiz pool stub.
test('locator resolves ground points across hemispheres and the date line', async () => {
  const source = stripTypeScriptTypes(loadText('../src/components/globe/geo.ts'))
    .replace("countries-10m.json';", "countries-10m.json' with {type:'json'};")
    .replace(/from '([^']+)'/g, (_, name) => 'from '+JSON.stringify(import.meta.resolve(name)));
  const {featureAt,lonLatToVector}=await import(asModule(source));
  // Before normalization an ocean click cached Maldives for all future answers.
  assert.equal(featureAt(0,0),undefined);
  assert.equal(Number(featureAt(73.7005,4.4517)?.id),462);
  assert.equal(Number(featureAt(78,21)?.id),356);
  assert.equal(featureAt(-130,0),undefined);
  // A miss in round one must not affect the next two answers.
  const attempts = [[124,-53,-11],[840,-99,39],[76,-53,-11]];
  assert.deepEqual(attempts.map(([target,x,y]) => Number(featureAt(x,y)?.id) === target),
    [false,true,true]);
  const samples=[[78,21,356],[-99,39,840],[-53,-11,76],[95,34,156],
    [10,51,276],[137,-23,36],[105,65,643],[-110,55,124],[2,46,250],
    [178.45,-18.1,242],[-179.98,67,643]];
  for (const [lon,lat,id] of samples) {
    const p=lonLatToVector(lon,lat,2).normalize();
    const hit=featureAt(Math.atan2(-p.z,p.x)*180/Math.PI,Math.asin(p.y)*180/Math.PI);
    assert.equal(Number(hit?.id),id,lon+','+lat);
  }
  assert.equal(featureAt(0,0),undefined);
});

const challengeSource = stripTypeScriptTypes(loadText('../src/utils/challenge.ts'))
  .replace("'../data/countries'", JSON.stringify(countryUrl))
  .replace("'../components/globe/geo'", JSON.stringify(geoUrl))
  .replace("'./game'", JSON.stringify(asModule(utilSource)));
const {dailyQuestions,streak,hints,updateMastery}=await import(asModule(challengeSource));
test('daily quiz is repeatable with ten unique countries and rotates each day',()=>{
  const round=dailyQuestions(20800);
  assert.deepEqual(round,dailyQuestions(20800));
  assert.notDeepEqual(round,dailyQuestions(20801));
  assert.equal(new Set(round.map(item=>item.c.id)).size,10);
  for(const {q} of round) assert.ok(q.choices.includes(q.answer));
});
test('streak counts zero scores, allows today to be pending and resets after gaps',()=>{
  const log={10:3,12:7,13:0};
  assert.equal(streak(log,13),2);
  assert.equal(streak(log,14),2);
  assert.equal(streak(log,15),0);
});
test('clues avoid directly giving the requested geographic fact',()=>{
  for(const kind of ['capital','continent','neighbour','locator','outline','distance','flag']){
    const q=question(india,kind);
    const clues=hints({c:india,kind,q});
    assert.ok(clues.length);
    if(['capital','continent','neighbour'].includes(kind)) assert.ok(clues.every(s=>!s.includes(q.answer)));
  }
});
test('mastery folds correct and missed answers without mutating old records',()=>{
  const old={356:{hits:1,attempts:2}};
  const item={c:india};
  assert.deepEqual(updateMastery(old,[{item,ok:false},{item,ok:true}])[356],{hits:2,attempts:4});
  assert.equal(old[356].attempts,2);
});
