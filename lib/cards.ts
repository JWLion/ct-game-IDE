import {CARDS,type CardKey,type Spec} from './game.ts';
export const CARD_ORDER:CardKey[]=['objects','action','judgment','score','sequence','end','screen','exception'];
const labels:Record<number,Partial<Record<CardKey,[string,string]>>>={
 1:{objects:['자동차와 아이템','어떤 대상이 등장하나요?'],action:['차선과 속도','어떻게 움직이고 얼마나 빠른가요?'],judgment:['충돌 조건','무엇에 닿으면 어떤 결과가 생기나요?'],score:['코인과 점수','점수가 언제 얼마나 바뀌나요?'],sequence:['판단과 점수 순서','무엇을 먼저 확인하나요?'],end:['성공과 종료','언제 성공하거나 끝나나요?'],screen:['게임 정보 표시','어떤 정보를 보여주나요?'],exception:['아이템 중복 처리','이미 먹은 아이템을 다시 만나면?']},
 2:{objects:['방문할 장소','어디를 방문하나요?'],action:['자유 이동과 속도','어떤 입력으로 어디까지 움직이나요?'],judgment:['도착과 경계 판정','언제 목적지에 도착했다고 하나요?'],score:['미션 완료 보상','미션을 완료하면 어떤 보상이 있나요?'],sequence:['미션 주기','얼마마다 새 목적지를 정하나요?'],end:['미션 목표와 종료','몇 회를 완료하면 끝나나요?'],screen:['목적지 안내','현재 할 일을 어디에 보여주나요?'],exception:['미완료 미션 처리','시간 안에 못 가면 어떻게 되나요?']},
 3:{objects:['게임 속 대상','게임에 어떤 것들이 있나요?'],action:['조작과 움직임','플레이어가 무엇을 할 수 있나요?'],judgment:['조건과 판정','어떤 상황을 확인하나요?'],score:['보상과 자원','어떤 값이 변하나요?'],sequence:['순서와 반복','어떤 일이 먼저, 얼마나 자주 일어나나요?'],end:['목표와 종료','성공과 실패를 어떻게 정하나요?'],screen:['화면과 안내','무엇을 어떻게 보여주나요?'],exception:['예외 상황','특별한 상황은 어떻게 처리하나요?']}
};
export function cardMeta(level:number,id:CardKey){const extra=labels[level]?.[id];return {...CARDS[id],name:extra?.[0]??CARDS[id].name,hint:extra?.[1]??CARDS[id].hint};}
export function discoverCards(text:string,level:number):CardKey[]{
 const patterns:Record<CardKey,RegExp>={objects:/대상|등장|코인|아이템|장애물|자동차|창고|주유|배달|장소|캐릭터|적|공|별/,action:/움직|이동|조작|방향키|키보드|버튼|속도|시속|좌우|상하|점프|달리|WASD/i,judgment:/충돌|부딪|판정|도착|반경|거리|경계|닿|조건/,score:/점수|\d+\s*점|보상|감점|자원|체력|목숨/,sequence:/순서|먼저|다음|반복|마다|주기|간격|초에|미션.*생성/,end:/성공|실패|끝|종료|목표|제한|완주|게임오버/,screen:/화면|표시|보여|메시지|안내|목적지.*뜨|띄워|색깔|배경/,exception:/미완료|못.*가|중복|한\s*번만|다시.*먹|사라|교체|유지|예외|놓치|재시작/};
 return CARD_ORDER.filter(k=>patterns[k].test(text));
}
export function discoveredFor(spec:Spec){return CARD_ORDER.filter(k=>spec.enabled.includes(k));}
export function cardIsConfigured(id:CardKey,s:Spec){if(s.level===3)return !!s.generated?.cards.find(c=>c.id===id);if(s.level===2)return ({objects:!!s.destinations.length,action:s.interaction!==null&&s.speed!==null,judgment:s.arrivalRadius!==null,score:s.score!==null,sequence:s.missionInterval!==null,end:s.missionGoal!==null||s.timeLimit!==null,screen:s.showObjective!==null,exception:s.replaceMission!==null})[id];return !({objects:!s.kinds.length,action:s.interaction===null||s.speed===null,judgment:s.judgment===null,score:s.score===null,sequence:s.sequence===null,end:s.goal===null&&s.timeLimit===null,screen:s.showScore===null,exception:s.consume===null})[id];}
