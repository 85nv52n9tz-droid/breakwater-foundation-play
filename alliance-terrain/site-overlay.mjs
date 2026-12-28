import {sites,kinds,reveal,labelVisible,showBuilding} from './sites.mjs';
export function createSiteOverlay(notify){
 const images=new Map();
 for(const k of kinds){const im=new Image();im.onload=notify;im.src='sites/'+k+'.webp';images.set(k,im)}
 return {paint(ctx,cam){
  const span=cam.w/cam.scale;
  for(const s of [...sites].sort((a,b)=>a.z-b.z)){
   if(!reveal(s,span))continue;
   const [x,y]=cam.project(s.x,s.z),p=s.w*cam.scale,r=s.r*cam.scale;
   if(x<-p*2||x>cam.w+p*2||y<-p*2||y>cam.h+p*2)continue;
   if(showBuilding(s)){
    ctx.save();ctx.translate(x,y);
    const dz=cam.squeeze||1;ctx.scale(1,dz);
    const contact=ctx.createRadialGradient(p*.12,p*.10,p*.13,p*.17,p*.16,p*.71);contact.addColorStop(0,'#061014bd');contact.addColorStop(.5,'#06101462');contact.addColorStop(1,'#06101400');
    ctx.fillStyle=contact;ctx.fillRect(-p,-p,p*2,p*2);ctx.restore();
    const im=images.get(s.kind);if(im?.complete&&im.naturalWidth){const w=p*512/310,sh=cam.top?w*.83:w;ctx.drawImage(im,x-w*.5,y-sh*350/512,w,sh)}
   }else{ctx.fillStyle='#d8c8a6';ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.fill()}
   if(labelVisible(span)){ctx.font='600 10px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0b1519';ctx.fillStyle=s.kind==='hq'?'#d6e4ed':s.kind==='heart'||s.kind==='power'||s.kind==='relay'?'#f3a78d':'#d9c593';const ly=y+p*.46+13;ctx.strokeText(s.label,x,ly);ctx.fillText(s.label,x,ly)}
  }
 }}
}
