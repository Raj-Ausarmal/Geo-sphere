import { useEffect, useState, lazy, Suspense } from 'react';
import { Flame, Map, Pencil, Check } from 'lucide-react';
import { getLevelInfo, useProgressStore } from '../store/progressStore';
import { DAY, streak, today } from '../utils/challenge';
import '../styles/explorer.css';

const MasteryMap = lazy(() => import('./MasteryMap'));
const avatars = ['🧭','🌍','🏔️','🚀','🐋','🦊','🌋','⛵'];

export function ShareDaily({day,correct}:{day:number;correct:number}) {
  const [status,setStatus] = useState('');
  const text = 'GeoSphere · '+new Date(day*DAY).toISOString().slice(0,10)+' · '+correct+'/10\n'+location.origin+location.pathname;
  return <div className="daily-share">
    <button className="secondary" onClick={async()=>{
      try { await navigator.clipboard.writeText(text); setStatus('Copied!'); }
      catch { setStatus(text); }
    }}>Copy result</button>
    <small role="status">{status}</small>
  </div>;
}

function Daily({onStart}:{onStart:(date:number)=>void}) {
  const {daily,draft} = useProgressStore();
  const [now,setNow] = useState(Date.now);
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[]);
  const day = Math.floor(now/DAY);
  const count = streak(daily,day);
  const left = Math.ceil(((day+1)*DAY-now)/1000);
  const time = [Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0')).join(':');
  const done = day in daily;
  const bonus = Math.min(7,count+Number(!done))*25;
  return <section className="daily-box">
    <div>
      <small>WORLDWIDE · RESETS IN {time}</small>
      <h2>Daily Challenge</h2>
      <p>{done ? 'Finished · '+daily[day]+'/10' : '10 questions · Untimed'} · +{bonus} XP streak bonus</p>
    </div>
    <div>
      <strong><Flame size={17}/> {count} day streak</strong>
      <div className="daily-week">{Array.from({length:7},(_,i)=>{
        const d=day-6+i, date=new Date(d*DAY);
        return <span key={d} className={d in daily?'played':''} title={date.toISOString().slice(0,10)}>
          {date.toLocaleDateString('en',{weekday:'short',timeZone:'UTC'})}
          <b>{d in daily?<Check size={16} aria-label="Completed"/>:date.getUTCDate()}</b>
        </span>;
      })}</div>
    </div>
    {done?<ShareDaily day={day} correct={daily[day]}/>:
      <button className="primary" onClick={()=>onStart(today())}>
        {draft?.day===day ? 'Resume · '+draft.review.length+'/10' : 'Start daily challenge'}
      </button>}
  </section>;
}

function Profile() {
  const profile=useProgressStore();
  const [name,setName]=useState(profile.explorer);
  const [avatar,setAvatar]=useState(profile.avatar);
  const [saved,setSaved]=useState(false);
  const level=getLevelInfo(profile.totalXP);
  return <form className="hub-panel" onSubmit={e=>{
    e.preventDefault();
    if (!name.trim()) return;
    useProgressStore.setState({explorer:name.trim(),avatar});
    setSaved(true);
  }}>
    <h2>Player profile</h2>
    <p>Level {level.level} · {level.title} · {profile.totalXP.toLocaleString()} XP · {profile.gamesPlayed} games · {profile.correctAnswers}/{profile.totalQuestions} correct</p>
    <label htmlFor="explorer-name">Display name</label>
    <input id="explorer-name" maxLength={22} value={name} onChange={e=>{setName(e.target.value);setSaved(false)}} required/>
    <div className="avatar-picker">{avatars.map(a=><button key={a} type="button" aria-pressed={a===avatar} onClick={()=>{setAvatar(a);setSaved(false)}}>{a}</button>)}</div>
    <button className="primary" disabled={!name.trim()}>Save profile</button>
    <p role="status">{saved?'Saved on this browser.':'Profile and progress are stored in this browser.'}</p>
  </form>;
}

export function ExplorerHub({onDaily}:{onDaily:(date:number)=>void}) {
  const [panel,setPanel]=useState('');
  const {explorer,avatar,mastery}=useProgressStore();
  return <div className="explorer-hub">
    <Daily onStart={onDaily}/>
    <div className="hub-actions">
      <button aria-expanded={panel==='profile'} onClick={()=>setPanel(panel==='profile'?'':'profile')}>
        {avatar} {explorer} <Pencil size={15}/> Edit profile
      </button>
      <button aria-expanded={panel==='map'} onClick={()=>setPanel(panel==='map'?'':'map')}>
        <Map size={18}/> World mastery map · {Object.keys(mastery).length} tracked
      </button>
    </div>
    {panel==='profile'&&<Profile/>}
    {panel==='map'&&<Suspense fallback={<p>Loading map…</p>}><MasteryMap/></Suspense>}
  </div>;
}
