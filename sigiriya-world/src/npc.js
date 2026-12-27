import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {getTerrainHeight,isBlocked} from './terrain.js';
import {villageResidents} from './villageLayout.js';
import {NPC_DIALOGUES} from './dialogues.js';

// Metre-scale stylized, original character designs. +Z is forward.
const VILLAGERS=[
 {name:'Sumana',role:'Gardener',skin:0xa66b47,cloth:0xc1a16a,accent:0x476344,route:[[-421,0],[-395,0],[-371,0]],speed:1.0,job:'basket',line:'The garden channels carry water between the royal pools.'},
 {name:'Malli',role:'Water carrier',skin:0x8b5537,cloth:0x9a4432,accent:0xd5b46f,route:[[-360,-65],[-325,-65],[-303,-65]],speed:.92,job:'pot',female:true,line:'The pools are tended every morning. The stone shelters lie farther east.'},
 {name:'Tissa',role:'Farmer',skin:0x95603f,cloth:0xd5c29a,accent:0x79552f,route:[[-285,-65],[-285,-37],[-285,-8]],speed:1.04,job:'basket',line:'The forest and fields sustain our village.'},
 {name:'Uppala',role:'Weaver',skin:0xb17851,cloth:0xa3773c,accent:0x643d32,route:[[-385,9],[-385,35],[-385,65]],speed:.85,female:true,line:'I carry woven cloth to the people who work in the gardens.'},
 {name:'Nanda',role:'Stoneworker',skin:0x754930,cloth:0x9b8b65,accent:0x684b39,route:[[-275,0],[-247,0],[-218,0]],speed:1.08,line:'Watch the marks on the stone. They may reveal something forgotten.'},
 {name:'Anula',role:'Herb gatherer',skin:0x9f6644,cloth:0x59734a,accent:0xb38b54,route:[[-365,65],[-340,65],[-310,65]],speed:.92,job:'basket',female:true,line:'There are healing plants beyond the garden walls.'},
 {name:'Abhaya',role:'Elder',skin:0x885331,cloth:0xc4b089,accent:0x80694d,route:[[-285,9],[-285,36],[-285,65]],speed:.65,elder:true,line:'Listen, traveller. Seek the old tablet near the rock shelter.'},
 {name:'Kumari',role:'Potter',skin:0xaa704c,cloth:0x995d3f,accent:0xbb9d65,route:[[-207,-65],[-222,-65],[-249,-65]],speed:.85,job:'pot',female:true,line:'Our clay vessels keep the village supplied with water.'},
 {name:'Sena',role:'Gardener',skin:0x986141,cloth:0xa9a384,accent:0x4a6340,route:[[-202,65],[-226,65],[-250,65]],speed:.98,line:'The path through the boulders leads towards the great rock.'},
 {name:'Vasanti',role:'Village resident',skin:0x895539,cloth:0xba8c58,accent:0x7b4241,route:[[-390,-65],[-390,-36],[-390,-8]],speed:.9,female:true,line:'Welcome to the gardens. May your journey bring you wisdom.'}
];
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const {clamp,smoothstep,lerp}=THREE.MathUtils;

// ---------- shared textures & materials ----------
function canvasTex(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;
}
function speckle(g,s,n,alpha){
 for(let i=0;i<n;i++){const v=Math.random()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${Math.random()*alpha})`;g.fillRect(Math.random()*s,Math.random()*s,2,2);}
}
let skinMap,weaveMap,caneMap;
const matCache=new Map();
function cached(key,make){if(!matCache.has(key))matCache.set(key,make());return matCache.get(key);}
function material(color,rough=.85){
 return cached('p'+color+rough,()=>new THREE.MeshStandardMaterial({color,roughness:rough}));
}
function skinMat(color){
 skinMap??=canvasTex(256,(g,s)=>{g.fillStyle='#f2eeea';g.fillRect(0,0,s,s);speckle(g,s,5000,.1);});
 skinMap.colorSpace=THREE.SRGBColorSpace;
 return cached('s'+color,()=>new THREE.MeshPhysicalMaterial({color,map:skinMap,bumpMap:skinMap,bumpScale:.25,roughness:.58,sheen:.35,sheenRoughness:.55,sheenColor:new THREE.Color(0x7a3b28)}));
}
function fabricMat(color){
 weaveMap??=canvasTex(128,(g,s)=>{
  g.fillStyle='#e9e9e9';g.fillRect(0,0,s,s);
  g.fillStyle='rgba(0,0,0,.09)';for(let i=0;i<s;i+=4){g.fillRect(i,0,2,s);g.fillRect(0,i,s,2);}
  speckle(g,s,1200,.12);
 });
 return cached('f'+color,()=>new THREE.MeshStandardMaterial({color,map:weaveMap,bumpMap:weaveMap,bumpScale:.4,roughness:.93,side:THREE.DoubleSide}));
}
// Checked sarong / bordered redda, painted once per colour pair.
function clothMat(cloth,accent,female){
 return cached(`c${cloth}-${accent}-${female}`,()=>{
  const hex=c=>'#'+c.toString(16).padStart(6,'0');
  const map=canvasTex(512,(g,s)=>{
   g.fillStyle=hex(cloth);g.fillRect(0,0,s,s);
   g.fillStyle=hex(accent);
   if(female){
    for(let y=30;y<s-90;y+=64)for(let x=(y%128?16:48);x<s;x+=64){g.beginPath();g.arc(x,y,6,0,7);g.fill();}
   }else{
    g.globalAlpha=.45;
    for(let i=0;i<s;i+=64){g.fillRect(i,0,14,s);g.fillRect(0,i,s,14);}
    g.globalAlpha=1;for(let i=36;i<s;i+=64){g.fillRect(i,0,2,s);g.fillRect(0,i,s,2);}
   }
   g.fillRect(0,s-60,s,38);g.fillRect(0,s-12,s,12);
   g.fillStyle='rgba(235,210,150,.8)';g.fillRect(0,s-70,s,5);g.fillRect(0,s-18,s,3);
   speckle(g,s,9000,.12);
  });
  map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({map,roughness:.92,side:THREE.DoubleSide});
 });
}

// ---------- geometry helpers ----------
const geoCache=new Map();
function geo(key,make){if(!geoCache.has(key))geoCache.set(key,make());return geoCache.get(key);}
const sphere=()=>geo('sphere',()=>new THREE.SphereGeometry(1,20,14));
// Smooth body part from [radius,y] rings (bottom to top).
function lathe(key,rings,seg=18){
 return geo(key,()=>{
  const curve=new THREE.SplineCurve(rings.map(([r,y])=>new THREE.Vector2(r,y)));
  const pts=curve.getPoints(rings.length*4);pts.forEach(p=>p.x=Math.max(0,p.x));
  return new THREE.LatheGeometry(pts,seg);
 });
}
function mesh(group,geometry,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
 const o=new THREE.Mesh(geometry,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);group.add(o);return o;
}
const ball=(group,mat,x,y,z,sx,sy,sz,rx,ry,rz)=>mesh(group,sphere(),mat,x,y,z,sx,sy,sz,rx,ry,rz);
function tube(group,mat,points,radius){
 return mesh(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>V(...p))),16,radius,8,false),mat);
}
// Sculpted skull: narrow jaw, chin, eye sockets and cheekbones.
function headGeo(female){
 return geo('head'+female,()=>{
  const g=new THREE.SphereGeometry(1,80,64),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const low=smoothstep(-y,0,1),front=Math.max(0,z);
   x*=1-low*(female?.36:.27);
   if(y<0&&z<0)z*=1-low*.45;
   const bump=(cx,cy,w,h)=>Math.exp(-(((Math.abs(x)-cx)/w)**2)-((y-cy)/h)**2)*front;
   z+=-.14*bump(.4,.1,.2,.14)+.07*bump(.55,-.18,.2,.18)+.06*bump(0,.3,.6,.1)+.11*bump(0,-.8,.28,.16);
   p.setXYZ(i,x*.098,y*.128,z*.102);
  }
  g.computeVertexNormals();return g;
 });
}
// Copy of the skull, lifted slightly; triangles below the hairline are dropped.
function hairGeo(female,elder){
 return geo('hair'+female+elder,()=>{
  const g=headGeo(female).clone(),p=g.attributes.position,keep=[],idx=g.index.array;
  const inside=i=>{
   const x=p.getX(i)/.098,y=p.getY(i)/.128,z=p.getZ(i)/.102;
   const line=z>.35?(elder?.74:.6)-.22*x*x:z>-.2?.18:-.45;
   return y>line;
  };
  for(let i=0;i<idx.length;i+=3)if(inside(idx[i])&&inside(idx[i+1])&&inside(idx[i+2]))keep.push(idx[i],idx[i+1],idx[i+2]);
  g.setIndex(keep);g.scale(1.07,1.07,1.08);return g;
 });
}
function pivot(parent,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
// Batch only static meshes inside each moving joint; animation hierarchy stays intact.
function batch(group){
 const byMaterial=new Map();
 for(const m of [...group.children]){
  if(!m.isMesh)continue;
  m.updateMatrix();
  const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
  g.applyMatrix4(m.matrix);
  if(!byMaterial.has(m.material))byMaterial.set(m.material,[]);
  byMaterial.get(m.material).push(g);group.remove(m);
 }
 for(const [mat,parts] of byMaterial){
  const merged=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());
  const o=new THREE.Mesh(merged,mat);o.castShadow=true;o.receiveShadow=true;group.add(o);
 }
 for(const child of group.children)if(child.isGroup)batch(child);
}

// ---------- lower cloth that follows the legs ----------
function makeSkirt(hips,mat,length,female){
 const g=new THREE.CylinderGeometry(1,1,1,40,18,true),p=g.attributes.position,base=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const t=.5-p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i)); // t: 0 waist, 1 hem
  const hipW=Math.sin(Math.min(1,t*2.6)*Math.PI/2);
  const fold=1+.035*t*Math.sin(a*11)+.02*t*Math.sin(a*5+1);
  const rx=lerp(female?.136:.142,female?.19:.176,hipW)-(female?.018:.012)*t;
  const rz=lerp(.103,.14,hipW)-.008*t;
  base.set([Math.sin(a)*rx*fold,.07-t*length,Math.cos(a)*rz*fold],i*3);
 }
 p.array.set(base);g.computeVertexNormals();
 const o=new THREE.Mesh(g,mat);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;hips.add(o);
 return {mesh:o,base};
}
function poseSkirt(skirt,legs,knees){
 const p=skirt.mesh.geometry.attributes.position,b=skirt.base;
 for(let i=0;i<p.count;i++){
  const x=b[i*3],y=b[i*3+1],z=b[i*3+2],d=Math.max(0,-.025-y);
  const follow=smoothstep(d,0,.22),right=smoothstep(x,-.11,.11);
  let dz=0,reach=0;
  for(let k=0;k<2;k++){
   const th=legs[k].rotation.x,kn=knees[k].rotation.x;
   const off=-(Math.min(d,.35)*Math.sin(th)+Math.max(0,d-.35)*Math.sin(th+kn));
   dz+=(k?right:1-right)*off;
   // cloth is pushed out by whichever leg reaches furthest on this side
   reach=z>0?Math.max(reach,off):Math.min(reach,off);
  }
  const push=smoothstep(Math.abs(z),0,.11);
  p.setZ(i,z+lerp(dz,reach,push)*Math.min(1,follow*1.15));
 }
 p.needsUpdate=true;skirt.mesh.geometry.computeVertexNormals();
}

function makePerson(data,index){
 const root=new THREE.Group();root.name=data.name+' — '+data.role;
 const female=!!data.female,elder=!!data.elder;
 const skin=skinMat(data.skin);
 const hair=material(elder?0xb8b4ac:0x14100e,.55);
 const accent=fabricMat(data.accent),blouse=fabricMat(data.cloth===0xd5c29a?0xe8e0cc:data.accent);
 const lip=material(new THREE.Color(data.skin).lerp(new THREE.Color(0x7d2f2c),.45).getHex(),.45);
 const eyeW=material(0xd9d0c0,.25),iris=material(0x1c0f08,.1),gold=cached('gold',()=>new THREE.MeshStandardMaterial({color:0xc99a3a,metalness:.85,roughness:.35}));
 const working=['Farmer','Stoneworker'].includes(data.role);

 const hips=pivot(root,0,.86,0);
 const chest=pivot(hips,0,.13,0);
 const torsoW=female?.145:.168;

 // Torso: waist, ribcage, chest, sloped shoulders.
 const torso=female
  ?lathe('torsoF',[[.118,-.09],[.108,.04],[.128,.15],[.146,.24],[.142,.33],[.11,.4],[.045,.44]],28)
  :lathe('torsoM',[[.128,-.09],[.125,.04],[.147,.16],[.17,.27],[.168,.34],[.125,.41],[.045,.45]],28);
 mesh(chest,torso,skin,0,0,0,1,1,.68);
 if(female){
  // Redda-hatte: short fitted blouse with a bare midriff.
  mesh(chest,lathe('hatte',[[.122,.1],[.146,.17],[.158,.25],[.152,.33],[.116,.405],[.058,.437]],28),blouse,0,0,0,1,1,.73);
  mesh(chest,geo('neckline',()=>new THREE.TorusGeometry(.062,.006,8,28)),gold,0,.428,.006,1,.8,1,Math.PI/2+.25);
 }else{
  // Shoulder cloth draped over the left side.
  for(const [dx,r] of [[0,.017],[.026,.016],[-.026,.015]])
   tube(chest,accent,[[.04+dx,-.02,-.098],[.09+dx,.22,-.112],[.11+dx,.412,-.055],[.112+dx,.428,0],[.11+dx,.408,.062],[.09+dx,.25,.128],[.05+dx,0,.102]],r);
 }
 mesh(chest,lathe('neck',[[.062,0],[.049,.05],[.046,.11],[.05,.14]]),skin,0,.4,0);

 // Waist band and front fold.
 mesh(hips,lathe('band',[[.139,0],[.145,.02],[.137,.045]],36),accent,0,.045,0,1,1,.74);
 ball(hips,accent,.03,.06,.108,.035,.026,.022);

 // ---- Head ----
 const head=pivot(chest,0,.475,0);
 mesh(head,headGeo(female),skin,0,.11,.004);
 // nose
 tube(head,skin,[[0,.133,.093],[0,.108,.106],[0,.09,.114]],.0085);
 ball(head,skin,0,.087,.108,.012,.01,.012);
 for(const s of [-1,1]){
  ball(head,skin,s*.012,.085,.102,.01,.008,.01);
  ball(head,eyeW,s*.035,.12,.082,.015,.0085,.009);
  ball(head,iris,s*.035,.12,.0895,.0065,.0065,.003);
  tube(head,skin,[[s*.018,.122,.09],[s*.035,.13,.094],[s*.053,.122,.085]],.0035); // lid
  tube(head,hair,[[s*.014,.141,.097],[s*.037,.149,.097],[s*.062,.14,.082]],female?.0025:.0038); // brow
  ball(head,skin,s*.097,.108,-.004,.012,.029,.019,0,s*.35,0);
  if(female)ball(head,gold,s*.103,.078,-.002,.007,.009,.007);
 }
 // Keep the original sculpted lips, but place the lower lip and mouth opening
 // in separate joints so batching does not remove the animated controls.
 tube(head,lip,[[-.026,.062,.091],[-.009,.066,.1],[0,.064,.101],[.009,.066,.1],[.026,.062,.091]],.0042);
 const mouthOpening=pivot(head,0,.058,.098);
 ball(mouthOpening,material(0x351d18,.88),0,0,0,.023,.003,.004);
 const lowerLip=pivot(head,0,.06,.091);
 tube(lowerLip,lip,[[-.024,0,0],[0,-.006,.008],[.024,0,0]],.0052);
 // hair grows from the skull surface, so the hairline stays clean
 mesh(head,hairGeo(female,elder),hair,0,.11,.004);
 if(female){
  ball(head,hair,0,.085,-.082,.082,.08,.045);
  ball(head,hair,0,.062,-.126,.058,.052,.045); // konde
  if(!elder)for(let i=0;i<7;i++){const a=i/7*Math.PI*2;ball(head,material(0xf1ead8,.7),Math.cos(a)*.04,.064+Math.sin(a)*.037,-.165,.011,.011,.008);}
 }else{
  ball(head,hair,0,.108,-.058,.091,.078,.05);
  if(elder){
   ball(head,hair,0,.028,.07,.046,.052,.03);
   tube(head,hair,[[-.04,.062,.094],[0,.077,.11],[.04,.062,.094]],.008);
   ball(head,hair,0,.18,-.1,.038,.036,.036);
  }else if(index%2===0)tube(head,hair,[[-.028,.071,.097],[0,.077,.105],[.028,.071,.097]],.0045);
  if(working){
   mesh(head,geo('turban',()=>new THREE.TorusGeometry(.091,.022,10,32)),accent,0,.185,-.006,1,1.06,1.1,Math.PI/2-.2);
   ball(head,accent,.07,.17,-.06,.028,.03,.028);
  }
 }

 // ---- Limbs ----
 const arms=[],elbows=[],legs=[],knees=[];
 for(const s of [-1,1]){
  const arm=pivot(chest,s*(torsoW+.022),.355,0);
  const k=female?.86:1;
  ball(arm,skin,-s*.014,-.014,0,.043*k,.046,.042*k);
  mesh(arm,lathe('upper',[[.031,-.265],[.035,-.21],[.047,-.11],[.046,-.04],[.04,.015],[0,.038]]),skin,0,0,0,k,1,k);
  if(female)mesh(arm,lathe('sleeve',[[.048,-.11],[.054,-.05],[.051,.01],[.03,.042],[0,.05]]),blouse);
  const elbow=pivot(arm,0,-.255,0);
  mesh(elbow,lathe('fore',[[.022,-.225],[.025,-.18],[.04,-.07],[.032,0],[0,.025]]),skin,0,0,0,k,1,k);
  // hand: palm, four curled fingers and thumb
  ball(elbow,skin,0,-.247,0,.017,.034,.03);
  for(let f=0;f<4;f++){const z=(f-1.5)*.014;tube(elbow,skin,[[0,-.268,z],[-s*.004,-.298,z],[-s*.017,-.314,z]],.0068);}
  tube(elbow,skin,[[0,-.235,.022],[-s*.008,-.262,.042],[-s*.014,-.284,.043]],.0082);
  if(female)mesh(elbow,geo('bangle',()=>new THREE.TorusGeometry(.027,.0045,8,20)),gold,0,-.197,0,1,1,1,Math.PI/2);
  arms.push(arm);elbows.push(elbow);

  const leg=pivot(hips,s*.082,-.025,0);
  mesh(leg,lathe('thigh',[[.046,-.36],[.052,-.3],[.067,-.16],[.063,-.06],[.04,.02]]),skin);
  const knee=pivot(leg,0,-.35,0);
  mesh(knee,lathe('calf',[[.029,-.4],[.03,-.35],[.056,-.13],[.048,-.02],[.04,.03]]),skin);
  // bare foot with toes
  ball(knee,skin,0,-.425,.028,.044,.033,.092);
  ball(knee,skin,0,-.414,-.022,.032,.038,.037);
  for(let t=0;t<5;t++){const big=t===0;ball(knee,skin,-s*(.03-t*.015),-.442,.116-t*.007,big?.013:.0085,big?.012:.009,big?.022:.017);}
  legs.push(leg);knees.push(knee);
 }

 // ---- Props. No modern items. ----
 if(data.job==='basket'){
  const prop=pivot(elbows[1],0,-.29,0);
  caneMap??=canvasTex(128,(g,s)=>{
   g.fillStyle='#8a6330';g.fillRect(0,0,s,s);
   for(let y=0;y<s;y+=16)for(let x=0;x<s;x+=16){g.fillStyle=(x+y)%32?'#b98d4c':'#6b4a22';g.fillRect(x+1,y+1,14,(x+y)%32?14:9);}
  });
  caneMap.colorSpace=THREE.SRGBColorSpace;caneMap.repeat.set(4,2);
  const cane=cached('cane',()=>new THREE.MeshStandardMaterial({map:caneMap,bumpMap:caneMap,bumpScale:1,roughness:.9,side:THREE.DoubleSide}));
  mesh(prop,lathe('basket',[[0,-.2],[.08,-.198],[.125,-.14],[.14,-.08]],28),cane);
  const rim=material(0x6d4a22);
  mesh(prop,geo('rim',()=>new THREE.TorusGeometry(.14,.012,8,32)),rim,0,-.08,0,1,1,1,Math.PI/2);
  tube(prop,rim,[[-.14,-.08,0],[-.08,.01,0],[0,.025,0],[.08,.01,0],[.14,-.08,0]],.011);
  for(let i=0;i<16;i++){const a=i*2.4,r=.025+(i%4)*.024;ball(prop,material(i%3?0x4f7d32:0x6f9a3c,.7),Math.cos(a)*r,-.085+(i%3)*.012,Math.sin(a)*r,.045,.012,.026,.3,a,.3);}
 }else if(data.job==='pot'){
  // Clay kalaya resting on the hip.
  const prop=pivot(hips,.255,.03,.015);prop.rotation.z=-.22;
  const clay=material(0x9c5532,.72);
  mesh(prop,lathe('kalaya',[[0,-.1],[.08,-.085],[.128,0],[.108,.075],[.055,.115],[.046,.15],[.068,.172],[.055,.176],[.036,.15]],32),clay);
  mesh(prop,geo('potline',()=>new THREE.TorusGeometry(.12,.004,8,32)),material(0x5e2f1d),0,.035,0,1,1,1,Math.PI/2);
 }

 root.scale.setScalar(elder?.94:female?.95+(index%3)*.012:1+(index%3)*.022);
 batch(root);
 const skirtLength=working?.48:female?.82:.8;
 const skirt=makeSkirt(hips,clothMat(data.cloth,data.accent,female),skirtLength,female);
 // elders stoop slightly
 chest.rotation.x=elder?.13:0;
 return {root,hips,chest,head,arms,elbows,legs,knees,skirt,mouthOpening,lowerLip};
}
const angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function safe(x,z){return !isBlocked(x,z,.65)}
export function createNPCSystem(scene){
 const npcs=[...VILLAGERS,...villageResidents].map((data,i)=>{
  const rig=makePerson(data,i);
  const route=data.route.map(([x,z])=>new THREE.Vector3(x,0,z));
  let start=data.village?route[route.length-1]:route[0];
  if(!safe(start.x,start.z))start=route.find(p=>safe(p.x,p.z))||start;
  rig.root.position.set(start.x,getTerrainHeight(start.x,start.z),start.z);
  scene.add(rig.root);
  const dialogue=NPC_DIALOGUES[data.name];
  return {...data,line:dialogue?.text||data.line,model:rig.root,rig,route,target:1,direction:1,routeIndex:data.village?route.length-1:0,nextIndex:null,phase:i*1.7,pause:i*.4,talkTime:0,talkTarget:null,walking:0,speaking:false,mouthOpen:0,speechPhase:0};
 });
 function talk(n,position){
  if(!n)return;
  n.talkTime=12;n.talkTarget=position.clone();n.pause=Math.max(n.pause,.8);
 }
 function update(dt,hour=8.5){
  for(const n of npcs){
   let moving=false;const p=n.model.position;
   n.talkTime=Math.max(0,n.talkTime-dt);
   if((n.talkTime>0||n.speaking)&&n.talkTarget){
    const dx=n.talkTarget.x-p.x,dz=n.talkTarget.z-p.z;
    if(Math.hypot(dx,dz)>.01)n.model.rotation.y+=angleDiff(n.model.rotation.y,Math.atan2(dx,dz))*Math.min(1,dt*5);
   }else if(n.village){
    const working=hour>=5.5&&hour<17;
    const last=n.route.length-1;
    if(working)n.model.visible=true;
    if(n.nextIndex===null&&n.routeIndex!==(working?last:0))n.nextIndex=n.routeIndex+(working?1:-1);
    if(n.nextIndex!==null){
     const target=n.route[n.nextIndex],dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
     if(d<.06){p.x=target.x;p.z=target.z;n.routeIndex=n.nextIndex;n.nextIndex=null;}
     else{
      const step=Math.min(d,n.speed*dt),x=p.x+dx/d*step,z=p.z+dz/d*step;
      if(safe(x,z)){p.x=x;p.z=z;moving=true;n.model.rotation.y+=angleDiff(n.model.rotation.y,Math.atan2(dx,dz))*Math.min(1,dt*7);}
     }
    }
    if(!working&&n.nextIndex===null&&n.routeIndex===0)n.model.visible=false;
   }else if(n.pause>0)n.pause-=dt;
   else{
    const target=n.route[n.target],dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
    if(d<.12){
     if(n.target===n.route.length-1)n.direction=-1;
     if(n.target===0)n.direction=1;
     n.target+=n.direction;n.pause=1+Math.random()*2;
    }else{
     const step=Math.min(d,n.speed*dt),x=p.x+dx/d*step,z=p.z+dz/d*step;
     if(safe(x,z)){
      p.x=x;p.z=z;moving=true;
      n.model.rotation.y+=angleDiff(n.model.rotation.y,Math.atan2(dx,dz))*Math.min(1,dt*7);
     }else{
      n.direction*=-1;n.target=THREE.MathUtils.clamp(n.target+n.direction,0,n.route.length-1);n.pause=2;
     }
    }
   }
   p.y=getTerrainHeight(p.x,p.z);
   n.walking=THREE.MathUtils.lerp(n.walking,moving?1:0,Math.min(1,dt*7));
   n.phase+=dt*(2+5*n.walking);
   const a=n.walking,t=n.phase,r=n.rig;
   r.hips.position.y=.86+Math.abs(Math.sin(t))*.025*a;
   r.chest.rotation.z=Math.sin(t)*.035*a;
   r.head.rotation.y=(n.talkTime>0||n.speaking)?0:Math.sin(t*.23)*.09;
   r.head.rotation.x=Math.sin(t*.6)*.025;
   // quests.js sets speaking=true only when that NPC's audio actually plays.
   // This is approximate speaking motion, not phoneme-based lip sync.
   n.speechPhase+=dt*16;
   const desired=n.speaking&&n.model.visible
    ? .12+.88*Math.abs(Math.sin(n.speechPhase)*Math.sin(n.speechPhase*.43+.8))
    : 0;
   n.mouthOpen=lerp(n.mouthOpen,desired,1-Math.exp(-dt*18));
   r.mouthOpening.scale.y=1+n.mouthOpen*2.1;
   r.mouthOpening.position.y=.058-n.mouthOpen*.0025;
   r.lowerLip.position.y=.06-n.mouthOpen*.007;
   for(let i=0;i<2;i++){
    const swing=Math.sin(t+i*Math.PI);
    r.legs[i].rotation.x=swing*.41*a;
    r.knees[i].rotation.x=Math.max(0,-swing)*.38*a;
    r.arms[i].rotation.z=i===0?.09:-.09;
    r.arms[i].rotation.x=-swing*.32*a;
    r.elbows[i].rotation.x=-.13-Math.max(0,swing)*.16*a;
   }
   if(n.job==='basket'){
    r.arms[1].rotation.x=-.3+Math.sin(t)*.03*a;
    r.arms[1].rotation.z=.14;
    r.elbows[1].rotation.x=-.7;
   }else if(n.job==='pot'){
    r.arms[1].rotation.set(-.05,0,.72);
    r.elbows[1].rotation.set(-.55,0,-.75);
   }
   if(n.model.visible)poseSkirt(r.skirt,r.legs,r.knees);
  }
 }
 return {npcs,update,talk};
}