import {entries} from './ember-frontier/economy.mjs';
export const STORAGE='breakwater-economy-alliance-v1';
import {SITES} from './alliance-world-v2-data.mjs?v=world-v2';
export {SITES};
const MEMBERS=[
{id:'you',name:'You',role:'Leader',power:30,sprite:'Kindle',plot:null},
{id:'m1',name:'Nico Calder · AI',role:'Officer',power:30,sprite:'Bastion',plot:null},
{id:'m2',name:'Vera Solon · AI',role:'Member',power:26,sprite:'Aegis',plot:null},
{id:'m3',name:'Orin Hale · AI',role:'Member',power:24,sprite:'Anvil',plot:null}];
export const APPLICANTS=[{id:'m4',name:'Mara Voss · AI',role:'Member',power:24,sprite:'Argent',plot:null},{id:'m5',name:'Ezra Flint · AI',role:'Member',power:23,sprite:'Tempest',plot:null},{id:'m6',name:'Iris Vale · AI',role:'Member',power:27,sprite:'Hollow',plot:null}];
export const COMPETITIONS=[
{id:'survey',name:'Frontline Survey',days:[1,2],detail:'Survey a connected supply sector; score depends on active beacon and members.',fund:20,points:35},
{id:'convoy',name:'Alliance Supply Convoy',days:[3,4],detail:'Escort alliance supply through controlled territory; requires one secured facility.',fund:25,points:45},
{id:'defence',name:'Territorial Championship',days:[5,6,0],detail:'Coordinate a defensive patrol with the alliance roster; requires an occupied facility.',fund:30,points:60}
];
export const currentCompetition=now=>COMPETITIONS.find(x=>x.days.includes(new Date(now).getUTCDay()));
export const STUDIES=[
{id:'logistics',name:'Convoy Logistics',description:'Increases alliance supply contribution and convoy payout.',cost:120,hq:1},
{id:'defence',name:'Shield Network',description:'Strengthens simulated joint defences.',cost:150,hq:1},
{id:'coordination',name:'Rally Coordination',description:'Increases simulated rally strength.',cost:180,hq:1},
{id:'engineering',name:'Engineering Corps',description:'Reduces alliance construction times.',cost:150,hq:2},
{id:'intelligence',name:'Signal Intelligence',description:'Strengthens survey operations.',cost:170,hq:2},
{id:'recovery',name:'Recovery Network',description:'Reduces facility maintenance costs.',cost:170,hq:3},
{id:'trade',name:'Territory Trade',description:'Unlocks larger earned-credit exchange.',cost:210,hq:3},
{id:'strategy',name:'Joint Command',description:'Strengthens long-range patrols.',cost:240,hq:4}];
export const fresh=()=>({v:1,alliance:null,ledger:{},lastClock:0,log:[],score:{},help:{},donate:{},claims:{},pending:null});
const clone=x=>JSON.parse(JSON.stringify(x));
export const day=n=>new Date(n).toISOString().slice(0,10);
export function week(n){let t=new Date(n),d=t.getUTCDay();t.setUTCHours(0,0,0,0);t.setUTCDate(t.getUTCDate()-(d+6)%7);return day(+t)}
const by=id=>SITES.find(s=>s.id===id);
const close=(a,b,r=17)=>Math.hypot(a.x-b.x,(a.y-b.y)*.9)<=r;
export const unlocked=hq=>Number(hq)>=3;
export const beaconCap=(hq,level=1)=>Math.min(12,Math.max(1,Math.floor(Number(hq)/2)+Math.max(0,Math.min(5,Number(level)-1))));
export const covered=(a,id)=>!!a?.hqSite&&[a.hqSite,...a.beacons].some(b=>by(b)&&by(id)&&close(by(b),by(id),17+Math.max(0,Math.min(5,Number(a.level||1)-1))));
export function newAlliance(name,tag,mode='create'){const roster=clone(MEMBERS);if(mode==='join'){roster[0].role='Member';roster[1].role='Leader';roster[1].plot='southwest';roster[2].plot='north'}return {name,tag,roster,applications:clone(APPLICANTS),hqSite:mode==='join'?'central':null,beacons:mode==='join'?['west']:[],facilities:[],fund:0,studies:{},researchJob:null,rally:null,reinforcements:{},notice:'Keep supply routes open.',chat:[],helpRequests:[{id:'h1',name:'Nico Calder · AI',job:'Hangar construction'},{id:'h2',name:'Vera Solon · AI',job:'Signal research'}],level:1}}
export const canManage=a=>['Leader','Officer'].includes(a?.roster?.find(m=>m.id==='you')?.role);
export function restore(raw){try{const x=JSON.parse(raw||'null');if(x===null)return fresh();if(x.v!==1||typeof x!=='object'||Array.isArray(x)||!x.claims||!x.ledger||!x.score||!x.help||!x.donate||!Array.isArray(x.log))throw Error('invalid save');if(x.alliance&&(!Array.isArray(x.alliance.roster)||!Array.isArray(x.alliance.beacons)||!Array.isArray(x.alliance.facilities)||!x.alliance.studies))throw Error('invalid alliance');return x}catch{return null}}
const ok=(extra={})=>({ok:true,...extra}),bad=reason=>({ok:false,reason});
const log=(s,at,message)=>{s.log.unshift({at,message});s.log=s.log.slice(0,36)};
const addScore=(s,at,n)=>{const w=week(at);s.score[w]=(s.score[w]||0)+n};
const spend=(qty)=>entries([qty,qty,Math.ceil(qty*.4),Math.ceil(qty*.15)]);
const reward=(hq,n)=>entries([125,125,60,25].map(v=>Math.round(v*1.5**(Math.min(10,hq)-1)*n)));
export function settle(s,now){const a=s?.alliance;if(!a)return false;now=Math.max(s.lastClock||0,now);let changed=false;
 if(a.researchJob&&now>=a.researchJob.end){const j=a.researchJob;a.studies[j.id]=j.rank;a.researchJob=null;a.level=1+Math.floor(Object.values(a.studies).reduce((x,y)=>x+y,0)/2);log(s,now,'Alliance research complete: '+(STUDIES.find(x=>x.id===j.id)?.name??j.id));changed=true}
 if(a.rally&&now>=a.rally.end&&a.rally.phase==='march'){const site=by(a.rally.site);const strength=a.rally.strength+Object.values(a.rally.support).reduce((x,y)=>x+y,0);const won=strength>=site.power; a.rally.phase='resolved';a.rally.won=won;a.rally.result=strength;if(won&&!a.facilities.includes(site.id)){a.facilities.push(site.id);const receipt='capture:'+week(a.rally.end)+':'+site.id;if(!s.claims[receipt]){s.claims[receipt]=true;addScore(s,a.rally.end,80);a.fund+=40}}log(s,now,won?'Facility captured: '+site.name:'Rally withdrew: '+site.name);changed=true}
 if(changed)s.lastClock=now;return changed}
export function perform(state,action,hq,time){if(!state||!unlocked(hq))return bad('Alliance unlocks at HQ3.');const s=clone(state),now=Math.max(time,s.lastClock||0);settle(s,now);const a=s.alliance,d=day(now),w=week(now),manage=canManage(a);let debit=null,credit=null;const need=()=>bad('Create or join an alliance first.');const site=by(action.site);const record=(msg)=>log(s,now,msg);
 switch(action.type){
 case 'create':case 'join':{
 if(a)return bad('Already in an alliance.');const name=String(action.name||'').trim().slice(0,24),tag=String(action.tag||'').trim().toUpperCase().slice(0,5);if(name.length<3||! /^[A-Z0-9]{2,5}$/.test(tag))return bad('Enter a name and a 2–5 character alphanumeric tag.');s.alliance=newAlliance(name,tag,action.type);record('Joined '+name+' local alliance.');break}
 case 'leave':if(!a)return need();if(!action.confirm)return bad('Confirm leaving.');s.alliance=null;record('Left local alliance. Weekly limits remain.');break;
 case 'place':if(!a)return need();if(!manage)return bad('Only alliance leadership can place HQ.');if(a.hqSite)return bad('Alliance HQ is already placed.');if(!site||!['hq','plot'].includes(site.kind))return bad('Choose a marked landing.');debit=spend(90);a.hqSite=site.id;record('Alliance HQ established at '+site.name);break;
 case 'beacon':if(!a)return need();if(!manage||!a.hqSite)return bad('Leadership and placed HQ required.');if(!site||site.kind!=='plot'||a.hqSite===site.id||a.beacons.includes(site.id)||!covered(a,site.id)||a.roster.some(m=>m.plot===site.id))return bad('Choose an empty connected plot.');if(a.beacons.length>=beaconCap(hq,a.level))return bad('Beacon limit reached. Upgrade HQ.');debit=spend(45+a.beacons.length*15);a.beacons.push(site.id);record('Supply beacon installed at '+site.name);break;
 case 'move':if(!a)return need();if(!a.hqSite||!site||site.kind!=='plot'||site.id===a.hqSite||a.beacons.includes(site.id)||!covered(a,site.id)||a.roster.some(m=>m.plot===site.id))return bad('Choose a vacant plot inside supplied territory.');{const m=a.roster.find(m=>m.id===(action.member||'you'));if(!m||m.id!=='you'&&!manage)return bad('Only leadership can relocate AI members.');debit=spend(10);m.plot=site.id;record(m.name+' relocated on alliance map.')}break;
 case 'accept':case 'reject':if(!a)return need();if(!manage)return bad('Leadership required.');{let i=a.applications.findIndex(m=>m.id===action.id);if(i<0)return bad('Application unavailable.');if(action.type==='accept'&&a.roster.length>=Math.min(16,6+2*(a.level??1)))return bad('Roster full.');let [m]=a.applications.splice(i,1);if(action.type==='accept')a.roster.push(m);record((action.type==='accept'?'Accepted ':'Rejected ')+m.name);}break;
 case 'role':case 'kick':if(!a)return need();if(a.roster.find(m=>m.id==='you').role!=='Leader')return bad('Leader only.');{let m=a.roster.find(x=>x.id===action.id);if(!m||m.id==='you')return bad('Invalid member.');if(action.type==='role'){m.role=m.role==='Officer'?'Member':'Officer';record(m.name+' appointed '+m.role);}else{a.roster=a.roster.filter(x=>x!==m);record(m.name+' removed.')}}break;
 case 'promotion-request':if(!a)return need();{const m=a.roster.find(x=>x.id==='you');if(m.role!=='Member'||(s.score[w]||0)<60)return bad('Simulated leadership considers members with at least 60 weekly contribution points.');m.role='Officer';record('AI leader approved officer promotion based on contribution.');}break;
 case 'notice':if(!a)return need();if(!manage)return bad('Leadership required.');a.notice=String(action.text||'').trim().slice(0,120);record('Alliance notice updated.');break;
 case 'chat':if(!a)return need();{let message=String(action.text||'').trim().slice(0,140);if(!message)return bad('Message is empty.');a.chat.unshift({message,at:now});a.chat=a.chat.slice(0,20);}break;
 case 'donate':if(!a)return need();if((s.donate[d]||0)>=3)return bad('Daily donation limit reached.');debit=spend(25);s.donate[d]=(s.donate[d]||0)+1;a.fund+=25+5*(a.studies.logistics||0);addScore(s,now,15);record('Supplies donated to alliance research.');break;
 case 'research':if(!a)return need();if(!manage)return bad('Leadership required.');{let t=STUDIES.find(x=>x.id===action.id),rank=(a.studies[action.id]||0)+1;if(!t||rank>3||a.researchJob||a.fund<t.cost*rank)return bad('Research unavailable, existing job or insufficient alliance fund.');a.fund-=t.cost*rank;a.researchJob={id:t.id,rank,end:now+rank*120000};record('Started '+t.name);}break;
 case 'help':if(!a)return need();{let req=a.helpRequests.find(h=>h.id===action.id);if(!req||s.help[d+req.id]||(s.help[d+'count']||0)>=2)return bad('Already helped or daily limit reached.');s.help[d+req.id]=true;s.help[d+'count']=(s.help[d+'count']||0)+1;a.fund+=10;addScore(s,now,10);record('Assisted '+req.name);}break;
 case 'rally':if(!a)return need();if(!a.hqSite||!site||site.kind!=='facility'||!covered(a,site.id)||a.facilities.includes(site.id)||a.rally?.phase==='march')return bad('An uncaptured facility must be in territory, with no active rally.');if((s.ledger[d+'rally']||0)>=2)return bad('Two rally attempts per UTC day.');debit=spend(35);s.ledger[d+'rally']=(s.ledger[d+'rally']||0)+1;a.rally={site:site.id,phase:'march',end:now+45000,strength:30+hq*8+10*(a.studies.coordination||0),support:{}};record('Alliance rally launched: '+site.name);break;
 case 'reinforce':if(!a)return need();{let r=a.rally,m=a.roster.find(x=>x.id===action.id);if(!r||r.phase!=='march'||!m||m.id==='you'||r.support[m.id])return bad('Reinforcement not available.');r.support[m.id]=m.power+4*(a.studies.defence||0);record(m.name+' reinforced rally.');}break;
 case 'patrol':if(!a)return need();if(!a.facilities.length)return bad('Control a facility first.');if(s.ledger[d+'patrol'])return bad('Daily territory patrol already complete.');debit=spend(15);s.ledger[d+'patrol']=1;addScore(s,now,35);a.fund+=15;record('Territory patrol secured.');break;
 case 'competition':if(!a)return need();{let c=currentCompetition(now);if(!c||c.id!==action.id||!a.hqSite)return bad('Competition not active or alliance HQ unplaced.');if(s.ledger[d+'competition'])return bad('Daily competitive entry already completed.');if(c.id==='survey'&&!a.beacons.length)return bad('Build a supply beacon before surveying.');if(c.id!=='survey'&&!a.facilities.length)return bad('Secure a facility first.');const power=a.roster.filter(m=>m.plot).length*4+(a.studies.defence||0)*3+(a.studies.logistics||0)*3;debit=spend(20);s.ledger[d+'competition']=1;addScore(s,now,c.points+Math.min(15,power));a.fund+=c.fund;record(c.name+' completed with '+Math.min(15,power)+' coordination bonus.');}break;
 case 'claim':if(!a)return need();{let tier=Number(action.tier),threshold=[0,60,140,240][tier],receipt=w+'-alliance-'+tier;if(!threshold||s.claims[receipt]||(s.score[w]||0)<threshold)return bad('Reward not earned or already claimed.');credit=reward(hq,[0,.12,.16,.22][tier]);s.claims[receipt]=true;record('Alliance competitive milestone '+tier+' claimed.');}break;
 default:return bad('Unknown alliance action');
 }
 s.lastClock=now;return ok({state:s,debit,credit});
}
export function standings(s,now){let w=week(now),days=Math.floor((now-Date.parse(w))/86400000);days=Math.max(0,Math.min(6,days));return [{name:s.alliance?.name||'Independent',score:s.score[w]||0,own:true},{name:'Iron Covenant · AI',score:55+days*30},{name:'Slate Watch · AI',score:40+days*28},{name:'Meridian Circle · AI',score:22+days*30}].sort((a,b)=>b.score-a.score)}
