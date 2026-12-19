import { create } from 'zustand';

export const OFFICERS={research:'budho',planning:'hijibijbij',execution:'udo',quality:'kakkeshwar'} as const;
export type Role=keyof typeof OFFICERS;
export type Stage={role:Role;status:string;started_at:number;finished_at?:number;revision:number;
  output:Record<string,unknown>|null;error?:string;usage:Record<string,number>;permissions:string[];tool_calls:unknown[]};
export type Task={id:string;prompt:string;status:string;active_role:Role|null;revision:number;
  created_at:number;updated_at?:number;completed_at?:number;
  stages:Stage[];reviews:{revision:number;accepted:boolean;review:unknown}[];deliverable:{title:string;markdown:string;limitations:string[]}|null;error:string|null};
type Store={
  tasks:Task[];connected:boolean;health:{database:boolean;gemini:boolean;model:string}|null;
  update:(tasks:Task[])=>void;setConnected:(connected:boolean)=>void;
  setHealth:(health:Store['health'])=>void;
};
export const useWorkforce=create<Store>()((set)=>({
  tasks:[],connected:false,health:null,update:tasks=>set({tasks}),setConnected:connected=>set({connected}),setHealth:health=>set({health}),
}));
let users=0;
let stop:undefined|(()=>void);
export function connectWorkforce() {
  users++;
  if(!stop) {
    let ws:WebSocket|undefined,alive=true,timer:number|undefined,heartbeat:number|undefined;
    const refresh=()=>void fetch('/api/health').then(r=>r.ok?r.json():null).then(data=>{if(alive)useWorkforce.getState().setHealth(data);}).catch(()=>{});
    const open=()=>{
      if(!alive)return;
      refresh();
      ws=new WebSocket(`${location.protocol==='https:'?'wss:':'ws:'}//${location.host}/api/ws`);
      ws.onopen=()=>{useWorkforce.getState().setConnected(true);heartbeat=window.setInterval(()=>{if(ws?.readyState===1)ws.send('ping');refresh();},15000);};
      ws.onmessage=event=>{
        try {
          const data=JSON.parse(event.data);
          if(data.type==='workforce' && Array.isArray(data.tasks))useWorkforce.getState().update(data.tasks);
        } catch {}
      };
      ws.onclose=()=>{
        useWorkforce.getState().setConnected(false);
        window.clearInterval(heartbeat);
        if(alive)timer=window.setTimeout(open,4000);
      };
      ws.onerror=()=>ws?.close();
    };
    open();
    stop=()=>{alive=false;window.clearTimeout(timer);window.clearInterval(heartbeat);ws?.close();stop=undefined;};
  }
  return ()=>{if(--users===0)stop?.();};
}
