import React from 'react';
export type Mood='idle'|'talking'|'angry'|'surprised'|'amused';
export type Person='cat'|'kakkeshwar'|'hijibijbij'|'udo'|'budho'|'nyara';
export const names:Record<Person,string>={cat:'The Cat',kakkeshwar:'Kakkeshwar Kuchkuche',hijibijbij:'Hijibijbij',udo:'Udo',budho:'Budho',nyara:'Nyara'};
const sprites:Record<Person,string>={cat:'/assets/characters/cat/cat.png',kakkeshwar:'/assets/characters/kakkeshwar/kakkeshwar.png',hijibijbij:'/assets/characters/hijibijbij/hijibijbij.png',udo:'/assets/characters/udo/udo.png',budho:'/assets/characters/budho/budho.png',nyara:'/assets/characters/nyara/nyara.png'};
export function Character({id,mood='idle',className=''}:{id:Person;mood?:Mood;className?:string}){
 return <span className={`character-art char-${id} expression-${mood} ${className}`} role="img" aria-label={`${names[id]} — ${mood}`}>
  <img className="character-sprite" src={sprites[id]} alt="" draggable={false}/>
  <span className="eye-blink" aria-hidden="true"><i/><i/></span>
  <span className="face-acting" aria-hidden="true"><i className="brow brow-left"/><i className="brow brow-right"/><b className="mouth"/></span>
 </span>
}
