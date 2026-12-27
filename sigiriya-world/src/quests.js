import * as THREE from 'three';
import {getTerrainHeight,discoveryLocations} from './terrain.js';
export function createQuestSystem(scene,player,npcSystem){
 const missions=[
  {title:'Speak to a Villager',type:'npc',description:'Find a villager in the royal gardens and press E.',dialogue:'Welcome, traveller. Seek the stone tablet near the boulder shelter.'},
  {title:'The Forgotten Tablet',x:-168,z:-55,description:'Investigate the tablet near the rock shelter.',dialogue:'The tablet points to the Mirror Wall.'},
  {title:'Message on the Mirror Wall',...discoveryLocations.mirror,description:'Follow the ascent and investigate the Mirror Wall.',dialogue:'Continue towards the guardian of the Lion Gateway.'},
  {title:'Guardian of the Lion Gate',...discoveryLocations.lion,description:'Investigate the Lion Terrace.',dialogue:'The final message rests in the royal courtyard above.'},
  {title:'The Royal Secret',...discoveryLocations.palace,description:'Reach the palace courtyard and uncover the forgotten message.',dialogue:'You have found the forgotten message. Your journey is complete.'}
 ];
 const key='sigiriya-story-v1'; let current=0;
 try{current=THREE.MathUtils.clamp(Math.trunc(Number(localStorage.getItem(key))||0),0,missions.length)}catch{}
 function save(){try{localStorage.setItem(key,String(current))}catch{}}
 function element(tag,style,parent=document.body){const e=document.createElement(tag);Object.assign(e.style,style);parent.appendChild(e);return e}
 const hud=element('div',{position:'absolute',left:'24px',bottom:'65px',width:'300px',maxWidth:'85vw',background:'#101a15e8',border:'1px solid #b89b6044',borderRadius:'10px',padding:'18px',color:'white',fontFamily:'Arial,sans-serif',zIndex:'100',pointerEvents:'none'});
 const label=element('div',{color:'#d2b87c',fontSize:'10px',letterSpacing:'2px',marginBottom:'10px'},hud);label.textContent='CURRENT OBJECTIVE';
 const title=element('h3',{fontSize:'18px',marginBottom:'8px'},hud);
 const desc=element('p',{fontSize:'13px',lineHeight:'1.5',color:'#ddd',marginBottom:'14px'},hud);
 const track=element('div',{height:'5px',background:'#ffffff22',borderRadius:'5px',overflow:'hidden'},hud);
 const bar=element('div',{height:'100%',background:'#c6a76b'},track);
 const progress=element('div',{fontSize:'11px',color:'#bbb',marginTop:'7px'},hud);
 const reset=element('button',{marginTop:'12px',padding:'6px 10px',background:'transparent',color:'#d2b87c',border:'1px solid #d2b87c55',borderRadius:'4px',cursor:'pointer',pointerEvents:'auto'},hud);reset.textContent='Reset Story';
 const prompt=element('div',{position:'absolute',left:'50%',bottom:'85px',transform:'translateX(-50%)',background:'#111d',color:'white',padding:'12px 22px',borderRadius:'8px',zIndex:'110',pointerEvents:'none',display:'none'});
 const dialog=element('div',{position:'absolute',top:'25%',left:'50%',transform:'translateX(-50%)',width:'460px',maxWidth:'85vw',background:'#111b16ed',color:'white',padding:'22px',border:'1px solid #c6a76b',borderRadius:'10px',lineHeight:'1.6',zIndex:'120',pointerEvents:'none',display:'none'});
 let timer;
 function say(speaker,message){clearTimeout(timer);dialog.replaceChildren();const name=element('strong',{color:'#c6a76b'},dialog);name.textContent=speaker;const p=element('p',{marginTop:'8px'},dialog);p.textContent=message;dialog.style.display='block';timer=setTimeout(()=>dialog.style.display='none',9000)}
 const markers=missions.map(m=>{
  if(m.type==='npc')return null;
  const g=new THREE.Group(),crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.35),new THREE.MeshStandardMaterial({color:0xe6c977,emissive:0xd5a844,emissiveIntensity:1.5}));
  crystal.position.y=1.3;g.add(crystal);g.position.set(m.x,getTerrainHeight(m.x,m.z),m.z);g.visible=false;scene.add(g);return {g,crystal};
 });
 function refresh(){const done=current===missions.length;title.textContent=done?'Journey Completed':missions[current].title;desc.textContent=done?'The forgotten message has been discovered. Continue exploring.':missions[current].description;bar.style.width=`${current/missions.length*100}%`;progress.textContent=`${current} / ${missions.length} missions completed`;markers.forEach((m,i)=>{if(m)m.g.visible=i===current})}
 function interaction(){
  if(!player.isActive())return null;
  const pos=player.getPosition(),m=markers[current];
  if(m&&pos.distanceTo(m.g.position)<=3.5)return {kind:'mission'};
  let closest=null,distance=4;
  for(const n of npcSystem.npcs){if(!n.model.visible)continue;const d=pos.distanceTo(n.model.position);if(d<distance){closest=n;distance=d}}
  return closest?{kind:missions[current]?.type==='npc'?'mission':'npc',npc:closest}:null;
 }
 addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.repeat)return;const hit=interaction();if(!hit)return;if(hit.npc)npcSystem.talk(hit.npc,player.getPosition());if(hit.kind==='npc'){say(hit.npc.name+' — '+hit.npc.role,hit.npc.line);return}const m=missions[current];if(!m)return;say(hit.npc?hit.npc.name+' — '+hit.npc.role:'Discovery',m.dialogue);current++;save();refresh()});
 reset.onclick=()=>{if(!player.isActive()&&confirm('Restart all story missions?')){current=0;save();refresh();dialog.style.display='none'}};
 let time=0;
 function update(dt){time+=dt;const m=markers[current];if(m){m.crystal.rotation.y+=dt;m.crystal.position.y=1.3+Math.sin(time*2)*.15}const hit=interaction();prompt.style.display=hit?'block':'none';prompt.textContent=hit?.npc?'[ E ] Speak to '+hit.npc.name+' — '+hit.npc.role:'[ E ] Investigate';reset.style.display=player.isActive()?'none':'block'}
 refresh();return {update};
}
