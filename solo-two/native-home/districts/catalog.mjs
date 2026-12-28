import {loadDistrictGLB} from './district-glb.mjs';
import {installAssembly} from '../home-assembly.mjs?v=district-v6';
export const DISTRICT_CATALOG=Object.freeze([
 {key:'original',label:'Original Breakwater'},
 {key:'wasteland',label:'Wasteland Outpost'},{key:'ironshore',label:'Ironshore Depot'},
 {key:'tidewatch',label:'Tidewatch',glb:true},{key:'ridgegate',label:'Ridgegate Powerhouse',export:'createRidgegateHQ'},
 {key:'highline',label:'Highline',glb:true},{key:'verdant',label:'Verdant Conservatory',export:'createVerdantHQ'},
 {key:'orrery',label:'Orrery Station',export:'createOrreryHQ'},{key:'saffron',label:'Saffron Exchange',export:'createSaffronHQ'},
 {key:'frost',label:'Frostline Works',export:'createFrostlineHQ'},{key:'cairnreach',label:'Cairnreach Signal Archive',export:'createCairnreachHQ'},
 {key:'noel',label:'Noel Winter Railway Lodge',export:'createNoelHQ'},{key:'hollow',label:'Hollow Abbey Refuge',export:'createHollowHQ'},
 {key:'jade',label:'Jade Lanterns',export:'createJadeHQ'},{key:'sakura',label:'Sakura',export:'createSakuraHQ'},
 {key:'solstice',label:'Solstice Cistern Market',export:'createSolsticeHQ'},
 {key:'vip10',label:'VIP Sovereign Beacon',export:'createVIP10HQ'},{key:'meridian',label:'Special Meridian Earth Reliquary',export:'createMeridianHQ'},
]);
export const districtLabel=key=>DISTRICT_CATALOG.find(x=>x.key===key)?.label??'Original Breakwater';
export const districtKeys=DISTRICT_CATALOG.map(x=>x.key);
export const DEFAULT_DISTRICT='meridian';
export function initialDistrict(search=''){const p=new URLSearchParams(search),requested=p.get('district')??p.get('hq');return districtKeys.includes(requested)?requested:DEFAULT_DISTRICT}

export function decodeGlobe(raw){const n=raw.byteLength/12;if(n!==42618)throw Error('Wrong approved Earth globe vertex count');let v=new DataView(raw),p=new Float32Array(n*3),normal=new Float32Array(n*3),color=new Float32Array(n*3),linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;for(let i=0;i<n;i++)for(let j=0;j<3;j++){let k=i*3+j;p[k]=v.getInt16(i*12+j*2,true)/32767;normal[k]=v.getInt8(i*12+6+j)/127;color[k]=linear(v.getUint8(i*12+9+j)/255)}return {p,normal,color,n}}
async function globe(){let r=await fetch(new URL('../earth-globe.qmesh.gz',import.meta.url));if(!r.ok)throw Error('Approved Earth globe unavailable');let b=await r.arrayBuffer();if(b.byteLength!==42618*12)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return decodeGlobe(b)}
export async function createCatalogVariant(T,key,opt={}){
 const row=DISTRICT_CATALOG.find(r=>r.key===key);if(!row||key==='original')throw Error('Unknown district selection '+key);
 if(row.glb){let variant=await loadDistrictGLB(T,key);return {variant,assembly:variant.assembly}}
 const old=key==='wasteland'||key==='ironshore';let mod=await import(old?new URL('../'+key+'-hq.mjs?v=district-v6',import.meta.url).href:new URL(key+'-hq.mjs?v=districts-v15',import.meta.url).href);
 let patinaTexture=null;try{
 if(!old){patinaTexture=await new T.TextureLoader().loadAsync(new URL(key+'-patina.webp?v=districts-v15',import.meta.url).href);patinaTexture.colorSpace=T.SRGBColorSpace;patinaTexture.wrapS=patinaTexture.wrapT=T.RepeatWrapping;patinaTexture.anisotropy=4}
 let make=old?(key==='wasteland'?mod.createWastelandHQ:mod.createIronshoreHQ):mod[row.export],variant=make(T,{...opt,patinaTexture,globeData:key==='meridian'?await globe():null});variant.ownedTextures=patinaTexture?[patinaTexture]:[];return {variant,assembly:installAssembly(T,variant)}
 }catch(e){patinaTexture?.dispose();throw e}
}
export function disposeDistrict(scene,variant){scene.remove(variant.root);let geos=new Set,mats=new Set;variant.root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);if(Array.isArray(o.material))o.material.forEach(m=>mats.add(m));else mats.add(o.material)}});for(let g of geos)g.dispose();for(let m of mats)m.dispose();for(let t of variant.ownedTextures||[])t.dispose()}
