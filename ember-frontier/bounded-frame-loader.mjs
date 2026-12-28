/* Bounded cosmetic pack cache. Existing 88-frame WebP binary and fixed camera transforms stay intact. */
const ASSEMBLY=48, IDLE=40, FRAME_COUNT=ASSEMBLY+IDLE, HEAD=FRAME_COUNT*4;
const EP='assets/districts/';
const WARM=[0,ASSEMBLY];
const validIndex=i=>Number.isInteger(i)&&i>=0&&i<FRAME_COUNT;
const clean=img=>{try{if(typeof img?.close==='function')img.close();else if(img)img.src='';}catch{}};
function parse(buf){
 if(!(buf instanceof ArrayBuffer)||buf.byteLength<HEAD)throw new Error('District pack is incomplete');
 const view=new DataView(buf);const bounds=new Uint32Array(FRAME_COUNT+1);bounds[0]=HEAD;
 for(let i=0;i<FRAME_COUNT;i++){
  const count=view.getUint32(i*4,true);const end=bounds[i]+count;
  if(count<12||end>buf.byteLength)throw new Error('District frame length');
  bounds[i+1]=end;
 }
 if(bounds[FRAME_COUNT]!==buf.byteLength)throw new Error('Unexpected trailing district data');
 return bounds;
}
export async function decodeDistrictFrame(blob){
 if(typeof globalThis.createImageBitmap==='function'){
  try{return await globalThis.createImageBitmap(blob);}catch(e){if(typeof globalThis.Image!=='function')throw e;}
 }
 // Older iOS/WebKit lacks createImageBitmap or rejects particular WebP options.
 if(typeof globalThis.Image!=='function'||!globalThis.URL?.createObjectURL)throw new Error('WebP decoder unavailable');
 const img=new Image(),src=URL.createObjectURL(blob);
 try {
  await new Promise((resolve,reject)=>{
   img.decoding='async';img.onload=resolve;img.onerror=()=>reject(new Error('District WebP decode failed'));img.src=src;
  });
  img.onload=img.onerror=null;
  return img;
 }catch(e){img.onload=img.onerror=null;clean(img);throw e;}
 finally{URL.revokeObjectURL(src);}
}
export function createBoundedDistrictFrames({
 fetcher=(...args)=>fetch(...args),decoder=decodeDistrictFrame,now=()=>Date.now(),
 packLimit=2,framesPerPack=7,parallel=2,queueLimit=8
}={}){
 const packs=new Map(),queue=[];let working=0,serial=0;
 packLimit=Math.max(1,packLimit|0);framesPerPack=Math.max(WARM.length+2,framesPerPack|0);
 parallel=Math.max(1,parallel|0);queueLimit=Math.max(3,queueLimit|0);
 const live=d=>packs.get(d.id)===d&&!d.closed;
 const settle=(job,value)=>{
  if(job.deck.pending.get(job.index)===job)job.deck.pending.delete(job.index);
  job.done(value);
 };
 function forget(d){
  if(!d||d.closed)return;
  d.closed=true;d.aborter?.abort();
  for(let i=queue.length-1;i>=0;i--)if(queue[i].deck===d)settle(queue.splice(i,1)[0],null);
  for(const {img} of d.cache.values())clean(img);
  d.cache.clear();d.buf=null;d.bounds=null;
  if(packs.get(d.id)===d)packs.delete(d.id);
 }
 function retain(ids=[]){
  const keep=new Set(typeof ids==='string'?[ids]:ids);
  for(const [id,d] of packs)if(!keep.has(id))forget(d);
 }
 function eviction(d,index,img){
  if(d.cache.size>=framesPerPack){
   // Keep the two phase fallbacks; choose least-recently-drawn-or-requested others.
   let victim;
   for(const row of d.cache){
    const [i,q]=row;if(WARM.includes(i)||i===d.lastDrawn)continue;
    if(!victim||q.used<victim[1].used)victim=row;
   }
   if(!victim)for(const row of d.cache)if(!WARM.includes(row[0])){victim=row;break;}
   if(victim){clean(victim[1].img);d.cache.delete(victim[0]);}
  }
  d.cache.set(index,{img,used:++serial});
 }
 function pump(){
  while(working<parallel&&queue.length){
   queue.sort((a,b)=>b.priority-a.priority||b.order-a.order);
   const job=queue.shift(),d=job.deck,i=job.index;
   if(!live(d)||!d.buf){settle(job,null);continue;}
   working++;
   const bytes=new Uint8Array(d.buf,d.bounds[i],d.bounds[i+1]-d.bounds[i]);
   Promise.resolve().then(()=>decoder(new Blob([bytes],{type:'image/webp'}))).then(img=>{
    if(!img)throw new Error('Empty decoded district frame');
    if(!live(d)||d.pending.get(i)!==job){clean(img);settle(job,null);return;}
    d.err.delete(i);eviction(d,i,img);settle(job,img);
   }).catch(()=>{
    if(live(d))d.err.set(i,now()+(job.priority>=8?120:220));
    settle(job,null);
   }).finally(()=>{working--;pump()});
  }
 }
 function ask(d,i,priority=0){
  if(!live(d)||!d.buf||!validIndex(i))return Promise.resolve(null);
  const row=d.cache.get(i);
  if(row){if(priority>=5)row.used=++serial;return Promise.resolve(row.img);}
  if((d.err.get(i)??0)>now())return Promise.resolve(null);
  const exists=d.pending.get(i);
  if(exists){exists.priority=Math.max(exists.priority,priority);exists.order=++serial;pump();return exists.promise;}
  if(queue.length>=queueLimit){
   let worst=0;
   for(let j=1;j<queue.length;j++)if(queue[j].priority<queue[worst].priority||(queue[j].priority===queue[worst].priority&&queue[j].order<queue[worst].order))worst=j;
   if(queue[worst].priority>priority)return Promise.resolve(null);
   settle(queue.splice(worst,1)[0],null);
  }
  const job={deck:d,index:i,priority,order:++serial};job.promise=new Promise(r=>{job.done=r});d.pending.set(i,job);
  queue.push(job);pump();return job.promise;
 }
 async function essential(d,i){
  // A single retry clears a transient decode/context error before disabling the pack.
  for(let k=0;k<2&&live(d);k++){
   d.err.delete(i);
   const img=await ask(d,i,12);if(img)return;
   if(k===0&&live(d))await new Promise(r=>setTimeout(r,64));
  }
  throw new Error('Could not prewarm district phase '+i);
 }
 async function prepare(id,keepId=null){
  let d=packs.get(id);
  if(d){d.touch=++serial;return d.ready;}
  // Only the outgoing and incoming compressed packs are retained. Other failed selections cannot accumulate.
  if(packs.size>=packLimit){
   const candidates=[...packs.values()].filter(x=>x.id!==keepId).sort((a,b)=>a.touch-b.touch);
   if(!candidates.length)throw new Error('District pack cache limit');
   forget(candidates[0]);
  }
  d={id,touch:++serial,buf:null,bounds:null,cache:new Map(),pending:new Map(),err:new Map(),lastDrawn:-1,aborter:typeof AbortController==='function'?new AbortController():null,closed:false,ready:null};
  packs.set(id,d);
  d.ready=(async()=>{
   try{
    const r=await fetcher(EP+encodeURIComponent(id)+'.bin?rev=district-native-detail-2&cosmetic-realism-v1',d.aborter?{signal:d.aborter.signal}:undefined);
    if(!live(d)||!r.ok)throw new Error('District pack not available');
    const raw=await r.arrayBuffer();
    if(!live(d))throw new Error('Cancelled district selection');
    d.bounds=parse(raw);d.buf=raw;
    await Promise.all(WARM.map(i=>essential(d,i)));
    if(!live(d))throw new Error('Cancelled district selection');
    // Do not wait for this optional assembly handoff frame; decoded ahead of the visual build.
    void ask(d,ASSEMBLY-1,0);
    return true;
   }catch(e){forget(d);throw e;}
  })();
  return d.ready;
 }
 const phase=(i,idle)=>idle?ASSEMBLY+((i-ASSEMBLY)%IDLE+IDLE)%IDLE:i;
 function request(id,i,{direction=1,freeze=false}={}){
  const d=packs.get(id);if(!d||!d.buf||!validIndex(i))return null;
  d.touch=++serial;
  const idle=i>=ASSEMBLY;
  // At most the current pose plus two future poses are promoted. Drop obsolete queued
  // lookahead rather than making the user watch a long catch-up decode after backgrounding.
  const f=[i]; if(!freeze)for(const n of [1,2]){const next=phase(i+n*direction,idle);if(validIndex(next)&&(next>=ASSEMBLY)===idle)f.push(next);}
  for(let j=queue.length-1;j>=0;j--){
   const x=queue[j];if(x.deck===d&&x.priority<12&&!f.includes(x.index)&&!WARM.includes(x.index))settle(queue.splice(j,1)[0],null);
  }
  for(let j=0;j<f.length;j++)void ask(d,f[j],j===0?8:4-j);
  let row=d.cache.get(i),idx=i;
  if(!row){
   let dist=Infinity;
   for(const [j,q] of d.cache){
    if((j>=ASSEMBLY)!==idle)continue;
    let x=Math.abs(i-j);if(idle)x=Math.min(x,IDLE-x);
    if(!idle&&((direction>0&&j>i)||(direction<0&&j<i)))x+=ASSEMBLY;
    if(x<dist){dist=x;row=q;idx=j;}
   }
  }
  if(!row)return null;
  row.used=++serial;d.lastDrawn=idx;
  return {img:row.img,index:idx};
 }
 function invalidate(id,i){
  const d=packs.get(id);if(!d)return;
  const row=d.cache.get(i);if(row){clean(row.img);d.cache.delete(i);}
  d.err.delete(i);void ask(d,i,9);
 }
 function inspect(){return {decoded:[...packs.values()].reduce((n,d)=>n+d.cache.size,0),queued:queue.length,working,packs:[...packs.keys()]};}
 return {prepare,retain,request,invalidate,inspect,close:()=>retain([])};
}
