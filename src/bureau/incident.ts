import type {Actor,Exchange,Line} from './types';
import terraceDialogue from './terraceDialogue.json';

function line(speaker:Actor,text:string,spoken_text:string,emotion='conspiratorial'):Line{
  return {speaker,text,spoken_text,emotion};
}
export const scenes={
  offer:[line('udo','Psst, Nyara. Two rupees and your file grows wings. Give them to Mechho Bhoot. Quietly.','এই যে ন্যাড়া, দুটো টাকা দিলেই তোমার ফাইলে ডানা গজাবে। চুপিচুপি মেছো ভূতকে দিয়ে দিও।')],
  courier:[line('mecho_bhoot','Two rupees for Udo? Slip them under the fish. Nobody checks under the fish.','উধোর জন্য দুটো টাকা? মাছের তলায় গুঁজে দাও। ওখানে কেউ দেখে না।')],
  delivered:[line('mecho_bhoot','Delivered. Listen to those typewriter keys!','পৌঁছে দিয়েছি। ওই শোনো, কী জোরে টাইপ করছে!','amused')],
  witness:[line('brahmadaitya','What happened?','কী হয়েছে, ন্যাড়া?','curious')],
  confessed:[line('nyara','Udo asked me for two rupees to hurry my file along.','আমার ফাইল তাড়াতাড়ি ছাড়ার জন্য উধো দুটো টাকা ঘুষ চেয়েছে।','worried')],
  verdict:[line('udo','All right, all right! No more bribes. Just get this carbon paper out of my ears!','আচ্ছা আচ্ছা, আর ঘুষ চাইব না। কান থেকে কার্বন কাগজটা বার করে দাও!','shaken')],
  caught:terraceDialogue.map(({speaker,...rest})=>({...rest,speaker:speaker as 'nalin'|'charu'})),
} satisfies Record<string,Line[]>;
export type Cue=keyof typeof scenes;
export function incidentDialogue(cue:Cue):Exchange{
  const lines=scenes[cue];
  return {lines,scene:cue,id:crypto.randomUUID(),user_text:'',recipient:lines[0].speaker,source:'scripted',error:null,at:Date.now()};
}
