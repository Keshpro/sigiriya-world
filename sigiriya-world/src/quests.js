import * as THREE from 'three';
import {getTerrainHeight,discoveryLocations} from './terrain.js';
import {NPC_DIALOGUES,FIRST_CLUE,DISCOVERIES} from './dialogues.js';
import {createVoiceSystem} from './voice.js';

export function createQuestSystem(scene,player,npcSystem){
 const missions=[
  {title:'Speak to a Villager',type:'npc',description:'Find a villager and press E.'},
  {title:'The Forgotten Tablet',x:-168,z:-55,description:'Investigate the tablet near the rock shelter.',dialogue:DISCOVERIES[0]},
  {title:'Message on the Mirror Wall',...discoveryLocations.mirror,description:'Follow the ascent and investigate the Mirror Wall.',dialogue:DISCOVERIES[1]},
  {title:'Guardian of the Lion Gate',...discoveryLocations.lion,description:'Investigate the Lion Terrace.',dialogue:DISCOVERIES[2]},
  {title:'The Royal Secret',...discoveryLocations.palace,description:'Reach the palace courtyard and uncover the forgotten message.',dialogue:DISCOVERIES[3]}
 ];
 const key='sigiriya-story-v1';let current=0;
 try{current=THREE.MathUtils.clamp(Math.trunc(Number(localStorage.getItem(key))||0),0,missions.length)}catch{}
 function save(){try{localStorage.setItem(key,String(current))}catch{}}
 function element(tag,style,parent=document.body){
  const e=document.createElement(tag);Object.assign(e.style,style);parent.appendChild(e);return e;
 }
 const voice=createVoiceSystem();
 const hud=element('div',{position:'absolute',left:'24px',bottom:'65px',width:'300px',maxWidth:'85vw',background:'#101a15e8',border:'1px solid #b89b6044',borderRadius:'10px',padding:'18px',color:'white',fontFamily:'Arial,sans-serif',zIndex:'100',pointerEvents:'none'});
 const label=element('div',{color:'#d2b87c',fontSize:'10px',letterSpacing:'2px',marginBottom:'10px'},hud);label.textContent='CURRENT OBJECTIVE';
 const title=element('h3',{fontSize:'18px',marginBottom:'8px'},hud);
 const desc=element('p',{fontSize:'13px',lineHeight:'1.5',color:'#ddd',marginBottom:'14px'},hud);
 const track=element('div',{height:'5px',background:'#ffffff22',borderRadius:'5px',overflow:'hidden'},hud);
 const bar=element('div',{height:'100%',background:'#c6a76b'},track);
 const progress=element('div',{fontSize:'11px',color:'#bbb',marginTop:'7px'},hud);
 const buttonStyle={marginTop:'12px',padding:'7px 10px',background:'transparent',color:'#d2b87c',border:'1px solid #d2b87c55',borderRadius:'4px',cursor:'pointer',pointerEvents:'auto'};
 const reset=element('button',buttonStyle,hud);reset.textContent='Reset Story';
 const audioButton=element('button',{...buttonStyle,marginLeft:'8px'},hud);
 function refreshAudio(){audioButton.textContent=voice.isEnabled()?'Voice: ON':'Voice: OFF';audioButton.setAttribute('aria-pressed',String(voice.isEnabled()));}
 audioButton.onclick=()=>{voice.setEnabled(!voice.isEnabled());refreshAudio();if(!voice.isEnabled()){status.textContent='Voice muted';if(lastNpc)lastNpc.speaking=false;clearTimeout(timer);if(dialog.style.display!=='none')timer=setTimeout(close,9000);}};
 refreshAudio();
 const prompt=element('div',{position:'absolute',left:'50%',bottom:'85px',transform:'translateX(-50%)',background:'#111d',color:'white',padding:'12px 22px',borderRadius:'8px',zIndex:'110',pointerEvents:'none',display:'none'});
 const dialog=element('div',{position:'absolute',left:'50%',bottom:'145px',transform:'translateX(-50%)',width:'560px',maxWidth:'85vw',background:'#111b16ed',color:'white',padding:'20px 23px',border:'1px solid #c6a76b',borderRadius:'10px',lineHeight:'1.7',zIndex:'120',pointerEvents:'none',display:'none',fontFamily:'"Noto Sans Sinhala","Sinhala Sangam MN","Iskoola Pota",Arial,sans-serif'});
 const speaker=element('strong',{color:'#d9c38b',fontSize:'14px'},dialog);
 const words=element('p',{margin:'6px 0',fontSize:'17px'},dialog);
 const clue=element('div',{color:'#c5cba8',fontSize:'12px',marginTop:'8px'},dialog);
 const status=element('div',{color:'#c3bca8',fontSize:'10px',marginTop:'7px'},dialog);
 let timer=null,session=0,lastNpc=null;
 function close(){
  session++;clearTimeout(timer);voice.stop();if(lastNpc)lastNpc.speaking=false;lastNpc=null;dialog.style.display='none';
 }
 function say({name,text,npc=null,extra=''}){
  close();const id=session;lastNpc=npc;
  speaker.textContent=name;words.textContent=text;clue.textContent=extra;
  clue.style.display=extra?'block':'none';status.textContent='';
  dialog.style.display='block';
  const hold=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(id===session)close()},3500)};
  // Long timeout only while audio is loading/playing; clips may have different lengths.
  timer=setTimeout(()=>{if(id===session)close()},30000);
  if(npc&&voice.isEnabled()){
   const played=voice.play(npc.name,{
    onStart:()=>{if(id===session){npc.speaking=true;status.textContent='සිංහල හඬ • Sinhala voice'}},
    onEnd:()=>{if(id===session){npc.speaking=false;status.textContent='';hold()}},
    onUnavailable:()=>{if(id===session){npc.speaking=false;status.textContent='Voice unavailable — subtitles only';clearTimeout(timer);timer=setTimeout(()=>{if(id===session)close()},10000)}}
   });
   if(played)return;
   clearTimeout(timer);timer=setTimeout(()=>{if(id===session)close()},10000);return;
  }
  clearTimeout(timer);timer=setTimeout(()=>{if(id===session)close()},9000);
 }
 const markers=missions.map(m=>{
  if(m.type==='npc')return null;
  const g=new THREE.Group(),crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.35),new THREE.MeshStandardMaterial({color:0xe6c977,emissive:0xd5a844,emissiveIntensity:1.5}));
  crystal.position.y=1.3;g.add(crystal);g.position.set(m.x,getTerrainHeight(m.x,m.z),m.z);g.visible=false;scene.add(g);return {g,crystal};
 });
 function refresh(){
  const done=current===missions.length;title.textContent=done?'Journey Completed':missions[current].title;
  desc.textContent=done?'The forgotten message has been discovered. Continue exploring.':missions[current].description;
  bar.style.width=current/missions.length*100+'%';progress.textContent=current+' / '+missions.length+' missions completed';
  markers.forEach((m,i)=>{if(m)m.g.visible=i===current});
 }
 function interaction(){
  if(!player.isActive())return null;
  const pos=player.getPosition(),m=markers[current];
  if(m&&pos.distanceTo(m.g.position)<=3.5)return {kind:'mission'};
  let closest=null,distance=4;
  for(const n of npcSystem.npcs){
   if(!n.model.visible)continue;const d=pos.distanceTo(n.model.position);
   if(d<distance){closest=n;distance=d;}
  }
  return closest?{kind:missions[current]?.type==='npc'?'mission':'npc',npc:closest}:null;
 }
 addEventListener('keydown',e=>{
  if(e.code!=='KeyE'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target instanceof HTMLElement&&(e.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)))return;
  const hit=interaction();if(!hit)return;
  if(lastNpc&&hit.npc===lastNpc&&voice.isPlaying())return;
  if(hit.npc){
   const n=hit.npc,d=NPC_DIALOGUES[n.name];npcSystem.talk(n,player.getPosition());n.talkTime=12;
   const first=hit.kind==='mission';say({name:d?d.name+' — '+d.role:n.name+' — '+n.role,text:d?.text||n.line,npc:n,extra:first?FIRST_CLUE:''});
   if(first){current++;save();refresh();}return;
  }
  const m=missions[current];if(!m)return;say({name:'සොයාගැනීම • Discovery',text:m.dialogue});
  current++;save();refresh();
 });
 reset.onclick=()=>{if(!player.isActive()&&confirm('Restart all story missions?')){current=0;save();refresh();close()}};
 let time=0;
 function update(dt){
  time+=dt;const m=markers[current];
  if(m){m.crystal.rotation.y+=dt;m.crystal.position.y=1.3+Math.sin(time*2)*.15;}
  const hit=interaction();prompt.style.display=hit?'block':'none';
  prompt.textContent=hit?.npc?'[ E ] Speak to '+(NPC_DIALOGUES[hit.npc.name]?.name||hit.npc.name):'[ E ] Investigate';
  reset.style.display=player.isActive()?'none':'inline-block';audioButton.style.marginLeft=player.isActive()?'0':'8px';
  if(dialog.style.display!=='none'&&(!player.isActive()||(lastNpc&&player.getPosition().distanceTo(lastNpc.model.position)>7)))close();
 }
 refresh();return {update};
}
