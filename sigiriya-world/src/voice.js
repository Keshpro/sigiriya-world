import {VOICE_FILES} from './voiceManifest.js';

// Vite BASE_URL ensures assets work from localhost and GitHub Pages subpaths.
const base=import.meta.env?.BASE_URL||'/';
export function createVoiceSystem(){
 let audio=null,serial=0;
 let volume=.9,enabled=true;
 try{enabled=localStorage.getItem('sigiriya-npc-voice')!=='off';}catch{}
 function stop(){
  serial++;
  if(audio){audio.pause();audio.removeAttribute('src');audio.load();audio=null;}
 }
 function setEnabled(value){
  enabled=Boolean(value);if(!enabled)stop();
  try{localStorage.setItem('sigiriya-npc-voice',enabled?'on':'off')}catch{}
 }
 function play(key,{onStart=()=>{},onEnd=()=>{},onUnavailable=()=>{}}={}){
  stop();
  if(!enabled)return false;
  const file=VOICE_FILES[key];
  if(!file){onUnavailable('Voice recording not included.');return false;}
  const ticket=serial;
  const clip=new Audio(base+'audio/voices/'+file);audio=clip;clip.volume=volume;
  let finished=false;
  function settle(failed){
   if(ticket!==serial||finished)return;finished=true;audio=null;
   if(failed)onUnavailable('Voice playback unavailable.');else onEnd();
  }
  clip.addEventListener('playing',()=>{if(ticket===serial&&!finished)onStart()},{once:true});
  clip.addEventListener('ended',()=>settle(false),{once:true});
  clip.addEventListener('error',()=>settle(true),{once:true});
  try{const result=clip.play();if(result?.catch)result.catch(()=>settle(true));}
  catch{settle(true);return false;}
  return true;
 }
 function setVolume(value){volume=Math.max(0,Math.min(1,Number(value)||0));if(audio)audio.volume=volume;}
 return {play,stop,setEnabled,setVolume,isEnabled:()=>enabled,isPlaying:()=>audio!==null,hasVoice:key=>Boolean(VOICE_FILES[key])};
}
