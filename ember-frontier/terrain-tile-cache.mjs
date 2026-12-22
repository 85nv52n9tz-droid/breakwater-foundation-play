// Current visible high-detail terrain only. New decoded tiles are admitted once
// camera input settles, so a crop doesn't change texture under moving fingers.
export function createTerrainTileCache({load,ready=()=>{},parallel=2,limit=16}={}){
 if(typeof load!=='function')throw new TypeError('terrain tile loader required');
 const active=new Set(),entries=new Map(),failed=new Map();
 let visible=new Map(),budget=limit;
 const forever=30000;
 function trim(){
  for(const [key] of entries){
   if(entries.size<=budget)break;
   if(!visible.has(key))entries.delete(key);
  }
  // The terrain has a small bounded key space, but don't keep obsolete error records.
  for(const [key,until] of failed)if(until<Date.now())failed.delete(key);
 }
 function pump(){
  if(active.size>=parallel)return;
  for(const key of visible.keys()){
   if(active.size>=parallel)break;
   if(active.has(key)||entries.has(key)||failed.has(key))continue;
   active.add(key);
   Promise.resolve().then(()=>load(key)).then(pic=>{
    if(!pic)throw new Error('Terrain tile unavailable');
    if(visible.has(key)){
     entries.set(key,{pic,admitted:false});ready(key);
    }
   }).catch(()=>{failed.set(key,Date.now()+forever);}).finally(()=>{
    active.delete(key);trim();pump();
   });
  }
 }
 function visit(tiles,{settling=false}={}){
  // Order is nearest-center first. Pending work outside the latest view is
  // discarded on the next visit; active transfers are naturally bounded.
  visible=new Map(tiles.map(tile=>[tile.key,tile]));
  budget=Math.max(limit,visible.size+3);trim();
  const readyTiles=[];
  for(const [key,tile] of visible){
   const data=entries.get(key);
   if(!data)continue;
   if(!settling)data.admitted=true;
   entries.delete(key);entries.set(key,data);
   if(data.admitted)readyTiles.push({...tile,pic:data.pic});
  }
  pump();return readyTiles;
 }
 function pendingAdmission(){
  for(const key of visible.keys()){
   const row=entries.get(key);
   if(row&&!row.admitted)return true;
  }
  return false;
 }
 return {visit,pendingAdmission};
}
