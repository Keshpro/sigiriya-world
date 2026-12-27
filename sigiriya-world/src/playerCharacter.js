import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original, metre-scale, articulated adventurer. +Z is the character front.
const skin=new THREE.MeshStandardMaterial({color:0x9c6847,roughness:.79});
const skinShade=new THREE.MeshStandardMaterial({color:0x805035,roughness:.85});
const hair=new THREE.MeshStandardMaterial({color:0x201914,roughness:.92});
const linen=new THREE.MeshStandardMaterial({color:0xcbb893,roughness:1,side:THREE.DoubleSide});
const fold=new THREE.MeshStandardMaterial({color:0xb1a080,roughness:1,side:THREE.DoubleSide});
const sash=new THREE.MeshStandardMaterial({color:0x854d35,roughness:.96,side:THREE.DoubleSide});
const leather=new THREE.MeshStandardMaterial({color:0x5e4029,roughness:1});
const bronze=new THREE.MeshStandardMaterial({color:0xa98a4f,metalness:.42,roughness:.62});
const eyeWhite=new THREE.MeshStandardMaterial({color:0xe1d4b8,roughness:.72});
const iris=new THREE.MeshStandardMaterial({color:0x28221b,roughness:.65});
const lips=new THREE.MeshStandardMaterial({color:0x72422f,roughness:.9});
const G={sphere:new THREE.SphereGeometry(1,24,16),box:new THREE.BoxGeometry(1,1,1),cylinder:new THREE.CylinderGeometry(1,1,1,24),torus:new THREE.TorusGeometry(1,.12,10,24)};
function joint(parent,x,y,z){const j=new THREE.Group();j.position.set(x,y,z);parent.add(j);return j}
function mesh(parent,shape,material,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
 const m=new THREE.Mesh(typeof shape==='string'?G[shape]:shape,material);
 m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);parent.add(m);return m;
}
// Smooth elliptical cross sections for anatomy and sculpted fabric folds.
function rings(rows,segments=32,wrinkle=0){
 const pos=[],uv=[],idx=[];
 for(let j=0;j<rows.length;j++){
  const [y,rx,rz,cz=0]=rows[j];
  for(let i=0;i<=segments;i++){
   const a=i/segments*2*Math.PI;
   const w=1+wrinkle*(Math.sin(a*9+j*.72)*.65+Math.sin(a*15-j*.4)*.35);
   pos.push(Math.sin(a)*rx*w,y,Math.cos(a)*rz*w+cz);uv.push(i/segments,j/(rows.length-1));
  }
 }
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<segments;i++){
  const a=j*(segments+1)+i,b=a+segments+1;idx.push(a,a+1,b,a+1,b+1,b);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
function batch(group){
 const sets=new Map();
 for(const m of [...group.children]){
  if(!m.isMesh)continue;
  m.updateMatrix();const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrix);
  if(!sets.has(m.material))sets.set(m.material,[]);sets.get(m.material).push(g);group.remove(m);
 }
 for(const [mat,items] of sets){
  const result=mergeGeometries(items,false);items.forEach(g=>g.dispose());
  const m=new THREE.Mesh(result,mat);m.castShadow=true;m.receiveShadow=true;group.add(m);
 }
 for(const c of group.children)if(c.isGroup)batch(c);
}
function strap(parent,material,a,b,width=.05,depth=.018){
 const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),v=bv.clone().sub(av),mid=av.clone().add(bv).multiplyScalar(.5);
 const m=mesh(parent,'box',material,mid.x,mid.y,mid.z,width,v.length(),depth);
 m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;
}
export function createPlayerCharacter(){
 const root=new THREE.Group();root.name='Playable traveller';
 const hips=joint(root,0,.91,0);
 const torso=joint(hips,0,.07,0);
 mesh(torso,rings([[-.08,.15,.10],[0,.17,.115],[.13,.165,.108],[.25,.192,.12],[.38,.214,.122],[.43,.17,.105],[.48,.068,.06]]),skin,0,0,0);
 mesh(torso,'sphere',skin,0,.405,0,.205,.077,.109);
 mesh(torso,'cylinder',skin,0,.49,0,.064,.13,.061);
 // Waist wrap, embroidered hem and folded front overlap.
 mesh(hips,rings([[-.31,.235,.17],[-.25,.23,.165],[-.13,.201,.143],[0,.179,.136],[.085,.166,.128]],32,.045),linen,0,0,0);
 mesh(hips,rings([[-.31,.239,.173],[-.285,.236,.17]],32,.045),sash,0,0,0);
 mesh(hips,'cylinder',sash,0,.045,0,.18,.065,.14);
 mesh(hips,'box',fold,.045,-.115,.149,.085,.34,.025,0,0,-.13);
 // Diagonal cloth across the torso, with matching back drape and small travel bag.
 strap(torso,sash,[-.151,.43,.1],[.118,.06,.13],.15,.035);
 strap(torso,sash,[-.151,.43,-.10],[.118,.06,-.13],.15,.035);
 mesh(torso,'sphere',sash,-.156,.424,0,.081,.041,.125);
 strap(torso,leather,[.15,.43,.10],[-.145,.035,.13],.04,.019);
 strap(torso,leather,[.15,.43,-.10],[-.145,.035,-.13],.04,.019);
 mesh(torso,'box',leather,-.18,-.005,-.067,.13,.18,.15,0,0,.12);
 mesh(torso,'box',bronze,-.18,.02,.012,.038,.045,.018);
 const head=joint(torso,0,.55,0);
 mesh(head,'sphere',skin,0,.10,0,.105,.14,.095);
 mesh(head,'sphere',skin,0,.042,.038,.079,.069,.072);
 mesh(head,'sphere',skin,0,.094,.095,.023,.043,.034);
 mesh(head,'sphere',skinShade,0,.07,.102,.027,.014,.02);
 for(const s of [-1,1]){
  mesh(head,'sphere',skin,s*.103,.092,-.003,.024,.039,.024);
  mesh(head,'sphere',skinShade,s*.116,.091,.003,.011,.022,.013);
  mesh(head,'sphere',eyeWhite,s*.041,.119,.085,.022,.012,.014,0,s*.16);
  mesh(head,'sphere',iris,s*.04,.119,.098,.008,.009,.007);
  mesh(head,'box',hair,s*.04,.143,.086,.038,.009,.011,0,0,s*.1);
 }
 mesh(head,'sphere',lips,0,.042,.105,.032,.006,.009);
 mesh(head,'sphere',skinShade,0,.02,.09,.033,.01,.013);
 // Dark textured hair and a small tied knot.
 mesh(head,'sphere',hair,0,.187,-.009,.11,.067,.101);
 mesh(head,'sphere',hair,0,.113,-.062,.102,.112,.06);
 mesh(head,'sphere',hair,0,.145,-.12,.056,.061,.057);
 for(let i=0;i<11;i++){const a=i*.57;mesh(head,'sphere',hair,Math.sin(a)*.069,.209,Math.cos(a)*.061-.015,.032,.032,.039);}
 const arms=[],elbows=[],legs=[],knees=[],ankles=[];
 for(const s of [-1,1]){
  const a=joint(torso,s*.22,.388,0);
  mesh(a,'sphere',skin,0,-.025,0,.08,.091,.073);
  mesh(a,rings([[-.255,.046,.047],[-.2,.057,.052],[-.11,.075,.06],[-.03,.073,.065]]),skin,0,0,0);
  const e=joint(a,0,-.26,0);
  mesh(e,'sphere',skin,0,0,0,.049,.055,.05);
  mesh(e,rings([[-.22,.034,.037],[-.16,.041,.04],[-.07,.055,.049],[0,.048,.046]]),skin,0,0,0);
  mesh(e,'sphere',skin,0,-.25,.009,.044,.063,.029);
  mesh(e,'sphere',skin,-s*.032,-.236,.027,.018,.035,.017,0,0,-s*.23);
  arms.push(a);elbows.push(e);
  const l=joint(hips,s*.092,0,0);
  mesh(l,rings([[-.4,.055,.051],[-.30,.065,.059],[-.15,.086,.078],[0,.089,.082]]),skin,0,0,0);
  const k=joint(l,0,-.40,0);
  mesh(k,'sphere',skin,0,0,0,.059,.065,.058);
  mesh(k,rings([[-.40,.035,.039],[-.27,.046,.045],[-.12,.067,.06],[0,.05,.05]]),skin,0,0,0);
  const f=joint(k,0,-.40,0);
  mesh(f,'sphere',skin,0,-.035,.045,.059,.055,.116);
  for(let i=0;i<4;i++)mesh(f,'sphere',skin,(i-1.5)*.027,-.044,.126-i*.009,.019,.024,.037);
  legs.push(l);knees.push(k);ankles.push(f);
 }
 batch(root);
 let time=0,phase=0,blend=0,sprintBlend=0,airBlend=0;
 function animate({dt,speed,running,grounded,verticalVelocity}){
  time+=dt;
  const mix=(a,b,k)=>THREE.MathUtils.lerp(a,b,1-Math.exp(-dt*k));
  blend=mix(blend,THREE.MathUtils.clamp(speed/2.5,0,1),11);
  sprintBlend=mix(sprintBlend,running?THREE.MathUtils.clamp(speed/5.8,0,1):0,8);
  airBlend=mix(airBlend,grounded?0:1,12);
  phase+=speed*dt*Math.PI*2/THREE.MathUtils.lerp(1.45,2.45,sprintBlend);
  const movement=blend*(1-airBlend);
  hips.position.y=.91+Math.abs(Math.sin(phase))*.027*movement+Math.sin(time*2.3)*.005*(1-blend)-airBlend*.035;
  torso.rotation.x=.10*sprintBlend-airBlend*.06;
  torso.rotation.z=Math.sin(phase)*.032*movement;
  head.rotation.x=-torso.rotation.x*.5+Math.sin(time*1.8)*.012;
  for(let i=0;i<2;i++){
   const w=Math.sin(phase+i*Math.PI);
   const amplitude=THREE.MathUtils.lerp(.42,.76,sprintBlend);
   const leg=w*amplitude*movement;
   legs[i].rotation.x=leg+airBlend*(i===0?-.50:-.28);
   knees[i].rotation.x=Math.max(0,-w)*(.38+.48*sprintBlend)*movement+airBlend*(verticalVelocity>0?.62:.40);
   ankles[i].rotation.x=-legs[i].rotation.x*.33-knees[i].rotation.x*.19;
   arms[i].rotation.z=i===0?.095:-.095;
   arms[i].rotation.x=-w*(.31+.38*sprintBlend)*movement-airBlend*.40;
   elbows[i].rotation.x=-.16-sprintBlend*.73-Math.max(0,w)*.13*movement-airBlend*.25;
  }
 }
 return {model:root,animate};
}
