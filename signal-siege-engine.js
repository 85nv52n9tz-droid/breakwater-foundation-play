(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports) module.exports=api;
 if(root) root.ViceSignalSiege=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const DAY=86400000, EPOCH=Date.UTC(2026,11,14), ACTIVE=5*DAY, GRACE=2*DAY, CYCLE=ACTIVE+GRACE;
 const EXCHANGE={cost:2,limit:2};
 const SETTLEMENT={coreCost:5,coreCap:2,suppliesPerCharge:{parts:60,data:45,cells:25}};
 const MISSIONS=[
 ['construction','Finish a building upgrade',1,5],
 ['research','Finish a research project',1,5],
 ['training','Train viruses',20,4],
 ['gather','Complete resource gathers',2,4],
 ['assault','Win map assaults',2,4],
 ['scan','Complete a map scan',1,2]
 ];
 // v0.07 rows keep the goals they were already playing toward. New private v0.08
 // days keep the same claim IDs and charge budget but take deliberate play.
 const EARNED_LIMIT=24;
 const FOCUS=[['construction','gather'],['research','training'],['assault','scan'],['construction','training'],['research','assault']];
 const LABELS={recon:'Scout specific map targets',facility:'Collect city facility output',contract:'Claim contract rewards','daily-cache':'Claim daily mission caches',rally:'Win rallies',campaign:'Complete campaign missions',championship:'Clear solo championship trials',refinery:'Complete refinery batches',gear:'Discover new gear',construction:'Finish building upgrades',research:'Finish research projects',training:'Train viruses',gather:'Bring back gathered resources',assault:'Win map assaults',scan:'Complete map scans'};
 const GOALS={construction:2,research:2,training:40,gather:3,assault:3,scan:2};
 const ALTERNATES={construction:'gather',research:'assault'};
 function missionsFor(day,row){
   if(row&&row.rules!==2)return MISSIONS;
   const focus=FOCUS[day-1]||[];
   return MISSIONS.map(([id,,legacyGoal,charges])=>{
     const featured=focus.includes(id), altId=ALTERNATES[id];
     const goal=GOALS[id]+(featured?(id==='training'?20:1):0);
     return [id,LABELS[id],goal,charges,featured,altId?{id:altId,label:LABELS[altId],goal:featured?6:5}:null];
   });
 }
 const readProgress=(row,id)=>row?.progress[id]||0;
 const reached=(row,[id,,goal,,,alt])=>readProgress(row,id)>=goal||Boolean(alt&&readProgress(row,alt.id)>=alt.goal);
 // Rules 3: record raw activity once, then spend it only within that
 // mission's tier progression. The same activity can qualify for another
 // separate mission, but no piece of the same mission's progress is reused.
 const TIER_MISSIONS={
   construction:[[1,1,2],[2,3,3]],
   research:[[1,1,2],[2,3,3]],
   training:[[10,1],[20,2]],
   gather:[[2,2],[3,3]],
   assault:[[2,2],[3,3]],
   scan:[[1,1],[2,2]]
 };
 // Current rows let the operator pick any combination of 15 objectives.
 // Historical rulesets keep their exact requirements and payouts.
 const CHOICE_MISSIONS={
   construction:[[1,1],[2,3]],
   research:[[1,1],[2,3]],
   training:TIER_MISSIONS.training, gather:TIER_MISSIONS.gather, assault:TIER_MISSIONS.assault, scan:TIER_MISSIONS.scan,
   recon:[[1,1],[2,2]], facility:[[1,2],[2,3]], contract:[[1,2],[2,3]],
   'daily-cache':[[1,1],[1,2]], rally:[[1,3],[1,3]], campaign:[[1,2],[1,3]],
   championship:[[1,2],[1,3]], refinery:[[1,2],[2,3]], gear:[[1,1],[2,2]]
 };
 const newDay=()=>({rules:4,progress:{},claimed:{},earned:0});
 const haulUnit=hq=>hq>=21?1800:hq>=11?1200:hq>=6?600:300;
 function prepareDay(day,row,hq,haulGoal=haulUnit){
   if(row.haul)return false;
   const unit=haulGoal(Number(hq));
   const claimed=tierCount(row,'gather');
   const oldGoals=usesTiers(row)?[2,3]:[missionsFor(day,row).find(m=>m[0]==='gather')[2]];
   const oldConsumed=Number(row.applied?.gather?.gather)||oldGoals.slice(0,claimed).reduce((a,b)=>a+b,0);
   let trips=Math.max(0,readProgress(row,'gather')-oldConsumed), progress=0;
   for(let i=claimed;i<oldGoals.length;i++){
     const credit=Math.min(trips,oldGoals[i]);
     progress+=Math.floor(unit*(i+1)*credit/oldGoals[i]);trips-=credit;
   }
   row.haul={unit,progress};
   // Keep only the alternate credit a historical player had already earned.
   // Future assaults/haul cannot refill construction or research this way.
   row.frozenAlternate={construction:readProgress(row,'gather'),research:readProgress(row,'assault')};
   return true;
 }
 function gatheringMission(row,mission){
   const goal=row.haul.unit*mission.tier,progress=mission.claimed?goal:Math.min(goal,row.haul.progress);
   return {...mission,label:'Bring back gathered resources',unit:'resources',goal,progress,
     ready:!mission.claimed&&mission.charges>0&&progress>=goal};
 }
 const publicMission=({earnedAlternate,...mission})=>mission;
 const BASE_IDS=MISSIONS.map(m=>m[0]);
 const supplemental=(row,id)=>Boolean(row?.choiceExpanded&&!BASE_IDS.includes(id));
 const usesTiers=(row,id)=>row?.rules===3||row?.rules===4||supplemental(row,id||'gather');
 const tierSpec=(row,id)=>row.rules===4||supplemental(row,id)?CHOICE_MISSIONS[id]:TIER_MISSIONS[id];
 const missionIds=row=>row.rules===4||row.choiceExpanded?Object.keys(CHOICE_MISSIONS):BASE_IDS;
 const cappedRow=row=>row.rules===4||row.choiceExpanded;
 function rowEarned(day,row){
   if(row.rules===4)return Math.max(0,Math.min(EARNED_LIMIT,Number(row.earned)||0));
   if(row.choiceExpanded&&Number.isFinite(row.choiceEarned))return Math.max(0,Math.min(EARNED_LIMIT,row.choiceEarned));
   if(row.rules===3)return BASE_IDS.reduce((total,id)=>total+TIER_MISSIONS[id].slice(0,tierCount(row,id)).reduce((sum,tier)=>sum+tier[1],0),0);
   return missionsFor(day,row).reduce((total,[id,,,charges])=>total+(row.claimed[id]?charges:0),0);
 }
 function expandDay(day,row){
   if(row.rules===4||row.choiceExpanded)return false;
   row.choiceEarned=rowEarned(day,row);
   row.choiceExpanded=true;
   return true;
 }
 function tierCount(row,id){return usesTiers(row,id)?Number(row.claimed[id])||0:row?.claimed[id]?1:0;}
 function tierMission(day,row,id){
   const remaining=Math.max(0,EARNED_LIMIT-rowEarned(day,row));
   const payable=charges=>cappedRow(row)?Math.min(remaining,charges):charges;
   const capped=Boolean(cappedRow(row)&&!remaining), legacy=!usesTiers(row,id);
   if(legacy){
     const spec=missionsFor(day,row).find(m=>m[0]===id);
     const [,label,goal,charges,focus=false,alt=null]=spec;
     const progress=Math.min(goal,readProgress(row,id)),claimed=Boolean(row.claimed[id]);
     const earnedAlternate=alt&&(row.frozenAlternate[id]||0)>=alt.goal?alt:null;
     const mission={id,label,goal,charges:payable(charges),tierCharges:charges,progress,claimed,focus,tier:1,tierCount:1,tiersClaimed:tierCount(row,id),
       alt:null,earnedAlternate,capped,ready:!claimed&&payable(charges)>0&&(progress>=goal||Boolean(earnedAlternate))};
     return id==='gather'?gatheringMission(row,mission):mission;
   }
   const tiers=tierSpec(row,id), tiersClaimed=tierCount(row,id), claimed=tiersClaimed>=tiers.length, current=Math.min(tiers.length-1,tiersClaimed);
   const [goal,charges,altGoal]=tiers[current], altId=ALTERNATES[id];
   const spent=row.applied?.[id]||{};
   const available=kind=>Math.max(0,readProgress(row,kind)-(spent[kind]||0));
   const progress=claimed?goal:Math.min(goal,available(id));
   const earnedAlternate=altGoal&&(row.frozenAlternate[id]||0)-(spent[altId]||0)>=altGoal?{id:altId,goal:altGoal}:null;
   const mission={id,label:LABELS[id],goal,charges:payable(charges),tierCharges:charges,progress,claimed,focus:false,tier:current+1,tierCount:tiers.length,tiersClaimed,alt:null,earnedAlternate,
     capped,ready:!claimed&&payable(charges)>0&&(progress>=goal||Boolean(earnedAlternate))};
   return id==='gather'?gatheringMission(row,mission):mission;
 }
 function capProgress(day,row,kind){
   if(!usesTiers(row,kind))return missionsFor(day,row).find(m=>m[0]===kind)?.[2]||0;
   return tierSpec(row,kind).reduce((sum,tier)=>sum+tier[0],0);
 }
 const MILESTONES=[
 ['relay',10,{parts:1200,data:800,cells:600}],
 ['circuit',26,{cores:2}],
 ['node',44,{cores:3,nullglass:1}],
 ['grid',65,{cores:4,nullglass:1}],
 ['prism-cache',82,{cores:6,nullglass:2}],
 ['overload',100,{cores:5,nullglass:2,skin:'signal-siege-ember'}],
 ['afterglow',110,{parts:1700,data:1200,cells:850}],
 ['overdrive',120,{parts:2200,data:1600,cells:1100,cores:3}]
 ];
 const EDITIONS=Object.freeze([
   Object.freeze({id:'ember',name:'Signal Siege',skin:'signal-siege-ember',skinName:'Ember Pulse',skinKind:'marches'}),
   Object.freeze({id:'frost',name:'Frostline Lockdown',skin:'signal-siege-frost',skinName:'Frostline Citadel',skinKind:'hq'}),
   Object.freeze({id:'jade',name:'Jade Relay Siege',skin:'signal-siege-jade',skinName:'Jade Vector',skinKind:'marches'}),
   Object.freeze({id:'violet',name:'Violet Blacksite',skin:'signal-siege-violet',skinName:'Violet Bastion',skinKind:'hq'})
 ]);
 const VARIED_PRIZES={
  frost:{relay:{parts:900,data:700,cells:1000},circuit:{cores:2,cells:180},node:{cores:2,nullglass:1,cells:320},grid:{cores:5,nullglass:1},'prism-cache':{cores:5,nullglass:2,cells:500},afterglow:{parts:1400,data:1050,cells:1300},overdrive:{parts:1850,data:1450,cells:1650,cores:3}},
  jade:{relay:{parts:950,data:1200,cells:450},circuit:{cores:2,data:150},node:{cores:3,nullglass:1},grid:{cores:3,nullglass:1,data:500},'prism-cache':{cores:6,nullglass:2},afterglow:{parts:1400,data:1600,cells:750},overdrive:{parts:1950,data:2100,cells:850,cores:3}},
  violet:{relay:{parts:1500,data:650,cells:450},circuit:{cores:2,parts:200},node:{cores:2,nullglass:1,parts:420},grid:{cores:4,nullglass:1,parts:250},'prism-cache':{cores:6,nullglass:2},afterglow:{parts:2150,data:950,cells:650},overdrive:{parts:2700,data:1350,cells:850,cores:3}}
 };
 const editionById=id=>EDITIONS.find(e=>e.id===id);
 // Existing untagged ledgers keep the Ember prize they originally offered.
 const editionFor=event=>editionById(event.editionId)||EDITIONS[0];
 const milestonesFor=edition=>edition.id==='ember'?MILESTONES:MILESTONES.map(([id,attacks,reward])=>[id,attacks,id==='overload'?{...reward,skin:edition.skin,skinKind:edition.skinKind}:VARIED_PRIZES[edition.id][id]||reward]);
 const LEGACY_MILESTONES={relay:5,circuit:20,node:45,grid:70,'prism-cache':80,overload:100,afterglow:110,overdrive:120};
 const milestoneReached=(state,id,attacks)=>state.spent>=attacks||Boolean(state.legacyMilestones?.[id]);
 const TARGETS=['Relay Wisp','Shard Hound','Copper Scout','Echo Drone','Gate Sentinel','Cinder Warden','Pulse Breaker','Glass Bastion','Core Watcher','Black Relay','Siege Colossus','Ember Crown'];
 const NAMES=['Ash Circuit','Vanta Relay','Morrow Byte','Sable Finch','Hollow Vector','Cinder Trace','Glass Marrow','Carbon Pulse','Quiet Alloy','Dusk Signal','Iron Kite','Tessera','Copper Vex','Silt Runner','Vesper Cache','Lumen Warden','Slate Coil','Grimwire','Pale Current','Mesh Hound','Violet Arc','Amber Strix','Chasm Node','Neon Rook'];
 const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
 const floor=n=>Math.floor(n/DAY)*DAY;
 const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
 const baseHp=i=>22+i*11+Math.floor(i/4)*4;
 const legacyMax=wave=>TARGETS.map((_,i)=>baseHp(i)+Math.min((wave-1)*5,40));
 const makeHp=wave=>legacyMax(wave).map(hp=>hp+Math.max(0,wave-9)*2);
 const RARE_CAP={cores:3,nullglass:2};
 const LOOT_KEYS=['parts','data','cells','nullglass','cores'];
 function addWaveLoot(into,reward){
   for(const key of LOOT_KEYS){const amount=Number(reward?.[key])||0;if(amount>0)into[key]=(into[key]||0)+amount;}
 }

 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 const rankPrize=r=>r===1?{cores:10,nullglass:2}:r<=3?{cores:7,nullglass:1}:r<=10?{cores:4}:r<=20?{cores:2}:null;
 function create({player,now=Date.now,hq=()=>1,grant=()=>{},persist=()=>{},preview=false,chargeTrial=false,resetTrial=false,random=Math.random,displayName=()=> 'You',coreBalance=()=>0,spendCores=()=>false,coreDiscount=()=>0,deliverMilestoneMail=()=>false,editionOverride=null,fixedEdition=null,scheduleEpoch=EPOCH,haulGoal=haulUnit,rewardTransform=reward=>reward,recordPlacement=()=>false}){
 // The reset marker is monotonic across rehearsal links. An old bookmarked
 // link must not erase a newer rehearsal after its one-time reset ran.
 const trialResetRevision=resetTrial===2||resetTrial==='2'?2:resetTrial===true||resetTrial===1||resetTrial==='1'?1:0;
 const gate=reward=>{const out={...rewardTransform(reward)};if(Number(hq())<11) delete out.nullglass;return out;};
 function activeEnd(event){
   const natural=event.start+ACTIVE;
   return preview&&Number.isFinite(event.trialFinishedAt)?Math.min(natural,Math.max(event.start,event.trialFinishedAt)):natural;
 }
 function finalizePlacement(state,time){
   const end=activeEnd(state);
   if(time<end||!state.spent||state.careerPlacementSeen)return false;
   const ctx={time:end,start:state.start,end,state};
   const rank=board(ctx).leaderboard.find(x=>x.player).rank;
   if(!recordPlacement({start:state.start,rank}))return false;
   state.careerPlacementSeen=true;return true;
 }
 function archiveMilestones(event){
   if(event.milestoneMailArchived)return false;
   const deadline=activeEnd(event)+GRACE;
   let complete=true;
   const edition=editionFor(event);
   for(const [id,attacks,reward] of milestonesFor(edition)){
     const needed=event.milestoneRules===2?attacks:LEGACY_MILESTONES[id]??attacks;
     if(event.claimed?.[id]||!milestoneReached(event,id,needed))continue;
     if(deliverMilestoneMail({id,start:event.start,deadline,edition,reward:gate(reward)}))event.claimed[id]=true;
     else complete=false;
   }
   if(complete)event.milestoneMailArchived=true;
   return complete;
 }
 function read(){
   const save=player(), live=Number(now());
   if(!save||!Number.isFinite(live))throw Error('Signal Siege requires a save and a valid clock');
   const key=preview?'signalSiegePreview':'signalSiege';
   let root=save[key], dirty=false;
   if(!root||root.schema!==1){root=save[key]={schema:1,clock:live,epoch:preview?floor(live):scheduleEpoch};dirty=true;}
   if(preview&&chargeTrial&&trialResetRevision>(Number(root.chargeTrialResetRevision)||0)){
     root=save[key]={schema:1,clock:live,epoch:floor(live),chargeTrialResetRevision:trialResetRevision};
     dirty=true;
   }
   // Prior preview releases advertised a future first Monday. Only an
   // unplayed, pre-start ledger can be rebased; preserve any active run.
   if(!preview&&root.epoch===Date.UTC(2026,11,21)&&live<root.epoch&&!root.event?.spent&&!root.event?.charges&&!Object.keys(root.event?.days||{}).length){
     root.epoch=EPOCH;dirty=true;
   }
   const time=Math.max(live,root.clock);
   if(time>root.clock)root.clock=time;
   const offset=Math.floor((time-root.epoch)/CYCLE);
   const start=root.epoch+Math.max(0,offset)*CYCLE;
   if(root.event&&finalizePlacement(root.event,time))dirty=true;
   if(root.event&&time>=activeEnd(root.event)+GRACE&&archiveMilestones(root.event))dirty=true;
   if(!root.event||root.event.start!==start){
     const edition=editionById(fixedEdition)||(preview&&editionById(editionOverride))||EDITIONS[Math.max(0,offset)%EDITIONS.length];
     root.event={start,editionId:edition.id,rivalRules:2,milestoneRules:2,charges:0,earnedCharges:0,settlementCores:0,spent:0,wave:1,hp:makeHp(1),maxHp:makeHp(1),rare:{},days:{},seen:{},claimed:{},bracket:null,rankClaimed:false};
     dirty=true;
   }
   const trialFinished=preview&&Number.isFinite(root.event.trialFinishedAt);
   const end=activeEnd(root.event);
   const claimEnd=end+GRACE;
   const phase=time<start||time>=claimEnd?'closed':time>=end?'claim':'active';
   if(preview&&chargeTrial&&phase==='active'&&root.chargeTrialGrantVersion!==2){
     root.event.charges+=(root.chargeTrialGranted?95:120);
     root.chargeTrialGrantVersion=2;root.chargeTrialGranted=true;dirty=true;
   }
   // In-flight boards generated under the old cap keep their HP and denominators.
   // Growth is applied only when the next wave is generated.
   if(!Array.isArray(root.event.maxHp)||root.event.maxHp.length!==TARGETS.length){
     root.event.maxHp=legacyMax(root.event.wave).map((hp,i)=>Math.max(hp,root.event.hp[i]));
     dirty=true;
   }
   if(!root.event.rare){root.event.rare={};dirty=true;}
   const day=clamp(Math.floor((time-start)/DAY)+1,1,5);
   for(const [d,row] of Object.entries(root.event.days))if(prepareDay(Number(d),row,hq()))dirty=true;
   const today=root.event.days[day];
   if(phase==='active'&&today&&expandDay(day,today))dirty=true;
   // Legacy balances did not record source. Subtract *all* past attacks
   // before counting any surviving earned balance. Unknown amounts (including
   // older purchased or rehearsal grants) remain ineligible for settlement.
   if(!Number.isSafeInteger(root.event.earnedCharges)){
     const previouslyEarned=Object.entries(root.event.days).reduce((total,[d,row])=>total+rowEarned(Number(d),row),0);
     root.event.earnedCharges=Math.max(0,Math.min(root.event.charges,previouslyEarned-root.event.spent));
     dirty=true;
   }
   if(!Number.isSafeInteger(root.event.settlementCores)){root.event.settlementCores=0;dirty=true;}
   if(root.event.milestoneRules!==2){
     root.event.legacyMilestones=Object.fromEntries(Object.entries(LEGACY_MILESTONES).filter(([,attacks])=>root.event.spent>=attacks).map(([id])=>[id,true]));
     root.event.milestoneRules=2;dirty=true;
   }
   if(dirty)persist();
   return {time,live,start,end,claimEnd,phase,state:root.event,edition:editionFor(root.event),day,trialFinished,nextStart:time<start?start:start+CYCLE};
 }
 const getBracket=()=>{const min=Math.max(1,Math.floor((Math.max(1,Number(hq())||1)-1)/5)*5+1);return {min,max:min+4,label:'HQ '+min+'–'+(min+4)};};
 function board(ctx){
   const {time,start,end,state}=ctx;
   const bracket=state.bracket||getBracket();
   const elapsed=clamp((Math.min(time,end)-start)/ACTIVE,0,1);
   const rivals=NAMES.map((name,i)=>{
     const seed=hash(start+':'+bracket.min+':'+name);
     const final=state.rivalRules===2?clamp(113-i*4+(seed%13)-6,7,119):clamp(106-i*4+(seed%15)-7,5,120);
     const phaseOffset=((seed>>>8)%17)/100;
     let fraction=elapsed>=1?1:clamp(elapsed*(.84+phaseOffset),0,1);
     if(state.rivalRules===2){
       // Each rival plays several distinct bursts each day instead of gaining
       // attacks as a constant trickle. Fill is monotonic and freezes at close.
       let completed=0,total=0;
       for(let day=0;day<5;day++){
         const weight=12+hash(seed+':pace:'+day)%12;
         const hours=(elapsed*5-day)*24;
         const first=5+hash(seed+':first:'+day)%7;
         const second=15+hash(seed+':second:'+day)%5;
         const bursts=.42*clamp((hours-first)/3,0,1)+.58*clamp((hours-second)/3,0,1);
         completed+=weight*bursts;total+=weight;
       }
       fraction=elapsed>=1?1:completed/total;
     }
     return {name,spent:Math.floor(final*fraction),player:false,order:i};
   });
   rivals.push({name:String(displayName()||'You'),spent:state.spent,player:true,order:-1});
   rivals.sort((a,b)=>b.spent-a.spent||a.order-b.order);
   return {bracket,leaderboard:rivals.map(({name,spent,player},i)=>({name,spent,player,rank:i+1}))};
 }
 function settlementStatus({phase,state}){
   const active=phase==='claim';
   const earned=Math.max(0,Math.min(state.charges,state.earnedCharges));
   const excluded=Math.max(0,state.charges-earned), coresRedeemed=state.settlementCores;
   const {coreCost,coreCap,suppliesPerCharge}=SETTLEMENT;
   const coreAvailable=Math.max(0,Math.min(coreCap-coresRedeemed,Math.floor(earned/coreCost)));
   const supplyReward=Object.fromEntries(Object.entries(suppliesPerCharge).map(([id,rate])=>[id,earned*rate]));
   return {active,earned,excluded,coreCost,coreCap,coresRedeemed,coreAvailable,suppliesPerCharge:{...suppliesPerCharge},
     coreReward:{cores:coreAvailable},supplyReward};
 }
 const pulseOffer=state=>{
   let carry=Math.max(0,Math.floor(Number(state.discountCarry)||0))%4;
   const active=Number(coreDiscount())>=.25;
   if(active)carry+=EXCHANGE.cost;
   return {cost:EXCHANGE.cost-(active?Math.floor(carry/4):0),carry:carry%4,active};
 };
 function view(){
   const ctx=read(),{state,day,phase,start,end,claimEnd,nextStart,edition}=ctx;
   const {leaderboard,bracket}=board(ctx);
   const rank=leaderboard.find(row=>row.player).rank, rankReward=state.spent&&rankPrize(rank)?gate(rankPrize(rank)):null;
   const today=state.days[day]||newDay();prepareDay(day,today,hq(),haulGoal);
   const carry=phase==='active'?Object.entries(state.days).flatMap(([d,row])=>Number(d)<day?missionIds(row).map(id=>tierMission(Number(d),row,id)).filter(m=>m.ready).map(m=>({...publicMission(m),day:Number(d)})):[]):[];
   const exchanged=Number(today.exchanged)||0;
   return {phase,start,end,claimEnd,nextStart,edition,day,trialFinished:ctx.trialFinished,canFinishTrial:!!(preview&&chargeTrial&&phase==='active'),wave:state.wave,charges:state.charges,spent:state.spent,
    settlement:settlementStatus(ctx),targets:TARGETS.map((name,i)=>({id:'target-'+i,name,hp:state.hp[i],maxHp:state.maxHp[i]})),
    waveRecap:state.waveRecap||null,earnedLimit:EARNED_LIMIT,earnedToday:rowEarned(day,today),earnedRemaining:Math.max(0,EARNED_LIMIT-rowEarned(day,today)),
    missions:missionIds(today).map(id=>{
      const mission=tierMission(day,today,id);
      return {...publicMission(mission),ready:phase==='active'&&mission.ready};
    }),
    milestones:milestonesFor(edition).map(([id,attacks,reward])=>({id,attacks,reward:gate(reward),claimed:!!state.claimed[id],ready:phase!=='closed'&&milestoneReached(state,id,attacks)&&!state.claimed[id]})),
    carry,exchange:{...EXCHANGE,cost:pulseOffer(state).cost,discount:pulseOffer(state).active,spentToday:exchanged,remaining:EXCHANGE.limit-exchanged,cores:Math.max(0,Number(coreBalance())||0),active:phase==='active'},bracket,leaderboard,rank,rankReward,rankClaimed:state.rankClaimed,rankReady:phase==='claim'&&!!rankReward&&!state.rankClaimed};
 }
 // Keep the notice with this event, not with the account or browser session.
 function endNotice(){
   const ctx=read(),{phase,state,start,end,claimEnd,nextStart,edition}=ctx;
   if(phase!=='claim'||state.endNoticeSeen)return null;
   const earned=settlementStatus(ctx).earned;
   const prizes=milestonesFor(edition).filter(([id,attacks])=>milestoneReached(state,id,attacks)&&!state.claimed[id]).length;
   const rank=Number(Boolean(state.spent&&!state.rankClaimed&&rankPrize(board(ctx).leaderboard.find(row=>row.player).rank)));
   return earned||prizes||rank?{start,end,claimEnd,nextStart,edition,earned,prizes,rank}:null;
 }
 function markEndNotice(start){
   const ctx=read();
   if(ctx.phase!=='claim'||ctx.start!==start||ctx.state.endNoticeSeen)return false;
   ctx.state.endNoticeSeen=true;persist();return true;
 }
 function record(kind,count=1,at=undefined,id=undefined){
   if(kind==='gather'||(kind!=='gather-haul'&&!own(CHOICE_MISSIONS,kind)))return false;
   const ctx=read(),{phase,start,end,state,time,live}=ctx; if(at===undefined)at=live;
   const n=Math.floor(Number(count)); at=Number(at);
   if(ctx.trialFinished||phase==='closed'||!Number.isFinite(at)||at<start||at>=end||at>time||!Number.isSafeInteger(n)||n<=0)return false;
   const day=Math.floor((at-start)/DAY)+1;
   const key=id==null?null:kind+':'+String(id);
   if(key!==null&&own(state.seen,key))return false;
   const row=state.days[day]||(state.days[day]=newDay());
   prepareDay(day,row,hq(),haulGoal);
   if(kind==='gather-haul'){
     const claimed=tierCount(row,'gather'), max=usesTiers(row)?3:1;
     const cap=row.haul.unit*Math.max(0,max-(claimed*(claimed+1)/2));
     if(row.haul.progress>=cap)return false;
     if(key!==null)state.seen[key]=true;
     row.haul.progress+=Math.min(cap-row.haul.progress,n);persist();return true;
   }
   if(!missionIds(row).includes(kind))return false;
   const cap=capProgress(day,row,kind);
   const prev=readProgress(row,kind);
   if(prev>=cap)return false;
   if(key!==null)state.seen[key]=true;
   row.progress[kind]=Math.min(cap,prev+n); persist(); return true;
 }
 function claimMission(id,dayOverride){
   const {phase,state,day}=read();
   const requested=dayOverride===undefined?day:Number(dayOverride);
   const row=state.days[requested];
   if(phase!=='active'||!Number.isInteger(requested)||requested<1||requested>day||!row)return false;
   if(!missionIds(row).includes(id))return false;
   const mission=tierMission(requested,row,id);
   if(!mission.ready)return false;
   const earnedBefore=rowEarned(requested,row);
   if(id==='gather')row.haul.progress-=mission.goal;
   if(usesTiers(row,id)){
     if(id!=='gather'){
       const useAlt=mission.progress<mission.goal;
       const used=useAlt?mission.earnedAlternate.id:id, cost=useAlt?mission.earnedAlternate.goal:mission.goal;
       const applied=(row.applied||(row.applied={}))[id]||((row.applied[id])={});
       applied[used]=(applied[used]||0)+cost;
     }
     row.claimed[id]=mission.tiersClaimed+1;
   }else row.claimed[id]=true;
   if(row.rules===4)row.earned=earnedBefore+mission.charges;
   else if(row.choiceExpanded)row.choiceEarned=earnedBefore+mission.charges;
   state.charges+=mission.charges;state.earnedCharges+=mission.charges;persist();return mission.charges;
 }
 function exchange(){
   const {phase,state,day}=read();if(phase!=='active')return false;
   const row=state.days[day]||(state.days[day]=newDay());
   prepareDay(day,row,hq(),haulGoal);
   const offer=pulseOffer(state),cost=offer.cost;if((row.exchanged||0)>=EXCHANGE.limit||!(Number(coreBalance())>=cost)||!spendCores(cost))return false;
   state.discountCarry=offer.carry;row.exchanged=(row.exchanged||0)+1;state.charges++;persist();return true;
 }
 function award(reward,source='activity'){const scoped=gate(reward);grant(scoped,source);return scoped;}
 function attack(){
   const {phase,state}=read(); if(phase!=='active'||state.charges<1)return false;
   if(!state.bracket)state.bracket=getBracket();
   if(!state.waveLoot){
     state.waveLoot={current:{},total:{},partialWave:state.hp.some(hp=>hp<=0),partialTotal:state.spent>0};
   }
   const books=state.waveLoot;
   // Use purchased, rehearsal and unknown-origin charges first. This
   // leaves confirmed mission earnings unambiguous for later claims.
   if(state.charges<=state.earnedCharges)state.earnedCharges--;
   state.charges--;state.spent++;
   // Persist the seed so a reload cannot reroll a spent charge or choose easier waves.
   if(!Number.isInteger(state.pulseSeed))state.pulseSeed=Math.floor(random()*0x100000000)>>>0;
   const live=state.hp.flatMap((hp,i)=>hp>0?[i]:[]);
   const roll=key=>{
     let value=hash(state.pulseSeed+':'+state.wave+':'+state.spent+':'+key);
     value=Math.imul(value^(value>>>16),0x7feb352d);
     value=Math.imul(value^(value>>>15),0x846ca68b);
     return ((value^(value>>>16))>>>0)/0x100000000;
   };
   const lockOn=roll('lock')<.08;
   const hitIds=live.filter(i=>lockOn||roll('target-'+i)>=.22);
   if(!hitIds.length&&live.length)hitIds.push(live[Math.min(live.length-1,Math.floor(roll('fallback')*live.length))]);
   const chosen=new Set(hitIds),missed=live.filter(i=>!chosen.has(i)).map(i=>'target-'+i),hits=[];
   for(const i of hitIds){
     const damage=Math.min(state.hp[i],13+((state.spent*7+i*5)%8));
     state.hp[i]-=damage;
     hits.push({id:'target-'+i,damage,killed:!state.hp[i],reward:null});
   }
   for(const hit of hits)if(hit.killed){
     const index=Number(hit.id.slice(7));
     const resourceScale=(1+(state.wave-1)*.04)*(state.spent>100?1.2:1);
     const enemyReward={parts:Math.round((45+index*8)*resourceScale),data:Math.round((35+index*6)*resourceScale),cells:Math.round((18+index*4)*resourceScale)};
     if(index>=8){
       const rareRoll=roll('outer-loot-'+index);
       const rare=rareRoll<.05?'cores':rareRoll<.08&&Number(hq())>=11?'nullglass':null;
       if(rare&&(state.rare[rare]||0)<RARE_CAP[rare]){
         state.rare[rare]=(state.rare[rare]||0)+1;
         enemyReward[rare]=1;
       }
     }
     hit.reward=award(enemyReward);
     addWaveLoot(books.current,hit.reward);addWaveLoot(books.total,hit.reward);
   }
   const damagedTargets=TARGETS.map((name,i)=>({id:"target-"+i,name,hp:state.hp[i],maxHp:state.maxHp[i]}));
   const refreshed=state.hp.filter(hp=>hp>0).length<3;
   if(refreshed){
     state.waveRecap={
       wave:state.wave,nextWave:state.wave+1,defeated:state.hp.filter(hp=>hp<=0).length,
       rewards:{...books.current},total:{...books.total},partialWave:books.partialWave,partialTotal:books.partialTotal
     };
     books.current={};books.partialWave=false;
     state.wave++;state.maxHp=makeHp(state.wave);state.hp=state.maxHp.slice();
   }
   persist();return {spent:state.spent,hits,missed,lockOn,charges:state.charges,wave:state.wave,refreshed,damagedTargets};
 }
 function claimMilestone(id){
   const {phase,state,edition}=read(), spec=milestonesFor(edition).find(m=>m[0]===id);
   if(phase==='closed'||!spec||!milestoneReached(state,id,spec[1])||state.claimed[id])return false;
   state.claimed[id]=true;const reward=award(spec[2],'chest');persist();return reward;
 }
 function redeemLeftovers(kind){
   const ctx=read(),{state}=ctx, offer=settlementStatus(ctx);
   if(!offer.active||!offer.earned||(kind!=='cores'&&kind!=='supplies'))return false;
   const consumed=kind==='cores'?offer.coreAvailable*offer.coreCost:offer.earned;
   if(!consumed)return false;
   if(kind==='cores')state.settlementCores+=offer.coreAvailable;
   state.earnedCharges-=consumed;state.charges-=consumed;
   const reward=award(kind==='cores'?offer.coreReward:offer.supplyReward);
   persist();return {kind,consumed,reward};
 }
 function finishTrial(){
   if(!preview||!chargeTrial)return false;
   const {phase,state,time}=read();
   if(phase!=='active')return false;
   // End only this rehearsal window; never jump the underlying real clock,
   // reroll the board, or alter mission-earned/purchased charge balances.
   state.trialFinishedAt=time;
   persist();return true;
 }
 function claimRank(){
   const ctx=read(),{phase,state}=ctx;
   if(phase!=='claim'||state.rankClaimed||!state.spent)return false;
   const rank=board(ctx).leaderboard.find(row=>row.player).rank;
   const listed=rankPrize(rank);if(!listed)return false;
   state.rankClaimed=true;const reward=award(listed,'chest');persist();return reward;
 }
 function dismissWaveRecap(wave){
   const {state}=read();if(state.waveRecap?.wave!==Number(wave))return false;
   delete state.waveRecap;persist();return true;
 }
 return {view,endNotice,markEndNotice,record,attack,claimMission,claimMilestone,claimRank,exchange,dismissWaveRecap,redeemLeftovers,finishTrial};
 }
 return {create,DAY,ACTIVE,GRACE,CYCLE,EPOCH,EDITIONS};
});

