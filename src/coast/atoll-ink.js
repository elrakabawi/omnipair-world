// Small tools for the island painters. One indexed Brush per band of detail.
// All pigments, sun, depth haze, contact ink and wind come from the shore shader.
import {Brush,rgb,cos,sin,pi,foregroundPaint} from './atelier.js'

const pigments = new Map()
export const ink = c => {
  if (typeof c !== 'string') return c
  if (!pigments.has(c)) pigments.set(c,rgb(c))
  return pigments.get(c)
}
export const TAU = pi*2

// Wide swaths at the foot of each fold, narrowed to one broken brush tip.
export class Palette extends Brush {
  v(x,y,z,nx,ny,nz,c,wind=0,value=1){
    const {r,g,b}=ink(c), k=value
    this.c.push(r*k,g*k,b*k)
    this.p.push(x,y,z)
    this.n.push(nx,ny,nz)
    return this.f.push(wind)-1
  }
  join(a,b,n,closed=true){
    for(let i=0;i<(closed?n:n-1);i++){
      const j=(i+1)%n
      this.i.push(a+i,a+j,b+j,b+j,b+i,a+i)
    }
  }
  // Hand-thrown profiles, one line per change of pigment.
  wheel(x,y,z,profile,n=10,{scale=1,depth=1,lift=0,wind=0,yaw=0}={}){
    let prev
    for(let j=0;j<profile.length;j++){
      const [h,r,c]=profile[j], [h0,r0]=profile[Math.max(0,j-1)], [h1,r1]=profile[Math.min(profile.length-1,j+1)]
      const start=this.f.length
      for(let i=0;i<n;i++){
        const a=TAU*i/n+yaw, u=cos(a),v=sin(a)
        const bump=i%2?0:lift*r
        this.v(x+u*r*scale,y+(h+bump)*scale,z+v*r*scale*depth,
          u*(h1-h0),r0-r1,v*(h1-h0)/depth,c,wind,1-(i%3)*.047)
      }
      if(j)this.join(prev,start,n)
      prev=start
    }
  }
  // A continuous branch or wire. Radii are in the fourth component.
  reed(c,path,n=5,wind=0){
    let prev
    const [X,Y,Z]=path[0], [u,v,w]=path.at(-1)
    const horizontal=Math.abs(Y-v)<Math.hypot(X-u,Z-w)*.58
    for(let j=0;j<path.length;j++){
      const [x,y,z,r,tint=c]=path[j], [ax,ay,az]=path[Math.max(0,j-1)], [bx,by,bz]=path[Math.min(path.length-1,j+1)]
      const l=Math.hypot(bx-ax,by-ay,bz-az)||1,dx=(bx-ax)/l,dy=(by-ay)/l,dz=(bz-az)/l
      const flat=horizontal?Math.abs(dy)<.995:Math.abs(dz)>.995
      const a=flat?dz:dy,b=flat?0:-dx,d=flat?-dx:0
      const s=Math.hypot(a,b,d)||1,tx=a/s,ty=b/s,tz=d/s
      const nx=dy*tz-dz*ty,ny=dz*tx-dx*tz,nz=dx*ty-dy*tx
      const start=this.f.length
      for(let k=0;k<n;k++){
        const cs=cos(TAU*k/n),sn=sin(TAU*k/n)
        const vx=cs*tx+sn*nx,vy=cs*ty+sn*ny,vz=cs*tz+sn*nz
        this.v(x+r*vx,y+r*vy,z+r*vz,vx,vy,vz,tint,wind*j/(path.length-1),.85+.14*cs)
      }
      if(j)this.join(prev,start,n)
      prev=start
    }
  }
  // A crease of sun and a cooler underside on each hanging ribbon, petal or frond.
  vane(path,axis=[1,0,0],wind=0){
    let prev
    const [u,v,w]=axis
    for(let j=0;j<path.length;j++){
      const [x,y,z,r,c]=path[j], start=this.f.length,t=wind*j/(path.length-1)
      this.v(x-r*u,y-r*v,z-r*w,-u,.58,-w+.3,c,t,.76)
      this.v(x,y+r*.19,z,0,1,.2,c,t,1)
      this.v(x+r*u,y+r*v,z+r*w,u,.63,w+.2,c,t,.9)
      if(j)this.join(prev,start,3,false)
      prev=start
    }
  }
  // Small asymmetrical masses that read as a group, not stacked regular solids.
  dab(c,x,y,z,w,h,d,bend=.1,wind=0,n=7){
    const s=this.f.length
    for(let i=0;i<n;i++){
      const a=i*TAU/n,u=cos(a),v=sin(a),k=.9+.13*sin(i*9.4+x+z)
      this.v(x+w*u*k,y+h*(bend*u+.14*v-.16+.21*sin(3*a+x)),z+d*v*k,u,.26,v,c,wind*.6,.68+.07*u)
    }
    const t=this.v(x+w*bend,y+h,z,.12,1,-.15,c,wind)
    const b=this.v(x-w*bend,y-h*.81,z,-.16,-1,0,c,0,.45)
    for(let i=0;i<n;i++){
      const a=s+i,k=s+(i+1)%n
      this.i.push(a,k,t,a,b,k)
    }
  }
  // A stroke across a leaf mass, with one corner lifted for an uneven glint.
  fleck(c,x,y,z,w,h,d,a,wind=.1){
    const u=cos(a),v=sin(a),l=w*u,k=w*v
    const i=this.v(x-l,y-h,z-k,-u,.3,-v,c,wind*.72,.71)
    this.v(x+d*v,y+h*.59,z-d*u,v,.68,-u,c,wind)
    this.v(x+l,y+h,z+k,u,.81,v,c,wind,.89)
    this.v(x-d*v+l*.19,y-h*.34,z+d*u,-v,.73,u,c,wind*.82,.91)
    this.i.push(i,i+1,i+2,i+2,i+3,i)
  }
  finish(parent,name){
    if(!this.i.length)return
    const mesh=this.mesh(parent)
    mesh.name=name
    mesh.material=foregroundPaint
    mesh.geometry.computeBoundingSphere()
    mesh.geometry.boundingSphere.radius+=1
    return mesh
  }
}
