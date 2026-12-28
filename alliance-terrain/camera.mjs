import {clamp,smooth} from './terrain-detail.mjs';
export class MapCamera{
 constructor(meta,height=()=>0){
  this.W=meta.width;this.D=meta.depth;this.maxY=meta.elevationMax+15;this.height=height;
  this.x=this.W*.5;this.z=this.D*.5;this.yTarget=Math.max(0,this.height(this.x,this.z));this.w=390;this.h=844;this.zoom=1;this.min=1;this.max=160;this.top=false;this.pitchOffset=0;
 }
 get f(){return this.h*.5/Math.tan(42*Math.PI/360)}
 get pitch(){
  if(this.top)return 90;
  const state=[this.x,this.z,this.y,this.zoom,this.pitchOffset,this.w,this.h];
  if(this._pitchState&&state.every((v,i)=>v===this._pitchState[i]))return this._pitchValue;
  let p=Math.min(89.5,84-37*smooth(.2,4.25,Math.log(this.zoom))+this.pitchOffset);
  const target=this.y;
  // A close camera must stay outside cliffs; raise its viewing angle when
  // the nominal eye would intersect higher ground behind the target.
  for(let k=0;k<5&&p<88;k++){
   const a=p*Math.PI/180,eyeY=target+this.distance*Math.sin(a),eyeZ=this.z+this.distance*Math.cos(a);
   if(eyeY-Math.max(0,this.height(this.x,eyeZ))>=Math.max(4,this.distance*.10))break;p=Math.min(89.5,p+9)
  }this._pitchState=state;this._pitchValue=p;return p
 }
 get sin(){return Math.sin(this.pitch*Math.PI/180)}
 get cos(){return Math.cos(this.pitch*Math.PI/180)}
 get fitDistance(){return Math.max(this.f*this.W/this.w*1.13,this.f*this.D/this.h*1.22)+this.D*.16+this.maxY*.7}
 get distance(){return this.fitDistance/this.zoom}
 get scale(){return this.f/this.distance}
 get y(){return this.yTarget}
 get eye(){return [this.x,this.y+this.distance*this.sin,this.z+this.distance*this.cos]}
 resize(w,h){this.w=Math.max(1,w);this.h=Math.max(1,h)}
 project(x,z,y=this.height(x,z)){
  const dx=x-this.x,dz=z-this.z,dy=y-this.y,d=this.distance-dy*this.sin-dz*this.cos;
  return [this.w/2+this.f*dx/Math.max(.001,d),this.h/2-this.f*(dy*this.cos-dz*this.sin)/Math.max(.001,d),d];
 }
 groundHit(px,py){
  const rx=(px-this.w/2)/this.f,ry=(this.h/2-py)/this.f;
  const vx=rx,vy=-this.sin+ry*this.cos,vz=-this.cos-ry*this.sin;
  if(vy>=-.025){const x=this.x+rx*this.distance,z=this.z+this.distance*4;return [x,z,Math.max(0,this.height(x,z))]}
  const [ex,ey,ez]=this.eye;
  const surface=t=>Math.max(0,this.height(ex+vx*t,ez+vz*t));
  // Ray march from the camera: use the *first* crossing even if a steep
  // cliff creates several intersections along the ray. A plane-only midpoint
  // bracket can choose the far face instead and make pinch jump over the ridge.
  const end=(ey+this.maxY+30)/-vy,rate=-vy+6*Math.hypot(vx,vz);
  let t=0,prev=0,gap=ey-surface(0);
  if(gap<=0)return [ex,ez,surface(0)];
  for(let k=0;k<128;k++){
   prev=t;t=Math.min(end,t+Math.max(.18,Math.min(this.distance*.16+15,gap/rate*.88)));
   gap=ey+vy*t-surface(t);
   if(gap<=0){let lo=prev,hi=t;
    for(let j=0;j<15;j++){const mid=(lo+hi)*.5;if(ey+vy*mid>surface(mid))lo=mid;else hi=mid}
    const h=(lo+hi)*.5;return [ex+vx*h,ez+vz*h,surface(h)]
   }if(t>=end)break
  }
  // If no intersection is found within the bounded march, use ground plane.
  const h=ey/-vy;return [ex+vx*h,ez+vz*h,Math.max(0,this.height(ex+vx*h,ez+vz*h))]
 }
 ground(px,py){return this.groundHit(px,py).slice(0,2)}
 bound(){this.x=clamp(this.x,0,this.W);this.z=clamp(this.z,0,this.D)}
 // Retain the hit's actual elevation as the target plane. Analytically align
 // that same world point with the desired screen pixel after camera pitch/distance
 // change, rather than chasing whatever new cliff face the post-zoom ray hits.
 anchor(hit,px,py){
  const [gx,gz,gy]=hit,rx=(px-this.w/2)/this.f,ry=(this.h/2-py)/this.f;
  this.yTarget=gy;
  for(let k=0;k<5;k++){
   let sn=this.sin,cs=this.cos,vy=-sn+ry*cs,vz=-cs-ry*sn;
   if(vy>=-.025)break;
   let t=this.distance*sn/-vy;this.x=gx-rx*t;this.z=gz-(this.distance*cs+vz*t);this.bound()
  }
 }
 fit(){this.x=this.W/2;this.z=this.D/2;this.yTarget=Math.max(0,this.height(this.x,this.z));this.zoom=1;this.top=false;this.pitchOffset=0}
 pan(dx,dy){const q=this.groundHit(this.w/2-dx,this.h/2-dy);this.x=q[0];this.z=q[1];this.yTarget=q[2];this.bound()}
 zoomAt(factor,px=this.w/2,py=this.h/2,priorX=px,priorY=py){
  const hit=this.groundHit(priorX,priorY);this.zoom=clamp(this.zoom*factor,this.min,this.max);
  if(!this.top)this.pitchOffset=Math.max(0,this.pitchOffset-4);
  this.anchor(hit,px,py);
  // A true perspective ray may be occluded after lowering the camera beside
  // a cliff. Raise its angle just enough to preserve the *visible* anchor,
  // not merely the mathematical screen position behind a ridge.
  if(!this.top)for(let k=0;k<8&&this.pitch<89;k++){
    const actual=this.groundHit(px,py);
    if(Math.hypot(actual[0]-hit[0],actual[1]-hit[1])<Math.max(.75,this.distance*.0015))break;
    this.pitchOffset+=6;this.anchor(hit,px,py)
  }
 }
 choosePitch(){this.top=!this.top}
 visibleBox(x,z,x2,z2,h0,h1){
  let px0=Infinity,py0=Infinity,px1=-Infinity,py1=-Infinity,near=0,far=0;
  for(let a of [x,x2])for(let b of [z,z2])for(let c of [h0,h1]){
   let p=this.project(a,b,c);if(p[2]<.5){near++;continue}far++;
   px0=Math.min(px0,p[0]);px1=Math.max(px1,p[0]);py0=Math.min(py0,p[1]);py1=Math.max(py1,p[1]);
  }
  if(!far)return false;
  if(near)return true;return px1>=-40&&px0<=this.w+40&&py1>=-40&&py0<=this.h+40;
 }
}
// Dedicated overhead camera for genuine tiled raster levels. Its transform is
// never a stretched screenshot of the 3D camera.
export class TileCamera{
 constructor(meta){this.W=meta.width;this.D=meta.depth;this.w=390;this.h=844;this.max=160;this.zoom=1;this.x=this.W/2;this.z=this.D/2;this.top=false}
 get fitScale(){return Math.min(this.w/(this.W*1.09),this.h/(this.D*1.09))}
 get scale(){return this.fitScale*this.zoom}
 get squeeze(){return this.top?1:1-.234*smooth(2,18,this.zoom)}
 resize(w,h){this.w=Math.max(1,w);this.h=Math.max(1,h)}
 ground(px,py){return [this.x+(px-this.w/2)/this.scale,this.z+(py-this.h/2)/(this.scale*this.squeeze)]}
 project(x,z){return [this.w/2+(x-this.x)*this.scale,this.h/2+(z-this.z)*this.scale*this.squeeze]}
 fit(){this.x=this.W/2;this.z=this.D/2;this.zoom=1}
 bound(){this.x=clamp(this.x,0,this.W);this.z=clamp(this.z,0,this.D)}
 pan(dx,dy){this.x-=dx/this.scale;this.z-=dy/(this.scale*this.squeeze);this.bound()}
 zoomAt(factor,px=this.w/2,py=this.h/2,priorX=px,priorY=py){
  const [gx,gz]=this.ground(priorX,priorY);this.zoom=clamp(this.zoom*factor,1,this.max);this.x=gx-(px-this.w/2)/this.scale;this.z=gz-(py-this.h/2)/(this.scale*this.squeeze);this.bound()
 }
 choosePitch(){this.top=!this.top}
 bounds(){return [...this.ground(0,0),...this.ground(this.w,this.h)]}
}
export function tileLevel(cam,dpr,tileSize,levels){
 let density=cam.scale*dpr;
 // choose a genuinely new raster LOD when projection uses more than 90% of current texels
 let n=0;while(n<levels.length-1&&density>tileSize*levels[n].nx/cam.W*1.25)n++;
 return n;
}
