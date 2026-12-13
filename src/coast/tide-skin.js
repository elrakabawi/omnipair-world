// Indexed skin surfaces in bind space, measured in metres.
// The mouth of a limb reuses the vertices on the trunk, including their
// weights. Ornament (horn, feather, claw, etc.) is drawn in the same skin.
import * as T from 'three';
import { Brush, U, foregroundPaint, pi, sin, cos, rgb } from './atelier.js';

const vertexShader = `
#include <skinning_pars_vertex>
varying vec3 p,n,c,local;
void main() {
  // Authoring enforces at most two influences, even at a shoulder seam.
  mat4 joint = getBoneMatrix(skinIndex.x)*skinWeight.x + getBoneMatrix(skinIndex.y)*skinWeight.y;
  mat4 restToWorld = modelMatrix*bindMatrixInverse*joint*bindMatrix;
  p = (restToWorld*vec4(position,1.)).xyz;
  n = normalize(mat3(restToWorld)*normal);
  c = color;
  local = position;
  gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
}`;
// Paint stays pinned to the pelt. Grazing light picks out the outline in
// shadow and briefly catches the ribs, face and claws on a confirmed hit.
const fragmentShader = 'uniform float impact;\n'+foregroundPaint.fragmentShader
  .replace('col=mix(col,c,step', `
  float edge=1.-clamp(abs(dot(N,eye/d)),0.,1.);
  float flecks=texture2D(pigment,vec2(local.x+.41*local.z+.094*sin(7.*local.y),local.y*.26)*1.63).r;
  col *= 1.0+.16*(flecks-.5)-.075*(1.-key);
  col += edge*edge*(.7+.3*N.y)*mix(vec3(.11,.16,.26),vec3(.32,.13,.09),key);
  col = mix(col,vec3(1.0,.74,.42),impact*(.24+.45*edge));
  col=mix(col,c,step`);

const V = T.Vector3;
export class TideSkin {
  joints = [];
  id = {};
  brush = new Brush();
  index = [];
  weight = [];
  joint(name, parent, x, y, z) {
    this.id[name] = this.joints.length;
    this.joints.push({ name, parent, x, y, z });
  }
  bind(a, b = a, t = 0) {
    if (!(a in this.id) || !(b in this.id)) throw Error('Unbound joint '+a+'/'+b);
    this.index.push(this.id[a],this.id[b],0,0);
    this.weight.push(1-t,t,0,0);
  }
  vertex(x,y,z,c,weights) {
    const b=this.brush;
    b.p.push(x,y,z);
    if (typeof c==='string') c=rgb(c);
    b.c.push(c.r,c.g,c.b);
    b.f.push(0);
    this.bind(...weights);
    return b.f.length-1;
  }
  // Ring zero points to the front (+z). Angles are evenly spaced around
  // the section, so the left and right sockets are exact mirrors.
  row(count,x,y,z,w,d,c,weights,offset=0,mirror=1,omit=null) {
    const ids=[];
    for(let i=0;i<count;i++){
      if(omit?.(i)){ ids.push(-1); continue; }
      const a=2*pi*(i+offset)/count;
      const u=sin(a),v=cos(a);
      ids.push(this.vertex(x+u*w*mirror,y,z+v*d,typeof c==='function'?c(u,v,i):c,weights));
    }
    return ids;
  }
  stitch(a,b,reverse=false,skip=null) {
    const idx=this.brush.i;
    for(let i=0;i<a.length;i++){
      if(skip?.(i))continue;
      const j=(i+1)%a.length;
      if(reverse)idx.push(a[i],b[j],a[j], a[i],b[i],b[j]);
      else idx.push(a[i],a[j],b[j], a[i],b[j],b[i]);
    }
  }
  cap(row,reverse=false){
    for(let i=2;i<row.length;i++)this.brush.i.push(row[0],row[reverse?i:i-1],row[reverse?i-1:i]);
  }
  // Mount a sculpted detail in the local frame of its anchor. Variable
  // weights let ear vanes, manes, flight membranes and tails trail the joint.
  detail(b,anchor,weights,mirror=1) {
    const {x,y,z}=this.joints[this.id[anchor]];
    const out=this.brush, base=out.f.length;
    for(let i=0;i<b.p.length;i+=3){
      const a=b.p[i],h=b.p[i+1],d=b.p[i+2];
      out.p.push(x+mirror*a,y+h,z+d);
      out.c.push(b.c[i],b.c[i+1],b.c[i+2]);
      out.f.push(0);
      this.bind(...(typeof weights==='function'?weights(a,h,d):weights||[anchor]));
    }
    for(let i=0;i<b.i.length;i+=3){
      out.i.push(base+b.i[i],base+b.i[i+(mirror<0?2:1)],base+b.i[i+(mirror<0?1:2)]);
    }
  }
  bake() {
    const g=new T.BufferGeometry(), b=this.brush;
    g.setIndex(b.i);
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.index,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weight,4));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return {geometry:g,joints:this.joints};
  }
}

export function rig(type,{geometry,joints}) {
  const model=new T.Group();
  model.name=type[0].toUpperCase()+type.slice(1);
  const material=new T.ShaderMaterial({uniforms:{...U,impact:{value:0}},side:T.DoubleSide,vertexColors:true,
    vertexShader,fragmentShader});
  const skin=new T.SkinnedMesh(geometry,material);
  skin.name=model.name+'Skin';
  model.add(skin);
  const nodes={};
  const bones=joints.map(({name,parent,x,y,z})=>{
    const bone=new T.Bone();
    bone.name=name;
    bone.position.set(x,y,z);
    if(parent)bone.position.sub(nodes[parent].origin);
    (parent?nodes[parent].bone:skin).add(bone);
    nodes[name]={bone,origin:new V(x,y,z)};
    return bone;
  });
  skin.bind(new T.Skeleton(bones));
  // Never ask Three to skin the entire mesh on the CPU to infer bounds.
  skin.boundingSphere=geometry.boundingSphere.clone();
  skin.boundingSphere.radius+=1.15;
  return model;
}
