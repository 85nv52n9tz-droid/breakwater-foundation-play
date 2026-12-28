import {installLiveReclamation} from './reach-reclamation.mjs';
import {createLiveCoastFlights} from './coast-live-flight.mjs';
import * as T from "./three.module.js";
import {createAmbientNPCs} from "./human-utilities/ambient-cast/ambient-reach.mjs";
import {MIN_X,MAX_X,MIN_Z,MAX_Z,REGIONS,HOME,CROSS,SUPPORTS,LANES,RESERVED_REGIONS,coast,roadA,roadA as road,roadX,roadB,noise,height,roadDistance,inAI,inHome,buildHumanSites} from './reach-geography.mjs';
import {cameraGeometry,horizonHeight,OUTER_PAD} from './reach-world-camera.mjs';
import {configureReachFlightObstacles,prepareReachScout,scoutOrbitRadius} from './umbrafold/reach-orbit.mjs?v=reach-coast';
import {installReachDistrictSelector} from './native-home/reach-district-selector.mjs';
import {createNativeHome} from './native-home/reach-home.mjs';
import {createCauter,createRivet,createCharred,createFlint,createFerro,createUmbrafold,createBlackstone,createIronspan,createVermilion,createCrown} from './umbrafold/umbrafold.mjs';
import {createAINodes} from './ai-nodes/nodes.mjs';
import {createUtilities} from './human-utilities/utilities.mjs';
import {createCivilianTraffic} from './civilian-traffic/reach-traffic.mjs';
import {createAIFleet} from './ai-fleet/fleet.mjs';
const $ = (id) => document.getElementById(id),
  V = T.Vector3,
  { sin, cos, PI, hypot, max, min, exp } = Math,
  clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp,
  smooth = (a, b, v) => T.MathUtils.smoothstep(v, a, b);
let seed = 308,
  rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
  r = (a, b) => mix(a, b, rand()),
  pick = (a) => a[Math.floor(rand() * a.length)];
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(46, 1, 0.85, 9200),
  R = new T.WebGLRenderer({ antialias: devicePixelRatio < 1.6, alpha: false }),
  canvas = R.domElement;
document.body.append(canvas);
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
R.shadowMap.autoUpdate = false;
scene.fog = new T.FogExp2(0xc4c9c6, 0.0036);
const sun = new T.DirectionalLight(0xffdfaa, 3.1);
sun.position.set(-120, 122, -80);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -165,
  right: 165,
  top: 165,
  bottom: -165,
  near: 1,
  far: 450,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.16;
sun.shadow.bias = -0.00014;
scene.add(sun, new T.HemisphereLight(0xcddeff, 0xc09074, 1.65));
function mesh(g, m, parent = scene) {
  let obj = new T.Mesh(g, m);
  parent.add(obj);
  return obj;
}
function tex(file, srgb = false, n = 1) {
  let t = new T.TextureLoader().load(
    file,
    () => (R.shadowMap.needsUpdate = true),
  );
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.setScalar(n);
  return t;
}
const mat = (p) => new T.MeshStandardMaterial(p),
  sky = mesh(
    new T.SphereGeometry(5000, 44, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec3 v;void main(){vec3 n=normalize(v);float d=max(0.,dot(n,normalize(vec3(-.64,.26,-.74))));gl_FragColor=vec4(mix(vec3(.63,.68,.7),vec3(.078,.21,.39),smoothstep(.0,.54,n.y))+vec3(.62,.32,.1)*pow(d,10.)+pow(d,600.),1.);\n#include <colorspace_fragment>\n}",
    }),
  );
let box = new T.BoxGeometry(),
  pole = new T.CylinderGeometry(0.5, 0.5, 1, 8),
  rock = new T.DodecahedronGeometry(0.5),
  leaf = new T.PlaneGeometry(),
  stone = tex("ruin-concrete.webp", true),
  wear = mat({
    map: stone,
    bumpMap: stone,
    bumpScale: 0.08,
    roughnessMap: stone,
  }),
  steel = mat({ metalness: 0.35, roughness: 0.61, roughnessMap: stone }),
  wood = mat({ map: tex("bark.webp", true) }),
  foliage = mat({
    map: tex("leaves.png", true),
    alphaTest: 0.4,
    side: T.DoubleSide,
  }),
  lamp = new T.MeshBasicMaterial({ color: 0xffd390 }),
  wire = new T.MeshBasicMaterial({ color: 0xff4426 }),
  pools = new Map(),
  dummy = new T.Object3D(),
  groups = [];
function add(
  x,
  y,
  z,
  w,
  h,
  d,
  c,
  m = wear,
  g = box,
  a = 0,
  b = 0,
  lod = 0,
  f = 0,
) {
  let key = [
    m.id,
    g.id,
    lod,
    Math.floor(x / (Math.hypot(x-HOME.x,z-HOME.z)<180?64:128)),
    Math.floor(z / (Math.hypot(x-HOME.x,z-HOME.z)<180?64:128)),
  ].join("/");
  if (!pools.has(key)) pools.set(key, { g, m, lod, items: [] });
  dummy.position.set(x, y, z);
  dummy.scale.set(w, h, d);
  dummy.rotation.set(b, a, f, "YXZ");
  dummy.updateMatrix();
  pools.get(key).items.push([dummy.matrix.clone(), new T.Color(c)]);
}
function beam(a, b, width, c, m = steel, lod = 0) {
  let v = b.clone().sub(a),
    p = a.clone().lerp(b, 0.5);
  add(
    ...p,
    width,
    width,
    v.length(),
    c,
    m,
    box,
    Math.atan2(v.x, v.z),
    -Math.atan2(v.y, hypot(v.x, v.z)),
    lod,
  );
}
const HUMAN=buildHumanSites(await fetch('human-utilities/manifest.json').then(r=>r.json()));
const FIELD=await fetch('field-world-manifest.json').then(r=>r.json());
const RECLAIM=await fetch('reclamation-parcels.json').then(r=>r.json());
const EXTRA=FIELD.sites.filter(s=>!s.native),allSites=[HOME,...REGIONS,...SUPPORTS,...HUMAN,...EXTRA];
const reserved=(x,z,w=3)=>inHome(x,z,w)||SUPPORTS.some(a=>hypot(x-a.x,z-a.z)<12+w)||HUMAN.some(a=>hypot(x-a.x,z-a.z)<8+w)||EXTRA.some(a=>hypot(x-a.x,z-a.z)<(a.radius||10)+w)||FIELD.reserved.some(a=>hypot(x-a.x,z-a.z)<a.radius+w)||RECLAIM.some(a=>hypot(x-a.x,z-a.z)<a.radius+w);
let ground=new T.PlaneGeometry(MAX_X-MIN_X,MAX_Z-MIN_Z,520,500);ground.rotateX(-PI/2);ground.translate((MAX_X+MIN_X)/2,0,(MAX_Z+MIN_Z)/2);
let pos=ground.attributes.position,cols=[];for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i),y=height(x,z),k=x-coast(z),u=noise(x,z);pos.setY(i,y);
let ai=0;for(let a of REGIONS)ai=max(ai,1-smooth(a.radius*.70,a.radius+13,hypot(x-a.x,z-a.z)));
let col=new T.Color(k<10?0xb9a98c:y>14?0x847b70:0x85814d).lerp(new T.Color(0x46583a),smooth(-1,1,u)*.88).lerp(new T.Color(0x76685a),1-smooth(5,15,roadDistance(x,z))).lerp(new T.Color(0x62594f),ai*.94).multiplyScalar(.82+.18*u+r(-.09,.09));
cols.push(...col.toArray())}
ground.setAttribute('color',new T.Float32BufferAttribute(cols,3));ground.computeVertexNormals();
let grit=tex('ruin-concrete.webp',false);grit.repeat.set((MAX_X-MIN_X)*.1645,(MAX_Z-MIN_Z)*.1645);
mesh(ground,mat({map:grit,bumpMap:grit,bumpScale:.25,vertexColors:true})).receiveShadow=true;
// Four stitched terrain bands share the exact playable edge vertices, with
// progressively wider subdivisions away from the map. No floating slab.
const edgeX=Array.from({length:521},(_,i)=>mix(MIN_X,MAX_X,i/520));
const edgeZ=Array.from({length:501},(_,i)=>mix(MIN_Z,MAX_Z,i/500));
const spread=Array.from({length:45},(_,i)=>OUTER_PAD*(i/44)**1.75);
const left=spread.slice().reverse().map(v=>MIN_X-v),right=spread.map(v=>MAX_X+v);
const outerX=[...left.slice(0,-1),...edgeX,...right.slice(1)];
const top=spread.slice().reverse().map(v=>MIN_Z-v),bottom=spread.map(v=>MAX_Z+v);
function horizonBand(xs,zs){
 let vertices=[],colors=[],uv=[],idx=[];
 for(let zi=0;zi<zs.length;zi++)for(let xi=0;xi<xs.length;xi++){
  const x=xs[xi],z=zs[zi],y=horizonHeight(x,z),k=x-coast(z),u=noise(x,z);
  vertices.push(x,y,z);uv.push((x-MIN_X)/(MAX_X-MIN_X),1-(z-MIN_Z)/(MAX_Z-MIN_Z));
  let c;
  if(x>=MIN_X-1e-5&&x<=MAX_X+1e-5&&z>=MIN_Z-1e-5&&z<=MAX_Z+1e-5){
   const gx=Math.round((x-MIN_X)/(MAX_X-MIN_X)*520),gz=Math.round((z-MIN_Z)/(MAX_Z-MIN_Z)*500),i=(gz*521+gx)*3;
   c=new T.Color().fromArray(cols,i)
  }else{c=new T.Color(k<10?0xb9a98c:y>14?0x847b70:0x85814d).lerp(new T.Color(0x46583a),smooth(-1,1,u)*.76).multiplyScalar(.82+.13*u)}
  colors.push(...c.toArray());
 }
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){let a=j*xs.length+i,b=a+1,c=a+xs.length,e=c+1;idx.push(a,c,b,b,c,e)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();let o=mesh(g,mat({map:grit,vertexColors:true,roughness:1}));o.name='Continuous coast horizon';o.receiveShadow=false;
}
horizonBand(left,edgeZ);horizonBand(right,edgeZ);horizonBand(outerX,top);horizonBand(outerX,bottom);

let sea = mesh(
  new T.PlaneGeometry(18000,18000),
  new T.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader:
      "varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
    fragmentShader: `varying vec3 p; uniform float t;
void main(){vec3 v=normalize(cameraPosition-p);float k=p.x+69.-10.*sin(p.z*.039)-6.*cos(p.z*.087);
float d=distance(cameraPosition,p);float fade=1.-smoothstep(60.,320.,d);
vec2 q=p.xz*.08;
float s=sin(q.x*1.7+q.y*.8+t*.54)+.40*sin(q.y*2.2-q.x*.7-t*.33)+.26*cos(q.x*3.4+q.y*2.7+t*.4);
vec3 n=normalize(vec3(.025*sin(q.x+s),1.,.032*s));
vec3 c=mix(vec3(.026,.095,.128),vec3(.095,.235,.235),smoothstep(-43.,8.,k));
float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.7,.6,-.5)))),46.);
c+=vec3(.48,.36,.21)*glint*fade+.18*pow(1.-abs(dot(n,v)),4.)+.008*s*fade;
float shore=1.-smoothstep(0.,8.,abs(k+4.));c+=vec3(.032,.046,.045)*shore*(.55+.45*sin(q.y+t*.23))*fade;
gl_FragColor=vec4(mix(c,vec3(.57,.63,.64),smoothstep(450.,2600.,d)),1.);
#include <colorspace_fragment>
}`,
  }),
);
sea.rotation.x = -PI / 2;
sea.position.y=-1.2;sea.position.z=-635;
const tar = tex("ruin-concrete.webp", false, 2);
tar.repeat.y = 0.58;
const asphalt = mat({
  map: tar,
  bumpMap: tar,
  bumpScale: 0.026,
  roughness: 0.87,
});
const stain = document.createElement("canvas");
stain.width = stain.height = 128;
let ctx = stain.getContext("2d"),
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
grad.addColorStop(0, "#211c19dc");
grad.addColorStop(0.52, "#2c241c9c");
grad.addColorStop(1, "#281d1400");
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
const ao = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(stain),
  transparent: true,
  depthWrite: false,
});
function shadow(x, y, z, w, d) {
  add(x, y, z, w, d, 1, 0xffffff, ao, leaf, 0, -PI / 2);
}
for (let z = -158; z < 158; z += 2) {
  let x = road(z),
    a = Math.atan(0.294 * cos(z * 0.021));
  add(x, 0.025, z, 8, 0.16, 2.22, 0x666563, asphalt, box, a);
  if (z % 6 === 0) add(x, 0.115, z, 0.13, 0.013, 2.1, 0xdcb77b, wear, box, a);
  for (let s of [-1, 1]) {
    add(x + s * 3.67, 0.116, z, 0.094, 0.015, 2.17, 0xd3cdbb, wear, box, a);
    if (z > -48 && z < 98)
      add(x + s * 5, 0.09, z, 1.8, 0.28, 2.2, 0xa4a195, wear, box, a);
  }
}
const rust = 0x9c5037,
  iron = 0x536064,
  cream = 0xe2d1ae,
  glass = 0x586f81;
const roofs = [];
function block(x, z, w, d, n, side, ruin = false) {
  if(reserved(x,z,max(w,d)*.55))return;
  let y = height(x, z),
    c = ruin
      ? 0xa7a193
      : pick([0xd8c6aa, 0xa76747, 0xe1d4b8, 0x94a198, 0xd6b383]),
    roof = pick([rust, iron, 0x507476]),
    H = 3.35 * n,
    face = x + (side * w) / 2;
  roofs.push([x, z, w / 2 + 1, d / 2 + 1, y + H + 2]);
  add(x,y+H/2,z,w*.94,H,d*.94,c,wear,box,0,0,4);
  const piece = (dx, dy, dz, W, H, D, C, m = wear, l = 0) =>
    add(x + dx, y + dy, z + dz, W, H, D, C, m, box, 0, 0, l);
  shadow(x, y + 0.36, z, w * 1.75, d * 1.62);
  piece(0, -0.25, 0, w + 0.7, 1.5, d + 0.7, 0x82796b);
  for (let j = 0; j < n; j++) {
    let h = j * 3.35,
      cut = ruin && j >= n - 2 ? r(0.32, 0.86) : 1;
    piece(0, h + 1.62, (d * (1 - cut)) / 2, w - 0.35, 3.3, d * cut - 0.18, c);
    piece(
      0,
      h + 3.28,
      (d * (1 - cut)) / 2,
      w + 0.28,
      0.25,
      d * cut + 0.16,
      0xa7a399,
    );
    for (let s of [-1, 1]) {
      for (let i = -d / 2 + 1.45; i < d / 2 - 0.6; i += 2.62) {
        if (i < d * (0.5 - cut)) continue;
        let open = ruin && rand() < 0.5,
          lit = !ruin && rand() < 0.17,
          door = !j && Math.abs(i) < 1.4;
        piece(
          s * (w / 2 - 0.12),
          h + (door ? 1.4 : 1.77),
          i,
          0.16,
          door ? 2.55 : 1.65,
          1.65,
          lit ? cream : glass,
          lit ? lamp : steel,
        );
        if (open) continue;
        piece(
          s * (w / 2 + 0.03),
          h + 2.06,
          i,
          0.13,
          0.11,
          1.72,
          cream,
          steel,
          1,
        );
        piece(s * (w / 2 + 0.04), h + 2.65, i, 0.36, 0.15, 2, iron, steel, 1);
        piece((s * w) / 2, h + 1.78, i, 0.14, 1.72, 0.08, cream, steel, 1);
        piece((s * w) / 2, h + 0.89, i, 0.4, 0.14, 1.92, cream, wear, 1);
        if (j && s === side && rand() < 0.36) {
          piece(s * (w / 2 + 0.49), h + 0.44, i, 1.4, 0.18, 2.34, 0xbbad93);
          piece(
            s * (w / 2 + 1.1),
            h + 1.32,
            i,
            0.07,
            0.08,
            2.33,
            iron,
            steel,
            1,
          );
          for (let t = -1; t < 1.2; t += 0.34)
            piece(
              s * (w / 2 + 1.1),
              h + 0.86,
              i + t,
              0.06,
              0.9,
              0.06,
              iron,
              steel,
              1,
            );
        }
      }
      for (let i = -w / 2 + 1.38; i < w / 2 - 0.7; i += 2.46) {
        piece(
          i,
          h + 1.8,
          s * (d / 2 - 0.07) + (s < 0 ? d * (1 - cut) : 0),
          1.44,
          1.63,
          0.13,
          glass,
          steel,
        );
        piece(
          i,
          h + 1.04,
          (s * d) / 2 + (s < 0 ? d * (1 - cut) : 0),
          1.6,
          0.16,
          0.36,
          cream,
          wear,
          1,
        );
      }
      piece(
        s * (w / 2 + 0.04),
        H / 2,
        d / 2 - 0.3,
        0.17,
        H,
        0.15,
        iron,
        steel,
        1,
      );
    }
  }
  if (!ruin) {
    for (let k = 0; k < 4; k++) {
      piece(
        side * (w / 2 + 0.16),
        0.58 + k * 0.29,
        -d * 0.41,
        0.28,
        0.21,
        1.18,
        roof,
        steel,
        1,
      );
      piece(
        -side * 1.36,
        0.49 + k * 0.23,
        d / 2 + 0.55,
        1.23,
        0.18,
        1,
        0x976e42,
        wear,
        1,
      );
    }
    piece(
      side * (w / 2 + 0.19),
      H - 1,
      -d * 0.38,
      0.5,
      0.83,
      1.39,
      0xa7aa9c,
      steel,
      1,
    );
    piece(side * (w / 2 + 0.6), 3.63, 0, 0.24, 0.94, 4.44, iron, steel, 1);
    let board = document.createElement("canvas");
    board.width = 384;
    board.height = 80;
    let pen = board.getContext("2d");
    pen.fillStyle = "#344240";
    pen.fillRect(0, 0, 384, 80);
    pen.fillStyle = "#ffe1a6";
    pen.font = "bold 42px monospace";
    pen.textAlign = "center";
    pen.fillText(
      [
        "PROVISIONS",
        "NET & SAIL",
        "HARBOUR  07",
        "REPAIRS",
        "MEDICAL",
        "SALVAGE",
      ][Math.floor(Math.abs(z)) % 6],
      192,
      55,
    );
    let decal = new T.CanvasTexture(board);
    decal.colorSpace = T.SRGBColorSpace;
    let sign = mesh(leaf, new T.MeshBasicMaterial({ map: decal }));
    sign.position.set(face + side * 0.74, y + 3.63, z);
    sign.rotation.y = (side * PI) / 2;
    sign.scale.set(4.29, 0.88, 1);
    sign.geometry = leaf.clone();
    sign.geometry.computeBoundingSphere();
    groups.push([
      {
        get boundingSphere() {
          return { center: sign.position };
        },
        set visible(v) {
          sign.visible = v;
        },
      },
      1,
    ]);

    for (let s of [-1, 1]) {
      add(
        x + s * w * 0.25,
        y + H + 0.66,
        z,
        w * 0.55,
        0.24,
        d + 0.9,
        roof,
        steel,
        box,
        0,
        0,
        0,
        -s * 0.245,
      );
      for (let k = -d / 2; k < d / 2; k += 0.63)
        add(
          x + s * w * 0.25,
          y + H + 0.79,
          z + k,
          w * 0.55,
          0.07,
          0.055,
          0xbdab91,
          steel,
          box,
          0,
          0,
          1,
          -s * 0.245,
        );
    }
    piece(1, H + 1, d * 0.25, 0.88, 3, 0.93, rust);
    piece(1, H + 2.6, d * 0.25, 1.13, 0.25, 1.1, iron);
    piece(-1, H + 2.5, -1, 0.09, 5, 0.09, iron, steel);
    piece(-1, H + 4.7, -1, 0.09, 0.075, 2, iron, steel, 1);
    for (let i = -3; i <= 3; i++)
      add(
        face + side * 0.98,
        y + 3.02,
        z + i * 0.67,
        2.3,
        0.14,
        0.68,
        i % 2 ? cream : roof,
        wear,
        box,
        0,
        0,
        0,
        -side * 0.15,
      );
    for (let s of [-1, 1])
      piece(
        side * (w / 2 + 1.9),
        1.48,
        s * 2.3,
        0.1,
        2.95,
        0.11,
        iron,
        steel,
        1,
      );
  } else {
    for (let k = 0; k < 14; k++)
      piece(
        r(-w / 2, w / 2),
        H + r(0, 0.72),
        r(0, d / 2),
        0.07,
        r(1, 4),
        0.07,
        iron,
        steel,
        1,
      );
    for (let k = 0; k < 32; k++)
      add(
        x + r(-w * 0.6, w * 0.6),
        y + r(0.1, 1),
        z - d / 2 + r(-2, 2),
        r(0.4, 2.4),
        r(0.4, 1.6),
        r(0.6, 2),
        pick([c, rust, iron]),
        wear,
        rock,
        k,
        k,
        1,
      );
  }
}
for (let s of [-1, 1])
  for (let i = 0; i < 16; i++) {
    let z = 98 - i * 13.6 + s * 1.8;
    if ((s === 1 && z < -33) || (s < 0 && z > 28 && z < 55) || i === 7)
      continue;
    let ruin = z < -8,
      w = r(7, 10);
    block(
      road(z) + s * (8.7 + w / 2),
      z,
      w,
      r(8, 11),
      Math.floor(ruin ? r(3, 8) : r(1, 4)),
      -s,
      ruin,
    );
  }
for (let i = 0; i < 25; i++) {
  let z = r(-106, 97),
    x = r(-48, -31);
  if (z > 16 && z < 62) continue;
  if (i % 2) block(x, z, 9, 10, Math.floor(r(2, 6)), 1, z < 0);
}
for (let i = 0; i < 17; i++) {
  let a = i * 0.32;
  block(
    30 + cos(a) * r(56, 78),
    -80 - sin(a) * r(45, 62),
    r(8, 14),
    11,
    Math.floor(r(2, 10)),
    1,
    true,
  );
}
// quay, trestles and salvaged cargo
for (let z of [7, 37, 68]) {
  let x = coast(z);
  for (let j = -23; j < 18; j++) {
    add(x + j, 0.27, z, 0.96, 0.48, 5.2, 0xb69a74);
    if (j % 4 === 0)
      for (let s of [-2, 2])
        add(x + j, -2, z + s, 0.47, 6, 0.47, iron, steel, pole);
  }
  for (let j = 0; j < 6; j++) {
    let X = x + 9 + (j % 3) * 3.3,
      Z = z + 6 + Math.floor(j / 3) * 7,
      c = pick([rust, iron, 0xb09053]);
    add(X, 1.44, Z, 2.8, 3, 6.3, c, steel);
    for (let k = -3; k <= 3; k += 0.3)
      add(X, 3, Z + k, 2.8, 0.09, 0.11, 0xa2a095, steel, box, 0, 0, 1);
  }
}
// canvas camp
for (let i = 0; i < 8; i++) {
  let a = (i * PI) / 4,
    x = -26 + cos(a) * 11,
    z = 39 + sin(a) * 11;
  for (let s of [-1, 1]) {
    add(
      x + s * 1,
      1.41,
      z,
      3.16,
      0.16,
      5.6,
      i % 2 ? 0xbbae83 : 0x99966b,
      wear,
      box,
      0,
      0,
      0,
      -s * 0.8,
    );
    add(x + s * 0.95, 1, z, 1.76, 1.75, 4.8, 0x757554);
  }
  for (let k = 0; k < 4; k++)
    add(
      x + r(-2, 2),
      0.58,
      z + 3.33,
      0.78,
      1,
      0.92,
      0xb48154,
      wear,
      box,
      k,
      0,
      1,
    );
}
let fire = new T.PointLight(0xff8432, 58, 10);
fire.position.set(-26, 1.6, 39);
scene.add(fire);
add(-26, 0.85, 39, 1.26, 1.4, 1.25, 0xffffff, lamp, rock);
for (let j = -5; j < 7; j++) {
  let z = j * 16,
    x = road(z) - 5.64;
  add(x, 4, z, 0.24, 8, 0.24, 0x826344, wood, pole);
  add(x, 7.4, z, 3, 0.14, 0.19, iron, steel);
  add(x + 1.36, 7.25, z, 0.74, 0.24, 0.39, cream, lamp);
  for (let s of [-0.66, 0.66])
    for (let k = 0; k < 6; k++) {
      let at = (u) =>
        new V(
          mix(x, road(z + 16) - 5.64, u) + s,
          7.65 - sin(u * PI) * 1.16,
          z + 16 * u,
        );
      beam(at(k / 6), at((k + 1) / 6), 0.045, iron, steel, 1);
    }
}
for (let i = 0; i < 4800; i++) {
  let x = r(-85, 156),
    z = r(-155, 154),
    y = height(x, z),
    k = x - coast(z),
    e = Math.abs(x - road(z)),
    a = hypot(x - 32, z + 76);
  if (k < 8 && k > -9) {
    add(
      x,
      y + 0.1,
      z,
      r(0.7, 4),
      r(0.5, 3),
      r(1, 5),
      0x817970,
      wear,
      rock,
      i,
      i,
    );
    continue;
  }
  if (k < 9 || e < 6 || a < 32 || hypot(x + 26, z - 39) < 15 || reserved(x,z,2)) continue;
  let wild = e > 20 && noise(x, z) > -0.2 && z > -33;
  if ((wild && rand() < 0.38) || (e < 7 && rand() < 0.24)) {
    let h = r(4, 11),
      c = pick([0xc0b550, 0x739753, 0x78965b, 0xe2b55e]);
    add(x, y + h * 0.36, z, 0.32, h * 0.82, 0.32, 0xa39881, wood, pole);
    for (let j = 0; j < 6; j++)
      add(
        x + sin(j) * h * 0.13,
        y + h * r(0.6, 0.89),
        z + cos(j) * h * 0.14,
        h * 0.7,
        h * 0.62,
        1,
        c,
        foliage,
        leaf,
        i + j,
        j * 0.46,
        2,
      );
    add(
      x,
      y + h * 0.71,
      z,
      h * 0.51,
      h * 0.5,
      h * 0.49,
      0x566338,
      wear,
      rock,
      i,
      0.32,
      3,
    );
  } else if (z < 0 || !wild)
    add(
      x,
      y + 0.08,
      z,
      r(0.18, 1.7),
      r(0.12, 0.76),
      r(0.23, 1.34),
      pick([0x968877, 0xada091, 0x716d5c]),
      wear,
      rock,
      i,
      i,
      1,
    );
  if (z > 0 && e > 6)
    for (let j = 0; j < 5; j++)
      add(
        x + rand(),
        y + 0.22,
        z + rand(),
        0.065,
        r(0.32, 0.95),
        0.09,
        0x919341,
        wear,
        box,
        j,
        r(-0.6, 0.6),
        1,
      );
}
const center = new V(32, 0, -76);
for (let j = 0; j < 12; j++) {
  let a = (PI * 2 * j) / 12,
    prev;
  for (let k = 0; k < 13; k++) {
    let x = 32 + cos(a) * (12 + k * 3.5) + sin(k * 0.79) * 2,
      z = -76 + sin(a) * (12 + k * 3.5);
    if (x < road(z) + 5) break;
    let p = new V(x, height(x, z) + 0.38, z);
    if (prev) {
      beam(prev, p, 0.51, iron);
      beam(
        prev.clone().add(new V(0, 0.29, 0)),
        p.clone().add(new V(0, 0.29, 0)),
        0.111,
        0xffffff,
        wire,
      );
    }
    if (k === 6) {
      add(x, p.y + 2, z, 1.6, 5, 1.6, iron, steel, box, a);
      add(x, p.y + 4, z, 1.71, 0.17, 1.71, 0xffffff, wire, box, a);
    }
    prev = p;
  }
}
for (let j = 0; j < 44; j++) {
  let a = (j * PI) / 22,
    x = 32 + cos(a) * 24,
    z = -76 + sin(a) * 24;
  add(x, 0.22, z, 3.29, 0.47, 4.7, 0x79716c, wear, box, -a + PI / 2);
  if (j % 3 === 0) {
    add(x, 0.91, z, 1, 1.38, 2.2, iron, steel, box, -a);
    add(x, 1.57, z, 1.05, 0.08, 2.21, 0xffffff, wire, box, -a);
  }
}

for (let j = 0; j < 6; j++) {
  let x = -19 - j * 6,
    z = -34 - j * 16,
    h = 18 + r(0, 4);
  for (let s of [-1, 1]) {
    let at = (i) => new V(x + s * (2 - i * 0.31), (i * h) / 5, z);
    for (let i = 0; i < 5; i++) {
      beam(at(i), at(i + 1), 0.23, iron);
      let end = at(i + 1);
      end.x = 2 * x - end.x;
      beam(at(i), end, 0.15, iron);
    }
    for (let q of [h - 1, h - 5]) {
      add(x, q, z, 9, 0.24, 0.28, iron, steel);
      if (j < 5)
        for (let k = 0; k < 7; k++) {
          let p = (u) =>
            new V(x + s * 4 - u * 6, q - 1.3 * sin(u * PI), z - u * 16);
          beam(p(k / 7), p((k + 1) / 7), 0.065, iron, steel, 1);
        }
    }
  }
}
for (let i = 0; i < 115; i++) {
  let x = r(-45, 58),
    z = r(-42, 89);
  if (Math.abs(x - road(z)) < 6 || hypot(x + 26, z - 39) < 14 || reserved(x,z,2)) continue;
  for (let k = 0; k < 4; k++)
    add(
      x + r(-1, 1),
      height(x, z) + 0.5,
      z + r(-1, 1),
      r(0.4, 1),
      r(0.7, 1.65),
      1,
      pick([rust, iron, 0x9b8053]),
      wear,
      k % 2 ? box : pole,
      i,
      0,
      1,
    );
}
// Connected hinterland: the exact Cauter Reach street-building routine is used
// around every Citadel. All footprints are placed away from the road and pads.
for(let i=0;i<95;i++){let z=r(MIN_Z,MAX_Z),x=r(MAX_X-78,MAX_X+55),h=r(38,97);add(x,h*.10,z,r(35,85),h,r(43,93),0x827c70,wear,rock,i,.18,3)}
for(let z=MAX_Z-20;z>MIN_Z-1;z-=3){
 for(let lane of LANES){if(lane===0&&z>-166&&z<145)continue;let x=roadX(lane,z),y=height(x,z),a=Math.atan2(roadX(lane,z+1)-roadX(lane,z-1),2);
  add(x,y+.07,z,8,.16,3.25,0x666563,asphalt,box,a);
  if(Math.round(z)%6===0)add(x,y+.16,z,.13,.015,2.1,0xdcb77b,wear,box,a);
  for(let s of [-1,1]){add(x+s*3.65,y+.17,z,.09,.015,3.17,0xd3cdbb,wear,box,a);if(REGIONS.some(a=>a.index&&a.lane===lane&&Math.abs(z-a.z)<100))add(x+s*5,y+.13,z,1.8,.28,3.12,0xa4a195,wear,box,a);}
 }
}
for(let z of CROSS){let l=roadA(z),rr=roadX(7,z);for(let x=l;x<rr;x+=3){let y=height(x,z);add(x,y+.07,z,8,.16,3.25,0x676460,asphalt,box,PI/2);if(Math.round(x)%6===0)add(x,y+.18,z,.13,.015,2.1,0xdcb77b,wear,box,PI/2)}}
for(let a of REGIONS.slice(1)){
 for(let s of [-1,1])for(let i=0;i<15;i++){let z=a.z-95+i*13.2+s*1.4,w=r(7,11),d=r(8,12),x=roadX(a.lane,z)+s*(9+w/2),ruin=i<4||i>11||rand()<.24;if(reserved(x,z,w*.65)||CROSS.some(c=>Math.abs(c-z)<10)||inAI(x,z,w*.7))continue;
  block(x,z,w,d,Math.floor(ruin?r(2,7):r(1,4)),-s,ruin)}
 // Service alleys, ruin silhouettes, cargo crates and canvas camps.
 for(let j=0;j<9;j++){let zz=a.z-84+j*18,xx=roadX(a.lane,zz)-31-r(0,11);if(!reserved(xx,zz,6)&&!inAI(xx,zz,7)&&CROSS.every(c=>Math.abs(c-zz)>10)&&xx>coast(zz)+12)block(xx,zz,r(7,11),r(8,12),Math.floor(r(1,5)),1,j%3===0)}
 let cx=roadX(a.lane,a.z+28)-26,cz=a.z+28;if(a.lane===0&&cx<coast(cz)+18)cx=roadX(0,cz)+25;
 for(let j=0;j<8;j++){let theta=j*PI/4,x=cx+cos(theta)*9,z=cz+sin(theta)*9,y=height(x,z);if(reserved(x,z,3)||inAI(x,z,4)||roadDistance(x,z)<7)continue;for(let s of [-1,1]){add(x+s, y+1.41,z,3.16,.16,5.6,j%2?0xbbae83:0x99966b,wear,box,0,0,0,-s*.8);add(x+s*.95,y+1,z,1.76,1.75,4.8,0x757554)}
 add(x+2,y+.54,z+3.3,.78,1,.92,0xb48154,wear,box,j,0,1)}
 add(cx,height(cx,cz)+.55,cz,.86,.95,.86,0xffffff,lamp,rock);
 for(let j=0;j<12;j++){let z=a.z-92+j*16,x=roadX(a.lane,z)-5.64,y=height(x,z);add(x,y+4,z,.24,8,.24,0x826344,wood,pole);add(x,y+7.4,z,2.8,.14,.19,iron,steel);add(x+1.36,y+7.25,z,.74,.24,.39,cream,lamp);if(j<11)for(let s of [-.66,.66])for(let k=0;k<5;k++){let at=u=>new V(mix(x,roadX(a.lane,z+16)-5.64,u)+s,mix(y,height(roadX(a.lane,z+16)-5.64,z+16),u)+7.65-sin(u*PI)*1.1,z+16*u);beam(at(k/5),at((k+1)/5),.045,iron,steel,1)}}
 // Detailed dedicated cradle and recessed red network in each AI territory.
 let R0=a.index>=7?39:29;for(let j=0;j<48;j++){let t=j*PI/24,x=a.x+cos(t)*R0,z=a.z+sin(t)*R0,y=height(x,z);add(x,y+.24,z,4.2,.48,5.1,0x79716c,wear,box,-t+PI/2);if(j%3===0){add(x,y+.9,z,1,1.3,2.2,iron,steel,box,-t);add(x,y+1.52,z,1.05,.08,2.21,0xffffff,wire,box,-t)}}
 for(let j=0;j<14;j++){let t=PI*2*j/14,prev;for(let k=0;k<15;k++){let reach=R0-9+k*3.5,x=a.x+cos(t)*reach+sin(k*.79+j)*2,z=a.z+sin(t)*reach;if(roadDistance(x,z)<10||hypot(x-a.x,z-a.z)>a.radius+3)break;let p=new V(x,height(x,z)+.32,z);if(prev){beam(prev,p,.51,iron);beam(prev.clone().add(new V(0,.28,0)),p.clone().add(new V(0,.28,0)),.10,0xffffff,wire)}prev=p}}
 // Cranes, salvaged freight and mechanical containers around the district,
 // entirely outside the native Citadel and support models.
 for(let j=0;j<8;j++){let t=(j+.5)*2*PI/8,x=a.x+cos(t)*(R0+15),z=a.z+sin(t)*(R0+15);if(reserved(x,z,6)||roadDistance(x,z)<9)continue;let y=height(x,z);add(x,y+2,z,4,4,7,iron,steel,box,t);add(x,y+4.1,z,4.1,.13,7.1,rust,steel,box,t);add(x,y+2,z,4.1,.11,7.1,0xffffff,wire,box,t)}
}
// New natural coastal and inland scenery: the original exact foliage and
// rubble materials, with each prop excluded from roads, structure pads and AI.
for(let i=0;i<32000;i++){let x=r(-75,MAX_X-30),z=r(MIN_Z+10,MAX_Z-10),y=height(x,z),k=x-coast(z),e=roadDistance(x,z);if(k<6&&k>-6){add(x,y+.14,z,r(.8,4),r(.4,2),r(1,4),0x817970,wear,rock,i,i,3);continue}if(k<8||reserved(x,z,3)||e<7||inAI(x,z,2)||roofs.some(([bx,bz,w,h])=>Math.abs(x-bx)<w+2&&Math.abs(z-bz)<h+2))continue;
 if(noise(x,z)>-.22&&e>22&&rand()<.28){let h=r(4,11),c=pick([0xc0b550,0x739753,0x78965b,0xe2b55e]);add(x,y+h*.36,z,.32,h*.82,.32,0xa39881,wood,pole);for(let j=0;j<5;j++)add(x+sin(j)*h*.13,y+h*r(.6,.89),z+cos(j)*h*.14,h*.7,h*.62,1,c,foliage,leaf,i+j,j*.46,2);add(x,y+h*.71,z,h*.51,h*.5,h*.49,0x566338,wear,rock,i,.32,3)}else if(rand()<.7)add(x,y+.08,z,r(.18,1.7),r(.12,.76),r(.23,1.34),pick([0x968877,0xada091,0x716d5c]),wear,rock,i,i,1);
}
// Canonical sites without an authored replacement asset are deliberately
// rendered as compact native infrastructure, not copies of the ten Citadels.
for(let s of EXTRA){let x=s.x,z=s.z,y=height(x,z),hq=s.role==='heart',ai=hq||['shield','power','uplink','backup','bunker'].includes(s.role),accent=ai?0xff4426:0xadcf8a;
 let size=hq?32:10;add(x,y+.14,z,size,.3,size,0x77756c,wear,box,0,0,4);
 if(hq){for(let i=0;i<4;i++){let t=i*PI/2,xx=x+cos(t)*12,zz=z+sin(t)*12;add(xx,y+3.75,zz,8,7.5,8,0x3a4444,steel,box,t,0,4);add(xx,y+7.6,zz,8.6,.3,8.6,0x747068,wear,box,t,0,4);add(xx,y+7.9,zz,1.4,.24,8.1,accent,wire,box,t,0,4);for(let j=-1;j<2;j++)add(xx+j*2.3,y+2.6,zz+4.1,.64,3.2,.28,0x181d1e,steel)}
 add(x,y+8,z,12,16,12,0x454746,steel,pole,0,0,4);add(x,y+16.4,z,14,.8,14,0x696c64,wear,pole,0,0,4);add(x,y+18,z,6,3,6,accent,wire,pole,0,0,4);for(let i=0;i<16;i++){let t=i*PI/8;add(x+cos(t)*17,y+.45,z+sin(t)*17,2,.6,3,accent,wire,box,-t,0,4)}
 }else{let mast=['relay','station','tower','beacon','uplink'].includes(s.role);add(x,y+1.65,z,7,3.3,6,ai?0x454645:0x777760,wear,box,0,0,4);add(x,y+3.4,z,7.6,.25,6.6,0x847f6b,steel,box,0,0,4);add(x,y+2.6,z+3.1,1.9,.21,.11,accent,wire,box,0,0,4);if(mast){add(x,y+6,z,.55,11,.55,0x6a6255,steel,pole,0,0,4);add(x,y+10.5,z,3.2,.25,2,0x737c74,steel,box,0,0,4);add(x,y+11.65,z,.5,.55,.55,accent,wire,pole,0,0,4)}else{for(let i=-1;i<2;i++){add(x+i*2.3,y+4,z,1.65,1.1,2.2,0x615f54,steel,pole);add(x+i*2.3,y+4.6,z,1.7,.12,2.3,accent,wire,pole)}}}
}
// Original Breakwater's native foundation sits in a weathered service apron.
for(let u=-17;u<=17;u+=3)for(let v=-23;v<=23;v+=3){let x=HOME.x+u,z=HOME.z+v;add(x,height(x,z)+.06,z,3.05,.11,3.05,0x77776d,asphalt)}
for (let { g, m, items, lod } of pools.values()) {
  let o = new T.InstancedMesh(g, m, items.length);
  items.forEach(([matrix, c], i) => {
    o.setMatrixAt(i, matrix);
    o.setColorAt(i, c);
  });
  o.receiveShadow = m !== ao;
  o.castShadow = m !== ao && (!lod || lod === 3);
  o.computeBoundingSphere();
  scene.add(o);
  groups.push([o,lod]);
}
pools.clear();
// Real native artists' assets, placed in the newly authored connected world.
REGIONS.forEach(a=>a.elevation=height(a.x,a.z));HOME.elevation=height(HOME.x,HOME.z);
const factories=[createCauter,createRivet,createCharred,createFlint,createFerro,createUmbrafold,createBlackstone,createIronspan,createVermilion,createCrown],rigs=new Map(),pendingRigs=new Map(),states={},revealed=new Set(),explored=[{x:HOME.x,z:HOME.z,r:112}],shutdown=new Set(),pendingUtils=new Map();
const hints=$('msg'),hint=s=>hints.textContent=s,selector=$('scouttarget'),scout=$('scout'),flagButton=$('fogToggle');
selector.innerHTML='';
const playableSites=[...REGIONS,...HUMAN,...SUPPORTS,...EXTRA];
for(let s of playableSites){let o=document.createElement('option');o.value=s.id;o.textContent=s.index!=null?String(s.index+1).padStart(2,'0')+' · '+s.name:s.displayName;selector.append(o)}
const targetById=new Map(playableSites.map(a=>[a.id,a]));
function target(){return targetById.get(selector.value)||REGIONS[0]}
let districtUi=null,lastDistrictBusy=null,liveStyleBusy=false,lastLiveStyle='',liveFX=null,followSlot=null,liveFlights=[],lastLiveSync=0;const live=window.parent!==window&&!!window.parent.BreakwaterMapShell;const shell=()=>window.parent.BreakwaterMapShell;
let home=null,nodes=null,traffic=null,fleet=null,people=null,utilities=null,reclamation=null,flight=null,flightTarget=null,flightStart=0,quality=1,fogOn=false,active=false,time=0,selected=REGIONS[0],lastScoutState='';
let X=HOME.x,Z=HOME.z,D=104,A=0,x=X,z=Z,d=D,a=A;
const far=()=>max(2850,2500/cam.aspect),view=()=>({x,z,span:d,datum:height(x,z)});
// Ground-anchored fog colors world surfaces in situ (not a transparent
// plane at a fixed Y). A single low-resolution map stores revealed circles.
const fogCanvas=document.createElement('canvas');fogCanvas.width=768;fogCanvas.height=768;
const fogCtx=fogCanvas.getContext('2d'),fogTex=new T.CanvasTexture(fogCanvas);
fogTex.flipY=false;fogTex.minFilter=T.LinearFilter;fogTex.magFilter=T.LinearFilter;fogTex.generateMipmaps=false;
const fogUniforms={bwFogMap:{value:fogTex},bwFogOn:{value:0},bwFogTime:{value:0}};
const patchedFog=new WeakSet();let lastFogUpdate=-Infinity,fogDirty=true;
function patchFogMaterials(){scene.traverse(o=>{if(!o.isMesh)return;for(let m of Array.isArray(o.material)?o.material:[o.material]){
 if(patchedFog.has(m)||(!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial&&!m.isMeshPhongMaterial))continue;
 patchedFog.add(m);const before=m.onBeforeCompile,oldKey=m.customProgramCacheKey.bind(m);
 m.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);Object.assign(shader.uniforms,fogUniforms);
 shader.vertexShader='varying vec3 bwWorld;\n'+shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 bwP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nbwP=instanceMatrix*bwP;\n#endif\nbwWorld=(modelMatrix*bwP).xyz;');
 shader.fragmentShader='varying vec3 bwWorld;uniform sampler2D bwFogMap;uniform float bwFogOn,bwFogTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', 'vec2 bwUV=(bwWorld.xz-vec2('+MIN_X+'.0,'+MIN_Z+'.0))/vec2('+(MAX_X-MIN_X)+'.0,'+(MAX_Z-MIN_Z)+'.0);float bwMask=texture2D(bwFogMap,clamp(bwUV,vec2(0.),vec2(1.))).r;float bwCloud=sin(bwWorld.x*.046+sin(bwWorld.z*.034+bwFogTime*.13))+sin(bwWorld.z*.065-bwFogTime*.095);vec3 bwHaze=mix(vec3(.105,.15,.17),vec3(.22,.28,.29),.5+.22*bwCloud);outgoingLight=mix(outgoingLight,bwHaze,clamp(bwMask*bwFogOn,0.,1.));\n#include <opaque_fragment>');
 };m.customProgramCacheKey=()=>oldKey()+'|living-coast-groundfog-v3';m.needsUpdate=true;
 }})}
function visibleAt(x,z){return !fogOn||explored.some(a=>hypot(x-a.x,z-a.z)<a.r)||(flight?.fly&&hypot(x-flight.fly.x,z-flight.fly.z)<72)}
function updateFog(now){fogUniforms.bwFogOn.value=fogOn?1:0;fogUniforms.bwFogTime.value=time;if(!fogOn)return;if(!fogDirty&&now-lastFogUpdate<250)return;lastFogUpdate=now;fogDirty=false;
 fogCtx.fillStyle='#fff';fogCtx.fillRect(0,0,768,768);
 for(let o of [...explored,...(flight?.fly?[{x:flight.fly.x,z:flight.fly.z,r:78}]:[])]){
  fogCtx.save();fogCtx.translate((o.x-MIN_X)*768/(MAX_X-MIN_X),(o.z-MIN_Z)*768/(MAX_Z-MIN_Z));fogCtx.scale(768/(MAX_X-MIN_X),768/(MAX_Z-MIN_Z));let g=fogCtx.createRadialGradient(0,0,o.r*.62,0,0,o.r);g.addColorStop(0,'#000');g.addColorStop(1,'#ffffff00');fogCtx.fillStyle=g;fogCtx.fillRect(-o.r,-o.r,o.r*2,o.r*2);fogCtx.restore();
 }fogTex.needsUpdate=true;patchFogMaterials();
}
flagButton.textContent='Fog off';
function unlock(s){if(!revealed.has(s.id)){revealed.add(s.id);fogDirty=true;explored.push({x:s.x,z:s.z,r:s.index!=null?112:76});R.shadowMap.needsUpdate=true}}
async function ensure(s){if(s.generic||!s.key&&s.index==null)return null;if(s.index!=null){if(rigs.has(s.id))return rigs.get(s.id);if(!pendingRigs.has(s.id))pendingRigs.set(s.id,factories[s.index](scene,s,height).then(rig=>{rigs.set(s.id,rig);pendingRigs.delete(s.id);R.shadowMap.needsUpdate=true;return rig}).catch(e=>{pendingRigs.delete(s.id);throw e}));return pendingRigs.get(s.id)}if(utilities){if(!pendingUtils.has(s.id))pendingUtils.set(s.id,utilities.ensure(s.key).catch(e=>{pendingUtils.delete(s.id);throw e}));return pendingUtils.get(s.id)}}
configureReachFlightObstacles([...roofs,...RECLAIM.map(r=>[r.x,r.z,r.radius,r.radius,r.baseHeight+7])]);
const cameraRoofs=[...roofs,...RECLAIM.map(r=>[r.x,r.z,r.radius,r.radius,r.baseHeight+7]),[HOME.x,HOME.z,16,20,height(HOME.x,HOME.z)+27],...REGIONS.map(s=>[s.x,s.z,24,24,height(s.x,s.z)+30]),...SUPPORTS.map(s=>[s.x,s.z,9,9,height(s.x,s.z)+14]),...HUMAN.map(s=>[s.x,s.z,6,6,height(s.x,s.z)+6]),...EXTRA.map(s=>[s.x,s.z,s.role==='heart'?20:5,s.role==='heart'?20:5,height(s.x,s.z)+(s.role==='heart'?21:12)])];
let prep=Promise.resolve();
(async()=>{try{
 const manifest=await fetch('human-utilities/manifest.json').then(r=>r.json());
 utilities=createUtilities(scene,manifest,HUMAN,height);
 if(live){const reclaimMat=wear.clone();reclaimMat.vertexColors=true;installLiveReclamation(scene,RECLAIM,shell(),reclaimMat,visibleAt).then(r=>{reclamation=r;fogDirty=true;R.shadowMap.needsUpdate=true;}).catch(e=>console.warn("Reclamation assets",e));}
 home=await createNativeHome(scene,HOME,REGIONS[0],height,'original');
 if(live){liveFX=createLiveCoastFlights(scene,HOME,playableSites,height,home);fogOn=true;fogDirty=true;scout.disabled=false;}else {scout.disabled=!home.shipReady;districtUi=installReachDistrictSelector({home,focusHome:()=>{X=HOME.x;Z=HOME.z;D=96;A=0},hint,onChange:()=>{R.shadowMap.needsUpdate=true;fogDirty=true},isBusy:()=>active||scout.disabled});}hint('Tap a site to open field orders');
 R.shadowMap.needsUpdate=true;
 Promise.allSettled([
 createAINodes(scene,[...REGIONS,...SUPPORTS],REGIONS.map(a=>({id:a.zone,faction:'occupied'})),height,s=>revealed.has(s.parent)||!fogOn).then(o=>nodes=o),
 createCivilianTraffic(scene,height).then(o=>{traffic=o;traffic.roads.visible=false}),
 createAmbientNPCs(scene,height,visibleAt,()=>{},{maxActive:4,onScreen:(xx,zz)=>{let p=new V(xx,height(xx,zz)+1,zz).project(cam);return p.z<1&&p.z>-1&&Math.abs(p.x)<1.25&&Math.abs(p.y)<1.25},detailAllowed:()=>quality!==0&&adaptiveResolution>.75}).then(o=>people=o),
 ]).then(results=>results.forEach(r=>{if(r.status==='rejected')console.warn('Ambient asset',r.reason)}));
 try{fleet=createAIFleet(scene,[HOME,...REGIONS,...SUPPORTS,...HUMAN],height,s=>revealed.has(s.id)||!fogOn,visibleAt)}catch(e){console.warn('AI activity',e)}
 }catch(e){console.error(e);hint('Native asset load failed; reload to retry.')}})();
let adaptiveResolution=1,frameAverage=1/60,lastResolutionChange=0;
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();R.setPixelRatio(min(devicePixelRatio,[.72,1.05,1.45][quality])*adaptiveResolution);R.setSize(innerWidth,innerHeight);R.shadowMap.needsUpdate=true}
resize();onresize=resize;
$('quality').onclick=e=>{quality=(quality+1)%3;adaptiveResolution=1;e.target.textContent=['Eco','Balanced','Fine'][quality];resize()};
$('home').onclick=()=>{followSlot=null;if(active)return;X=HOME.x;Z=HOME.z;D=96;A=0;hint('Breakwater HQ')};
$('world').onclick=()=>{if(active)return;X=(MIN_X+MAX_X)/2;Z=(MIN_Z+MAX_Z)/2;D=far();A=0;hint('The Living Coast')};
$('turn').onclick=()=>{if(!active)A+=PI/4};
function zoom(q){if(active)return;D=clamp(D*q,22,far()*1.05)}
$('plus').onclick=()=>zoom(.56);$('minus').onclick=()=>zoom(1.78);
flagButton.onclick=()=>{fogOn=!fogOn;fogDirty=true;flagButton.textContent=fogOn?'Fog on':'Fog off';hint(fogOn?'Fog of war':'Full world · fog off');R.shadowMap.needsUpdate=true};
selector.onchange=()=>{selected=target();if(!active){hint(selected.name+' · Visual scout');$('off').hidden=true}};
function focusSite(s){if(active)return;selected=s;selector.value=s.id;X=s.x;Z=s.z;D=max(s.index!=null?62:40,(s.index!=null?44:28)/cam.aspect);A=.34;hint(s.name+(!fogOn?' · Atlas view':revealed.has(s.id)?' · Revealed':' · Scout required'));if(!fogOn||revealed.has(s.id))ensure(s).catch(console.warn);$('off').hidden=!revealed.has(s.id)||s.index==null;}
$('inspect').onclick=()=>focusSite(target());
$('off').onclick=()=>{let s=target();if(s.index==null||!revealed.has(s.id))return;if(shutdown.has(s.id)){shutdown.delete(s.id);$('off').textContent='Simulate off';hint(s.name+' · Online')}else{shutdown.add(s.id);$('off').textContent='Restore power';hint(s.name+' · Offline visual only')}};
scout.onclick=async()=>{if(live){shell().openSite(target().id);return;}if(active||!home?.shipReady||districtUi?.loading||districtUi?.open)return;let s=target();scout.disabled=true;selector.disabled=true;hint('Preparing '+s.name+'…');try{await ensure(s);prepareReachScout(HOME,s,height);if(!home.send(performance.now(),8.5,true,s))throw Error('Scout launch busy');flightTarget=s;states[s.key||s.id]={phase:'hidden',buildTime:0,idleTime:0};shutdown.delete(s.id);active=true;flightStart=performance.now();hint('Redwing · Launching from Breakwater HQ');R.shadowMap.needsUpdate=true}catch(e){hint('Scout asset unavailable · retry');scout.disabled=false;selector.disabled=false;console.error(e)}};
function terrainHit(px,py){let ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(px/innerWidth*2-1,1-py/innerHeight*2),cam);let o=ray.ray.origin,v=ray.ray.direction,prev=0;const f=t=>o.y+v.y*t-Math.max(-1.2,horizonHeight(o.x+v.x*t,o.z+v.z*t));let steps=160;for(let i=1;i<=steps;i++){let t=i*cam.far/steps;if(f(t)<=0&&f(prev)>0){let lo=prev,hi=t;for(let j=0;j<18;j++){let m=(lo+hi)/2;if(f(m)>0)lo=m;else hi=m}return [o.x+v.x*hi,o.z+v.z*hi]}prev=t}return null}
function zoomAt(px,py){if(active)return;let p=terrainHit(px,py);if(p){X=clamp(p[0],MIN_X,MAX_X);Z=clamp(p[1],MIN_Z,MAX_Z);}zoom(.62)}
let pointers=new Map(),origin=null,downAt=0,eligible=false,lastTap=null,lastNative=-Infinity;
canvas.onpointerdown=e=>{followSlot=null;if(active)return;canvas.setPointerCapture(e.pointerId);if(!pointers.size){origin=[e.clientX,e.clientY];eligible=true;downAt=performance.now()}else{eligible=false;lastTap=null}pointers.set(e.pointerId,[e.clientX,e.clientY])};
canvas.onpointermove=e=>{if(active||!pointers.has(e.pointerId))return;let p=pointers.get(e.pointerId),dx=e.clientX-p[0],dy=e.clientY-p[1];if(pointers.size>1){eligible=false;lastTap=null;let q=[...pointers].find(t=>t[0]!==e.pointerId)[1];zoom(hypot(p[0]-q[0],p[1]-q[1])/max(4,hypot(e.clientX-q[0],e.clientY-q[1])))}else{if(origin&&hypot(e.clientX-origin[0],e.clientY-origin[1])>7){eligible=false;lastTap=null}if(!eligible){let k=d*.67/innerHeight;X=clamp(X-k*(dx*cos(a)+dy*sin(a)),MIN_X,MAX_X);Z=clamp(Z-k*(dy*cos(a)-dx*sin(a)),MIN_Z,MAX_Z)}}pointers.set(e.pointerId,[e.clientX,e.clientY])};
canvas.onpointerup=e=>{let now=performance.now();if(!pointers.has(e.pointerId))return;let tap=pointers.size===1&&eligible&&origin&&hypot(e.clientX-origin[0],e.clientY-origin[1])<=7&&now-downAt<=350;pointers.delete(e.pointerId);if(e.pointerType==='touch'||e.pointerType==='pen'){lastNative=now;if(tap&&lastTap&&now-lastTap.t<320&&hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<=30){zoomAt(e.clientX,e.clientY);lastTap=null}else lastTap=tap?{t:now,x:e.clientX,y:e.clientY}:null}else lastTap=null;eligible=false;origin=null};
canvas.onpointercancel=()=>{pointers.clear();eligible=false;lastTap=null;origin=null};canvas.ondblclick=e=>{e.preventDefault();if(nowMinus(lastNative)>450&&!e.sourceCapabilities?.firesTouchEvents)zoomAt(e.clientX,e.clientY)};
function nowMinus(t){return performance.now()-t}
canvas.onwheel=e=>{e.preventDefault();lastTap=null;zoom(exp(clamp(e.deltaY,-230,230)*.002))};
const markers=$('markers');let mRows=playableSites.map(s=>{let b=document.createElement('button');b.className='marker';b.textContent=s.index!=null?String(s.index+1).padStart(2,'0'):s.role==='heart'?'◆':s.role==='uplink'||s.role==='relay'?'⌁':'•';b.title=s.name;b.setAttribute('aria-label',s.name);b.onclick=()=>{focusSite(s);if(window.parent!==window&&window.parent.BreakwaterMapShell)window.parent.BreakwaterMapShell.openSite(s.id);else window.dispatchEvent(new CustomEvent('reach-site-selected',{detail:{id:s.id}}))};markers.append(b);return {s,b}});
let last=performance.now(),lastShadow=0,lastPlan=0,lastTime=0,shadowX=0,shadowZ=0,targetY=null,camLift=0,lastVisualUpdate=0,preloadIndex=0,preloadBusy=false;
function frame(now){
 if(live&&home&&liveFX){
  if(now-lastLiveSync>350){lastLiveSync=now;
   for(const s of playableSites){const state=shell().getSite(s.id);if(state?.visible&&!revealed.has(s.id))unlock(s);if(state?.status?.offline)shutdown.add(s.id);else shutdown.delete(s.id);}
   const current=shell().getFlights();const equipped=String(shell().getStatus()?.district??'breakwater').toLowerCase(),nativeStyle=['noel','hollow','jade','sakura','solstice','meridian'].includes(equipped)?equipped:'original';
   if(!current.length&&!liveStyleBusy&&nativeStyle!==lastLiveStyle&&home.style!==nativeStyle){lastLiveStyle=nativeStyle;liveStyleBusy=true;home.setStyle(nativeStyle,now,false).then(()=>{fogDirty=true;R.shadowMap.needsUpdate=true}).catch(console.warn).finally(()=>{liveStyleBusy=false});}
   if(current.length&&!liveFlights.length)followSlot=current[0].slot;liveFlights=current;
  }else liveFlights=shell().getFlights();
  const result=liveFX.update(liveFlights,now);if(followSlot!==null){const p=result.get(followSlot);if(p){X=p.x;Z=p.z;D=max(98,65/cam.aspect);A=.35;}else followSlot=null;}
 }
let dt=min(.12,max(0,(now-last)/1000));if(lastDistrictBusy!==(active||scout.disabled)){lastDistrictBusy=active||scout.disabled;districtUi?.refresh();}last=now;time+=dt;frameAverage=mix(frameAverage,dt,.032);if(now-lastResolutionChange>4000&&quality!==2){let q=frameAverage>.042?max(.72,adaptiveResolution-.10):frameAverage<.023?min(1,adaptiveResolution+.05):adaptiveResolution;if(Math.abs(q-adaptiveResolution)>.03){adaptiveResolution=q;resize();lastResolutionChange=now;}}let L=1-exp(-dt*6);
 if(home){flight=home.update(now,d);let fs=flight.fs,s=flightTarget;
 if(active&&s){
  if(fs.phase==='outbound'||fs.phase==='returning'){if(flight.fly){X=flight.fly.x;Z=flight.fly.z;D=max(95,65/cam.aspect);A=.35;}}
  if(fs.phase==='survey'){X=s.x;Z=s.z;D=max(s.index!=null?78:55,scoutOrbitRadius(s)*2.1/cam.aspect);A=.36;unlock(s);let p=clamp(fs.surveyProgress??0,0,1);states[s.key||s.id]={phase:p<.71?'building':'revealed',buildTime:min(5.8,p*8.5),idleTime:max(0,p*8.5-5.8)};}
  if(fs.phase==='returning'||fs.phase==='closing'||fs.phase==='returned'){if(!revealed.has(s.id))unlock(s);states[s.key||s.id]={phase:'revealed',buildTime:5.8,idleTime:time};}
  let title=fs.phase==='survey'?'Revealing '+s.name:fs.phase==='outbound'?'Redwing · Outbound':fs.phase==='returning'?'Redwing · Returning to HQ':fs.phase==='opening'?'Hangar opening':'Scout complete';
  if(title!==lastScoutState){hint(title);lastScoutState=title}
  if(!fs.active){active=false;scout.disabled=false;selector.disabled=false;X=HOME.x;Z=HOME.z;D=104;A=0;hint('Scout returned · '+s.name);$('off').hidden=s.index==null;R.shadowMap.needsUpdate=true;}
 }}
 d=mix(d,D,L);x=mix(x,X,L);z=mix(z,Z,L);a=mix(a,A,L);
 const c=cameraGeometry({x,z,d,a,aspect:cam.aspect,flightY:active&&flight?.fly&&flight.fs.phase!=='survey'?flight.fly.y:null,previousTarget:targetY,previousLift:camLift,dt,roofs:cameraRoofs});targetY=c.target;camLift=c.lift;
 cam.position.set(c.cx,c.cy,c.cz);cam.lookAt(x,targetY,z);cam.updateMatrixWorld();sky.position.copy(cam.position);sky.scale.setScalar(1.65);scene.fog.density=min(.004,.38/d);
 const elev=targetY;
 let radius=max(110,d*1.1),vr=view();for(let [o,l] of groups){let p=o.boundingSphere?.center;if(!p)continue;let dist=hypot(p.x-x,p.z-z);o.visible=l===4?(d>=200||dist>=radius):l===3?d>=165:l===2?d<165&&dist<radius:l===1?d<(quality?125:82)&&dist<max(105,d*.95):d<200&&dist<radius;}
 sea.material.uniforms.t.value=time;fire.intensity=51+sin(time*9)*9;
 // Move shadow camera with the player's current area (no shadow map over the entire continent).
 const sx=Math.round(x/24)*24,sz=Math.round(z/24)*24,ss=Math.round(min(165,max(64,d*.82))/24)*24;
 if(d<=360){
  if(now-lastShadow>800&&(sx!==shadowX||sz!==shadowZ||ss!==lastTime)){lastShadow=now;shadowX=sx;shadowZ=sz;lastTime=ss;let sy=horizonHeight(sx,sz);sun.position.set(sx-120,sy+122,sz-80);sun.target.position.set(sx,sy,sz);sun.target.updateMatrixWorld();Object.assign(sun.shadow.camera,{left:-ss,right:ss,top:ss,bottom:-ss});sun.shadow.camera.updateProjectionMatrix();R.shadowMap.needsUpdate=true;}
 }
 // Sequentially warm up exact Citadel assets with fog off; never block the
 // camera with ten concurrent texture decodes. Near targets still take priority.
 if(!fogOn&&!active&&d<800&&!preloadBusy&&preloadIndex<REGIONS.length+HUMAN.length&&now-lastPlan>1000){let s=[...REGIONS,...HUMAN][preloadIndex++];preloadBusy=true;ensure(s).catch(e=>console.warn('Atlas asset deferred until inspection',e)).finally(()=>preloadBusy=false);}
 if(d<220&&now-lastPlan>1200&&!active){lastPlan=now;let closest=[...REGIONS,...HUMAN].filter(s=>revealed.has(s.id)||!fogOn).sort((a,b)=>hypot(x-a.x,z-a.z)-hypot(x-b.x,z-b.z)).slice(0,2);for(let s of closest)if(hypot(x-s.x,z-s.z)<160)ensure(s).catch(console.warn);}
 for(let [id,rig] of rigs){let s=targetById.get(id),show=revealed.has(id)||!fogOn,st=states[id];let near=hypot(x-s.x,z-s.z)<max(180,d*1.4);
 if(show&&near){let state=st?.phase==='building'?st:{phase:'revealed',buildTime:5.8,idleTime:time};if(d<320||!rig.root.visible||!rig.root.userData.atlasPose||st?.phase==='building'){rig.show(state);rig.root.userData.atlasPose=true;}if(shutdown.has(id))for(let m of rig.mats)if(m.emissive.r+m.emissive.g+m.emissive.b>0)m.emissiveIntensity=.02;}else rig.root.visible=false;}
 let utilityStates={};for(let s of HUMAN)if(revealed.has(s.id)||!fogOn)utilityStates[s.key]=states[s.key]||{phase:'revealed',buildTime:5.8,idleTime:time};utilities?.update(now,vr,utilityStates);nodes?.update(now,vr);traffic?.update(now,vr);people?.update(now,vr);fleet?.update(now,vr);if(reclamation?.update(now,vr))R.shadowMap.needsUpdate=true;
 updateFog(now);for(let {s,b} of mRows){let p=new V(s.x,height(s.x,s.z)+10,s.z).project(cam);let onscreen=Math.abs(p.x)<.94&&p.y<.75&&p.y>-.77&&p.z<1&&p.z>-1;let should=onscreen&&!active&&(s.role==='heart'||d<220)&&(live?revealed.has(s.id):visibleAt(s.x,s.z)||d>=340);b.hidden=!should;b.style.left=(p.x+1)*50+'%';b.style.top=(1-p.y)*50+'%';b.classList.toggle('known',revealed.has(s.id));}
 R.render(scene,cam);
}
R.setAnimationLoop(frame);
window.reachStudy=()=>({x,z,d,active,revealed:[...revealed],draws:R.info.render.calls,triangles:R.info.render.triangles,fogOn,loadedCitadels:rigs.size,cameraY:cam.position.y,frameRate:Math.round(1/Math.max(.001,frameAverage)),renderScale:adaptiveResolution,sites:allSites.length,traffic:traffic?.actors.length,npcs:people?.routes.length});

window.reachField={manifest:FIELD, focus:id=>{const a=targetById.get(id);if(a)focusSite(a)}, launch:id=>{if(!targetById.has(id))return false;selector.value=id;scout.click();return true}, reveal:id=>{let a=targetById.get(id);if(a){unlock(a);ensure(a).catch(console.warn)}}, home:()=>{$('home').click()}, setFog:on=>{fogOn=!!on;fogDirty=true}};

window.coastReclamationSite=id=>reclamation?.siteState(id)??null;
window.coastFocusSite=id=>window.reachField.focus(id);
window.coastFocusMarch=slot=>{followSlot=slot;return true};
