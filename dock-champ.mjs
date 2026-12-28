import {note,panel,rows,tray,link} from './dock-panels-core.mjs';
export default function render(data){
 return panel('champ',tray('City rankings',note('Personal standings on this device only. Online player rankings require a multiplayer service.'))+
  tray('Personal Frontier record',data.online?rows([['Districts charted',data.charted],['Operations completed',data.clears]]):note('Connecting to your Frontier record…'))+
  tray('Career record',data.weekly?rows([['Recon sorties',data.weekly.career.scout],['Supply hauls claimed',data.weekly.career.gather],['Combat sorties',data.weekly.career.attack],['Viruses trained',data.weekly.career.train],['Weekly personal best',data.weekly.career.best+' pts'],['Completed weekly circuits',data.weekly.career.weeks]]):note('Career records begin when the activity ledger is available. Earlier actions are not invented.'))+tray('Event board',link('events','View Events','events')));
}
