// Coastal carpentry, in metres. X points seawards, Y is absolute elevation.
// The lofts and fittings write directly into the shore's shared paint batch.
import { Brush, rgb, sin, cos, pi } from './atelier.js'
import { nearScenery } from './sightline.js'

export const ink='36253f', oak='743e38', bronze='a36339', brass='e4a44f', wheat='ffd989', linen='fff1c4', navy='173962', teal='158b91', vermilion='e44733'
const wood=['a65f3e','b97249','a25538','c5804a','aa6240','995436','b56d46']
export const weave = n => .5+.5*sin(39.187*n+3.462*sin(2.17*n))
const palette=new Map()
function tint(c) {
  if(typeof c!=='string')return c
  if(!palette.has(c))palette.set(c,rgb(c))
  return palette.get(c)
}
export function vertex(b,c,p,n,wind=0,k=1) {
  const color=tint(c)
  b.p.push(...p); b.n.push(...n); b.f.push(wind)
  b.c.push(color.r*k,color.g*k,color.b*k)
}
export function face(b,c,A,B,C,D,n) {
  const i=b.f.length
  vertex(b,c,A,n); vertex(b,c,B,n); vertex(b,c,C,n); vertex(b,c,D,n)
  b.i.push(i,i+1,i+2,i,i+2,i+3)
}
export function layers(root) {
  const wood=new Brush(),rig=new Brush(),detail=new Brush()
  return { wood,rig,detail,finish(name) {
    let fine
    for(const [layer,b] of [['deck',wood],['rigging',rig],['joinery',detail]]){
      if(!b.f.length)continue
      const m=b.mesh(root)
      m.name=name+' '+layer
      if(b!==wood)m.material=nearScenery
      m.geometry.computeBoundingSphere()
      m.geometry.boundingSphere.radius+=.55
      if(b===detail)fine=m
    }
    return fine
  }}
}

// Sweep a rope along its real hanging curve with a stripe twisting around
// the lay. All segments share vertices, with no interior caps.
export function cord(b,path,steps,r,c='b8814b',sides=5) {
  let prev=path(0), at=prev
  const start=b.f.length
  for(let i=0;i<=steps;i++){
    const next=i===steps?at:path((i+1)/steps)
    const x=next[0]-prev[0],y=next[1]-prev[1],z=next[2]-prev[2]
    const d=Math.hypot(x,y,z)||1, span=Math.hypot(x,z)
    const u=span?x/span:1,v=span?z/span:0
    for(let j=0;j<sides;j++){
      const a=2*pi*j/sides, s=sin(a),e=cos(a)
      const nx=e*v-s*y*u/d, ny=s*span/d,nz=-e*u-s*y*v/d
      vertex(b,c,[at[0]+nx*r,at[1]+ny*r,at[2]+nz*r],[nx,ny,nz],0,.92+.18*cos(a*2+i*2.11))
      const m=start+i*sides+j, l=start+i*sides+(j+1)%sides
      if(i)b.i.push(m-sides,l-sides,m,m,l-sides,l)
    }
    prev=at;at=next
  }
}

// Stacked lathe courses. Each lip has a hard change in colour and normal.
export function lathe(b,x,y,z,profile,sides=8) {
  for(let i=1;i<profile.length;i++) {
    const [a,r]=profile[i-1], [h,w,c]=profile[i]
    const dy=h-a,dr=r-w,d=Math.hypot(dy,dr)||1
    const base=b.f.length
    for(let j=0;j<sides;j++){
      const q=2*pi*j/sides, dx=cos(q), dz=sin(q)
      const N=[dx*dy/d,dr/d,dz*dy/d]
      const k=.93+.07*cos(j*7)
      vertex(b,c,[x+dx*r,y+a,z+dz*r],N,0,k)
      vertex(b,c,[x+dx*w,y+h,z+dz*w],N,0,k)
      const u=base+j*2,v=base+2*((j+1)%sides)
      b.i.push(u,u+1,v,v,u+1,v+1)
    }
  }
}

export function planks({wood:b,detail:p},length,half,height,spacing=.342) {
  const count=Math.ceil(length/spacing), w=length/count
  for(let i=0;i<count;i++){
    const l=i*w+.006,r=(i+1)*w-.006, y0=height(l),y1=height(r)
    const width=half+.018+.041*weave(i*3)
    const pitch=(y1-y0)/(r-l), slope=1/Math.hypot(1,pitch)
    const n=[-pitch*slope,slope,0], h=x=>y0+(x-l)*pitch
    const c=wood[(i+Math.floor(weave(i)*7))%7]
    const v=(x,z,dy=0)=>[x,h(x)+dy,z]
    // Bevel the bright edge and leave a narrow dark caulking line between boards.
    face(b,c,v(l,-width),v(l,width),v(r-.018,width),v(r-.018,-width),n)
    face(b,'e3a663',v(r-.018,-width),v(r-.018,width),v(r,width,-.015),v(r,-width,-.015),[.5,.86,0])
    for(const s of [-1,1]) {
      const z=width*s
      face(b,oak,v(l,z),v(r,z,-.015),v(r,z,-.158),v(l,z,-.158),[0,0,s])
      const x=s<0?l:r
      face(b,'593440',v(x,-width,-.009),v(x,width,-.009),v(x,width,-.16),v(x,-width,-.16),[s,0,0])
      const f=(l+r)*.5+.018*sin(i*3),g=(width-.22)*s
      face(p,ink,v(f-.039,g,.012),v(f,g-.037,.012),v(f+.039,g,.012),v(f,g+.037,.012),n)
      // Broad strokes of exposed sapwood, a few smaller strokes of dark grain.
      for(let j=0;j<3;j++){
        const k=(i+1)*13+j*41+s*7
        const x=l+.036+(r-l-.095)*weave(k)
        const z0=z*(.76+.23*weave(k+5)),z1=z0-s*(.19+half*.74*weave(k+8))
        const a=.008+.022*weave(k+3),rise=.006+j*.001
        face(p,j===0?'844734':j===1?'d69252':'ca7c45',v(x,z0,rise),v(x+a,z0*.87,rise),
          v(x+.013,z1,rise),v(x-.008,z1+.07*s,rise),n)
      }
    }
  }
  // A recessed under-deck gives the thin gaps depth and keeps them dark.
  for(let i=0;i<length;i+=1.5){
    const a=i,d=Math.min(i+1.5,length),h=half-.08
    face(b,ink,[a,height(a)-.145,-h],[d,height(d)-.145,-h],[d,height(d)-.145,h],[a,height(a)-.145,h],[0,-1,0])
  }
}

// Woven fork-tailed pennant with selvedges, a chevron, and ribbons that
// trail beyond the coloured field. Pin the cloth to the halyard at u=0.
export function flag(b,x,y,z,dir,colour,size=1,side=1) {
  const stops=[0,.06,.15,.28,.42,.49,.54,.66,.82,1]
  const widths=[0,.07,.125,.49,.87,.93,1]
  const base=b.f.length
  for(let i=0;i<stops.length-1;i++)for(let j=0;j<widths.length-1;j++) {
    const c=j===0||j===5||i===4?linen : i===0||i===5?brass : i===1||j===1?navy : colour
    const m=b.f.length
    for(const [a,h] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]) {
      const t=stops[a],q=widths[h],mid=1-Math.abs(q*2-1)
      const u=t+mid*(.12*sin(t*pi)-(t===1?.26:0))
      const wave=sin(u*7.2+q*.47)
      const point=[x+dir*size*u*1.85,y+size*(.33-q*(.8-.27*u)-.31*u-.12*sin(3.7*u)),z+side*size*.19*u*wave]
      vertex(b,c,point,[-.34*cos(u*7.2)*dir,.18,side],u*u*.25,.91+.09*wave)
    }
    b.i.push(m,m+1,m+2,m,m+2,m+3)
  }
  return base
}
