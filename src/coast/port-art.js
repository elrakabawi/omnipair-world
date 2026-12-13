import {Group} from 'three'
import {BRIDGE,islands,ports} from './archipelago.js'
import {START,heightAt as H,wayX} from './land.js'
import {sin,cos,pi} from './atelier.js'
import {brass,bronze,cord,face,flag,ink,lathe,layers,linen,navy,oak,planks,teal,vermilion,weave,wheat} from './port-craft.js'
import {pennon,sigil,wraps,beacon} from './port-signs.js'
import {bridgeArt} from './port-bridge.js'

// Twin traces of boots and cart wheels. Each drag of the brush has its own
// slope, broken edge and flecks of gravel. No new texture or blended sheet.
function track(b,start,end,z,local) {
  const offset=local?.x||0,back=local?.z||0,r=local?.dir||1
  const mix=['b77d4a','d5a761','e5b877','ba874e','dab376','c59b5e']
  const length=Math.abs(end-start),dir=Math.sign(end-start)
  for(let i=0;i<length*7;i++){
    const x=start+dir*(i+weave(i))/7
    const w=.53+.18*sin(x*.41)
    const side=i%2?1:-1, v=z+.47*sin(.21*x)+side*(w+.67*(weave(3*i)-.5))
    const k=weave(i+2)*.46+.24, d=.04+.22*weave(i-2)
    const h=H(x,v)
    if(h<.4)continue
    const gx=(H(x+.5,v)-H(x-.5,v)),gz=(H(x,v+.5)-H(x,v-.5))
    const point=(a,j)=>[r*(x-offset+k*a),h+.004+.027*weave(i*9)+gx*k*a+gz*d*j,r*(v-back+d*j)]
    face(b,mix[Math.floor(5.999*weave(i*7))],point(-1,-.36),point(-.68,1),point(1,.28),point(.78,-.78),[-gx*r,1,-gz*r])
    if(i%3===1)b.petal(i%5?'ebc587':'a36b48',r*(x-offset),h+.012,r*(v-back),.151,.045,.077,[0,x,0])
  }
}

function roads(scene,quays){
  const root=new Group()
  root.name='Harbour trails'
  scene.add(root)
  const parts=layers(root), b=parts.wood
  const west=BRIDGE.z
  track(b,wayX(west),BRIDGE.start,west)
  track(b,BRIDGE.end,-55,west)
  track(b,START.x+1,quays.home.x,START.z)
  const mark=(x,z,kind,c,d,size,junction)=>pennon(parts,x,H(x,z),z,kind,c,d,size,junction)
  mark(wayX(west)-3.72,west-2.74,'reach',vermilion,-1,4.18,true)
  mark(BRIDGE.end-5,west-2.72,'estate',teal,1,3.82)
  mark(START.x+3.73,START.z-1.86,'home',teal,1,3.81,true)
  for(const [x,side] of [[60,-1],[76,1],[93,-1],[116,1],[131,-1]]){
    mark(x,START.z+side*2.51,side===1?'estate':'home',side===1?vermilion:teal,-side,3.62)
  }
  return {root,fine:parts.finish('Harbour trails'),x:(quays.home.x-55)/2,z:289,radius:(quays.home.x+55)/2}
}

// A leaning lamp crane with an outrigged pulley, a ribbon of local colour
// above the crosspiece and a coiled downhaul. Clear the centre of the slip.
function derrick({rig:b,detail:p},x,y,z,c){
  const head=[x+1.16,y+4.25,z],foot=[x,y-.16,z]
  lathe(b,x,y,z,[[-.93,.29],[.02,.216,ink],[.17,.25,brass],[.58,.203,navy],
    [.64,.216,bronze],[3.51,.113,oak],[3.68,.146,brass],[4.71,.106,navy],
    [4.76,.142,brass],[5.22,.07,c],[5.51,0,wheat]])
  b.line(oak,[x-.72,y+3.63,z],head,.111,.091)
  b.line(oak,[x,y+2.79,z],[x+.86,y+4.14,z],.09,.064,6)
  b.line(ink,foot,[x-.97,y-.49,z],.169,.129,6)
  b.line(brass,[x,y+4.74,z],head,.029,.029,4)
  flag(b,x,y+4.63,z,-1,c,1.36)
  flag(b,x,y+3.53,z,-1,linen,.79)
  for(const v of [.75,3.33,3.85])wraps(p,x,y+v,z,.224-v*.023)
  b.rock(brass,head[0],head[1],z,.168,.142,.133)
  b.line(ink,head,[head[0],y+3.76,z],.026,.021,4)
  beacon(b,head[0],y+2.61,z,1.3)
  cord(p,t=>[x-.62*t,y+3.74-3.12*t-.27*sin(pi*t),z+.075],9,.022)
}

// Short shore-side slips descend with the actual ground beneath the feet.
// Stop at wading depth and leave clear water for each skiff to turn.
function landing(scene,p){
  const {x,z,dir,id}=p
  const island=islands.find(i=>i.id===id)
  const c=island?.accent.slice(1) || (id==='summer'?vermilion:id==='bank'?'996caa':teal)
  const root=new Group()
  root.name='Harbour '+id
  root.position.set(x,0,z);root.rotation.y=dir<0?pi:0
  scene.add(root)
  const parts=layers(root),{wood:b,rig:r,detail:f}=parts
  const height=(u,v=0)=>H(x+dir*u,z+dir*v)+.024
  let length=2
  while(length<Math.abs(p.water.x-x)-3.2 && height(length)>.48)length+=.26
  const half=1.91
  planks(parts,length,half,height)
  for(const s of [-1,1]){
    const v=half*s
    b.line(ink,[0,height(0)-.22,v],[length,height(length)-.22,v],.162,.176,6)
    for(const u of [.29,length-.29]){
      const y=height(u),end=u>1
      lathe(r,u,y,v,[[-1.16,.156],[.15,.15,oak],[.26,.17,brass],[.71,.134,navy],
        [.79,.186,bronze],[.84,.183,wheat],[.89,.118,c],[.935,0,brass]])
      wraps(f,u,y+.38,v,.165,4)
      if(end)beacon(r,u,y+.914,v,.9)
      else sigil(r,u,y+.79,v,s===1?'estate':id,.79,s===1?'57304a':navy,.18)
    }
    cord(r,t=>{
      const u=.29+t*(length-.58)
      return [u,height(u)+.625-.276*sin(pi*t),v+s*.087*sin(pi*t)]
    },10,.045)
  }
  const u=length-.78,v=half-.51
  cord(f,t=>{
    const a=t*6*pi,dx=(.14+t*.212)*cos(a)
    return [u+dx,height(u+dx)+.049,v+(.14+t*.212)*sin(a)]
  },35,.034,'e4ad68')
  derrick(parts,1.7,height(1.7,-2.5),-2.5,c)
  pennon(parts,-.68,height(-.68,2.49),2.49,id,c,1,4.44)
  // The outbound boat stamp and the inland crest are different silhouettes.
  const inland=island?Math.abs(x-island.x)-13:id==='home'?0:id==='summer'?22:41
  if(inland>0){
    const far=-inland,at=far*.7
    pennon(parts,at,height(at,-2.42),-2.42,'home',teal,1,3.78)
    // Read ground in world coordinates and paint into the same local batch.
    track(b,x+dir*far,x,z,p)
  }
  return {root,fine:parts.finish(p.name),x,z,radius:inland}
}

export function portArt(scene){
  const quays=ports()
  const bridge=bridgeArt(scene,BRIDGE)
  const clusters=[bridge,roads(scene,quays),...Object.values(quays).map(p=>landing(scene,p))]
  const close=matchMedia('(pointer: coarse), (max-width: 700px)').matches?20:34
  // Shared paint shader owns clock and reduced-motion breeze. No per-flag
  // animation callbacks or frame allocations, even on the longest crossing.
  return (_t,feet)=>{
    const y=BRIDGE.deck(feet.x)
    bridge.foot.set(feet.x,y,feet.z,Math.max(0,feet.y-y-.095))
    for(const a of clusters){
      const d=(feet.x-a.x)**2+(feet.z-a.z)**2
      a.root.visible=d<(195+a.radius)**2
      a.fine.visible=d<(close+a.radius)**2
    }
  }
}
