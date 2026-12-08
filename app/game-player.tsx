import LaneGame from './car-game';
import FreeDrive from './free-drive';
import GeneratedPlayer from './generated-player';
import type {ComponentProps} from 'react';
export default function Game(props:ComponentProps<typeof LaneGame>){return props.spec.level===3?<GeneratedPlayer {...props}/>:props.spec.level===2?<FreeDrive {...props}/>:<LaneGame {...props}/>;}
