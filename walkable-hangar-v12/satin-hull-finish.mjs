// Native mesh-local brushed satin. No new textures, no changes to flight, rig,
// clip planes or luminous/cockpit materials. Pixel footprint fades tiny details.
export function applySatinHull(scene){
 scene.traverse(o=>{if(!o.isMesh)return;
  for(const m of [o.material].flat()){
   if(!m?.isMeshStandardMaterial||m.userData?.satinHull||m.metalness<.4||m.emissive?.getHex()||/filter|glass|signal/i.test(m.name))continue;
   m.userData={...m.userData,satinHull:true};
   const before=m.onBeforeCompile;
   m.onBeforeCompile=function(shader,renderer){
    before?.call(this,shader,renderer);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying highp vec3 bwSatinPos;').replace('#include <begin_vertex>','#include <begin_vertex>\nbwSatinPos=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying highp vec3 bwSatinPos;
float bwFoot(){return max(length(dFdx(bwSatinPos)),length(dFdy(bwSatinPos)));}
float bwWear(){vec3 p=bwSatinPos;return sin(p.x*9.7+p.z*6.1)*cos(p.y*13.1-p.z*3.3);}
float bwBrush(){vec3 p=bwSatinPos;return sin(p.x*120.+p.z*13.+sin(p.y*15.))*cos(p.y*93.-p.z*8.);}
`).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.+bwWear()*.035+bwBrush()*.035*(1.-smoothstep(.004,.04,bwFoot()));')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+bwWear()*.045,.16,.68);')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
float bwAmp=(1.-smoothstep(.003,.035,bwFoot()))*.055;
vec3 bwDx=normalize(dFdx(vViewPosition)),bwDy=normalize(dFdy(vViewPosition));
float bwD=clamp(dFdx(bwBrush()),-1.,1.),bwE=clamp(dFdy(bwBrush()),-1.,1.);
normal=normalize(normal+bwAmp*(bwDx*bwD+bwDy*bwE));
`);
   };
   m.customProgramCacheKey=()=> 'bw-native-brushed-satin-v1';
   m.needsUpdate=true;
  }
 });
 return scene;
}
