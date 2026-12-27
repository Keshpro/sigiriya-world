import * as THREE from 'three';
import {getTerrainHeight,isBlocked} from './terrain.js';
import {createPlayerCharacter} from './playerCharacter.js';
import {WALK_SPEED,RUN_SPEED,moveOnTerrain,stepJump,inputDirection} from './playerMotion.js';

const SPAWN={x:-420,z:0,yaw:Math.PI/2};
const surface={height:getTerrainHeight,blocked:isBlocked};
const clamp=THREE.MathUtils.clamp;
const angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function createPlayer(camera,renderer,controls,scene){
 const rig=createPlayerCharacter(),model=rig.model;
 scene.add(model);model.visible=false;
 let active=false,yaw=SPAWN.yaw,pitch=.28,zoom=5.5,cameraDistance=zoom;
 let velocityX=0,velocityZ=0,jumpOffset=0,jumpVelocity=0,grounded=true,jumpRequested=false,drag=null;
 const keys=new Set(),position=new THREE.Vector3();
 const look=new THREE.Vector3(),wanted=new THREE.Vector3(),cameraOffset=new THREE.Vector3();
 const savedCamera=new THREE.Vector3(),savedTarget=new THREE.Vector3();
 let savedNear=camera.near;
 const canvas=renderer.domElement;
 // Reuse the existing Explore World button if present, regardless of its old ID.
 let button=[...document.querySelectorAll('button')].find(e=>/explore world/i.test(e.textContent.trim()));
 if(!button){
  button=document.createElement('button');button.textContent='Explore World';
  Object.assign(button.style,{position:'absolute',top:'24px',right:'28px',zIndex:'100',padding:'12px 19px',borderRadius:'7px',border:'1px solid #d7c09788',background:'#172921e8',color:'white',cursor:'pointer'});
  document.body.appendChild(button);
 }
 const oldHint=[...document.querySelectorAll('body *')].find(e=>e.childElementCount===0&&/Left Click:\s*Rotate/i.test(e.textContent));
 const oldHintDisplay=oldHint?.style.display??'';
 const hint=document.createElement('div');hint.textContent='WASD: Move  |  Shift: Run  |  Space: Jump  |  Drag: Camera  |  Scroll: Zoom  |  E: Interact  |  R: Respawn  |  Esc: Exit';
 Object.assign(hint.style,{display:'none',position:'absolute',bottom:'24px',left:'50%',transform:'translateX(-50%)',padding:'10px 16px',maxWidth:'90vw',width:'max-content',textAlign:'center',font:'12px Arial,sans-serif',color:'white',background:'#18231de8',borderRadius:'7px',zIndex:'95',pointerEvents:'none'});
 document.body.appendChild(hint);
 function reset(){
  position.set(SPAWN.x,getTerrainHeight(SPAWN.x,SPAWN.z),SPAWN.z);model.position.copy(position);
  model.rotation.y=yaw=SPAWN.yaw;pitch=.28;velocityX=velocityZ=jumpOffset=jumpVelocity=0;grounded=true;jumpRequested=false;
 }
 reset();
 function clearInput(){keys.clear();jumpRequested=false;drag=null;}
 function updateCamera(dt,instant=false){
  look.copy(position);look.y+=1.38;
  cameraOffset.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  // Shorten camera boom when approximate world collision volumes or high ground are encountered.
  let allowed=zoom;
  for(let d=.8;d<zoom;d+=.22){
   wanted.copy(look).addScaledVector(cameraOffset,d);
   const h=getTerrainHeight(wanted.x,wanted.z);
   if(wanted.y<h+.32||isBlocked(wanted.x,wanted.z,.14)){allowed=Math.max(.72,d-.23);break;}
  }
  if(instant||allowed<cameraDistance)cameraDistance=allowed;
  else cameraDistance=THREE.MathUtils.lerp(cameraDistance,allowed,1-Math.exp(-dt*8));
  wanted.copy(look).addScaledVector(cameraOffset,cameraDistance);
  camera.position.copy(wanted);camera.lookAt(look);
 }
 function enter(){
  if(active)return;
  savedCamera.copy(camera.position);savedTarget.copy(controls.target);savedNear=camera.near;
  controls.enabled=false;active=true;clearInput();model.visible=true;
  button.textContent='Exit Explore';hint.style.display='block';if(oldHint)oldHint.style.display='none';
  canvas.style.cursor='grab';camera.near=.07;camera.updateProjectionMatrix();updateCamera(0,true);
 }
 function exit(){
  if(!active)return;
  active=false;clearInput();velocityX=velocityZ=0;model.visible=false;
  controls.enabled=true;camera.position.copy(savedCamera);controls.target.copy(savedTarget);camera.near=savedNear;camera.updateProjectionMatrix();controls.update();
  button.textContent='Explore World';hint.style.display='none';if(oldHint)oldHint.style.display=oldHintDisplay;
  canvas.style.cursor='';
 }
 button.addEventListener('click',()=>active?exit():enter());
 function typing(event){return event.target instanceof HTMLElement&&(event.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))}
 const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space']);
 addEventListener('keydown',event=>{
  if(!active||typing(event)||event.metaKey||event.ctrlKey||event.altKey)return;
  if(event.code==='Escape'){event.preventDefault();exit();return;}
  if(event.code==='KeyR'&&!event.repeat){event.preventDefault();reset();updateCamera(0,true);return;}
  if(movementKeys.has(event.code)){
   event.preventDefault();keys.add(event.code);if(event.code==='Space'&&!event.repeat)jumpRequested=true;
  }
 });
 addEventListener('keyup',event=>keys.delete(event.code));
 addEventListener('blur',clearInput);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
 canvas.addEventListener('pointerdown',e=>{
  if(!active||e.button!==0&&e.button!==2)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';e.preventDefault();
 });
 canvas.addEventListener('pointermove',e=>{
  if(!active||!drag||drag.id!==e.pointerId)return;
  yaw-=(e.clientX-drag.x)*.005;pitch=clamp(pitch+(e.clientY-drag.y)*.005,-.10,1.02);
  drag.x=e.clientX;drag.y=e.clientY;
 });
 function endDrag(e){if(drag?.id===e.pointerId){drag=null;if(active)canvas.style.cursor='grab';}}
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,endDrag);
 canvas.addEventListener('contextmenu',e=>{if(active)e.preventDefault()});
 canvas.addEventListener('wheel',e=>{if(active){e.preventDefault();zoom=clamp(zoom+e.deltaY*.009,2.8,9)}},{passive:false});
 function update(dt){
  if(!active)return;dt=clamp(dt,0,.05);
  const held=(...codes)=>codes.some(c=>keys.has(c));
  const forward=Number(held('KeyW','ArrowUp'))-Number(held('KeyS','ArrowDown'));
  const side=Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft'));
  const direction=inputDirection(yaw,forward,side),running=held('ShiftLeft','ShiftRight');
  const speed=running?RUN_SPEED:WALK_SPEED;
  const smoothing=1-Math.exp(-dt*(forward||side?13:18));
  velocityX=THREE.MathUtils.lerp(velocityX,direction.x*speed,smoothing);
  velocityZ=THREE.MathUtils.lerp(velocityZ,direction.z*speed,smoothing);
  const previousX=position.x,previousZ=position.z;
  const move=moveOnTerrain(position.x,position.z,velocityX*dt,velocityZ*dt,surface);
  const jump=stepJump(jumpOffset,jumpVelocity,dt,jumpRequested&&grounded);
  jumpRequested=false;jumpOffset=jump.offset;jumpVelocity=jump.velocity;grounded=jump.grounded;
  position.set(move.x,move.ground+jumpOffset,move.z);model.position.copy(position);
  const actualSpeed=dt>0?move.distance/dt:0;
  if(move.distance>.0001){
   const angle=Math.atan2(move.x-previousX,move.z-previousZ);
   model.rotation.y+=angleDiff(model.rotation.y,angle)*(1-Math.exp(-dt*14));
  }
  rig.animate({dt,speed:actualSpeed,running,grounded,verticalVelocity:jumpVelocity});
  updateCamera(dt);
 }
 return {model,update,isActive:()=>active,getPosition:()=>position,enter,exit,reset};
}
