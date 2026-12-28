// Fictional game progression. Each complete Heart shutdown advances exactly
// one district cycle. Support victories, partial flights and failed attacks do not.
export const STARTER_SHIP_MODULES=Object.freeze({
 'rivet-ward':{id:'rivet-shield-coupler',name:'Rivet Shield Coupler',slot:'Shield',tier:2,art:'capacitor-bank'},
 'northwest-shards':{id:'flint-drive-regulator',name:'Flint Drive Regulator',slot:'Drive',tier:3,art:'lane-signal'},
 'north-watch':{id:'charred-hull-lattice',name:'Charred Hull Lattice',slot:'Hull',tier:4,art:'hard-shell'},
 'basalt-shear':{id:'basalt-power-relay',name:'Basalt Power Relay',slot:'Systems',tier:5,art:'reserve-firewall'}
});
export const validCycle=n=>Number.isSafeInteger(n)&&n>=0?Math.min(60,n):0;
export const cycleFactors=n=>{const c=validCycle(n);return {cycle:c,defense:1.22**c,retaliation:1.16**c,loot:1.10**c};};
export function cycleLoot(base,n){
 const c=validCycle(n);if(!c)return {...base};
 const multiplier=cycleFactors(c).loot;
 return Object.fromEntries(Object.entries(base).map(([k,v])=>[k,Math.max(v+c,Math.round(v*multiplier))]));
}
export function currentCycle(saved,id,cleared){return Math.max(validCycle(saved?.[id]),cleared?1:0)}
export function receiptId(districtId,targetId,cycle){return districtId+':'+validCycle(cycle)+':'+targetId}
export function moduleForClear(districtId,completed,held){
 const m=STARTER_SHIP_MODULES[districtId];
 return m&&completed>=2&&!Object.hasOwn(held??{},m.id)?m:null;
}
export function moduleCatalogue(held={}){
 return Object.entries(STARTER_SHIP_MODULES).filter(([,m])=>Object.hasOwn(held,m.id)).map(([source,m])=>({...m,source,...held[m.id]}));
}
