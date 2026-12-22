import {trackDuration,trackSample} from './objective-track.mjs?v=1';
import {shipCameraCenter} from './map-zoom.mjs?rev=36';
const tokens=new WeakMap();
export function mapMarchFocusToken(plan){
 if(!tokens.has(plan))tokens.set(plan,Object.freeze({}));
 return tokens.get(plan);
}
export function matchingMarch(slots,slot,token){
 if(!Number.isInteger(slot)||slot<0||slot>=slots.length)return null;
 const march=slots[slot];
 return march&&token&&tokens.get(march)===token?march:null;
}
export function beginMarchFocus(plan,pose,center,scale,clock,reduced){
 const from=[...center],aim=shipCameraCenter(pose);
 return {plan,from,start:clock,duration:trackDuration(from,aim,scale,reduced)};
}
export function marchFocusCenter(focus,drawnPose,time){
 return trackSample(focus.from,shipCameraCenter(drawnPose),focus.start,focus.duration,time).center;
}
