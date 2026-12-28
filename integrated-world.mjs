// Original Ember Frontier owns the game view and all march/action interactions.
import './campaign-save-slots.mjs?v=ember22';
import {installVictoryCutscenes} from './victory-cutscenes.mjs';
installVictoryCutscenes();
const engine=document.querySelector('#world');
const api=()=>{try{return engine.contentWindow}catch{return null}};
function field(){if(location.hash!=='#map')location.hash='map';return true}
function getSite(id){return api()?.FoundationCoastSite?.(id)??null}
function openSite(id){if(!getSite(id))return false;field();return api()?.FoundationSelectFieldSite?.(id)===true}
window.BreakwaterMapShell=Object.freeze({field,world:field,getSite,hasSite:id=>!!getSite(id),openSite,trackObjective(){field();return api()?.FoundationCoastTrack?.()===true},getStatus:()=>api()?.FoundationCoastStatus?.()??null,getFlights:()=>api()?.FoundationCoastFlights?.()||[]});
