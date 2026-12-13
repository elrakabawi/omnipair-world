// Bearings are in world metres. +x is east, -z north. A port is a place on
// the actual height field, never a second set of coordinates in the UI.
import {landing, heightAt} from './land.js'
import {noise} from '../world/noise.js'

export const BRIDGE={start:23,end:-36,z:277,half:2.5,deck:()=>21.12}
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const land=(id,name,x,z,rx,rz,high,accent,angle,sites)=>({
  id,name,x,z,rx,rz,high,accent,angle,
  sites:sites.map(([dx,dz])=>({x:x+dx,z:z+dz}))
})
export const islands=[
  land('reach','Lantern Reach',-63,277,40,36,21,'#cf5532',.4,[[-6,-12],[-12,8],[8,11]]),
  land('coral','Coral Court',240,298,44,41,6,'#cd4454',1.1,[[-7,-11],[13,0],[-5,12]]),
  land('kites','Kiteholm',365,250,49,44,14,'#cf791e',2,[[-8,-10],[11,-5],[2,12]]),
  land('bells','Bellweather',374,100,48,47,10,'#76608f',-1.1,[[-8,-12],[1,-16],[11,-10]]),
  land('lagoon','Mirror Cay',250,12,49,44,5,'#087980',3,[[-12,-7],[0,11],[12,-6]])
]
// Off-axis: each riddle stays on the firm central causeway.
export const shoals={
 lagoon:[[-7,5,5.1,3.1,4.78],[7.9,5.2,4.9,3.15,4.77],[1,-8.6,7.1,3.3,4.75]],
 coral:[[-1,-6,3.7,2.52,5.84],[-1,6.3,3.8,2.2,5.84],[8.4,7.44,3.95,2.6,5.75]]
}
// Outlying spits extend the survey envelope east of the usual shoreline.
// A sea traveller still needs to land before an island enters the log.
export const spit=i=>i.id==='kites'?33:i.id==='coral'?12:0
const close=(i,x,z)=>x>i.x-i.rx*1.4 && x<i.x+i.rx*1.4+spit(i) && Math.abs(z-i.z)<i.rz*1.4
export function landsAt(x,z){
  for(const i of islands)if(close(i,x,z)&&Math.hypot((x-i.x)/(i.rx+(x>i.x?spit(i):0)),(z-i.z)/i.rz)<1.29)return i
  return null
}

// Carve the actual terrain, including below the tide line. Keep the inner
// terrace, paths to the riddles, piers and landmark foundations unchanged.
function coastline(i,x,z,d,r){
  if(r<.4)return d
  const grain=noise((x+i.x)*.135,(z+i.z)*.135)*.045
  const bay=(u,v,w,h)=>Math.hypot((x-u)/w,(z-v)/h)
  const sea=q=>1.05+(1-q)*.48+grain
  const tip=q=>.56+q*.5+grain
  let shape=d
  if(i.id==='lagoon'){
    // A jade horseshoe with a west-facing mouth. The headlands fold
    // toward one another, enclosing a shallow, lily-strewn lagoon.
    shape=Math.min(d,tip(bay(-31,27,23,11)),tip(bay(-34,-19,22,14)))
    shape=Math.max(shape,sea(bay(-33,6,18.5,14.5)),sea(bay(-51,7,19,7.5)))
    shape+=.18*step(16,41,x)*step(4,23,Math.abs(z))
  }else if(i.id==='bells'){
    // Three oblique slate ridges descend into long, narrow sounds.
    const a=x+.42*z
    shape=Math.max(d,sea(Math.hypot((a-40)/23,(z+11)/7.7)),
      sea(Math.hypot((a-45)/14,(z-13)/6.6)),
      sea(Math.hypot((a+9)/7.2,(z-39)/21)),
      sea(Math.hypot((a+29)/6.4,(z-30)/18)))
    shape+=.15*step(19,43,-z)*step(0,24,-x)
  }else if(i.id==='kites'){
    // A bent, tapering sandspit running with the wind.
    const u=step(2,79,x), centre=10*u+19*u*u-3*Math.sin(u*4)
    const wing=(Math.abs(z-centre)/(32-26*u)+Math.max(0,x-71)/8)
    const drift=.49+.52*wing+grain
    shape=Math.max(d+.36*step(7,44,Math.abs(z))+.12*step(0,39,-z),.01)
    if(x>2)shape+=step(2,30,x)*(drift-shape)
    if(x>26)shape+=.2*step(26,60,x)
    shape=Math.min(shape,tip(bay(-10,-30,17,12)))
  }else if(i.id==='coral'){
    // Broad tidal fans, split by long channels between sandstone ribs.
    shape=Math.min(d,tip(bay(36,-18,19,8)),tip(bay(39,9,18,10)),tip(bay(1,36,8,13)))
    shape=Math.max(shape,sea(bay(40,-4,20,8)),sea(bay(34,25,19,7)),
        sea(bay(14,37,6,17)),sea(bay(-13,39,6.2,20)),sea(bay(-1,-39,10,17)))
  }else{
    // A high western headland, notched on either side of the temple.
    shape=Math.max(d,sea(bay(-33,11,15,7)),sea(bay(4,-32,9,13)))
    shape+=.12*step(10,29,z)
  }
  const pier=(i.id==='reach'||i.id==='lagoon'?x:-x)>0
  const mask=step(.41,.64,r)*(pier?step(5,17,Math.abs(z)):1)
  return d+(shape-d)*mask
}

// Erode lobes and coves out of an uneven plateau. Protect the three puzzle
// clearings, western paths and landing gradients even at the lowest quality.
export function islandHeight(x,z,h,out){
  if(x>39 && x<182 && Math.abs(z-300)<23){
    const path=step(22,6,Math.abs(z-300))*step(39,66,x)*step(182,166,x)
    const ramp=1.1+(149-x)*.312 + .38*Math.sin((x-149)*.132)
    h+=path*(ramp-h)
  }
  if(x>270 && x<325 && Math.abs(z-150)<18){
    const grade=step(270,284,x)*step(18,5,Math.abs(z-150))*step(325,314,x)
    h+=grade*(1.2+.322*(305-x)-h)
  }
  if(x>70 && x<190 && Math.abs(z-76)<23){
    const ramp=step(70,105,x)*step(23,7,Math.abs(z-76))*step(190,166,x)
    h+=ramp*(1.25+.39*(153-x)-h)
  }
  if(x<29 && x>11 && Math.abs(z-277)<11){
    const mask=step(11,21,x)*step(29,26,x)*step(11,3.9,Math.abs(z-277))
    h+=(21.085-h)*mask
  }
  if(x<0 || (x>166 && z>-60 && z<371)){
    for(const i of islands){
      if(!close(i,x,z))continue
      const dx=x-i.x,dz=z-i.z,u=dx/i.rx,v=dz/i.rz
      const r=Math.hypot(u,v),a=Math.atan2(v,u)+i.angle
      const ridge=.085*Math.sin(3*a)+.065*Math.cos(5*a-1)+.12*noise(x/13, z/12)
      const d=coastline(i,dx,dz,r-step(.45,1,r)*ridge,r)
      const cliff=i.id==='reach', shoulders=step(.25,.74,r)
      let y=-3.9+5.4*step(1.2,.92,d)+(i.high-1.5)*step(cliff?1.02:.97,cliff?.69:.34,d)
      y+=step(1,.54,d)*((.45+1.8*shoulders)*noise(x/10,z/11)+shoulders*(2+2*Math.cos(3*a)))
      if(cliff){
        const t=step(6,21,dx)*step(43,30,dx)*step(13,4,Math.abs(dz))
        y+=t*(21.085-y)
      }else{
        const dir=i.id==='lagoon'?1:-1, along=dx*dir
        const path=step(5,22,along)*step(20,5,Math.abs(dz))*step(1.38,1.18,r)
        const slope=(i.high-1.23)/(i.rx-6)
        const ramp=1.23+slope*(i.rx-2-along)
        y+=path*(ramp-y)
      }
      if(r<.57 && shoals[i.id]){
        for(const [cx,cz,w,l,level] of shoals[i.id]){
          const distance=Math.hypot((dx-cx)/w,(dz-cz)/l)
          if(distance<1.6)y+=(level-y)*step(1.6,1.04,distance)
        }
      }
      if(y>h) { h=y;out[1]=0 }
    }
  }
  return h
}
let quays, courses
export function ports(){
  if(quays)return quays
  const spot=(id,name,x,z,dir,land=id)=>{
    const p=landing(x,z,dir,3)
    while(heightAt(p.water.x,z)>-.48 && Math.abs(p.water.x-p.x)<20)p.water.x+=dir
    return [id,{id,name,...p,land,dir}]
  }
  quays=Object.fromEntries([spot('home','Tern Quay',96,300,1,'shore'),
    ...islands.slice(1).map(i=>spot(i.id,i.name,i.x,i.z,i.id==='lagoon'?1:-1)),
    spot('summer','Summer Sound',263,150,1,'isle'),spot('bank','Millhaven',92,76,1,'terraces')])
  return quays
}
export function lanes(){
  if(courses)return courses
  const p=ports()
  // Rounded changes of tack. All travellers, chart lines and reveal samples
  // use the very same centreline; no straight chord through an island.
  function leg(a,b,via=[],unlock=0){
    const knots=[p[a].water,...via.map(([x,z])=>({x,z})),p[b].water]
    const points=[knots[0]]
    for(let i=1;i<knots.length-1;i++){
      const q=knots[i], bend=k=>{const d=k.x-q.x,e=k.z-q.z,f=Math.min(.39,17/Math.hypot(d,e));return {x:q.x+d*f,z:q.z+e*f}}
      const l=bend(knots[i-1]),r=bend(knots[i+1])
      for(let j=0;j<=12;j++){
        const t=j/12,u=1-t
        points.push({x:u*u*l.x+2*t*u*q.x+t*t*r.x,z:u*u*l.z+2*t*u*q.z+t*t*r.z})
      }
    }
    points.push(knots.at(-1))
    return {id:a+'-'+b,a,b,points,unlock}
  }
  courses=[leg('home','coral'),leg('home','kites',[[180,355],[272,362],[309,319],[309,262]]),
    leg('coral','kites',[[174,288],[181,236],[243,220],[296,236]]),
    leg('kites','bells',[[313,210],[317,153],[315,122]]),
    leg('bells','lagoon',[[310,79],[312,42]]),
    leg('lagoon','coral',[[311,54],[309,100],[320,194],[262,213],[182,221],[177,284]]),
    leg('summer','bells',[[315,122]],4),leg('summer','kites',[[310,202]],4),
    leg('bank','lagoon',[[184,78],[184,-76],[301,-76],[311,-4]],4)]
  return courses
}
export function track(points){
  let length=0
  const path=points.map((p,i)=>{
    if(i)length+=Math.hypot(p.x-points[i-1].x,p.z-points[i-1].z)
    return {...p,d:length}
  })
  function sample(t){
    const d=Math.max(0,Math.min(1,t))*length
    let i=1
    while(i<path.length-1 && path[i].d<d)i++
    const l=path[i-1],r=path[i],k=(d-l.d)/Math.max(.001,r.d-l.d)
    return {x:l.x+k*(r.x-l.x),z:l.z+k*(r.z-l.z),yaw:Math.atan2(r.x-l.x,r.z-l.z)}
  }
  return {length,sample}
}
