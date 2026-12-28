/** Actual Blender-rendered control panel, visual review only. */
const assets=new URL('./',import.meta.url);
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('wasteland-nav.css?v=nav-only-v7',assets).href;document.head.append(css);
const entries=[['map','Ember Frontier'],['hq','HQ Command'],['ops','Operations'],['packets','Data Units'],['nano','Nano Infection'],['events','Events'],['alliance','Alliance'],['mail','Mail']];
const dock=document.createElement('div');dock.className='waste-dock';dock.setAttribute('role','navigation');dock.setAttribute('aria-label','Wasteland native navigation art preview');
const renders=new Map();
for(const [k] of entries)for(const suffix of ['', '-unread']){
 const state=k+suffix;
 const img=document.createElement('img');img.alt='';img.className='waste-render'+(state==='map'?' is-live':'');img.setAttribute('aria-hidden','true');img.draggable=false;img.src=new URL('native-'+state+'.webp',assets).href;img.decoding='async';renders.set(state,img);dock.append(img);
}
const buttons=new Map();
for(const [k,label] of entries){const b=document.createElement('button');b.className='waste-key';b.type='button';b.dataset.wasteKey=k;b.setAttribute('aria-label',label+' (design preview only)');b.title=label;b.setAttribute('aria-pressed',String(k==='map'));dock.append(b);buttons.set(k,b)}
document.body.append(dock);document.body.setAttribute('data-waste-nav','');
let selected='map',unread=0,selectToken=0;
async function activate(k,unreadCount){
 const token=++selectToken, state=k+(unreadCount>0?'-unread':'');
 const frame=renders.get(state);if(!frame)return false;
 try{if(!frame.complete)await frame.decode()}catch{return false}
 if(token!==selectToken||!frame.naturalWidth)return false;
 selected=k;unread=unreadCount;
 for(const [id,img] of renders)img.classList.toggle('is-live',id===state);
 for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===k));
 const mail=buttons.get('mail'),label='Mail'+(unread>0?' — '+unread+' unread':'');
 mail.setAttribute('aria-label',label+' (design preview only)');mail.title=label;
 return true;
}
dock.addEventListener('click',async e=>{
 const b=e.target.closest('.waste-key');if(!b)return;
 await activate(b.dataset.wasteKey,unread);
});
export async function setUnreadPreview(count=0){return activate(selected,Math.max(0,Math.floor(Number(count)||0)))}
export const navigationArt=dock;
export function removeNavigationArt(){dock.remove();css.remove();document.body.removeAttribute('data-waste-nav');}
