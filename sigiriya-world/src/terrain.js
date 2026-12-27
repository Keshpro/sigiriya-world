import * as THREE from 'three';
import {villageBounds,villageObstacles} from './villageLayout.js';

export const gardenBounds={minX:-450,maxX:-120,minZ:-85,maxZ:85};
export const pools=[{x:-245,z:-36,w:64,d:38},{x:-245,z:36,w:64,d:38},{x:-335,z:-36,w:64,d:38},{x:-335,z:36,w:64,d:38}];
export const walls=[{x:-285,z:-79,w:300,d:2},{x:-285,z:79,w:300,d:2},{x:-435,z:-45,w:2,d:68},{x:-435,z:45,w:2,d:68}];
export const boulderLocations=[{x:-195,z:-19,r:8,h:16},{x:-193,z:22,r:10,h:19},{x:-173,z:-23,r:9,h:14},{x:-171,z:27,r:8,h:15},{x:-150,z:-22,r:7,h:13},{x:-150,z:25,r:10,h:17},{x:-179,z:-65,r:5,h:7},{x:-157,z:-65,r:5,h:7},{x:-168,z:-73,r:7,h:6},{x:-184,z:-9,r:3,h:9},{x:-184,z:9,r:3,h:10}];
export const ascentPath=[{"x":-116,"y":2.4,"z":0},{"x":-102.63,"y":2.4,"z":0.0},{"x":-102.42,"y":4.27,"z":-8.96},{"x":-100.88,"y":6.13,"z":-17.79},{"x":-98.07,"y":8.0,"z":-26.28},{"x":-93.56,"y":11.0,"z":-34.05},{"x":-87.97,"y":14.0,"z":-41.02},{"x":-80.89,"y":17.0,"z":-46.7},{"x":-72.07,"y":19.67,"z":-50.46},{"x":-64.17,"y":22.33,"z":-53.85},{"x":-57.89,"y":25.0,"z":-57.89},{"x":-50.28,"y":28.0,"z":-59.92},{"x":-43.09,"y":31.0,"z":-61.53},{"x":-35.56,"y":34.0,"z":-61.6},{"x":-27.44,"y":37.0,"z":-58.85},{"x":-18,"y":45,"z":-71},{"x":-12,"y":52,"z":-79},{"x":-6,"y":52,"z":-81},{"x":0,"y":52,"z":-77},{"x":0,"y":52,"z":-69}];
export const summitPath=[{"x":0,"y":52,"z":-69},{"x":0,"y":52,"z":-77},{"x":0,"y":52,"z":-81},{"x":12,"y":56,"z":-81},{"x":18,"y":60,"z":-79},{"x":18.51,"y":63.0,"z":-69.08},{"x":24.85,"y":66.0,"z":-68.28},{"x":31.32,"y":69.0,"z":-67.18},{"x":37.8,"y":72.0,"z":-65.48},{"x":44.79,"y":75.33,"z":-63.97},{"x":50.78,"y":78.67,"z":-60.52},{"x":56.1,"y":82.0,"z":-56.1},{"x":61.31,"y":85.33,"z":-51.45},{"x":67.84,"y":88.67,"z":-47.5},{"x":73.71,"y":92.0,"z":-42.56},{"x":75.92,"y":95.33,"z":-35.4},{"x":78.2,"y":98.67,"z":-28.46},{"x":82.84,"y":102.0,"z":-22.2},{"x":91.06,"y":105.33,"z":-16.06},{"x":91.27,"y":108.67,"z":-7.99},{"x":93.79,"y":112.0,"z":-0.0},{"x":92.32,"y":115.33,"z":8.08},{"x":89.32,"y":118.67,"z":15.75},{"x":82.98,"y":122.0,"z":22.24},{"x":74.39,"y":124.67,"z":27.07},{"x":69.56,"y":127.33,"z":32.44},{"x":64.15,"y":130.0,"z":37.03},{"x":59.03,"y":132.0,"z":41.33},{"x":52.79,"y":134.0,"z":44.3},{"x":46.82,"y":136.0,"z":46.82},{"x":41.96,"y":138.0,"z":50.01},{"x":36.59,"y":140.0,"z":52.25},{"x":31.18,"y":142.0,"z":54.0},{"x":25.92,"y":143.67,"z":55.59},{"x":20.43,"y":145.33,"z":56.13},{"x":14.7,"y":147.0,"z":54.85},{"x":9.63,"y":147.33,"z":54.64},{"x":4.73,"y":147.67,"z":54.06},{"x":0.0,"y":148.0,"z":54.12},{"x":-4.74,"y":148.11,"z":54.22},{"x":-9.49,"y":148.22,"z":53.79},{"x":-14.07,"y":148.33,"z":52.52},{"x":-18.57,"y":148.44,"z":51.02},{"x":-23.26,"y":148.56,"z":49.87},{"x":-27.88,"y":148.67,"z":48.28},{"x":-32.56,"y":148.78,"z":46.5},{"x":-37.49,"y":148.89,"z":44.68},{"x":-42.36,"y":149.0,"z":42.36},{"x":-47.46,"y":149.11,"z":39.82},{"x":-51.92,"y":149.22,"z":36.35},{"x":-55.81,"y":149.33,"z":32.22},{"x":-59.94,"y":149.44,"z":27.95},{"x":-66.49,"y":149.56,"z":24.2},{"x":-73.98,"y":149.67,"z":19.82},{"x":-74.62,"y":149.78,"z":13.16},{"x":-76.76,"y":149.89,"z":6.72},{"x":-71.47,"y":150.0,"z":0.0},{"x":-65,"y":155,"z":0},{"x":-50,"y":154,"z":0},{"x":-38,"y":150,"z":0},{"x":-29,"y":150,"z":0},{"x":-25,"y":150,"z":0}];
export const lionTerrace={minX:-12,maxX:12,minZ:-77,maxZ:-59,height:52};
export const summitBounds={minX:-29,maxX:-11,minZ:-8,maxZ:8,height:150};
export const palaceObstacles=[
 {x:-20,z:-7,w:12,d:.6},{x:-20,z:-1,w:12,d:.6},{x:-14,z:-4,w:.6,d:6},
 {x:-16,z:-4,w:2,d:2},{x:-20,z:5,w:8,d:3.5}
];
export const discoveryLocations={mirror:{x:-98.07,z:-26.28},lion:{x:0,z:-69},palace:{x:-12,z:0}};
let ascentEnabled=false,summitEnabled=false;
export function enableAscent(){ascentEnabled=true}
export function enableSummit(){summitEnabled=true}
function inside(r,x,z,p=0){return x>=r.minX-p&&x<=r.maxX+p&&z>=r.minZ-p&&z<=r.maxZ+p}
export function isGardenArea(x,z,p=0){return inside(gardenBounds,x,z,p)}
function rect(o,x,z,p=.4){return Math.abs(x-o.x)<o.w/2+p&&Math.abs(z-o.z)<o.d/2+p}
function pathSurface(x,z){
 let best={distance:Infinity,height:0};
 for(const path of summitEnabled?[ascentPath,summitPath]:[ascentPath]){
  for(let i=0;i<path.length-1;i++){
   const a=path[i],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z;
   const t=THREE.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
   const d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
   if(d<best.distance) best={distance:d,height:THREE.MathUtils.lerp(a.y,b.y,t)};
  }
 }
 return best;
}
function baseHeight(x,z){
 const dist=Math.hypot(x,z);
 const hills=Math.sin(x*.008)*Math.cos(z*.006)*12+Math.sin(x*.025+z*.015)*4+Math.cos(z*.04)*1.5;
 const dx=Math.max(gardenBounds.minX-x,x-gardenBounds.maxX,0);
 const dz=Math.max(gardenBounds.minZ-z,z-gardenBounds.maxZ,0);
 const stairs=THREE.MathUtils.clamp((x+142)/24,0,1)*2.4*(1-THREE.MathUtils.smoothstep(Math.abs(z),5,9))*(1-THREE.MathUtils.smoothstep(x,-115,-105));
 const vx=Math.max(villageBounds.minX-x,x-villageBounds.maxX,0);
 const vz=Math.max(villageBounds.minZ-z,z-villageBounds.maxZ,0);
 const villageBlend=THREE.MathUtils.smoothstep(Math.hypot(vx,vz),0,24);
 return hills*THREE.MathUtils.smoothstep(dist,130,250)*THREE.MathUtils.smoothstep(Math.hypot(dx,dz),0,35)*villageBlend+stairs;
}
export function getTerrainHeight(x,z){
 if(summitEnabled&&inside(summitBounds,x,z))return summitBounds.height;
 if(ascentEnabled){
  if(inside(lionTerrace,x,z))return lionTerrace.height;
  const p=pathSurface(x,z);
  if(p.distance<=3.1)return p.height;
 }
 return baseHeight(x,z);
}
export function isBlocked(x,z,padding=.4){
 if(summitEnabled&&inside(summitBounds,x,z,-.4))return palaceObstacles.some(o=>rect(o,x,z,padding));
 if(ascentEnabled){
  if(inside(lionTerrace,x,z,-.4)){
   return [-1,1].some(s=>rect({x:s*6,z:-68,w:4.5,d:10},x,z,padding));
  }
  const p=pathSurface(x,z);
  if(p.distance<2.6)return false;
  if(p.distance<5.5&&p.height>3.5)return true;
  if(inside(lionTerrace,x,z,2)||(summitEnabled&&inside(summitBounds,x,z,3)))return true;
 }
 if(Math.hypot(x,z)<115)return true;
 if([...pools,...walls,...villageObstacles].some(o=>rect(o,x,z,padding)))return true;
 return boulderLocations.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+padding);
}
