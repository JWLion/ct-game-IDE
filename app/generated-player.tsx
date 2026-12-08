'use client';
import {useEffect,useMemo,useRef,type ComponentProps} from 'react';
import {generatedDocument} from '../lib/generated-runtime';
import type {PlayState} from '../lib/game';
import type LaneGame from './car-game';
export default function GeneratedPlayer({spec,active,runId,onStart,suspended,onEvent}:ComponentProps<typeof LaneGame>){
 const frame=useRef<HTMLIFrameElement>(null);const callback=useRef(onEvent);callback.current=onEvent;const events=useRef<PlayState['events']>([]);const score=useRef(0);const finished=useRef(false);
 const doc=useMemo(()=>spec.generated?.code?generatedDocument(spec.generated):'',[spec.generated,runId]);
 useEffect(()=>{events.current=[];score.current=0;finished.current=false;},[doc]);
 useEffect(()=>{const receive=(e:MessageEvent)=>{if(!frame.current||e.source!==frame.current.contentWindow||e.data?.type!=='deco-game-state')return;const d=e.data;if(typeof d.score!=='number'||!Number.isFinite(d.score)||typeof d.elapsed!=='number'||!Number.isFinite(d.elapsed)||d.elapsed<0||typeof d.finished!=='boolean')return;const message=typeof d.message==='string'?d.message.slice(0,500):'';if(d.score!==score.current||d.finished!==finished.current)events.current=[...events.current,{text:'생성 게임 보고',score:d.score,outcome:message||'상태 변화',at:d.elapsed}].slice(-50);score.current=d.score;finished.current=d.finished;callback.current?.({items:[],lane:0,score:d.score,turn:events.current.length,elapsed:d.elapsed,distance:0,spawnCount:0,finished:d.finished,endReason:d.finished?(d.success?'goal':'crash'):null,feedback:message,events:events.current});};window.addEventListener('message',receive);return ()=>window.removeEventListener('message',receive);},[doc]);
 return <div className="generated-player">{!doc?<div className="free-empty"><b>여기는 나만의 게임 제작실</b><p>원본 게임은 없어요. 원하는 게임을 설명하면 DECO가 코드를 작성해요.</p><p>예: 방향키로 움직이는 자동차가 별을 모으는 게임.</p></div>:!active?<div className="free-empty"><b>{spec.generated?.title}</b><p>작성된 코드를 실행해 결과를 확인해 보세요.</p><button className="primary" onClick={onStart}>내 게임 실행</button></div>:suspended?<div className="free-empty">게임을 잠시 멈췄어요. 화면으로 돌아오면 처음부터 다시 시작해요.</div>:<iframe ref={frame} title="DECO API가 작성한 게임" sandbox="allow-scripts" referrerPolicy="no-referrer" allow="camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'" srcDoc={doc} className="generated-frame"/>}</div>;
}
