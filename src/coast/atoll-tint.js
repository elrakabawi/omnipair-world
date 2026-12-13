import {Color} from 'three'
import {heightAt as H} from './land.js'
import {landsAt,ports,BRIDGE,spit} from './archipelago.js'
import {rng,noise} from '../world/noise.js'
import {rgb} from './atelier.js'

// Relative to each centre. The longer axis of the arch, valve or crescent
// faces the walk in from its actual dock. Deliberately asymmetric sightlines.
const sketches={
  reach:{seed:114,tower:[-16,-17],radius:6,height:10,stone:['503652','845359','df9155']},
  coral:{seed:376,tower:[22,13],radius:9,height:8,stone:['733349','c36656','ffb275']},
  kites:{seed:524,tower:[19,16],radius:6,height:7,stone:['583948','89564a','db9155']},
  bells:{seed:89,tower:[19,12],radius:8,height:15,stone:['302940','495370','8d97a8']},
  lagoon:{seed:151,tower:[-21,-17],radius:7,height:9,stone:['263248','306578','6aa591']}
}
function distance(a,b,x,z){
  const u=b.x-a.x,v=b.z-a.z
  const t=Math.min(1,Math.max(0,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v||1)))
  return Math.hypot(x-(a.x+t*u),z-(a.z+t*v))
}
function clearing(i,dock,tx,tz,radius){
  const route=[...i.sites,dock]
  const paths=route.map(p=>[p,i])
  for(let k=0;k<i.sites.length;k++){
    const p=i.sites[k]
    paths.push([p,i.sites[(k+1)%i.sites.length]],[dock,p])
  }
  return (x,z,extra,low=false)=>{
    if(Math.hypot(x-i.x,z-i.z)<6+extra)return false
    if(Math.hypot(x-tx,z-tz)<radius+extra+(low?0:2))return false
    for(const p of route)if(Math.hypot(x-p.x,z-p.z)<(p===dock?6:4.2)+extra)return false
    if(distance(dock,dock.water,x,z)<5.1+extra)return false
    for(const [a,b] of paths)if(distance(a,b,x,z)<(low?.95:3.4)+extra)return false
    return true
  }
}

// Painted from the harbour inwards. The gaps between clusters keep a view of
// the main silhouette from the quay and a window of sea from the far path.
const orchard={
  reach:[[23,10],[24,-15],[-9,27],[-23,18],[14,-25],[-1,27],[-30,-9],[-6,-21],[-20,4],[-13,15],[4,-20],[7,20],[18,-15],[-8,-27],[-25,-2]],
  coral:[[-35,-12],[20,-21],[16,-30],[8,25],[-24,17],[-8,-23],[-4,29],[11,-26],[14,29],[-25,24],[1,-27],[23,27],[-18,-24],[18,-14],[-26,-10],[-6,22],[-31,-17],[32,-17],[-21,-29],[-24,-19]],
  kites:[[-31,-12],[-21,-16],[24,6],[-28,17],[7,-25],[-7,-33],[10,35],[-7,29],[26,-7],[-15,23]],
  bells:[[-17,-30],[21,-19],[-11,31],[10,-29],[16,25],[25,-4],[-19,32],[-3,36],[-21,-19],[1,-33],[29,-12],[35,-19],[-19,23],[18,-28],[-6,-30],[-12,-19],[-24,21],[29,5],[20,-12],[6,22],[2,-23],[25,27],[11,-35],[6,38],[-27,-17],[-33,14]],
  lagoon:[[35,20],[-25,-2],[26,-20],[-26,22],[-21,32],[-6,-24],[19,16],[-6,21],[-15,-32],[7,-23],[21,-17],[33,-12]]
}
const plots=new WeakMap()
export function plotFor(i){
  if(plots.has(i))return plots.get(i)
  const plan=sketches[i.id],r=rng(plan.seed+8)
  const dock=ports()[i.id]??{x:BRIDGE.end,z:BRIDGE.z,water:{x:BRIDGE.start,z:BRIDGE.z}}
  const x=i.x+plan.tower[0],z=i.z+plan.tower[1]
  const open=clearing(i,dock,x,z,plan.radius),stand=[]
  for(const [u,v] of orchard[i.id]){
    const X=i.x+u,Z=i.z+v
    if(!open(X,Z,1.87)||H(X,Z)<1.36||distance(dock,{x,z},X,Z)<4.75)continue
    stand.push([X,Z,plan.height*(.59+r()*.63),Math.atan2(v,u)+r()*.53-.26])
  }
  const plot={plan,dock,x,z,open,stand}
  plots.set(i,plot)
  return plot
}

const palette={
  // shaded turf, sunlit turf, bloom, worn path, ink, cliff, sandy beach
  reach:'73403d c97430 b73728 f1b668 372441 763b51 e8a868',
  coral:'646344 b9b857 f66b5c ffcb91 58314a 994752 f7b886',
  kites:'8b6929 ebac2b fecc48 f4ce85 483348 79534c e9b471',
  bells:'1a374b 507458 915398 c29883 1c1936 413256 c1a99d',
  lagoon:'144052 35926a 75bdb5 dcd397 1a2948 25576a e3d399'
}
for(const id of Object.keys(palette))palette[id]=palette[id].split(' ').map(rgb)
const sat=t=>Math.max(0,Math.min(1,t))
const soft=(a,b,t)=>{const s=sat((t-a)/(b-a));return s*s*(3-2*s)}
const wash=new Color()
// Called once per painted vertex in meadow. Never mutate a shared earth pigment.
// Geometry and collisions stay on the world's existing height field.
export function atollTint(base,x,z,y){
  if(y<-.3 || (x>-9 && x<178))return base
  const i=landsAt(x,z)
  if(!i)return base
  const radius=Math.hypot((x-i.x)/(i.rx+(x>i.x?spit(i):0)),(z-i.z)/i.rz)
  if(radius>=1.14)return base
  const {dock,x:tx,z:tz,stand,plan}=plotFor(i)
  const [dark,light,petals,dust,ink,rock,sand]=palette[i.id]
  const broad=noise(x*.104,z*.103),chip=noise(x*.41,z*.37)
  const bloom=noise(x*.145,z*.156)
  const turf=soft(-.76,.52,broad+.47*chip)
  wash.copy(dark).lerp(light,turf).lerp(petals,soft(-.01,.64,bloom)*.67)
  const grade=Math.hypot(H(x+1,z)-H(x-1,z),H(x,z+1)-H(x,z-1))
  wash.lerp(rock,soft(1.52,3.12,grade)).lerp(sand,soft(2.94,.65,y+.29*chip))
  // Broad dry-brush fringe on the main ascent, narrower spurs and worn
  // patches around all three puzzle sites. No numbers or ordering cues.
  let road=3.18-distance(i,dock,x,z)
  for(const p of i.sites)road=Math.max(road,2.39-distance(i,p,x,z),3.49-Math.hypot(p.x-x,p.z-z))
  road=Math.max(road,4.93-Math.hypot(x-i.x,z-i.z))
  wash.lerp(dust,soft(-.66,1.82,road+.93*chip+.56*broad)*.91)
  let shade=soft(plan.radius+2,plan.radius*.44,Math.hypot(tx-x,tz-z))
  for(const [X,Z,h] of stand){
    const dx=x-X,dz=z-Z
    if(Math.abs(dx)>11 || Math.abs(dz)>10)continue
    const k=3+h*.23
    const shadow=soft(k,1.04,Math.hypot(dx-1.06,dz-.78)+chip)
    shade=Math.max(shade,shadow,.69*soft(k+2.7,1,Math.hypot(dx-3.31,dz-1.5)+broad))
  }
  wash.lerp(ink,shade*.81).multiplyScalar(1+.076*chip-.12*shade)
  return wash.lerp(base,soft(.91,1.14,radius))
}
