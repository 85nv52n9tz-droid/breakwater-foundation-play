// Small sidegrades for actual equipped cosmetics; no effect is granted by viewing
// an item, by owning an unequipped copy, or by a VIP/event/seasonal cosmetic.
const district={
 breakwater:['Breakwater'],Kindle:['Ember Waystation','assembly-tools',3],
 Anvil:['Iron Coil Yard','hull-reserve',3],Beacon:['Redline Repeater','relay-handoff',3],
 Bastion:['Perimeter Works','capacitor-bank',4],Argent:['Silver Observatory','sensor-calibration',4],
 Titan:['Steam Crane Apron','cargo-compression',3],Tempest:['Ice Accumulator Array','capacitor-bank',3],
 Imperial:['Brass Processional','packet-pressure',2],Eclipse:['Occultation Arc','route-mapping',4],
 Zenith:['Solar Fan Gardens','recovery-mesh',3],Aegis:['Shield Emitter Walk'],
 Meridian:['Atlas Data Embankment','route-mapping',3],Noel:['Straylight Commons'],
 Hollow:['Lanternbarrow Causeway'],Jade:['Moonwater Court'],Sakura:['Petal Weir'],
 Solstice:['Turquoise Quay'],Crownline:['Crownline'],ashglass:['Ashglass Works']
};
const hangar={
 breakwater:['Breakwater'],Kindle:['Kindle','recovery-mesh',3],Anvil:['Anvil','assembly-tools',2],
 Beacon:['Beacon','lane-signal',3],Bastion:['Bastion','hull-reserve',3],
 Argent:['Argent','route-mapping',3],Titan:['Titan','relay-handoff',3],
 Tempest:['Tempest','hull-reserve',2],Imperial:['Imperial','capacitor-bank',3],
 Eclipse:['Eclipse','sensor-calibration',3],Zenith:['Zenith','cargo-compression',3],
 Aegis:['Aegis'],Meridian:['Meridian','relay-handoff',2],Noel:['Noel'],Hollow:['Hollow'],
 Jade:['Jade'],Sakura:['Sakura'],Solstice:['Solstice'],ashglass:['Ashglass Vault']
};
const ship={
 'redwing-script':['Redwing'],'fleet-cicada':['Cicada','sensor-calibration',4],
 kestrel:['Kestrel','packet-pressure',3],'fleet-sundial':['Sundial','lane-signal',4],
 'fleet-aster':['Aster','cargo-compression',4],'fleet-glacier':['Glacier','capacitor-bank',4],
 'fleet-tern':['Tern','route-mapping',5],'fleet-atlas':['Atlas','hull-reserve',4],
 'fleet-bison':['Bison'],'fleet-caldera':['Caldera'],'fleet-seraph':['Seraph'],'fleet-mako':['Mako'],
 'fleet-narwhal':['Narwhal'],'fleet-orchid':['Orchid'],'fleet-wraith':['Wraith'],
 'fleet-vesper':['Vesper'],'ashglass-sablewing':['Ashglass Sablewing'],'fleet-scorpion':['Scorpion']
};
const tables={district,hangar,ship,march:ship};
function entry(table,id){
 const key=String(id??'').toLowerCase();
 return table&&Object.keys(table).find(x=>x.toLowerCase()===(key==='breakwater-works'?'breakwater':key));
}
export function cosmeticBonusSource(kind,id){
 const table=Object.hasOwn(tables,kind)?tables[kind]:null,key=entry(table,id);
 if(!key)return null;
 const [name,bonus,value]=table[key];
 return {id:key,name,bonuses:bonus?{[bonus]:value}:{}};
}
export const APPEARANCE_STORAGE_KEY='vice-blackout-appearance-v15';
const family=id=>id==='breakwater'||id==='Crownline'?'earth':id==='ashglass'?'vault':'port';
// Mirrors the live appearance loader, including mate fallback and the VIP gate.
// Callers should pass actual rank from profile, never a catalogue preview.
export function equippedAppearanceBonusSources(storage,vipRank=0){
 const equip={district:'breakwater',hangar:'breakwater'};
 try{
  const saved=JSON.parse((storage??globalThis.localStorage)?.getItem(APPEARANCE_STORAGE_KEY)??'null');
  for(const kind of Object.keys(equip)){
   const id=entry(tables[kind],saved?.[kind]);
   if(id&&(id!=='Aegis'||Number(vipRank)>=10))equip[kind]=id;
  }
 }catch{}
 if(family(equip.district)!==family(equip.hangar))equip.hangar=equip.district==='Crownline'?'breakwater':equip.district;
 return Object.keys(equip).map(kind=>cosmeticBonusSource(kind,equip[kind]));
}
const labels={
 'packet-pressure':'attack power','cargo-compression':'gather haul','capacitor-bank':'effective shields',
 'hull-reserve':'effective hull','lane-signal':'cruise speed','relay-handoff':'gather work time',
 'recovery-mesh':'ship repair time','assembly-tools':'construction time',
 'sensor-calibration':'scout work time','route-mapping':'scout fog revealed'
};
const reduced=new Set(['relay-handoff','recovery-mesh','assembly-tools','sensor-calibration']);
export function cosmeticBonusCopy(kind,id){
 const rows=Object.entries(cosmeticBonusSource(kind,id)?.bonuses??{});
 return rows.length?rows.map(([key,value])=>`${reduced.has(key)?'−':'+'}${value}% ${labels[key]}`).join(' · '):'No stat bonus';
}
