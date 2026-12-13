import {atollTint} from './atoll-tint.js'
import {cameraTrunk} from '../figure/camera-trees.js'
import {uplandTint} from './highlands.js'
import * as T from 'three'
import {paint,r,pick,rgb,pi,sin,cos} from './atelier.js'
import {heightAt as H,wayX as X} from './land.js'
import {noise} from '../world/noise.js'
export const shoreSolids=[]

const mobile=matchMedia('(pointer: coarse), (max-width: 700px)').matches
const colors=hex=>hex.split(' ').map(rgb)
const earth=colors('efc795 604563 7a993e a9a94b')
const greens=colors('43755e 245956 8ca84d 85a950')
const straw=colors('536c43 729746 b59752 a7a456')
const coral=colors('ff543c f93841 ff8c58 ff5343 ea304b')
const pastel=colors('fff6ba ffcf50 ba92e5')
const stem=rgb('4c8141'),pollen=rgb('ffd65d')
const russet=colors('8a2541 c63735 f9552e ff8836 ffbc52')
const jade=colors('184350 156450 388352 739839 b3b54e')

// Keep the two-metre lattice and the exact order of the shared paint RNG.
// Tile borders read the same height and derivative samples on both sides.
export function terrain(scene){
 const stride=513,heights=new Float32Array(stride*stride)
 const tint=new Uint8Array(heights.length*3)
 for(let j=0,i=0;j<stride;j++)for(let k=0;k<stride;k++,i++){
  const x=k*2-512,z=j*2-512,y=H(x,z),shade=(.82+.18*r())*255
  heights[i]=y-.04
  if(y < -3) continue
  const base=earth[y<3?0:Math.abs(H(x+1,z)-y)>.9?1:noise(x/13,z/15)>.06?2:3]
  const c=atollTint(uplandTint(base,x,z,y),x,z,y);tint[i*3]=c.r*shade;tint[i*3+1]=c.g*shade;tint[i*3+2]=c.b*shade
 }
 const tile=64,side=tile+1,count=side*side
 const indices=new Uint16Array(tile*tile*6)
 for(let row=0;row<512;row+=tile)for(let col=0;col<512;col+=tile){
  let n=0
  for(let j=0;j<tile;j++)for(let k=0;k<tile;k++){
   const i=(row+j)*stride+col+k,a=j*side+k
   if(Math.max(heights[i],heights[i+1],heights[i+stride],heights[i+stride+1]) < -1)continue
   indices[n++]=a;indices[n++]=a+side;indices[n++]=a+1
   indices[n++]=a+side;indices[n++]=a+side+1;indices[n++]=a+1
  }
  if(!n)continue
  const p=new Float32Array(count*3),c=new Uint8Array(count*3),normal=new Int8Array(count*3)
  for(let j=0,v=0;j<side;j++)for(let k=0;k<side;k++,v+=3){
   const u=col+k,w=row+j,i=w*stride+u
   p[v]=2*u-512;p[v+1]=heights[i];p[v+2]=2*w-512
   c[v]=tint[i*3];c[v+1]=tint[i*3+1];c[v+2]=tint[i*3+2]
   const dx=heights[u?i-1:i]-heights[u<512?i+1:i]
   const dz=heights[w?i-stride:i]-heights[w<512?i+stride:i]
   const scale=127/Math.sqrt(16+dx*dx+dz*dz)
   normal[v]=dx*scale;normal[v+1]=4*scale;normal[v+2]=dz*scale
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
  g.setAttribute('color',new T.BufferAttribute(c,3,true))
  g.setAttribute('flutter',new T.BufferAttribute(new Uint8Array(count),1,true))
  g.setIndex(new T.BufferAttribute(indices.slice(0,n),1))
  scene.add(new T.Mesh(g,paint))
 }
}

// Reuse the staging buffers across sections. The material is two-sided, so a
// tapered stroke can carry a painted normal without a closed volume.
class Strokes{
 constructor(){
  const capacity=3700*36
  this.p=new Float32Array(capacity*3)
  this.n=new Int8Array(capacity*3)
  this.c=new Uint8ClampedArray(capacity*3)
  this.f=new Uint8Array(capacity)
  this.indices=new Uint32Array(3700*54)
  this.count=this.used=0
 }
 point(x,y,z,nx,ny,nz,c,light,wind){
  const i=this.count++,v=i*3
  this.p[v]=x;this.p[v+1]=y;this.p[v+2]=z
  this.n[v]=127*nx;this.n[v+1]=127*ny;this.n[v+2]=127*nz
  this.c[v]=c.r*light;this.c[v+1]=c.g*light;this.c[v+2]=c.b*light
  this.f[i]=wind
 }
 tri(a,b,c){
  this.indices[this.used++]=a;this.indices[this.used++]=b;this.indices[this.used++]=c
 }
 blade(x,y,z,w,h,dx,dz,angle,c,wind){
  const a=this.count,u=cos(angle),v=sin(angle)
  this.point(x-u*w,y,z+v*w,-v*.7,.58,-u*.7,c,184,0)
  this.point(x+u*w,y,z-v*w,v*.7,.58,u*.7,c,234,0)
  this.point(x+dx,y+h,z+dz,.28,.91,-.22,c,277,wind)
  this.tri(a,a+1,a+2)
 }
 flower(x,y,z,h,c,angle){
  this.blade(x,y-.04,z,.023,h+.11,.17,0,angle*.32,stem,14)
  x+=.17;y+=h+.05
  // A cupped corolla. Share the throat between petals, with a raised
  // sunlit tip and two darker shoulders on each stroke.
  const root=this.count
  this.point(x,y,z,0,1,0,c,173,14)
  let u=cos(angle),v=sin(angle)
  for(let j=0;j<4;j++){
   const a=this.count
   this.point(x+.076*u-.061*v,y+.015,z+.076*v+.061*u,-v*.8,.54,u*.8,c,220,14)
   this.point(x+.143*u,y+.071,z+.143*v,-u*.48,.87,-v*.48,c,282,17)
   this.point(x+.076*u+.061*v,y+.022,z+.076*v-.061*u,v*.8,.54,-u*.8,c,249,14)
   this.tri(root,a,a+1);this.tri(root,a+1,a+2)
   const t=u;u=-v;v=t
  }
  const top=this.count
  this.point(x,y+.083,z,0,1,0,pollen,282,15)
  for(let j=0;j<4;j++){
   this.point(x+u*.057,y+.037,z+v*.057,u,.35,v,pollen,235,14)
   this.tri(top,top+1+j,top+1+(j+1)%4)
   const t=u;u=-v;v=t
  }
 }
 flush(scene,section){
  if(!this.count)return
  const g=new T.BufferGeometry(),size=this.count*3
  g.setAttribute('position',new T.BufferAttribute(this.p.slice(0,size),3))
  g.setAttribute('normal',new T.BufferAttribute(this.n.slice(0,size),3,true))
  g.setAttribute('color',new T.BufferAttribute(this.c.slice(0,size),3,true))
  g.setAttribute('flutter',new T.BufferAttribute(this.f.slice(0,this.count),1,true))
  const Index=this.count<65535?Uint16Array:Uint32Array
  g.setIndex(new T.BufferAttribute(new Index(this.indices.subarray(0,this.used)),1))
  const mesh=new T.Mesh(g,paint)
  mesh.userData.range=section
  scene.add(mesh)
  this.count=this.used=0
 }
}

export function garden(scene){
 const left=new Strokes(),right=new Strokes()
 for(let section=0;section<13;section++){
  for(let i=0;i<3700;i++){
   const z=309-section*10-r()*10,dx=(r()-.47)*28,x=X(z)+dx,y=H(x,z)
   if(y<5||Math.abs(dx-.64*sin(z*.32))<1+r()*.61)continue
   // Broad drifts of colour and a short quiet verge beneath the four glyphs.
   const bank=sin(x*.74-z*.32)+.67*cos(z*.71+x*.26);
   const calm=Math.abs(z-244)<7 && Math.abs(dx)<6;
   if(calm ? i%5!==0 : bank<-.63 && i%3===0)continue;
   const b=dx<0?left:right
   const bush=sin(x*1.93+z*.8)+cos(z*1.6-x*.93),k=(.121+.19*r()+.043*bush)*(calm?.45:.86+.19*bank)
   let angle=0
   for(let j=0;j<3;j++){
    const c=pick(bush>.45?greens:straw),width=.035+r()*.052,tilt=r()*.43
    angle=r()*3
    const lean=.16+r()*.66
    if(mobile&&j===2)continue
    b.blade(x+j*.055,y-.058,z,width*(mobile?1.44:1.16),k*(1.39-.34*lean)+.058,
     k*lean*cos(angle),k*(tilt-lean*sin(angle)),angle,c,25)
   }
   if(!calm && (bush+.36*bank>.65||r()<.038)){
    const h=.22+r()*.4,c=pick(bush>.2?coral:pastel)
    if(!mobile||i%3!==0)b.flower(x,y,z,h,c,angle)
   }
  }
  left.flush(scene,section);right.flush(scene,section)
 }
}
export function pine(b,x,z,k,scarlet){
 shoreSolids.push(cameraTrunk({x,y:H(x,z)+1.5,z,hx:.37*k,hy:1.9,hz:.37*k,yaw:0}))
 const palette=scarlet?russet:jade
 const y=H(x,z)-.35,at=(u,v,w)=>[x+u*k,y+v*k,z+w*k],fork=(A,B,a,d)=>b.line('513349',at(...A),at(...B),k*a,k*d)
 fork([0,0,0],[-.47,2.4,.16],.55,.35); fork([-.47,2.4,.16],[.45,4.4,0],.38,.29);fork([.45,4.4,0],[1.63,6,0],.31,.14)
 for(let i=0;i<6;i++)fork([0,1,0],[cos(i)*1.25,.06,sin(i)*1.25],.24,.072)
 for(let i=0;i<14;i++){
  const a=i*2.4,l=1.1+r()*2.48,h=3.24+i*.236,u=cos(a)*l+(h-4)*.84,w=sin(a)*l*.77
  const start=[h<4.6?-.16:.66,h-1.1,0],elbow=[u*.79,h-.7,w*.6]
  fork(start,elbow,.19,.095);fork(elbow,[u,h,w],.12,.06)
  for(let j=0;j<27;j++){
   const t=r()*pi*2,m=r()**.5,dh=.74*(1-m)+r()*.4
   b.rock(palette[Math.floor(Math.min(4,dh*4.7))],...at(u+cos(t)*m*1.48,h+dh,w+sin(t)*m),k*(.5+r()*.42),k*.32,k*.54,[0,t,.11],.072)
  }
  // Each leaf shares a painted ridge across two triangles in the existing tree batch.
  for(let j=0;j<235;j++){
   const angle=r()*pi*2,m=r()**.5,dh=1.16*(1-m)+r()*.49
   const length=k*(.057+r()*.23),tilt=r(),pitch=r()*.69-.22
   if(mobile&&j%2)continue
   const c=palette[Math.min(4,Math.floor((dh+.1)*4.1))]
   const ca=cos(angle),sa=sin(angle)
   const px=x+(u+ca*m*2.29)*k,py=y+(h+dh)*k,pz=z+(w+sa*m*1.76)*k
   const width=k*(mobile ? .139 : .098),dx=length*ca,dz=-length*sa
   const dy=length*pitch+dz*tilt*.48,wx=width*sa,wz=width*ca
   const base=b.f.length
   b.p.push(px-dx,py-dy,pz-dz,px+wx,py-width*tilt,pz+wz,px+dx,py+dy,pz+dz,px-wx,py+width*tilt,pz-wz)
   b.n.push(-ca*.48,.8,sa*.48,sa*.76,.52,ca*.76,ca*.48,.8,-sa*.48,-sa*.76,.52,-ca*.76)
   b.c.push(c.r*.8,c.g*.8,c.b*.8,c.r,c.g,c.b,c.r*1.04,c.g*1.04,c.b*1.04,c.r,c.g,c.b)
   b.f.push(.018,.064,.14,.078)
   b.i.push(base,base+1,base+2,base,base+2,base+3)
  }
 }
}
