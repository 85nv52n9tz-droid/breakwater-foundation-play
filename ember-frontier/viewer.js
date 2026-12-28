import {planFleetAssignment,applyFleetAssignment} from './fleet-assignment.mjs?review-swap-1';
import {confirmCore} from '../core-confirm.mjs?v=1';
import {createScoutStoryQueue} from './scout-story-queue.mjs?rev=visible-15';
import {createScoutPatrol,createScoutRenderer,scoutVariant} from './ai-scout-patrol.mjs?rev=visible-15';
import {citadelClass} from '../action-bonuses.mjs?rev=1';
import {cosmeticBonusCopy} from '../cosmetic-bonuses.mjs?rev=sidegrades-1';
import {researchLaunch} from './research-logistics.mjs?rev=apply-1';
import {CAUTER_HEART,createCauterVisit} from './cauter-visit.mjs?rev=map-controls-1&approved-ai-satin-1&ai-building-finish-1';
import {currentHQHangarBridge, houseHit, openHQHangar, paintHQHangarKey, HQ_HANGAR_EVENT} from './hq-hangar-map.mjs?v=3d-emblems-2&daytime-batch-v20';
import {paintCitadel,citadelEmitter} from './citadel-art.mjs?rev=animated-v2-native-realism-24';
import {drawHeartFront,heartFrontURL,heartFrontState,makeHeartMotion,heartAllowsXL,HEART_IDLE_RATE} from './heart-health.mjs?rev=reboot-1-idle-fluid-2';
const heartMotion=makeHeartMotion();
import {fanPixel} from './heart-pulse-visual.mjs?rev=tail-red-1';
import {arrival as ashglassArrival,seconds as ashglassArrivalSeconds} from './ashglass-arrival.mjs';
import {padPose,berth,berthHQClearance,lightPad,persistOrders,resumeOrders} from './berth.mjs?rev=heart-tail-volley-5';
import {createAshglassPreview} from './ashglass-preview.mjs?rev=sidegrades-1-foundation-cosmetics-4-native-cosmetics-2-district-play-1-detail-2&roadmap-v19&codex-hangar-v1&cosmetic-realism-v1';
import {drawCombatSurge,paintVolleyImpact} from './combat-surge.mjs?rev=tail-red-1-node-retaliation-1-heart-flanks-readability-2';
import {drawCombatIndicator,combatIndicatorVisible} from './combat-indicator.mjs';
import {createFleetDrawer} from './fleet-drawer.mjs?rev=redwing-codex-1-core-confirm-1&fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1&fleet-orbit-v21&overnight-fleet-entitlements-review-1&daytime-batch-v20&release-v20';
import {drawWorkFinish} from './work-finish.mjs?rev=3';
import {siteCardLayout,siteCardTheme,counterattackCopy,heartDuration,relayRecoveryCopy} from './site-card.mjs?v=counterattack-card-1-heart-timeline-1-middle-site-1-runoff-fragments-1';
import {trackedCenter,trackDuration,trackSample} from './objective-track.mjs?v=1';
import {breakwaterSurgeEnvelope} from './grid-surge.mjs?rev=13';
import {makeSurgeVisual} from './surge-visual.mjs?rev=gentle-wake-1';
import {makeSurgeTimerList,showMapAlert} from './surge-timers.mjs?rev=launch-stack-1';
const paintSurge=makeSurgeVisual();
import {createCampaign} from './campaign-ui.mjs?ship-picker-1&virus-ready-1&research-facility-1&daily-1&rev=virus-gameplay-1-citadel-cycles-2&recon=terminal-briefings-1&offline-hq-2&roadmap-v19&overnight-fleet-entitlements-review-1&alliance-world-v2&daytime-batch-v20&release-v20&gameplay-review-v23&release-hotfix-2';
import {createMarchSlots} from './march-slots.mjs';
import {drawWorkEffect} from './work-effects.mjs?rev=player-pulse-1-contact-1';
import {readyEquippedMarch} from './ready-march-selection.mjs?v=1';
import {mapMarchFocusToken,matchingMarch,beginMarchFocus,marchFocusCenter} from './map-march-focus.mjs';
import {mapMarchStatus} from './map-march-status.mjs?v=1';
import {reserveHangar,marchPose} from './hangar-traffic.mjs?rev=heart-tail-1';
import {paintPose} from './fleet-gl/fallback-pose.mjs';
import {createDataColumn} from './fleet-gl/data-column.mjs?rev=9';
import {flightVisualScale,playerAirframeScale} from './flight-display.mjs?rev=3&player-size-1';
import {createFlightSpacing} from './flight-spacing.mjs';
import {chooseBuildingDetail,cameraZoom,shipCameraCenter,pinchIntent,pinchCamera,stableMapRatio,reuseCameraScene} from './map-zoom.mjs?rev=36';
import {createTerrainTileCache} from './terrain-tile-cache.mjs?v=1';
const $=s=>document.querySelector(s),canvas=$('#land'),layer=$('#actors'),act=layer.getContext('2d');
// Keep terrain and its anchored models in one presented surface. The lower-resolution
// terrain is cached offscreen and repainted only when camera or visible tiles change.
const landCache=document.createElement('canvas'),ctx=landCache.getContext('2d');
const {sites,bounds}=atlas,hq=sites.find(d=>d.id==='hq'),zones=new Map(sites.map(d=>[d.id,d]));
const colors={home:'#ffcb82',occupied:'#e88a6f',ordinary:'#e8dcc0',reclaimed:'#a8c9ac'};
const objectivePanel=$('#empPanel'),siteCard=$('#details');
const siteCardOpen=()=>!siteCard.hidden&&siteCard.dataset.transition!=='dispatch';
const cauterVisit=createCauterVisit({
 actions:$('#site-action-buttons'),visit:$('#cauter-visit-button'),cockpit:$('#cauter-cockpit-button'),selected:()=>target,cockpitSite:()=>placements.find(p=>p.id===CAUTER_HEART),visible:site=>campaign?.see(site)===true,
 cleared:site=>campaign?.cleared(site.zone)===true, cardOpen:siteCardOpen,fallbackFocus:canvas
});
let prismExitTimer,siteDispatchFailure,objectivePan,pendingTrack;
function closeCardForDispatch(){
 if(reduced.matches){siteCard.hidden=true;return;}
 siteCard.dataset.transition='dispatch';
 clearTimeout(prismExitTimer);
 prismExitTimer=setTimeout(()=>{siteCard.hidden=true;delete siteCard.dataset.transition;},245);
}
// Quest line stays pinned while selecting and dispatching. Equipment is opt-in.
function setObjectiveOpen(){objectivePanel.hidden=false;}
function readPlayerHQ(){
 try {
  if(window.parent!==window&&window.parent.location.origin===window.location.origin&&typeof window.parent.ViceAlphaOneCampaignHQ==='function')
   return window.parent.ViceAlphaOneCampaignHQ();
 }catch{}
 return null;
}
// Save only outcomes actually committed by campaign.tick; never count dispatch
// or an incomplete combat pass. A resolved ticket can survive a page reload.
function siegeFlightCredits(outcome){
 if(!outcome?.ok)return [];
 const {type}=outcome;
 if(type==='gather'){const committed=outcome.siegeGatherCredit??outcome.amount;return Number.isSafeInteger(committed)&&committed>0?[['gather-haul',committed]]:[];}
 if(type==='scout')return [['recon',1]];
 if(type==='support-offline')return [['assault',1]];
 if(type==='heart-offline')return outcome.firstClear?[['assault',1],['campaign',1]]:[['assault',1]];
 if(type==='recovery'&&outcome.obtained)return [['campaign',1]];
 return [];
}
function persistCampaignOrders(){if(campaign?.campaignWritable()!==false)persistOrders(fleet.slots);}
function recordSiegeDock(plan,frameAt){
 if(campaign?.campaignWritable()===false)return;
 if(!plan.resolved||!plan.missionId||!Array.isArray(plan.ticket?.siegeCredits))return;
 try{
  if(window.parent===window)return;
  const siege=window.parent.FoundationSignalSiege;
  if(typeof siege?.record!=='function')return;
  const end=plan.epoch+(plan.wallTotal??plan.total);
  const at=Date.now()-(Number.isFinite(end)?Math.max(0,Math.round(frameAt-end)):0);
  const id='frontier:'+plan.missionId+':'+(plan.ticket.siegeDispatchAt??'carry');
  for(const [kind,count] of plan.ticket.siegeCredits)siege.record(kind,count,at,id);
 }catch{/* Standalone maps and storage failures must not interrupt docking. */}
}
const core=window.FlightCore,imgs=new Map(),shops=new Map(),skinMenu=$('#skin'),destMenu=$('#dest'),state=$('#stage'),small=new Image(),large=new Image();
let w,h,scale,ratio,actorRatio,center,target=null,flight=null,ready=false,follow=true,lastFollower=0,activeLabel='',baseDirty=true;
let buildings,ships,earth,campaign,darkRails={};
const shipEntitlement=id=>campaign?.economy.shipEntitlement?.(id)??{id,unlocked:false,reason:'Loading fleet'};
const ownedShip=id=>shipEntitlement(id).unlocked===true;
const ASHGLASS_MARCH='ashglass-sablewing';
let ashglassMarch=null,ashglassOption=null;
const previousMarchSkin=new Map();
const fleet=createMarchSlots(4),marchButtons=[...document.querySelectorAll('[data-march]')];
const ashglassIV=()=>ashglass.state.current.district==='ashglass';
const marchCount=()=>ashglassIV()||!!fleet.slots[3]?4:3;
let ashglassRevealAt=null,sablewingLive=false;
const sablewingDemo={ship:ASHGLASS_MARCH,slot:3,model3d:false,exactBank:true};
let selectedMarch=0,followMarch=0,cameraMarch=-1,followSince=0,marchHudFocus=null;
const landmarks=new Map();
for(const b of placements){const old=landmarks.get(b.zone);if(!old||b.role==='heart'||old.role!=='heart'&&b.bw*b.bd>old.bw*old.bd)landmarks.set(b.zone,b);}
const AIR=$('#flightSprite'),air=AIR.getContext('2d');
const apron=44,buildingDetail=new Map(),buildingUltra=new Map();let viewSnapshot=null,lastRasterAt=0,detailDirty=true,detailSettle=0,cameraInputUntil=0;
const stillRates={earth:1.69,buildings:1.55};
const terrainTile={size:1024,unit:5,cols:8,rows:5,threshold:2.8};
let lastStatusDraw=0,launchPending=false,flight3d=null;
const SOLID=$('#flightModel');
let flight3dLoad;
async function prepare3d(id){
 if(!flight3dLoad){
  flight3dLoad=import('./fleet-gl/fleet-live.mjs?rev=redwing-codex-1&fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1&daytime-batch-v20').then(m=>flight3d=m.createFleetLive(SOLID)).catch(()=>null);
 }
 try{return !!(await (await flight3dLoad)?.prepare(id));}catch{return false;}
}
 const HQ_WIDTH=69,PLANE=1.328, reduced=matchMedia('(prefers-reduced-motion: reduce)');
const prefix={fleet:'assets/fleet/',buildings:'assets/buildings-foundry-04/',earth:'assets/earth/'};
const limited=(x,a,b)=>Math.min(b,Math.max(a,x));
const sq=(x)=>x*x;
const q=(p)=>position(p[0],p[1]);
function position(u,v){return [(u-center[0])*scale+w/2,(v-center[1])*scale+h/2];}
function world(x,y){return [(x-w/2)/scale+center[0],(y-h/2)/scale+center[1]];}
function bound(){center[0]=limited(center[0],bounds.x+99,bounds.x+bounds.w-99);center[1]=limited(center[1],bounds.y+90,bounds.y+bounds.h-90);}
// A camera change only invalidates. Terrain, water alignment and actor projection all
// commit from the same frame, including unthrottled pointer/pinch camera frames.
function draw(){baseDirty=true;}
const terrain=createTerrainTileCache({
 load:key=>new Promise((resolve,reject)=>{
  const pic=new Image();pic.decoding='async';
  pic.onload=()=>{
   // Safari can reject decode under pressure; a valid loaded image is a safe fallback.
   Promise.resolve().then(()=>pic.decode?.()).catch(()=>{}).then(()=>pic.naturalWidth>0?resolve(pic):reject(Error('Empty terrain tile')));
  };
  pic.onerror=()=>reject(Error('Terrain tile could not load'));
  pic.src='clifftop-detail/'+key+'.webp?rev=cliffworks-1';
 }),
 ready:()=>{detailDirty=true;}
});
function highDetail(left,top,right,bottom,x,y,settling){
 const d=terrainTile;
 if(scale*ratio<d.threshold){terrain.visit([], {settling});return 0;}
 const a=Math.max(0,Math.floor(left*d.unit/d.size)),b=Math.max(0,Math.floor(top*d.unit/d.size));
 const c=Math.min(d.cols-1,Math.floor(right*d.unit/d.size)),e=Math.min(d.rows-1,Math.floor(bottom*d.unit/d.size));
 const desired=[],mx=(left+right)*d.unit/(2*d.size),my=(top+bottom)*d.unit/(2*d.size);
 for(let row=b;row<=e;row++)for(let col=a;col<=c;col++)desired.push({
  key:col+'-'+row,px:col*d.size,py:row*d.size,distance:(col+.5-mx)**2+(row+.5-my)**2
 });
 desired.sort((aa,bb)=>aa.distance-bb.distance);
 const loaded=terrain.visit(desired,{settling});
 for(const {pic,px,py} of loaded)
  ctx.drawImage(pic,x+px*scale/d.unit,y+py*scale/d.unit,pic.naturalWidth*scale/d.unit,pic.naturalHeight*scale/d.unit);
 return loaded.length;
}
function paintBase(settling){
 if(!center)return;
 const rx=landCache.width/(w+2*apron),ry=landCache.height/(h+2*apron);
 ctx.setTransform(rx,0,0,ry,apron*rx,apron*ry);
 ctx.fillStyle='#141c20';ctx.fillRect(-apron,-apron,w+2*apron,h+2*apron);
 const img=(large.naturalWidth?large:small);
 if(img.naturalWidth){
  ctx.imageSmoothingQuality='medium';
  const [x,y]=position(bounds.x,bounds.y);
  const left=limited((-x-apron)/scale,0,bounds.w),top=limited((-y-apron)/scale,0,bounds.h);
  const right=limited((w+apron-x)/scale,0,bounds.w),bottom=limited((h+apron-y)/scale,0,bounds.h);
  if(right>left&&bottom>top){
    ctx.drawImage(img,left*img.naturalWidth/bounds.w,top*img.naturalHeight/bounds.h,(right-left)*img.naturalWidth/bounds.w,(bottom-top)*img.naturalHeight/bounds.h,x+left*scale,y+top*scale,(right-left)*scale,(bottom-top)*scale);
    const total=highDetail(left,top,right,bottom,x,y,settling);
    if(canvas.dataset.detail!==String(total))canvas.dataset.detail=String(total);
  }
 }
 baseDirty=false;
 // A last moving render may run after the final background decode and before
 // the gesture timer elapses. Preserve that pending detail through the settle.
 detailDirty=settling&&terrain.pendingAdmission();
}
function image(path){
 if(path.startsWith('assets/earth/')&&!path.includes('?'))path+='?cosmetic-realism-v1';
 if(path.startsWith('assets/buildings-foundry-04/')&&!path.includes('?'))path+='?foundry-native-realism-24-v1';
 if(path.startsWith('assets/fleet/banked-finish-v2/')&&!path.includes('?'))path+='?fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1';
 if(imgs.has(path))return imgs.get(path);
 const o=new Image();o.decoding='async';if(path.startsWith("assets/ashglass/"))o.onerror=()=>imgs.delete(path);o.src=path;imgs.set(path,o);return o;
}
const j=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return r.json()};
const on=(o)=>o&&o.complete&&o.naturalWidth>0;
const ashglass=createAshglassPreview({
 byId:id=>$('#'+id),getJSON:j,image,on,
 focus:()=>{setFollow(false);$('#details').hidden=true;setObjectiveOpen(false);fleetDrawer.close();focusHQ();},
 ready:()=>ready,
 blocked:()=>launchPending||fleet.any()||campaign?.gridSurges()?.some(g=>g.phase==='incoming'||g.phase==='impact'),
 storage:(()=>{try{return window.localStorage;}catch{return null;}})(),
 isReduced:()=>reduced.matches,
 getSlot:()=>selectedMarch+1,
 onSeat:(swap,t)=>{
  if(swap.to.district==='ashglass'&&swap.from.district!=='ashglass'){
   ensureSablewingIV();ashglassRevealAt=t;
  }else if(swap.to.district!=='ashglass'){ashglassRevealAt=null;}
 },
 onChange:()=>{if(selectedMarch>=marchCount())selectMarch(0);draw();if(ready)phaseControls();}
});

const isMobile=()=>w<=840||/iPhone|iPad|Android/i.test(navigator.userAgent)||new URLSearchParams(location.search).has('tiles');
small.onload=large.onload=()=>{detailDirty=true;};small.src='clifftops-map.webp?rev=cliffworks-1';
function sizeActorBuffer(){
 const fullW=w+2*apron,fullH=h+2*apron;
 actorRatio=stableMapRatio(fullW,fullH,isMobile(),devicePixelRatio);
 const W=Math.round(fullW*actorRatio),H=Math.round(fullH*actorRatio);
 if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H;return true;}return false;
}
let lastShellDPR=0;
function shellSize(){
 const dpr=devicePixelRatio||1, W=innerWidth,H=innerHeight;
 if(w===W&&h===H&&lastShellDPR===dpr)return;
 w=W;h=H;lastShellDPR=dpr;
 const fullW=w+2*apron,fullH=h+2*apron;
 ratio=Math.min(1.72,devicePixelRatio||1,Math.sqrt(2.2e6/(fullW*fullH)));

const landW=Math.round(fullW*ratio),landH=Math.round(fullH*ratio);
 if(landCache.width!==landW)landCache.width=landW;
 if(landCache.height!==landH)landCache.height=landH;
 sizeActorBuffer();
 Object.assign(layer.style,{left:-apron+'px',top:-apron+'px',width:fullW+'px',height:fullH+'px',transform:'none'});
 viewSnapshot=null;detailDirty=true;
 if(!center)focusHQ();
 if(siteCardOpen()&&target)placeSiteCard(target);
 draw();
}
function focusHQ(){cancelObjectivePan();center=[hq.u,hq.v+22];scale=w<650?Math.min(2.75,(w-22)/152):Math.min(2.88,(h-172)/207);scale=Math.max(1.15,scale);draw();}
function overview(){cancelObjectivePan();center=[bounds.x+bounds.w/2,bounds.y+bounds.h/2];scale=Math.max(.175,Math.min((w-22)/bounds.w,(h-154)/bounds.h));draw();}
function setFollow(v){marchHudFocus=null;if(v)cancelObjectivePan();if(v&&!follow)cameraMarch=-1;follow=v;$('#follow').setAttribute('aria-pressed',String(v));}
function zoom(f,x=w/2,y=h/2){
 cancelObjectivePan();
 const c=cameraZoom(center,scale,scale*f,[x,y],w,h,bounds);center=c.center;scale=c.scale;detailSettle=performance.now()+150;draw();
}
function note(text){if(text===activeLabel)return;activeLabel=text;state.textContent=text;}
const gatherOccupied=b=>campaign?.action(b)==='gather'&&campaign.destinationBusy(b);
function phaseControls(){
 cauterVisit.updateCockpit();
 const selected=skinMenu.value&&shops.get(skinMenu.value);const art=selected&&image(prefix.fleet+selected.url);
 const busy=fleet.slots[selectedMarch],skinLocked=campaign?.skinLocked('march-'+selectedMarch),all=fleet.count()===marchCount();
 const permitted=target&&campaign?.usable(target),action=campaign?.action(target);
 const occupied=gatherOccupied(target),name=campaign?.button(target)??'Dispatch';
 const label=ashglass.blocking?'District assembly':occupied?(name.startsWith('Gather')?name:'Gather'):all?'All marches out':permitted?.reason==='ship-repairing'?'Ship repairing':launchPending?'Preparing…':name;
 // An occupied Gather remains tappable to explain the reservation, even if no march is free.
 $('#action').disabled=!ready||ashglass.blocking||!target||(!occupied&&(all||launchPending||!on(art)||!permitted?.ok));
 $('#action').textContent=label;
 const desc=$('#desc');
 if(siteDispatchFailure?.reason==='destination-busy'&&siteDispatchFailure.id===target?.id&&!occupied)siteDispatchFailure=null;
 const failure=siteDispatchFailure?.id===target?.id?siteDispatchFailure:null;
 const problem=occupied&&failure?.reason==='destination-busy'?failure.message:target&&permitted&&!permitted.ok?campaign.reason(permitted):failure?.message??campaign?.supportHint(target)??'';
 desc.hidden=!problem;if(problem)desc.textContent=problem;
 skinMenu.disabled=!!busy||launchPending||!!skinLocked||(ashglassIV()&&selectedMarch===3);
 for(const op of skinMenu.options)op.disabled=!ownedShip(op.value)||(ashglassIV()&&(selectedMarch===3?op.value!==ASHGLASS_MARCH:op.value===ASHGLASS_MARCH));
 skinMenu.title=skinLocked?'Repair shield and hull to 100% to change skin':'March skin';
 for(let n=0;n<fleet.size;n++){
  const button=marchButtons[n],plan=fleet.slots[n];
  button.hidden=n>=marchCount();button.disabled=launchPending||button.hidden;button.dataset.active=String(!!plan);button.setAttribute('aria-pressed',String(n===selectedMarch));
  const gatherOnly=action==='gather'&&permitted?.ok&&campaign?.shipReady('march-'+n)===false&&
   (!campaign.skinLocked('march-'+n)||!campaign.shipState('march-'+n).nameId||campaign.shipState('march-'+n).nameId===fleet.skins[n]);
  button.textContent=(n+1)+' · '+(plan?.uiPhase??(plan?'Away':gatherOnly?'Ready to gather':campaign?.shipReady('march-'+n)===false?'Repairing':'Ready'));
  button.title=plan?'Follow '+plan.target.name:'Select march '+(n+1);
 }
 fleetDrawer.update();ashglass.update();
}
function readyMarchAlternative(action=campaign?.action?.(target)){
 if(!ready||!campaign||launchPending||ashglass.blocking)return -1;
 return readyEquippedMarch({
  slots:fleet.slots,skins:fleet.skins,count:marchCount(),selected:selectedMarch,
  canLaunch:n=>campaign.shipReady('march-'+n,action),
  skinLocked:(n,id)=>{const hull='march-'+n,held=campaign.shipState(hull).nameId;return campaign.skinLocked(hull)&&!!held&&held!==id;},
  canUseSkin:(n,id)=>shops.has(id)&&ownedShip(id)&&(n!==3||ashglassIV())&&
   (!ashglassIV()||(n===3?id===ASHGLASS_MARCH:id!==ASHGLASS_MARCH))&&
   Array.from(skinMenu.options).some(opt=>opt.value===id)
 });
}
function selectEquippedAlternative({busy=false,action=campaign?.action?.(target)}={}){
 if(!ready||!campaign||launchPending||ashglass.blocking)return false;
 const selectedActive=!!fleet.slots[selectedMarch],healing=campaign.shipReady('march-'+selectedMarch,action)===false;
 if(selectedActive?!busy:!healing)return false;
 const n=readyMarchAlternative(action);
 if(n<0)return false;
 // Do not call selectMarch()/onchange: that route also stores skin and repair preferences.
 selectedMarch=n;skinMenu.value=fleet.skins[n];
 const art=image(prefix.fleet+shops.get(skinMenu.value).url);
 if(!on(art))art.addEventListener('load',phaseControls,{once:true});
 return true;
}

function selectMarch(n,focus=false){
 if(n>=marchCount())return;selectedMarch=n;
 const plan=fleet.slots[n];
 const held=campaign?.skinLocked('march-'+n)&&campaign.shipState('march-'+n).nameId;
 const options=[...shops.keys()].filter(id=>ownedShip(id)&&!fleet.activeSkin(id,n));
 if(plan)skinMenu.value=plan.ship;
 else if(held&&shops.has(held))skinMenu.value=held;
 else if(options.length)skinMenu.value=fleet.preferred(n,options);
 if(plan&&focus){followMarch=n;cameraMarch=-1;setFollow(true);}
 skinMenu.onchange?.();phaseControls();
}
marchButtons.forEach((b,n)=>b.onclick=()=>selectMarch(n,true));
const dockTop=()=>$('#map-dock')?.getBoundingClientRect().top??h;
function cancelObjectivePan(){objectivePan=null;pendingTrack=null;}
function finishObjectivePan(pan){
 if(pan.story)return;
 if(target!==pan.target||pan.inspect)return;
 openInfo(pan.target,'tracked');
 const action=$('#action');
 if(pan.fromTrackKeyboard&&document.activeElement===$('#emp-mission')&&!action.disabled)
  action.focus({preventScroll:true});
}
function tickObjectivePan(time){
 const pan=objectivePan;if(!pan)return;
 const frame=trackSample(pan.from,pan.to,pan.start,reduced.matches?0:pan.duration,time);
 center=frame.center;
 if(pan.inspect&&siteCardOpen()&&target===pan.target)placeSiteCard(target);
 draw();
 if(frame.done){
  objectivePan=null;
  detailSettle=performance.now()+100;
  finishObjectivePan(pan);
 }
}
function chooseObjective(t,{tracked=false}={}){
 if(!t)return;
 setObjectiveOpen(false);
 if(!tracked){cancelObjectivePan();pick(t,true);rebuildDestinations();return;}
 // During asset setup the objective is already visible. Save a tap until the
 // default map selection and drawable art are ready.
 if(!ready){pendingTrack=t;return;}
 pendingTrack=null;
 const previousTrack=$('#emp-mission');
 const fromTrackKeyboard=document.activeElement===previousTrack&&document.documentElement.dataset.inputMode!=='pointer';
 clearTimeout(prismExitTimer);siteCard.hidden=true;delete siteCard.dataset.transition;
 setFollow(false);pick(t,false);rebuildDestinations();
 const from=[...center],to=trackedCenter(t,scale,w,h,dockTop(),bounds),start=performance.now();
 objectivePan={from,to,start,duration:trackDuration(from,to,scale,reduced.matches),target:t,fromTrackKeyboard};
 if(!objectivePan.duration)tickObjectivePan(start);
}
const scoutStories=createScoutStoryQueue((()=>{try{return localStorage}catch{return null;}})()),scoutPatrol=createScoutPatrol(),scoutVisual=createScoutRenderer({image,on,position,scale:()=>scale});
const scoutAlert=$('#scout-visual-alert'),scoutReplay=$('#scout-replay');
let scoutFocus=null;
function mapExposed(){
 if(document.hidden||!ready||document.querySelector('dialog[open]'))return false;
 try{return window.parent===window||(window.parent.document.getElementById('game')?.dataset.screen==='map'&&window.parent.document.getElementById('game')?.dataset.mapView!=='solo'&&!window.parent.document.querySelector('dialog[open]')&&window.frameElement?.getBoundingClientRect().height>0);}catch{return false;}
}
function playRelayEscape(plan,outcome){
 if(scoutStories.enqueue(plan,outcome)){scoutVisual.warm(scoutVariant(plan.target));draw();}
}
function storySite(){const next=scoutStories.peek();return next&&placements.find(x=>x.id===next.siteId);}
function scoutSiteVisible(site){
 const [x,y]=position(site.u,site.v);
 const low=dockTop(),margin=Math.min(75,w*.19);
 return x>margin&&x<w-margin&&y>50&&y<low-45;
}
function focusScoutSite(site,t,manual=false){
 if(!site||!ready)return;
 setFollow(false);clearTimeout(prismExitTimer);siteCard.hidden=true;delete siteCard.dataset.transition;
 if(manual)fleetDrawer.close();
 if(scale>3.05)scale=3.05;
 const from=[...center],to=trackedCenter(site,scale,w,h,dockTop(),bounds),duration=trackDuration(from,to,scale,reduced.matches);
 if(duration)objectivePan={from,to,start:t,duration,story:true};
 else{center=to;draw();}
}
function scoutStoryFrame(t){
 const next=scoutStories.peek();if(!next)return null;
 const site=storySite();if(!site){scoutStories.discard();return null;}
 scoutFocus=site;
 const exposed=mapExposed()&&!siteCardOpen()&&$('#fleet-drawer').hidden&&!touches.size&&t>=cameraInputUntil;
 if(!exposed){scoutStories.pause();return null;}
 if(objectivePan){scoutStories.pause();return null;}
 if(follow||!scoutSiteVisible(site)){
  scoutStories.pause();focusScoutSite(site,t);return null;
 }
 // The full orbit is preserved even when a modal or a different page
 // prevented the original mission completion from being visible.
 return scoutStories.advance(t,{site,home:hq,bounds,fogged:(x,y)=>campaign?.fogged(x,y)===true,visible:true,reduced:reduced.matches});
}
if(scoutAlert)scoutAlert.onclick=()=>{if(scoutFocus)focusScoutSite(scoutFocus,performance.now(),true);};
if(scoutReplay)scoutReplay.onclick=()=>{
 const site=target;if(!site||!scoutReplayEligible(site))return;
 scoutStories.replay(site);scoutVisual.warm(scoutVariant(site));scoutFocus=site;focusScoutSite(site,performance.now(),true);
};
function scoutReplayEligible(site){
 if(site?.facility){const f=campaign?.economy.facilityView?.();return !!(f?.captured||f?.legacy);}
 return !!campaign?.relayRecovery(site)?.owned;
}
function paintScoutAlert(frames,escape){
 const queued=scoutStories.peek();
 if(queued){scoutFocus=storySite()??scoutFocus;scoutAlert.hidden=false;scoutAlert.textContent=escape?'AI scout departure · View':'AI scout escape ready · View';}
 else if(frames.length){scoutFocus=landmarks.get(frames[0].zone)??scoutFocus;scoutAlert.hidden=false;scoutAlert.textContent='AI scout defending · View';}
 else{scoutFocus=null;scoutAlert.hidden=true;}
 document.body.dataset.aiScoutCount=String(frames.length+(escape?1:0));
 document.body.dataset.aiScoutQueued=String(!!queued);
}
function upperSiteHudBottom(){
 const alert=$('#map-alert-stack')?.getBoundingClientRect();
 let bottom=alert?.height?alert.bottom:0;
 try{
  const iframe=window.frameElement?.getBoundingClientRect();
  if(iframe&&window.parent!==window)for(const id of ['pilot-entry','map-march-timers']){
   const el=window.parent.document.getElementById(id),rect=el?.getBoundingClientRect();
   if(el&&!el.hidden&&rect?.height)bottom=Math.max(bottom,rect.bottom-iframe.top);
  }
 }catch{/* Standalone and cross-origin embeds still use their own usable area. */}
 return bottom;
}
function placeSiteCard(t){
 if(document.documentElement.classList.contains('coast-engine')){siteCard.dataset.pinHidden='';Object.assign(siteCard.style,{left:'50%',top:'50%',maxHeight:'78%',overflowY:'auto',transform:'translate(-50%,-50%)'});return;}

 const roof=t.v-(t.height??8)*.60,pan=objectivePan;
 // Use the destination while panning so the centered card cannot flip.
 const aim=pan?.inspect&&pan.target===t?pan.to:center;
 const x=(t.u-aim[0])*scale+w/2,y=(roof-aim[1])*scale+h/2;
 const groundY=(t.v-aim[1])*scale+h/2;
 const cardHeight=Math.max(siteCard.offsetHeight,siteCard.scrollHeight+2);
 const pos=siteCardLayout({x,y,groundY,width:w,height:h,dockTop:dockTop(),hudBottom:upperSiteHudBottom(),cardWidth:siteCard.offsetWidth,cardHeight});
 if(pos.opensBelow)siteCard.dataset.pinEdge='top';else delete siteCard.dataset.pinEdge;
 siteCard.toggleAttribute('data-pin-hidden',!pos.showPin);
 const maxHeight=pos.maxHeight<cardHeight?pos.maxHeight+'px':'';
 Object.assign(siteCard.style,{left:pos.left+'px',top:pos.top+'px',maxHeight,overflowY:maxHeight?'auto':''});
 siteCard.style.setProperty('--pin',pos.pin+'px');
}
function paintGatherPreview(t){
 const row=$('#gather-preview'),quote=campaign?.gatherPreview(t);
 row.hidden=!quote;
 if(!quote)return;
 const write=(selector,value)=>{const el=row.querySelector(selector);if(el.textContent!==value)el.textContent=value;};
 const keys=['Signal data','AI salvage','Cells','Titanium Alloy'];
 for(const [i,kind] of keys.entries()){
  const quantity=quote.supplies[kind],base=quote.baseSupplies[kind];
  write('.gather-supply-'+i,`${quantity>base?base+' → ':''}${quantity} ${kind}`);
 }
 write('.gather-work',`Work: ${quote.workMs/1000}s`);
 write('.gather-boost',quote.multiplier>1?`${quote.multiplier}× ${quote.focus}`:'');
}
function paintHeartCounterattack(t){
 const el=$('#heart-counterattack'),timing=campaign?.heartRetaliation(t);
 el.hidden=!timing;
 if(!timing)return;
 const lines={
  '.heart-state':counterattackCopy(timing.phase,null,timing),
  '.heart-reboot':heartDuration(timing.rebootMs),
  '.heart-charge':heartDuration(timing.chargeMs),
  '.heart-flight':`~${heartDuration(timing.flightMs)}`
 };
 for(const [selector,value] of Object.entries(lines)){
  const field=el.querySelector(selector);if(field.textContent!==value)field.textContent=value;
 }
}
function paintRelayRecovery(t){
 const detail=$('#relay-recovery'),text=relayRecoveryCopy(campaign?.relayRecovery(t));
 detail.hidden=!text;
 if(text){const copy=detail.querySelector('span');if(copy.textContent!==text)copy.textContent=text;}
}
function paintFirstDefeat(t){
 const row=$('#first-defeat'),bonus=campaign?.firstDefeatPreview(t);
 row.hidden=!bonus;
 if(!bonus)return;
 row.dataset.status=bonus.status;
 const set=(selector,text)=>{const el=row.querySelector(selector);if(el.textContent!==text)el.textContent=text;};
 const available=bonus.status==='available';
 set('.first-defeat-state',available?'One-time reward':bonus.status==='paid'?'Already collected':bonus.status==='pending'?'Claim in Mail':'Already defeated');
 for(const [index,kind] of ['Signal data','AI salvage','Cells','Titanium Alloy','Prism Cores'].entries())set('.first-defeat-supply-'+index,available&&bonus.supplies[kind]?`+${bonus.supplies[kind]} ${kind}`:'');
}
function paintCitadelProgress(t){
 const row=$('#citadel-progression'),v=campaign?.citadelPreview(t);if(!row)return;row.hidden=!v;if(!v)return;
 const cls=citadelClass(t.zone),level=cls?cls+v.clears:v.tier;row.querySelector('strong').textContent=(cls?'Class '+['','I','II','III','IV','V','VI','VII','VIII','IX','X'][cls]+' · ':'')+'Threat '+level+' · Cycle '+(v.clears+1);
 const estimate=campaign.attackPlan(t)?.readiness;row.querySelector('.citadel-scale').textContent=v.garrison?(v.garrison.remaining+' / '+v.garrison.available+' AI viruses · Technology HQ '+v.garrison.tech+(v.garrison.stale?' · Rescout required':'')):v.defense+'% integrity · '+v.retaliation+'% defense output'+(estimate&&!estimate.ready?' · Insufficient combat power ('+estimate.score+'/'+estimate.required+'; research '+estimate.researchScore+'/'+estimate.researchRequired+')':'');
 const loot=['Signal data','AI salvage','Cells','Titanium Alloy'].map((k,i)=>['Signal','Salvage','Cells','Alloy'][i]+' '+(v.materials[k]??0)).join(' · ');
 row.querySelector('.citadel-loot').textContent='Clear reward: '+loot;
 const hint=row.querySelector('.citadel-module');hint.hidden=!v.module;
 if(v.module)hint.textContent=v.module.found?'Module recovered: '+v.module.name+' · Field Locker':'Module signal: keep defeating this Heart to discover '+v.module.name+' ('+v.module.clears+'/'+v.module.required+' clears).';
}
function openInfo(t,placement){
 if(!t){siteCard.hidden=true;return;}
 const opening=!siteCardOpen()||siteCard.dataset.site!==t.id;
 if(opening){clearTimeout(prismExitTimer);delete siteCard.dataset.transition;}
 if(placement||opening)siteCard.dataset.placement=placement??'normal';
 siteCard.hidden=false;siteCard.dataset.site=t.id;
 siteCard.dataset.theme=siteCardTheme(campaign?.action(t),t.role);
 const name=siteCard.querySelector('h2');
 name.textContent=t.name;name.title=t.name;
 $('#status').textContent=t.facility?(campaign?.economy.facilityView?.()?.captured?'HUMAN RECLAIMED':'AI OCCUPIED') : ({heart:'AI HOSTILE',support:'AI HOSTILE',gather:'SALVAGE LINK',scout:'FIELD SCAN'})[siteCard.dataset.theme];
 if(scoutReplay)scoutReplay.hidden=!scoutReplayEligible(t);
 paintGatherPreview(t);
 paintHeartCounterattack(t);
 paintRelayRecovery(t);
 paintFirstDefeat(t);paintCitadelProgress(t);
 cauterVisit.update(t);
 placeSiteCard(t);
}
function pick(t,info=false){
 if(!t)return;
 cancelObjectivePan();
 siteDispatchFailure=null;target=t;selectEquippedAlternative();campaign?.select(t);if(!t.scout)destMenu.value=t.id;phaseControls();if(info)openInfo(t,'normal');draw();
}
function inspectSite(t){
 // Reuse the animated camera track at the existing zoom.
 setFollow(false);pick(t,false);
 const from=[...center],to=trackedCenter(t,scale,w,h,dockTop(),bounds),start=performance.now();
 objectivePan={from,to,start,duration:trackDuration(from,to,scale,reduced.matches),target:t,inspect:true};
 openInfo(t,'normal');
 if(!objectivePan.duration)tickObjectivePan(start);
}
function inspect(x,y){
 const v=world(x,y);
 const nearHQ=Math.hypot(v[0]-hq.u,v[1]-hq.v)<6.5;
 if(ready&&currentHQHangarBridge(window)&&(nearHQ||houseHit(hqBox(),x,y))&&openHQHangar(window)){$('#details').hidden=true;return;}
 if(nearHQ){focusHQ();$('#details').hidden=true;return;}
 let best=null,val=Infinity;
 for(const p of placements){
  if(campaign&&!campaign.see(p))continue;
  const [sx,sy]=position(p.u,p.v);
  const rx=Math.max(10,Math.min(94,(p.bw*.54+p.bd*.22)*scale)),ry=Math.max(11,Math.min(125,(p.bd*.40+p.height*.46)*scale));
  const near=Math.hypot((x-sx)/rx,(y-sy+p.height*.40*scale)/ry);
  if(near<val&&near<=1){best=p;val=near;}
 }
 if(best)inspectSite(best);else{const wasOpen=siteCardOpen();siteCard.hidden=true;if(!wasOpen&&campaign?.fogged(...v))campaign.blockedClick();}
}
function svgArc(cx,cy,rad,stroke,fill){
 act.beginPath();act.ellipse(cx,cy,rad,rad*.51,0,0,2*Math.PI);
 if(fill){act.fillStyle=fill;act.fill()}
 if(stroke){act.lineWidth=1;act.strokeStyle=stroke;act.stroke()}
}
function model(p,t,engaging=false,wall=Date.now()){
 // Placement artwork may differ from gameplay role, which still owns actions and hitboxes.
 if(p.facility){
  const f=campaign?.economy.facilityView?.(),art=image('assets/research-facility/'+(f?.captured?'reclaimed':'occupied')+'.webp?rev=ai-building-finish-1-native-realism-24');
  const [x,y]=position(p.u,p.v),pix=19.3*scale*PLANE;
  if(on(art))act.drawImage(art,x-pix*.5,y-pix*.626,pix,pix);
  return;
 }
 const s=buildings?.sprites[p.artRole??p.role],img=s&&image(prefix.buildings+(buildings.image));
 const [x,y]=position(p.u,p.v);
 if(!s||!on(img))return;
 const pix=buildings.cellSize*scale*p.sc*PLANE/buildings.defaultScalePixelsPerWorldUnit;
 if(x<-pix-apron||x>w+pix+apron||y<-pix-apron||y>h+pix+apron)return;
 if(scale<.65){
   if(landmarks.get(p.zone)!==p&&p!==target)return;
 }
 const offline=campaign?.offline(p);
 const isHeart=p.role==='heart',hp=isHeart?campaign?.heartIntegrity(p):null;
 const offset=(p.u*13.73)%5.21;
 const phase=isHeart?heartMotion(p.id,t,hp,offline,reduced.matches,HEART_IDLE_RATE,s.cycleSeconds,offset):
  offline?0:((t*.001*stillRates.buildings+offset)%s.cycleSeconds)/s.cycleSeconds;
 const demand=pix*actorRatio, wantHD=s.motionHD, wantXL=heartAllowsXL(isHeart,offline)?s.motionXL:undefined;
 const hi=wantHD&&(demand>=95||buildingDetail.get(p.id))?image(prefix.buildings+wantHD.file):null;
 const ultra=wantXL&&(demand>=205||buildingUltra.get(p.id))?image(prefix.buildings+wantXL.file):null;
 const locked=touches.size>0||t<detailSettle,nextHD=chooseBuildingDetail(demand,buildingDetail.get(p.id),locked,on(hi));
 const nextXL=chooseBuildingDetail(demand*.48,buildingUltra.get(p.id),locked,on(ultra));
 buildingDetail.set(p.id,nextHD);buildingUltra.set(p.id,nextXL);
 const fidelity=nextXL&&on(ultra)?wantXL:nextHD&&on(hi)?wantHD:null;
 const darkHD=fidelity&&offline?image(prefix.buildings+fidelity.offline):null;
 const m=fidelity??s.motion,animated=fidelity===wantXL?ultra:fidelity===wantHD?hi:m&&image(prefix.buildings+m.file);
 const f=Math.floor(phase*s.frameCount);
 const bw=p.bw*scale*PLANE,bd=p.bd*scale*PLANE;
 if(scale>.6){
   act.save();act.translate(x,y);act.scale(1,.666);act.rotate(Math.atan2(.58,1.15));
   act.fillStyle='#07101845';act.beginPath();act.moveTo(-bw/2,-bd/2);
   act.lineTo(bw/2+p.height*scale*.47,-bd/2);act.lineTo(bw/2+p.height*scale*.51,bd*.39);act.lineTo(-bw/2,bd/2);act.fill();act.restore();
 }
 svgArc(x,y,Math.max(1.9,pix*.19),null,'#0c141655');
 const left=x-pix*s.anchor[0]/160,top=y-pix*s.anchor[1]/160;
 const front=isHeart?heartFrontState({hp,offline,engaging,reboot:campaign?.heartReboot(p),now:wall,reduced:reduced.matches}):null;
 if(isHeart&&paintCitadel(act,p.id,x,y,scale*PLANE,phase,offline,front,f=>image(prefix.buildings+f),on))return;
 if(offline){
   const key=fidelity&&on(darkHD)?(fidelity===wantXL?'motionxl':'motionhd'):'static';
   const overlay=()=>{
    if(!front||!(front.ratio>0))return;
    const kind=front.color==='red'?'red':'green';
    const light=image(prefix.buildings+heartFrontURL(key,kind)+(kind==='green'?'?rev=brighter2':'?rev=reboot-1'));
    if(on(light))drawHeartFront(act,key,0,front.ratio,left,top,pix,{green:light});
   };
   if(fidelity&&on(darkHD)){const [a,b,c,d]=fidelity.crop,k=pix/(160*fidelity.scale);act.drawImage(darkHD,left+a*k,top+b*k,(c-a)*k,(d-b)*k);overlay();return;}
   const dark=image(prefix.buildings+'stream-buildings-offline.webp');
   if(on(dark)){act.drawImage(dark,0,s.row*160,160,160,left,top,pix,pix);overlay();return;}
  act.save();act.filter='grayscale(1) brightness(.43)';
 }
 const stockAnimated=on(animated),frame=stockAnimated?Math.floor(phase*m.frames):f;
 if(stockAnimated){
   const [a,b,c,d]=m.crop,sw=c-a,sh=d-b,k=pix/(160*(m.scale??1));
   act.drawImage(animated,(frame%m.columns)*sw,Math.floor(frame/m.columns)*sh,sw,sh,left+a*k,top+b*k,sw*k,sh*k);
 }else act.drawImage(img,frame*160,s.row*160,160,160,left,top,pix,pix);
 if(offline)act.restore();
 if(!offline&&front?.color==='green'){
   {
    const key=!stockAnimated?'static':m===wantXL?'motionxl':m===wantHD?'motionhd':'motion';
    const dark=image(prefix.buildings+heartFrontURL(key,'dark')),green=image(prefix.buildings+heartFrontURL(key,'green')+'?rev=brighter2');
    if(on(dark)&&on(green))drawHeartFront(act,key,frame,front.ratio,left,top,pix,{dark,green});
   }
 }
}
function hqBox(){
 const dims=[HQ_WIDTH,HQ_WIDTH*(earth?.frameHeight??404)/(earth?.frameWidth??480)], [x,y]=position(hq.u,hq.v), G=earth?.anchor??[.5,.646045868];
 return {width:dims[0]*scale,height:dims[1]*scale,left:x-dims[0]*scale*G[0],top:y-dims[1]*scale*G[1],dims};
}
function anchorWorld(k){
 const e=earth.points[k], G=earth.anchor;
 return [hq.u+(e[0]-G[0])*HQ_WIDTH,hq.v+(e[1]-G[1])*HQ_WIDTH*earth.frameHeight/earth.frameWidth];
}
const hqComposite=document.createElement('canvas'), hqInk=hqComposite.getContext('2d');
const hqScan=document.createElement('canvas'),hqScanCtx=hqScan.getContext('2d');
function maskHQLight(box,opacity,gradient){
 if(!earth||!hqComposite.width||!hqScanCtx||box.height<=0||opacity<=0)return;
 if(hqScan.width!==hqComposite.width||hqScan.height!==hqComposite.height){hqScan.width=hqComposite.width;hqScan.height=hqComposite.height;}
 const c=hqScanCtx,H=hqScan.height,W=hqScan.width;
 c.clearRect(0,0,W,H);c.drawImage(hqComposite,0,0);
 c.save();c.globalCompositeOperation='source-in';c.fillStyle=gradient(c,W,H);c.fillRect(0,0,W,H);c.restore();
 act.save();act.globalAlpha=opacity*(reduced.matches?.39:.80);act.globalCompositeOperation='screen';
 act.drawImage(hqScan,box.left,box.top,box.width,box.height);act.restore();
}
function paintHQScan(box,screenY,opacity){
 maskHQLight(box,opacity,(c,W,H)=>{
  const y=(screenY-box.top)*H/box.height,band=H*.11,light=c.createLinearGradient(0,y-band,0,y+band);
  light.addColorStop(0,'#426dff00');light.addColorStop(.28,'#397ef465');
  light.addColorStop(.49,'#66bdffd8');light.addColorStop(.59,'#d7f5ffed');
  light.addColorStop(.69,'#6499f88a');light.addColorStop(1,'#4678f900');return light;
 });
}
function paintHQFlash(box,screenX,screenY,opacity){
 maskHQLight(box,opacity,(c,W,H)=>{
  const x=(screenX-box.left)*W/box.width,y=(screenY-box.top)*H/box.height;
  const light=c.createRadialGradient(x,y,0,x,y,W*.51);
  light.addColorStop(0,'#e9fffff1');light.addColorStop(.37,'#a6dfffbe');
  light.addColorStop(.65,'#527bff7b');light.addColorStop(1,'#3051ed00');return light;
 });
}
let globeKey='',doorKey=-1;
function drawBreakwaterHQ(t,slot,box){
 if(box.left>w+apron||box.left+box.width<-apron||box.top>h+apron||box.top+box.height<-apron)return;
 const step=Math.floor((t*stillRates.earth%earth.idleDurationMs)*earth.idleFrames/earth.idleDurationMs);
 const col=Math.round(core.clamp(slot)*(earth.doorSteps-1)),patch=earth.patch,globe=earth.globe;
 const still=image(prefix.earth+earth.poster);
 if(!on(still))return;
 const page=Math.floor(step/globe.perSheet),phase=step%globe.perSheet;
 const a=image(prefix.earth+globe.sheets[page]), readyGlobe=on(a);
 if(hqComposite.width!==earth.frameWidth||hqComposite.height!==earth.frameHeight){
  hqComposite.width=earth.frameWidth;hqComposite.height=earth.frameHeight;
  hqInk.drawImage(still,0,0);globeKey='poster';doorKey=0;
 }
 const next=readyGlobe?step:'poster';
 if(next!==globeKey){
  hqInk.clearRect(globe.x,globe.y,globe.w,globe.h);
  const x=readyGlobe?phase%globe.columns*globe.w:globe.x;
  const y=readyGlobe?Math.floor(phase/globe.columns)*globe.h:globe.y;
  hqInk.drawImage(readyGlobe?a:still,x,y,globe.w,globe.h,globe.x,globe.y,globe.w,globe.h);
  globeKey=next;
 }
 if(col!==doorKey){
  const door=col&&image(prefix.earth+earth.doorSheet);
  if(!col||on(door)){
   hqInk.clearRect(patch.x,patch.y,patch.w,patch.h);
   hqInk.drawImage(col?door:still,col?col*patch.w:patch.x,col?0:patch.y,patch.w,patch.h,patch.x,patch.y,patch.w,patch.h);
   doorKey=col;
  }
 }
 const stamp=globeKey+':'+doorKey;
 if(layer.dataset.earthFrame!==stamp)layer.dataset.earthFrame=stamp;
 act.drawImage(hqComposite,box.left,box.top,box.width,box.height);
}
function drawHQ(t,slot,box,transition){
 const at=position(hq.u,hq.v);
 for(const q of ashglass.pickHangar(transition,scale)){
  ashglass.drawLift(act,at,scale,transition,q);
  if(q.id==='breakwater'){
   act.save();act.globalAlpha=q.alpha;
   drawBreakwaterHQ(t,slot,{...box,top:box.top-q.dy});
   act.restore();
  }else ashglass.drawHangar(act,slot,at,scale,q.alpha,q.dy,q.id);
  ashglass.railCut(act,at,scale,q);
  ashglass.drawLift(act,at,scale,transition,q,true);
 }
}
function write(p,text,tint,preferredOffset=0){
 const [x,y]=position(p.u,p.v);
 if(x<-30||x>w+30||y<15||y>h+5)return;
 act.save();act.font='700 12px system-ui';act.lineWidth=3.75;act.lineJoin='round';
 const width=act.measureText(text).width, cx=limited(x+preferredOffset,width/2+7,w-width/2-7);
 act.textAlign='center';act.strokeStyle='#10191bf2';act.strokeText(text,cx,y);act.fillStyle=tint;act.fillText(text,cx,y);act.restore();
}
// Single sprite for the whole trip. A fixed doorway cutout hides just the part
// still behind the jambs, rather than switching the entire ship at a threshold.
function doorwayMask(f,s,x,y,dim,angle){
 if(f.slot===3)return 'none';
 // A portal may occlude a ship crossing its threshold, never an open-air
 // route along a district wall (or a nearby target orbit).
 const hangar=ashglass.state.current.hangar;
 const [tx,ty]=q(f.anchors.threshold),[fx,fy]=f.axis;
 const throat=(f.anchors.threshold[0]-f.anchors.dock[0])*fx+(f.anchors.threshold[1]-f.anchors.dock[1])*fy;
 const clear=Math.max(2.5,Math.min(5,dim*.20/scale));
 const dx=s.p[0]-f.anchors.threshold[0],dy=s.p[1]-f.anchors.threshold[1];
 const lateral=Math.abs(-fy*dx+fx*dy);
 if(!s.inside&&(s.rampDistance>throat+clear||lateral>6||s.altitude>1.1||s.phase==='At destination'))return 'none';
 if(hangar==='ashglass'&&ashglass.manifest){
  const [u,v]=position(hq.u,hq.v);
  // The Vault's projected lintel is unique to this artwork.
  return 'polygon('+[[-90,80],[-90,-3.24],[-6.91,-3.24],[-6.91,-5.72],[.64,-3.86],[.64,.15],[90,40],[90,80]].map(([a,b])=>
   ((u+a*scale-x)*100/dim+50).toFixed(2)+'% '+((v+b*scale-y)*100/dim+50).toFixed(2)+'%').join(',')+')';
 }
 const nx=-fy,ny=fx,half=5.7*scale,depth=(f.cabin+7)*scale,far=dim*5+f.hw*scale;
 const c=Math.cos(angle),sn=Math.sin(angle);
 const wall=[[-depth,-half],[0,-half],[0,-far],[far,-far],[far,far],[0,far],[0,half],[-depth,half]];
 return 'polygon('+wall.map(([u,v])=>{
  const X=tx+fx*u+nx*v-x,Y=ty+fy*u+ny*v-y;
  return ((X*c+Y*sn)*100/dim+50).toFixed(2)+'% '+((-X*sn+Y*c)*100/dim+50).toFixed(2)+'%';
 }).join(',')+')';
}
function flightDisplaySize(plan,pose,zoom=scale){
 return core.displaySize(zoom,pose.body)*flightVisualScale(zoom,plan,pose)*playerAirframeScale(plan,pose);
}
function flightVisualPlacement(f,s,dim,x,y){
 if(f.slot!==3&&ashglass.state.current.hangar!=='breakwater' && ashglass.manifest && s.rampDistance<36){
  // Match the ship to the bay at ground level. Restore the normal flight
  // magnification as it climbs. This never modifies the simulated pose.
  const t=limited((s.rampDistance-10)/26,0,1),blend=t*t*(3-2*t);
  dim+=(Math.min(dim,scale*9.1)-dim)*(1-blend);
  y-=1.38*scale*(1-blend);
 }
 return {dim,x,y};
}
function placeFlightCanvas(canvas,f,s,dim,angle,x,y){
 ({dim,x,y}=flightVisualPlacement(f,s,dim,x,y));
 const dimText=dim.toFixed(3)+'px';
 if(canvas.style.width!==dimText){canvas.style.width=dimText;canvas.style.height=dimText;}
 const clip=doorwayMask(f,s,x,y,dim,angle);
 if(canvas.style.clipPath!==clip)canvas.style.clipPath=clip;
 canvas.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${angle.toFixed(4)}rad) translate(-50%,-50%)`;
 canvas.style.opacity=s.alpha;canvas.hidden=false;
}
function smoothBank(f,s,t){
 const elapsed=Math.min(50,t-(f.bankAt??t));f.bankAt=t;
 const b=s.bank??0;
 f.smoothBank=(f.smoothBank??0)+(b-(f.smoothBank??0))*(1-Math.exp(-elapsed/82));
 return f.smoothBank*28;
}
const aux=[null,...[1,2,3].map(n=>{
 const canvas=document.createElement('canvas');canvas.className='auxFlight';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
 document.querySelector('main').append(canvas);
 return {canvas,context:canvas.getContext('2d'),lastKey:''};
})];
const spriteTile={canvas:AIR,context:air,lastKey:''};
function spritePose(f,s,tile,heading,bank,exhaust){
 const art=shops.get(f.ship),im=art&&image(prefix.fleet+art.url);if(!on(im))return false;
 const key=f.ship+':'+heading.toFixed(3)+':'+bank.toFixed(1)+':'+exhaust.toFixed(2);
 if(tile.lastKey!==key){paintPose(tile.context,tile.canvas,im,art,ships,heading,bank,exhaust);tile.lastKey=key;}
 return true;
}
function openAirframe(f,s,t){
 if(!f||!s?.visible){AIR.hidden=true;SOLID.hidden=true;return;}
 const angle=Math.atan2(s.dir[1],s.dir[0]),bank=smoothBank(f,s,t),power=reduced.matches?0:(s.exhaust??0),dim=flightDisplaySize(f,s);
 const [x,groundY]=q(s.p),y=groundY-(s.altitude??0)*scale;
 if(f.model3d&&flight3d?.draw(f.ship,angle,bank,power,s.viewElevation??62)){
  f.renderer='Live 3D';AIR.hidden=true;document.body.dataset.flightRenderer='live-3d';placeFlightCanvas(SOLID,f,s,dim,0,x,y);return;
 }
 f.renderer='Rendered sprites';SOLID.hidden=true;document.body.dataset.flightRenderer='sprite';
 if(spritePose(f,s,spriteTile,angle,bank,power))placeFlightCanvas(AIR,f,s,dim,0,x,y);else AIR.hidden=true;
}
function openAux(n,f,s,t){
 const tile=aux[n],{canvas,context}=tile;
 if(!f||!s?.visible){canvas.hidden=true;return;}
 const [x,y]=q(s.p),dim=flightDisplaySize(f,s),alt=(s.altitude??0)*scale,heading=Math.atan2(s.dir[1],s.dir[0]);
 if(x<-dim||x>w+dim||y<-dim||y>h+dim){canvas.hidden=true;return;}
 const bank=f.exactBank?(s.bank??0)*28:smoothBank(f,s,t),power=reduced.matches?0:(s.exhaust??0);
 if(f.model3d&&flight3d?.draw(f.ship,heading,bank,power,s.viewElevation??62)){
  if(canvas.width!==192||canvas.height!==192)canvas.width=canvas.height=192;
  f.renderer='Live 3D';tile.lastKey='';context.clearRect(0,0,192,192);context.drawImage(SOLID,0,0);
 }else{
  f.renderer='Rendered sprites';
  if(!spritePose(f,s,tile,heading,bank,power)){canvas.hidden=true;return;}
 }
 placeFlightCanvas(canvas,f,s,dim,0,x,y-alt);
}
let linkCanvas,linkRenderer,linkTried=false;
function paintDataLink(a,b,kind,age,remain){
 if(!linkTried){
  linkTried=true;linkCanvas=document.createElement('canvas');linkCanvas.width=linkCanvas.height=256;linkRenderer=createDataColumn(linkCanvas);
 }
 if(!linkRenderer)return false;
 const dx=b[0]-a[0],dy=b[1]-a[1],distance=Math.hypot(dx,dy),dim=distance/.70;
 if(distance<5)return true;
 const alpha=limited(Math.min(age/450,remain/500),0,1);
 if(!alpha)return true;
 const worldSize=limited(scale*3.6,4.4,12),radius=limited(worldSize*2/dim,.021,.27);
 try{if(!linkRenderer.draw({kind,age,radius,reduced:reduced.matches}))return false;}catch{linkRenderer=null;return false;}
 act.save();act.globalAlpha=alpha;act.translate((a[0]+b[0])/2,(a[1]+b[1])/2);
 act.rotate(Math.atan2(dy,dx)-Math.PI/2);act.drawImage(linkCanvas,-dim/2,-dim/2,dim,dim);act.restore();return true;
}
function workEffect(plan,s,t){
 if(s?.phase!=='At destination'||!['attack','gather','recover'].includes(plan.task))return;
 const [x,groundY]=q(s.p), [bx,by]=position(plan.target.u,plan.target.v-(plan.target.height??8)*.46);
 const y=groundY-(s.altitude??0)*scale+Math.max(1.3,scale*1.5)*flightVisualScale(scale,plan,s)*playerAirframeScale(plan,s);
 if(Math.max(x,bx)<-22||Math.min(x,bx)>w+22||Math.max(y,by)<-22||Math.min(y,by)>h+22)return;
 const remain=(plan.contactMs==null?plan.ts[4]:plan.ts[3]+plan.contactMs)-s.t;if(remain<=0)return;
 const spec={kind:plan.task,ship:[x,y],target:[bx,by],scale,time:t,age:s.t-plan.ts[3],remain,heart:plan.target.role==='heart',reduced:reduced.matches};
 // The controlled ship's pulse stays crisp in one directional pass.
 // Do not layer the old spherical WebGL attack or radial impact beneath it.
 if(plan.task==='attack'){drawWorkEffect(act,spec);return;}
 drawWorkFinish(act,spec);
 if(paintDataLink(spec.ship,spec.target,plan.task,spec.age,spec.remain))return;
 drawWorkEffect(act,spec);
}
function drawDarkRails(){
 const quality=scale*ratio>=terrainTile.threshold?'high':'low';
 for(const id of campaign?.darkDistricts()??[]){
  const meta=darkRails[id];if(!meta)continue;
  const [x,y]=position(meta.x,meta.y),width=meta.w*scale,height=meta.h*scale;
  if(x+width<0||x>w||y+height<0||y>h)continue;
  const key='assets/blackout-rails/',low=image(key+meta.low),high=quality==='high'?image(key+meta.high):null,pic=on(high)?high:low;
  if(on(pic))act.drawImage(pic,x,y,width,height);
 }
}
const surgeTexturePaths={sphere:'ion-sphere',lens:'beam-lens',bloom:'bloom'};
for(const key of [...Object.values(surgeTexturePaths),'dust-0','dust-1','dust-2'])image('assets/surge/'+key+'.webp');
function readySurgeTextures(){
 const get=key=>{const im=image('assets/surge/'+key+'.webp');return on(im)?im:null;};
 return {sphere:get('ion-sphere'),lens:get('beam-lens'),bloom:get('bloom'),dust:[get('dust-0'),get('dust-1'),get('dust-2')]};
}
const mapAlertStack=$('#map-alert-stack'),surgeAlert=$('#grid-surge-alert'),updateSurgeTimers=makeSurgeTimerList($('#map-launch-timers'));
let surgePhase='',surgeIdentity='',surgeOpenUntil=0;

function showActors(t,s,poses){
 const W=w+2*apron,H=h+2*apron,rx=layer.width/W,ry=layer.height/H;
 act.setTransform(rx,0,0,ry,apron*rx,apron*ry);
 act.imageSmoothingQuality='medium';act.drawImage(landCache,-apron,-apron,W,H);
 act.imageSmoothingQuality='high';
 const transition=ashglass.advance(t);
 drawDarkRails();ashglass.drawDistrict(act,t,position(hq.u,hq.v),scale,transition);ashglass.drawApron(act,position(hq.u,hq.v),scale,transition,!ashglassIV()&&fleet.slots[3]?(Math.abs(fleet.slots[3].anchors.dock[0]-(hq.u+40))<.01?2:1):0);campaign?.drawPulses(act,{center,scale,w,h},t,reduced.matches);
 if(target){const [x,y]=position(target.u,target.v);svgArc(x,y,Math.max(4.2,scale*4.5),'#ffd08dba','#211e172f');}
 if(marchCount()===4)lightPad(act,q(fleet.slots[3]?.anchors.dock??berth(hq).dock),scale,poses[3],t,reduced.matches);
 const doors=Math.max(0,...poses.slice(0,3).map(p=>p?.door??0));
 let hqPainted=false, box=hqBox();
 const engagedHearts=new Set();
 for(let i=0;i<fleet.size;i++){
  const f=fleet.slots[i],p=poses[i];
  if(f?.task==='attack'&&f.target.role==='heart'&&p?.phase==='At destination'&&p.t<f.ts[3]+(f.contactMs??Infinity))engagedHearts.add(f.target.id);
 }
 const wall=Date.now();
 const surges=campaign?.gridSurges()??[];
 const hqRoof=earth?(earth.anchor[1]-earth.globe.y/earth.frameHeight)*box.dims[1]+4.5:17;
 const fx=surges.length?{center,scale,w,h,hqRoof,hqEnvelope:breakwaterSurgeEnvelope(box.dims[0]),textures:readySurgeTextures(),screenTransform:[rx,0,0,ry,apron*rx,apron*ry]}:null;
 for(const surge of surges)paintSurge(act,surge,{...fx,depthPass:'back'},reduced.matches);
 for(const p of placements){
  if(p.v>=hq.v&&!hqPainted&&earth){drawHQ(t,doors,box,transition);hqPainted=true;}
  if(!campaign||campaign.see(p))model(p,t,engagedHearts.has(p.id),wall);
 }
 if(!hqPainted&&earth)drawHQ(t,doors,box,transition);
 campaign?.draw(act,{center,scale,w,h,apron});
 campaign?.drawBonuses(act,{center,scale,w,h},t);
 const patrolFrames=scoutPatrol(t,fleet.slots,poses,zone=>landmarks.get(zone),bounds,{reduced:reduced.matches});
 const escape=scoutStoryFrame(t);
 let scoutDrawn=0;for(const frame of patrolFrames)if(scoutVisual.draw(act,frame))scoutDrawn++;
 if(escape&&scoutVisual.draw(act,escape))scoutDrawn++;
 paintScoutAlert(patrolFrames,escape);document.body.dataset.aiScoutRendered=String(scoutDrawn);
 for(const surge of surges)paintSurge(act,surge,{...fx,depthPass:'front',paintHQScan:(y,opacity)=>{if(!transition&&ashglass.state.current.hangar==='breakwater')paintHQScan(box,y,opacity);},paintHQFlash:(x,y,opacity)=>{if(!transition&&ashglass.state.current.hangar==='breakwater')paintHQFlash(box,x,y,opacity);}},reduced.matches);
 // Site-card education takes the place of speculative / offline notices.
 const surge=surges.find(s=>s.phase==='primed'||s.phase==='incoming'||s.phase==='impact');
 const phase=surge?.phase??'',id=surge?surge.id+':'+(surge.start??'target'):'';
 if(phase!==surgePhase||id!==surgeIdentity){
  surgePhase=phase;surgeIdentity=id;surgeAlert.dataset.phase=phase;surgeOpenUntil=t+5500;
  surgeAlert.querySelector('strong').textContent=({primed:'Heart powering up',incoming:`Incoming attack · Tier ${surge?.tier??1}`,impact:'Surge reached Breakwater'})[phase]??'';
  surgeAlert.title=surge?`${surge.name} · Tier ${surge.tier}`:'';
 }
 showMapAlert(mapAlertStack,surgeAlert,!!surge&&t<surgeOpenUntil);
 updateSurgeTimers(surges);
 for(let n=0;n<fleet.size;n++){volleyTiles[n].canvas.hidden=true;if(fleet.slots[n]){workEffect(fleet.slots[n],poses[n],t);if(fleet.slots[n].task==='attack')drawReturnFire(fleet.slots[n],poses[n]);}}

 if(target&&!target.scout&&campaign?.see(target)&&scale>1&&$('#details').hidden&&!flight)write({...target,v:target.v-10.1},target.name,colors[target.faction]);
}
function fleetAssignment(n,id){
 return planFleetAssignment({skins:fleet.skins,slots:fleet.slots,count:marchCount(),slot:n,shipId:id,
  ready:ready&&campaign?.campaignWritable()!==false,launchPending,canUse:x=>shops.has(x)&&ownedShip(x),
  healthy:i=>!campaign.skinLocked('march-'+i),special:(i,x)=>ashglassIV()&&(i===3||x===ASHGLASS_MARCH)});
}
function canChangeMarchSkin(n,id){return fleetAssignment(n,id).ok;}
function changeMarchSkin(n,id){
 if(ashglassIV()&&(n===3||id===ASHGLASS_MARCH))return n===3&&id===ASHGLASS_MARCH&&fleet.skins[3]===id;
 const plan=fleetAssignment(n,id),before=fleet.skins.slice();if(!plan.ok)return false;
 if(!applyFleetAssignment(plan,fleet.skins,next=>{window.localStorage.setItem('vice-blackout-march-skins-v1',JSON.stringify(next));return true;}))return false;
 for(const i of [n,plan.source])if(i>=0&&before[i]!==fleet.skins[i]){
  if(fleet.skins[i]===ASHGLASS_MARCH)previousMarchSkin.set(i,before[i]);else if(before[i]===ASHGLASS_MARCH)previousMarchSkin.delete(i);
 }
 selectedMarch=n;skinMenu.value=fleet.skins[n];image(prefix.fleet+shops.get(skinMenu.value).url);
 campaign?.refresh();phaseControls();draw();return true;
}
// Walk-around service terminals consume the canonical assignment planner and
// map fleet. No new store or reserved slot is created for this UI.
Object.defineProperty(window,'FoundationMarchWorkshop',{configurable:true,value:Object.freeze({
 view(){
  const count=Math.min(3,marchCount()),ids=fleet.skins.slice(0,count);
  return {marches:ids.map((id,slot)=>{
   const health=campaign?.shipState('march-'+slot),active=!!fleet.slots[slot];
   return {slot,ship:id,name:shops.get(id)?.name?.split(' · ')[0]??id,
    status:active?'In flight':campaign?.skinLocked('march-'+slot)?'Repairing':'Docked',
    hull:health?Math.floor(health.hull/100):null,shield:health?Math.floor(health.shield/100):null,
    candidates:[...shops.entries()].filter(([k])=>ownedShip(k)).map(([k,v])=>{
     const plan=fleetAssignment(slot,k);return {id:k,name:v.name?.split(' · ')[0]??k,allowed:plan.ok,reason:plan.reason};
    })};
  })};
 },
 assign(slot,id){
  if(!Number.isInteger(slot)||slot<0||slot>=Math.min(3,marchCount()))return {ok:false,reason:'Invalid march'};
  const plan=fleetAssignment(slot,id);
  if(!plan.ok)return plan;
  return changeMarchSkin(slot,id)?{ok:true}:{ok:false,reason:'Fleet assignment could not be saved'};
 }
})});
function ensureSablewingIV(){
 if(ashglassMarch?.id!==ASHGLASS_MARCH)return;
 if(!ashglassOption){
  shops.set(ASHGLASS_MARCH,ashglassMarch);
  ashglassOption=new Option(ashglassMarch.name,ASHGLASS_MARCH);skinMenu.add(ashglassOption);
 }
 const former=fleet.skins.slice(0,3).indexOf(ASHGLASS_MARCH);
 if(former>=0){
  fleet.skins[former]=previousMarchSkin.get(former)??[...shops.keys()].find(id=>ownedShip(id)&&id!==ASHGLASS_MARCH&&!fleet.skins.slice(0,3).includes(id));
  if(selectedMarch===former)skinMenu.value=fleet.skins[former];
 }
 fleet.skins[3]=ASHGLASS_MARCH;
 image(prefix.fleet+ashglassMarch.url);
 void prepare3d(ASHGLASS_MARCH).then(ok=>{sablewingLive=ok;});
}
function setAshglassMarch(enabled){
 if(!enabled&&ashglassIV())return false;
 if(!ready||launchPending||!ashglassMarch||ashglassMarch.id!==ASHGLASS_MARCH||typeof ashglassMarch.url!=='string')return false;
 if(enabled){
  if(!ownedShip(ASHGLASS_MARCH))return false;
  if(!ashglassOption){
   shops.set(ASHGLASS_MARCH,ashglassMarch);
   ashglassOption=new Option(ashglassMarch.name,ASHGLASS_MARCH);
   skinMenu.add(ashglassOption);
  }
  phaseControls();return true;
 }
 if(!ashglassOption)return true;
 const slot=fleet.skins.indexOf(ASHGLASS_MARCH);
 if(fleet.slots.some(p=>p?.ship===ASHGLASS_MARCH)||(slot>=0&&campaign.skinLocked('march-'+slot)))return false;
 if(slot>=0){
  const original=previousMarchSkin.get(slot);
  const options=[...shops.keys()].filter(id=>ownedShip(id)&&id!==ASHGLASS_MARCH&&!fleet.skins.some((s,n)=>s===id&&n!==slot)&&!fleet.activeSkin(id,slot));
  const replacement=options.includes(original)?original:options[0];
  if(!replacement)return false;
  const selected=selectedMarch;
  if(!changeMarchSkin(slot,replacement))return false;
  if(selected!==slot)selectMarch(selected);
 }
 shops.delete(ASHGLASS_MARCH);ashglassOption.remove();ashglassOption=null;
 phaseControls();return true;
}
function missionRushPreview(n){
 const p=fleet.slots[n];if(!p||p.resolved||p.spedTail||!['gather','recover','scout'].includes(p.task))return null;
 const elapsed=Math.max(0,performance.now()-p.epoch);
 const at=Math.max(elapsed,p.ts[3]),remaining=p.ts[4]-at;
 const ms=Math.floor(Math.min(180000,remaining-1500));
 if(ms<=0)return null;
 return {p,elapsed,ms,cores:1};
}
async function speedMission(n){
 const q=missionRushPreview(n);if(!q||!await confirmCore(1,'Shorten mission work',{note:'Reduce work by up to '+Math.ceil(q.ms/1000)+' seconds. Flight and landing still play.'}))return false;
 const current=missionRushPreview(n);if(!current||current.p!==q.p)return false;
 const r=campaign.rushMission(current.p.missionId,current.ms);if(!r.ok){campaign.say(r.reason);return false;}
 if(!core.speedMissionWork(current.p,current.elapsed,r.ms)){
  // Guarded by the preview and persisted mission deadline; should not happen.
  campaign.say('Mission timer shortened; normal flight finishes intact.');return false;
 }
 const p=current.p;p.ticket.quickWork={elapsed:current.elapsed,saved:r.ms};
 reserveHangar(p,performance.now(),n===3?[]:fleet.slots.slice(0,3).filter(x=>x!==p),core.holdingOrbit,{keepDeparture:true});
 campaign.updateReturnAt('march-'+n,Date.now()+p.epoch+(p.wallTotal??p.total)-performance.now());
 persistCampaignOrders();phaseControls();campaign.refresh();return true;
}
const fleetDrawer=createFleetDrawer({
 snapshot:()=>({ready,launchPending,skins:fleet.skins.slice(0,marchCount()),reserved:fleet.skins,plans:fleet.slots.slice(0,marchCount()),selected:selectedMarch,shops,rows:(campaign?.repairRows()??[]).filter(r=>marchCount()===4||r.id!=="march-3"),
  cores:campaign?.economy.wallet()?.['Prism Cores']??0,missionRush:n=>missionRushPreview(n),canEquip:canChangeMarchSkin,entitlement:shipEntitlement,locked:n=>campaign?.skinLocked('march-'+n)??false,canLaunch:n=>campaign?.shipReady('march-'+n)??true}),
 rushRepair:id=>campaign?.rushRepair(id,1),speedMission,
 select:selectMarch,
 changeSkin:changeMarchSkin,
 follow:n=>{if(fleet.slots[n]){siteCard.hidden=true;selectMarch(n,true);}},canOpen:()=>!siteCardOpen()
});
const combatBars=Array.from({length:fleet.size},()=>{
 const box=document.createElement('canvas');box.width=84;box.height=18;box.className='combat-bars';box.hidden=true;box.setAttribute('aria-hidden','true');
 document.querySelector('main').append(box);return {box,pen:box.getContext('2d'),last:'',impactAt:-Infinity,values:''};
});
function paintCombatBars(poses,t){
 for(let i=0;i<fleet.size;i++){
  const f=fleet.slots[i],p=poses[i],bar=combatBars[i],{box,pen}=bar;
  if(!f||!campaign||!combatIndicatorVisible(f.task,p,scale,f.contactMs,f.ts[3])){box.hidden=true;bar.values='';continue;}
  const [x,y0]=q(p.p),y=y0-(p.altitude??0)*scale-Math.max(10,flightDisplaySize(f,p)*.36);
  if(x<0||x>w||y<0||y>h){box.hidden=true;continue;}
  const s=campaign.shipState('march-'+i),key=s.hull+':'+s.shield,width=limited(scale*13+9,22,32);
  if(bar.values&&key!==bar.values)bar.impactAt=t;bar.values=key;
  const flash=reduced.matches?0:Math.max(0,1-(t-bar.impactAt)/380),stamp=key+':'+width.toFixed(1)+':'+flash.toFixed(1);
  if(stamp!==bar.last){pen.setTransform(2,0,0,2,0,0);pen.clearRect(0,0,42,9);drawCombatIndicator(pen,{x:21,y:4.5,width,flash,hull:s.hull,shield:s.shield});bar.last=stamp;}
  box.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%)`;box.hidden=false;
 }
}
const volleyTiles=Array.from({length:fleet.size},()=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=112;canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
 Object.assign(canvas.style,{position:'fixed',left:'0',top:'0',width:'112px',height:'112px',zIndex:3,pointerEvents:'none'});
 document.querySelector('main').append(canvas);
 return {canvas,ctx:canvas.getContext('2d')};
});
function drawReturnFire(plan,p){
 const o=plan.combatOrigin;if(!o||!p?.visible||plan.contactMs==null)return;
 const [x,y]=q(p.p),fanShot=plan.target.role==='heart'&&plan.volleyMs===5000,heart=buildings?.sprites?.heart;
 const aligned=fanShot?citadelEmitter(plan.target.id,...position(o.u,o.v),scale*PLANE):null;
 const source=aligned??(fanShot&&heart?fanPixel(position(o.u,o.v),buildings.cellSize*scale*(o.sc??1)*PLANE/buildings.defaultScalePixelsPerWorldUnit,heart.anchor):position(o.u,o.v-(o.height??17)*.64));
 const cover=flightVisualPlacement(plan,p,flightDisplaySize(plan,p),x,y-(p.altitude??0)*scale);
 const ship=[cover.x,cover.y],shield=campaign.shipState('march-'+plan.slot).shield>0;
 const tile=volleyTiles[plan.slot];
 drawCombatSurge(act,{source,ship,age:p.t-plan.ts[3],limit:plan.contactMs,volleyMs:plan.volleyMs,fanShot,dir:p.dir,shipSize:cover.dim,tailDamage:plan.tailDamage,
  orbitSample:plan.orbit?lag=>{
   const sample=core.sample(plan,plan.epoch+Math.max(plan.ts[3],p.t-lag));
   const [ox,oy]=q(sample.p);return [ox,oy-((sample.altitude??0)+(p.visualLift??0))*scale];
  }:undefined,scale,w,h,reduced:reduced.matches,shield,textures:readySurgeTextures(),
  onImpact:tile?.ctx?(impact,at=ship,follow=false)=>{
   const {canvas,ctx}=tile,half=56;ctx.clearRect(0,0,112,112);
   paintVolleyImpact(ctx,{source:[source[0]-at[0]+half,source[1]-at[1]+half],ship:[half,half],impact,scale:follow?scale*.83:scale,reduced:reduced.matches,shield:follow?false:shield,tailShot:follow});
   canvas.style.transform=`translate3d(${at[0]-half}px,${at[1]-half}px,0)`;
   canvas.hidden=false;
  }:undefined});

}
const separateFlights=createFlightSpacing();
let prevFrame=0, frameStart=0, bonusTick=-1;
function loop(t){
 requestAnimationFrame(loop);if(document.hidden||!center){scoutStories.pause();return;}
 flushPinch();tickObjectivePan(t);
 const dt=Math.max(0,Math.min(45,t-(frameStart||t)));frameStart=t;
 const second=Math.floor(t/1000);
 if(second!==bonusTick){bonusTick=second;paintDailyShortcut();campaign?.refreshTestHQ();if(campaign?.syncPlayerHQ()){phaseControls();rebuildDestinations();}if(campaign?.repair()){campaign.refresh();phaseControls();}fleetDrawer.update();if(ready&&target&&(['gather','attack'].includes(campaign?.action(target)))){phaseControls();if(siteCardOpen())openInfo(target);}else if(ready&&target&&siteCardOpen())placeSiteCard(target);}
 const poses=Array(fleet.size).fill(null);let modified=false;
 for(let n=0;n<fleet.size;n++){
  const plan=fleet.slots[n];if(!plan)continue;
  const sampleAt=at=>marchPose(plan,at,core.sample);let pose=sampleAt(t);
  const resolved=plan.resolved,outcome=campaign?.tick(plan,pose,t,sampleAt);
  if(outcome?.type==='heart-offline'&&outcome.firstClear===true){try{window.parent.dispatchEvent(new CustomEvent('breakwater-first-citadel-clear',{detail:{siteId:plan.target.id,zone:plan.target.zone,missionId:plan.missionId}}));}catch{}}
  if(outcome?.type==='recovery'&&outcome.obtained===true||outcome?.type==='research-facility-captured')playRelayEscape(plan,outcome);
  const sinceContact=pose.t-plan.ts[3]-plan.contactMs;
  // A covered tab may wake well past the hit. In that case preserve the old
  // return timeline instead of jumping the ship ahead on its first frame.
  if(outcome?.type==='heart-offline'&&plan.ticket?.opts.quickHeartReturn&&
     sinceContact>=0&&sinceContact<=250&&core.speedHeartReturn(plan)){
   reserveHangar(plan,t,n===3?[]:fleet.slots.slice(0,3).filter(p=>p!==plan),core.holdingOrbit,{keepDeparture:true});
   campaign?.updateReturnAt('march-'+n,Date.now()+plan.epoch+(plan.wallTotal??plan.total)-performance.now());
   plan.ticket.quickHeartApplied=true;
   pose=sampleAt(t);
  }
  poses[n]=n===3?padPose(pose):pose;
  if(plan.resolved!==resolved){
   const credits=siegeFlightCredits(outcome);
   if(credits.length&&plan.ticket)plan.ticket.siegeCredits=credits;
   persistCampaignOrders();
  }
  if(pose.done){
   if(plan.task==='scout'&&plan.resolved&&target?.id===plan.target.id){
    const p=placements.find(b=>b.zone===plan.target.zone&&b.role!=='heart'&&campaign?.see(b));if(p)pick(p,false);
   }
   campaign?.dock('march-'+n);
   recordSiegeDock(plan,t);
   fleet.release(n,plan);persistCampaignOrders();
   if(n===selectedMarch&&$('#fleet-drawer').hidden)selectEquippedAlternative();
   if(n===0)flight=null;
   modified=true;baseDirty=true;
  }else{
   const label=pose.queued?'Queued':pose.orbiting?'Holding orbit':pose.holding?'Lining up':pose.phase==='At destination'&&plan.contactMs!=null&&pose.t>=plan.ts[3]+plan.contactMs?'Breaking away':pose.phase==='At destination'?({recover:'Recovering',gather:'Gathering',attack:'Attacking',scout:'Scouting'})[plan.task]:t>plan.epoch+plan.ts[4]?'Returning':'Outbound';
   if(label!==plan.uiPhase){plan.uiPhase=label;modified=true;}
  }
 }
 if(modified){if(selectedMarch>=marchCount())selectMarch(0);phaseControls();campaign?.refresh();rebuildDestinations();}
 const spacingZoom=Math.max(1.15,scale);
 const drawn=separateFlights(fleet.slots,poses,(plan,p)=>
  flightDisplaySize(plan,p,spacingZoom)/spacingZoom,
  (plan,ms)=>{const p=marchPose(plan,t+ms,core.sample);return plan.slot===3?padPose(p):p;},dt);
 if(marchHudFocus&&fleet.slots[followMarch]!==marchHudFocus.plan)setFollow(false);
 const followed=fleet.slots[followMarch]?followMarch:fleet.slots.findIndex(Boolean);
 const chosen=followed>=0?fleet.slots[followed]:null,sample=followed>=0?poses[followed]:null;
 if(chosen&&sample){
  const eta=Math.max(0,Math.ceil((chosen.epoch+chosen.ts[4]-t)/1000));
  const phase=sample.queued?'Queued at hangar':sample.orbiting?'Holding above HQ':sample.holding?'Slowing to dock':sample.phase==='At destination'?chosen.uiPhase+' · '+eta+'s':sample.phase;
  note('M'+(followed+1)+' · '+phase+' · '+(chosen.renderer??'Loading model'));
  if(t-lastStatusDraw>48){lastStatusDraw=t;$('#flightbar div').style.width=(sample.progress*100).toFixed(1)+'%';}
  if(follow&&marchHudFocus&&drawn[followed]){
   const aim=marchFocusCenter(marchHudFocus,drawn[followed],t);
   if(Math.hypot(aim[0]-center[0],aim[1]-center[1])>.0001){center=aim;draw();}
  }else if(follow&&!siteCardOpen()&&!sample.queued&&sample.visible){
   if(cameraMarch!==followed){cameraMarch=followed;followSince=t;}
   const aim=shipCameraCenter(sample);
   const easing=t-followSince>=320?1:1-Math.exp(-dt/72);
   if(Math.hypot(aim[0]-center[0],aim[1]-center[1])>.0001){
    center[0]+=(aim[0]-center[0])*easing;center[1]+=(aim[1]-center[1])*easing;draw();
   }
  }
 }else if(modified){note('All marches home');$('#flightbar div').style.width='100%';}
 const s=flight?drawn[0]:null;
 // Show the aligned, overscanned map immediately while feeding the expensive
 // terrain + actors raster on a budget. Never transform terrain alone or keep
 // stretching old pixels after release. An active work beam needs fresh ship alignment.
 const manual=touches.size>0||t<cameraInputUntil||!!objectivePan,following=fleet.any()&&follow;
 const settle=manual||t<detailSettle;
 if(detailDirty&&!settle)baseDirty=true;
 const anchor={x:center[0],y:center[1],scale};
 const canReuse=baseDirty&&(manual||following)&&(!detailDirty||settle)&&
  !poses.some(p=>p?.phase==='At destination')&&t-lastRasterAt<(manual?30:25);
 const delta=canReuse&&reuseCameraScene(viewSnapshot,anchor,w,h,apron);
 const deferred=!!delta;
 if(deferred){
  const {dx,dy}=delta;
  layer.style.transform=`translate3d(${dx.toFixed(3)}px,${dy.toFixed(3)}px,0)`;
 }
 const changed=baseDirty&&!deferred;
 if(changed){
  paintBase(settle);layer.style.transform='none';lastRasterAt=t;
  viewSnapshot=anchor;
 }
 if(changed||deferred){
  const stamp=center.map(n=>n.toFixed(3)).join(',')+':'+scale.toFixed(4);
  if(canvas.dataset.camera!==stamp)canvas.dataset.camera=layer.dataset.camera=stamp;
 }
 if(!deferred&&(changed||t-prevFrame>=31)){prevFrame=t;showActors(t,s,drawn);}
 for(let n=1;n<fleet.size;n++){
  if(n===3&&!fleet.slots[3]&&ashglassIV()&&!ashglass.state.swap&&ready){
   const idle=sablewingDemo;idle.model3d=sablewingLive;
   const age=ashglassRevealAt==null?Infinity:(t-ashglassRevealAt)/1000;
   const f=ashglassArrival(!reduced.matches&&age<ashglassArrivalSeconds?age:ashglassArrivalSeconds);
   openAux(3,idle,{p:[hq.u+f.p[0],hq.v+f.p[1]],dir:[Math.cos(f.heading),Math.sin(f.heading)],visible:true,alpha:f.alpha,altitude:f.alt,bank:f.bank/28,body:.64,viewElevation:56,exhaust:age<5?.25:0},t);
  }else openAux(n,fleet.slots[n],drawn[n],t);
 }
 openAirframe(flight,s,t);paintCombatBars(drawn,t);
}
function showDispatchFailure(chosen,message,reason){
 siteDispatchFailure={id:chosen.id,message,reason};
 campaign.say(message);phaseControls();openInfo(chosen);
}
$('#action').onclick=async()=>{
 if(ready&&!ashglass.blocking&&gatherOccupied(target)){
  showDispatchFailure(target,campaign.reason({reason:'destination-busy'}),'destination-busy');
  return;
 }
 if(ashglass.blocking||selectedMarch>=marchCount()||(selectedMarch===3&&!ashglassIV()))return;
 const action=campaign?.action(target);
 const shouldSelect=!!fleet.slots[selectedMarch]||campaign?.shipReady('march-'+selectedMarch,action)===false;
 if(shouldSelect&&!selectEquippedAlternative({busy:true}))return;
 let k=skinMenu.value,slot=selectedMarch;const chosen=target;
 if(!ready||fleet.slots[slot]||fleet.activeSkin(k,slot)||launchPending||!chosen||!campaign)return;
 const permitted=campaign.usable(chosen);
 if(!permitted.ok){campaign.say(campaign.reason(permitted));openInfo(chosen);return;}
 const task=campaign.action(chosen);
 let virusSelection=null;
 if(task==='attack'){
  const choices=fleet.skins.slice(0,marchCount()).map((id,n)=>{const shop=shops.get(id),permission=campaign.usable(chosen,{hull:'march-'+n,shipId:id}),held=campaign.shipState('march-'+n).nameId;
   const busy=!!fleet.slots[n]||fleet.activeSkin(id,n),locked=campaign.skinLocked('march-'+n)&&held&&held!==id;
   const disabled=busy||locked||!shop||!permission.ok;
   return {slot:n,id,name:shop?.name??'Unassigned',image:'assets/fleet/collection-native/'+encodeURIComponent(id==='redwing-script'?'redwing-codex-v1':id)+'.webp?fleet-ai-material-review-1&fleet-geometry-detail-1&satin-codex-v2&fleet-realism-v1',disabled,status:busy?'Away':locked?'Repairing':!permission.ok?campaign.reason(permission):'Unavailable'};});
  const selection=await campaign.choosePayload(chosen,choices,slot);
  if(!selection||target!==chosen||selectedMarch!==slot||skinMenu.value!==k||launchPending)return;
  if(!Number.isInteger(selection.slot)||fleet.skins[selection.slot]!==selection.shipId||fleet.slots[selection.slot]||fleet.activeSkin(selection.shipId,selection.slot))return;
  const approval=campaign.usable(chosen,{hull:'march-'+selection.slot,shipId:selection.shipId});if(!approval.ok){showDispatchFailure(chosen,campaign.reason(approval),approval.reason);return;}
  slot=selection.slot;k=selection.shipId;virusSelection=selection.viruses;selectedMarch=slot;skinMenu.value=k;phaseControls();
 }
 const fields=campaign.fields(),dest=campaign.targetFor(chosen,fields);
 if(!dest){showDispatchFailure(chosen,'An active EMP field covers the landing approach.');return;}
 const art=shops.get(k);if(!art)return;
 const sprite=image(prefix.fleet+art.url);if(!on(sprite)){
  launchPending=true;phaseControls();await Promise.race([new Promise(resolve=>{sprite.addEventListener('load',resolve,{once:true});sprite.addEventListener('error',resolve,{once:true});}),new Promise(resolve=>setTimeout(resolve,2000))]);launchPending=false;
  if(!on(sprite)||target!==chosen||selectedMarch!==slot||skinMenu.value!==k){phaseControls();return;}
 }
 const keepView=task==='attack'||task==='gather'||task==='recover';if(keepView)setFollow(false);
 siteDispatchFailure=null;launchPending=true;closeCardForDispatch();phaseControls();campaign.refresh();
 const renderJob=prepare3d(k);
 const rendered=await Promise.race([renderJob,new Promise(ok=>setTimeout(()=>ok(false),2300))]);
 launchPending=false;
 if(skinMenu.value!==k||target!==chosen||selectedMarch!==slot){phaseControls();campaign.refresh();return;}
 const strike=campaign.attackPlan(chosen);
 // A destination cannot be attacked concurrently. For a follow-up Heart
 // pass, the saved work left and this strike's retreat cap exactly determine
 // whether it will finish; old saved tickets intentionally keep their path.
 const quickHeartReturn=task==='attack'&&dest.role==='heart'&&!!strike&&
  strike.left>0&&(strike.damageLeft??strike.left)<strike.profile.total&&strike.ms===strike.left;
 const orbitLimit=Math.min(...fields.map(f=>Math.hypot(dest.u-f.x,dest.v-10.5-f.y)-f.r-7),100);
 const anchors=slot===3?berth(hq):{approach:anchorWorld('Approach'),threshold:anchorWorld('Threshold'),dock:anchorWorld('Dock')};
 const routeFields=slot===3?[...fields,berthHQClearance(hq,HQ_WIDTH)]:fields;
 const gather=task==='gather'?campaign.gatherPreview(chosen):null;
 const ticket={ship:k,dest:{...dest,orbitLimit:Math.max(0,Math.min(dest.orbitLimit??100,orbitLimit))},anchors,home:[hq.u,hq.v],opts:{campaign:true,cruisePacing:2,action:task,...researchLaunch({task,workMs:gather?.workMs??campaign.duration(chosen),bonuses:campaign.economy.actionBonuses(k).totals}),...(gather?{travelWorkMs:gather.travelWorkMs}:{}),attackContactMs:strike?.ms,heartVolleyMs:strike?.volleyMs,heartTailDamage:strike?.tailDamage,...(quickHeartReturn?{quickHeartReturn}:{}),fields:routeFields,bounds}};
 ticket.seen=[];
 const planned=core.plan(performance.now(),k,ticket.dest,HQ_WIDTH,anchors,ticket.home,{...ticket.opts,isSeen:(u,v)=>{const seen=!campaign.fogged(u,v);ticket.seen.push(+seen);return seen}});
 if(!planned){showDispatchFailure(chosen,slot===3?'No safe route from Berth IV. Try one of the main-hangar marches.':'No safe route to this site. Check its approach or EMP protection.');return;}
 const now=performance.now();reserveHangar(planned,now,slot===3?[]:fleet.slots.slice(0,3),core.holdingOrbit);
 const reservation=campaign.reserve(chosen,Math.max(0,Math.floor(planned.epoch-now+(strike?planned.ts[3]+strike.ms:planned.ts[4]))-60),gather,virusSelection,Math.max(0,Math.ceil(planned.epoch-now+(planned.wallTotal??planned.total))));
 if(!reservation.ok){showDispatchFailure(chosen,campaign.reason(reservation));return;}
 const first=!fleet.any();
 if(!keepView&&first&&Math.hypot(center[0]-hq.u,center[1]-hq.v)>55)focusHQ();
 $('#details').hidden=true;planned.model3d=!!rendered;planned.renderer=rendered?'Live 3D':'Rendered sprites';planned.slot=slot;
 planned.task=task;if(task==='attack'||task==='recover')scoutVisual.warm(scoutVariant(task==='attack'&&!chosen.facility?landmarks.get(chosen.zone)??chosen:chosen));planned.contactMs=strike?.ms;planned.volleyMs=strike?.volleyMs;planned.tailDamage=strike?.tailDamage;planned.missionId=reservation.id;planned.combatOrigin=strike?landmarks.get(chosen.zone):null;
 ticket.siegeDispatchAt=Date.now();
 planned.ticket=ticket;fleet.start(slot,planned);persistCampaignOrders();if(slot===0)flight=planned;
 if(!rendered)renderJob.then(ok=>{if(ok&&fleet.slots[slot]===planned){planned.model3d=true;planned.renderer='Live 3D';draw();}});
 if(first){followMarch=slot;note(slot===3?'M4 · Berth IV ready':'M'+(slot+1)+' · Doors opening');$('#flightbar div').style.width='0%';}
 selectEquippedAlternative({busy:true});
 phaseControls();campaign.refresh();
};
$('#close').onclick=()=>{if(objectivePan?.inspect)cancelObjectivePan();$('#details').hidden=true;};
$('#home').onclick=()=>{if(siteCardOpen())return;if(fleet.any())setFollow(false);focusHQ();};
const hqHangarKey=$('#fit'),refreshHQHangarKey=()=>paintHQHangarKey(window,hqHangarKey);
addEventListener(HQ_HANGAR_EVENT,refreshHQHangarKey);refreshHQHangarKey();
hqHangarKey.onclick=()=>{if(siteCardOpen())return;if(ready&&openHQHangar(window))return;if(hqHangarKey.dataset.hqHangar==='true')return;if(fleet.any())setFollow(false);overview();};
const dailyKey=$('#daily-shortcut');
function paintDailyShortcut(){
 if(!dailyKey)return;let bridge,view;
 try{bridge=window.parent!==window&&window.parent.FoundationDailyMissions;if(bridge) view=campaign?.economy?.dailyView?.();}catch{}
 dailyKey.hidden=!bridge||!view;
 if(!view)return;const n=view.claimCount??0,label='Daily Missions'+(n?' · '+n+' claimable':'');dailyKey.dataset.dailyClaims=n?String(n):'';if(dailyKey.getAttribute('aria-label')!==label)dailyKey.setAttribute('aria-label',label);
}
if(dailyKey)dailyKey.onclick=()=>{try{if(ready&&window.parent.FoundationDailyMissions){siteCard.hidden=true;window.parent.FoundationDailyMissions.open('map');}}catch{}};

$('#follow').onclick=()=>setFollow(!follow);
destMenu.onchange=()=>{if(target?.scout&&target.id===destMenu.value)return;pick(placements.find(x=>x.id===destMenu.value),false);};
skinMenu.onchange=()=>{
 if(ready&&campaign&&skinMenu.value!==fleet.skins[selectedMarch]&&!fleet.slots[selectedMarch]){
  const next=skinMenu.value;if(!changeMarchSkin(selectedMarch,next)){skinMenu.value=fleet.skins[selectedMarch];phaseControls();}return;
 }
 if(ashglassIV()&&(selectedMarch===3||skinMenu.value===ASHGLASS_MARCH))skinMenu.value=fleet.skins[selectedMarch];
 const held=campaign?.skinLocked('march-'+selectedMarch)&&campaign.shipState('march-'+selectedMarch).nameId;
 if(held&&shops.has(held))skinMenu.value=held;
 if(skinMenu.value===ASHGLASS_MARCH&&fleet.skins.some((id,n)=>n!==selectedMarch&&id===ASHGLASS_MARCH)){
  skinMenu.value=fleet.skins[selectedMarch];phaseControls();return;
 }
 const s=shops.get(skinMenu.value);if(!s||!ownedShip(s.id)){skinMenu.value=fleet.skins[selectedMarch];return;}const im=image(prefix.fleet+s.url);
 if(!on(im))im.addEventListener('load',phaseControls,{once:true});
 if(!fleet.slots[selectedMarch]){
  const old=fleet.skins[selectedMarch];
  if(s.id===ASHGLASS_MARCH&&old!==ASHGLASS_MARCH)previousMarchSkin.set(selectedMarch,old);
  else if(s.id!==ASHGLASS_MARCH)previousMarchSkin.delete(selectedMarch);
  fleet.skins[selectedMarch]=s.id;
  try{window.localStorage?.setItem('vice-blackout-march-skins-v1',JSON.stringify(fleet.skins));}catch{}
 }
 campaign?.refresh();phaseControls();draw();
};
const touches=new Map();let initial,moved,pinchBase=null,pinchActive=false,pendingPinch=null;
function flushPinch(){
 if(!pendingPinch||!pinchBase)return;
 const b=pendingPinch,a=pinchBase;pendingPinch=null;
 if(fleet.any()&&follow)setFollow(false);
 const c=pinchCamera(a.anchor,a.scale,a.d,b,w,h,bounds);
 center=c.center;scale=c.scale;draw();
}
function endPointer(id){
 if(touches.has(id))flushPinch();
 const wasDown=touches.delete(id);
 if(wasDown)cameraInputUntil=performance.now()+230;
 if(wasDown&&moved){detailSettle=performance.now()+150;draw();}
 if(pinchBase&&touches.size<2){
  pinchBase=null;pinchActive=false;pendingPinch=null;draw();
 }
}
const cluster=()=>{const [a,b]=touches.values();return b?{x:(a[0]+b[0])*.5,y:(a[1]+b[1])*.5,d:Math.hypot(a[0]-b[0],a[1]-b[1])}:{x:a[0],y:a[1],d:0};};
canvas.addEventListener('pointerdown',e=>{if(e.button>0)return;cancelObjectivePan();canvas.setPointerCapture(e.pointerId);if(!touches.size){initial=[e.clientX,e.clientY];moved=false;}touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){moved=true;const start=cluster();pinchBase={...start,scale,anchor:world(start.x,start.y)};pinchActive=false;pendingPinch=null;}});
canvas.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return;
 const xy=touches.get(e.pointerId);if(xy[0]===e.clientX&&xy[1]===e.clientY)return;
 const previous=cluster();touches.set(e.pointerId,[e.clientX,e.clientY]);const b=cluster();
 if(touches.size>1){
  const a=pinchBase;
  if(!a?.d||!b.d||(!pinchActive&&!pinchIntent(a,b)))return;
  // Both reports can arrive inside one display interval. Commit the latest
  // joint state to hit-testing and rendering on the same animation frame.
  if(siteCardOpen())siteCard.hidden=true;
  pinchActive=true;pendingPinch=b;
  return;
 }
 if(!moved&&Math.hypot(b.x-initial[0],b.y-initial[1])<5)return;
 if(!moved&&siteCardOpen())siteCard.hidden=true;
 moved=true;
 if(fleet.any()&&follow)setFollow(false);
 center[0]-=(b.x-previous.x)/scale;center[1]-=(b.y-previous.y)/scale;bound();draw();
});
canvas.addEventListener('pointerup',e=>{if(touches.has(e.pointerId)&&touches.size===1&&!moved)inspect(e.clientX,e.clientY);endPointer(e.pointerId);if(!touches.size)draw();});
for(const s of ['pointercancel','lostpointercapture'])canvas.addEventListener(s,e=>endPointer(e.pointerId));
canvas.addEventListener('wheel',e=>{e.preventDefault();if(siteCardOpen())siteCard.hidden=true;if(fleet.any()&&follow)setFollow(false);cameraInputUntil=performance.now()+90;zoom(Math.exp(-.00145*e.deltaY),e.clientX,e.clientY);},{passive:false});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&objectivePan){const sitePan=objectivePan.inspect;cancelObjectivePan();e.preventDefault();if(!sitePan)return;}
 if(e.key==='Escape'&&fleetDrawer.close()){e.preventDefault();return;}
 if(e.key!=='Escape'||!siteCardOpen())return;
 e.preventDefault();siteCard.hidden=true;canvas.focus({preventScroll:true});draw();
});
canvas.addEventListener('keydown',e=>{
 if(siteCardOpen())return;
 let d=21/scale;k(e.key);
 function k(id){if(id==='ArrowRight')center[0]+=d;else if(id==='ArrowLeft')center[0]-=d;else if(id==='ArrowDown')center[1]+=d;else if(id==='ArrowUp')center[1]-=d;else return;cancelObjectivePan();e.preventDefault();if(fleet.any())setFollow(false);bound();draw();}
});
addEventListener('resize',shellSize);
shellSize();requestAnimationFrame(loop);
function rebuildDestinations(){
 if(!campaign)return;
 const previous=target?.id;
 const order=sites.filter(t=>t.id!=='hq'&&campaign.known(t)).sort((a,b)=>Math.hypot(a.u-hq.u,a.v-hq.v)-Math.hypot(b.u-hq.u,b.v-hq.v));
 destMenu.replaceChildren();
 if(target?.scout)destMenu.add(new Option(target.name,target.id,true,true));
 for(const z of order){
  const g=document.createElement('optgroup');g.label=z.name;
  for(const p of placements.filter(k=>k.zone===z.id&&campaign.see(k)).sort((a,b)=>a.role==='heart'?1:b.role==='heart'?-1:a.name.localeCompare(b.name)))g.append(new Option(p.name,p.id));
  if(g.childElementCount)destMenu.append(g);
 }
 if(previous)destMenu.value=previous;
}
const savedAppearanceReady=ashglass.load();
Promise.all([j(prefix.buildings+'manifest.json?rev=foundry-native-realism-24-v1'),j(prefix.fleet+'manifest-v7.json?rev=redwing-codex-1&satin-codex-v2&fleet-realism-v1'),j(prefix.earth+'earth-sharp-v6.json?rev=fleet-hq-finish-v2'),j('assets/blackout-rails/manifest.json').catch(()=>({})),j(prefix.fleet+'ashglass-march.json?rev=alpha-finish&satin-codex-v2&fleet-realism-v1').catch(()=>null)]).then(async data=>{
 [buildings,ships,earth,darkRails,ashglassMarch]=data;
 for(const id of ['cauter','driftgate','rivet-ward','northwest-shards','north-watch'])if(darkRails[id])image('assets/blackout-rails/'+darkRails[id].low);
 const {sprites}=buildings;
 for(const a of ships.ships){shops.set(a.id,a);skinMenu.add(new Option(a.name+' · '+cosmeticBonusCopy('ship',a.id),a.id));}
 skinMenu.value=ships.ships.find(s=>s.name.toLowerCase().includes('redwing'))?.id??ships.ships[0].id;
 campaign=createCampaign({atlas,placements,home:hq,homeFleet:()=>fleet.skins.slice(0,marchCount()).map((shipId,i)=>({id:'march-'+i,shipId})),readPlayerHQ,onTestHQChange:()=>{phaseControls();rebuildDestinations();},choose:chooseObjective,chooseScout:chooseObjective,dirty:draw,activeShip:()=>skinMenu.value,activeHull:()=>'march-'+selectedMarch,isBusy:()=>!!fleet.slots[selectedMarch]||launchPending,hasFlights:()=>fleet.any()||launchPending,trackingBlocked:()=>launchPending||ashglass.blocking,hasReadyMarch:()=>fleet.slots.some((plan,i)=>i<marchCount()&&!plan&&campaign?.shipReady('march-'+i)!==false),mapTargetAssigned:(zone,id)=>fleet.slots.some(plan=>!plan?.resolved&&plan?.target?.zone===zone&&plan?.target?.id===id)});
  fleet.skins[0]=skinMenu.value;
 fleet.skins[1]=ships.ships.find(s=>s.name.toLowerCase().includes('aster'))?.id??'';
 fleet.skins[2]=ships.ships.find(s=>s.name.toLowerCase().includes('kestrel'))?.id??'';
 // Preserve the test player's configured fleet across this new visual revision.
 let storedSkins=null;try{storedSkins=JSON.parse(window.localStorage?.getItem('vice-blackout-march-skins-v1')??'null');}catch{}
 if(Array.isArray(storedSkins)&&storedSkins.includes(ASHGLASS_MARCH)&&ashglassMarch?.id===ASHGLASS_MARCH){
  shops.set(ASHGLASS_MARCH,ashglassMarch);ashglassOption=new Option(ashglassMarch.name,ASHGLASS_MARCH);skinMenu.add(ashglassOption);
 }
 if(Array.isArray(storedSkins)){
  const pool=[...shops.keys()].filter(id=>ownedShip(id)&&(id!==ASHGLASS_MARCH||storedSkins.includes(id)));
  const reserved=new Set(storedSkins.slice(0,fleet.size).filter(id=>pool.includes(id)));
  const used=new Set();
  for(let n=0;n<fleet.size;n++){
   const preferred=storedSkins[n];
   fleet.skins[n]=pool.includes(preferred)&&!used.has(preferred)?preferred:
    [fleet.skins[n],...pool].find(id=>pool.includes(id)&&!reserved.has(id)&&!used.has(id))??pool.find(id=>!used.has(id))??'';
   used.add(fleet.skins[n]);
  }
  skinMenu.value=fleet.skins[0];
 }
 if(!fleet.skins[3])fleet.skins[3]=[...shops.keys()].find(id=>ownedShip(id)&&!fleet.skins.includes(id))??'';
 await savedAppearanceReady;
 if(ashglassIV())ensureSablewingIV();
 else if(ashglassMarch?.id===ASHGLASS_MARCH){image(prefix.fleet+ashglassMarch.url);void prepare3d(ASHGLASS_MARCH).then(ok=>{sablewingLive=ok;});}
 try{resumeOrders({core,storage:window.localStorage,campaign,shops,fleet,count:ashglass.state.current.district==='Crownline'?4:marchCount(),landmarks,prepare:k=>image(prefix.fleet+shops.get(k).url)});for(const plan of fleet.slots)if(plan&&!plan.resolved){if(plan.task==='attack'||plan.task==='recover')scoutVisual.warm(scoutVariant(plan.task==='attack'&&!plan.target.facility?landmarks.get(plan.target.zone)??plan.target:plan.target));}flight=fleet.slots[0]}catch{}
 // Old saved orders keep their exact approach and mission data; refresh only this display label.
 const yard=placements.find(p=>p.id==='west-front-atlas-relay');
 if(yard)for(const p of fleet.slots)if(p?.target?.id===yard.id&&p.target.name!==yard.name)p.target={...p.target,name:yard.name};
 const start=placements.find(p=>p.id==='siltstep-atlas-relay'&&campaign.button(p)==='Gather relay')??placements.find(p=>p.zone==='morrow'&&campaign.button(p)==='Gather')??placements.find(p=>campaign.button(p)==='Gather')??placements.find(campaign.see);
 if(!pendingTrack)pick(start,false);rebuildDestinations();skinMenu.onchange();
 const pictures=[image(prefix.buildings+buildings.image),image(prefix.buildings+'stream-buildings-offline.webp'),image(prefix.fleet+shops.get(skinMenu.value).url)];
 if(ashglass.state.current.hangar==='breakwater')pictures.push(image(prefix.earth+earth.poster));
 // Decode only the tiny front-glass overlays so a first zoom cannot flash stock purple.
 const frontReady=['static','motion','motionhd','motionxl'].flatMap(key=>['dark','green','red'].map(kind=>image(prefix.buildings+heartFrontURL(key,kind)+(kind==='green'?'?rev=brighter2':kind==='red'?'?rev=reboot-1':''))));
 const [ok]=await Promise.all([Promise.allSettled(pictures.map(p=>p.decode())),Promise.allSettled(frontReady.map(p=>p.decode()))]);
 if(ok.some(r=>r.status==='rejected')){note('Some art didn’t load. Please refresh.');return;}
 ready=true;selectEquippedAlternative();phaseControls();document.body.dataset.ready='true';note('Ready · HQ');
 if(pendingTrack)chooseObjective(pendingTrack,{tracked:true});
 // Read-only dock view; this does not dispatch, repair or write a save.
 window.FoundationScoutVisibility=()=>({version:'visible-15',reduced:reduced.matches,count:Number(document.body.dataset.aiScoutCount??0),rendered:Number(document.body.dataset.aiScoutRendered??0),queued:!!scoutStories.peek(),siteId:scoutStories.peek()?.siteId??null,view:mapExposed()});
 window.FoundationFleetWorkshop=Object.freeze({
  equip:(slot,id)=>{const v=campaign.economy.shipWorkshopView();if(!v?.ships.some(s=>s.id===id&&s.unlocked))return false;return changeMarchSkin(slot,id);},
  quote:(slot,id)=>fleetAssignment(slot,id),
  slots:()=>fleet.skins.slice(0,marchCount()).map((id,i)=>({slot:i,id,available:!fleet.slots[i]&&!campaign.skinLocked('march-'+i)}))
 });
 // Selecting a real site from the new world opens the original authoritative action card.
 window.FoundationSelectFieldSite=id=>{
  if(!ready||typeof id!=='string')return false;
  const p=placements.find(x=>x.id===id);
  if(!p)return false;
  if(campaign.see(p)){pick(p,true);return true;}
  const d=zones.get(p.zone);
  if(!d)return false;
  chooseObjective({id:'scout-'+d.id,role:'beacon',zone:d.id,name:'Scout '+d.name,u:d.u,v:d.v,scout:true,flightPoint:[d.u,d.v],orbitLimit:0});
  return true;
 };
 window.FoundationFieldSites=()=>placements.map(p=>({id:p.id,zone:p.zone,name:p.name,role:p.role}));
 window.FoundationCoastSite=id=>{
  const p=placements.find(x=>x.id===id); if(!p||!ready)return null;
  const known=campaign.known(p.zone),visible=campaign.see(p),d=zones.get(p.zone);
  const target=visible?p:{id:'scout-'+d.id,role:'beacon',zone:d.id,name:'Scout '+d.name,u:d.u,v:d.v,scout:true};
  const permission=campaign.usable(target);
  return {id:p.id,zone:p.zone,name:p.name,role:p.role,known,visible,action:campaign.action(target),permission,reason:permission.ok?'':campaign.reason(permission),status:{cleared:campaign.cleared(p.zone),offline:campaign.offline(p),boost:campaign.bonus(p)??null}};
 };
 window.FoundationCoastStatus=()=>{const s=campaign.status();return {objectives:s.objectives,discovered:s.discovered,hq:s.hq,facility:campaign.economy.facilityView(),resources:s.resources,owned:s.owned,district:ashglass.state.current.district,hangar:ashglass.state.current.hangar,discoveryTimes:s.discoveryTimes??{},reports:campaign.economy.mailView().map(m=>({id:m.id,targetId:m.targetId,districtId:m.districtId,at:m.at,type:m.type,outcome:m.outcome}))}};
 window.FoundationCoastTrack=()=>{if(!ready)return false;$('#emp-mission').click();return true;};
 window.FoundationCoastSelection=()=>target?{id:target.id,zone:target.zone,scout:!!target.scout}:null;
 window.FoundationCoastDialog=()=>Boolean(siteCardOpen()||launchPending||document.querySelector('dialog[open]')||!$('#fleet-drawer').hidden);
 window.FoundationCoastFlights=()=>{
  const clock=performance.now();return fleet.slots.flatMap((f,slot)=>{
   if(!f)return [];const pose=marchPose(f,clock,core.sample),t=pose.t;
   const phase=pose.queued?'queued':t<f.ts[1]?'opening':t<f.ts[3]?'outbound':t<f.ts[4]?'work':t<f.ts[6]?'returning':'closing';
   const bounds=phase==='opening'?[0,f.ts[1]]:phase==='outbound'?[f.ts[1],f.ts[3]]:phase==='work'?[f.ts[3],f.ts[4]]:phase==='returning'?[f.ts[4],f.ts[6]]:[f.ts[6],f.ts[7]];
   const progress=Math.max(0,Math.min(1,(t-bounds[0])/Math.max(1,bounds[1]-bounds[0])));
   return [{slot,task:f.task,targetId:f.target.id,zone:f.target.zone,ship:f.ship,phase,progress,resolved:!!f.resolved}];
  });
 };
 window.FoundationDockStatus=()=>{
  const s=campaign.status(),clock=performance.now(),wall=Date.now();
  return {objective:$('#emp-objective')?.textContent??'',hq:s.hq,resources:s.resources,shipModules:campaign.shipInventory?.()??[],empModules:campaign.empInventory?.()??[],
   clears:s.objectives.length,charted:s.discovered.length,
   flights:fleet.slots.filter(Boolean).map(f=>{
    const pose=core.sample(f,clock);
    return {name:shops.get(f.ship)?.name??'March',label:f.target?.name??pose.phase??'In flight',
       arrivalAt:wall+Math.max(0,f.epoch+f.ts[7]-clock)};
   })};
 };
 // Independent small HUD reading. No Ops data or Flight Division labels change.
 window.FoundationMapMarchStatus=()=>{
  const clock=performance.now();
  return fleet.slots.flatMap((f,slot)=>{
   if(!f)return [];
   const row=mapMarchStatus(f,marchPose(f,clock,core.sample),clock,slot,shops.get(f.ship)?.name);
   return row?[{...row,focusToken:mapMarchFocusToken(f)}]:[];
  });
 };
 window.FoundationFocusMapMarch=(slot,token)=>{
  if(document.documentElement.classList.contains('coast-engine'))return window.parent.BreakwaterMapShell?.focusMarch(slot)??false;
  window.parent.BreakwaterMapShell?.field();
  if(!ready||document.hidden||!center)return false;
  const plan=matchingMarch(fleet.slots,slot,token);
  if(!plan)return false;
  const now=performance.now(),sample=marchPose(plan,now,core.sample);
  if(sample.done)return false;
  siteCard.hidden=true;setFollow(true);followMarch=slot;
  marchHudFocus=beginMarchFocus(plan,slot===3?padPose(sample):sample,center,scale,now,reduced.matches);
  return true;
 };
 window.ViceEmberAppearance=Object.freeze({
  setAshglassMarch,
  equipAshglassMarch:()=>changeMarchSkin(selectedMarch,ASHGLASS_MARCH)
 });
}).catch(e=>{console.error(e);note('Could not load Ember Frontier.');});
