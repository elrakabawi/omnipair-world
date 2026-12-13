// Projected onto the existing painted surface. No extra shadow-map pass and no
// overlapping transparent quads on uneven paths, paving stones or the vault.
import * as T from 'three'
import {heightAt as H} from './land.js'
export const groundUniforms={
 shadeFoot:{value:new T.Vector4(0,-1e3,0,1)},shadeKeeper:{value:new T.Vector3(0,-1e3,0)},
 leftBoot:{value:new T.Vector3()},rightBoot:{value:new T.Vector3()}
}
export function contact(player,man,keeper) {
 const {x,z}=player.feet,h=H(x,z)
 const rise=Math.max(0,player.feet.y-h-.095)
 groundUniforms.shadeFoot.value.set(x,h,z,rise)
 if(keeper)groundUniforms.shadeKeeper.value.copy(keeper)
 else groundUniforms.shadeKeeper.value.y=-1000
 man.bones.foot_l.getWorldPosition(groundUniforms.leftBoot.value)
 man.bones.foot_r.getWorldPosition(groundUniforms.rightBoot.value)
}
export const contactHeader=`
uniform vec4 shadeFoot;
uniform vec3 leftBoot,rightBoot,shadeKeeper;
float boot(vec3 q) {
 vec3 d=q-p;
 return (1.-smoothstep(.12,.48,abs(d.y)))*(1.-smoothstep(.016,.099,dot(d.xz,d.xz)));
}`
export const contactInk=`
if (d < 40.) {
 vec2 delta=p.xz-shadeFoot.xz;
 float fall=length(delta);
 float dy=abs(p.y-shadeFoot.y);
 if(fall<2.75 && dy<1.9) {
  float rise=shadeFoot.w;
  vec2 shadow=delta+sun.xz*.5;
  float occlusion=.36*(1.-smoothstep(.03,1.28,dot(shadow,shadow)))*(1.-smoothstep(.35,1.65,dy));
  occlusion+=.39*(1.-smoothstep(.05,.75+rise*.21,fall));
  occlusion*=1./(1.+rise*1.62);
  occlusion+=.41*max(boot(leftBoot),boot(rightBoot));
  col=mix(col,col*vec3(.26,.21,.49),min(1.,occlusion));
 }
 vec3 g=p-shadeKeeper;
 if(abs(g.y)<1.)col*=1.-.55*(1.-smoothstep(.04,1.17,dot(g.xz,g.xz)))*(1.-smoothstep(.15,.87,abs(g.y)));
}`
