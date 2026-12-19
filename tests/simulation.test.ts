import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,gameReducer} from '../src/game/engine';
import {walkable} from '../src/game/world';
import type {GameState} from '../src/game/model';
import {certificate} from '../src/game/certificate';

const start=()=>gameReducer(createGame(),{type:'start'});
function ticks(state:GameState,count:number,observe?:(state:GameState)=>void){for(let i=0;i<count;i++){state=gameReducer(state,{type:'tick'});observe?.(state);}return state;}

test('A: Budho notices, approaches and speaks to Nyara in the hall',()=>{
  let state=gameReducer(start(),{type:'travel',room:'main_hall'});
  const poses=new Set<string>();
  state=ticks(state,110,s=>poses.add(s.characters.budho.action));
  assert(poses.has('stand_up'));assert(poses.has('walk'));assert(poses.has('talk'));
  assert(state.eventHistory.some(e=>e.type==='EMPLOYEE_NOTICED' && e.target==='nyara'));
});

test('B: Kakkeshwar searches archive, carries ledger and resumes writing',()=>{
  const seen:{room:string;action:string;carry:boolean}[]=[];
  ticks(start(),1800,s=>{const a=s.characters.kakkeshwar;seen.push({room:a.room,action:a.action,carry:!!a.carrying});});
  const opened=seen.findIndex(a=>a.room==='archive' && a.action==='open_drawer');assert(opened>=0,'cabinet reached');
  const searched=seen.findIndex((a,i)=>i>opened && a.action==='search');assert(searched>opened);
  const picked=seen.findIndex((a,i)=>i>searched && a.action==='pickup');assert(picked>searched);
  assert(seen.some((a,i)=>i>picked && a.carry));
  assert(seen.some((a,i)=>i>picked && a.room==='accounting' && a.action==='write' && !a.carry));
});

test('C: off-screen employees work, Udo argues, Cat reacts',()=>{
  const state=ticks(gameReducer(start(),{type:'travel',room:'street'}),1800);
  assert.equal(state.room,'street');
  for(const type of ['WORK_PROCESSED','UDO_ACCUSATION','KAKKESHAR_ARGUMENT','CAT_ANGRY'])
    assert(state.eventHistory.some(e=>e.type===type && e.instigator==='office'),type);
});

test('E: incidents and productive tasks contribute independently and idempotently',()=>{
  let state=gameReducer(start(),{type:'interact',interaction:{verb:'take',target:'dispatch_docket'}});
  state=ticks(state,160);
  assert(state.eventHistory.some(e=>e.type==='DOCUMENT_MISSING'));
  const chaos=state.chaos,productivity=state.productivity;
  state=gameReducer(state,{type:'workforce',id:'test-real-result',accepted:true,note:'Approved result received.'});
  assert.equal(state.chaos,chaos);assert.equal(state.productivity,Math.min(100,productivity+25));
  const duplicate=gameReducer(state,{type:'workforce',id:'test-real-result',accepted:true,note:'Repeated snapshot.'});
  assert.equal(duplicate,state);
});

test('worker orders navigate to workstations and release back to routines',()=>{
  let state=gameReducer(start(),{type:'work_orders',orders:[{id:'test-order',employee:'udo',role:'execution'}],received:[{id:'test-order',prompt:'Test assignment'}]});
  state=ticks(state,400);
  assert.equal(state.characters.udo.room,'main_hall');assert.equal(state.characters.udo.action,'type');
  assert(state.eventHistory.some(e=>e.type==='TASK_ASSIGNED'));assert(state.eventHistory.some(e=>e.type==='TASK_STARTED'));
  state=gameReducer(state,{type:'work_orders',orders:[],received:[]});assert.equal(state.characters.udo.assignment,undefined);
});

test('WASD accelerates, stops smoothly and cannot cross furniture or walls',()=>{
  let state=start();
  for(let i=0;i<65;i++){
    state=gameReducer(state,{type:'tick',direction:{x:0,z:-1},run:true});
    assert(walkable(state.room,state.player.position));
  }
  const z=state.player.position.z;
  state=ticks(state,8);assert.equal(state.player.speed,0);assert(state.player.position.z<=z);
});

test('F: hearing preserves actual history, computes verdict and escapes certificate name',()=>{
  let state=ticks(start(),75);
  state=gameReducer(state,{type:'end_day'});assert.equal(state.phase,'hearing');
  const file=state.caseFile!;assert.deepEqual(file.events,state.eventHistory);assert.equal(file.productivity,state.productivity);
  const html=certificate(file,'Nyara <script>');assert(html.includes('Nyara &lt;script&gt;'));assert(html.includes(file.verdict.label));
});

test('deterministic simulation replays identical authoritative events',()=>{
  assert.deepEqual(ticks(start(),900),ticks(start(),900));
});
