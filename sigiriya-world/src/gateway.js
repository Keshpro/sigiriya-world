import * as THREE from 'three';
import {ascentPath, lionTerrace, enableAscent} from './terrain.js';
export function makeBox(group,w,h,d,x,y,z,material){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
}
export function buildPath(group,path,stone,brick,{mirror=false,start=0,brackets=true}={}){
 for(let i=start;i<path.length-1;i++){
  const a=path[i],b=path[i+1],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const dir=new THREE.Vector3(dx,dy,dz),length=dir.length(),horizontal=Math.hypot(dx,dz);
  if(horizontal<.001)continue;
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,mz=(a.z+b.z)/2;
  const quaternion=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),dir.normalize());
  const deck=makeBox(group,6,.5,length+.3,mx,my-.25,mz,stone);deck.quaternion.copy(quaternion);
  makeBox(group,6,.35,6,a.x,a.y-.175,a.z,stone);
  const nx=dz/horizontal,nz=-dx/horizontal;
  const wall=makeBox(group,.35,mirror?1.65:.85,length+.15,mx+nx*2.9,my+(mirror?.75:.4),mz+nz*2.9,brick);
  wall.quaternion.copy(quaternion);
  if(brackets&&i%2===0&&my>5&&Math.hypot(mx,mz)>25){
   const radial=new THREE.Vector3(mx,0,mz).normalize();
   const support=makeBox(group,2.4,1.7,13,mx-radial.x*4,my-1.2,mz-radial.z*4,brick);
   support.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),radial);
  }
 }
}
export function createGateway(scene){
 const group=new THREE.Group();group.name='Lion Gateway and Mirror Wall';scene.add(group);
 const stone=new THREE.MeshStandardMaterial({color:0x887762,roughness:.94});
 const brick=new THREE.MeshStandardMaterial({color:0x855136,roughness:.96});
 const plaster=new THREE.MeshStandardMaterial({color:0xa98b61,roughness:.4});
 const lion=new THREE.MeshStandardMaterial({color:0xb28d61,roughness:.87});
 const dark=new THREE.MeshStandardMaterial({color:0x43352a,roughness:1});
 const B=(...args)=>makeBox(group,...args);
 function S(x,y,z,sx,sy,sz,mat){
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
 }
 buildPath(group,ascentPath,stone,plaster,{mirror:true});
 const terraceZ=(lionTerrace.minZ+lionTerrace.maxZ)/2;
 B(24,6,18,0,49,terraceZ,brick);
 B(24,.25,18,0,51.875,terraceZ,stone);
 // Anchors extend into cliff instead of leaving a detached platform.
 B(21,3,13,0,48,-57,brick);
 for(const s of [-1,1]){
  const x=s*6;
  S(x,53.4,-69,2.3,1.4,3.4,lion);
  for(let i=0;i<4;i++)S(x-1.35+i*.9,52.75,-71.5,.48,.65,1,lion);
  S(x,56,-64,2.2,4,2.5,lion);
  S(s*4.7,58.5,-64,2.7,3,2.5,lion);
  S(s*3.4,66,-66,1,1.4,.85,lion);
  S(s*1.6,64,-68.3,.55,.4,.25,dark);
  S(s*1.05,62.4,-68.3,1.1,.8,.8,lion);
 }
 S(0,62,-64,6.5,3.3,3.3,lion);
 S(0,64,-66,5.1,5,2.8,brick);
 S(0,64,-67.5,3.8,3.6,2.3,lion);
 S(0,63,-70,.9,.55,.4,dark);
 S(0,61,-69,1.9,.9,.45,dark);
 enableAscent();return {model:group};
}
