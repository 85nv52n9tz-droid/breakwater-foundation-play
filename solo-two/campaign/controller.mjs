import {scenes,initial,advance,completeTruck,available,act,upgrades} from './story.mjs';
import {groundActorId,groundDuration,departureTime,groundProgress,groundPoint,trailFor,groundSite} from './ground.mjs';
const targets={yard:'gather01',beaconCare:'relay01',beaconFast:'relay01',encounter:'cauter'};
export function mountCampaign(api){
 const active=new URLSearchParams(location.search).get('campaign')==='1';
 const button=document.createElement('button');button.id='campaign-launch';button.textContent=active?'Mission journal':'First Contact · trial';document.body.append(button);
 if(!active){button.onclick=()=>{const u=new URL(location.href);u.searchParams.set('campaign','1');location.href=u};return {active:false,tick(){},marker(){return null}}}
 document.body.classList.add('campaign-active');
 const panel=document.createElement('section');panel.id='campaign-panel';panel.setAttribute('aria-label','Campaign mission');document.body.append(panel);
 let state=initial(),busy=null,ground=null,tab='inventory',collapsed=false,fast=true,voice=false;
 function say(text){if(!voice||!window.speechSynthesis)return;let u=new SpeechSynthesisUtterance(text);u.lang='en-GB';u.rate=.92;speechSynthesis.cancel();speechSynthesis.speak(u)}
 function go(id){state=advance(state,id);render();say(scenes[state.scene].line)}
 function startGround(){if(!api.canGround())return;go('dispatch');ground={start:performance.now(),rate:fast?4:1,progress:0,arrived:false};api.clock(ground.start,departureTime,ground.rate);api.focus(423,1347,98);render()}
 function routeAction(id){if(targets[id]){busy={id,key:targets[id],started:performance.now(),launched:false};api.select(busy.key);render();return}if(id==='dispatch'){startGround();return}go(id);if(id==='map'||id==='contact')api.focus(423,1347,105);if(id==='yardMap'||id==='debrief'||id==='finish'||id==='return2')api.home()}
 function add(tag,t,cls){let e=document.createElement(tag);e.textContent=t;if(cls)e.className=cls;panel.append(e);return e}
 function btn(t,fn,disabled=false){let b=add('button',t);b.disabled=disabled;b.onclick=fn;return b}
 function render(){
  panel.replaceChildren();const s=scenes[state.scene];let heading=add('div','STORY TRIAL · '+(state.archive?'CHAPTER 02':state.fitted?'CHAPTER 01 COMPLETE':'FIRST CONTACT'),'mission-kicker');
  if(busy){add('h2','Redwing · '+(busy.launched?'Survey in progress':'Preparing scout'));add('p',api.isFlat()?'2D test: simulated flight and discovery.':'Follow the native scout and return cinematic. The next objective unlocks only after Redwing returns.');if(busy.error){add('p',busy.error);btn('Retry preparation',()=>{busy.started=performance.now();busy.error=null;api.select(busy.key);render()});btn('Return to free exploration',()=>{const u=new URL(location.href);u.searchParams.delete('campaign');location.href=u})}return}
  if(state.scene==='dispatch'&&!state.truckArrived){add('h2','Ground survey in progress');add('p','Kit is following the existing road and reporting the route.');add('div','Keep watching the map','mission-kicker');return}
  if(collapsed){add('h2',s.objective||'Attend briefing');btn('Open mission',()=>{collapsed=false;render()});return}
  if(!s.map&&s.art!=='map.webp'&&state.scene!=='hub'&&state.scene!=='hub2'){let img=document.createElement('img');img.src='./campaign/assets/'+s.art;img.alt=s.speaker;panel.append(img)}
  add('h2',s.speaker);add('p',s.line);
  if(s.objective)add('div',s.objective,'mission-kicker');
  if(state.scene==='contact'){let b=btn(fast?'Quick survey: on (11s)':'Quick survey: off (42s)',()=>{fast=!fast;render()});b.setAttribute('aria-pressed',String(fast))}
  for(let [id,label] of s.choices){let disabled=id==='truckReport'&&!state.truckArrived||id==='dispatch'&&!api.canGround();btn(disabled&&id==='dispatch'?'Loading civilian vehicle…':label,()=>routeAction(id),disabled)}
  if(['hub','hub2'].includes(state.scene)){
    add('p','Credits '+state.credits+' · Redwing integrity '+state.integrity+'% · '+(state.fitted?'Signal Processor fitted':'Fitting pending'));
    const tabs=add('div','','mission-tabs');for(let name of ['inventory','trade','settlement','research','service']){let b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(tab===name));b.onclick=()=>{tab=name;render()};tabs.append(b)}
    if(tab==='inventory')for(let [k,v] of Object.entries(state.inventory))if(v>0)add('div',k+' × '+v,'mission-item');
    if(tab==='settlement')add('p',state.flags.includes('care')?'Sable trusts you. Workshop commissions are discounted.':'Commission the camp workshop to process materials.');
    if(tab==='research')for(let u of upgrades)add('p',u.name+' · '+u.gate);
    if(tab==='service')add('p','At least 60% integrity is required for departure.');
    let filters={inventory:[],trade:['sell','buyWeave','buyAlloy'],settlement:['commission','collect'],research:['research','install','launch'],service:['repair']};
    for(let a of available(state).filter(a=>filters[tab].includes(a.id)))btn(a.label,()=>{state=act(state,a.id);render()},!a.enabled);
  }
  if(state.discovered.length)add('p','Discovered · '+state.discovered.join(' · '),'mission-record');
  btn('View map',()=>{collapsed=true;render()});btn(voice?'Voice: on':'Voice: off',()=>{voice=!voice;if(voice)say(s.line);else speechSynthesis?.cancel();render()});btn('Return to free exploration',()=>{const u=new URL(location.href);u.searchParams.delete('campaign');location.href=u});
 }
 button.onclick=()=>{collapsed=!collapsed;render()};
 function tick(now){
  if(state.scene==='contact'){let b=Array.from(panel.querySelectorAll('button')).find(x=>x.textContent.startsWith('Loading civilian'));if(b&&api.canGround())render()}
  if(ground&&!ground.arrived){let elapsed=(now-ground.start)/1000*ground.rate;ground.progress=groundProgress(elapsed);let p=groundPoint(ground.progress);api.reveal(trailFor(ground.progress),null);api.focus(p.x,p.z,115);
   if(elapsed>=groundDuration){ground.arrived=true;api.clock(now,departureTime+groundDuration,1);api.reveal(trailFor(ground.progress),groundSite);state=completeTruck(state);render()}
  }
  if(!busy||busy.error)return;
  if(api.isFlat()){if(!busy.launched){busy.launched=true;busy.started=now;render()}let f=Math.min(1,(now-busy.started)/3500);api.flatScout(busy.key,f);if(f===1){let id=busy.id;busy=null;go(id);api.home()}return}
  if(!busy.launched){if(api.launch(busy.key)){busy.launched=true;render()}else if(now-busy.started>30000){busy.error='Scout asset has not finished loading. Retry, or return to free exploration.';render()}return}
  if(api.completed(busy.key)){let id=busy.id;busy=null;go(id);api.home()}
 }
 function marker(){if(!ground)return state.groundContact||state.scene==='map'?{x:423,z:1347,label:'SURVIVOR · UTILITY VEHICLE',kind:'ruin'}:null;if(ground.arrived)return {...groundSite,label:'RECOVERY YARD',kind:'site'};return {...groundPoint(ground.progress),label:'GROUND SCOUT',kind:'truck'}}
 render();
 return {active,tick,marker};
}
