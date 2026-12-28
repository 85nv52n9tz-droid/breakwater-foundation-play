import * as T from '../three.module.js';
const radiusHome=82,radiusTrail=28,radiusTarget=76;
export function createScoutFog(home,target,secondTarget=null){
 const cloudURL=new URL('fog-cloud.png?v=opaque-v14',import.meta.url),image=typeof Image!=='undefined'?new Image():null;if(image)image.src=cloudURL.href;
 let cloudTexture=typeof document!=='undefined'?new T.TextureLoader().load(cloudURL.href):new T.Texture();cloudTexture.wrapS=cloudTexture.wrapT=T.RepeatWrapping;cloudTexture.colorSpace=T.NoColorSpace;
 let groundPoints=[],groundSite=null;let extraStates=[],extraMask=null,extraCtx=null,extraLast=-Infinity,extraSignature='';
 if(typeof document!=='undefined'){extraMask=document.createElement('canvas');extraMask.width=256;extraMask.height=440;extraCtx=extraMask.getContext('2d');extraCtx.fillStyle='#000';extraCtx.fillRect(0,0,256,440)}
 let extraTexture=extraMask?new T.CanvasTexture(extraMask):new T.Texture;extraTexture.colorSpace=T.NoColorSpace;extraTexture.flipY=false;
 let atlas=false;const uniforms={fogAtlas:{value:0},fogUtilityMask:{value:extraTexture},fogUtilityEnabled:{value:0},fogCloud:{value:cloudTexture},fogTime:{value:0},fogHome:{value:new T.Vector2(home.x,home.z)},fogTrail:{value:new T.Vector2(home.x,home.z)},fogTarget:{value:new T.Vector2(target.x,target.z)},fogHasTrail:{value:0},fogTargetRadius:{value:0},fogTrail2:{value:new T.Vector2(home.x,home.z)},fogTarget2:{value:new T.Vector2(secondTarget?.x??target.x,secondTarget?.z??target.z)},fogHasTrail2:{value:0},fogTargetRadius2:{value:0}};
 function apply(mat){
 if(!mat||mat.userData.scoutFog)return;mat.userData.scoutFog=true;let prior=mat.onBeforeCompile;
 mat.onBeforeCompile=function(shader,renderer){prior.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms);
 shader.vertexShader='varying vec2 vScoutWorld;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 vec4 fogP=vec4(transformed,1.0);
 #ifdef USE_INSTANCING
 fogP=instanceMatrix*fogP;
 #endif
 vScoutWorld=(modelMatrix*fogP).xz;`);
 shader.fragmentShader=`varying vec2 vScoutWorld;
 uniform vec2 fogHome,fogTrail,fogTarget,fogTrail2,fogTarget2;
 uniform float fogHasTrail,fogTargetRadius,fogHasTrail2,fogTargetRadius2,fogTime;uniform sampler2D fogCloud,fogUtilityMask;uniform float fogUtilityEnabled;uniform float fogAtlas;
 float trailDist(vec2 p,vec2 a,vec2 b){vec2 v=b-a;float t=clamp(dot(p-a,v)/max(dot(v,v),0.001),0.0,1.0);return length(p-a-t*v);}
 \n`+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
 float c1=texture2D(fogCloud,vScoutWorld*.009+vec2(fogTime*.001,0.0)).g;
 float c2=texture2D(fogCloud,vScoutWorld*.026+vec2(0.21,-fogTime*.0015)).g;
 float cloud=clamp(((c1*.68+c2*.32)-.05)*5.7,0.0,1.0);
 float edge=(cloud-.5)*8.0;
 float reveal=1.0-smoothstep(62.0,82.0,length(vScoutWorld-fogHome)+edge);
 reveal=max(reveal,fogHasTrail*(1.0-smoothstep(15.0,28.0,trailDist(vScoutWorld,fogHome,fogTrail)+edge)));
 if(fogTargetRadius>0.0)reveal=max(reveal,1.0-smoothstep(fogTargetRadius-15.0,fogTargetRadius,length(vScoutWorld-fogTarget)+edge));
 reveal=max(reveal,fogHasTrail2*(1.0-smoothstep(15.0,28.0,trailDist(vScoutWorld,fogHome,fogTrail2)+edge)));
 if(fogTargetRadius2>0.0)reveal=max(reveal,1.0-smoothstep(fogTargetRadius2-15.0,fogTargetRadius2,length(vScoutWorld-fogTarget2)+edge));
 if(fogUtilityEnabled>0.0)reveal=max(reveal,texture2D(fogUtilityMask,vec2(vScoutWorld.x/896.0,vScoutWorld.y/1536.0)).r);
 reveal=max(reveal,fogAtlas);
 gl_FragColor.rgb=mix(mix(vec3(.008,.014,.024),vec3(.028,.045,.070),cloud),gl_FragColor.rgb,reveal);
 #include <tonemapping_fragment>`);
 };mat.customProgramCacheKey=()=> 'multi-scout-fog-v24';mat.needsUpdate=true;
 }
 const radiusOf=s=>s?.phase==='revealed'?radiusTarget:s?.phase==='building'?36+40*(s.buildTime/5.8):0;
 function setUtilityStates(states){extraStates=Array.from(states??[]).filter(q=>q?.started);uniforms.fogUtilityEnabled.value=(extraStates.length||groundPoints.length)&&extraCtx?1:0}
 function renderUtilityMask(now){if(!extraCtx||now-extraLast<100)return;let signature=extraStates.map(q=>[q.target.id,Math.round(q.trail.x),Math.round(q.trail.z),q.phase,Math.floor(radiusOf(q))].join(':')).join('|')+'|ground:'+groundPoints.map(p=>p.map(Math.round).join(',')).join(';')+':'+!!groundSite;if(signature===extraSignature)return;extraLast=now;extraSignature=signature;
  let c=extraCtx,sx=256/896,sz=440/1536;c.setTransform(1,0,0,1,0,0);c.fillStyle='#000';c.fillRect(0,0,256,440);c.setTransform(sx,0,0,sz,0,0);c.globalCompositeOperation='lighten';c.lineCap='round';
  for(let q of extraStates){for(let [radius,color]of [[28,'#303030'],[23,'#707070'],[18,'#b0b0b0'],[15,'#fff']]){c.strokeStyle=color;c.lineWidth=radius*2;c.beginPath();c.moveTo(home.x,home.z);c.lineTo(q.trail.x,q.trail.z);c.stroke()}
   let r=radiusOf(q);if(r>0){let g=c.createRadialGradient(q.target.x,q.target.z,Math.max(0,r-15),q.target.x,q.target.z,r);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');c.fillStyle=g;c.beginPath();c.arc(q.target.x,q.target.z,r,0,Math.PI*2);c.fill()}
  }if(groundPoints.length){for(let [r,col] of [[25,'#303030'],[21,'#707070'],[17,'#b0b0b0'],[13,'#fff']]){c.strokeStyle=col;c.lineWidth=r*2;c.beginPath();c.moveTo(...groundPoints[0]);for(let p of groundPoints.slice(1))c.lineTo(...p);c.stroke()}if(groundSite){let g=c.createRadialGradient(groundSite.x,groundSite.z,30,groundSite.x,groundSite.z,48);g.addColorStop(0,'#fff');g.addColorStop(1,'#000');c.fillStyle=g;c.beginPath();c.arc(groundSite.x,groundSite.z,48,0,Math.PI*2);c.fill()}}c.globalCompositeOperation='source-over';extraTexture.needsUpdate=true
 }
 function update(s,now=0,other=null){renderUtilityMask(now);uniforms.fogTime.value=now/1000;uniforms.fogTrail.value.set(s.trail.x,s.trail.z);uniforms.fogHasTrail.value=s.started?1:0;uniforms.fogTargetRadius.value=radiusOf(s);uniforms.fogTrail2.value.set(other?.trail.x??home.x,other?.trail.z??home.z);uniforms.fogHasTrail2.value=other?.started?1:0;uniforms.fogTargetRadius2.value=radiusOf(other)}
 function visibleAt(s,x,z,other=null){if(atlas)return true;if(Math.hypot(x-home.x,z-home.z)<radiusHome)return true;function visible(q,tgt){if(!q||!tgt)return false;let radius=radiusOf(q);if(radius>0&&Math.hypot(x-tgt.x,z-tgt.z)<radius)return true;let vx=q.trail.x-home.x,vz=q.trail.z-home.z,t=Math.max(0,Math.min(1,((x-home.x)*vx+(z-home.z)*vz)/Math.max(.001,vx*vx+vz*vz)));return q.started&&Math.hypot(x-home.x-vx*t,z-home.z-vz*t)<radiusTrail}return visible(s,target)||visible(other,secondTarget)||extraStates.some(q=>visible(q,q.target))||groundPoints.some(p=>Math.hypot(x-p[0],z-p[1])<25)||!!groundSite&&Math.hypot(x-groundSite.x,z-groundSite.z)<48}


 // Opaque screen-space cloud deck above native terrain, so even terrain
 // silhouettes and off-route geometry cannot leak through unscouted space.
 // Organic feathered screen-space holes follow the actual world-projected
 // scout path, including the live banked aircraft.
 function drawOpaque(ctx,s,view,project,w,h,now,other=null){
  if(atlas)return;ctx.save();ctx.fillStyle='#101923';ctx.fillRect(0,0,w,h);
  if(image?.complete&&image.naturalWidth){
   const tiles=(size,alpha,sx,sy)=>{ctx.globalAlpha=alpha;let x0=-((sx%size+size)%size),y0=-((sy%size+size)%size);for(let y=y0;y<h;y+=size)for(let x=x0;x<w;x+=size)ctx.drawImage(image,x,y,size,size)};
   tiles(430,1,now*.004,now*.002);tiles(175,.30,-now*.002,now*.003);ctx.globalAlpha=1;
  }
  ctx.globalCompositeOperation='destination-out';
  let scale=w/view.span;
  function hole(x,z,r,inner,y=null){
   let p=y==null?project(x,z):project(x,z,y);if(!p||!Number.isFinite(p[0])||!Number.isFinite(p[1])||p[2]>1)return;
   let radius=Math.max(2,r*scale),inside=Math.max(0,inner*scale);if(p[0]<-radius||p[0]>w+radius||p[1]<-radius||p[1]>h+radius)return;
   // Offset lobes give the reveal margin the irregular silhouette of layered cloud.
   for(let j=0;j<3;j++){let a=p[0]+Math.sin(x*.31+z*.13+j*2.1)*radius*.10,b=p[1]+Math.cos(z*.23+x*.09+j*2.1)*radius*.08,g=ctx.createRadialGradient(a,b,inside*.96,a,b,radius);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.72,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(a,b,radius,0,Math.PI*2);ctx.fill()}
  }
  hole(home.x,home.z,radiusHome,62);
  function drawSector(q,tgt){if(!q||!tgt)return;if(q.started){let dist=Math.hypot(q.trail.x-home.x,q.trail.z-home.z),n=Math.max(1,Math.ceil(dist/12));for(let i=0;i<=n;i++){let t=i/n;hole(home.x+(q.trail.x-home.x)*t,home.z+(q.trail.z-home.z)*t,radiusTrail,15)}if(q.fly)hole(q.fly.x,q.fly.z,25,14,q.fly.y)}
   let radius=radiusOf(q);if(radius>0)hole(tgt.x,tgt.z,radius,radius-15)}
  drawSector(s,target);drawSector(other,secondTarget);
  // Additional human trails can be numerous. Sweep a handful of layered,
  // projected smooth strokes rather than thousands of radial gradients on
  // the iPhone overview; dedicated target and live ship retain cloud holes.
  for(let q of extraStates){let dx=q.trail.x-home.x,dz=q.trail.z-home.z,len=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(len/Math.max(20,view.span*0.018))),pts=[];for(let i=0;i<=n;i++){let t=i/n,p=project(home.x+dx*t,home.z+dz*t);if(p&&p[2]<1&&Number.isFinite(p[0])&&Number.isFinite(p[1]))pts.push(p)}
   if(pts.length>1){ctx.lineCap='round';ctx.lineJoin='round';for(let [r,a]of [[28,.28],[23,.52],[18,.74],[15,1]]){ctx.globalAlpha=a;ctx.lineWidth=Math.max(2,r*scale*2);ctx.strokeStyle='#000';ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let p of pts.slice(1))ctx.lineTo(p[0],p[1]);ctx.stroke()}ctx.globalAlpha=1}
   if(q.fly)hole(q.fly.x,q.fly.z,25,14,q.fly.y);let radius=radiusOf(q);if(radius>0)hole(q.target.x,q.target.z,radius,radius-15)
  }
  for(let i=0;i<groundPoints.length;i+=3){let p=groundPoints[i];hole(p[0],p[1],25,13)}if(groundPoints.length){let p=groundPoints.at(-1);hole(p[0],p[1],25,13)}if(groundSite)hole(groundSite.x,groundSite.z,48,30);ctx.restore();
 }
 return {apply,update,visibleAt,drawOpaque,uniforms,setAtlas(value){atlas=Boolean(value);uniforms.fogAtlas.value=atlas?1:0},setUtilityStates,setGroundTrail(points,site){groundPoints=points;groundSite=site;uniforms.fogUtilityEnabled.value=(extraStates.length||points.length)&&extraCtx?1:0}}
}
