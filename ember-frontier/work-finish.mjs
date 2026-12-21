// Building/ship contact light shared by the live 3D column and Canvas fallback.
import {attackBeat,gatherBatch} from './work-rhythm.mjs?rev=2';
import {surgeTexture} from './surge-impact.mjs?rev=5';
const cap=t=>Math.max(0,Math.min(1,t)),TAU=2*Math.PI;
function glow(c,x,y,r,stops,o){
 if(o<.01)return;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 for(const [a,b] of stops)g.addColorStop(a,b);
 c.globalAlpha=o;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
export function drawWorkFinish(c,{kind,ship,target,age,remain,scale,heart=false,reduced=false,textures}){
 const strength=Math.min(cap(age/330),cap(remain/520));
 if(!strength)return;
 const [sx,sy]=ship,[x,y]=target,k=Math.max(.66,Math.min(2.4,scale*.84));
 const dx=x-sx,dy=y-sy,dist=Math.hypot(dx,dy)||1,nx=-dy/dist,ny=dx/dist;
 function ribbon(from,to,power,attack){
  if(to-from<.004||power<.01)return;
  const stops=attack?[['#5d181e',3.7,.46],['#fb6150',2.35,.92],['#ffe1a6',.67,.91]]
   :[['#12392b',3.3,.57],['#45dd9b',2.05,.90],['#daffe2',.61,.80]];
  const wave=(p,z)=>reduced?0:Math.sin((p*12-age*.006)*z)*k*(attack?.48:1.02);
  for(const [color,width,opacity] of stops){
   c.globalAlpha=strength*power*opacity;c.fillStyle=color;c.beginPath();
   for(let side=0;side<2;side++)for(let j=0;j<=12;j++){
    const t=side?1-j/12:j/12,p=from+(to-from)*t;
    const edge=Math.sin(Math.PI*t)**.70*k*width*(.53+.47*t)*(side?-1:1);
    const drift=wave(p,1)*Math.sin(Math.PI*t),u=sx+dx*p+nx*(edge+drift),v=sy+dy*p+ny*(edge+drift);
    if(!side&&!j)c.moveTo(u,v);else c.lineTo(u,v);
   }
   c.lineTo(sx+dx*from,sy+dy*from);c.fill();
  }
 }
 c.save();
 if(kind==='attack'){
  const b=attackBeat(age,reduced);
  if(b.fire)ribbon(b.tail,b.front,.75,true);
  if(b.charge>0)glow(c,sx,sy,(4+b.charge*4)*k,[[0,'#fff1c9'],[.31,'#ef8b5b96'],[1,'#d7403500']],strength*b.charge*.52);
  if(b.impact){
   const t=b.hit,pulse=(1-t)**1.2, size=(heart?19:15)*k;
   glow(c,x,y,size,[[0,'#fff4d2f5'],[.24,'#ffad7399'],[.51,'#ff714858'],[1,'#a3391900']],strength*pulse*.83);
   // Warm dust wraps the landing point, while small red filaments recoil from it.
   if(!reduced)for(let i=0;i<11;i++){
    const a=i*2.399,r=k*(4+19*t+3*Math.sin(i*8)),lift=k*Math.sin(t*Math.PI)*(2+i%4);
    const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r*.48-lift,w=(7+i%3+6*t)*k;
    surgeTexture(c,textures?.dust?.[i%2],u,v,w,w*.63,strength*pulse*(.14+i%4*.035),a*.3);
    c.globalAlpha=strength*pulse*(.40+i%3*.13);c.lineWidth=k*(.42+i%2*.24);c.strokeStyle=i%3?'#ffad78':'#fff5d7';
    c.beginPath();c.moveTo(u,v);c.lineTo(u-Math.cos(a)*k*2,v-Math.sin(a)*k*.66+1.5*k);c.stroke();
   }
  }
 }else{
  for(let i=0;i<3;i++){
   const batch=gatherBatch(age,i,reduced);if(!batch)continue;
   const end=batch.p,from=cap(end-.028),to=cap(end+.12+(1-batch.progress)*.07);
   ribbon(from,to,batch.alpha*(reduced?.42:.83),false);
  }
  const phase=reduced?.46:(age/486)%1,intake=Math.sin(phase*Math.PI)**1.8;
  glow(c,x,y,k*(8+intake*4),[[0,'#d6ffcf9c'],[.41,'#55d68873'],[1,'#2ca76e00']],strength*(.19+.44*intake));
  if(!reduced){
   for(let i=0;i<9;i++){
    const r=k*(3.6+i%4*.83)*(1-phase*.44),a=TAU*i/9+phase*.95;
    const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r*.51-phase*k*(2+i%3);
    c.globalAlpha=strength*intake*(.24+.13*(i%3));c.fillStyle=i%3?'#8be6a3':'#f0ffcb';
    c.beginPath();c.ellipse(u,v,k*(.39+i%3*.18),k*.45,0,0,TAU);c.fill();
   }
  }
  const loaded=gatherBatch(age-1050,0,reduced),receive=loaded?cap((1-loaded.progress)*2)*.18:0;
  glow(c,sx,sy,k*5.5,[[0,'#e1ffe7aa'],[.42,'#4fd89372'],[1,'#20834900']],strength*(.21+receive));
 }
 c.restore();
}
