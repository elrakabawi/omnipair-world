import * as T from 'three'
import {paint,U} from './atelier.js'
// One extra batch for all lanterns, poles and pennants. Fade their frames,
// glass and bloom together in a corridor between the camera and the cloak.
export const walker = {value:new T.Vector3()}
export const clearView = `
uniform vec3 walker;
float visibilityAt(vec3 world){
  vec2 arm=cameraPosition.xz-walker.xz;
  float reach=length(arm);
  vec2 u=arm/max(.01,reach), v=world.xz-walker.xz;
  float along=dot(v,u);
  float gap=abs(dot(v,vec2(-u.y,u.x)));
  float closeEye=1.-smoothstep(.85,1.52,length(world-cameraPosition));
  float mask=smoothstep(-.75,-.08,along)*(1.-smoothstep(reach-.08,reach+.40,along));
  return 1.-max(closeEye,mask*(1.-smoothstep(1.19,1.9,gap)));
}
`
export const ditherMask = `
  if (visibility < .001 || (visibility < .999 &&
    fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))) > visibility)) discard;
`
export function veil(brush,scene){
 const m=brush.mesh(scene)
 m.material=new T.ShaderMaterial({
  uniforms:{...U,walker},side:T.DoubleSide,vertexColors:true,vertexShader:paint.vertexShader,
  fragmentShader:clearView+paint.fragmentShader.replace('void main(){','void main(){ float visibility=visibilityAt(p);'+ditherMask)
 })
}

// Architecture and clues keep their silhouettes beyond the player. Only cut
// foreground fragments in the path of the shoulder camera, above ground level.
// Shared by the dial, its gardens, and the instruments around the first pool.
export const nearScenery = new T.ShaderMaterial({
  uniforms:{...U,walker},side:T.DoubleSide,vertexColors:true,vertexShader:paint.vertexShader,
  fragmentShader:'uniform vec3 walker;\n'+paint.fragmentShader.replace('vec2 q=local',`
    if(d<13.){
      vec2 arm=cameraPosition.xz-walker.xz;
      float reach=max(.01,length(arm));
      vec2 u=arm/reach, delta=p.xz-walker.xz;
      float ahead=dot(delta,u), across=abs(dot(delta,vec2(-u.y,u.x)));
      float centre=mix(walker.y+1.52,cameraPosition.y,clamp(ahead/reach,0.,1.));
      float cone=(1.-smoothstep(1.68,2.57,across))*(1.-smoothstep(1.92,2.72,abs(p.y-centre)));
      float cover=cone*smoothstep(-.75,-.05,ahead)*smoothstep(.08,.67,p.y-walker.y);
      float visibility=1.-max(cover,1.-smoothstep(1.53,2.54,d));
      ${ditherMask}
    }
    vec2 q=local`)
})

// Do not erase half a framed picture or leave its glow behind in front of
// the lens. Hide these indivisible details together when we pass behind them.
export function crossesCamera(at,feet,eye,radius) {
  if(!eye)return false
  const x=eye.x-feet.x,z=eye.z-feet.z, reach=Math.hypot(x,z)
  if(reach<.4)return false
  const dx=at.x-feet.x,dz=at.z-feet.z
  const along=(x*dx+z*dz)/reach
  return along>-.16&&along<reach+radius&&Math.abs(x*dz-z*dx)<reach*radius
}
