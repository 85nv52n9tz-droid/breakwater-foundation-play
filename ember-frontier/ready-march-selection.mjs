// Read-only selection policy. A new selection must already have a usable skin;
// this never assigns a skin, changes a repair, reserves a slot or launches a flight.
export function readyEquippedMarch({slots,skins,count,selected,canLaunch,skinLocked,canUseSkin}){
 for(let i=0;i<count;i++){
  const id=skins[i];
  if(i===selected||slots[i]||!id||!canLaunch(i)||skinLocked(i,id)||!canUseSkin(i,id))continue;
  if(slots.some((plan,n)=>n!==i&&plan?.ship===id))continue;
  if(skins.some((reserved,n)=>n!==i&&reserved===id))continue;
  return i;
 }
 return -1;
}
