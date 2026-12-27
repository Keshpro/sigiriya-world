// Pure movement helpers. World units are metres.
export const WALK_SPEED=2.5;
export const RUN_SPEED=5.8;
export const JUMP_SPEED=5.1;
export const GRAVITY=15.5;
const WORLD_EDGE=975;
const MAX_STEP=.44;
const MAX_DROP=.60;

export function moveOnTerrain(x,z,dx,dz,{height,blocked}){
 const startX=x,startZ=z;
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
 let ground=height(x,z);
 const canMove=(nx,nz)=>{
  if(Math.abs(nx)>WORLD_EDGE||Math.abs(nz)>WORLD_EDGE||blocked(nx,nz,.36))return false;
  const h=height(nx,nz),difference=h-ground;
  if(!Number.isFinite(h)||difference>MAX_STEP||difference< -MAX_DROP)return false;
  x=nx;z=nz;ground=h;return true;
 };
 for(let i=0;i<count;i++){
  const sx=dx/count,sz=dz/count;
  if(canMove(x+sx,z+sz))continue;
  if(Math.abs(sx)>.00001)canMove(x+sx,z);
  if(Math.abs(sz)>.00001)canMove(x,z+sz);
 }
 return {x,z,ground,distance:Math.hypot(x-startX,z-startZ)};
}

export function stepJump(offset,velocity,dt,request){
 if(request&&offset<=0&&velocity<=0){offset=0;velocity=JUMP_SPEED;}
 if(offset>0||velocity>0){
  offset+=velocity*dt-.5*GRAVITY*dt*dt;
  velocity-=GRAVITY*dt;
  if(offset<=0){offset=0;velocity=0;}
 }
 return {offset,velocity,grounded:offset===0&&velocity===0};
}

export function inputDirection(yaw,forward,side){
 const n=Math.hypot(forward,side);
 if(n===0)return {x:0,z:0};
 return {x:(Math.sin(yaw)*forward-Math.cos(yaw)*side)/n,z:(Math.cos(yaw)*forward+Math.sin(yaw)*side)/n};
}
