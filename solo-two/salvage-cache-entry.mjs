// Approved standalone V2 event embedded unchanged in the landscape preview.
// Its isolated document owns only simulated rewards; no game-save coupling.
const panel=document.getElementById('survey-panel');
const trigger=document.createElement('button');
trigger.type='button';trigger.id='cache-launch';trigger.className='fe-launch';trigger.textContent='AI Salvage Cache';
panel.append(trigger);
const fallback=document.createElement('button');fallback.id='cache-fallback';fallback.type='button';fallback.textContent='AI Cache';document.body.append(fallback);
const css=document.createElement('style');
css.textContent=`
#cache-launch{width:100%;margin-top:7px;min-height:44px;}
#cache-fallback{display:none;position:fixed;right:10px;top:calc(max(9px,env(safe-area-inset-top)) + 148px);z-index:23;min-height:42px;padding:0 10px;border-color:#93a58b;}
body.flat:not(.hangar-transition):not(.hangar-inside) #cache-fallback{display:block}
#cache-overlay{padding:0;width:min(100vw,540px);height:100%;height:100dvh;max-width:100%;max-height:100%;margin:auto;border:1px solid #66786d;border-radius:0;background:#141918;color:#e8e4d3;overflow:hidden;box-shadow:0 14px 55px #0009;}
#cache-overlay::backdrop{background:#050908e8}
#cache-overlay[open]{display:flex;flex-direction:column;}
#cache-overlay .cache-toolbar{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:max(6px,env(safe-area-inset-top)) 9px 6px;background:#202c28;border-bottom:1px solid #65776b;}
#cache-overlay .cache-toolbar strong{font:700 12px system-ui;color:#daba82;letter-spacing:.06em;}
#cache-overlay .cache-toolbar button{flex:0 0 auto;min-height:44px;padding:0 12px;}
#cache-overlay iframe{border:0;display:block;flex:1;min-height:0;width:100%;background:#141918;padding-bottom:env(safe-area-inset-bottom);}
`;
document.head.append(css);
const overlay=document.createElement('dialog');
overlay.id='cache-overlay';overlay.setAttribute('aria-label','AI Salvage Cache event');
overlay.innerHTML='<div class="cache-toolbar"><strong>FIELD EVENT · FREE TEST</strong><button type="button" id="cache-back">Back to map</button></div><iframe title="AI Salvage Cache V2" sandbox="allow-scripts allow-same-origin"></iframe>';
document.body.append(overlay);
const frame=overlay.querySelector('iframe');
let loaded=false;
let opener=trigger;
function openCache(source){
 if(document.body.classList.contains('hangar-transition')||document.body.classList.contains('hangar-inside'))return;
 if(source===trigger&&(panel.hidden||document.getElementById('survey-launch').disabled))return;
 if(source===fallback&&!document.body.classList.contains('flat'))return;
 opener=source; if(!panel.hidden)document.getElementById('survey-close').click();
 if(!loaded){frame.src='./salvage-cache/index.html';loaded=true;}
 overlay.showModal();
}
trigger.addEventListener('click',()=>openCache(trigger));fallback.addEventListener('click',()=>openCache(fallback));
overlay.querySelector('#cache-back').addEventListener('click',()=>overlay.close());
overlay.addEventListener('close',()=> (opener===fallback?fallback:document.getElementById('survey-launch')).focus());
