import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {houses,fields,stalls,workshop,well,cart,oxen} from './villageLayout.js';
import {getTerrainHeight} from './terrain.js';
const materials={};
function mat(name,color,opts={}){
 return materials[name]??=new THREE.MeshStandardMaterial({color,roughness:.92,...opts});
}
const earth=mat('earth',0xb19a70),clay=mat('clay',0xb77d52),lightClay=mat('lightClay',0xc6956b);
const timber=mat('timber',0x65452a),dark=mat('dark',0x342a1c),straw=mat('straw',0x9b854f),strawEdge=mat('strawEdge',0xb4a16a);
const stone=mat('stone',0x777066),pot=mat('pot',0xa45436),basket=mat('basket',0xac864b),leaf=mat('leaf',0x668b39),fruit=mat('fruit',0xc9a34b);
const mud=mat('mud',0x81734a),water=mat('water',0x759a87,{roughness:.25,metalness:.08});
const G={box:new THREE.BoxGeometry(1,1,1),sphere:new THREE.SphereGeometry(1,12,8),cyl:new THREE.CylinderGeometry(1,1,1,16),taper:new THREE.CylinderGeometry(.72,1,1,16),torus:new THREE.TorusGeometry(1,.12,6,18)};
function add(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
 const m=new THREE.Mesh(typeof geometry==='string'?G[geometry]:geometry,material);
 m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);parent.add(m);return m;
}
function box(p,m,x,y,z,w,h,d,rz=0){return add(p,'box',m,x,y,z,w,h,d,0,0,rz)}
function group(parent,x,z,rotation=0){
 const g=new THREE.Group();g.position.set(x,getTerrainHeight(x,z),z);g.rotation.y=rotation;parent.add(g);return g;
}
// Merge the static geometry by material per building, not across the whole world.
function batch(g){
 const sets=new Map();
 for(const m of [...g.children]){
  if(!m.isMesh)continue;
  m.updateMatrix();
  const geom=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geom.applyMatrix4(m.matrix);
  if(!sets.has(m.material))sets.set(m.material,[]);sets.get(m.material).push(geom);g.remove(m);
 }
 for(const [material,geometries] of sets){
  const merged=mergeGeometries(geometries,false);geometries.forEach(x=>x.dispose());
  const mesh=new THREE.Mesh(merged,material);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);
 }
}
function gable(parent,material,z,half,rise,y){
 const shape=new THREE.Shape();shape.moveTo(-half,0);shape.lineTo(half,0);shape.lineTo(0,rise);shape.closePath();
 add(parent,new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),material,0,y,z);
}
function roof(g,w,d,eaves,rise){
 const half=w/2+.45,angle=Math.atan2(rise,half),length=Math.hypot(half,rise);
 for(const s of [-1,1]){
  box(g,straw,s*half/2,eaves+rise/2,0,length,.22,d+.95,-s*angle);
  // Overlapping narrow thatch courses.
  for(let j=0;j<9;j++){
   const u=(j+.5)/9;
   box(g,j%3===0?strawEdge:straw,s*half*u,eaves+rise*(1-u)+.13,0,length/9+.035,.065,d+1,-s*angle);
  }
  // Individual longitudinal poles beneath the eaves.
  box(g,timber,s*(half-.04),eaves-.08,0,.11,.13,d+1);
 }
 add(g,'cyl',strawEdge,0,eaves+rise+.08,0,.15,d+1,.15,Math.PI/2);
}
function jar(g,x,y,z,scale=1){
 add(g,'sphere',pot,x,y+.34*scale,z,.29*scale,.36*scale,.29*scale);
 add(g,'cyl',pot,x,y+.66*scale,z,.14*scale,.15*scale,.14*scale);
 add(g,'cyl',dark,x,y+.745*scale,z,.155*scale,.025*scale,.155*scale);
}
function house(root,h,index){
 const g=group(root,h.x,h.z,h.face===1?0:Math.PI);
 box(g,stone,0,.11,0,6.8,.22,5.7);
 box(g,index%2?lightClay:clay,0,1.38,-2.45,6,2.32,.26);
 for(const s of [-1,1]){
  box(g,clay,s*2.9,1.38,0,.25,2.32,4.9);
  box(g,clay,s*1.82,1.38,2.45,2.35,2.32,.25);
  box(g,timber,s*2.18,1.37,2.62,.68,.72,.10);
  box(g,dark,s*2.18,1.37,2.69,.50,.53,.028);
  box(g,timber,s*.66,1.08,2.64,.11,1.88,.14);
 }
 box(g,clay,0,2.21,2.45,1.32,.67,.26);
 box(g,dark,0,1.08,2.24,1.2,1.76,.10);
 box(g,timber,0,2.05,2.65,1.45,.13,.13);
 gable(g,clay,-2.49,3,.97,2.54);gable(g,clay,2.39,3,.97,2.54);
 roof(g,6,5,2.54,1.15);
 box(g,earth,0,.07,3.04,2.1,.14,1.1);
 jar(g,2.42,0,3.36,.8);
 batch(g);
}
function paddy(root,f,index){
 const g=group(root,f.x,f.z);
 // The village terrain is leveled; thin water surface sits above soil.
 box(g,mud,0,.03,0,f.w,.06,f.d);
 const waterMesh=box(g,water,0,.073,0,f.w-.55,.025,f.d-.55);waterMesh.receiveShadow=true;
 for(const s of [-1,1]){
  box(g,mud,s*f.w/2,.21,0,.55,.42,f.d+.55);
  box(g,mud,0,.21,s*f.d/2,f.w+.55,.42,.55);
 }
 batch(g);
 const points=[],idx=[];
 for(let j=0;j<5;j++){
  const a=j*2.39996,dx=Math.cos(a),dz=Math.sin(a),b=points.length/3;
  points.push(-dz*.035,0,dx*.035,dz*.035,0,-dx*.035,dx*.18,.49+((j%2)*.13),dz*.18);idx.push(b,b+1,b+2);
 }
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geom.setIndex(idx);geom.computeVertexNormals();
 const rice=new THREE.InstancedMesh(geom,mat('rice',0x86a74e,{side:THREE.DoubleSide}),23*21);
 const dummy=new THREE.Object3D(),color=new THREE.Color();let k=0;
 for(let i=0;i<23;i++)for(let j=0;j<21;j++){
  const variation=Math.sin(i*13.13+j*7.91+index);
  dummy.position.set(-f.w/2+1+i*(f.w-2)/22,.105,-f.d/2+1+j*(f.d-2)/20);
  dummy.rotation.y=variation*3;dummy.scale.setScalar(.8+(variation+1)*.13);dummy.updateMatrix();
  rice.setMatrixAt(k,dummy.matrix);color.setHSL(.23+variation*.025,.43,.39+variation*.035);rice.setColorAt(k++,color);
 }
 rice.instanceMatrix.needsUpdate=true;rice.instanceColor.needsUpdate=true;rice.receiveShadow=true;rice.computeBoundingSphere();g.add(rice);
}
function market(root,s,index){
 const g=group(root,s.x,s.z);
 for(const x of [-2,2])for(const z of [-1.4,1.4])box(g,timber,x,1.2,z,.13,2.4,.13);
 roof(g,4.5,3,2.4,.65);
 box(g,timber,0,.78,0,3.75,.15,1.1);
 for(let j=0;j<3;j++){
  const x=-1.25+j*1.25;
  if(index===1)jar(g,x,.86,0,.8);
  else{
   add(g,'taper',basket,x,.98,0,.43,.23,.37);
   for(let k=0;k<5;k++)add(g,'sphere',index===0?leaf:fruit,x+Math.sin(k*2.4)*.24,1.13,Math.cos(k*2.4)*.2,.14,.11,.13);
  }
 }
 batch(g);
}
function pottery(root){
 const g=group(root,workshop.x,workshop.z);
 for(const x of [-3.4,3.4])for(const z of [-2.4,2.4])box(g,timber,x,1.35,z,.17,2.7,.17);
 box(g,clay,0,1.3,-2.5,7,2.6,.22);
 roof(g,7,5,2.65,1.05);
 add(g,'cyl',stone,-1.55,.34,0,.36,.68,.36);
 add(g,'cyl',timber,-1.55,.72,0,.65,.13,.65);
 jar(g,-1.55,.79,0,.66);
 add(g,'sphere',clay,2.1,.64,-.75,.88,.88,.86);
 add(g,'sphere',dark,2.1,.37,.02,.43,.34,.07);
 for(let i=0;i<4;i++)jar(g,-2.6+i*1.15,0,1.6,.64+i*.08);
 batch(g);
}
function villageWell(root){
 const g=group(root,well.x,well.z);
 add(g,'cyl',dark,0,.06,0,1.04,.10,1.04);
 for(let j=0;j<3;j++)for(let i=0;i<14;i++){
  const a=(i+j*.5)*Math.PI*2/14;
  add(g,'box',stone,Math.cos(a)*1.16,.15+j*.26,Math.sin(a)*1.16,.53,.24,.43,0,-a,0);
 }
 for(const s of [-1,1])box(g,timber,s*1.25,1.2,0,.14,2.4,.14);
 box(g,timber,0,2.35,0,2.7,.14,.14);
 add(g,'cyl',timber,0,2.1,0,.025,.8,.025);
 add(g,'cyl',basket,0,1.64,0,.22,.28,.22);batch(g);
}
function ox(root,o,index){
 const g=group(root,o.x,o.z,Math.PI/2);
 const hide=mat('ox'+index,index?0xc5bba4:0xa39b83);
 add(g,'sphere',hide,0,1.1,0,.48,.54,1.02);
 add(g,'sphere',hide,0,1.32,.48,.48,.47,.52);
 add(g,'sphere',hide,0,1.24,.9,.26,.34,.44);
 add(g,'sphere',dark,0,1.13,1.22,.24,.16,.18);
 for(const s of [-1,1]){
  for(const z of [-.62,.57]){
   add(g,'taper',hide,s*.27,.50,z,.105,.9,.105);
   add(g,'box',dark,s*.27,.095,z,.19,.19,.23);
  }
  add(g,'sphere',hide,s*.33,1.49,.92,.21,.075,.11,0,0,s*.25);
  add(g,'taper',strawEdge,s*.25,1.65,.87,.09,.38,.09,0,0,-s*.5);
  add(g,'sphere',dark,s*.21,1.4,1.1,.037,.037,.037);
 }
 add(g,'taper',hide,0,.89,-1.04,.06,.65,.06,.42);batch(g);
}
function oxCart(root){
 const g=group(root,cart.x,cart.z);
 box(g,timber,0,.95,0,3.8,.21,2.1);
 for(const s of [-1,1]){
  box(g,timber,0,1.23,s*1.02,3.8,.55,.10);
  add(g,'torus',dark,0,.76,s*1.19,.76,.76,.76);
  add(g,'cyl',timber,0,.76,s*1.19,.15,.24,.15,Math.PI/2);
  for(let i=0;i<8;i++)add(g,'box',timber,0,.76,s*1.19,.08,1.39,.10,0,0,i*Math.PI/4);
  box(g,timber,2.75,.92,s*.65,2.1,.11,.12);
 }
 box(g,timber,-1.85,1.23,0,.11,.55,2.04);
 jar(g,-.8,1.06,0,.9);jar(g,.35,1.06,.4,.75);batch(g);
}
export function createVillage(scene){
 const root=new THREE.Group();root.name='West Village V2.5';scene.add(root);
 // Road connects to the west entrance of the existing gardens.
 const paths=group(root,-535,0);
 box(paths,earth,0,.018,0,170,.036,7.5);
 for(const h of houses)box(paths,earth,h.x+535,.018,h.z*.49,2.3,.036,Math.abs(h.z));
 box(paths,earth,3,.018,-9,2.6,.036,17);box(paths,earth,-2,.018,9,2.6,.036,17);
 batch(paths);
 houses.forEach((h,i)=>house(root,h,i));
 fields.forEach((f,i)=>paddy(root,f,i));
 stalls.forEach((s,i)=>market(root,s,i));
 pottery(root);villageWell(root);oxCart(root);oxen.forEach((o,i)=>ox(root,o,i));
 const fence=group(root,-486,27);
 for(const z of [-13,13]){
  for(let x=-14;x<=14;x+=2.8)box(fence,timber,x,.6,z,.13,1.2,.13);
  for(const y of [.37,.83])box(fence,timber,0,y,z,29,.09,.10);
 }
 for(let z=-13;z<=13;z+=2.6)box(fence,timber,14,.6,z,.13,1.2,.13);
 for(const y of [.37,.83])box(fence,timber,14,y,0,.10,.09,26);
 batch(fence);
 return {model:root};
}
