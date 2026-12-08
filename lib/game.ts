export type Kind = 'coin' | 'cone' | 'traffic';
export type CardKey = 'objects' | 'action' | 'judgment' | 'score' | 'sequence' | 'end' | 'screen' | 'exception';
export type Place='pickup'|'fuel'|'drop';
export type GameParameter={name:string;label:string;value:number|string|boolean};
export type GeneratedGame={title:string;code:string;cards:{id:CardKey;title:string;summary:string;evidence:string;parameters:GameParameter[]}[]};
export type Spec = {
  destinations:Place[];missionInterval:number|null;arrivalRadius:number|null;missionGoal:number|null;showObjective:boolean|null;replaceMission:boolean|null;generated:GeneratedGame|null;
  game:'car'; level:1|2|3; laps:number|null; checkpointOrder:boolean|null; fuel:boolean|null; delivery:boolean|null; title:string; kinds:Kind[]; interaction:'arrows'|'buttons'|null; speed:number|null;
  judgment:'stop'|'pass'|null; score:number|null; penalty:number|null;
  sequence:'judge-score'|'score-judge'|null; goal:number|null; timeLimit:number|null;
  showScore:boolean|null; consume:'once'|'repeat'|null;
  enabled:CardKey[]; evidence:Partial<Record<CardKey,string>>;
};
export const KINDS:Record<Kind,{name:string;item:string;color:string}>={
 coin:{name:'코인',item:'코인',color:'#edc359'},cone:{name:'안전콘',item:'안전콘',color:'#e58e5d'},traffic:{name:'다른 자동차',item:'다른 자동차',color:'#87a5c6'}
};
export const CARDS:Record<CardKey,{name:string;type:string;category:string;hint:string;color:string}>={
 objects:{name:'도로 위의 대상',type:'Object',category:'대상',hint:'도로 위에 무엇이 등장할까?',color:'blue'},
 action:{name:'자동차 움직이기',type:'Method',category:'행동',hint:'어떻게 조작하고 얼마나 빠르게 달릴까?',color:'violet'},
 judgment:{name:'충돌 판단하기',type:'Condition',category:'규칙',hint:'장애물과 부딪히면 어떻게 될까?',color:'orange'},
 score:{name:'점수 바꾸기',type:'Property',category:'규칙',hint:'코인을 먹거나 장애물과 부딪히면 점수가 어떻게 바뀔까?',color:'orange'},
 sequence:{name:'실행 순서',type:'Sequence',category:'순서',hint:'코인인지 장애물인지 먼저 확인해야 할까?',color:'teal'},
 end:{name:'게임 마무리',type:'Goal',category:'종료',hint:'어떤 목표를 이루면 게임이 끝날까?',color:'pink'},
 screen:{name:'화면에 보여주기',type:'View',category:'화면',hint:'운전자에게 어떤 정보를 보여줄까?',color:'blue'},
 exception:{name:'같은 코인 다시 만나기',type:'Exception',category:'예외',hint:'같은 코인에 계속 닿아 있으면 어떻게 될까?',color:'violet'}
};
export const CARD_FIELDS:Record<CardKey,(keyof Spec)[]>={objects:['kinds','destinations'],action:['interaction','speed'],judgment:['judgment','arrivalRadius'],score:['score','penalty'],sequence:['sequence','checkpointOrder','delivery','missionInterval'],end:['goal','timeLimit','laps','missionGoal'],screen:['showScore','showObjective'],exception:['consume','fuel','replaceMission']};
export const EXAMPLE='코인, 안전콘, 다른 자동차가 나오는 자동차 게임을 만들고 싶어. 방향키로 차선을 바꾸고 시속 60으로 달려. 장애물과 부딪히면 멈춰. 코인은 한 번만 먹고, 대상을 확인한 다음 점수를 바꿔서 점수판에 보여줘.';
export function emptySpec():Spec{return {destinations:[],missionInterval:null,arrivalRadius:null,missionGoal:null,showObjective:null,replaceMission:null,generated:null,game:'car',level:1,laps:null,checkpointOrder:null,fuel:null,delivery:null,title:'초록길 드라이브',kinds:[],interaction:null,speed:null,judgment:null,score:null,penalty:null,sequence:null,goal:null,timeLimit:null,showScore:null,consume:null,enabled:['objects','action','judgment','score','sequence','end'],evidence:{}};}
// This fallback deliberately recognizes only explicit supported phrases, without inferring missing rules.
export function parseRequest(text:string,previous:Spec=emptySpec()):Spec{
 const s=structuredClone(previous);const mark=(key:CardKey)=>{s.evidence[key]=text;};
 const mentioned=(Object.keys(KINDS) as Kind[]).filter(k=>text.includes(KINDS[k].name));
 if(mentioned.length&&(previous.kinds.length===0||/등장|나오는|나오게|배치|추가|대상|만 나오/.test(text))){s.kinds=/추가/.test(text)?[...new Set([...s.kinds,...mentioned])]:mentioned;mark('objects');}
 if(/방향키|키보드|A\s*\/\s*D/i.test(text)){s.interaction='arrows';mark('action');}
 if(/버튼으로|버튼을|버튼만/.test(text)){s.interaction='buttons';mark('action');}
 const speed=text.match(/(?:시속|속도(?:는|를|가)?\s*)\s*(\d{1,3})/);if(speed&&Number(speed[1])>=20&&Number(speed[1])<=160){s.speed=Number(speed[1]);mark('action');}
 const crash=/(?:부딪|충돌|닿으면|닿았을)/;
 if(crash.test(text)&&/(?:멈춰|멈추|멈춤|게임 오버|게임오버|즉시 종료|바로 종료)/.test(text)){s.judgment='stop';mark('judgment');}
 if(crash.test(text)&&/(?:통과|계속 달|멈추지|지나가)/.test(text)){s.judgment='pass';mark('judgment');}
 const reward=text.match(/코인[^0-9,.!?\n]{0,16}(\d{1,3})\s*점(?![^0-9,.!?\n]{0,10}(?:끝|종료|성공))/);
 if(reward){s.score=Number(reward[1]);mark('score');}
 const penalty=text.match(/(?:충돌|부딪|장애물)[^0-9,.!?\n]{0,16}(\d{1,3})\s*점[^0-9,.!?\n]{0,6}(?:빼|깎|감점|잃)/);
 if(penalty){s.penalty=Number(penalty[1]);mark('score');}
 if(/점수[^.!?\n]{0,10}먼저|(?:판정|확인)[^.!?\n]{0,5}전에[^.!?\n]{0,5}점수/.test(text)){s.sequence='score-judge';mark('sequence');}
 else if(/(?:대상|충돌|코인|판정|확인)[^.!?\n]{0,16}(?:다음|뒤|후|먼저)[^.!?\n]{0,12}점수/.test(text)){s.sequence='judge-score';mark('sequence');}
 const goal=text.match(/(\d{1,3})\s*점[^0-9,.!?\n]{0,14}(?:끝|종료|성공|달성하면)/);if(goal&&Number(goal[1])>0){s.goal=Number(goal[1]);mark('end');}
 const time=text.match(/(\d{1,3})\s*초[^0-9,.!?\n]{0,12}(?:끝|종료|제한)/);if(time&&Number(time[1])>0){s.timeLimit=Number(time[1]);mark('end');}
 if(/점수[^.!?\n]{0,16}(?:보여|표시)/.test(text)){s.showScore=true;mark('screen');}
 if(/점수[^.!?\n]{0,10}(?:숨겨|숨기)/.test(text)){s.showScore=false;mark('screen');}
 if(/코인[^.!?\n]{0,10}(?:한 번만|한번만|사라)/.test(text)){s.consume='once';mark('exception');}
 if(/(?:코인[^.!?\n]{0,10}(?:여러 번|계속 점수|반복)|같은 코인[^.!?\n]{0,10}다시)/.test(text)){s.consume='repeat';mark('exception');}
 for(const [word,key] of [['점수 규칙','score'],['종료 조건','end'],['충돌 규칙','judgment'],['조작 규칙','action']] as const)if(text.includes(word)&&new RegExp(word+'[^.!?\\n]{0,6}(?:삭제|없애|미정)').test(text)){Object.assign(s,resetCard(s,key));mark(key);}
 if(s.level>1){const reward=text.match(/(?:체크포인트|배달)[^0-9,.!?\n]{0,15}(\d{1,3})\s*점/);if(reward){s.score=Number(reward[1]);mark('score');}if(/경계|도로 밖/.test(text)&&/막|못 나가|이동 제한/.test(text)){s.judgment='pass';mark('judgment');}}
 const laps=text.match(/(\d+)\s*바퀴/);if(laps){s.laps=Math.max(1,Math.min(20,Number(laps[1])));mark('end');}
 if(/체크포인트.*순서|순서대로.*체크포인트/.test(text)){s.checkpointOrder=true;mark('sequence');}
 if(/연료.*(?:사용|소모|줄|관리)|주유/.test(text)){s.fuel=true;mark('exception');}
 if(/연료.*(?:무제한|없애|사용하지)/.test(text)){s.fuel=false;mark('exception');}
 if(/(?:물건|화물|택배).*픽업.*배달|픽업.*다음.*배달|수령.*배송/.test(text)){s.delivery=true;mark('sequence');}
 if(s.level===2){const places=(['pickup','fuel','drop'] as const).filter(k=>text.includes({pickup:'창고',fuel:'주유',drop:'배달'}[k]));if(places.length&&/장소|대상|나오|등장|방문|중 하나|목적지/.test(text)){s.destinations=[...new Set([...s.destinations,...places])];mark('objects');}
 const interval=text.match(/(\d{1,3})\s*초(?:에)?\s*(?:한\s*번|마다|간격)/);if(interval){s.missionInterval=Math.max(1,Number(interval[1]));mark('sequence');}
 const radius=text.match(/(?:반경|거리|도착 범위)\s*(\d{1,3})/);if(radius){s.arrivalRadius=Math.max(1,Number(radius[1]));mark('judgment');}
 if(/도착하면|방문하면|찍으면|가까이.*도착/.test(text)&&s.arrivalRadius===null){s.arrivalRadius=24;mark('judgment');}
 const reward=text.match(/(?:미션|방문|도착|성공)[^0-9,.!?\n]{0,14}(\d{1,3})\s*점/);if(reward){s.score=Number(reward[1]);mark('score');}
 const count=text.match(/(?:미션|방문)[^0-9,.!?\n]{0,6}(\d{1,3})\s*(?:번|회|개)[^.!?\n]{0,10}(?:끝|종료|성공)/);if(count){s.missionGoal=Math.max(1,Number(count[1]));mark('end');}
 if(/(?:목적지|메시지|미션|안내)[^.!?\n]{0,12}(?:보여|표시|띄워|떠)/.test(text)){s.showObjective=true;mark('screen');}
 if(/(?:미완료|못.*했|실패|이전 미션|새 미션)[^.!?\n]{0,20}(?:교체|넘어|바꿔|다음)/.test(text)){s.replaceMission=true;mark('exception');}}
 return s;
}
export const initialSpec=()=>parseRequest(EXAMPLE);
export function missing(key:CardKey,s:Spec){if(s.level===3)return !s.generated?.cards.some(c=>c.id===key);if(s.level===2)return ({objects:!s.destinations.length,action:s.interaction===null||s.speed===null,judgment:s.arrivalRadius===null,score:s.score===null,sequence:s.missionInterval===null,end:s.missionGoal===null&&s.timeLimit===null,screen:s.showObjective===null,exception:s.replaceMission===null})[key];return ({objects:!s.kinds.length,action:s.interaction===null||s.speed===null,judgment:s.judgment===null,score:s.score===null,sequence:s.sequence===null,end:s.goal===null&&s.timeLimit===null,screen:s.showScore===null,exception:s.consume===null})[key];}
export function describe(key:CardKey,s:Spec):string[]{if(s.level===3){const c=s.generated?.cards.find(c=>c.id===key);return c?[c.summary,...c.parameters.map(p=>p.label+' · '+String(p.value))]:['아직 정해지지 않음'];}if(s.level===2){const lines:Record<CardKey,string[]>={objects:[s.destinations.length?s.destinations.map(k=>({pickup:'창고',fuel:'주유소',drop:'배달지'}[k])).join(' · '):'방문 장소 · 미정'],action:[s.interaction?'방향키 / 화면 버튼으로 자유 이동':'조작 · 미정',s.speed===null?'속도 · 미정':'이동 속도 '+s.speed],judgment:[s.arrivalRadius===null?'도착 거리 · 미정':'목적지 반경 '+s.arrivalRadius+' 이내면 도착',s.judgment?'도로 경계에서 이동 제한':'경계 처리 · 미정'],score:[s.score===null?'미션 보상 · 미정':'미션 완료 +'+s.score+'점'],sequence:[s.missionInterval===null?'미션 주기 · 미정':s.missionInterval+'초마다 새 방문 미션'],end:[s.missionGoal===null?'목표 미션 수 · 미정':s.missionGoal+'회 완료 시 성공',s.timeLimit===null?'제한 시간 · 미정':s.timeLimit+'초 후 종료'],screen:[s.showObjective?'상단에 현재 목적지 표시':'목적지 표시 · 미정',s.showScore?'점수 표시':'점수 표시 · 미정'],exception:[s.replaceMission===null?'미완료 미션 처리 · 미정':s.replaceMission?'미완료여도 다음 미션으로 교체':'현재 미션 완료까지 유지']};return lines[key];}const lines:Record<CardKey,string[]>={objects:['내 자동차 · 3차선 도로',s.kinds.length?s.kinds.map(k=>KINDS[k].name).join(' · '):'도로 위 대상 · 아직 정해지지 않음'],action:[s.interaction===null?'조작 방법 · 아직 정해지지 않음':s.interaction==='arrows'?'방향키 / A·D로 차선 변경':'화면 버튼으로 차선 변경',s.speed===null?'주행 속도 · 미정':`시속 ${s.speed}km로 자동 주행`],judgment:[s.judgment===null?'아직 정해지지 않음':s.judgment==='stop'?'장애물과 충돌하면 게임 종료':'장애물과 충돌해도 계속 주행'],score:[s.score===null?'코인 점수 · 아직 정해지지 않음':`코인을 먹으면 +${s.score}점`,s.penalty===null?'충돌 감점 · 미정':`충돌하면 −${s.penalty}점`],sequence:[s.sequence===null?'아직 정해지지 않음':s.sequence==='judge-score'?'대상 확인 → 점수 변경':'점수 변경 → 대상 확인'],end:[s.goal===null?'목표 점수 · 미정':`${s.goal}점에 도달하면 성공`,s.timeLimit===null?'제한 시간 · 미정':`${s.timeLimit}초 후 종료`],screen:[s.showScore===null?'아직 정해지지 않음':s.showScore?'점수판 보여주기':'점수판 숨기기'],exception:[s.consume===null?'아직 정해지지 않음':s.consume==='once'?'코인은 한 번만 먹고 사라지기':'같은 코인 반복 획득']};return lines[key];}

export function resetCard(s:Spec,key:CardKey):Spec{const next=structuredClone(s);const blank=emptySpec();for(const field of CARD_FIELDS[key])(next as unknown as Record<string,unknown>)[field]=blank[field];delete next.evidence[key];return next;}
export function changedDesignCards(before:Spec,after:Spec):CardKey[]{return (Object.keys(CARDS) as CardKey[]).filter(key=>CARD_FIELDS[key].some(field=>JSON.stringify(before[field])!==JSON.stringify(after[field]))||JSON.stringify(before.generated?.cards.find(c=>c.id===key))!==JSON.stringify(after.generated?.cards.find(c=>c.id===key)));}
export function validateSpec(value:unknown):Spec{
 if(!value||typeof value!=='object')throw new Error('설계 형식이 올바르지 않아요.');const v=value as Spec;const s=emptySpec();
 s.destinations=Array.isArray(v.destinations)?[...new Set(v.destinations)]:[];if(s.destinations.some(k=>!['pickup','fuel','drop'].includes(k)))throw new Error('목적지 설정을 확인해 주세요.');
 for(const key of ['missionInterval','arrivalRadius','missionGoal'] as const){const n=v[key]??null;if(n!==null&&(!Number.isInteger(n)||n<1||n>999))throw new Error('미션 숫자 범위를 확인해 주세요.');s[key]=n;}
 for(const key of ['showObjective','replaceMission'] as const){const n=v[key]??null;if(n!==null&&typeof n!=='boolean')throw new Error('미션 규칙 형식을 확인해 주세요.');s[key]=n;}
 s.generated=v.generated??null;if(s.generated){if(typeof s.generated.code!=='string'||s.generated.code.length>45000||!Array.isArray(s.generated.cards))throw new Error('생성 게임 형식을 확인해 주세요.');const ids=new Set<string>();for(const c of s.generated.cards){if(!Object.hasOwn(CARDS,c.id)||ids.has(c.id)||typeof c.title!=='string'||typeof c.summary!=='string'||typeof c.evidence!=='string'||!Array.isArray(c.parameters)||c.parameters.length>12)throw new Error('생성 카드 형식을 확인해 주세요.');ids.add(c.id);for(const p of c.parameters){if(!/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/.test(p.name)||typeof p.label!=='string'||!['string','boolean','number'].includes(typeof p.value)||(typeof p.value==='number'&&!Number.isFinite(p.value)))throw new Error('카드 변수 형식을 확인해 주세요.');}}}
 s.level=v.level??1;if(![1,2,3].includes(s.level))throw new Error('지원하지 않는 단계입니다.');
 for(const key of ['checkpointOrder','fuel','delivery'] as const){const n=v[key]??null;if(n!==null&&typeof n!=='boolean')throw new Error('규칙 형식이 올바르지 않아요.');s[key]=n;}
 s.laps=v.laps??null;if(s.laps!==null&&(!Number.isInteger(s.laps)||s.laps<1||s.laps>20))throw new Error('바퀴 수는 1~20입니다.');
 if(v.game!=='car')throw new Error('자동차 게임 설계만 불러올 수 있어요. 이전 분리배출 기록은 별도로 보존됩니다.');
 if(!Array.isArray(v.kinds)||v.kinds.some(k=>typeof k!=='string'||!Object.hasOwn(KINDS,k)))throw new Error('지원하지 않는 대상이에요.');s.kinds=[...new Set(v.kinds)];
 for(const [key,values] of Object.entries({interaction:['arrows','buttons',null],judgment:['stop','pass',null],sequence:['judge-score','score-judge',null],consume:['once','repeat',null],showScore:[true,false,null]})){const n=(v as unknown as Record<string,unknown>)[key];if(!values.includes(n as never))throw new Error('설정 값이 올바르지 않아요.');(s as unknown as Record<string,unknown>)[key]=n;}
 for(const key of ['score','penalty','goal','timeLimit','speed'] as const){const n=v[key];const min=key==='speed'?20:key==='goal'||key==='timeLimit'?1:0;const max=key==='speed'?160:999;if(n!==null&&(!Number.isInteger(n)||n<min||n>max))throw new Error(key==='speed'?'속도는 20~160 사이로 정해주세요.':'숫자 설정 범위를 확인해 주세요.');s[key]=n;}
 s.title=typeof v.title==='string'?v.title.slice(0,60):s.title;s.enabled=Array.isArray(v.enabled)?[...new Set(v.enabled.filter(k=>Object.hasOwn(CARDS,k)))]:s.enabled;
 s.evidence=Object.fromEntries(Object.entries(v.evidence??{}).filter(([k,n])=>Object.hasOwn(CARDS,k)&&typeof n==='string').map(([k,n])=>[k,(n as string).slice(0,2000)]));return s;
}
export type RoadItem={id:string;kind:Kind;lane:number;y:number;resolved:boolean};
export type PlayState={items:RoadItem[];lane:number;score:number;turn:number;elapsed:number;distance:number;spawnCount:number;finished:boolean;endReason:'goal'|'time'|'crash'|null;feedback:string;events:{text:string;score:number;outcome:string;at:number}[]};
function roadItem(s:Spec,index:number,y:number):RoadItem|null{if(!s.kinds.length)return null;const pattern=[1,0,2,0,1,2,1];return {id:`road-${index}`,kind:s.kinds[index%s.kinds.length],lane:pattern[index%pattern.length],y,resolved:false};}
export function startGame(s:Spec):PlayState{return {items:[roadItem(s,0,.4),roadItem(s,1,-.05),roadItem(s,2,-.5)].filter((i):i is RoadItem=>i!==null),lane:1,score:0,turn:0,elapsed:0,distance:0,spawnCount:3,finished:false,endReason:null,feedback:s.speed===null?'자동차가 아직 움직이지 않아요.':'차선을 바꾸며 도로 위의 대상을 관찰해 보세요.',events:[]};}
export function steer(s:Spec,state:PlayState,direction:-1|1):PlayState{if(state.finished)return state;if(s.interaction===null)return {...state,feedback:'조작했지만 차선이 바뀌지 않아요.'};return {...state,lane:Math.max(0,Math.min(2,state.lane+direction))};}
// Fixed 100 ms simulation ticks keep comparisons reproducible; no random bugs are injected.
export function stepGame(s:Spec,state:PlayState,dt=.1):PlayState{
 if(state.finished||!Number.isFinite(dt)||dt<=0||dt>.25)return state;
 const elapsed=Math.round((state.elapsed+dt)*1000)/1000;
 if(s.timeLimit!==null&&elapsed>=s.timeLimit)return {...state,elapsed:s.timeLimit,finished:true,endReason:'time',feedback:'시간이 끝났어요. 어떤 결과가 나왔나요?'};
 if(s.speed===null)return {...state,elapsed};
 const movement=s.speed/240*dt;const distance=state.distance+movement;let score=state.score,turn=state.turn,feedback=state.feedback,events=state.events,finished=false,endReason:PlayState['endReason']=null;
 let items=state.items.map(i=>({...i,y:i.y+movement}));
 for(const item of items){if(item.resolved||item.y<.73||item.y>.91||item.lane!==state.lane)continue;
  const coin=item.kind==='coin';let outcome=coin?'코인 접촉':s.judgment===null?'충돌 처리 미정':'장애물 충돌';
  if(s.sequence==='score-judge')score+=s.score??0;
  else if(s.sequence==='judge-score'){if(coin)score+=s.score??0;else if(s.judgment!==null)score-=s.penalty??0;}
  score=Math.max(0,score);turn++;
  feedback=coin?'코인을 만났어요. 점수는 어떻게 달라졌나요?':s.judgment===null?'장애물에 닿았지만 계속 달리고 있어요.':s.judgment==='stop'?'장애물과 충돌해 주행을 마쳤어요.':'장애물과 충돌한 뒤 계속 달리고 있어요.';
  if(!coin&&s.judgment==='stop'){finished=true;endReason='crash';}
  else if(s.goal!==null&&score>=s.goal){finished=true;endReason='goal';feedback='목표 점수에 도착했어요!';outcome='목표 달성';}
  events=[...events,{text:KINDS[item.kind].name,score,outcome,at:elapsed}].slice(-50);
  // Undefined duplicate handling intentionally leaves coins active while touching them.
  if(!coin||s.consume==='once')item.resolved=true;
  if(finished)break;
 }
 items=items.filter(i=>i.y<1.12&&!(i.kind==='coin'&&i.resolved));
 let spawnCount=state.spawnCount;
 while(distance>=(spawnCount-2)*.45){const item=roadItem(s,spawnCount,-.5);if(item)items.push(item);spawnCount++;}
 return {...state,items,score,turn,elapsed,distance,spawnCount,finished,endReason,feedback,events};
}
