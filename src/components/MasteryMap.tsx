import {useState} from 'react';
import {geoNaturalEarth1,geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import atlas from 'world-atlas/countries-50m.json';
import {countries} from '../data/countries';
import {useProgressStore} from '../store/progressStore';
import type { Accuracy } from '../utils/challenge';

import {question, shuffle} from '../utils/game';
import type {Country} from '../types';

function focusRound(list: Country[]) {
  return shuffle(list).slice(0, 5).map((country, index) => {
    const kind = index % 2 === 0 ? 'capital' : 'continent';
    return {...question(country, kind, 'Medium'), kind};
  });
}

function FocusPractice({targets, mastery, onInspect}: {
  targets: Country[];
  mastery: Record<number, Accuracy>;
  onInspect: (id: number) => void;
}) {
  const [round, setRound] = useState<ReturnType<typeof focusRound>>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const current = round[index];
  const choice = answers[index];
  const missed = round.filter((q,i) => answers[i] !== q.answer);
  const start = (list: Country[]) => {
    const next = focusRound(list);
    setRound(next);
    setAnswers([]);
    setIndex(0);
    onInspect(next[0].country.id);
  };
  const next = () => {
    if (round[index+1]) onInspect(round[index+1].country.id);
    setIndex(index+1);
  };
  const initial = targets.slice(0,5);

  return <section aria-label="Focus practice" style={{
    marginTop:20, padding:'clamp(14px,3vw,24px)', background:'#0b1d31',
    border:'1px solid #315268', borderRadius:16
  }}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
      <h3 style={{fontSize:19,fontWeight:800}}>Focus practice</h3>
      <small style={{color:'#83f4d2'}}>Untimed · No XP or accuracy changes</small>
    </div>
    {!round.length ? <>
      <p>{targets.length
        ? 'Practise your lowest scores first. Select a country to find it on the map.'
        : 'Complete a quiz to see countries with accuracy below 80% here.'}</p>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'14px 0'}}>
        {initial.map(c=><button className="secondary" key={c.id} onClick={()=>onInspect(c.id)}>
          {c.name} · {Math.floor(100*mastery[c.id].hits/mastery[c.id].attempts)}%
        </button>)}
      </div>
      {!!initial.length && <button className="primary" onClick={()=>start(initial)}>
        Start practice · {initial.length} {initial.length===1?'country':'countries'}
      </button>}
    </> : current ? <>
      <p aria-live="polite">Question {index+1} of {round.length}</p>
      <strong>{current.kind==='capital'?'What is the capital of ':'Which continent contains '}{current.country.name}?</strong>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(180px,100%),1fr))',gap:8,margin:'16px 0'}}>
        {current.choices.map(value => {
          const correct = choice && value===current.answer;
          const wrong = value===choice && !correct;
          return <button key={value} className="secondary" disabled={!!choice}
            style={{whiteSpace:'normal',height:'auto',minHeight:44,background:correct?'#155548':wrong?'#743837':'#18314a'}}
            onClick={()=>setAnswers([...answers,value])}>
            {correct?'✓ ':wrong?'✕ ':''}{value}
          </button>;
        })}
      </div>
      <div role="status">{choice && <p>{choice===current.answer?'Correct! ':'Not quite. '}{current.explanation}</p>}</div>
      <div style={{display:'flex',flexWrap:'wrap',gap:10,marginTop:12}}>
        {choice && <button className="primary" onClick={next}>
          {index+1===round.length?'See results':'Next question'}
        </button>}
        <button className="secondary" onClick={()=>setRound([])}>End practice</button>
      </div>
    </> : <>
      <p role="status">Practice complete · {round.length-missed.length}/{round.length} correct</p>
      {missed.map(q=><p key={q.country.id}>{q.country.name} · {q.answer}</p>)}
      <div style={{display:'flex',flexWrap:'wrap',gap:10,marginTop:12}}>
        {!!missed.length && <button className="primary" onClick={()=>{
          setRound(missed);
          setIndex(0);
          setAnswers([]);
          onInspect(missed[0].country.id);
        }}>Retry missed questions</button>}
        <button className="secondary" onClick={()=>setRound([])}>Back to map</button>
      </div>
    </>}
  </section>;
}

const path = geoPath(geoNaturalEarth1().fitExtent([[8,8],[992,492]],{type:'Sphere'}));
const shapes = feature(atlas as any,atlas.objects.countries as any) as unknown as GeoJSON.FeatureCollection;
const byId = new Map(countries.map(c=>[c.id,c]));
const sorted = [...countries].sort((a,b)=>a.name.localeCompare(b.name));
const paths = shapes.features.map(f=>({id:Number(f.id),d:path(f)??''}));
const key = ['Unplayed','Below 50%','50–79%','80–100%'];
const palette = ['#354e64','#ff947b','#ffd277','#52dfbd'];
function band(stat?:Accuracy) {
  if (!stat) return 0;
  const rate=stat.hits/stat.attempts;
  return rate>=.8?3:rate>=.5?2:1;
}

export default function MasteryMap() {
  const mastery=useProgressStore(s=>s.mastery);
  const [id,setId]=useState(Number(Object.keys(mastery)[0]??sorted[0].id));
  const stat=mastery[id];
  const targets = sorted.filter(c => {
    const record = mastery[c.id];
    return record && record.attempts > 0 && record.hits / record.attempts < .8;
  }).sort((a,b)=>{
    const left = mastery[a.id], right = mastery[b.id];
    return left.hits/left.attempts - right.hits/right.attempts || right.attempts-left.attempts;
  });
  return <section className="hub-panel">
    <h2>World mastery map</h2>
    <p>Accuracy by country in completed quizzes since tracking began. Practice and memory games are excluded.</p>
    <div className="map-key">{key.map((label,i)=><span key={label}><i style={{background:palette[i]}}/>{label}</span>)}</div>
    <svg viewBox="0 0 1000 500" role="img" aria-label="Country accuracy map. Select any country in the list below.">
      {paths.map((shape,i)=>{
        const c=byId.get(shape.id);
        return <path key={i} d={shape.d} fill={c?palette[band(mastery[c.id])]:'#203348'}
          stroke={shape.id===id?'white':'#0b1d31'} strokeWidth={shape.id===id?2:.5}
          style={{cursor:c?'pointer':'default'}} onClick={()=>c&&setId(c.id)}>
          {c&&<title>{c.name+' · '+key[band(mastery[c.id])]}</title>}
        </path>;
      })}
    </svg>
    <select aria-label="Inspect country" value={id} onChange={e=>setId(Number(e.target.value))}>
      {sorted.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
    <strong aria-live="polite">{stat ? stat.hits+' / '+stat.attempts+' correct · '+Math.floor(100*stat.hits/stat.attempts)+'%' : 'No answers yet'}</strong>
    <FocusPractice targets={targets} mastery={mastery} onInspect={setId}/>
  </section>;
}
