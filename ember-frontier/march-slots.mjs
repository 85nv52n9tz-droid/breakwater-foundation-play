export function createMarchSlots(size=3){
 const slots=Array(size).fill(null), skins=Array(size).fill('');
 return {
  size, slots, skins,
  count:()=>slots.filter(Boolean).length,
  first:()=>slots.findIndex(s=>!s),
  any:()=>slots.some(Boolean),
  activeSkin:(id,except=-1)=>slots.some((s,n)=>n!==except&&s?.ship===id),
  preferred(n,options){return options.includes(skins[n])?skins[n]:options[0]??'';},
  start(n,plan){
   if(!plan?.ship||n<0||n>=size||slots[n]||this.activeSkin(plan.ship))return false;
   skins[n]=plan.ship;slots[n]=plan;return true;
  },
  release(n,plan){if(!plan||slots[n]!==plan)return false;slots[n]=null;return true;}
 };
}
