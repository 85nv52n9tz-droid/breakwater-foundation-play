/* The same Tier I assets are used in the Lab selector and Nano reserves. */
const strains=['glass-worm','bastion-trojan','relay-rootkit'];
export function strainTierArtwork(strain,tier=0){
 const id=strains[strain];
 if(id==null||!Number.isInteger(tier)||tier<0||tier>2)return null;
 const artRevision=id==='glass-worm'?'mechanical-v3':'native-idle-v2';
 return 'assets/lab/'+id+'-'+artRevision+'-t'+(tier+1)+'.webp';
}
export const strainArtwork=Object.freeze(strains.map((_,i)=>strainTierArtwork(i)));
