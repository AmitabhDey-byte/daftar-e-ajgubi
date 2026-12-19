import type { Person } from '../Character';
import type { Anchor, ObjectId, Position } from './world';

export type StageActor = { position:Position; visible:boolean };
export type StageMarker = { id:ObjectId; at:Anchor; label:string; state?:string; token:boolean };
export type GameStageInput = {
  actors:Record<Person,StageActor>;
  markers:StageMarker[];
  selected:ObjectId | Person | null;
  active:boolean;
  chaos:number;
  fanRunning:boolean;
  onGround:(position:Position)=>void;
  onObject:(id:ObjectId)=>void;
};
