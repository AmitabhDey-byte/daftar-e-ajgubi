import {WORLD} from '../src/game/world';
import {BUILDING} from '../src/bureau/building';
import {mkdir,writeFile} from 'node:fs/promises';
const labels:Record<string,string>={reception:'Reception',main_hall:'Udo’s Main Hall',accounting:'Kakkeshwar’s Accounts',archive:'Records Archive',directors_room:'Byakoron’s Chamber',corridor:'Corridor',street:'Budho’s Bhootnath Lane',side_lane:'Hijibijbij’s Side Lane',tea_stall:'Tea Stall',upper_hall:'Upper Floor Landing',washroom:'Upper Floor Washroom',terrace:'Office Terrace'};
await mkdir('godot/data',{recursive:true});
const changes:Record<string,object>={corridor:{blocked:[]},street:{walk_bounds:[-19,19,-3.3,17],blocked:[...WORLD.street.blocked,[-28,28,14,18],[-5.75,-5.43,-3.3,-2.5],[-5.75,-5.43,-.7,4],[5.43,5.75,-3.3,1.8],[5.43,5.75,3.6,4]]},tea_stall:{blocked:[[-1.95,1.15,-1.3,.18],[2.15,4.55,-.28,.73]]},archive:{blocked:[...WORLD.archive.blocked,[-3.1,2.0,-.55,.35]]}};
const additions={upper_hall:{asset:'upper-hall',blocked:[[-3.7,-1.7,-2.6,-1.7]],floor:2},washroom:{asset:'washroom',blocked:[[-4.9,-3.4,-3.2,.4],[.4,4.7,-3.2,-1.7]],floor:2},terrace:{asset:'terrace',outside:true,blocked:[[-4.68,-2.44,-2.19,.02],[.87,2.32,-.26,.67],[-2.56,-.64,1.08,1.65]],floor:2}};
const plants:Record<string,number[][]>={reception:[[-5,-2.5],[5,-1.6]],main_hall:[[-4.8,-2.7],[4.8,-2.7]],accounting:[[-4.9,-.8],[4.8,-2.7]],archive:[[-5,-.7],[5,-2.7]],directors_room:[[-4.9,-2.6],[4.9,-2.6]],corridor:[[-5,3],[-1.5,-2.9]],upper_hall:[[-4.7,2.5],[4.9,-2.4]],washroom:[[4.9,1.6]],terrace:[[-4.8,1.0],[-4.8,2.5],[4.3,-2.7],[-.15,-3.1],[1.4,-3.0],[2.7,-3.0],[4.8,.8],[4.8,2.3]],side_lane:[[-3.3,-2.5]],tea_stall:[[4.8,-2.6]]};
await writeFile('godot/data/world.json',JSON.stringify(Object.fromEntries(Object.entries({...WORLD,...additions}).map(([id,room])=>{
  const data={...room,...changes[id]} as typeof room & {blocked:readonly (readonly number[])[]};
  return [id,{...data,plants:plants[id]??[],blocked:[...data.blocked,...(plants[id]??[]).map(([x,z])=>[x-.27,x+.27,z-.27,z+.27])],label:labels[id],exits:BUILDING[id].map(portal=>portal.to),portals:BUILDING[id]}];
})),null,2));
