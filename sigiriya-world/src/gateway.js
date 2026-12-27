import * as THREE from 'three';
import {ascentPath, lionTerrace, enableAscent} from './terrain.js';

export function makeBox(group,w,h,d,x,y,z,material){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
 mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;
}

export function buildPath(group,path,stone,brick,{mirror=false,start=0,brackets=true}={}){
 for(let i=start;i<path.length-1;i++){
  const a=path[i],b=path[i+1],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const length=Math.hypot(dx,dy,dz),horizontal=Math.hypot(dx,dz);
  if(horizontal<.001)continue;
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,mz=(a.z+b.z)/2;
  // yaw + pitch witharai: slope eke deck eka paththakata ala wenne na
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan2(dy,horizontal),Math.atan2(dx,dz),0,'YXZ'));
  makeBox(group,6,.5,length+.3,mx,my-.25,mz,stone).quaternion.copy(q);
  makeBox(group,6,.35,6,a.x,a.y-.175,a.z,stone);
  const nx=dz/horizontal,nz=-dx/horizontal;
  makeBox(group,.35,mirror?1.65:.85,length+.15,mx+nx*2.9,my+(mirror?.75:.4),mz+nz*2.9,brick).quaternion.copy(q);
  if(brackets&&i%2===0&&my>5&&Math.hypot(mx,mz)>25){
   const radial=new THREE.Vector3(mx,0,mz).normalize();
   const support=makeBox(group,2.4,1.7,13,mx-radial.x*4,my-1.2,mz-radial.z*4,brick);
   support.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),radial);
  }
 }
}

// Seeded random: hama load ekakama eka wage penuma
function rng(seed){return()=>(seed=(seed*16807)%2147483647)/2147483647;}

// Canvas eken gadol / gal texture hadanawa (image files oni na)
function texture(base,{bricks=false,seed=7}={}){
 const r=rng(seed),c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d');
 const shade=(k)=>'#'+new THREE.Color(base).multiplyScalar(k).getHexString();
 g.fillStyle=shade(bricks?1.25:1);g.fillRect(0,0,512,512);
 if(bricks)for(let row=0;row<16;row++)for(let col=-1;col<8;col++){
  g.fillStyle=shade(.7+r()*.45);
  g.fillRect(col*64+(row%2)*32+2,row*32+2,60,28);
  if(col===-1)g.fillRect(510+(row%2)*32-62,row*32+2,60,28);
 }
 for(let i=0;i<9000;i++){
  g.fillStyle=r()<.5?'rgba(30,20,12,.22)':'rgba(235,215,180,.16)';
  const s=1+r()*4;g.fillRect(r()*512,r()*512,s,s);
 }
 // wessa wathura galapu kalu para
 for(let i=0;i<45;i++){g.fillStyle='rgba(35,28,20,.06)';g.fillRect(r()*512,0,4+r()*18,100+r()*412);}
 const t=new THREE.CanvasTexture(c);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 return t;
}
function material(color,opts={},roughness=.95){
 const map=texture(color,opts);
 return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.8,roughness});
}

// Texture eka size ekata anuwa tile wenna UV hadanawa
function boxUV(mesh,tile=4){
 const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry;
 const p=geo.attributes.position,uv=geo.attributes.uv;
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
  n.subVectors(c,b).cross(a.clone().sub(b));
  const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
  [a,b,c].forEach((v,j)=>{
   const [u,w]=ay>=ax&&ay>=az?[v.x,v.z]:ax>=az?[v.z,v.y]:[v.x,v.y];
   uv.setXY(i+j,u/tile,w/tile);
  });
 }
 mesh.geometry=geo;
}

// style: 'ancient' (Kashyapa kalaye sampurna sinha oluwa) | 'ruins' (ada thiyena paw deka)
export function createGateway(scene,{style='ancient',stairs=true}={}){
 const group=new THREE.Group();group.name='Lion Gateway and Mirror Wall';scene.add(group);
 const stone=material(0x8a7c68,{seed:11});
 const brick=material(0x8d4f34,{bricks:true,seed:23});
 const plaster=material(0xb8905c,{seed:31},.45);
 const lime=material(0xb09673,{seed:41});
 const dark=new THREE.MeshStandardMaterial({color:0x2b211a,roughness:1});
 const B=(...args)=>makeBox(group,...args);

 // Round block: round=1 nam gola, adu nam kotuwata lan. rough = gal wala ralu bawa
 function S(x,y,z,sx,sy,sz,mat,round=.8,rough=.09){
  const geo=new THREE.SphereGeometry(1,40,28),p=geo.attributes.position,v=new THREE.Vector3();
  const f=(t,s)=>Math.sign(t)*Math.abs(t)**round*s;
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);
   v.set(f(v.x,sx),f(v.y,sy),f(v.z,sz));
   const noise=Math.sin((v.x+x)*4.1+(v.y+y)*2.3)*Math.sin((v.y+y)*5.3+(v.z+z)*3.7)
    +.5*Math.sin((v.z+z)*11+(v.x+x)*7);
   v.multiplyScalar(1+noise*rough/Math.max(sx,sy,sz)*1.5);
   p.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
 }

 buildPath(group,ascentPath,stone,plaster,{mirror:true});

 const terraceZ=(lionTerrace.minZ+lionTerrace.maxZ)/2;
 B(24,6,18,0,49,terraceZ,brick);
 B(24,.25,18,0,51.875,terraceZ,stone);
 for(const y of [46.4,51.5])B(24.8,.45,18.8,0,y,terraceZ,stone); // cornice
 B(21,3,13,0,48,-57,brick);

 for(const s of [-1,1]){
  const x=s*6;
  S(x,53.5,-68.4,2.3,1.6,2.8,brick,.55);          // paw eke gadol core
  S(x,55.2,-66.5,1.9,2,1.8,brick,.55);            // kakula
  for(let i=-1;i<=1;i++){
   const tx=x+i*1.4;
   S(tx,53,-71,.68,.95,1.7,lime,.75,.06);          // angili
   S(tx,53.6,-72,.5,.55,.7,lime,.9,.04);           // knuckle
   const claw=new THREE.Mesh(new THREE.ConeGeometry(.3,1.2,12),stone);
   claw.position.set(tx,52.55,-72.8);claw.rotation.x=-Math.PI*.68;claw.castShadow=true;group.add(claw);
  }
  S(x+s*2.2,53,-68.6,.5,.7,1.1,lime,.8,.05);      // paththe niya (dewclaw)
  // paw wata gal bemma
  for(let k=0;k<4;k++)B(1.35,.55,1.1,x-2.1+k*1.4,52.27,-73.3,stone);
 }

 // Paw deka athara piyagata pela (penumata witharai, collision na)
 if(stairs)for(let i=0;i<9;i++){
  const z=-72+i*.75,h=(i+1)*.3;
  B(5.6,h,.75,0,52+h/2,z,stone);
  for(const s of [-1,1])B(.55,h+.7,.75,s*3.05,52+(h+.7)/2,z,brick);
 }

 if(style==='ancient'){
  for(const s of [-1,1]){
   S(s*5,58,-63.5,2.7,5.5,2.8,brick,.7);           // urahisa
   S(s*3.7,66.4,-65,1.1,1.5,.7,lime);              // kana
   S(s*1.8,64.5,-68.7,.75,.5,.45,dark,1,0);        // as
   S(s*1.8,65.2,-68.6,1.25,.45,.8,lime,.8,.04);    // bama
   S(s*1.2,62.3,-69.2,1.4,1,1.2,lime);             // muzzle
  }
  S(0,63.8,-63.5,5.4,5,3,brick,.75,.15);           // kesara
  for(let i=0;i<22;i++){                           // kesara ralu
   const a=-.6+i/21*(Math.PI+1.2);
   S(Math.cos(a)*4.9,63.8+Math.sin(a)*4.6,-65.6,.8,1.1,.9,i%2?brick:lime,.9,.12);
  }
  S(0,63.8,-66.4,3.5,3.4,2.6,lime,.8,.06);         // muhuna
  S(0,63.4,-69.2,.7,1.4,1,lime);                   // nahaya
  S(0,62.8,-70.2,.85,.45,.4,dark,.9,0);
  S(0,60.6,-68.2,2,1.1,1,dark,.7,0);               // ara kata
  S(0,59.3,-68,2.4,.6,1.6,lime,.7);                // yati hakka
  for(const x of [-1.4,-.7,.7,1.4]){
   const tooth=new THREE.Mesh(new THREE.ConeGeometry(.22,.8,10),plaster);
   tooth.position.set(x,61.2,-69.4);tooth.rotation.x=Math.PI;group.add(tooth);
  }
 }

 group.traverse(o=>{if(o.isMesh&&o.material.map)boxUV(o);});
 enableAscent();return {model:group};
}