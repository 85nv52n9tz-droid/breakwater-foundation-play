const cap=v=>Math.min(1,Math.max(0,v));
export function combatIndicatorVisible(task,p,scale,limit,start){
 return task==='attack'&&!!p?.visible&&!p.inside&&scale>=.78&&
  (p.phase==='At destination'&&p.t<=start+(limit??Infinity)+460||limit!=null&&p.t>start+limit&&p.t<start+limit+460);
}
export function drawCombatIndicator(ctx,{x,y,width=30,shield,hull,flash=0}){
 const h=5,half=(width-5)/2,left=x-width/2,top=y-h*.5;
 ctx.save();ctx.beginPath();ctx.moveTo(left+2,top);ctx.lineTo(left+width-1,top);ctx.lineTo(left+width,top+1);ctx.lineTo(left+width-2,top+h);ctx.lineTo(left+1,top+h);ctx.lineTo(left,top+h-1);ctx.closePath();
 ctx.fillStyle='#0c1419ed';ctx.fill();ctx.strokeStyle=flash>.15?'rgba(210,217,216,'+(.36+flash*.25)+')':'#979fa352';ctx.lineWidth=.65;ctx.stroke();
 const side=(a,v,hi,track,deep)=>{
  ctx.fillStyle=track;ctx.fillRect(a,top+1.4,half,2.25);ctx.globalAlpha=.72+flash*.28;
  const g=ctx.createLinearGradient(0,top+1.38,0,top+3.76);g.addColorStop(0,deep);g.addColorStop(.42,hi);g.addColorStop(1,deep);
  ctx.fillStyle=g;ctx.fillRect(a,top+1.4,half*cap(v/10000),2.25);ctx.globalAlpha=1;
 };
 side(left+1.5,hull,'#a9bc8b','#293727','#5d7452');side(x+1,shield,'#9bc3ce','#25313b','#4e7580');
 ctx.fillStyle='#d4ddce21';ctx.fillRect(left+2.6,top+1.05,width-5.2,.42);
 ctx.strokeStyle='#c2b6a16b';ctx.lineWidth=.58;ctx.beginPath();ctx.moveTo(x+.35,top+.4);ctx.lineTo(x-.35,top+h-.4);ctx.stroke();ctx.restore();
}
