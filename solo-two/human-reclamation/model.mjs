export const designs=[
{id:'shelter',name:'Longhouse refuge',hours:18,style:'Timber + patched canvas',stock:[9,4,1],role:'Dry sleeping space and a shared kitchen'},
{id:'clinic',name:'Field clinic',hours:30,style:'Pale stone + olive sheeting',stock:[11,8,4],role:'A sheltered place to care for survivors'},
{id:'greenhouse',name:'Market greenhouse',hours:36,style:'Window frames + recovered glazing',stock:[14,7,10],role:'A protected growing area and seed nursery'},
{id:'depot',name:'Roadside repair depot',hours:42,style:'Stone + weathered steel',stock:[13,18,5],role:'Tool storage and civilian vehicle repairs'},
{id:'water',name:'Cistern & washhouse',hours:54,style:'Riveted tanks + rough masonry',stock:[8,23,9],role:'Recovered water storage and washing supply'},
{id:'power',name:'Power cooperative',hours:66,style:'Concrete + salvaged solar panels',stock:[12,27,16],role:'Lighting and local workshop power'},
{id:'relay',name:'Signal watch station',hours:84,style:'Stone hut + timber lattice mast',stock:[24,19,18],role:'A lookout and settlement radio link'}
];
export const maxHours=Math.max(...designs.map(d=>d.hours));
export function evaluate(d,h) {
 h=Math.max(0,Math.min(d.hours,Number.isFinite(h)?h:0));const phase=h/d.hours;
 const stage=phase>=1?2:phase>=.44?1:0;
 const stock=d.stock.map(n=>Math.max(0,Math.floor(n*Math.min(1,phase/.44))-Math.floor(n*Math.max(0,(phase-.44)/.56))));
 return {h,phase,stage,stock,label:stage===0?'Scavenge & sort':stage===1?'Brace & rebuild':'Restored',image:'images/'+d.id+'-'+stage+'.jpg'};
}
