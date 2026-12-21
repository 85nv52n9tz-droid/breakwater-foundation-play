import {note,panel,tray,link} from './dock-panels-core.mjs';
export default function render(){
 return panel('alliance',tray('Breakwater command',note('Independent command. You are not part of an alliance.'))+
  tray('Frontier',note('Your operations are solo.')+link('map','Open Map','map')+link('ops','Open Operations','ops')));
}
