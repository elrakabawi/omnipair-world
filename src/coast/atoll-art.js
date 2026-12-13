import {screenTrees} from './tree-view.js'
import {tidePools} from './stone-pools.js'
import {Group} from 'three'
import {U,cos,sin} from './atelier.js'
import {heightAt as H} from './land.js'
import {islands} from './archipelago.js'
import {rng} from '../world/noise.js'
import {Palette,TAU} from './atoll-ink.js'
import {landmark} from './atoll-towers.js'
import {tree,border} from './atoll-grove.js'
import {plotFor} from './atoll-tint.js'

function tideGarden({i,r,near:b},open,stone){
  // Walk back in to the waterline. Low only, well away from any mooring.
  for(let j=0;j<45;j++){
    const a=TAU*(j+r())/45,u=cos(a)*i.rx,v=sin(a)*i.rz
    let d=1.24
    while(d>.78&&H(i.x+u*d,i.z+v*d)<.04)d-=.016
    let x=i.x+u*d,z=i.z+v*d
    if(!open(x,z,3.8))continue
    if(i.id==='lagoon'&&j%3!==0){
      for(let k=0;k<5;k++){
        const X=x+cos(a)*(2+r()*3)+r()*1.8,Z=z+sin(a)*(2+r()*3)+r()*1.8
        if(H(X,Z)>-.05)continue
        const w=.39+r()*.57
        b.dab('246e62',X,.109,Z,w,.05,w*.83,.04,0,8)
        if(k===2)for(let l=0;l<8;l++){
          const c=cos(l*.785),s=sin(l*.785),h=l%2?.74:.43
          b.vane([[X,.13,Z,.09,'803459'],[X+c*.29,.39,Z+s*.29,.22,'f48dab'],[X+c*.51,.17+h,Z+s*.51,0,'ffefcd']],[-s,0,c],.042)
        }
      }
      continue
    }
    if(j%3===1)continue
    const y=H(x,z),w=(.67+r()**2*2)*(i.id==='reach'?1.4:1)
    if(y>1.9)continue
    for(let l=0;l<4;l++){
      const X=x+(r()-.5)*3*w,Z=z+(r()-.5)*2.1*w,s=w*(1-.17*l)
      const Y=H(X,Z)
      if(Y<-.85||Y>3.5||!open(X,Z,s))continue
      b.dab(stone[0],X,Y-.31*s,Z,s*1.45,s*1.22,s,.12,0,8)
      b.dab(stone[1],X+s*.07,Y+.13*s,Z+s*.19,s*1.32,s*.91,s*.94,.13,0,8)
      b.dab(stone[2],X+s*.18,Y+.84*s,Z+s*.21,s*.83,.21*s,s*.46,.17,0,6)
    }
  }
}
function place(scene,i){
  const {plan,x,z,dock,open,stand}=plotFor(i),r=rng(plan.seed)
  const ctx={i,r,far:new Palette(),near:new Palette(),motion:new Palette()}
  const turn=Math.atan2(dock.z-z,dock.x-x)
  const move=landmark(ctx,x,H(x,z),z,turn)
  const farStart=ctx.far.f.length,nearStart=ctx.near.f.length
  for(const [X,Z,h,angle] of stand)tree(ctx,X,Z,h,angle)
  const nearEnd=ctx.near.f.length
  tideGarden(ctx,open,plan.stone)
  tidePools(i,ctx.near)
  const root=new Group()
  root.name='Atoll-'+i.id
  root.userData.landmark=[x,H(x,z),z]
  root.userData.stand=stand
  scene.add(root)
  screenTrees(ctx.far.finish(root,'Skyline'),[[farStart,ctx.far.f.length]])
  const detail=screenTrees(ctx.near.finish(root,'Detail'),[[nearStart,nearEnd]])
  const moving=ctx.motion.finish(root,'Air')
  const turf=border(root,i,rng(plan.seed+38),open)
  return (time,feet)=>{
    const d2=(i.x-feet.x)**2+(i.z-feet.z)**2
    root.visible=d2<385**2
    if(!root.visible)return
    detail.visible=d2<168**2
    turf.visible=d2<88**2
    const t=time*U.breeze.value
    if(move)move(moving,t)
    else{
      moving.position.y=.46*sin(t*.84)
      moving.position.x=.33*sin(t*.59)
    }
  }
}

export function islandArt(scene){
  const landscapes=islands.map(i=>place(scene,i))
  return (time,feet)=>{for(const update of landscapes)update(time,feet)}
}
