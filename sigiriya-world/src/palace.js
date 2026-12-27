import * as THREE from 'three';
import {summitPath,summitBounds,enableSummit} from './terrain.js';
import {makeBox,buildPath} from './gateway.js';
export function createPalace(scene){
 const group=new THREE.Group();group.name='Summit Royal Palace';scene.add(group);
 const y=summitBounds.height;
 const brick=new THREE.MeshStandardMaterial({color:0x895438,roughness:.95});
 const stone=new THREE.MeshStandardMaterial({color:0x8e806b,roughness:.94});
 const plaster=new THREE.MeshStandardMaterial({color:0xc6ae86,roughness:.9});
 const wood=new THREE.MeshStandardMaterial({color:0x513624,roughness:.95});
 const roofMat=new THREE.MeshStandardMaterial({color:0x8c4329,roughness:.92});
 const gold=new THREE.MeshStandardMaterial({color:0xbc9142,roughness:.55,metalness:.35});
 const water=new THREE.MeshPhysicalMaterial({color:0x346c78,roughness:.2,transparent:true,opacity:.87});
 const B=(...a)=>makeBox(group,...a);
 buildPath(group,summitPath,stone,brick,{start:1});
 // These cross-bracing piers meet sampled rock surface below the summit bridge.
 for(const [x,top,bottom] of [[-65,155,149],[-50,154,134],[-38,150,141]]){
  B(3,top-bottom,3,x,(top+bottom)/2,0,stone);
 }
 // Foundation fills depressions on the model terrace, not floating at 180m.
 B(18,14.5,16,-20,y-7.25,0,stone);
 B(18,.15,16,-20,y-.075,0,plaster);
 // Audience hall, entrance on west.
 B(12,3.2,.6,-20,y+1.6,-7,brick);
 B(12,3.2,.6,-20,y+1.6,-1,brick);
 B(.6,3.2,6,-14,y+1.6,-4,brick);
 for(const x of [-25,-21,-17])for(const z of [-6.4,-1.6])B(.45,3.3,.45,x,y+1.65,z,wood);
 for(const s of [-1,1]){
  const roof=B(13,.25,3.7,-20,y+3.85,-4+s*1.7,roofMat);roof.rotation.x=s*.27;
 }
 B(13,.3,.35,-20,y+4.35,-4,roofMat);
 B(2,.45,2,-16,y+.225,-4,stone);
 B(1.2,.3,1,-16,y+.9,-4,gold);
 B(.22,1.5,1,-15.5,y+1.35,-4,gold);
 // Small royal bathing pool.
 B(8,.15,3.5,-20,y+.075,5,stone);
 for(const z of [3.45,6.55])B(8,.65,.4,-20,y+.325,z,brick);
 for(const x of [-23.8,-16.2])B(.4,.65,3.5,x,y+.325,5,brick);
 const pool=new THREE.Mesh(new THREE.PlaneGeometry(7.2,2.7),water);pool.rotation.x=-Math.PI/2;pool.position.set(-20,y+.42,5);group.add(pool);
 for(const z of [-7.8,7.8]) B(18,.7,.35,-20,y+.35,z,brick);
 B(.35,.7,16,-11.2,y+.35,0,brick);
 for(const z of [-5.5,5.5])B(.35,.7,5,-28.8,y+.35,z,brick);
 enableSummit();return {model:group};
}
