import {fresh,restore,perform,settle,unlocked,extensionView} from './alliance-model.mjs?v=world-v2';
import {debit,credit} from './ember-frontier/economy.mjs';
const read=state=>state.alliance==null?fresh():restore(JSON.stringify(state.alliance));
export function allianceView(state,config,t){const s=read(state);if(s)settle(s,t);return {hq:state.hq,available:unlocked(state.hq),state:s,now:t,extension:s?extensionView(s,state.hq,t):null};}
export function allianceAction(state,config,t,request){
 if(!unlocked(state.hq))return {ok:false,reason:'Alliance unlocks at HQ3.'};
 const current=read(state);if(!current)return {ok:false,reason:'Alliance data unavailable.'};
 if(request?.type==='settle'){if(!settle(current,t))return {ok:false,reason:'No pending alliance completion.'};state.alliance=current;return {ok:true,view:allianceView(state,config,t)}}
 const r=perform(current,request||{},state.hq,t);if(!r.ok)return r;
 const wallet={...state.resources};
 if(r.debit&&!debit(wallet,r.debit))return {ok:false,reason:'Not enough Frontier supplies.'};
 if(r.credit&&!credit(wallet,r.credit))return {ok:false,reason:'Alliance reward unavailable.'};
 state.resources=wallet;state.alliance=r.state;return {ok:true,view:allianceView(state,config,t)};
}
