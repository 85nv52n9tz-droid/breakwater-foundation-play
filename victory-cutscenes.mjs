// Exact approved eight-second Citadel shutdown films, keyed by canonical Heart IDs.
export const VICTORY_FILMS=Object.freeze({
 'cauter-grid-heart':'Cauter-01',
 'rivet-ward-core':'Rivet-Ward-02',
 'north-watch-survey':'Charred-Watch-03',
 'northwest-shards-survey':'Flint-Shards-04',
 'basalt-shear-core':'Ferroclast-05',
 'driftgate-core':'Umbrafold-06',
 'blind-dish':'Blackstone-07',
 'fallow-array-core':'Ironspan-08',
 'iron-veil-survey':'Vermilion-09',
 'black-crown-survey':'Black-Crown-10'
});
export const eligibleVictory=(siteId,outcome)=>Boolean(VICTORY_FILMS[siteId]&&outcome?.type==='heart-offline'&&outcome?.firstClear===true);
const labels=Object.fromEntries(Object.entries(VICTORY_FILMS).map(([id,name])=>[id,name.replace(/-\d\d$/,'').replaceAll('-',' ')]));
export function installVictoryCutscenes({window=globalThis.window,document=window.document,baseURL=new URL('./victory-films/',import.meta.url),eventName='breakwater-first-citadel-clear',allowChunkFallback=true}={}){
 let active=null,queue=[],destroyed=false;
 const seen=new Set();
 const close=()=>{if(!active)return;const a=active;active=null;clearTimeout(a.limit);a.video.pause?.();a.video.removeAttribute('src');a.video.load?.();if(a.blob)URL.revokeObjectURL(a.blob);a.modal.remove();if(a.priorFocus?.isConnected)a.priorFocus.focus?.();startNext();};
 async function loadChunks(a,stem){
  if(!allowChunkFallback||a!==active||a.triedChunks)return close();
  a.triedChunks=true;
  try {
   const manifestResponse=await fetch(new URL(stem+'.chunks.json',baseURL));
   if(!manifestResponse.ok)throw new Error('Missing film manifest');
   const m=await manifestResponse.json();
   if(!Array.isArray(m.parts)||m.parts.length<1||m.parts.length>100||m.parts.some(x=>!/^[-\w]+\.b64$/.test(x)))throw new Error('Invalid film chunks');
   const bytes=await Promise.all(m.parts.map(async p=>{const r=await fetch(new URL(p,baseURL));if(!r.ok)throw new Error('Missing film chunk');const b=atob((await r.text()).trim());return Uint8Array.from(b,c=>c.charCodeAt(0));}));
   if(a!==active)return;
   a.blob=URL.createObjectURL(new Blob(bytes,{type:'video/mp4'}));a.video.src=a.blob;a.video.load?.();attemptPlay(a);
  } catch{if(a===active)close();}
 }
 const attemptPlay=a=>{try{const result=a.video.play();result?.catch(()=>{if(a===active)a.start.hidden=false;});}catch{if(a===active)a.start.hidden=false;}};
 function startNext(){
  if(destroyed||active||!queue.length)return;
  const {siteId}=queue.shift(),stem=VICTORY_FILMS[siteId];
  const modal=document.createElement('div');modal.className='bw-victory-film';
  modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label',labels[siteId]+' offline cinematic');
  Object.assign(modal.style,{position:'fixed',inset:'0',display:'grid',placeItems:'center',background:'#050807f9',zIndex:'2147483646',padding:'16px',boxSizing:'border-box'});
  const inner=document.createElement('div');Object.assign(inner.style,{width:'min(100%,960px)',position:'relative',display:'grid',gap:'12px',color:'#fff',textAlign:'center',fontFamily:'system-ui,sans-serif'});
  const title=document.createElement('div');title.textContent=labels[siteId].toUpperCase()+' // OFFLINE';Object.assign(title.style,{letterSpacing:'.18em',fontSize:'clamp(14px,2.5vw,22px)',color:'#b5f4d6'});
  const video=document.createElement('video');video.playsInline=true;video.preload='metadata';video.controls=false;video.setAttribute('playsinline','');Object.assign(video.style,{width:'100%',maxHeight:'70dvh',objectFit:'contain',background:'#000'});
  const row=document.createElement('div');Object.assign(row.style,{display:'flex',justifyContent:'center',gap:'12px'});
  const button=(name,action)=>{const b=document.createElement('button');b.type='button';b.textContent=name;Object.assign(b.style,{border:'1px solid #82ae98',background:'#10281d',color:'white',padding:'12px 20px',borderRadius:'7px',fontWeight:'700',cursor:'pointer'});b.addEventListener('click',action);return b;};
  const start=button('Play cinematic',()=>{if(active){attemptPlay(active);}});start.hidden=true;
  const skip=button('Skip cinematic',close);row.append(start,skip);inner.append(title,video,row);modal.append(inner);
  const a={modal,video,start,priorFocus:document.activeElement,blob:null,triedChunks:false,limit:null};
  active=a;video.addEventListener('playing',()=>{start.hidden=true;});video.addEventListener('ended',close);
  video.addEventListener('error',()=>{if(active===a&&!a.triedChunks)loadChunks(a,stem);else if(active===a)close();});
  modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
  // Failsafe: media failures, browser network suspensions and playback denial cannot trap player.
  a.limit=setTimeout(()=>{if(active===a)close();},45000);
  document.body.append(modal);skip.focus?.();if(allowChunkFallback)loadChunks(a,stem);else{video.src=new URL(stem+'.mp4',baseURL).href;attemptPlay(a);}
 }
 const onClear=e=>{
  const {siteId,missionId}=e.detail??{};if(!Object.hasOwn(VICTORY_FILMS,siteId)||!missionId)return;
  // The engine dispatches this event only after successful persisted firstClear. Mission de-duplication is session-local;
  // existing persisted cleared flag/cycle is the cross-reload, per-save authority, no second storage ledger.
  const key=siteId+':'+missionId;if(seen.has(key))return;seen.add(key);queue.push({siteId});startNext();
 };
 window.addEventListener(eventName,onClear);
 return {destroy(){destroyed=true;window.removeEventListener(eventName,onClear);queue=[];close();},skip:close,get active(){return Boolean(active);},get queued(){return queue.length;}};
}
