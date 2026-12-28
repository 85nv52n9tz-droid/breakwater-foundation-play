import * as T from './three.module.js';
export const random=(seed)=>{let k=seed>>>0;return()=>{k+=0x6D2B79F5;let t=Math.imul(k^k>>>15,1|k);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}};
const up=new T.Vector3(0,1,0),v1=new T.Vector3(),v2=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),scale=new T.Vector3(1,1,1),tmp=new T.Vector3;
export class Builder{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[]}
 add(g,col,transform,preserveColor=false){let po=g.attributes.position,no=g.attributes.normal,uv=g.attributes.uv,idx=g.index?.array||Array.from({length:po.count},(_,i)=>i),nm=new T.Matrix3().getNormalMatrix(transform),cc=new T.Color(col);
  for(let i of idx){v1.fromBufferAttribute(po,i).applyMatrix4(transform);v2.fromBufferAttribute(no,i).applyMatrix3(nm).normalize();this.p.push(v1.x,v1.y,v1.z);this.n.push(v2.x,v2.y,v2.z);let co=g.attributes.color;if(preserveColor&&co)this.c.push(cc.r*co.getX(i),cc.g*co.getY(i),cc.b*co.getZ(i));else this.c.push(cc.r,cc.g,cc.b);this.u.push(uv?uv.getX(i):0,uv?uv.getY(i):0)}return this}
 geometry(){let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.computeBoundingSphere();return g}
}
const boxGeo=new T.BoxGeometry(1,1,1),planeGeo=new T.PlaneGeometry(1,1);
function box(b,x,y,z,w,h,d,col,ry=0,rx=0,rz=0){q.setFromEuler(new T.Euler(rx,ry,rz));m.compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d));b.add(boxGeo,col,m)}
function stick(b,a,c,ra,rb,col,segments=7){let av=new T.Vector3(...a),cv=new T.Vector3(...c),d=cv.clone().sub(av);if(d.length()<.001)return;let g=new T.CylinderGeometry(rb,ra,d.length(),segments,1);q.setFromUnitVectors(up,d.clone().normalize());m.compose(av.add(cv).multiplyScalar(.5),q,scale);b.add(g,col,m)}
function branchLeaf(b,x,y,z,w,h,rot,tilt,col){q.setFromEuler(new T.Euler(tilt,rot,0));m.compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,1));b.add(planeGeo,col,m)}
const bark=[0x514330,0x65543b,0x423a2e,0x6e624e],leaf=[0x8d945e,0x6e8051,0xb3b17a,0x75864b];
export function treeGeometry(type,variant,lod='near'){
 let rnd=random(11199+type*371+variant*91),wood=new Builder,green=new Builder,dead=type===3,pine=type===1,scrub=type===2,H=(dead?6.5:pine?8.4:scrub?4.0:6.2)*(.85+rnd()*.25),r=(pine?.24:scrub?.14:.27)*(.85+rnd()*.32),steps=lod==='far'?2:5;
 let points=[[0,-.2,0]],barkCol=0xcbb89e;
 for(let i=1;i<=steps;i++){let t=i/steps;points.push([(rnd()-.5)*t*.4,H*t,(rnd()-.5)*t*.36]);stick(wood,points[i-1],points[i],r*(1-(i-1)/steps*.88),r*(1-i/steps*.88),barkCol,lod==='near'?8:5)}
 if(lod!=='far')for(let j=0;j<5;j++){let a=j*1.257+rnd()*.3;stick(wood,[0,.20,0],[Math.cos(a)*r*2.4,-.16,Math.sin(a)*r*2.4],r*.35,r*.08,0xab967a,6)}
 let branches=lod==='near'?(pine?14:scrub?8:11):lod==='mid'?6:3;
 for(let j=0;j<branches;j++){let t=pine?.20+j/branches*.7:.40+j/branches*.48,a=j*2.399+variant*.51,reach=(pine?(1-t)*2.8+0.38:scrub?1.65:2.05)*(0.76+rnd()*.5),ay=H*t,dy=pine?.32:0.85+rnd()*.65;
  let a0=[0,ay,0],a1=[Math.cos(a)*reach*.58,ay+dy*.55,Math.sin(a)*reach*.58],a2=[Math.cos(a)*reach,ay+dy,Math.sin(a)*reach];
  if(lod!=='far'){stick(wood,a0,a1,r*.45*(1-t*.55),r*.23,barkCol,6);stick(wood,a1,a2,r*.23,r*.035,0xa99b82,5)}
  let n=lod==='near'?4:lod==='mid'?2:1;
  for(let k=0;k<n;k++){let a3=a+(k%2?1:-1)*(.35+rnd()*.45),rr=reach*(.8+rnd()*.42),bx=Math.cos(a3)*rr,bz=Math.sin(a3)*rr,by=ay+dy+.2+rnd()*.75;
   if(lod==='near')stick(wood,a1,[bx,by,bz],r*.13,r*.015,barkCol,5);
   if(!dead){let size=(pine?1.9:scrub?2.0:2.6)*(.66+rnd()*.35),cards=lod==='near'?5:lod==='mid'?3:2;for(let l=0;l<cards;l++){let angle=a3+l*Math.PI/cards;branchLeaf(green,bx,by,bz,size,size*(pine?.76:.94),angle,(rnd()-.5)*.9,0xffffff)}}
  }
 }
 if(!dead){for(let j=0;j<(lod==='near'?8:4);j++){let a=j*1.87,rr=pine?.46:.9;branchLeaf(green,Math.cos(a)*rr,H-.45+Math.sin(a)*.28,Math.sin(a)*rr,pine?1.55:2.4,pine?1.45:1.9,a,(rnd()-.5)*1.2,0xffffff)}}
 return {wood:wood.geometry(),green:green.geometry()};
}
export function rockGeometry(variant,lod='near'){let rnd=random(9941+variant*331),g=new T.IcosahedronGeometry(1,lod==='near'?2:1),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=Math.sin(x*4.5+variant)*Math.cos(z*6.3+y*2.1),n2=Math.sin(z*8.2+x*4.1+variant*.7),f=1+.13*n+.068*n2;let yy=y*f;yy=Math.sign(yy)*Math.pow(Math.abs(yy),.93);p.setXYZ(i,x*f,yy,z*f)}
 // orient weathered faces by shared rounded normals and subtly mottled mineral colors
 g.computeVertexNormals();let colors=[];for(let i=0;i<p.count;i++){let y=p.getY(i),x=p.getX(i),z=p.getZ(i),c=new T.Color([0x756d5d,0x635e56,0x818079,0x676359][variant]);let dust=.83+.18*Math.sin(x*5.6+z*3.2+y*7.3)+.07*Math.sin(y*13.1);c.multiplyScalar(dust);colors.push(c.r,c.g,c.b)}g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g}
function polygon(b,points,depth,col,translate,rot){let shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});q.setFromEuler(new T.Euler(...rot));m.compose(new T.Vector3(...translate),q,scale);b.add(g,col,m)}
function wall(b,run,h,thick,z,rnd,material=0x888171,angle=0,offsetX=0,offsetY=0,door=false){let sections=Math.max(2,Math.round(run/2.0)),seg=run/sections,x=-run/2,top=0;
 // Actual broken masonry wall built from lower sill, uprights and interrupted lintels; open window voids have no hidden face.
 for(let i=0;i<sections;i++){let l=x+i*seg,r=l+seg,hh=h*(.58+rnd()*.42),sill=door&&i===Math.floor(sections/2)?0:Math.min(.85,hh*.36),winH=Math.min(1.3,hh-sill-.4),pillar=.34+seg*.08;
  const local=(xx,yy,zz)=>[offsetX+xx*Math.cos(angle)+zz*Math.sin(angle),yy+offsetY,z-xx*Math.sin(angle)+zz*Math.cos(angle)];
  let a=local(l,0,0);let brickTone=new T.Color(material).multiplyScalar(.87+rnd()*.22).getHex();if(!(i===0&&rnd()<.22))polygon(b,[[0,0],[pillar,0],[pillar,hh*(.94+rnd()*.05)],[.12,hh],[0,hh*.94]],thick,brickTone,a,[0,angle,0]);
  if(sill>.1){a=local(l+pillar,0,0);polygon(b,[[0,0],[seg-pillar,0],[seg-pillar,sill],[0,sill+.05]],thick,brickTone,a,[0,angle,0]);}
  if(winH>0&&rnd()>.24){a=local(l+pillar,sill+winH,0);let height=Math.max(.22,hh-sill-winH);polygon(b,[[0,0],[seg-pillar,0],[seg-pillar,height*.65],[seg*.65,height],[seg*.3,height*.88],[0,height*.76]],thick,material,a,[0,angle,0])}
  // weathered window frame, no glazing; bent steel and exposed reinforcement
  if(sill>.1&&rnd()>.25){let p=local(l+pillar,sill+.05,thick+.035),p2=local(r-.08,sill+.05,thick+.035);stick(b,p,p2,.038,.038,0x625743,4);if(rnd()>.30){let p3=local(l+pillar,sill+winH,thick+.04);stick(b,p,p3,.035,.035,0x6a5d4d,4)}}
  if(rnd()>.36){let p=local(l+.12,hh*.90,thick*.7),p2=local(l+.08,hh+.27+rnd()*.36,thick*.7);stick(b,p,p2,.025,.016,0x7b4e33,5)}
  // individual spalled brick patches and dark stained cracks (small geometry, not floating boxes).
  for(let k=0;k<3;k++){let a=local(l+.12+rnd()*pillar,Math.max(.05,rnd()*hh*.78),thick+.01);box(b,...a,.09+rnd()*.14,.05,.025,0x655f52,angle)}
 }
}
export function ruinGeometry(s,height){
 let b=new Builder,rnd=random(s.seed),{w,d,kind}=s,h=kind===0?3.0:kind===1?4.2:kind===2?6.9:4.8,wallCol=[0x938572,0x8d8c80,0x9a9081,0x827d73][kind];
 // Anchor entire foundation to the highest natural corner; retaining walls extend into actual local height.
 const ca=Math.cos(s.angle),sa=Math.sin(s.angle),toWorld=(x,z)=>[s.x+x*ca+z*sa,s.z-x*sa+z*ca],ys=[];
 for(let x of [-w/2,w/2])for(let z of [-d/2,d/2]){let p=toWorld(x,z);ys.push(height(...p))}
 let base=Math.max(s.y,...ys)+.07,min=Math.min(s.y,...ys),foot=Math.max(.25,base-min+.22),y=base-s.y;
 let floor=[[-w/2,-d/2],[w*.42,-d/2],[w*.5,-d*.20],[w*.46,d*.47],[w*.13,d*.48],[w*.01,d*.37],[-w*.47,d*.47]];
 let fp=[],fn=[];for(let i=0;i<floor.length;i++){let a=floor[i],c=floor[(i+1)%floor.length],az=-a[1],cz=-c[1],ap=toWorld(a[0],az),cp=toWorld(c[0],cz),ab=height(...ap)-s.y-.10,cb=height(...cp)-s.y-.10;fp.push(a[0],y,az,a[0],ab,az,c[0],y,cz,c[0],y,cz,a[0],ab,az,c[0],cb,cz)}let skirt=new T.BufferGeometry;skirt.setAttribute('position',new T.Float32BufferAttribute(fp,3));skirt.computeVertexNormals();b.add(skirt,0x787469,new T.Matrix4);
 polygon(b,floor,.14,0x807d71,[0,y,0],[-Math.PI/2,0,0]);
 wall(b,w,h,.24,-d/2,rnd,wallCol,0,0,y,true);
 wall(b,d,h*.82,.24,0,rnd,wallCol,Math.PI/2,-w/2,y,false);
 if(kind!==3)wall(b,w,h*.48,.25,d/2-.15,rnd,wallCol,0,0,y,false);
 wall(b,d,h*(.66+rnd()*.26),.24,0,rnd,wallCol,Math.PI/2,w/2-.18,y,false);
 // surviving internal pier columns and floor edges, exposed roof truss and missing slabs.
 let floors=kind===2?2:1;
 for(let i=0;i<floors;i++){let fy=y+2.2+i*2.5;let a=[[-w*.47,-d*.42],[-w*.1,-d*.42],[w*.22,-d*.35],[w*.17,-d*.08],[-w*.16,-d*.04],[-w*.06,d*.16],[-w*.44,d*.27]];
 polygon(b,a,.15,0x9d9a87,[0,fy,0],[-Math.PI/2,0,0]);for(let q of [-1,1]){stick(b,[q*w*.35,y,-d*.32],[q*w*.35,fy+.15,-d*.32],.16,.12,0x7e7d70,5);stick(b,[q*w*.35,fy,-d*.32],[q*w*.35,fy,d*.28],.11,.11,0x635d50,5)}}
 for(let i=0;i<3;i++){let x=-w*.36+i*w*.32,yy=y+h*(.63+rnd()*.23);stick(b,[x,yy,-d*.40],[x+(.2-rnd()*.4),yy+.2,d*.18],.075,.06,0x75513b,5);if(rnd()>.35)stick(b,[x,yy,-d*.40],[x,yy+1.0,-.08],.055,.055,0x524b40,5)}
 // cracked roof segment and leaning broken rafters
 if(kind===1){for(let k of [-1,1]){let x=k*w*.30;stick(b,[x,y,-d*.30],[x,y+2.8,-d*.30],.42,.35,0x756c5d,9);stick(b,[x,y+2.65,-d*.30],[x+.12,y+3.12,-d*.30],.34,.24,0x625b50,7);box(b,x,y+.38,-d*.05,1.5,.52,.74,0x6c6150,k*.14)}}
 if(kind===2){for(let j=0;j<4;j++){let x=-w*.4+j*w*.25;box(b,x,y+1.58,-d/2-.15,.6,.16,.3,0x9c9583);box(b,x,y+1.83,-d/2-.17,.08,.32,.07,0x695a45)}let a=[w*.28,y+3.4,-d*.31],c=[w*.46,y+5.3,d*.05];stick(b,a,c,.075,.065,0x675643,5)}
 if(kind===0||kind===3){let rx=w*.19;polygon(b,[[-rx,-d*.35],[rx,-d*.35],[rx*.9,d*.2],[-rx*.35,d*.05],[-rx,d*.24]],.10,kind===0?0x786359:0x655f4f,[-w*.24,y+h*.70,0],[-Math.PI/2+.18,0,.04]);}
 // scattered irregular masonry blocks, exposed rebar and dust at building foundation.
 for(let i=0;i<48;i++){let x=(rnd()-.5)*w*1.23,z=(rnd()-.5)*d*1.21,sz=.16+rnd()*.52,p=toWorld(x,z),gy=height(...p)-s.y;let col=[0x938570,0x70695c,0x675f52,0x9c8e7b][i%4];let g=new T.DodecahedronGeometry(sz,0);m.compose(new T.Vector3(x,gy+sz*.36,z),q.setFromEuler(new T.Euler(rnd(),rnd()*6,rnd())),new T.Vector3(1,.48+rnd()*.3,.8));b.add(g,col,m);if(i%6===0)stick(b,[x,gy+.04,z],[x+sz*.7,gy+sz*.3,z+sz*.7],.020,.014,0x6b4630,5)}
 return b.geometry();
}
// Fused AI environment: segmented armoured roots, ground-gripping plates, vent ribs and exposed energy cores.
export function tendrilGeometry(list,near=true){let black=new Builder,red=new Builder;for(let t of list){let rng=random(t.seed||473),r=t.radius;
 if(t.kind==='crust'){let [x,y,z]=t.pts[0],a=t.angle||0;
  // Jagged sunk plate, lifted edges, exposed braces. Each is an environmental fragment, never a plot building.
  const shape=[[-r,-r*.28],[-r*.60,-r*.83],[r*.34,-r*.91],[r*.96,-r*.43],[r*.71,r*.58],[-r*.09,r*.85],[-r*.82,r*.42]];
  polygon(black,shape,.22*r,0x29313b,[x,y-.16,z],[-Math.PI/2,0,a]);
  let u=[Math.cos(a),Math.sin(a)],v=[-u[1],u[0]];
  const pos=(l,k,h)=>[x+u[0]*l+v[0]*k,y+h,z+u[1]*l+v[1]*k];
  for(let j=0;j<(near?4:2);j++){let b=(j-1.5)*r*.30;stick(black,pos(-r*.76,b,.12),pos(r*.68,b,r*.32),r*.14,r*.11,0x171b23,5);if(j%2===0)stick(red,pos(-r*.65,b,.18),pos(r*.48,b,r*.35),r*.035,r*.035,0xff381b,4)}
  if(rng()<.56){let h=r*(.55+rng()*1.45),p=pos(-r*.42,0,r*.12),q=pos(-r*.18,r*.10,h),tip=pos(r*.22,r*.27,h*1.24);stick(black,p,q,r*.25,r*.13,0x141922,6);stick(black,q,tip,r*.13,r*.035,0x303943,5);stick(red,pos(-r*.19,r*.11,h*.87),q,r*.09,r*.075,0xff4927,5);if(near){stick(black,pos(r*.52,r*.22,.05),q,r*.095,r*.065,0x42454b,5);stick(black,pos(r*.32,-r*.48,.10),q,r*.085,r*.055,0x20242c,5)}}
  continue}
 for(let i=1;i<t.pts.length;i++){let p=t.pts[i-1],q=t.pts[i],radius=r*(1-.64*i/t.pts.length),dx=q[0]-p[0],dz=q[2]-p[2],n=Math.hypot(dx,dz)||1,a=Math.atan2(dx,dz),ux=-dz/n,uz=dx/n;
  let yy=radius*.33,pp=[p[0],p[1]+yy,p[2]],qq=[q[0],q[1]+yy,q[2]];
  stick(black,pp,qq,radius,radius*.89,0x12151c,near?8:5);
  // two exposed channels burn red in grooves; broad ribbed armoured root wraps its centreline.
  for(let side of [-1,1]){let off=side*radius*.46;stick(red,[p[0]+ux*off,p[1]+radius*.88,p[2]+uz*off],[q[0]+ux*off,q[1]+radius*.79,q[2]+uz*off],radius*.12,radius*.095,0xff3b1c,5)}
  if(i%2===0){let x=qq[0],y=qq[1],z=qq[2];box(black,x,y+radius*.15,z,radius*2.3,radius*.73,radius*.48,0x353d45,a);if(near)for(let side of [-1,1]){let end=[x+ux*radius*1.22*side,y-radius*.48,z+uz*radius*1.22*side];stick(black,[x,y+radius*.40,z],end,radius*.22,radius*.12,0x272c33,5)}}
  // Vertical sensor ribs: reference roots sprout spikes 3–10m; here taper and stay inside the local footprint.
  if(!t.branch&&i%3===1&&rng()<.83){let high=radius*(2.2+rng()*2.9),s= rng()<.5?-1:1;let a=[p[0],p[1]+radius*.4,p[2]],b=[p[0]+ux*s*radius*.55,p[1]+high*.73,p[2]+uz*s*radius*.55],c=[p[0]+ux*s*radius*1.06,p[1]+high,p[2]+uz*s*radius*1.06];stick(black,a,b,radius*.40,radius*.21,0x20252e,near?7:5);stick(black,b,c,radius*.20,radius*.05,0x343b45,5);stick(red,b,c,radius*.08,radius*.055,0xff391d,4)}
 }
 }return {black:black.geometry(),red:red.geometry()}}
