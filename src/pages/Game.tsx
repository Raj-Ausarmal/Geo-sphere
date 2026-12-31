import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,RotateCcw,ZoomIn,ZoomOut,Volume2,VolumeX,CheckCircle2,XCircle,SkipForward,Pause,Play,Compass} from 'lucide-react';
import {features,countryName} from '../components/globe/geo';
import {Earth} from '../components/globe/Earth';
import {AtlasArt} from '../components/globe/AtlasArt';
import type {GlobeControlsHandle} from '../components/globe/GlobeControls';
import {ScoreBoard} from '../components/game/ScoreBoard';
import {Timer} from '../components/game/Timer';
import {useGameStore} from '../store/gameStore';
import {useProgressStore} from '../store/progressStore';
import {pool,question,actualMode,timeLimit,createMemoryCards,type MemoryCard,type QuizMode} from '../utils/game';
import {getSoundEnabled,setSoundEnabled,playCorrectSound,playWrongSound} from '../utils/sounds';
import {dailyQuestions, hints} from '../utils/challenge';
import {modes} from './Home';
type QuizItem = { c: import('../types').Country; kind: QuizMode; q: import('../types').Question };
export type Review={item:QuizItem;prompt:string;answer:string;ok:boolean;selected?:string};
export type GameResult={day?:number;score:number;correct:number;total:number;review?:Review[]};
const title:Record<QuizMode,string>={locator:'Locate this country',capital:'What is the capital of',flag:'Which flag belongs to',continent:'Which continent contains',neighbour:'Which country borders',outline:'Identify the silhouette',distance:'Estimate the distance'};
function FlagImage({code}:{code:string}){const [failed,setFailed]=useState(false);return failed?<span className="flag-fallback">{code.toUpperCase()} flag unavailable</span>:<img src={'https://flagcdn.com/w320/'+code+'.png'} alt="Answer flag" onError={()=>setFailed(true)}/>;}
export function Game({onFinish,onHome,day}:{day?:number;onFinish:(r:GameResult)=>void;onHome:()=>void}){const {mode}=useGameStore();return day===undefined && mode==='memory'?<MemoryGame onFinish={onFinish} onHome={onHome}/>:<QuizGame day={day} onFinish={onFinish} onHome={onHome}/>;}
export function QuizGame({onFinish,onHome,practice,day}:{day?:number;practice?:QuizItem[];onFinish:(r:GameResult)=>void;onHome:()=>void}){
 const config=useGameStore();
 const daily = day !== undefined;
 const chosenMode=config.mode, difficulty=daily?'Medium':config.difficulty, region=daily?'All':config.region;
 const [saved] = useState(() => {
   const draft = useProgressStore.getState().draft;
   return daily && draft?.day === day ? draft.review : [];
 });
 const mode=practice ? 'practice' : daily ? 'daily' : chosenMode;
 const baseLimit=mode==='speed'?60:timeLimit[difficulty];
 const questions=useMemo(()=>day!==undefined ? dailyQuestions(day) : practice ?? pool(region,difficulty,chosenMode).slice(0,mode==='speed'||mode==='survival'?Infinity:10).map(c=>{const kind=actualMode(chosenMode,c);return {c,kind,q:question(c,kind,difficulty)};}),[day,practice,chosenMode,mode,region,difficulty]);
 const [hintCount, setHintCount] = useState(0);
 const initialCorrect=saved.filter(entry=>entry.ok).length;
 const initialScore=initialCorrect*100;
 const initialStreak=saved.length-1-saved.map(entry=>entry.ok).lastIndexOf(false);
 const [idx,setIdx]=useState(Math.max(0,saved.length-1)),[seconds,setSeconds]=useState(baseLimit),[score,setScore]=useState(initialScore),[correct,setCorrect]=useState(initialCorrect),[streak,setStreak]=useState(initialStreak),[paused,setPaused]=useState(false),[sound,setSound]=useState(getSoundEnabled);
 const [feedback,setFeedback]=useState<Review|null>(saved[saved.length-1] ?? null),lock=useRef(saved.length>0),finished=useRef(false),review=useRef<Review[]>([...saved]),scoreRef=useRef(initialScore),correctRef=useRef(initialCorrect),streakRef=useRef(initialStreak),globe=useRef<GlobeControlsHandle>(null);
 const item=questions[idx];
 const finish=()=>{if(finished.current)return;finished.current=true;onFinish({day,score:scoreRef.current,correct:correctRef.current,total:review.current.length,review:[...review.current]});};
 const answer=(value?:string)=>{if(!item||lock.current||finished.current||paused)return;lock.current=true;const expected=item.kind==='locator'?String(item.c.id):item.q.answer,ok=value===expected;const entry={item,prompt:item.kind==='distance'?item.q.prompt!:item.kind==='outline'?'Country silhouette':title[item.kind]+' '+item.c.name,answer:item.kind==='locator'||item.kind==='flag'?item.c.name:item.q.answer,ok,selected:value};review.current.push(entry);setFeedback(entry);
 if(day!==undefined) useProgressStore.setState({draft:{day,review:[...review.current]}});
 if(ok){const gain=daily?100:100+streakRef.current*25+(mode==='speed'?0:Math.floor(seconds/5)*5);scoreRef.current+=gain;correctRef.current++;streakRef.current++;setScore(scoreRef.current);setCorrect(correctRef.current);setStreak(streakRef.current);if(!practice)useProgressStore.getState().discoverCountry(item.c.id);playCorrectSound();}else{streakRef.current=0;setStreak(0);playWrongSound();}
 };
 const advance=()=>{if(!feedback||finished.current)return;if((mode==='survival'&&!feedback.ok)||idx+1>=questions.length||(mode==='speed'&&seconds===0)){finish();return;}lock.current=false;setHintCount(0);setFeedback(null);setIdx(i=>i+1);if(mode!=='speed')setSeconds(baseLimit);};
 useEffect(()=>{if(!item)finish();},[item]);
 useEffect(()=>{if(daily||practice||paused||finished.current||(feedback&&mode!=='speed'))return;const timer=setInterval(()=>setSeconds(s=>Math.max(0,s-1)),1000);return()=>clearInterval(timer);},[paused,mode,mode==='speed'?null:feedback,mode==='speed'?0:idx]);
 useEffect(()=>{if(seconds!==0||finished.current)return;if(mode==='speed')finish();else if(!lock.current)answer();},[seconds,paused]);
 useEffect(()=>{if(daily||practice||!feedback||paused)return;const timer=setTimeout(advance,mode==='speed'?500:2500);return()=>clearTimeout(timer);},[feedback,paused,idx]);
 useEffect(()=>{function key(e:KeyboardEvent){if(e.key==='Escape'){setPaused(p=>!p);return;}if(paused)return;if(e.key==='Enter'&&feedback && !(e.target instanceof HTMLButtonElement)){advance();return;}const i=Number(e.key)-1;if(item&&item.kind!=='locator'&&!feedback&&i>=0&&i<item.q.choices.length)answer(item.q.choices[i]);}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[item,feedback,paused,seconds]);
 if(!item)return null;
 const clues = hints(item);
 const picked=feedback?.selected && item.kind==='locator' ? features.find(f=>Number(f.id)===Number(feedback.selected)) : undefined;
 const locatorFeedback=feedback?.ok ? 'Correct! '+item.c.name : picked ? 'You selected '+countryName(picked)+'. Correct answer: '+item.c.name : (seconds===0?'Time ran out. ':'Skipped. ')+item.c.name;
 const prompt=item.kind==='distance'?item.q.prompt:item.kind==='outline'?'Which country is this?':item.c.name,isLocator=item.kind==='locator';
 return <main className="play-screen"><header className="play-header"><button className="icon-text" onClick={()=>setPaused(true)}><ArrowLeft size={19}/> Exit / pause</button><div className="play-mode"><Compass size={19}/>{daily?'Daily Challenge':practice?'Practice':modes.find(m=>m.id===mode)?.title}<small>{difficulty} · {region==='All'?'World':region}</small></div>{practice?<span>Untimed · No XP</span>:<><ScoreBoard score={score} streak={streak} answered={review.current.length} correct={correct}/>{daily?<span>Untimed</span>:<Timer seconds={seconds}/>}</>}<button className="icon-button" onClick={()=>{setSound(!sound);setSoundEnabled(!sound)}} aria-label={sound?'Mute sound':'Enable sound'}>{sound?<Volume2/>:<VolumeX/>}</button></header>
 <div className="play-progress"><span>{mode==='speed'?'Time remaining':mode==='survival'?'Countries survived':'Question '+(idx+1)+' of '+questions.length}</span><div><i style={{width:(mode==='speed'?seconds/60:idx/questions.length)*100+'%'}}/></div><span>{mode==='speed'?correct+' correct':mode==='survival'?correct+' survived':Math.round(idx/questions.length*100)+'%'}</span></div>
 <section className={'play-layout '+(isLocator?'locator-layout':'quiz-layout')}>{isLocator?<div className="play-globe"><Earth ref={globe} missed={feedback && !feedback.ok && feedback.selected ? Number(feedback.selected) : undefined} highlight={feedback?item.c.id:undefined} onCountry={feedback||paused?undefined:id=>answer(String(id))} reset={0}/><div className="globe-tools"><button title="Reset globe" onClick={()=>globe.current?.reset()}><RotateCcw/></button><button title="Zoom in" onClick={()=>globe.current?.zoomIn()}><ZoomIn/></button><button title="Zoom out" onClick={()=>globe.current?.zoomOut()}><ZoomOut/></button></div><div className="globe-caption">{feedback?locatorFeedback:'DRAG TO ROTATE · SCROLL / PINCH TO ZOOM · CLICK TO SELECT'}</div><span className="globe-quality">HIGH DETAIL ATLAS</span></div>:<div className="quiz-art"><AtlasArt countryId={item.kind==='outline'?item.c.id:undefined}/>{item.kind!=='outline'&&<div className="quiz-art-label">WORLD ATLAS</div>}</div>}
 <aside className="play-question" key={idx}><div className="question-kicker">{title[item.kind]}</div><h1>{prompt}</h1><p>{isLocator?'Rotate and zoom the Earth, then select the correct country.':item.kind==='outline'?'Study the shape and choose its name.':item.kind==='distance'?'Choose the closest approximate distance between geographic centres.':'Choose the correct answer below.'}</p>
 {!feedback && mode!=='speed' && mode!=='survival' && <div className="smart-clue">
   {hintCount < clues.length && <button type="button" onClick={()=>setHintCount(n=>Math.min(n+1,clues.length))}>
     {hintCount ? 'Next hint' : 'Show hint'} · {hintCount}/{clues.length}
   </button>}
   <div aria-live="polite">{clues.slice(0,hintCount).map(clue=><div key={clue}>{clue}</div>)}</div>
 </div>}
 {!isLocator&&<div className={'answer-list '+(item.kind==='flag'?'flag-options':'')}>{item.q.choices.map((v,i)=><button key={v} disabled={!!feedback||paused} onClick={()=>answer(v)} className={feedback?(v===item.q.answer?'correct-option':v===feedback.selected?'incorrect-option':'muted-option'):''}><span className="answer-key">{i+1}</span>{item.kind==='flag'?<FlagImage code={v}/>:<strong>{v}</strong>}{feedback&&v===item.q.answer&&<CheckCircle2 size={19}/>}</button>)}</div>}
 {feedback?<div className={'answer-feedback '+(feedback.ok?'is-correct':'is-wrong')} role="status">{feedback.ok?<CheckCircle2/>:<XCircle/>}<div><strong>{feedback.ok?'Excellent!':isLocator&&!picked?(seconds===0?'Time’s up':'Skipped'):'Not quite.'}</strong><p>{isLocator?locatorFeedback:item.q.explanation||feedback.answer}</p></div><button onClick={advance} className="next-button">Continue <SkipForward size={17}/></button></div>:<button className="skip-button" onClick={()=>answer()}><SkipForward size={16}/> Skip question</button>}</aside></section>
 {paused&&<div className="modal-backdrop"><div className="pause-dialog" role="dialog" aria-modal="true" aria-label="Expedition paused"><Pause size={32}/><h2>Expedition paused</h2><p>Your current round is paused.</p><button className="primary" onClick={()=>setPaused(false)}><Play size={17}/> Resume</button><button className="secondary" onClick={onHome}>{practice?'Back to results':'Leave expedition'}</button></div></div>}</main>;
}
function MemoryGame({onFinish,onHome}:{onFinish:(r:GameResult)=>void;onHome:()=>void}){
 const {region,difficulty}=useGameStore(),[cards,setCards]=useState(()=>createMemoryCards(region,difficulty)),[open,setOpen]=useState<string[]>([]),[attempts,setAttempts]=useState(0),[matches,setMatches]=useState(0),[seconds,setSeconds]=useState(0);
 const pending=useRef<ReturnType<typeof setTimeout>|null>(null),lock=useRef(false),completed=useRef(false),pairCount=cards.length/2;
 useEffect(()=>{const timer=setInterval(()=>setSeconds(s=>s+1),1000);return()=>{clearInterval(timer);if(pending.current)clearTimeout(pending.current);};},[]);
 useEffect(()=>{if(pairCount>0&&matches===pairCount&&!completed.current){completed.current=true;onFinish({score:Math.max(0,matches*200-(attempts-matches)*30),correct:matches,total:attempts});}},[matches,pairCount,attempts]);
 const flip=(card:MemoryCard)=>{if(lock.current||card.matched||open.includes(card.id))return;if(!open.length){setOpen([card.id]);return;}lock.current=true;const first=cards.find(c=>c.id===open[0])!;setOpen([first.id,card.id]);setAttempts(a=>a+1);const ok=first.countryId===card.countryId;if(ok){playCorrectSound();useProgressStore.getState().discoverCountry(card.countryId);}else playWrongSound();pending.current=setTimeout(()=>{if(ok){setCards(prev=>prev.map(c=>c.countryId===card.countryId?{...c,matched:true}:c));setMatches(m=>m+1);}setOpen([]);lock.current=false;},ok?600:1000);};
 return <main className="memory-screen"><header className="play-header"><button className="icon-text" onClick={onHome}><ArrowLeft size={18}/> Home</button><div className="play-mode"><Compass/> Memory match</div><div className="memory-stat">{matches}/{pairCount} pairs · {attempts} attempts</div><Timer seconds={seconds}/></header><section className="memory-intro"><h1>Find the matching flag.</h1><p>Turn two cards at a time. Match every country's name with its flag.</p></section><div className="memory-grid">{cards.map(c=>{const shown=c.matched||open.includes(c.id);return <button key={c.id} aria-label={shown?c.type==='name'?c.value:'Flag card':'Hidden card'} className={'memory-card '+(shown?'flipped':'')+(c.matched?' matched':'')} disabled={c.matched} onClick={()=>flip(c)}>{shown?c.type==='flag'?<FlagImage code={c.value}/>:<strong>{c.value}</strong>:<><Compass size={31}/><span>GeoSphere</span></>}{c.matched&&<CheckCircle2 size={16}/>}</button>})}</div></main>;
}
