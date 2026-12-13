import {nearScenery,crossesCamera} from './sightline.js'
import * as T from 'three'
import {Brush,rgb,pi,sin,cos} from './atelier.js'
import {heightAt as H,wayX as X} from './land.js'
import {aura} from './sea-magic.js'
const dark='282040', stone='634e68', gilt='db8b51'
const sun=rgb('ff9e4b').multiplyScalar(1.48), ice=rgb('3af1ff').multiplyScalar(1.19)
const rad=(x,z,r,a)=>[x+r*sin(a),z+r*cos(a)]
// One source feeds every flame. The three crest designs echo the earlier sites.
function inscribe(node,root){
 const b=new Brush(),id=node.steps[0].id
 b.post(dark,0,.348,0,.64,.82,.64,14)
 for(const y of [.063,.233,.61])b.post(gilt,0,y,0,.86-.25*y,.86-.25*y,.049,16)
 b.mesh(node.root).material=nearScenery
 const stamp=new Brush()
 stamp.post(dark,0,0,0,.38,.38,.08,24)
 stamp.ring(gilt,0,.046,0,.365,.023,[pi/2,0,0])
 if(id==='beacon-swap'){
  for(const s of [-1,1]){
   stamp.line(s===1?ice:sun,[-.22*s,.071,.089*s],[.212*s,.071,.089*s],.022)
   for(const sign of [-1,1])stamp.line(s===1?ice:sun,[s*.24,.071,.089*s],[s*.12,.071,s*.089+.084*sign],.022)
  }
 } else if(id==='beacon-loan'){
  stamp.ring(ice,0,.061,-.17,.066,.019,[pi/2,0,0])
  stamp.line(ice,[0,.068,-.1],[0,.068,.212],.019)
  stamp.line(ice,[-.108,.068,-.07],[.108,.068,-.07],.019)
  for(const s of [-1,1]){
   stamp.line(ice,[0,.068,.212],[s*.197,.068,.095],.024)
   stamp.petal(ice,s*.197,.071,.08,.062,.022,.083)
  }
 } else {
  stamp.ring(sun,0,.06,0,.125,.037,[pi/2,0,0])
  for(let i=0;i<8;i++){
   const a=i*pi/4
   stamp.petal(sun,sin(a)*.22,.07,cos(a)*.22,.023,.025,.052,[0,a,0])
  }
 }
 const badge=stamp.mesh(root,...node.root.position.toArray())
 badge.position.y+=1.39
 badge.rotation.order='YXZ';badge.rotation.x=pi/2
 return badge
}
export function twilight(root,nodes){
 const b=new Brush(),reservoir=new Brush()
 const p=nodes[0].root.position,x=p.x+4.2,z=p.z,y=H(x,z)
 for(let i=0;i<42;i++){
  const t=i*2*pi/42,rx=x+sin(t)*1.37,rz=z+cos(t)*1.37
  b.box(i%4?stone:gilt,rx,H(rx,rz)+.055,rz,.196,.152,.29,[0,t,0])
 }
 b.post(dark,x,y+.041,z,1.29,1.24,.071,42)
 for(let i=0;i<4;i++)b.ring(gilt,x,y+.095,z,.39+i*.252,.008,[pi/2,0,0])
 reservoir.post(ice,0,0,0,1.19,1.18,.035,40)
 for(let i=0;i<12;i++){
   const a=i*2.4
   reservoir.petal('ddd6bd',.94*cos(a),.029,.96*sin(a),.019,.009,.184,[0,-a,0])
 }
 const heart=reservoir.mesh(root,x,y+.12,z)
 const channels=nodes.map((node,j)=>{
   const {x:tx,z:tz,y:ty}=node.root.position
   const stream=new Brush(),drops=[]
   for(let side of [-1,1]){
    const point=t=>{
     const dx=tx-x,dz=tz-z,u=.24+.51*t
     const a=x+dx*u+dz*.055*side*sin(u*pi),c=z+dz*u-dx*.055*side*sin(u*pi)
     return [a,H(a,c)+.095,c]
    }
    for(let i=0;i<15;i++){
     const start=point(i/15),end=point((i+1)/15)
     b.line(dark,start,end,.094)
     start[1]+=.049;end[1]+=.049
     stream.line(j===0?sun:ice,start,end,.055)
    }
    const gleam=new Brush().ball('fffce4',0,0,0,.081,.057,.088).mesh(root)
    drops.push({point,gleam})
   }
   const flow=stream.mesh(root),badge=inscribe(node,root)
   const glow=aura(root,tx,ty+1.56,tz,j===1?ice:sun,3.3)
   return {id:node.steps[0].id,flow,badge,drops,glow}
 })
 // Feathered banks outside the fighting ground, and a broken path ending in the dial.
 for(let i=0;i<125;i++){
  const v=z+10+i*.59,u=X(v)+sin(v*.33)*.36
  for(let j=-2;j<=2;j++){
   if(sin(i*441.21+j*13)>.542)continue
   const a=u+.575*j+.126*cos(i+j),c=v+.068*sin(i*.9)
   b.box(i%4?'675371':'755a6c',a,H(a,c)-.037,c,.529,.122,.58,[0,.12*sin(i),0])
  }
 }
 for(const s of [-1,1])for(let i=0;i<34;i++){
  const v=z-15+i*1.65,u=X(v)+s*(10.3+2.3*sin(i*.67)+cos(i*4.27)),k=.62+.47*sin(i*6.76)
  const h=H(u,v)
  b.rock(i%3?'5b4165':'473b5a',u,h-.15,v,1.2*k,.83*k,k,[0,i,.22])
  for(let j=0;j<18;j++){
   const a=2.4*j,dx=.94*k*sin(a),dz=cos(a)*k*1.13,q=H(u+dx,v+dz)
   b.petal(j%3?'ac455a':'693872',u+dx,q+k*.48,v+dz,.114*k,k*(.56+.39*cos(i+j)),.096*k,[.44,a,.5],.035)
   if(j%4===1)b.petal(j%3?sun:ice,u+dx,q+.68*k,v+dz,.053,.102,.068,[.25,a,.4],.05)
  }
 }
 b.mesh(root)
 return (story,feet,t,eye)=>{
   const ended=story.state.stage===7,count=ended?3:channels.filter(ch=>story.done(ch.id)).length
   heart.visible=count>0
   heart.scale.setScalar(.51+count*.154+.024*sin(t*2))
   heart.rotation.y=t*.19
   channels.forEach(({id,flow,badge,glow,drops},i)=>{
    const on=ended||story.done(id)
    const pos=badge.position
    badge.rotation.y=Math.atan2(feet.x-pos.x,feet.z-pos.z)
    // Lower the reverse face as a player steps between the two posts.
    const gap=Math.hypot(feet.x-pos.x,feet.z-pos.z)
    badge.scale.setScalar(T.MathUtils.smoothstep(gap,.77,1.92))
    badge.visible=!on && gap>.82
    flow.visible=on
    glow.visible=on&&!crossesCamera(pos,feet,eye,1.25)
    glow.material.opacity=on?.47*T.MathUtils.smoothstep(gap,1,3):0
    for(const {gleam,point} of drops){
     gleam.visible=on
     if(on)gleam.position.fromArray(point(i===0?1-(t*.49)%1:(t*.49)%1))
    }
   })
 }
}
