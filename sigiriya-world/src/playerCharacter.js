import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original character: Sigiriya royal guard. Metre scale, +Z is front.
const M=(color,roughness=.85,extra={})=>new THREE.MeshStandardMaterial({color,roughness,...extra});
const skin=M(0x96603f,.62), skinShade=M(0x7c4a32,.7), hair=M(0x17120f,.8), lips=M(0x70402f,.7);
const eyeWhite=M(0xd9ccb2,.5), iris=M(0x1f1812,.3);
const ochre=M(0xb9822f,1,{side:THREE.DoubleSide}), maroon=M(0x6e2620,.95,{side:THREE.DoubleSide});
const cream=M(0xe2d4b0,1,{side:THREE.DoubleSide}), leather=M(0x55371f,.9);
const bronze=M(0xb08a45,.38,{metalness:.75});
const G={sphere:new THREE.SphereGeometry(1,24,16),box:new THREE.BoxGeometry(1,1,1),cylinder:new THREE.CylinderGeometry(1,1,1,24),torus:new THREE.TorusGeometry(1,.12,10,32)};

function joint(parent,x,y,z){const j=new THREE.Group();j.position.set(x,y,z);parent.add(j);return j;}
function mesh(parent,shape,material,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
 const m=new THREE.Mesh(typeof shape==='string'?G[shape]:shape,material);
 m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);parent.add(m);return m;
}
function rings(rows,segments=40,wrinkle=0){
 const pos=[],uv=[],idx=[];
 rows.forEach(([y,rx,rz,cz=0],j)=>{
  for(let i=0;i<=segments;i++){
   const a=i/segments*Math.PI*2,w=1+wrinkle*(Math.sin(a*11+j*.7)*.65+Math.sin(a*17-j*.4)*.35);
   pos.push(Math.sin(a)*rx*w,y,Math.cos(a)*rz*w+cz);uv.push(i/segments,j/(rows.length-1));
  }
 });
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<segments;i++){
  const a=j*(segments+1)+i,b=a+segments+1;idx.push(a,a+1,b,a+1,b+1,b);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();return g;
}
// Same-material meshes merged per joint to keep draw calls low
function batch(group){
 const sets=new Map();
 for(const m of [...group.children]){
  if(!m.isMesh)continue;
  m.updateMatrix();
  const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrix);
  if(!sets.has(m.material))sets.set(m.material,[]);
  sets.get(m.material).push(g);group.remove(m);
 }
 for(const [mat,items] of sets){
  const m=new THREE.Mesh(mergeGeometries(items,false),mat);items.forEach(g=>g.dispose());
  m.castShadow=true;m.receiveShadow=true;group.add(m);
 }
 for(const c of group.children)if(c.isGroup)batch(c);
}

export function createPlayerCharacter(){
 const root=new THREE.Group();root.name='Sigiriya royal guard';
 const hips=joint(root,0,.91,0),torso=joint(hips,0,.07,0);
 mesh(torso,rings([[-.08,.15,.10],[0,.155,.108],[.13,.158,.105],[.25,.19,.122],[.36,.222,.128],[.43,.19,.11],[.49,.07,.065]]),skin,0,0,0);
 mesh(torso,'cylinder',skin,0,.50,0,.068,.13,.064);
 for(const s of [-1,1]){
  mesh(torso,'sphere',skin,s*.082,.335,.083,.098,.066,.05,0,s*.2,s*.12);   // chest
  mesh(torso,'sphere',skin,s*.1,.455,-.015,.11,.045,.07,0,0,-s*.38);        // trapezius
  for(let r=0;r<3;r++)mesh(torso,'sphere',skin,s*.036,.225-r*.058,.088,.036,.027,.022); // abs
 }
 // Bronze collar and pendant
 mesh(torso,'torus',bronze,0,.462,.022,.09,.095,.09,Math.PI/2-.28);
 mesh(torso,'sphere',bronze,0,.405,.135,.03,.038,.012);
 // Round shield on back
 mesh(torso,'cylinder',leather,0,.24,-.165,.21,.035,.21,Math.PI/2);
 mesh(torso,'torus',bronze,0,.24,-.185,.2,.2,.2);
 mesh(torso,'sphere',bronze,0,.24,-.19,.055,.055,.035);

 // Short ochre dhoti, cream borders, maroon waist sash
 mesh(hips,rings([[-.30,.215,.155],[-.2,.205,.148],[-.08,.19,.138],[.085,.163,.122]],48,.05),ochre,0,0,0);
 mesh(hips,rings([[-.32,.22,.16],[-.29,.217,.157]],48,.05),cream,0,0,0);
 mesh(hips,rings([[0,.19,.141],[.04,.197,.147],[.095,.175,.132]],48,.035),maroon,0,0,0);
 mesh(hips,'box',maroon,0,-.14,.158,.095,.32,.018,-.05);
 mesh(hips,'box',cream,0,-.29,.167,.098,.035,.02,-.05);
 mesh(hips,'sphere',bronze,0,.045,.15,.042,.042,.018);

 const head=joint(torso,0,.55,0);
 mesh(head,'sphere',skin,0,.105,0,.1,.132,.096);
 mesh(head,'sphere',skin,0,.048,.027,.077,.062,.073);        // jaw
 mesh(head,'sphere',skin,0,.095,.095,.018,.04,.027);         // nose
 mesh(head,'sphere',skinShade,0,.072,.102,.027,.014,.018);
 for(const s of [-1,1]){
  mesh(head,'sphere',skin,s*.1,.095,-.003,.018,.035,.022);
  mesh(head,'torus',bronze,s*.112,.052,0,.018,.018,.018,0,Math.PI/2); // earrings
  mesh(head,'sphere',eyeWhite,s*.037,.117,.087,.017,.008,.01);
  mesh(head,'sphere',iris,s*.037,.117,.096,.007,.007,.004);
  mesh(head,'sphere',skin,s*.038,.129,.087,.027,.007,.014,0,0,-s*.08); // eyelid
  mesh(head,'box',hair,s*.04,.142,.093,.04,.008,.01,0,s*.25,-s*.06);
  mesh(head,'sphere',hair,s*.022,.052,.101,.026,.007,.008,0,0,-s*.22); // moustache
 }
 mesh(head,'sphere',lips,0,.036,.098,.028,.007,.008);
 // Wrapped head cloth
 mesh(head,'sphere',hair,0,.11,-.045,.098,.105,.072);
 for(let i=0;i<4;i++)mesh(head,'torus',i%2?maroon:cream,0,.168+i*.019,-.008,.098-i*.009,.098-i*.009,.14,Math.PI/2+(i%2?.09:-.09));
 mesh(head,'sphere',cream,0,.222,-.012,.075,.042,.075);
 mesh(head,'sphere',bronze,0,.188,.095,.022,.028,.012);

 const arms=[],elbows=[],legs=[],knees=[],ankles=[];
 for(const s of [-1,1]){
  const a=joint(torso,s*.232,.385,0);
  mesh(a,'sphere',skin,0,-.02,0,.083,.092,.078);                 // deltoid
  mesh(a,rings([[-.26,.045,.046],[-.2,.053,.053],[-.12,.064,.067],[-.03,.063,.06]]),skin,0,0,0);
  mesh(a,'torus',bronze,0,-.11,0,.065,.068,.11,Math.PI/2);       // armlet
  const e=joint(a,0,-.26,0);
  mesh(e,'sphere',skin,0,0,0,.047,.052,.048);
  mesh(e,rings([[-.23,.029,.025],[-.15,.039,.037],[-.07,.055,.049],[0,.047,.046]]),skin,0,0,0);
  mesh(e,rings([[-.22,.035,.031],[-.15,.043,.041]]),leather,0,0,0); // wrist guard
  mesh(e,'sphere',skin,0,-.258,.004,.035,.043,.021);             // palm
  for(let i=0;i<4;i++)mesh(e,'sphere',skin,(i-1.5)*.017,-.308+Math.abs(i-1.5)*.005,.012,.0085,.032,.01,-.2);
  mesh(e,'sphere',skin,-s*.036,-.262,.022,.011,.031,.012,0,0,-s*.45);
  arms.push(a);elbows.push(e);
  const l=joint(hips,s*.092,0,0);
  mesh(l,rings([[-.4,.054,.053],[-.30,.062,.061],[-.16,.083,.081],[0,.088,.083]]),skin,0,0,0);
  const k=joint(l,0,-.40,0);
  mesh(k,'sphere',skin,0,0,0,.055,.062,.056);
  mesh(k,rings([[-.40,.033,.037],[-.28,.041,.042],[-.13,.062,.067,-.012],[0,.05,.05]]),skin,0,0,0);
  const f=joint(k,0,-.40,0);
  mesh(f,'sphere',skin,0,-.04,.045,.052,.042,.11);
  for(let i=0;i<5;i++)mesh(f,'sphere',skin,(i-2)*.021,-.055,.145-Math.abs(i-2+s)*.006,.012,.014,.025);
  mesh(f,'box',leather,0,-.082,.05,.115,.022,.25);               // sandal
  mesh(f,'torus',leather,0,-.04,.055,.055,.047,.12);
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
  torso.rotation.y=Math.sin(phase)*.07*movement;
  torso.rotation.z=Math.sin(phase)*.025*movement;
  head.rotation.x=-torso.rotation.x*.5+Math.sin(time*1.8)*.012;
  head.rotation.y=-torso.rotation.y;
  for(let i=0;i<2;i++){
   const w=Math.sin(phase+i*Math.PI);
   legs[i].rotation.x=w*THREE.MathUtils.lerp(.42,.76,sprintBlend)*movement+airBlend*(i===0?-.50:-.28);
   knees[i].rotation.x=Math.max(0,-w)*(.38+.48*sprintBlend)*movement+airBlend*(verticalVelocity>0?.62:.40);
   ankles[i].rotation.x=-legs[i].rotation.x*.33-knees[i].rotation.x*.19;
   arms[i].rotation.z=i===0?-.11:.11;
   arms[i].rotation.x=-w*(.31+.38*sprintBlend)*movement-airBlend*.40;
   elbows[i].rotation.x=-.16-sprintBlend*.73-Math.max(0,w)*.13*movement-airBlend*.25;
  }
 }
 return {model:root,animate};
}