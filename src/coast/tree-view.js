// Only branches, leaves and stems participate. The extra byte per vertex
// lets an orchard share its existing draw with crops, a grove with a tower.
// Keep baked lighting, wind, contact ink and the original opaque depth pass.
import {BufferAttribute, ShaderMaterial} from 'three'
import {walker,ditherMask} from './sightline.js'

const materials = new WeakMap()
const passage = `
  if (tree > .5) {
    vec3 arm = cameraPosition - walker - vec3(0.,1.12,0.);
    float reach = length(arm);
    if (d < reach + 2.5) {
      // Full 3D shoulder ray, so orbiting above or below a crown works too.
      // Stop at the player so the grove behind them stays intact.
      vec3 delta = arm-eye;
      float u = dot(delta,arm)/max(.01,reach*reach);
      vec3 gap = delta - arm*clamp(u,0.,1.);
      gap.y *= .74;
      float gap2 = dot(gap,gap);
      float along = smoothstep(-.42,.08,u*reach);
      float arc = 1.-smoothstep(1.24,4.41,gap2);
      float lens = 1.-smoothstep(1.18,2.42,d);
      float visibility = 1.-max(lens,along*arc);
      ${ditherMask}
    }
  }
`
function treeShader(base) {
  if (materials.has(base)) return materials.get(base)
  const shader = new ShaderMaterial({
    side:base.side,vertexColors:true,
    uniforms:{...base.uniforms,walker},
    vertexShader:'attribute float isTree; varying float tree;\n'+base.vertexShader.replace('void main(){','void main(){ tree=isTree;'),
    fragmentShader:'varying float tree;\n'+(base.uniforms.walker?'':'uniform vec3 walker;\n')+
      base.fragmentShader.replace('vec2 q=local',passage+'\n vec2 q=local')
  })
  materials.set(base,shader)
  return shader
}

export function screenTrees(mesh, intervals) {
  if (!mesh) return
  const flags = new Uint8Array(mesh.geometry.attributes.position.count)
  if (intervals) for (const [start,end] of intervals) flags.fill(1,start,end)
  else flags.fill(1)
  mesh.geometry.setAttribute('isTree',new BufferAttribute(flags,1))
  mesh.material = treeShader(mesh.material)
  return mesh
}
