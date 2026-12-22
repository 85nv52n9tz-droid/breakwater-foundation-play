export const items=[
 {id:'relay-lens',name:'Relay lens',hint:'A focusing lens from the front approach. The housing is intact.',x:-8.7,y:-12.2},
 {id:'shield-coupler',name:'Shield coupler',hint:'An isolation coupler from the west ledge. No power left in it.',x:-14.4,y:5.8},
 {id:'flight-recorder',name:'Flight recorder',hint:'A sealed recorder by the rear apron. The casing is still warm.',x:5.7,y:13.7}
];
export const ship={id:'redwing',name:'Redwing',hint:'Board Redwing and fly back to the map.',x:-15.9,y:-6};
export const inventoryKey='breakwater:foundation:cauter-salvage:v1';
export function readInventory(store){
 try{const v=JSON.parse(store.getItem(inventoryKey)??'[]');return Array.isArray(v)?[...new Set(v.filter(k=>items.some(i=>i.id===k)))]:[];}catch{return [];}
}
export function collect(store,id){
 if(!items.some(i=>i.id===id))return false;
 const held=readInventory(store);if(held.includes(id))return true;
 try{store.setItem(inventoryKey,JSON.stringify([...held,id]));return true;}catch{return false;}
}
export const within=(s,item)=>Math.hypot(s.x-item.x,s.y-item.y)<(item===ship?3.65:1.75);
