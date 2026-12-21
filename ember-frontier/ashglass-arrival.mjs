// Crownline's equip reveal is rendered only: it never creates a flight order.
export const seconds=7;
export const dock=[37,24];
export function arrival(age){
 const smooth=u=>u*u*(3-2*u),clamp=u=>Math.min(1,Math.max(0,u));
 const end=.34, tau=2*Math.PI, ramp=[.18,.983666];
 const p0=[54*Math.cos(end),-7+43*Math.sin(end)];
 const t0=[-54*Math.sin(end),43*Math.cos(end)];
 const tlen=Math.hypot(...t0);
 const p1=p0.map((x,i)=>x+t0[i]/tlen*18);
 const p2=dock.map((x,i)=>x+ramp[i]*19);
 if(age<4.45){
  const u=clamp(age/4.45),a=end-tau+tau*u;
  return {p:[54*Math.cos(a),-7+43*Math.sin(a)],heading:Math.atan2(43*Math.cos(a),-54*Math.sin(a)),bank:33*smooth(clamp(age/.80)),alt:10,alpha:smooth(clamp(age/.32))};
 }
 const t=clamp((age-4.45)/2.55), power=(tlen*tau/4.45)*2.55/54;
 const u=1-Math.pow(1-t,power),v=1-u;
 const d=p0.map((x,i)=>3*v*v*(p1[i]-x)+6*v*u*(p2[i]-p1[i])+3*u*u*(dock[i]-p2[i]));
 return {p:p0.map((x,i)=>v*v*v*x+3*v*v*u*p1[i]+3*v*u*u*p2[i]+u*u*u*dock[i]),heading:Math.atan2(d[1],d[0]),bank:33*(1-smooth(t)),alt:10-8.9*smooth(t),alpha:1};
}
