import {note,panel,rows,tray,link} from './dock-panels-core.mjs';
export default function render(data){
 return panel('champ',tray('Championship standings',note('No championship is active.'))+
  tray('Personal Frontier record',data.online?rows([['Districts charted',data.charted],['Operations completed',data.clears]]):note('Connecting to your Frontier record…'))+
  tray('Event board',link('events','View Events','events')));
}
