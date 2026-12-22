// Vertex-colored collectible geometry built for the walkabout's 11-float mesh stream.
const rgba=(a,b,c)=>[a,b,c];
const caseDark=rgba(.065,.10,.13),steel=rgba(.27,.38,.42),brass=rgba(.62,.37,.12),rim=rgba(.18,.23,.26),
 jade=rgba(.055,.52,.38),blue=rgba(.04,.35,.58),light=rgba(.55,.81,.83),orange=rgba(.82,.25,.075),black=rgba(.025,.035,.041);
export function salvageMesh(item,z){
 const out=[],X=item.x,Y=item.y,cs=Math.cos(.34),sn=Math.sin(.34);
 function tri(a,b,c,col,rough=.35,metal=.55){
  const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
  if(l<1e-8)return;
  for(const p of [a,b,c])out.push(X+p[0]*cs-p[1]*sn,Y+p[0]*sn+p[1]*cs,z+p[2],
    (n[0]*cs-n[1]*sn)/l,(n[0]*sn+n[1]*cs)/l,n[2]/l,...col,rough,metal);
 }
 const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k);};
 function tier(cx,cy,bottom,top,w,d,bevel,col){
  const q=(h,ww,dd)=>[[-ww+bevel,-dd], [ww-bevel,-dd], [ww,-dd+bevel],[ww,dd-bevel],[ww-bevel,dd],[-ww+bevel,dd],[-ww,dd-bevel],[-ww,-dd+bevel]].map(([a,b])=>[cx+a,cy+b,h]);
  const l=q(bottom,w,d),h=q(top,w-.025,d-.025);
  for(let k=0;k<8;k++){let j=(k+1)%8;quad(l[k],l[j],h[j],h[k],col);tri([cx,cy,top],h[k],h[j],col);tri([cx,cy,bottom],l[j],l[k],col);}
 }
 function ring(cx,cy,R,r,b,t,col,N=20){
  const pt=(n,a,h)=>[cx+a*Math.cos(n*2*Math.PI/N),cy+a*Math.sin(n*2*Math.PI/N),h];
  for(let k=0;k<N;k++){
   quad(pt(k,R,b),pt(k+1,R,b),pt(k+1,R,t),pt(k,R,t),col);
   if(r>0)quad(pt(k+1,r,b),pt(k,r,b),pt(k,r,t),pt(k+1,r,t),col);
   quad(pt(k,R,t),pt(k+1,R,t),pt(k+1,r,t),pt(k,r,t),col);
  }
 }
 if(item.id==='relay-lens'){
  tier(0,0,.02,.115,.39,.36,.11,caseDark);
  ring(0,0,.32,.20,.10,.225,brass);ring(0,0,.288,.212,.22,.31,rim);ring(0,0,.224,.17,.285,.342,steel);
  ring(0,0,.179,0,.26,.315,blue);ring(0,0,.115,0,.31,.342,light);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.78;ring(.29*Math.cos(a),.29*Math.sin(a),.034,0,.25,.315,light,7);}
 }else if(item.id==='shield-coupler'){
  tier(0,0,.02,.115,.42,.29,.080,caseDark);
  for(const x of [-.22,.22]){
   ring(x,0,.167,.095,.11,.21,steel);ring(x,0,.14,.09,.21,.32,brass);
   ring(x,0,.12,.082,.31,.35,steel);ring(x,0,.083,0,.14,.25,jade);
   for(let i=0;i<4;i++){const a=i*Math.PI/2;ring(x+.137*Math.cos(a),.137*Math.sin(a),.027,0,.30,.35,rim,6);}
  }
  for(const y of [-.20,.20])tier(0,y,.11,.165,.22,.066,.04,rim);
  tier(0,0,.114,.212,.10,.12,.04,steel);
 }else{
  tier(0,0,.02,.15,.38,.265,.088,caseDark);tier(0,0,.15,.27,.36,.246,.079,orange);
  tier(0,0,.27,.302,.335,.226,.075,rim);
  for(const x of [-.25,.25])for(const y of [-.15,.15])ring(x,y,.049,0,.285,.324,brass,8);
  tier(-.018,-.044,.302,.328,.20,.11,.052,black);
  for(let i=0;i<3;i++)tier(-.094+.075*i,-.039,.327,.34,.035,.032,.017,i===1?orange:light);
  for(let i=0;i<4;i++)tier(-.15+.09*i,.132,.301,.325,.041,.039,.017,steel);
 }
 return Float32Array.from(out);
}
