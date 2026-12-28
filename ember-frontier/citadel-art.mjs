import {CITADELS} from './citadel-art-data.mjs?rev=3-native-realism-24';
export function citadelBox(id,x,y,scale){
 const a=CITADELS[id];if(!a||!(scale>0))return null;
 const d=a.worldWidth*scale;
 return {a,d,l:x-d*a.anchor[0],t:y-d*a.anchor[1]};
}
export function citadelEmitter(id,x,y,scale){
 const q=citadelBox(id,x,y,scale);
 return q?[q.l+q.a.emit[0]*q.d,q.t+q.a.emit[1]*q.d]:null;
}
export function paintCitadel(ctx,id,x,y,scale,phase,offline,front,load,ready){
 const q=citadelBox(id,x,y,scale);if(!q)return false;
 const {a,d,l,t}=q,frames=a.frames,columns=a.columns,f=Math.max(0,Math.min(frames-.0001,phase*frames)),n=Math.floor(f),mix=f-n;
 const atlas=load(a.atlas),still=load(a.poster),dark=offline?load(a.blackout):null;
 if(!ready(still)&&!ready(atlas)&&!(dark&&ready(dark)))return false;
 ctx.save();
 if(offline){
  if(dark&&ready(dark))ctx.drawImage(dark,l,t,d,d);
  else{ctx.filter='grayscale(1) brightness(.25)';if(ready(still))ctx.drawImage(still,l,t,d,d);else ctx.drawImage(atlas,0,0,384,384,l,t,d,d);}
 }else if(ready(atlas)){
  const paint=k=>ctx.drawImage(atlas,384*(k%columns),384*Math.floor(k/columns),384,384,l,t,d,d);
  paint(n);if(mix>.04){ctx.globalAlpha*=mix;paint((n+1)%frames);}
 }else ctx.drawImage(still,l,t,d,d);
 ctx.restore();
 // Project the replacement readout onto the registered front panel.
 if(d>=25){
  const fx=l+a.front[0]*d,fy=t+a.front[1]*d, unit=Math.max(.8,d*.009);
  ctx.save();ctx.translate(fx,fy);ctx.transform(1,.32,0,1,0,0);
  const ratio=Number.isFinite(front?.ratio)?front.ratio:offline?0:1;
  if(front&&((offline&&ratio>0)||(!offline&&front.color==='green'))){
   ctx.fillStyle='#101719';ctx.fillRect(-4.3*unit,-1.1*unit,8.6*unit,2.2*unit);
   for(let i=0;i<8;i++){
    const full=Math.max(0,Math.min(1,ratio*8-i));
    ctx.globalAlpha=.18+.82*full;
    ctx.fillStyle=front.color==='red'?'#f66b42':'#9df6a4';
    ctx.fillRect((i-4)*unit,-.60*unit,.72*unit,1.2*unit);
   }
  }
  ctx.restore();
 }
 return true;
}
