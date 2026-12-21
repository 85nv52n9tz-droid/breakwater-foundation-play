import {drawHeartFront,heartFrontURL,heartFrontState,makeHeartMotion} from './heart-health.mjs?rev=reboot-1-idle-1';
const heartMotion=makeHeartMotion();
import {fanPixel} from './heart-pulse-visual.mjs?rev=tail-chase-1';
import {arrival as ashglassArrival,seconds as ashglassArrivalSeconds} from './ashglass-arrival.mjs';
import {padPose,berth,berthHQClearance,lightPad,persistOrders,resumeOrders} from './berth.mjs?rev=heart-tail-volley-5';
import {createAshglassPreview} from './ashglass-preview.mjs?rev=foundation-cosmetics-4-native-cosmetics-2';
import {drawCombatSurge,paintVolleyImpact} from './combat-surge.mjs?rev=tail-chase-1';
import {drawCombatIndicator,combatIndicatorVisible} from './combat-indicator.mjs';
import {createFleetDrawer} from './fleet-drawer.mjs?rev=foundation-catalog-1';
import {drawWorkFinish} from './work-finish.mjs?rev=3';
import {siteCardLayout,siteCardTheme} from './site-card.mjs';
import {trackedCenter,trackDuration,trackSample,trackedCard} from './objective-track.mjs?v=1';
import {breakwaterSurgeEnvelope,formatSurgeEta} from './grid-surge.mjs?rev=13';
import {makeSurgeVisual} from './surge-visual.mjs?rev=gentle-wake-1';
import {makeSurgeTimerList} from './surge-timers.mjs';
const paintSurge=makeSurgeVisual();
import {createCampaign} from './campaign-ui.mjs?rev=heart-health-hq-plus-2-reboot-1-tail-chase-1-track-1';
import {createMarchSlots} from './march-slots.mjs';
import {drawWorkEffect} from './work-effects.mjs?rev=33';
import {reserveHangar,marchPose} from './hangar-traffic.mjs?rev=heart-tail-1';
import {paintPose} from './fleet-gl/fallback-pose.mjs';
import {createDataColumn} from './fleet-gl/data-column.mjs?rev=9';
import {chooseBuildingDetail,cameraZoom,shipCameraCenter,pinchIntent,pinchCamera,stableMapRatio,reuseCameraScene} from './map-zoom.mjs?rev=36';
const $=s=>document.querySelector(s),canvas=$('#land'),layer=$('#actors'),act=layer.getContext('2d');
// Keep terrain and its anchored models in one presented surface. The lower-resolution
// terrain is cached offscreen and repainted only when camera or visible tiles change.
const landCache=document.createElement('canvas'),ctx=landCache.getContext('2d');
const {sites,bounds}=atlas,hq=sites.find(d=>d.id==='hq'),zones=new Map(sites.map(d=>[d.id,d]));
const colors={home:'#ffcb82',occupied:'#e88a6f',ordinary:'#e8dcc0',reclaimed:'#a8c9ac'};
const objectivePanel=$('#empPanel'),siteCard=$('#details');
const siteCardOpen=()=>!siteCard.hidden&&siteCard.dataset.transition!=='dispatch';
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
 if(type==='gather'&&Number.isSafeInteger(outcome.amount)&&outcome.amount>0)return [['gather-haul',outcome.amount]];
 if(type==='scout')return [['recon',1]];
 if(type==='support-offline')return [['assault',1]];
 if(type==='heart-offline')return outcome.firstClear?[['assault',1],['campaign',1]]:[['assault',1]];
 if(type==='recovery'&&outcome.obtained)return [['campaign',1]];
 return [];
}
function recordSiegeDock(plan,frameAt){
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
const ASHGLASS_MARCH='ashglass-sablewing';
let ashglassMarch=null,ashglassOption=null;
const previousMarchSkin=new Map();
const fleet=createMarchSlots(4),marchButtons=[...document.querySelectorAll('[data-march]')];
const ashglassIV=()=>ashglass.state.current.district==='ashglass';
const marchCount=()=>ashglassIV()||!!fleet.slots[3]?4:3;
let ashglassRevealAt=null,sablewingLive=false;
const sablewingDemo={ship:ASHGLASS_MARCH,slot:3,model3d:false,exactBank:true};
let selectedMarch=0,followMarch=0,cameraMarch=-1,followSince=0;
const landmarks=new Map();
for(const b of placements){const old=landmarks.get(b.zone);if(!old||b.role==='heart'||old.role!=='heart'&&b.bw*b.bd>old.bw*old.bd)landmarks.set(b.zone,b);}
const AIR=$('#flightSprite'),air=AIR.getContext('2d'),tiles=new Map();
const apron=44,buildingDetail=new Map(),buildingUltra=new Map();let viewSnapshot=null,lastRasterAt=0,detailDirty=true,pinchStarted=0,detailSettle=0,cameraInputUntil=0;
const stillRates={earth:1.69,buildings:1.55};
const terrainTile={size:1024,unit:5,cols:8,rows:5,threshold:2.8};
let lastStatusDraw=0,launchPending=false,flight3d=null;
const SOLID=$('#flightModel');
let flight3dLoad;
async function prepare3d(id){
 if(!flight3dLoad){
  flight3dLoad=import('./fleet-gl/fleet-live.mjs?rev=alpha-lossless-1').then(m=>flight3d=m.createFleetLive(SOLID)).catch(()=>null);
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
function highDetail(left,top,right,bottom,x,y){
 const d=terrainTile;
 if(scale*ratio<d.threshold)return 0;
 const a=Math.max(0,Math.floor(left*d.unit/d.size)),b=Math.max(0,Math.floor(top*d.unit/d.size));
 const c=Math.min(d.cols-1,Math.floor(right*d.unit/d.size)),e=Math.min(d.rows-1,Math.floor(bottom*d.unit/d.size));
 let n=0;
 for(let row=b;row<=e;row++)for(let col=a;col<=c;col++){
   const k=col+'-'+row;
   let o=tiles.get(k);
   if(!o){
    o=new Image();o.decoding='async';o.onload=()=>{detailDirty=true;};o.src='clifftop-detail/'+k+'.webp';
    tiles.set(k,o);
   }else{tiles.delete(k);tiles.set(k,o);}
   if(on(o)){
    const px=col*d.size,py=row*d.size;
    ctx.drawImage(o,x+px*scale/d.unit,y+py*scale/d.unit,o.naturalWidth*scale/d.unit,o.naturalHeight*scale/d.unit);
    n++;
   }
 }
 while(tiles.size>Math.max(16,(c-a+1)*(e-b+1)+3))tiles.delete(tiles.keys().next().value);
 return n;
}
function paintBase(){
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
    const total=highDetail(left,top,right,bottom,x,y);
    if(canvas.dataset.detail!==String(total))canvas.dataset.detail=String(total);
  }
 }
 baseDirty=false;detailDirty=false;
}
function image(path){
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
small.onload=large.onload=()=>{detailDirty=true;};small.src='clifftops-map.webp';
function sizeActorBuffer(){
 const fullW=w+2*apron,fullH=h+2*apron;
 actorRatio=stableMapRatio(fullW,fullH,isMobile(),devicePixelRatio);
 const W=Math.round(fullW*actorRatio),H=Math.round(fullH*actorRatio);
 if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H;return true;}return false;
}
function shellSize(){
 w=innerWidth;h=innerHeight;
 const fullW=w+2*apron,fullH=h+2*apron;
 ratio=Math.min(1.72,devicePixelRatio||1,Math.sqrt(2.2e6/(fullW*fullH)));

 landCache.width=Math.round(fullW*ratio);landCache.height=Math.round(fullH*ratio);
 sizeActorBuffer();
 Object.assign(layer.style,{left:-apron+'px',top:-apron+'px',width:fullW+'px',height:fullH+'px',transform:'none'});
 viewSnapshot=null;detailDirty=true;
 if(!center)focusHQ();
 if(siteCardOpen()&&target)placeSiteCard(target,true);
 draw();
}
function focusHQ(){cancelObjectivePan();center=[hq.u,hq.v+22];scale=w<650?Math.min(2.75,(w-22)/152):Math.min(2.88,(h-172)/207);scale=Math.max(1.15,scale);draw();}
function overview(){cancelObjectivePan();center=[bounds.x+bounds.w/2,bounds.y+bounds.h/2];scale=Math.max(.175,Math.min((w-22)/bounds.w,(h-154)/bounds.h));draw();}
function setFollow(v){if(v)cancelObjectivePan();if(v&&!follow)cameraMarch=-1;follow=v;$('#follow').setAttribute('aria-pressed',String(v));}
function zoom(f,x=w/2,y=h/2){
 cancelObjectivePan();
 const c=cameraZoom(center,scale,scale*f,[x,y],w,h,bounds);center=c.center;scale=c.scale;detailSettle=performance.now()+150;draw();
}
function note(text){if(text===activeLabel)return;activeLabel=text;state.textContent=text;}
function phaseControls(){
 const selected=skinMenu.value&&shops.get(skinMenu.value);const art=selected&&image(prefix.fleet+selected.url);
 const busy=fleet.slots[selectedMarch],skinLocked=campaign?.skinLocked('march-'+selectedMarch),all=fleet.count()===marchCount();
 const permitted=target&&campaign?.usable(target);
 const label=ashglass.blocking?'District assembly':all?'All marches out':permitted?.reason==='ship-repairing'?'Ship repairing':launchPending?'Preparing…':campaign?.button(target)??'Dispatch';
 $('#action').disabled=!ready||all||launchPending||ashglass.blocking||!target||!on(art)||!permitted?.ok;
 $('#action').textContent=label;
 const desc=$('#desc');
 const problem=target&&permitted&&!permitted.ok?campaign.reason(permitted):siteDispatchFailure?.id===target?.id?siteDispatchFailure?.message:'';
 desc.hidden=!problem;if(problem)desc.textContent=problem;
 skinMenu.disabled=!!busy||launchPending||!!skinLocked||(ashglassIV()&&selectedMarch===3);
 if(ashglassOption)ashglassOption.disabled=ashglassIV()&&selectedMarch!==3;
 skinMenu.title=skinLocked?'Repair shield and hull to 100% to change skin':'March skin';
 for(let n=0;n<fleet.size;n++){
  const button=marchButtons[n],plan=fleet.slots[n];
  button.hidden=n>=marchCount();button.disabled=launchPending||button.hidden;button.dataset.active=String(!!plan);button.setAttribute('aria-pressed',String(n===selectedMarch));
  button.textContent=(n+1)+' · '+(plan?.uiPhase??(plan?'Away':campaign?.shipReady('march-'+n)===false?'Repairing':'Ready'));
  button.title=plan?'Follow '+plan.target.name:'Select march '+(n+1);
 }
 fleetDrawer.update();ashglass.update();
}
function selectMarch(n,focus=false){
 if(n>=marchCount())return;selectedMarch=n;
 const plan=fleet.slots[n];
 const held=campaign?.skinLocked('march-'+n)&&campaign.shipState('march-'+n).nameId;
 const options=[...shops.keys()].filter(id=>!fleet.activeSkin(id,n));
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
 if(target!==pan.target)return;
 openInfo(pan.target,'tracked');
 const action=$('#action');
 if(pan.fromTrackKeyboard&&document.activeElement===$('#emp-mission')&&!action.disabled)
  action.focus({preventScroll:true});
}
function tickObjectivePan(time){
 const pan=objectivePan;if(!pan)return;
 const frame=trackSample(pan.from,pan.to,pan.start,reduced.matches?0:pan.duration,time);
 center=frame.center;draw();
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
function placeSiteCard(t,reveal=false){
 const roof=t.v-(t.height??8)*.60;
 let [x,y]=position(t.u,roof);
 const cw=siteCard.offsetWidth,ch=siteCard.offsetHeight;
 const tracked=siteCard.dataset.placement==='tracked';
 if(reveal&&!tracked){
  const tx=limited(x,32,Math.max(32,w-32)),ty=limited(y,Math.min(h*.68,ch+36),Math.max(ch+36,h-72));
  if(x!==tx||y!==ty){
   center[0]+=(x-tx)/scale;center[1]+=(y-ty)/scale;bound();
   [x,y]=position(t.u,roof);draw();
  }
 }
 const pos=tracked
  ?trackedCard({x,y,groundY:position(t.u,t.v)[1],width:w,height:h,dockTop:dockTop(),cardWidth:cw,cardHeight:ch})
  :siteCardLayout({x,y,width:w,height:h,cardWidth:cw,cardHeight:ch});
 if(pos.opensBelow)siteCard.dataset.pinEdge='top';else delete siteCard.dataset.pinEdge;
 Object.assign(siteCard.style,{left:pos.left+'px',top:pos.top+'px'});
 siteCard.style.setProperty('--pin',pos.pin+'px');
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
 $('#status').textContent=({heart:'AI HOSTILE',support:'AI HOSTILE',gather:'SALVAGE LINK',scout:'FIELD SCAN'})[siteCard.dataset.theme];
 placeSiteCard(t,opening);
}
function pick(t,info=false){
 if(!t)return;
 cancelObjectivePan();
 siteDispatchFailure=null;target=t;campaign?.select(t);if(!t.scout)destMenu.value=t.id;phaseControls();if(info)openInfo(t,'normal');draw();
}
function inspect(x,y){
 const v=world(x,y);
 if(Math.hypot(v[0]-hq.u,v[1]-hq.v)<6.5){focusHQ();$('#details').hidden=true;return;}
 let best=null,val=Infinity;
 for(const p of placements){
  if(campaign&&!campaign.see(p))continue;
  const [sx,sy]=position(p.u,p.v);
  const rx=Math.max(10,Math.min(94,(p.bw*.54+p.bd*.22)*scale)),ry=Math.max(11,Math.min(125,(p.bd*.40+p.height*.46)*scale));
  const near=Math.hypot((x-sx)/rx,(y-sy+p.height*.40*scale)/ry);
  if(near<val&&near<=1){best=p;val=near;}
 }
 if(best)pick(best,true);else{$('#details').hidden=true;if(campaign?.fogged(...v))campaign.blockedClick();}
}
function svgArc(cx,cy,rad,stroke,fill){
 act.beginPath();act.ellipse(cx,cy,rad,rad*.51,0,0,2*Math.PI);
 if(fill){act.fillStyle=fill;act.fill()}
 if(stroke){act.lineWidth=1;act.strokeStyle=stroke;act.stroke()}
}
function model(p,t,engaging=false,wall=Date.now()){
 const s=buildings?.sprites[p.role],img=s&&image(prefix.buildings+(buildings.image));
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
 const phase=isHeart?heartMotion(p.id,t,hp,offline,reduced.matches,stillRates.buildings,s.cycleSeconds,offset):
  offline?0:((t*.001*stillRates.buildings+offset)%s.cycleSeconds)/s.cycleSeconds;
 const demand=pix*actorRatio, wantHD=s.motionHD, wantXL=s.motionXL;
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
  if(q.id==='breakwater'||!ashglass.drawHangar(act,slot,at,scale,q.alpha,q.dy,q.id)){
   act.save();act.globalAlpha=q.alpha;
   drawBreakwaterHQ(t,slot,{...box,top:box.top-q.dy});
   act.restore();
  }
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
 const angle=Math.atan2(s.dir[1],s.dir[0]),bank=smoothBank(f,s,t),power=reduced.matches?0:(s.exhaust??0),dim=core.displaySize(scale,s.body);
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
 const [x,y]=q(s.p),dim=core.displaySize(scale,s.body),alt=(s.altitude??0)*scale,heading=Math.atan2(s.dir[1],s.dir[0]);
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
 const y=groundY-(s.altitude??0)*scale+Math.max(1.3,scale*1.5);
 if(Math.max(x,bx)<-22||Math.min(x,bx)>w+22||Math.max(y,by)<-22||Math.min(y,by)>h+22)return;
 const remain=(plan.contactMs==null?plan.ts[4]:plan.ts[3]+plan.contactMs)-s.t;if(remain<=0)return;
 const spec={kind:plan.task,ship:[x,y],target:[bx,by],scale,time:t,age:s.t-plan.ts[3],remain,heart:plan.target.role==='heart',reduced:reduced.matches};
 drawWorkFinish(act,{...spec,textures:plan.task==='attack'?readySurgeTextures():null});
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
const surgeAlert=$('#grid-surge-alert'),surgeClock=$('#grid-surge-clock'),updateSurgeTimers=makeSurgeTimerList(surgeClock);
let priorSurgeStack=-1;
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
 for(const surge of surges)paintSurge(act,surge,{...fx,depthPass:'front',paintHQScan:(y,opacity)=>{if(!transition&&ashglass.state.current.hangar==='breakwater')paintHQScan(box,y,opacity);},paintHQFlash:(x,y,opacity)=>{if(!transition&&ashglass.state.current.hangar==='breakwater')paintHQFlash(box,x,y,opacity);}},reduced.matches);
 const surge=surges[0]??(siteCardOpen()?campaign?.surgePreview(target):null);
 const phase=surge?.phase??'',id=surge?surge.id+':'+(surge.start??'target'):'';
 if(phase!==surgePhase||id!==surgeIdentity){
  surgePhase=phase;surgeIdentity=id;surgeAlert.dataset.phase=phase;surgeOpenUntil=t+5500;
  surgeAlert.querySelector('strong').textContent=({warning:'Shutdown arms a counterattack',offline:'Raid armed',primed:'Heart powering up',incoming:`Incoming attack · Tier ${surge?.tier??1}`,impact:'Surge reached Breakwater'})[phase]??'';
  surgeAlert.title=surge?`${surge.name} · Tier ${surge.tier}`:'';
 }
 surgeAlert.hidden=!surge||t>=surgeOpenUntil;
 const countdown=surgeAlert.querySelector('.surge-eta');
 const eta=phase==='primed'||phase==='offline'?`Launch in ${formatSurgeEta(surge.seconds)}`:phase==='incoming'?`HQ arrival in ${formatSurgeEta(surge.seconds)}`:'';
 if(countdown.textContent!==eta)countdown.textContent=eta;
 const rowCount=updateSurgeTimers(surges),stack=Math.min(4,rowCount);
 if(stack!==priorSurgeStack){
  priorSurgeStack=stack;
  surgeAlert.style.setProperty('--surge-offset',stack?(stack*25+12)+'px':'0px');
 }
 for(let n=0;n<fleet.size;n++){volleyTiles[n].canvas.hidden=true;if(fleet.slots[n]){workEffect(fleet.slots[n],poses[n],t);if(fleet.slots[n].task==='attack')drawReturnFire(fleet.slots[n],poses[n]);}}

 const labelFade=surges.reduce((fade,s)=>Math.min(fade,s.phase==='impact'
  ?limited((s.impact-.70)*3.34,0,1)
  :s.phase==='incoming'?1-limited((s.progress-.89)/.11,0,1):1),1);
 if(labelFade>.01&&!transition){
  act.save();act.globalAlpha=labelFade;
  if(scale<.65)write({...hq,v:hq.v-30},ashglass.state.current.hangar==='ashglass'?'Ashglass Vault HQ':ashglass.state.current.hangar==='breakwater'?'Breakwater HQ':ashglass.state.current.hangar+' HQ',colors.home);
  else if(scale>=.85)write({...hq,v:hq.v-30},ashglass.state.current.hangar==='ashglass'?'Ashglass Vault HQ':ashglass.state.current.hangar==='breakwater'?'Breakwater HQ':ashglass.state.current.hangar+' HQ',colors.home);
  act.restore();
 }
 if(target&&!target.scout&&campaign?.see(target)&&scale>1&&$('#details').hidden&&!flight)write({...target,v:target.v-10.1},target.name,colors[target.faction]);
}
function canChangeMarchSkin(n,id){
 if(ashglassIV()&&(n===3||id===ASHGLASS_MARCH))return false;
 return n<marchCount()&&ready&&!launchPending&&!fleet.slots[n]&&!campaign.skinLocked('march-'+n)&&shops.has(id)&&!fleet.skins.some((v,i)=>v===id&&i!==n)&&!fleet.activeSkin(id,n);
}
function changeMarchSkin(n,id){
 if(ashglassIV()&&(n===3||id===ASHGLASS_MARCH))return n===3&&id===ASHGLASS_MARCH&&fleet.skins[3]===id;
 if(!canChangeMarchSkin(n,id))return false;
 if(fleet.skins[n]===id)return true;
 selectMarch(n);skinMenu.value=id;skinMenu.onchange();
 return fleet.skins[n]===id;
}
function ensureSablewingIV(){
 if(ashglassMarch?.id!==ASHGLASS_MARCH)return;
 if(!ashglassOption){
  shops.set(ASHGLASS_MARCH,ashglassMarch);
  ashglassOption=new Option(ashglassMarch.name,ASHGLASS_MARCH);skinMenu.add(ashglassOption);
 }
 const former=fleet.skins.slice(0,3).indexOf(ASHGLASS_MARCH);
 if(former>=0){
  fleet.skins[former]=previousMarchSkin.get(former)??[...shops.keys()].find(id=>id!==ASHGLASS_MARCH&&!fleet.skins.slice(0,3).includes(id));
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
  const options=[...shops.keys()].filter(id=>id!==ASHGLASS_MARCH&&!fleet.skins.some((s,n)=>s===id&&n!==slot)&&!fleet.activeSkin(id,slot));
  const replacement=options.includes(original)?original:options[0];
  if(!replacement)return false;
  const selected=selectedMarch;
  if(!changeMarchSkin(slot,replacement))return false;
  if(selected!==slot)selectMarch(selected);
 }
 shops.delete(ASHGLASS_MARCH);ashglassOption.remove();ashglassOption=null;
 phaseControls();return true;
}
const fleetDrawer=createFleetDrawer({
 snapshot:()=>({ready,launchPending,skins:fleet.skins.slice(0,marchCount()),reserved:fleet.skins,plans:fleet.slots.slice(0,marchCount()),selected:selectedMarch,shops,rows:(campaign?.repairRows()??[]).filter(r=>marchCount()===4||r.id!=="march-3"),
  canEquip:canChangeMarchSkin,locked:n=>campaign?.skinLocked('march-'+n)??false,canLaunch:n=>campaign?.shipReady('march-'+n)??true}),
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
  const [x,y0]=q(p.p),y=y0-(p.altitude??0)*scale-Math.max(10,core.displaySize(scale,p.body)*.36);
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
 const source=fanShot&&heart?fanPixel(position(o.u,o.v),buildings.cellSize*scale*(o.sc??1)*PLANE/buildings.defaultScalePixelsPerWorldUnit,heart.anchor):position(o.u,o.v-(o.height??17)*.64);
 const cover=flightVisualPlacement(plan,p,core.displaySize(scale,p.body),x,y-(p.altitude??0)*scale);
 const ship=[cover.x,cover.y],shield=campaign.shipState('march-'+plan.slot).shield>0;
 const tile=volleyTiles[plan.slot];
 drawCombatSurge(act,{source,ship,age:p.t-plan.ts[3],limit:plan.contactMs,volleyMs:plan.volleyMs,fanShot,dir:p.dir,shipSize:cover.dim,tailDamage:plan.tailDamage,
  orbitSample:plan.orbit?lag=>{
   const sample=core.sample(plan,plan.epoch+Math.max(plan.ts[3],p.t-lag));
   const [ox,oy]=q(sample.p);return [ox,oy-(sample.altitude??0)*scale];
  }:undefined,scale,w,h,reduced:reduced.matches,shield,textures:readySurgeTextures(),
  onImpact:tile?.ctx?(impact,at=ship,follow=false)=>{
   const {canvas,ctx}=tile,half=56;ctx.clearRect(0,0,112,112);
   paintVolleyImpact(ctx,{source:[source[0]-at[0]+half,source[1]-at[1]+half],ship:[half,half],impact,scale:follow?scale*.83:scale,reduced:reduced.matches,shield:follow?false:shield});
   canvas.style.transform=`translate3d(${at[0]-half}px,${at[1]-half}px,0)`;
   canvas.hidden=false;
  }:undefined});

}
let prevFrame=0, frameStart=0, bonusTick=-1;
function loop(t){
 requestAnimationFrame(loop);if(document.hidden||!center)return;
 tickObjectivePan(t);
 const dt=Math.max(0,Math.min(45,t-(frameStart||t)));frameStart=t;
 const second=Math.floor(t/1000);
 if(second!==bonusTick){bonusTick=second;campaign?.refreshTestHQ();if(campaign?.syncPlayerHQ()){phaseControls();rebuildDestinations();}if(campaign?.repair()){campaign.refresh();phaseControls();}fleetDrawer.update();if(ready&&target&&(['gather','attack'].includes(campaign?.action(target)))){phaseControls();if(siteCardOpen())openInfo(target);}}
 const poses=Array(fleet.size).fill(null);let modified=false;
 for(let n=0;n<fleet.size;n++){
  const plan=fleet.slots[n];if(!plan)continue;
  const sampleAt=at=>marchPose(plan,at,core.sample);let pose=sampleAt(t);
  const resolved=plan.resolved,outcome=campaign?.tick(plan,pose,t,sampleAt);
  const sinceContact=pose.t-plan.ts[3]-plan.contactMs;
  // A covered tab may wake well past the hit. In that case preserve the old
  // return timeline instead of jumping the ship ahead on its first frame.
  if(outcome?.type==='heart-offline'&&plan.ticket?.opts.quickHeartReturn&&
     sinceContact>=0&&sinceContact<=250&&core.speedHeartReturn(plan)){
   reserveHangar(plan,t,n===3?[]:fleet.slots.slice(0,3).filter(p=>p!==plan),core.holdingOrbit,{keepDeparture:true});
   plan.ticket.quickHeartApplied=true;
   pose=sampleAt(t);
  }
  poses[n]=n===3?padPose(pose):pose;
  if(plan.resolved!==resolved){
   const credits=siegeFlightCredits(outcome);
   if(credits.length&&plan.ticket)plan.ticket.siegeCredits=credits;
   persistOrders(fleet.slots);
  }
  if(pose.done){
   if(plan.task==='scout'&&plan.resolved&&target?.id===plan.target.id){
    const p=placements.find(b=>b.zone===plan.target.zone&&b.role!=='heart'&&campaign?.see(b));if(p)pick(p,false);
   }
   campaign?.dock('march-'+n);
   recordSiegeDock(plan,t);
   fleet.release(n,plan);persistOrders(fleet.slots);
   if(n===0)flight=null;
   modified=true;baseDirty=true;
  }else{
   const label=pose.queued?'Queued':pose.orbiting?'Holding orbit':pose.holding?'Lining up':pose.phase==='At destination'&&plan.contactMs!=null&&pose.t>=plan.ts[3]+plan.contactMs?'Breaking away':pose.phase==='At destination'?({recover:'Recovering',gather:'Gathering',attack:'Attacking',scout:'Scouting'})[plan.task]:t>plan.epoch+plan.ts[4]?'Returning':'Outbound';
   if(label!==plan.uiPhase){plan.uiPhase=label;modified=true;}
  }
 }
 if(modified){if(selectedMarch>=marchCount())selectMarch(0);phaseControls();campaign?.refresh();rebuildDestinations();}
 const followed=fleet.slots[followMarch]?followMarch:fleet.slots.findIndex(Boolean);
 const chosen=followed>=0?fleet.slots[followed]:null,sample=followed>=0?poses[followed]:null;
 if(chosen&&sample){
  const eta=Math.max(0,Math.ceil((chosen.epoch+chosen.ts[4]-t)/1000));
  const phase=sample.queued?'Queued at hangar':sample.orbiting?'Holding above HQ':sample.holding?'Slowing to dock':sample.phase==='At destination'?chosen.uiPhase+' · '+eta+'s':sample.phase;
  note('M'+(followed+1)+' · '+phase+' · '+(chosen.renderer??'Loading model'));
  if(t-lastStatusDraw>48){lastStatusDraw=t;$('#flightbar div').style.width=(sample.progress*100).toFixed(1)+'%';}
  if(follow&&!siteCardOpen()&&!sample.queued&&sample.visible){
   if(cameraMarch!==followed){cameraMarch=followed;followSince=t;}
   const aim=shipCameraCenter(sample);
   const easing=t-followSince>=320?1:1-Math.exp(-dt/72);
   if(Math.hypot(aim[0]-center[0],aim[1]-center[1])>.0001){
    center[0]+=(aim[0]-center[0])*easing;center[1]+=(aim[1]-center[1])*easing;draw();
   }
  }
 }else if(modified){note('All marches home');$('#flightbar div').style.width='100%';}
 const s=flight?poses[0]:null;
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
  paintBase();layer.style.transform='none';lastRasterAt=t;
  viewSnapshot=anchor;
 }
 if(changed||deferred){
  const stamp=center.map(n=>n.toFixed(3)).join(',')+':'+scale.toFixed(4);
  canvas.dataset.camera=layer.dataset.camera=stamp;
 }
 if(!deferred&&(changed||t-prevFrame>=31)){prevFrame=t;showActors(t,s,poses);}
 for(let n=1;n<fleet.size;n++){
  if(n===3&&!fleet.slots[3]&&ashglassIV()&&!ashglass.state.swap&&ready){
   const idle=sablewingDemo;idle.model3d=sablewingLive;
   const age=ashglassRevealAt==null?Infinity:(t-ashglassRevealAt)/1000;
   const f=ashglassArrival(!reduced.matches&&age<ashglassArrivalSeconds?age:ashglassArrivalSeconds);
   openAux(3,idle,{p:[hq.u+f.p[0],hq.v+f.p[1]],dir:[Math.cos(f.heading),Math.sin(f.heading)],visible:true,alpha:f.alpha,altitude:f.alt,bank:f.bank/28,body:.64,viewElevation:56,exhaust:age<5?.25:0},t);
  }else openAux(n,fleet.slots[n],poses[n],t);
 }
 openAirframe(flight,s,t);paintCombatBars(poses,t);
}
function showDispatchFailure(chosen,message){
 siteDispatchFailure={id:chosen.id,message};
 campaign.say(message);phaseControls();openInfo(chosen);
}
$('#action').onclick=async()=>{
 if(ashglass.blocking||selectedMarch>=marchCount()||(selectedMarch===3&&!ashglassIV()))return;
 if(fleet.slots[selectedMarch]){const free=fleet.slots.findIndex((p,i)=>i<marchCount()&&!p&&campaign?.shipReady('march-'+i));if(free<0)return;selectMarch(free,false);}
 const k=skinMenu.value,chosen=target,slot=selectedMarch;
 if(!ready||fleet.slots[slot]||fleet.activeSkin(k,slot)||launchPending||!chosen||!campaign)return;
 const permitted=campaign.usable(chosen);
 if(!permitted.ok){campaign.say(campaign.reason(permitted));openInfo(chosen);return;}
 const task=campaign.action(chosen),fields=campaign.fields(),dest=campaign.targetFor(chosen,fields);
 if(!dest){showDispatchFailure(chosen,'An active EMP field covers the landing approach.');return;}
 const art=shops.get(k);if(!art||!on(image(prefix.fleet+art.url)))return;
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
  strike.left>0&&strike.left<strike.profile.total&&strike.ms===strike.left;
 const orbitLimit=Math.min(...fields.map(f=>Math.hypot(dest.u-f.x,dest.v-10.5-f.y)-f.r-7),100);
 const anchors=slot===3?berth(hq):{approach:anchorWorld('Approach'),threshold:anchorWorld('Threshold'),dock:anchorWorld('Dock')};
 const routeFields=slot===3?[...fields,berthHQClearance(hq,HQ_WIDTH)]:fields;
 const ticket={ship:k,dest:{...dest,orbitLimit:Math.max(0,Math.min(dest.orbitLimit??100,orbitLimit))},anchors,home:[hq.u,hq.v],opts:{campaign:true,action:task,taskMs:campaign.duration(chosen),attackContactMs:strike?.ms,heartVolleyMs:strike?.volleyMs,heartTailDamage:strike?.tailDamage,...(quickHeartReturn?{quickHeartReturn}:{}),fields:routeFields,bounds}};
 ticket.seen=[];
 const planned=core.plan(performance.now(),k,ticket.dest,HQ_WIDTH,anchors,ticket.home,{...ticket.opts,isSeen:(u,v)=>{const seen=!campaign.fogged(u,v);ticket.seen.push(+seen);return seen}});
 if(!planned){showDispatchFailure(chosen,slot===3?'No safe route from Berth IV. Try one of the main-hangar marches.':'No safe route to this site. Check its approach or EMP protection.');return;}
 const now=performance.now();reserveHangar(planned,now,slot===3?[]:fleet.slots.slice(0,3),core.holdingOrbit);
 const reservation=campaign.reserve(chosen,Math.max(0,Math.floor(planned.epoch-now+(strike?planned.ts[3]+strike.ms:planned.ts[4]))-60));
 if(!reservation.ok){showDispatchFailure(chosen,campaign.reason(reservation));return;}
 const first=!fleet.any();
 if(!keepView&&first&&Math.hypot(center[0]-hq.u,center[1]-hq.v)>55)focusHQ();
 $('#details').hidden=true;planned.model3d=!!rendered;planned.renderer=rendered?'Live 3D':'Rendered sprites';planned.slot=slot;
 planned.task=task;planned.contactMs=strike?.ms;planned.volleyMs=strike?.volleyMs;planned.tailDamage=strike?.tailDamage;planned.missionId=reservation.id;planned.combatOrigin=strike?landmarks.get(chosen.zone):null;
 ticket.siegeDispatchAt=Date.now();
 planned.ticket=ticket;fleet.start(slot,planned);persistOrders(fleet.slots);if(slot===0)flight=planned;
 if(!rendered)renderJob.then(ok=>{if(ok&&fleet.slots[slot]===planned){planned.model3d=true;planned.renderer='Live 3D';draw();}});
 if(first){followMarch=slot;note(slot===3?'M4 · Berth IV ready':'M'+(slot+1)+' · Doors opening');$('#flightbar div').style.width='0%';}
 const next=fleet.slots.findIndex((p,i)=>i<marchCount()&&!p&&campaign?.shipReady('march-'+i));if(next>=0)selectMarch(next,false);
 phaseControls();campaign.refresh();
};
$('#close').onclick=()=>$('#details').hidden=true;
$('#home').onclick=()=>{if(siteCardOpen())return;if(fleet.any())setFollow(false);focusHQ();};
$('#fit').onclick=()=>{if(siteCardOpen())return;if(fleet.any())setFollow(false);overview();};
$('#plus').onclick=()=>{if(!siteCardOpen())zoom(1.35);};$('#minus').onclick=()=>{if(!siteCardOpen())zoom(1/1.35);};
$('#follow').onclick=()=>setFollow(!follow);
destMenu.onchange=()=>{if(target?.scout&&target.id===destMenu.value)return;pick(placements.find(x=>x.id===destMenu.value),false);};
skinMenu.onchange=()=>{
 if(ashglassIV()&&(selectedMarch===3||skinMenu.value===ASHGLASS_MARCH))skinMenu.value=fleet.skins[selectedMarch];
 const held=campaign?.skinLocked('march-'+selectedMarch)&&campaign.shipState('march-'+selectedMarch).nameId;
 if(held&&shops.has(held))skinMenu.value=held;
 if(skinMenu.value===ASHGLASS_MARCH&&fleet.skins.some((id,n)=>n!==selectedMarch&&id===ASHGLASS_MARCH)){
  skinMenu.value=fleet.skins[selectedMarch];phaseControls();return;
 }
 const s=shops.get(skinMenu.value);if(!s)return;const im=image(prefix.fleet+s.url);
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
const touches=new Map();let initial,moved,pinchBase=null,pinchActive=false;
function endPointer(id){
 const wasDown=touches.delete(id);
 if(wasDown&&moved){detailSettle=performance.now()+150;draw();}
 if(pinchStarted&&touches.size<2){
  pinchStarted=0;pinchBase=null;pinchActive=false;draw();
 }
}

const cluster=()=>{const [a,b]=touches.values();return b?{x:(a[0]+b[0])*.5,y:(a[1]+b[1])*.5,d:Math.hypot(a[0]-b[0],a[1]-b[1])}:{x:a[0],y:a[1],d:0};};
canvas.addEventListener('pointerdown',e=>{if(e.button>0||siteCardOpen())return;cancelObjectivePan();canvas.setPointerCapture(e.pointerId);if(!touches.size){initial=[e.clientX,e.clientY];moved=false;}touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){moved=true;pinchStarted=performance.now();const start=cluster();pinchBase={...start,scale,anchor:world(start.x,start.y)};pinchActive=false;}});
canvas.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return;
 const previous=cluster();touches.set(e.pointerId,[e.clientX,e.clientY]);const b=cluster();
 if(touches.size>1){
  const a=pinchBase;
  if(!a?.d||!b.d||(!pinchActive&&!pinchIntent(a,b)))return;
  pinchActive=true;
  if(fleet.any())setFollow(false);
  const c=pinchCamera(a.anchor,a.scale,a.d,b,w,h,bounds);
  center=c.center;scale=c.scale;draw();
  return;
 }
 if(!moved&&Math.hypot(b.x-initial[0],b.y-initial[1])<5)return;moved=true;
 if(fleet.any())setFollow(false);
 center[0]-=(b.x-previous.x)/scale;center[1]-=(b.y-previous.y)/scale;bound();draw();
});
canvas.addEventListener('pointerup',e=>{if(touches.has(e.pointerId)&&touches.size===1&&!moved)inspect(e.clientX,e.clientY);endPointer(e.pointerId);if(!touches.size)draw();});
for(const s of ['pointercancel','lostpointercapture'])canvas.addEventListener(s,e=>endPointer(e.pointerId));
canvas.addEventListener('wheel',e=>{e.preventDefault();if(siteCardOpen())return;if(fleet.any())setFollow(false);cameraInputUntil=performance.now()+90;zoom(Math.exp(-.00145*e.deltaY),e.clientX,e.clientY);},{passive:false});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&objectivePan){cancelObjectivePan();e.preventDefault();return;}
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
Promise.all([j(prefix.buildings+'manifest.json?rev=30'),j(prefix.fleet+'manifest-v7.json?rev=alpha-finish'),j(prefix.earth+'earth-sharp-v6.json?rev=fleet-hq-finish-v2'),j('assets/blackout-rails/manifest.json').catch(()=>({})),j(prefix.fleet+'ashglass-march.json?rev=alpha-finish').catch(()=>null)]).then(async data=>{
 [buildings,ships,earth,darkRails,ashglassMarch]=data;
 for(const id of ['cauter','driftgate','rivet-ward','northwest-shards','north-watch'])if(darkRails[id])image('assets/blackout-rails/'+darkRails[id].low);
 const {sprites}=buildings;
 for(const a of ships.ships){shops.set(a.id,a);skinMenu.add(new Option(a.name,a.id));}
 skinMenu.value=ships.ships.find(s=>s.name.toLowerCase().includes('redwing'))?.id??ships.ships[0].id;
 campaign=createCampaign({atlas,placements,home:hq,readPlayerHQ,onTestHQChange:()=>{phaseControls();rebuildDestinations();},choose:chooseObjective,chooseScout:chooseObjective,dirty:draw,activeShip:()=>skinMenu.value,activeHull:()=>'march-'+selectedMarch,isBusy:()=>!!fleet.slots[selectedMarch]||launchPending,hasFlights:()=>fleet.any()||launchPending});
  fleet.skins[0]=skinMenu.value;
 fleet.skins[1]=ships.ships.find(s=>s.name.toLowerCase().includes('aster'))?.id??'';
 fleet.skins[2]=ships.ships.find(s=>s.name.toLowerCase().includes('kestrel'))?.id??'';
 // Preserve the test player's configured fleet across this new visual revision.
 let storedSkins=null;try{storedSkins=JSON.parse(window.localStorage?.getItem('vice-blackout-march-skins-v1')??'null');}catch{}
 if(Array.isArray(storedSkins)&&storedSkins.includes(ASHGLASS_MARCH)&&ashglassMarch?.id===ASHGLASS_MARCH){
  shops.set(ASHGLASS_MARCH,ashglassMarch);ashglassOption=new Option(ashglassMarch.name,ASHGLASS_MARCH);skinMenu.add(ashglassOption);
 }
 if(Array.isArray(storedSkins)){
  const pool=[...shops.keys()].filter(id=>id!==ASHGLASS_MARCH||storedSkins.includes(id));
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
 if(!fleet.skins[3])fleet.skins[3]=[...shops.keys()].find(id=>!fleet.skins.includes(id));
 await ashglass.load();
 if(ashglassIV())ensureSablewingIV();
 else if(ashglassMarch?.id===ASHGLASS_MARCH){image(prefix.fleet+ashglassMarch.url);void prepare3d(ASHGLASS_MARCH).then(ok=>{sablewingLive=ok;});}
 try{resumeOrders({core,storage:window.localStorage,campaign,shops,fleet,count:ashglass.state.current.district==='Crownline'?4:marchCount(),landmarks,prepare:k=>image(prefix.fleet+shops.get(k).url)});flight=fleet.slots[0]}catch{}
 const start=placements.find(p=>p.id==='siltstep-atlas-relay'&&campaign.button(p)==='Gather relay')??placements.find(p=>p.zone==='morrow'&&campaign.button(p)==='Gather')??placements.find(p=>campaign.button(p)==='Gather')??placements.find(campaign.see);
 if(!pendingTrack)pick(start,false);rebuildDestinations();skinMenu.onchange();
 const pictures=[image(prefix.buildings+buildings.image),image(prefix.buildings+'stream-buildings-offline.webp'),image(prefix.earth+earth.doorSheet),image(prefix.earth+earth.poster),image(prefix.fleet+shops.get(skinMenu.value).url)];
 // Decode only the tiny front-glass overlays so a first zoom cannot flash stock purple.
 const frontReady=['static','motion','motionhd','motionxl'].flatMap(key=>['dark','green','red'].map(kind=>image(prefix.buildings+heartFrontURL(key,kind)+(kind==='green'?'?rev=brighter2':kind==='red'?'?rev=reboot-1':''))));
 const [ok]=await Promise.all([Promise.allSettled(pictures.map(p=>p.decode())),Promise.allSettled(frontReady.map(p=>p.decode()))]);
 if(ok.some(r=>r.status==='rejected')){note('Some art didn’t load. Please refresh.');return;}
 earth.globe.sheets.forEach(name=>image(prefix.earth+name));ready=true;phaseControls();document.body.dataset.ready='true';note('Ready · Breakwater HQ');
 if(pendingTrack)chooseObjective(pendingTrack,{tracked:true});
 // Read-only dock view; this does not dispatch, repair or write a save.
 window.FoundationDockStatus=()=>{
  const s=campaign.status(),clock=performance.now(),wall=Date.now();
  return {objective:$('#emp-objective')?.textContent??'',hq:s.hq,resources:s.resources,
   clears:s.objectives.length,charted:s.discovered.length,
   flights:fleet.slots.filter(Boolean).map(f=>{
    const pose=core.sample(f,clock);
    return {name:shops.get(f.ship)?.name??'March',label:f.target?.name??pose.phase??'In flight',
       arrivalAt:wall+Math.max(0,f.epoch+f.ts[7]-clock)};
   })};
 };
 window.ViceEmberAppearance=Object.freeze({
  setAshglassMarch,
  equipAshglassMarch:()=>changeMarchSkin(selectedMarch,ASHGLASS_MARCH)
 });
}).catch(e=>{console.error(e);note('Could not load Ember Frontier.');});
