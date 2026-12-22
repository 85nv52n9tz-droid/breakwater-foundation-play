const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Position in the usable play area, independently of the selected roof.
export function siteCardLayout({x,y,groundY=y,width,height,dockTop=height,hudBottom=0,cardWidth,cardHeight}){
 const pad=9,gap=14;
 const left=clamp((width-cardWidth)*.5,pad,Math.max(pad,width-cardWidth-pad));
 const bottom=Math.max(pad+1,Math.min(height,dockTop)-pad);
 const minUseful=Math.min(135,cardHeight,bottom-pad);
 const first=clamp(hudBottom+pad,pad,bottom-minUseful);
 const usableHeight=bottom-first,displayHeight=Math.min(cardHeight,usableHeight),last=bottom-displayHeight;
 const middle=(first+last)*.5;
 const above=Math.min(middle,y-gap-displayHeight),below=Math.max(middle,groundY+gap);
 const canAbove=above>=first,canBelow=below<=last;
 let top=middle;
 if(canBelow&&(!canAbove||below-middle<=middle-above))top=below;
 else if(canAbove)top=above;
 const opensBelow=top>=groundY+gap;
 const distance=opensBelow?top-groundY:y-(top+displayHeight);
 return {left,top,opensBelow,showPin:distance>=0&&distance<=30,pin:clamp(x-left,gap,Math.max(gap,cardWidth-gap)),maxHeight:usableHeight};
}
export const heartDuration=ms=>{
 const seconds=Math.max(0,Math.ceil(ms/1000)),minutes=Math.floor(seconds/60),part=seconds%60;
 return minutes?`${minutes}m${part?' '+part+'s':''}`:`${part}s`;
};
export function counterattackCopy(phase,chargeTime,timing=null){
 if(timing){
  const left=timing.leftMs==null?'':heartDuration(timing.leftMs);
  return phase==='offline'?`Armed. Reboot in ${left}, then it starts charging.`:
   phase==='primed'?`Rebooted and charging. Launch in ${left}.`:
   phase==='incoming'?`Launched. Reaches Breakwater in ${left}.`:
   'Defeating this Heart arms a surge toward Breakwater.';
 }
 if(phase==='offline')return `Armed. When the Heart reboots, it charges for ${chargeTime} before launching toward Breakwater.`;
 if(phase==='primed')return 'The Heart has rebooted and is charging its surge toward Breakwater.';
 return `Shutting down this Heart arms a counterattack. After reboot, it charges for ${chargeTime}, then launches toward Breakwater.`;
}
export function relayRecoveryCopy(state){
 if(!state)return '';
 if(state.owned)return state.reusable?'Recovery complete. Fleet EMP remains active. This relay still gathers supplies.':
  'Recovery complete. Fleet EMP remains active. There is nothing more to collect here.';
 if(state.fragmentsOnly)return `Runoff EMP fragments: ${state.fragments}/${state.limit}. Recover one per completed flight. Collect all ${state.limit} to unlock fleet-wide EMP protection for Runoff Lock.`;
 if(state.first)return 'The first recovery here guarantees fleet-wide EMP protection.';
 return `Recover the module or earn a fragment. Fragments: ${state.fragments}/${state.limit}. Collect ${state.limit} to unlock fleet-wide EMP protection.`;
}
export function siteCardTheme(action,role){
 if(action==='attack')return role==='heart'?'heart':'support';
 if(action==='scout')return 'scout';
 return 'gather';
}
