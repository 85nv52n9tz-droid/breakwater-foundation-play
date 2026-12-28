import {STEPS} from './map-guide-data.mjs';
const base=new URL('./',import.meta.url),asset=name=>new URL('assets/'+name,base).href;
const DEFAULT_KEY='breakwater-map-guide-preview-seen-v1';
function loadCSS(doc){if(doc.querySelector('link[data-breakwater-map-guide]'))return;const l=doc.createElement('link');l.rel='stylesheet';l.href=new URL('./map-guide.css',base).href;l.dataset.breakwaterMapGuide='';doc.head.append(l);}
function make(doc,tag,cls,text){let n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
export function mountMapGuide({mount=document.body,autoOpen=false,storageKey=DEFAULT_KEY,storage=undefined,onClose=()=>{}}={}){
 const doc=mount.ownerDocument,id='bwguide-'+Math.random().toString(36).slice(2,9);if(storage===undefined){try{storage=doc.defaultView.sessionStorage}catch{storage=null}}
 loadCSS(doc);const dialog=make(doc,'dialog','bw-guide');dialog.setAttribute('aria-labelledby',id+'-title');dialog.setAttribute('aria-describedby',id+'-copy');
 const paper=make(doc,'article','bw-guide__paper'),header=make(doc,'header','bw-guide__header'),brand=make(doc,'div','bw-guide__brand');brand.append(make(doc,'span','bw-guide__station','BREAKWATER'),make(doc,'span','bw-guide__guide','FIELD GUIDE'));
 const count=make(doc,'span','bw-guide__count'),skip=make(doc,'button','bw-guide__skip','Skip');skip.type='button';skip.setAttribute('aria-label','Skip tutorial');header.append(brand,count,skip);
 const visual=make(doc,'div','bw-guide__visual');visual.setAttribute('aria-label','Illustrations only; no map location or fog is revealed.');
 const eyebrow=make(doc,'p','bw-guide__eyebrow'),title=make(doc,'h2','bw-guide__title'),sub=make(doc,'p','bw-guide__subtitle');title.id=id+'-title';
 const copy=make(doc,'p','bw-guide__copy');copy.id=id+'-copy';const tip=make(doc,'aside','bw-guide__tip'),tipText=make(doc,'p','bw-guide__tiptext');tip.append(make(doc,'span','bw-guide__tipLabel','FIELD NOTE'),tipText);
 const progress=make(doc,'div','bw-guide__steps');progress.setAttribute('role','group');progress.setAttribute('aria-label','Tutorial steps');
 const footer=make(doc,'footer','bw-guide__footer'),back=make(doc,'button','bw-guide__plate bw-guide__back','Back'),next=make(doc,'button','bw-guide__plate bw-guide__next','Next');back.type=next.type='button';back.style.setProperty('--plate','url("'+asset('secondary-rest.webp')+'")');next.style.setProperty('--plate','url("'+asset('primary-rest.webp')+'")');footer.append(back,next);
 const body=make(doc,'section','bw-guide__body');body.append(visual,eyebrow,title,sub,copy,tip);paper.append(header,body,progress,footer,make(doc,'p','bw-guide__note','Illustrated guide only • No map reveal or save changes.'));dialog.append(paper);mount.append(dialog);
 let index=0,previousFocus=null,reason='dismiss',destroyed=false,returnFocus=true;
 const indicators=STEPS.map((s,i)=>{let b=make(doc,'button','bw-guide__step');b.type='button';b.setAttribute('aria-label','Go to step '+(i+1)+': '+s.title);b.onclick=()=>render(i);progress.append(b);return b});
 function render(i){index=Math.max(0,Math.min(STEPS.length-1,i));const s=STEPS[index];count.textContent=(index+1)+' / '+STEPS.length;eyebrow.textContent=s.eyebrow;title.textContent=s.title;sub.textContent=s.subtitle;copy.textContent=s.text;tipText.textContent=s.tip;visual.dataset.motion=s.motion;visual.replaceChildren(...s.art.map(([f,alt],k)=>{let figure=make(doc,'figure','bw-guide__item'),im=make(doc,'img');im.src=asset(f);im.alt=alt;im.loading='eager';im.draggable=false;figure.append(im);figure.style.setProperty('--item',String(k));return figure}));indicators.forEach((b,k)=>{b.classList.toggle('is-current',k===index);b.classList.toggle('is-complete',k<index);if(k===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});back.disabled=index===0;next.textContent=index===STEPS.length-1?'Finish':'Next';body.scrollTop=0;}
 function open({step=0,focus=true}={}){if(destroyed)return false;if(!dialog.open)previousFocus=doc.activeElement;returnFocus=focus;reason='dismiss';render(step);if(!dialog.open){if(typeof dialog.showModal!=='function')return false;dialog.showModal()}if(focus)next.focus({preventScroll:true});return true;}
 function close(why='dismiss'){if(!dialog.open)return false;reason=why;dialog.close();return true;}
 function maybeOpen(){let seen=false;try{seen=storage?.getItem(storageKey)==='yes'}catch{}return !destroyed&&!seen&&open();}
 function reset(){try{storage?.removeItem(storageKey)}catch{}render(0);}
 skip.onclick=()=>close('skip');back.onclick=()=>render(index-1);next.onclick=()=>index===STEPS.length-1?close('finish'):render(index+1);
 dialog.addEventListener('cancel',e=>{e.preventDefault();close('skip')});dialog.addEventListener('close',()=>{if(destroyed)return;try{storage?.setItem(storageKey,'yes')}catch{}if(returnFocus&&previousFocus?.isConnected&&typeof previousFocus.focus==='function')previousFocus.focus({preventScroll:true});onClose({reason,step:index,mode:'visual-guide'});});
 render(0);if(autoOpen)queueMicrotask(maybeOpen);
 return Object.freeze({open,close,maybeOpen,reset,destroy(){destroyed=true;if(dialog.open)dialog.close();dialog.remove()},get step(){return index},get isOpen(){return dialog.open}});
}
export {STEPS};
