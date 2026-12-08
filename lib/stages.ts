import {emptySpec,type Spec,type Place,type PlayState} from './game.ts';
export const STAGES={1:{title:'차선 드라이브',brief:'좌우로 차선을 바꾸며 코인을 모으고 장애물을 피해요.',ct:'대상 · 조건 · 행동',task:'원본을 해보고 조작, 점수, 충돌 규칙을 설명해 보세요.'},2:{title:'도시 방문 미션',brief:'10초마다 창고·주유소·배달지 중 한 곳이 지정돼요. 방향키로 이동해 방문 미션을 완료하세요.',ct:'공간 이동 · 시간 · 조건 · 예외',task:'장소와 주행, 주기·도착 판정·미완료 처리를 설명해 보세요.'},3:{title:'자유 게임 제작',brief:'원본 없이 DECO와 대화하며 나만의 게임을 코딩해요.',ct:'자유 설계 · 모듈 · 코드',task:'게임 아이디어를 말하면 API가 코드를 작성해요. 발견한 카드의 변수도 직접 바꿀 수 있어요.'}};
export function referenceSpec(level:1|2):Spec{return {...emptySpec(),level,title:STAGES[level].title,kinds:level===1?['coin','cone','traffic']:[],interaction:'arrows',speed:level===2?120:60,judgment:level===1?'stop':'pass',score:10,penalty:level===1?5:0,sequence:'judge-score',goal:level===1?30:null,timeLimit:level===1?90:120,showScore:true,consume:'once',destinations:level===2?['pickup','fuel','drop']:[],missionInterval:level===2?10:null,arrivalRadius:level===2?24:null,missionGoal:level===2?5:null,showObjective:level===2?true:null,replaceMission:level===2?true:null};}
export function learnerSpec(level:1|2|3):Spec{return {...emptySpec(),level,title:level===3?'나의 자유 게임':`내 ${STAGES[level].title}`,enabled:[]};}
export const CITY:Record<Place,{x:number;y:number;name:string}>={pickup:{x:80,y:85,name:'창고'},fuel:{x:80,y:315,name:'주유소'},drop:{x:320,y:315,name:'배달지'}};
export type DriveState={x:number;y:number;angle:number;elapsed:number;score:number;finished:boolean;reason:string;feedback:string;events:PlayState['events'];touching:string|null;mission:Place|null;missionIndex:number;nextMissionAt:number;completed:number;missed:number};
export function startDrive():DriveState{return {x:200,y:85,angle:270,elapsed:0,score:0,finished:false,reason:'',feedback:'게임 화면을 누르고 방향키로 이동해 보세요.',events:[],touching:null,mission:null,missionIndex:0,nextMissionAt:0,completed:0,missed:0};}
export function driveLog(n:DriveState):PlayState{return {items:[],lane:0,score:n.score,turn:n.completed+n.missed,elapsed:n.elapsed,distance:0,spawnCount:0,finished:n.finished,endReason:!n.finished?null:n.reason==='시간 종료'?'time':n.reason==='도로 경계 충돌'?'crash':'goal',feedback:n.feedback,events:n.events};}
export function onRoad(x:number,y:number,_level=2){return x>=51&&x<=349&&y>=56&&y<=344&&(Math.abs(x-80)<29||Math.abs(x-200)<29||Math.abs(x-320)<29||Math.abs(y-85)<29||Math.abs(y-200)<29||Math.abs(y-315)<29);}
export function stepDrive(s:Spec,g:DriveState,input:{dx:number;dy:number},dt=.1):DriveState{
 if(g.finished||!Number.isFinite(dt)||dt<=0||dt>.25)return g;const n={...g,elapsed:Math.round((g.elapsed+dt)*1000)/1000};
 const event=(text:string,outcome:string)=>{n.events=[...n.events,{text,score:n.score,outcome,at:n.elapsed}].slice(-50);n.feedback=outcome;};
 if(s.timeLimit!==null&&n.elapsed>=s.timeLimit)return {...n,elapsed:s.timeLimit,finished:true,reason:'시간 종료',feedback:'시간이 끝났어요.'};
 if(s.missionInterval!==null&&s.destinations.length){const due=Math.floor((n.elapsed+1e-6)/s.missionInterval);if(due>n.missionIndex){n.missionIndex=due;n.nextMissionAt=(due+1)*s.missionInterval;if(!n.mission||s.replaceMission===true){if(n.mission){n.missed++;event(CITY[n.mission].name,'미완료 · 새 미션으로 교체');}n.mission=s.destinations[(due-1)%s.destinations.length];event('방문 미션',CITY[n.mission].name+'에 다녀오세요!');}}else if(n.nextMissionAt===0)n.nextMissionAt=s.missionInterval;}
 const norm=Math.hypot(input.dx,input.dy);
 if(norm&&s.interaction!==null&&s.speed!==null){const d=s.speed*.7*dt;const x=Math.max(25,Math.min(375,n.x+input.dx/norm*d)),y=Math.max(25,Math.min(375,n.y+input.dy/norm*d));n.angle=Math.atan2(input.dy,input.dx)*180/Math.PI+90;
 if(!onRoad(x,y)&&s.judgment!==null){if(g.touching!=='wall'){n.score=Math.max(0,n.score-(s.penalty??0));event('도로 경계','도로 경계에 닿았어요.');}n.touching='wall';if(s.judgment==='stop'){n.finished=true;n.reason='도로 경계 충돌';}return n;}n.x=x;n.y=y;n.touching=null;}
 if(n.mission&&s.arrivalRadius!==null&&Math.hypot(n.x-CITY[n.mission].x,n.y-CITY[n.mission].y)<=s.arrivalRadius){const place=n.mission;n.completed++;n.score+=s.score??0;n.mission=null;event(CITY[place].name,'방문 미션 완료!');}
 if(s.missionGoal!==null&&n.completed>=s.missionGoal){n.finished=true;n.reason='방문 미션 성공';}else if(s.goal!==null&&n.score>=s.goal){n.finished=true;n.reason='목표 점수 달성';}return n;
}


