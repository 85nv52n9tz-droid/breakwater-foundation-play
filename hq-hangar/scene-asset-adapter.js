/* Isolated local scene assets, not a proxy for Foundation or external data. */
(() => {
 if(parent===window)return;
 const here=new URL(document.URL), types=Object.fromEntries(['hero','cells','signal','hq','salvage','payload','wide'].map(v=>[v+'.mp4','video/mp4']));
 types['hq.glb']='model/gltf-binary';types['cameras.json']='application/json';
 const nativeFetch=window.fetch.bind(window), pending=new Map();let serial=0;
 addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==here.origin||e.data?.type!=='foundation-hq-asset-response')return;
  const {id,bytes}=e.data, job=pending.get(id);if(!job)return;
  if(bytes instanceof ArrayBuffer&&bytes.byteLength>0)job.ok(new Response(bytes,{headers:{'content-type':job.type}}));
  else job.fail(new TypeError('Scene asset unavailable'));
 });
 window.fetch=(what,opts={})=>{
  const url=new URL(what instanceof Request?what.url:what,here);
  if(url.protocol==='blob:'||url.protocol==='data:')return nativeFetch(what,opts);
  const name=url.pathname.split('/').pop();
  if(!Object.hasOwn(types,name)||url.href!==new URL(name,here).href||(opts.method??what?.method??'GET')!=='GET')return Promise.reject(new TypeError('Scene asset not packaged'));
  const signal=opts.signal??what?.signal;
  if(signal?.aborted)return Promise.reject(signal.reason??new DOMException('Aborted','AbortError'));
  return new Promise((resolve,reject)=>{
   const id=++serial;
   const end=fn=>value=>{if(!pending.delete(id))return;clearTimeout(timer);signal?.removeEventListener('abort',abort);fn(value);};
   const ok=end(resolve),fail=end(reject),abort=()=>fail(signal.reason??new DOMException('Aborted','AbortError'));
   const timer=setTimeout(()=>fail(new TypeError('Scene asset timed out')),30000);
   pending.set(id,{ok,fail,type:types[name]});signal?.addEventListener('abort',abort,{once:true});
   parent.postMessage({type:'foundation-hq-asset-request',id,name},here.origin);
  });
 };
})();
