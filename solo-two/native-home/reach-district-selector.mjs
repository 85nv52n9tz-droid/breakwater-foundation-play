// Exact approved native district catalogue for the Living Coast preview.
// No terrain, population, fog, saved economy or mission state modifications.
import {DISTRICT_CATALOG,districtLabel} from './districts/catalog.mjs?v=default-meridian-v16';

export function installReachDistrictSelector({home,focusHome,hint,onChange=()=>{},isBusy=()=>false}){
  const root=document.createElement('div');
  root.id='reachDistrictUi';
  const css=document.createElement('style');
  css.textContent=`
    #reachDistrictToggle{position:fixed;top:calc(67px + env(safe-area-inset-top));right:16px;height:35px;min-width:80px;padding:0 10px;font-size:12px;z-index:12;touch-action:manipulation;box-shadow:0 3px 12px #0d171b66;}
    #reachDistrictDialog{width:min(92vw,390px);max-height:calc(100dvh - 38px);padding:19px;border:1px solid #b3a88777;border-radius:11px;background:#1c292deF;color:#fff9e8;box-shadow:0 20px 80px #06101499;font:14px/1.45 system-ui;touch-action:auto;}
    #reachDistrictDialog::backdrop{background:#0b172473;backdrop-filter:blur(3px);}
    #reachDistrictDialog h2{font:500 22px Georgia;color:#ead2a9;margin:0 0 7px}
    #reachDistrictDialog p{margin:0 0 16px;color:#d3d9cf;font-size:13px}
    #reachDistrictDialog label{display:block;margin:0 0 5px;font-weight:600}
    #reachDistrictSelect{width:100%;max-width:none;height:45px;padding:0 9px;font-size:14px;touch-action:manipulation}
    #reachDistrictSelect option{background:#213337;color:#fff9e8}
    #reachDistrictStatus{margin:12px 0 10px;font-size:12px;min-height:19px;color:#d6c8aa}
    #reachDistrictActions{display:flex;gap:8px}
    #reachDistrictActions button{flex:1;min-height:44px}
    #reachDistrictApply{background:#eed198;color:#232a2a}
    @media(max-width:350px){#reachDistrictToggle{right:10px;top:calc(70px + env(safe-area-inset-top));min-width:70px}}
  `;
  document.head.append(css);
  root.innerHTML=`<button id="reachDistrictToggle" type="button" aria-haspopup="dialog" aria-label="Change HQ district">District</button>
    <dialog id="reachDistrictDialog" aria-labelledby="reachDistrictTitle">
      <h2 id="reachDistrictTitle">HQ district</h2>
      <p>Try any of the 18 original district designs on your current HQ site. The map, scout progress and flight access stay the same.</p>
      <label for="reachDistrictSelect">District design</label>
      <select id="reachDistrictSelect"></select>
      <div id="reachDistrictStatus" role="status" aria-live="polite"></div>
      <div id="reachDistrictActions"><button id="reachDistrictClose" type="button">Cancel</button><button id="reachDistrictApply" type="button">Change district</button></div>
    </dialog>`;
  document.body.append(root);
  const get=id=>root.querySelector('#'+id),
    toggle=get('reachDistrictToggle'),dialog=get('reachDistrictDialog'),
    select=get('reachDistrictSelect'),status=get('reachDistrictStatus'),
    cancel=get('reachDistrictClose'),apply=get('reachDistrictApply');
  let loading=false;
  for(const district of DISTRICT_CATALOG){const o=document.createElement('option');o.value=district.key;o.textContent=district.label;select.append(o)}
  const refresh=()=>{
    toggle.disabled=loading||isBusy();
    toggle.title='Current district: '+districtLabel(home.style);
    toggle.setAttribute('aria-label','Change HQ district. Current: '+districtLabel(home.style));
    select.disabled=loading;
    apply.disabled=loading||isBusy()||select.value===home.style;
    cancel.disabled=loading;
  };
  const close=()=>{if(!loading&&dialog.open)dialog.close();};
  toggle.onclick=()=>{
    if(isBusy()||loading||dialog.open)return;
    select.value=home.style;
    status.textContent='Current: '+districtLabel(home.style);
    refresh();
    dialog.showModal();
  };
  select.onchange=refresh;
  cancel.onclick=close;
  dialog.addEventListener('cancel',e=>{if(loading)e.preventDefault();});
  dialog.addEventListener('click',e=>{if(e.target===dialog){
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
  }});
  apply.onclick=async()=>{
    if(loading||isBusy()||select.value===home.style)return;
    const next=select.value;loading=true;refresh();
    status.textContent='Loading '+districtLabel(next)+'…';
    try{
      // Loading happens offscreen; the existing controller replaces only once
      // the complete native variant is ready. Keep original if network fails.
      if(!await home.setStyle(next,performance.now(),false))throw Error('Model not ready');
      status.textContent='Ready';
      loading=false;refresh();close();
      focusHome();
      onChange(next);
      hint(districtLabel(next)+' · Redwing ready');
    }catch(e){
      console.warn('District preview unavailable',e);
      status.textContent='Could not load this design. Your current district is unchanged. Please retry.';
    }finally{
      loading=false;refresh();
    }
  };
  refresh();
  return {refresh,get loading(){return loading},get open(){return dialog.open},close};
}
