// Presentation only: this queue cannot dispatch orders, reveal fog, award
// resources, or change the campaign. It stores only IDs of unshown scenes.
import {planRelayEscape,sampleRelayEscape,ESCAPE_DURATION} from './relay-escape.mjs?rev=visible-15';
const KEY='vice-ai-scout-story-queue-v1';
const safeSite=x=>typeof x==='string'&&x.length>0&&x.length<160;
export function scoutCaptureKey(plan,outcome){
 if(!outcome?.ok||!safeSite(plan?.target?.id))return null;
 if(plan.task==='recover'&&outcome.type==='recovery'&&outcome.obtained===true&&typeof outcome.moduleId==='string')return 'emp:'+outcome.moduleId;
 if(plan.task==='attack'&&outcome.type==='research-facility-captured')return 'facility:'+plan.target.id;
 return null;
}
export function createScoutStoryQueue(storage){
 let pending=[],finished=new Set(),scene=null;
 try{const v=JSON.parse(storage?.getItem(KEY)??'null');if(v?.v===1){pending=Array.isArray(v.pending)?v.pending.filter(x=>safeSite(x?.siteId)&&safeSite(x?.key)).slice(0,12):[];finished=new Set(Array.isArray(v.finished)?v.finished.filter(safeSite).slice(-30):[]);}}catch{}
 const persist=()=>{try{storage?.setItem(KEY,JSON.stringify({v:1,pending:pending.filter(x=>!x.replay),finished:[...finished].slice(-30)}));}catch{}};
 const done=()=>{const item=pending.shift();if(item&&!item.replay)finished.add(item.key);scene=null;persist();};
 return {
  enqueue(plan,outcome){const key=scoutCaptureKey(plan,outcome);if(!key||finished.has(key)||pending.some(x=>x.key===key))return false;pending.push({key,siteId:plan.target.id});persist();return true;},
  replay(site){if(!safeSite(site?.id))return false;const old=pending.findIndex(x=>x.siteId===site.id);if(old===0){scene=null;pending[0].manual=true;return true;}if(old>0){const item=pending.splice(old,1)[0];item.manual=true;pending.unshift(item);}else pending.unshift({key:'replay:'+site.id,siteId:site.id,replay:true,manual:true});scene=null;persist();return true;},
  peek(){return pending[0]??null;},discard(){done();},
  pause(){if(scene)scene.last=null;},
  advance(time,{site,home,bounds,fogged,visible,reduced=false}){
   const item=pending[0];if(!item)return null;
   if(!visible||!site){if(scene)scene.last=null;return null;}
   if(!scene||scene.key!==item.key){const route=planRelayEscape(site,home,bounds,fogged);if(!route){done();return null;}scene={key:item.key,route,age:0,last:null};}
   if(scene.last!=null)scene.age+=Math.max(0,Math.min(100,time-scene.last));scene.last=time;
   if(scene.age>=ESCAPE_DURATION){done();return null;}
   // Respect OS motion preference without hiding mission information. Explicit
   // replay requests can show the entire smooth animation even in this mode.
   const lowMotion=reduced&&!item.manual,frame=sampleRelayEscape(scene.route,lowMotion?900:scene.age);
   return frame?{...frame,kind:'escape',siteId:item.siteId,lowMotion,label:'AI scout · departure'}:null;
  }
 };
}
