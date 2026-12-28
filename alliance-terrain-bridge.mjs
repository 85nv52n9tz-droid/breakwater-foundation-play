// Owner-only route adapter. Reads current Alliance state, never calls allianceAction,
// does not touch storage, economy, territory rules, or identity.
export function projectAllianceSites(SITES,location){
 return SITES.map(n=>{const l=location(n);return {id:n.id,status:l.hq?'hq':l.beacon?'beacon':l.mem?'member':l.secured?'secured':n.kind==='facility'?'facility':'vacant'}});
}
export function createTerrainBridge({shadow,url,SITES,location,getHQ,available,select}){
 let active=null,listener=null,sync=null;
 const allowed=new Set(SITES.map(n=>n.id));
 function close(){if(listener)window.removeEventListener('message',listener);listener=null;sync=null;active?.remove();active=null}
 function open(){
  if(!available())return false;
  close();
  const destination=new URL(url,window.location.href);destination.searchParams.set('canonical','1');destination.searchParams.set('parentOrigin',window.location.origin);
  const origin=destination.origin;destination.searchParams.set('rev','terrain-corrected-v1');
  const panel=document.createElement('section');panel.style.cssText='position:absolute;inset:0;z-index:200;background:#13262b;color:#ddd;display:flex;flex-direction:column;gap:4px;padding:5px;box-sizing:border-box';
  const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;gap:8px;padding:5px;font:600 11px system-ui';
  const back=document.createElement('button');back.textContent='‹ Territory controls';back.addEventListener('click',close);bar.append(back);
  const title=document.createElement('span');title.textContent='3D terrain · Territory';bar.append(title);
  const standalone=document.createElement('a');standalone.href=destination.origin+destination.pathname+'?canonical=1';standalone.textContent='Open separately';standalone.target='_blank';standalone.rel='noopener';standalone.style.color='#d9c8a0';bar.append(standalone);
  const frame=document.createElement('iframe');frame.title='Alliance geographic terrain';frame.style.cssText='border:none;min-height:0;flex:1;width:100%;background:#0a2028';frame.referrerPolicy='origin';frame.src=destination.href;
  let prior='';function reply(force=false){if(!available()){close();return}const packet={type:'breakwater-alliance-state-v1',hqId:getHQ(),sites:projectAllianceSites(SITES,location)},key=JSON.stringify(packet);if(!force&&key===prior)return;prior=key;frame.contentWindow?.postMessage(packet,origin)}
  sync=()=>reply();
  listener=e=>{if(!active||e.origin!==origin||e.source!==frame.contentWindow||!available())return;
   if(e.data?.type==='breakwater-alliance-ready-v1')reply(true);
   else if(e.data?.type==='breakwater-alliance-select-v1'&&allowed.has(e.data.siteId)){let id=e.data.siteId;close();select(id)}
  };window.addEventListener('message',listener);frame.addEventListener('load',()=>reply(true));
  panel.append(bar,frame);shadow.querySelector('#app')?.append(panel);active=panel;
  return true
 }
 return {open,close,refresh(){if(active)sync?.()}};
}
