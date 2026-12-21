const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// The tail points at the roof even when the card is pushed away from a screen edge.
export function siteCardLayout({x,y,width,height,cardWidth,cardHeight}){
 const pad=9;
 const left=clamp(x-cardWidth/2,pad,Math.max(pad,width-cardWidth-pad));
 const top=clamp(y-cardHeight-14,pad,Math.max(pad,height-cardHeight-pad));
 return {left,top,pin:clamp(x-left,14,cardWidth-14)};
}
export function siteCardTheme(action,role){
 if(action==='attack')return role==='heart'?'heart':'support';
 if(action==='scout')return 'scout';
 return 'gather';
}
