const cap=x=>Math.max(0,Math.min(1,x));
const mod=(a,b)=>((a%b)+b)%b;
export function attackBeat(age,reduced=false){
 // Keep directional feedback under reduced motion; only slow the pulse and omit spin.
 const cycle=reduced?1850:1550,t=mod(age,cycle)/cycle;
 const head=(t-.23)/.43,front=cap(head),tail=cap(head-.29),hit=cap((t-.66)/.24);
 return {t,head,front,tail,fire:head>0&&head<1.29,hit,impact:t>=.66&&t<.90,charge:t<.23?cap(t/.23):0};
}
export function gatherBatch(age,i,reduced=false){
 // Cohesive packets separate from the source and converge into the ship.
 const cycle=reduced?1680:1455,t=mod(age-i*cycle/3,cycle)/cycle;
 if(t>.82)return null;
 const progress=cap(t/.82),p=1-progress**.91;
 return {p,alpha:cap(progress*10)*cap((1-progress)*8),spin:reduced?0:age*.003,progress};
}
