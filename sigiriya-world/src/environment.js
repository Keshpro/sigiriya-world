import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {getTerrainHeight,isGardenArea} from './terrain.js';
import {isVillageArea} from './villageLayout.js';

// Lower these on slower computers / phones.
const TREE_COUNT=1700, PALM_COUNT=170, GRASS_COUNT=30000, BUSH_COUNT=900, ROCK_COUNT=260;
const CHUNK=300; // metres; instances are grouped so off-screen areas are culled

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const {lerp,smoothstep,clamp}=THREE.MathUtils;
const wind={value:0};

function seededRandom(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
// smooth value noise, 0..1
function hash(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);}
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
 return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v);
}
const fbm=(x,y)=>noise(x,y)*.55+noise(x*2.7,y*2.7)*.3+noise(x*7.1,y*7.1)*.15;

function canvasTexture(w,h,draw,color=true){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;return t;
}
function grainTexture(base,spread,dots,seed){
 const rand=seededRandom(seed);
 const t=canvasTexture(512,512,(g,s)=>{
  g.fillStyle=`rgb(${base},${base},${base})`;g.fillRect(0,0,s,s);
  for(let i=0;i<dots;i++){
   const v=base+(rand()-.5)*spread|0,x=rand()*s,y=rand()*s,r=.5+rand()*rand()*4;
   g.fillStyle=`rgb(${v},${v},${v-5})`;
   // draw wrapped copies so the tile has no seams
   for(const dx of [-s,0,s])for(const dy of [-s,0,s]){g.beginPath();g.ellipse(x+dx,y+dy,r,r*.65,v,0,7);g.fill();}
  }
 });
 t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function leafTexture(){
 const rand=seededRandom(811),colors=['#8fa84a','#6f8c35','#557429','#7d9a3e','#a3b556','#48662a'];
 return canvasTexture(256,256,g=>{
  g.strokeStyle='#4d3b28';g.lineWidth=2.5;
  for(let i=0;i<9;i++){g.beginPath();g.moveTo(128,128);g.lineTo(128+(rand()-.5)*190,128+(rand()-.5)*190);g.stroke();}
  for(let i=0;i<170;i++){
   const a=rand()*7,r=Math.sqrt(rand())*108,w=5+rand()*5,h=10+rand()*9;
   g.save();g.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);g.rotate(rand()*7);
   g.fillStyle=colors[rand()*colors.length|0];
   g.beginPath();g.moveTo(0,-h);g.quadraticCurveTo(w*1.3,0,0,h);g.quadraticCurveTo(-w*1.3,0,0,-h);g.fill();
   g.strokeStyle='rgba(225,235,160,.45)';g.lineWidth=.7;g.beginPath();g.moveTo(0,-h);g.lineTo(0,h);g.stroke();
   g.restore();
  }
 });
}
function frondTexture(){
 const rand=seededRandom(93);
 return canvasTexture(256,512,(g,w,h)=>{
  for(let y=12;y<h-20;y+=11)for(const s of [-1,1]){
   const len=(w/2-6)*Math.sin((y/h*.82+.12)*Math.PI);
   g.fillStyle=['#6d8a2c','#81992f','#587824','#97a83c'][rand()*4|0];
   g.beginPath();g.moveTo(w/2,y);g.quadraticCurveTo(w/2+s*len*.6,y-16,w/2+s*len,y-34-rand()*8);
   g.quadraticCurveTo(w/2+s*len*.5,y+2,w/2,y+9);g.fill();
  }
  g.fillStyle='#a49a4c';g.fillRect(w/2-3,0,6,h);
 });
}

// Gentle sway; stronger higher up the model.
function sway(material,strength,height){
 material.onBeforeCompile=shader=>{
  shader.uniforms.uWind=wind;
  shader.vertexShader='uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
   float ph=instanceMatrix[3].x*.11+instanceMatrix[3].z*.07;
  #else
   float ph=0.;
  #endif
  float k=clamp(position.y/${height.toFixed(1)},0.,1.);
  transformed.x+=(sin(uWind*1.4+ph)+.35*sin(uWind*3.7+ph*2.+position.z))*${strength.toFixed(3)}*k*k;
  transformed.z+=cos(uWind*1.1+ph+position.x)*${(strength*.6).toFixed(3)}*k*k;`);
 };
 material.customProgramCacheKey=()=>'sway'+strength+'-'+height;
 return material;
}
function foliage(map,strength,height){
 const material=sway(new THREE.MeshStandardMaterial({map,alphaTest:.45,side:THREE.DoubleSide,roughness:.85,
  emissive:0x26330f,emissiveMap:map,emissiveIntensity:.55}),strength,height); // fake light through leaves
 const depth=sway(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,alphaTest:.45}),strength,height);
 return {material,depth};
}

// ---------- tree prototypes (instanced many times) ----------
function limb(a,b,r0,r1){
 const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r1,r0,d.length(),7,1,true);
 g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));
 g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);return g;
}
// Broadleaf tree, about 12 m tall. Three shapes: round, spreading, tall.
function broadleaf(seed,spread,height,cardCount){
 const r=seededRandom(seed),wood=[],leaves=[],clusters=[];
 const fork=V((r()-.5)*.5,height*.38,(r()-.5)*.5);
 wood.push(limb(V(0,-.3,0),fork,.52,.3));
 for(let i=0;i<5;i++){ // buttress roots
  const a=i*1.26+r();wood.push(limb(V(Math.cos(a)*.95,-.2,Math.sin(a)*.95),V(0,1.2,0),.14,.2));
 }
 for(let i=0;i<7;i++){
  const a=i*2.4+r(),reach=i===6?.3:spread*(.55+r()*.45);
  const end=V(Math.cos(a)*reach,height*(i===6?.95:.6+r()*.27),Math.sin(a)*reach);
  const mid=fork.clone().lerp(end,.55);mid.y+=.6;
  wood.push(limb(fork,mid,.24,.13),limb(mid,end,.13,.04));
  clusters.push(end,mid.clone().lerp(end,.45).add(V((r()-.5)*2,1,(r()-.5)*2)));
 }
 const dummy=new THREE.Object3D(),centre=V(0,height*.7,0);
 for(let i=0;i<cardCount;i++){
  const c=clusters[i%clusters.length];
  dummy.position.set(c.x+(r()-.5)*2.6,c.y+(r()-.4)*1.8,c.z+(r()-.5)*2.6);
  dummy.rotation.set((r()-.5)*2.2,r()*7,(r()-.5)*1.2);
  dummy.scale.setScalar(1.7+r()*1.1);dummy.updateMatrix();
  const g=new THREE.PlaneGeometry(1,1).applyMatrix4(dummy.matrix);
  // normals point out from the crown so it shades as one soft volume
  const p=g.attributes.position,n=g.attributes.normal;
  for(let k=0;k<p.count;k++){const d=V(p.getX(k),p.getY(k),p.getZ(k)).sub(centre).normalize();d.y+=.35;d.normalize();n.setXYZ(k,d.x,d.y,d.z);}
  leaves.push(g);
 }
 return {wood:mergeGeometries(wood),leaves:mergeGeometries(leaves)};
}
// Coconut palm with a leaning, ringed trunk and drooping fronds.
function palm(seed){
 const r=seededRandom(seed),lean=1+r()*2.2,H=11;
 const curve=new THREE.CatmullRomCurve3([V(0,-.3,0),V(lean*.2,H*.35,0),V(lean*.6,H*.7,0),V(lean,H,0)]);
 const trunk=new THREE.TubeGeometry(curve,40,.24,9,false),p=trunk.attributes.position;
 for(let i=0;i<p.count;i++){
  const ring=Math.floor(i/10),c=curve.getPointAt(ring/40),k=(ring%2?1.08:.94)*(1+.6*Math.max(0,1-ring/7));
  p.setXYZ(i,c.x+(p.getX(i)-c.x)*k,c.y+(p.getY(i)-c.y)*k,c.z+(p.getZ(i)-c.z)*k);
 }
 trunk.computeVertexNormals();
 const wood=[trunk],leaves=[],top=V(lean,H,0);
 for(let f=0;f<15;f++){
  const a=f*2.4+r()*.4,rise=1.6-(f/15)*2.2,len=4.2+r()*1.3;
  const g=new THREE.PlaneGeometry(1.7,len,2,9),q=g.attributes.position;
  for(let i=0;i<q.count;i++){
   const x=q.getX(i),t=q.getY(i)/len+.5,out=t*len*.9,y=rise*t*len*.55-t*t*len*.48-Math.abs(x)*.35;
   q.setXYZ(i,top.x+Math.cos(a)*out-Math.sin(a)*x,top.y+y,top.z+Math.sin(a)*out+Math.cos(a)*x);
  }
  g.computeVertexNormals();leaves.push(g);
 }
 for(let i=0;i<6;i++){const a=i*1.05;wood.push(new THREE.SphereGeometry(.22,9,7).translate(top.x+Math.cos(a)*.3,top.y-.35,top.z+Math.sin(a)*.3));}
 return {wood:mergeGeometries(wood),leaves:mergeGeometries(leaves)};
}
function grassGeometry(){
 const rand=seededRandom(722),p=[],col=[],idx=[];
 for(let i=0;i<6;i++){
  const a=rand()*7,r=rand()*.28,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.3+rand()*.5,w=.018+rand()*.018;
  const sx=Math.cos(a+1.57)*w,sz=Math.sin(a+1.57)*w,bx=Math.cos(a)*h*.4,bz=Math.sin(a)*h*.4,b=p.length/3;
  p.push(x-sx,0,z-sz, x+sx,0,z+sz, x-sx*.6+bx*.35,h*.6,z-sz*.6+bz*.35, x+sx*.6+bx*.35,h*.6,z+sz*.6+bz*.35, x+bx,h,z+bz);
  col.push(.7,.7,.7,.7,.7,.7,.95,.85,.85,.85,.85,.85,1.25,1.2,.95);
  // both windings, so both faces keep the upward normal
  idx.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4, b,b+2,b+1,b+1,b+2,b+3,b+2,b+4,b+3);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 g.setIndex(idx);
 // upward normals: blades light like the ground instead of flickering dark
 g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));
 return g;
}
function rockGeometry(){
 const raw=new THREE.IcosahedronGeometry(1,6);raw.deleteAttribute('normal');raw.deleteAttribute('uv');
 const g=mergeVertices(raw),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const k=.68+fbm(x*1.6+y*.9+5,z*1.6-y*.7+9)*.65;
  p.setXYZ(i,x*k,y*k*.7,z*k);
 }
 g.computeVertexNormals();
 const uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i)+p.getY(i)*.5,p.getZ(i)+p.getY(i)*.5);
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;
}

// ---------- placement ----------
function clearOfSite(x,z,pad){
 return Math.hypot(x,z)>160&&!isGardenArea(x,z,pad)&&!isVillageArea(x,z,pad);
}
// Place instances, split into map chunks.
function scatter(root,items,geometry,material,{cast=false,depth}={}){
 const chunks=new Map(),dummy=new THREE.Object3D();
 for(const it of items){
  const key=Math.floor(it.x/CHUNK)+','+Math.floor(it.z/CHUNK);
  if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(it);
 }
 for(const list of chunks.values()){
  const mesh=new THREE.InstancedMesh(geometry,material,list.length);
  list.forEach((it,i)=>{
   dummy.position.set(it.x,it.y,it.z);dummy.rotation.set(0,it.r,0);dummy.scale.set(it.s,it.s*it.h,it.s);
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   if(it.color)mesh.setColorAt(i,it.color);
  });
  mesh.castShadow=cast;mesh.receiveShadow=true;if(depth)mesh.customDepthMaterial=depth;
  mesh.computeBoundingSphere();root.add(mesh);
 }
}

// ---------- sky and far mountains ----------
function makeSky(){
 const material=new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uWind:wind},
  vertexShader:`varying vec3 vDir;void main(){vDir=position;
   vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`uniform float uWind;varying vec3 vDir;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.1;a*=.5;}return v;}
   void main(){vec3 d=normalize(vDir);float y=max(d.y,0.);
    vec3 c=mix(vec3(.66,.75,.8),vec3(.13,.33,.62),pow(y,.55));
    float cl=smoothstep(.48,.78,fbm(d.xz/(y+.18)*1.7+uWind*.006));
    c=mix(c,vec3(.93,.91,.86),cl*smoothstep(.02,.2,y)*.9);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 });
 const sky=new THREE.Mesh(new THREE.SphereGeometry(10,32,20),material);
 sky.name='Sky';sky.frustumCulled=false;sky.renderOrder=-10;
 // Shader needs no per-frame call: it updates the shared wind clock itself.
 sky.onBeforeRender=()=>{wind.value=performance.now()/1000;};
 return sky;
}
function ridge(radius,height,color,seed){
 const N=240,p=[],idx=[];
 for(let i=0;i<=N;i++){
  const a=i/N*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
  const h=12+Math.pow(fbm(c*3+seed,s*3+seed),2.2)*height*2;
  p.push(c*radius,-30,s*radius,c*radius,h,s*radius);
  if(i<N){const b=i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);
 return new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,fog:false}));
}

export function createEnvironment(scene){
 const random=seededRandom(2026);
 const root=new THREE.Group();root.name='Environment V3';scene.add(root);
 root.add(makeSky(),ridge(1420,170,0x8ea6b8,3.1),ridge(1180,90,0x6d8a8c,11.7));

 // Terrain: same height function as gameplay, with patchy grass and red laterite soil.
 const geometry=new THREE.PlaneGeometry(2000,2000,320,320);geometry.rotateX(-Math.PI/2);
 const position=geometry.attributes.position,colors=[],color=new THREE.Color();
 const grass=new THREE.Color(0x6f8638),dark=new THREE.Color(0x3f5a24),dry=new THREE.Color(0xa59450),
  soil=new THREE.Color(0xa9663c),sand=new THREE.Color(0xbd9566);
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),z=position.getZ(i);
  position.setY(i,getTerrainHeight(x,z));
  color.copy(grass).lerp(dark,smoothstep(fbm(x*.022,z*.022),.35,.7));
  color.lerp(dry,smoothstep(fbm(x*.009+31,z*.009),.52,.72)*.8);
  color.lerp(soil,smoothstep(fbm(x*.035,z*.035+57),.6,.76));
  if(isGardenArea(x,z))color.lerp(sand,.55+noise(x*.12,z*.12)*.3);
  if(isVillageArea(x,z))color.lerp(soil,.45+noise(x*.1,z*.1)*.35);
  colors.push(color.r,color.g,color.b);
 }
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 const map=grainTexture(212,90,14000,451),bump=grainTexture(128,190,9000,77);
 bump.colorSpace=THREE.NoColorSpace;map.repeat.set(240,240);bump.repeat.set(310,310);
 const terrain=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,map,bumpMap:bump,bumpScale:1.4,roughness:.97}));
 terrain.name='Textured terrain';terrain.receiveShadow=true;root.add(terrain);

 function place(count,sampler,pad,make){
  const items=[];
  for(let guard=0;items.length<count&&guard<count*30;guard++){
   const [x,z]=sampler();
   if(!clearOfSite(x,z,pad))continue;
   items.push({x,z,y:getTerrainHeight(x,z),r:random()*6.28,h:1,...make(x,z)});
  }
  return items;
 }
 const tint=(h,s,l)=>new THREE.Color().setHSL(h+random()*.07,s,l+random()*.14);
 const area=(w,d)=>()=>[(random()-.5)*w,(random()-.5)*d];

 // Forest: three broadleaf shapes, growing in natural groves.
 const bark=new THREE.MeshStandardMaterial({color:0x7a654f,map:grainTexture(190,120,7000,12),bumpMap:bump,bumpScale:2,roughness:1});
 const leaf=foliage(leafTexture(),.28,12);
 const forest=place(TREE_COUNT,()=>{
  const span=random()<.65?1150:1850;let p;
  do p=area(span,span)();while(noise(p[0]*.012+4,p[1]*.012)<.34&&random()<.85);
  return p;
 },12,()=>({s:.65+random()*.75,h:.85+random()*.35,color:tint(.17,.35,.62),kind:random()*3|0}));
 [[11,5.2,11.5,85],[29,7,10.5,95],[47,3.8,14,75]].forEach(([seed,w,h,n],k)=>{
  const tree=broadleaf(seed,w,h,n),list=forest.filter(t=>t.kind===k);
  scatter(root,list.map(t=>({...t,color:null})),tree.wood,bark,{cast:true});
  scatter(root,list,tree.leaves,leaf.material,{cast:true,depth:leaf.depth});
 });

 // Coconut palms cluster around the village and along the garden edges.
 const palmBark=new THREE.MeshStandardMaterial({color:0x978a76,map:bark.map,roughness:1});
 const frond=foliage(frondTexture(),.45,13);
 const groveSample=()=>random()<.65?[-305+(random()-.5)*420,random()<.5?120+random()*130:-100-random()*80]:area(800,800)();
 const palms=place(PALM_COUNT,groveSample,4,()=>({s:.75+random()*.45,kind:random()*2|0}));
 [palm(5),palm(19)].forEach((model,k)=>{
  const list=palms.filter(t=>t.kind===k);
  scatter(root,list,model.wood,palmBark,{cast:true});
  scatter(root,list,model.leaves,frond.material,{cast:true,depth:frond.depth});
 });

 // Shrubs
 const shrubParts=[],r=seededRandom(64),dummy=new THREE.Object3D();
 for(let i=0;i<14;i++){
  dummy.position.set((r()-.5)*1.3,.35+r()*.7,(r()-.5)*1.3);dummy.rotation.set((r()-.5)*1.6,r()*7,(r()-.5));
  dummy.scale.setScalar(.8+r()*.6);dummy.updateMatrix();
  const g=new THREE.PlaneGeometry(1,1).applyMatrix4(dummy.matrix),n=g.attributes.normal;
  for(let k=0;k<n.count;k++)n.setXYZ(k,0,1,0);
  shrubParts.push(g);
 }
 const shrubLeaf=foliage(leaf.material.map,.08,2);
 scatter(root,place(BUSH_COUNT,area(1000,800),5,()=>({s:.6+random()*1.1,color:tint(.16,.4,.55)})),
  mergeGeometries(shrubParts),shrubLeaf.material,{depth:shrubLeaf.depth});

 // Weathered granite rocks, half buried
 const stone=new THREE.MeshStandardMaterial({color:0x8d8478,map:grainTexture(200,150,11000,33),bumpMap:bump,bumpScale:3,roughness:.95});
 scatter(root,place(ROCK_COUNT,area(900,900),8,()=>{const s=.4+Math.pow(random(),3)*3.6;return {s,h:.7+random()*.6};}),
  rockGeometry(),stone,{cast:true});

 // Grass in tufts, densest in the foreground
 const blade=sway(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),.12,.8);
 let tuft=[0,0],left=0;
 scatter(root,place(GRASS_COUNT,()=>{
  if(left--<=0){tuft=[(random()-.5)*1000-50,(random()-.5)*650];left=12;}
  return [tuft[0]+(random()-.5)*7,tuft[1]+(random()-.5)*7];
 },3,(x,z)=>({s:.6+random()*.9,color:new THREE.Color().setHSL(.19+noise(x*.02,z*.02)*.05+random()*.04,.48,.34+random()*.14,THREE.SRGBColorSpace)})),grassGeometry(),blade);

 console.log('Environment V3:',{trees:forest.length,palms:palms.length,grass:GRASS_COUNT});
 return {model:root};
}