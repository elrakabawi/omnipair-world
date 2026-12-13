import {screenTrees} from './tree-view.js'
// The twin orrery. Its beam tips with the stake, not the clock. A player can
// recognise the two opponents or four wisps from the number of hanging bells.
import * as T from 'three'
import {Brush,pi,sin,cos,rgb} from './atelier.js'
import {heightAt as H,wayX as X} from './land.js'
import {seeded,grove,rootShade} from './highlands.js'
import {aura} from './sea-magic.js'
const gold='eaac50',ink='292442',steel='3c446e',bronze='b86542',tile='216571'
const warm=rgb('ff9f2e').multiplyScalar(1.68),cool=rgb('6cfbff').multiplyScalar(1.39)
const point=(x,y,z,a,r)=>[x+sin(a)*r,y+cos(a)*r,z]
function seal(b,x,y,z,day,r){
 const c=day?warm:cool
 if(day){
  b.ball(c,x,y,z,r*.47,r*.47,r*.16)
  b.ring(gold,x,y,z,.54*r,.046*r)
  for(let i=0;i<16;i++){
   const a=pi*i/8,k=i%2?.14:.24
   b.petal(i%2?gold:c,...point(x,y,z,a,r*(.639+k*.55)),.064*r,k*r,.069*r,[0,0,-a])
  }
 }else{
  // Tapered crescent with an actual opening instead of a painted dark circle.
  for(let j=0;j<22;j++){
   const a=-.37-pi*j/22*1.39, p=t=>point(x-.21*r,y+.18*r,z,a-t*pi*1.39/22,.696*r)
   const w=n=>r*(.021+.224*sin(pi*n/22))
   b.line(c,p(0),p(1),w(j),w(j+1),8)
  }
  for(let k of [0,1])b.petal('fff8c9',x+.19*r,y+.23*r,z,.103*r,.319*r,.1*r,[0,0,k*pi/2])
 }
}
function shrine(root,day){
 const b=new Brush(),k=day?bronze:tile,col=day?warm:cool
 b.post(ink,0,.19,0,.91,1,.46,12)
 b.post(k,0,.49,0,.84,.75,.42,12)
 for(const h of [.12,.37,.73])b.post(gold,0,h,0,1-h*.19,1-h*.19,.049,12)
 for(let i=0;i<12;i++){
  const a=pi*i/6
  b.petal(i%2?k:gold,sin(a)*.78,.797,cos(a)*.78,.146,.227,.09,[.5,a,0])
 }
 b.post(col,0,.774,0,.66,.68,.039,24)
 b.mesh(root)
 const badge=new Brush()
 seal(badge,0,0,0,day,.82)
 badge.ring(gold,0,0,0,.895,.042)
 for(let side of [-1,1])badge.petal(gold,side*.999,0,0,.144,.083,.059)
 const icon=badge.mesh(root,0,1.99,0)
 const halo=aura(root,0,1.97,0,col,3.25)
 return (t,feet,chosen)=>{
  const p=root.position
  icon.rotation.y=Math.atan2(feet.x-p.x,feet.z-p.z)
  icon.position.y=2.04+.054*sin(t*1.492)
  halo.material.opacity=chosen?.44:.169
  icon.scale.setScalar(chosen?1.13:1)
 }
}

function hanging(root,day,side,offset){
 const b=new Brush(),count=day?2:4,r=day?1.05:.91
 const c=day?bronze:tile
 b.line(gold,[0,0,0],[0,-2.48,0],.035)
 b.line(ink,[-1.53,-1.94,0],[0,-.24,0],.048)
 b.line(ink,[1.53,-1.94,0],[0,-.24,0],.048)
 b.line(gold,[-1.7,-1.94,0],[1.7,-1.94,0],.1)
 for(let i=0;i<count;i++){
  let x=(i-(count-1)/2)*(day?1.49:.776),y=-2.97-.39*cos(i*2.2)
  b.line(gold,[x,-1.94,0],[x,y,0],.027)
  b.post(ink,x,y+.19,0,.08,.41*r,.44*r,8)
  b.post(c,x,y-.079,0,.287*r,.391*r,.52*r,8)
  b.post(gold,x,y-.332*r,0,.47*r,.432*r,.13,8)
  b.petal(day?warm:cool,x,y-.682,0,.153,.347,.13)
 }
 return b.mesh(root,side*offset,0,0)
}
export function equinox(scene,solids){
 const root=new T.Group(),b=new Brush(),arches=new Brush(),rand=seeded(674)
 const x=X(9),z=8,y=H(x,z)
 scene.add(root)
 // The pass remains wide enough to carry a sprint to the Sun Steps.
 for(const s of [-1,1]){
  const c=s<0?bronze:tile,limb=s<0?1:3,xx=x+s*8.8,h=H(xx,z)
  for(let i=0;i<6;i++){
   const a=pi*i/3
   b.rock(i%2?'523455':'785971',xx+cos(a)*1.22,h+.84,z+sin(a)*.99,1.3,1.72+rand(),1.43,[0,a,.11])
  }
  const foot=Math.min(h,y)-1.42
  b.post(ink,xx,(foot+y+8.26)/2,z,.643,1.25,y+8.26-foot,8)
  solids.push({x:xx,y:h+2,z,hx:.93,hy:3,hz:.93,yaw:0})
  for(let i=0;i<6;i++){
   const hh=y+2.28+i*1.19
   b.post(i%2?c:steel,xx,hh,z,1.012-.047*i,1.161-.041*i,.86,8)
   b.post(gold,xx,hh+.465,z,1.1-.053*i,1.1-.053*i,.087,8)
  }
  b.post(c,xx,y+8.92,z,.149,1.48,1.61,8)
  b.petal(gold,xx,y+10.19,z,.172,.89,.172)
  for(const back of [-1,1]){
   const v=z+back*.66
   for(let j=0;j<18;j++){
    const a=j/18,q=(w,dy)=>[x+s*8.88*cos(w*pi*.5),y+4.4+sin(w*pi*.5)*5.66+dy,v]
    b.line(c,q(a,0),q((j+1)/18,0),.37,.38,6)
    b.line(gold,q(a,-.48),q((j+1)/18,-.48),.061,.061,5)
    if(j%3===1)b.petal(gold,...q(a,.03),.191,.59,.45,[0,0,-s*a*1.1])
   }
  }
  // Canopies change from hot amber on the left to ink and teal on the right.
  for(const [u,v,k] of [[10,-5,1.23],[11,5,1.88],[13,14,1.42],[8,21,1.04],[9,-13,1.63],[7,-23,1.91],[13,-30,1.47]]){
   const tx=X(v)+s*(u+(s>0&&v>4?16:1))
   grove(arches,tx,v,k,limb,-s,rand)
  }
 }
 // The keyhole in the arch carries a movable beam and two suspended pans.
 b.ring(ink,x,y+10.35,z,1.29,.37)
 b.ring(gold,x,y+10.35,z+.36,1.29,.086)
 b.line(ink,[x,y+9,z],[x,y+12.23,z],.163)
 const lever=new Brush()
 lever.line(ink,[-6.57,0,0],[6.57,0,0],.15)
 lever.line(gold,[-6.71,.16,.007],[6.71,.16,.007],.063)
 lever.ball(gold,0,0,.18,.355,.355,.28)
 for(const d of [-1,1]){
  lever.line(gold,[d*6.53,0,0],[d*7.36,.42,0],.17,.046)
  lever.petal(d<0?warm:cool,d*6.42,0,0,.33,.29,.22)
 }
 const arm=lever.mesh(root,x,y+10.28,z+1.15)
 const pans=[hanging(arm,true,-1,5.16),hanging(arm,false,1,5.16)]
 // Common trail splits into a raised, warm sweep and a cool eastern loop.
 const outlines=[]
 for(const s of [-1,1]){
  const long=s<0,points=new Brush(),day=long?warm:cool
  for(let i=0;i<48;i++){
   const t=i/47,v=long?24-31*t:24-12*sin(t*pi*.76)
   const u=X(v)+(long?-3.78*sin(t*pi):3.8*t+17*t*t)
   for(const side of [-1,1]){
    const angle=long?.43*cos(t*pi):1.49*t,xx=u+side*1.21*cos(angle),zz=v+side*1.21*sin(angle)
    const yy=H(xx,zz)
    b.box(long?'bf6f45':'38757e',xx,yy+.016,zz,.25,.104,.646,[0,-angle,0])
    if(i%3===0)points.petal(day,xx,yy+.11,zz,.063,.074,.225,[0,-angle,0])
    if(i%4===0){
     const a=xx+side*.51,f=H(a,zz)
     for(let j=0;j<6;j++)b.petal(j%2?'3a5455':long?'de593b':'668ed2',a+.21*sin(j*2.4),f+.112,zz+.21*cos(j*2.4),.073,.254,.08,[.28,j,.52],.033)
    }
   }
  }
  outlines.push(points.mesh(root))
 }
 b.mesh(root)
 const groveMesh=screenTrees(arches.mesh(root))
 return (feet,t,wind,side)=>{
  const d=Math.hypot(feet.x-x,feet.z-z)
  root.visible=d<130
  groveMesh.visible=d<100
  if(!root.visible)return
  const want=side==='long'?.205:side==='short'?-.205:sin(t*.83)*.035*wind
  arm.rotation.z+=(want-arm.rotation.z)*(wind?.069:1)
  pans.forEach((p,i)=>{p.rotation.z=-arm.rotation.z+.048*sin(t*1.25+i)*wind})
  outlines[0].visible=side==='long'
  outlines[1].visible=side==='short'
 }
}
export function trialAltar(root,option){return shrine(root,option==='long')}
