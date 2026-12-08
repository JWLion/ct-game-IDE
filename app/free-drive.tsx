'use client';
import {useEffect,useRef,useState} from 'react';
import {CarArt} from './car-game';
import {CITY,STAGES,startDrive,stepDrive,driveLog} from '../lib/stages';
import type {Spec,PlayState} from '../lib/game';
export default function FreeDrive({spec,runId,active,suspended,onStart,onEvent}:{spec:Spec;runId:number;active:boolean;suspended?:boolean;onStart?:()=>void;onEvent?:(s:PlayState)=>void}){
 const containerRef=useRef<HTMLDivElement>(null);const tap=useRef<{dx:number;dy:number}|null>(null);
 const [g,setG]=useState(startDrive);const [pause,setPause]=useState(false);const ref=useRef(g);const keys=useRef(new Set<string>());const callback=useRef(onEvent);callback.current=onEvent;
 useEffect(()=>{const n=startDrive();ref.current=n;setG(n);keys.current.clear();setPause(false);},[spec,runId]);
 useEffect(()=>{keys.current.clear();tap.current=null;if(active&&!suspended&&!pause)containerRef.current?.focus({preventScroll:true});},[active,suspended,pause]);
 useEffect(()=>{if(!active||suspended||pause)return;const t=setInterval(()=>{const old=ref.current;const dx=Number(keys.current.has('right'))-Number(keys.current.has('left')),dy=Number(keys.current.has('down'))-Number(keys.current.has('up'));const input=dx||dy?{dx,dy}:tap.current??{dx:0,dy:0};tap.current=null;const n=stepDrive(spec,old,input);ref.current=n;setG(n);if(n.events!==old.events||n.finished!==old.finished)callback.current?.(driveLog(n));},100);return ()=>clearInterval(t);},[spec,active,suspended,pause]);
 const direction=(key:string)=>({ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down'} as Record<string,string>)[key];
 return <div ref={containerRef} className="free-drive game-wrap" tabIndex={0} role="group" aria-label="자유 주행 게임 조작 영역" onBlur={()=>keys.current.clear()} onKeyDown={e=>{const d=direction(e.key);if(d&&spec.interaction==='arrows'){e.preventDefault();keys.current.add(d);if(!e.repeat)tap.current={dx:d==='right'?1:d==='left'?-1:0,dy:d==='down'?1:d==='up'?-1:0};}}} onKeyUp={e=>{const d=direction(e.key);if(d){e.preventDefault();keys.current.delete(d);}}}>
 <div className="drive-title"><b>{STAGES[spec.level].title}</b><span>{spec.showScore?`${g.score}점 · `:''}{Math.floor(g.elapsed)}초</span></div>
 {spec.showObjective&&<div className="mission-banner" role="status"><b>{g.mission?CITY[g.mission].name+'에 다녀오세요!':'다음 방문 미션을 기다려요.'}</b><span>{g.nextMissionAt?Math.max(0,Math.ceil(g.nextMissionAt-g.elapsed))+'초 뒤 새 미션':''}</span></div>}<svg className="free-map" viewBox="0 0 400 400" aria-label="창고·배달지·주유소가 있는 도시 방문 도로">
 <rect width="400" height="400" fill="#b4cba0"/><rect x="80" y="85" width="240" height="230" rx="8" fill="none" stroke="#f3e7c4" strokeWidth="65"/><rect x="80" y="85" width="240" height="230" rx="8" fill="none" stroke="#4b6669" strokeWidth="55"/>
 <path d="M80 85H320V315H80ZM80 200H320M200 85V315" fill="none" stroke="#4b6669" strokeWidth="54"/>{[135,255].map(x=>[140,255].map(y=><g key={x+'-'+y}><rect x={x-20} y={y-20} width="40" height="40" rx="5" fill="#7e9e82"/><rect x={x-14} y={y-14} width="28" height="24" rx="3" fill="#e4dfc6"/></g>))}{(['pickup','fuel','drop'] as const).map(k=><g key={k}><circle cx={CITY[k].x} cy={CITY[k].y} r="22" fill={g.mission===k?'#ffe18b':k==='pickup'?'#c9b1e5':k==='fuel'?'#8acac7':'#efcc8e'} stroke={g.mission===k?'#fff':'transparent'} strokeWidth="4"/><text x={CITY[k].x} y={CITY[k].y+4} textAnchor="middle" fontSize="12">{CITY[k].name}</text></g>)} 
 <g transform={`translate(${g.x} ${g.y}) rotate(${g.angle})`}><foreignObject x="-12" y="-21" width="24" height="42"><CarArt/></foreignObject></g>
 </svg>
 <div className="free-status">방문 {g.completed}회 · 놓친 미션 {g.missed}회 · 속도 {spec.speed??'—'}</div>
 <div className="free-controls">{[['left','←'],['up','↑'],['down','↓'],['right','→']].map(([d,l])=><button key={d} aria-label={`${({left:'왼쪽',right:'오른쪽',up:'위쪽',down:'아래쪽'} as Record<string,string>)[d]} 방향 이동`} disabled={!active||g.finished||pause} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(d);}} onPointerUp={()=>keys.current.delete(d)} onPointerCancel={()=>keys.current.delete(d)}>{l}</button>)}<button disabled={!active} onClick={()=>setPause(p=>!p)}>{pause?'계속':'일시정지'}</button></div>
 <div className="game-feedback">{!active?STAGES[spec.level].brief:g.feedback}</div>
 {!active&&<button className="primary free-start" onClick={onStart}>주행 시작</button>}{g.finished&&<div className="free-result"><b>{g.reason}</b><button className="outlined" onClick={()=>{const n=startDrive();ref.current=n;setG(n);}}>다시 도전</button></div>}
 </div>;
}
