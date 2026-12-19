import { create } from 'zustand';
import { createGame, gameReducer, type Command } from './engine';
import type { GameState } from './model';

type Store={
  game:GameState;
  command:(command:Command)=>void;
  yaw:number;
  sensitivity:number;
  setYaw:(yaw:number)=>void;
  setSensitivity:(value:number)=>void;
  panel:'tasks'|'journal'|null;
  setPanel:(panel:Store['panel'])=>void;
};
export const useGameStore=create<Store>()((set)=>({
  game:createGame(),yaw:0,sensitivity:1,
  command:command=>set(state=>({game:gameReducer(state.game,command)})),
  setYaw:yaw=>set({yaw}),
  setSensitivity:sensitivity=>set({sensitivity}),
  panel:null,setPanel:panel=>set({panel}),
}));
