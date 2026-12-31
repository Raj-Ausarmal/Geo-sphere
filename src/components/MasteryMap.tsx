import {useState} from 'react';
import {geoNaturalEarth1,geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import atlas from 'world-atlas/countries-50m.json';
import {countries} from '../data/countries';
import {useProgressStore} from '../store/progressStore';
import type { Accuracy } from '../utils/challenge';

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
  </section>;
}
