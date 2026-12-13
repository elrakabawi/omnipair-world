// Indexed surfaces in model space. The bind pose is upright, looking along +Z.
// Every stroke on a moving surface shares that surface's skeleton and draw call.
import * as T from 'three'
import {U,paint} from './atelier.js'
const {PI,sin,cos}=Math, TAU=PI*2
export const lerp=T.MathUtils.lerp
export const smooth=T.MathUtils.smoothstep
export const V=T.Vector3
const cache=new Map()
export function color(c){
  if(typeof c!=='string')return c
  if(!cache.has(c))cache.set(c,[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)/255))
  return cache.get(c)
}
export function mix(a,b,t){a=color(a);b=color(b);return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}
export const fade=(a,t)=>mix('000000',a,t)
export const between=(a,b,t)=>[a,b,t]

// Woven pigment follows the object through deformation. The face receives soft
// bounce from the sand even under the brim. Eyes are painted on a curved inset.
const vert=`
#include <skinning_pars_vertex>
attribute vec3 stroke;
varying vec3 p,n,c,local,ink;
void main(){
  vec3 transformed=position, objectNormal=normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  local=position;
  p=(modelMatrix*vec4(transformed,1.)).xyz;
  n=normalize(vec3(vec4(normalMatrix*objectNormal,0.)*viewMatrix));
  c=color;
  ink=stroke;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const frag=`uniform float veil;
varying vec3 ink;
`+paint.fragmentShader.replace('void main(){',`void main(){
  if(veil<1. && fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>veil)discard;
`).replace('float brush=texture2D(pigment,q*.24).r-.5;',`
  float brush=texture2D(pigment,q*vec2(2.8,.84)).r-.5;
`).replace('vec3 col=mix(cold,warm,key)',`
  // Warm undertones, a broad rather than specular highlight across the cheek.
  float skin=step(.5,ink.z);
  float fill=.79+.15*N.y+.13*dot(N,normalize(eye));
  cold=mix(cold,c*vec3(.92,.82,.83)*fill+vec3(.035,.021,.055),skin);
  warm=mix(warm,c*vec3(1.06,.99,.91)+vec3(.027,.018,.01),skin*.76);
  key=mix(key,smoothstep(-.62,.84,L+brush*.088)*(.54+.46*shade),skin);
  brush*=mix(.85,.3,skin);
  swath*=mix(.5,.12,skin);
  vec3 col=mix(cold,warm,key)`).replace('col=mix(col,c,step',`
  col=mix(col,c*(.87+.09*N.y),skin*.27);
  if(ink.z>1.5){
    vec2 u=ink.xy;
    float r=length(u);
    vec3 iris=mix(c*1.54,c*.43,smoothstep(-.86,.35,u.y));
    iris=mix(vec3(.071,.042,.114),iris,1.-smoothstep(.73,.96,r));
    iris=mix(vec3(.052,.031,.087),iris,smoothstep(.47,.61,length(u-vec2(0.,.12))));
    vec3 sclera=mix(vec3(1.,.91,.74),vec3(.63,.47,.52),smoothstep(-.7,1.1,u.y));
    col=mix(iris,sclera,smoothstep(.98,1.04,r));
    col+=vec3(.93,.97,.99)*(1.-smoothstep(.134,.21,length(u-vec2(-.33,.45))));
    col+=vec3(.67,.48,.34)*(1.-smoothstep(.06,.12,length(u-vec2(.49,-.55))));
  }
  col=mix(col,c,step`)
const normal=[0,0,0]
export const flesh=[0,0,1]
// The forge completes its tool rotation AFTER the adventure poses the
// keeper. Resolve the contact here, before the bone matrices are committed.
class CastMesh extends T.SkinnedMesh {
  updateMatrixWorld(force){
    this.followTool?.()
    super.updateMatrixWorld(force)
  }
}

export class Sculpt {
  constructor(){
    this.bones=[];this.p=[];this.c=[];this.ink=[];this.i=[];this.far=[];this.skin=[];this.weights=[]
  }
  bone(name,parent,x,y,z){
    const b=new T.Bone()
    b.name=name
    b.position.set(x,y,z)
    b.userData.index=this.bones.length
    b.userData.rest=b.position.toArray()
    if(parent){parent.add(b);b.position.sub(new V(...parent.userData.rest))}
    this.bones.push(b)
    return b
  }
  point(bone,pos,tint,ink=normal){
    this.p.push(...pos)
    this.c.push(...color(tint))
    this.ink.push(...ink)
    if(Array.isArray(bone)){
      const [a,b,w]=bone
      this.skin.push(a.userData.index,b.userData.index,0,0)
      this.weights.push(1-w,w,0,0)
    }else{
      this.skin.push(bone.userData.index,0,0,0)
      this.weights.push(1,0,0,0)
    }
  }
  grid(cols,rows,make,loop=true,flip=false){
    const n=loop?cols:cols+1,base=this.p.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
      const k=this.p.length/3
      make(i/cols,j/rows,i,j)
      if(!j||(!i&&!loop))continue
      const l=i?k-1:k+n-1
      if(flip)this.i.push(l-n,k,k-n,l-n,l,k)
      else this.i.push(l-n,k-n,k,l-n,k,l)
    }
    // Fewer rings and fewer samples around the circumference for distant
    // silhouettes. The same vertices keep the same weights and normals.
    const dx=cols>24?3:cols>=6?2:1,dy=rows>=6?2:1
    for(let j=0;j<rows;j+=dy)for(let i=0;i<cols;i+=dx){
      const a=base+j*n+i,offset=(Math.min(j+dy,rows)-j)*n
      const b=base+j*n+(loop&&i+dx>=cols?0:Math.min(cols,i+dx))
      if(flip)this.far.push(a,b+offset,b,a,a+offset,b+offset)
      else this.far.push(a,b,b+offset,a,b+offset,a+offset)
    }
  }
  // Ring rows [y, half-width, half-depth, z, x, dye, weights]. The optional
  // warp sculpts pleats directly in the surface, including its piping.
  loft(bone,c,rings,n=16,warp,ink=normal){
    this.grid(n,rings.length-1,(u,v,i,j)=>{
      const [y,w,d=w,z=0,x=0,tint=c,joint=bone]=rings[j], a=TAU*u
      const pt=[x+w*sin(a),y,z+d*cos(a)]
      const dye=warp?.(pt,a,v,j,tint,x,z)??tint
      this.point(joint,pt,dye,ink)
    },true,rings[0][0]>rings.at(-1)[0])
  }
  oval(bone,c,[x,y,z],w,h,d,n=10,ink=normal){
    this.grid(n,Math.ceil(n*.62),(u,v)=>{
      const k=sin(PI*v)
      this.point(bone,[x+w*k*sin(TAU*u),y-h*cos(PI*v),z+d*k*cos(TAU*u)],c,ink)
    })
  }
  // Smooth tapered sweeps. Parallel transport avoids twists around curls.
  sweep(bone,c,points,radius,n=7,steps=8,flat=1,ink=normal,stripe=0){
    const rail=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
    let front=new V(0,0,1)
    const right=new V()
    let center,width
    this.grid(n,steps,(u,v,i)=>{
      if(!i){
        center=rail.getPoint(v)
        const tangent=rail.getTangent(v)
        right.crossVectors(tangent,front)
        if(right.lengthSq()<.0001)right.crossVectors(tangent,new V(0,1,0))
        right.normalize()
        front.crossVectors(right,tangent).normalize()
        if(Array.isArray(radius)){
          const k=v*(radius.length-1),j=Math.floor(k)
          width=lerp(radius[j],radius[j+1]??radius[j],k-j)
        }else width=radius
      }
      const k=width*sin(TAU*u),l=width*flat*cos(TAU*u)
      const xyz=[center.x+k*right.x+l*front.x,center.y+k*right.y+l*front.y,center.z+k*right.z+l*front.z]
      const value=stripe?fade(c,1+stripe*((i===1?.54:i%3===0?-.41:.03)+sin(v*PI)*.26)):c
      this.point(typeof bone==='function'?bone(v):bone,xyz,value,ink)
    })
  }
  create(root,veil){
    const g=new T.BufferGeometry()
    for(const [name,array] of [['position',this.p],['color',this.c],['stroke',this.ink]])g.setAttribute(name,new T.Float32BufferAttribute(array,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.skin,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    g.setIndex(this.i);g.computeVertexNormals()
    const mat=new T.ShaderMaterial({uniforms:{...U,veil},vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,vertexColors:true})
    const mesh=new CastMesh(g,mat)
    mesh.name=root.name+'Rig'
    mesh.add(this.bones[0]);mesh.bind(new T.Skeleton(this.bones))
    mesh.boundingSphere=new T.Sphere(new V(0,1.25,0),1.73)
    const far=new T.BufferGeometry().setIndex(this.far)
    for(const [name,a] of Object.entries(g.attributes))far.setAttribute(name,a)
    // Intentionally share all vertex buffers. Swap at most one index buffer
    // and leave a little hysteresis for a player at the distance boundary.
    mesh.detail=distance=>{
      if(distance>17)mesh.geometry=far
      else if(distance<14)mesh.geometry=g
    }
    root.add(mesh)
    return mesh
  }
}
