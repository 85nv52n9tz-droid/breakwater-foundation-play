import {createSiteOverlay} from './site-overlay.mjs';
import {tileLevel} from './camera.mjs';
export function createTileRenderer(canvas,camera,meta,buffer,spec,notify,onStatus,localTiles=[]){
 const localSet=new Set(localTiles);
 let ctx=canvas.getContext('2d',{alpha:false}),cache=new Map(),pending=new Set(),wanted=[],workers=[],clock=0,T=spec.tileSize,imagePending=0,imagesWanted=[],moving=false;
 const key=(l,i,j)=>l+'/'+i+'/'+j;
 function adopt(id,img){if(!img){pending.delete(id);return}cache.set(id,{img,used:++clock});pending.delete(id);evict();notify()}
 function evict(){if(cache.size<=80)return;for(const [id] of [...cache.entries()].sort((a,b)=>a[1].used-b[1].used)){if(id.startsWith('0/'))continue;cache.delete(id);if(cache.size<=65)break}}
 function startWorker(){
  try{
   const w=new Worker(new URL('./tile-worker.mjs',import.meta.url),{type:'module'}),s={w,busy:true,ready:false};workers.push(s);
   w.onmessage=e=>{if(e.data.type==='ready'){s.ready=true;s.busy=false;dispatch();return}let {id,p,size,error}=e.data;
    s.busy=false;if(!error){const c=document.createElement('canvas');c.width=c.height=size;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p),size,size),0,0);adopt(id,c)}else pending.delete(id);
    dispatch()
   };w.onerror=()=>{s.ready=false;s.busy=true;onStatus('High-resolution tiles unavailable · retained baked detail')};
   w.postMessage({type:'init',meta,buf:buffer.slice(0)}) 
  }catch(e){onStatus('High-resolution tiles unavailable · retained baked detail')}
 }
 const siteOverlay=createSiteOverlay(notify);
 startWorker(); // single bounded worker, including desktop; no parallel tile storm
 function imageTile(l,i,j){let id=key(l,i,j);if(cache.has(id)||pending.has(id))return;if(imagePending>=8){imagesWanted.push([l,i,j]);return}
 pending.add(id);imagePending++;let im=new Image();im.decoding='async';im.onload=()=>{imagePending--;adopt(id,im);pumpImages()};im.onerror=()=>{imagePending--;pending.delete(id);pumpImages()};im.src=(localSet.has(id)?'local-tiles/':'tiles/')+id+'.webp'}
 function pumpImages(){while(imagePending<8&&imagesWanted.length){const [l,i,j]=imagesWanted.shift();imageTile(l,i,j)}}
 function request(l,i,j){let id=key(l,i,j);if(cache.has(id)||pending.has(id))return;
   if(spec.levels[l].baked||localSet.has(id))imageTile(l,i,j)
   else if(workers.some(w=>w.ready||w.busy))wanted.push({id,l,nx:spec.levels[l].nx,nz:spec.levels[l].nz,i,j,T,priority:Math.hypot((i+.5)*meta.width/spec.levels[l].nx-camera.x,(j+.5)*meta.depth/spec.levels[l].nz-camera.z)})
 }
 function dispatch(){if(moving)return;wanted.sort((a,b)=>a.priority-b.priority);
  for(const s of workers){
   if(!s.ready||s.busy)continue;
   let q;while(wanted.length){let a=wanted.shift();if(!cache.has(a.id)&&!pending.has(a.id)){q=a;break}}
   if(!q)return;s.busy=true;pending.add(q.id);s.w.postMessage(q)
  }
 }
 function visible(l){const q=spec.levels[l],tw=meta.width/q.nx,th=meta.depth/q.nz,[x0,z0,x1,z1]=camera.bounds();
  const list=[];for(let i=Math.max(0,Math.floor(x0/tw));i<=Math.min(q.nx-1,Math.floor(x1/tw));i++)for(let j=Math.max(0,Math.floor(z0/th));j<=Math.min(q.nz-1,Math.floor(z1/th));j++)list.push([i,j]);
  return list
 }
 // Paint full region at best cached ancestor, then overwrite with exact target tiles.
 function drawTile(l,i,j){let k=key(l,i,j),e=cache.get(k);if(!e)return false;
  const q=spec.levels[l],tw=meta.width/q.nx,th=meta.depth/q.nz,[x,y]=camera.project(i*tw,j*th),sw=tw*camera.scale,sh=th*camera.scale*camera.squeeze;
  // Include a half pixel bleed to avoid hairline seams from independent canvas draws.
  const b=.35;ctx.drawImage(e.img,1-.3,1-.3,T+.6,T+.6,x-b,y-b,sw+b*2,sh+b*2);e.used=++clock;return true
 }
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)imageTile(0,i,j);
 return {render(opts={}){
   moving=!!opts.moving;wanted=[];imagesWanted=[];const dpr=canvas.width/camera.w,l=tileLevel(camera,dpr,T,spec.levels);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#0a202b';ctx.fillRect(0,0,camera.w,camera.h);
   let n=0,count=0;for(let k=0;k<=l;k++){
    const a=visible(k);for(let [i,j] of a){if(k===l)count++;if(drawTile(k,i,j)){if(k===l)n++}else if(k===l||k<=3||localSet.has(key(k,i,j)))request(k,i,j)}
   }pumpImages();dispatch();siteOverlay.paint(ctx,camera);
   onStatus(n===count?(camera.top?'Overhead tiles · ':'Tilted geographic tiles · ' )+(['atlas','regional','sector','district','site','ground','surface','fine surface','micro surface'][l]):'Geographic tiles · refining local detail');
   return {level:l,ready:n,total:count}
 }}
}
