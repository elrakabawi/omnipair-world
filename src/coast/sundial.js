import {screenTrees} from './tree-view.js'
// A dismantled coastal observatory. Each beacon turns a third of the dial back
// into place. The answering light passes through the open centre at homecoming.
import {nearScenery} from './sightline.js'
import * as T from 'three'
import {Brush,pi,rgb,cos,sin,U} from './atelier.js'
import {heightAt as H,POINT,wayX} from './land.js'
import {aura} from './sea-magic.js'
import {grove,seeded} from './highlands.js'

export const returned={value:0}
const gilt='cd8751',ink='281e40',stone='49416b'
const amber=rgb('ff9849').multiplyScalar(1.8),sea=rgb('52ffff').multiplyScalar(1.41),sun=rgb('ffda88').multiplyScalar(1.78)
const colors=[amber,sea,sun], step=pi*2/3
const ease=t=>t*t*(3-2*t)
const clamp=t=>Math.max(0,Math.min(1,t))
const pt=(r,a,z=0)=>[r*sin(a),r*cos(a),z]
function buildArc(scene,x,y,z,index){
 const cold=new Brush(),lit=new Brush(),start=step*([0,2,1][index]-1.5),c=colors[index]
 for(let i=0;i<32;i++){
  const a=start+step*(i+.5)/32
  const knot=i%4===0
  cold.box(knot?'75618a':i%2?'49325d':'5a3d67',...pt(5.67,a),.349,.966,.49,[0,0,-a])
  for(const r of [5.14,6.21]){
   cold.line(gilt,pt(r,a-step/64),pt(r,a+step/64),.076)
   lit.line(c,pt(r,a-step/64,.29),pt(r,a+step/64,.29),.054)
  }
  cold.petal(gilt,...pt(5.6,a,.29),.098,knot?.432:.196,.088,[0,0,-a])
  if(knot){
   lit.petal(c,...pt(5.67,a,.41),.102,.38,.082,[0,0,-a])
   lit.petal(c,...pt(6.63,a),.115,.471,.098,[0,0,-a])
  }
 }
 const anchor=new T.Group();scene.add(anchor)
 cold.mesh(anchor).material=nearScenery
 const hot=lit.mesh(anchor);hot.material=nearScenery
 const a=start+step*.5
 return amount=>{
  hot.visible=amount>0
  anchor.position.set(x+.73*(1-amount)*sin(a),y+.73*(1-amount)*cos(a),z)
  anchor.rotation.z=(1-amount)*.097
  anchor.rotation.y=(index-1)*.12*(1-amount)
 }
}

export function sundial(scene) {
 const root=new T.Group();scene.add(root)
 const x=POINT.x,z=POINT.z-6,y=H(x,z),h=y+7.96
 const b=new Brush(),gardens=new Brush(),rand=seeded(992)
 const rings=[0,1,2].map(i=>buildArc(root,x,h,z,i))
 for(const r of [4.45,4.62])b.ring(gilt,x,h,z-.38,r,.052)
 for(let i=0;i<60;i++){
  const a=i*pi/30,xx=x+4.1*sin(a),v=h+4.1*cos(a)
  b.petal(i%5?gilt:'fcd097',xx,v,z-.32,.082,i%5?.147:.49,.112,[0,0,-a])
 }
 // A pearl glimpsed through an eclipse, visible from the path below.
 b.ball('302549',x,h,z-.59,1.64,1.64,.47)
 b.ring(gilt,x,h,z-.08,1.66,.068)
 b.ring('efab6e',x,h,z,.97,.05)
 const flare=new Brush()
 flare.ball('f08f55',0,0,0,1.63,1.63,.28)
 flare.ball('ffd383',0,0,.146,1.43,1.43,.21)
 flare.ball('fff3bb',0,0,.26,1.05,1.05,.126)
 for(const r of [1.22,1.49,1.76])flare.ring(gilt,0,0,.31,r,.032)
 for(let i=0;i<35;i++){
  const a=i*.132
  flare.petal('fff3b6',...pt(1.366,a,.33),.061,.023,.014,[0,0,-a])
 }
 for(let i=0;i<24;i++)flare.petal(i%2?amber:sun,...pt(2.12,i*pi/12),.079,i%2?.32:.64,.064,[0,0,-i*pi/12])
 const star=flare.mesh(root,x,h,z+.17)
 const halo=aura(root,x,h,z+.37,amber,15)
 const glints=new Brush()
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const u=x+s*(5.87+i*2.67),v=z+i*2.15+cos(i*3.9),high=8.15-i*1.53+.55*sin(i*5+s)
   // A footing on the shelf, even where a column stands over a folded cliff.
   const floor=Math.min(H(u,v)-2,y-2),base=y+.18
   const half=(base-floor)/2
   b.post('49324d',u,base-half,v,1.43,2.13,half*2+.52,8)
   for(let j=0;j<9;j++){
    const a=j*2.4,tx=u+1.14*cos(a),tz=v+sin(a),low=Math.min(H(tx,tz)-2,y-2.2),top=y+rand()*2.31
    b.rock(j%3?'433752':'6e455d',tx,(low+top)/2,tz,1.48,.56*(top-low),1.27,[.04,a,.05])
    b.petal(j%3?'87446d':'9b507b',tx,top-.48,tz,.23,.84,.28,[.13,a,.37])
   }
   b.post(stone,u,y+high/2,v,.56,.91,high,9)
   for(const j of [.63,.98,high-.68,high-.44,high]){
    b.post(j===high?gilt:ink,u,y+j,v,.864,.94,.164,9)
   }
   for(let j=0;j<7;j++){
    const a=j*2.4
    b.box(j%2?'86607e':'655074',u+.61*cos(a),y+high*(.28+.076*j),v+.61*sin(a),.29,.78,.17,[0,-a,.25])
   }
   b.post(ink,u,y+high+.54,v,.12,.87,1.028,8)
   glints.petal(i%2===0?sun:sea,u,y+high+1.44,v,.16,.67,.16)
  }
  for(let i=0;i<6;i++){
   const v=-149+i*6.7,u=wayX(v)+s*(s===1?14+i%3:9.77)
   if(H(u,v)>17)grove(gardens,u,v,.78+.44*rand(),i%2?2:3,s,rand)
  }
 }
 const tips=glints.mesh(root)
 // Worn rays flange the court. All paint hugs the local ground.
 const px=wayX(-140),pz=-140
 for(let i=0;i<81;i++){
  const a=i*2.399
  for(let j=0;j<6;j++){
   const r=3.5+j*1.04+rand()*.81,rx=px+sin(a)*r,rz=pz+cos(a)*r
   if(H(rx,rz)<26)continue
   b.petal(j%2?'73566f':'514160',rx,H(rx,rz)+.033,rz,.07+.063*rand(),.045,.44+rand()*.28,[0,a,.04])
  }
 }
 for(let i=0;i<21;i++){
  const u=-24.6+.46*sin(i*3.7),v=-113-i*.46
  b.rock(['585473','946576','ac7875'][i%3],u,H(u,v)+.065,v,.62,.2+.1*cos(i*4),.41,[.3,i*.5,.57],.095)
 }
 b.mesh(root).material=nearScenery;screenTrees(gardens.mesh(root))
 star.material=tips.material=nearScenery
 // Lanterns rise as a single batch, passing behind the dial and away from play.
 const festival=new Brush()
 for(let i=0;i<131;i++){
  const a=i*2.4,u=x+sin(a)*(8+rand()*42),v=z-7-49*rand(),q=rand()*20,k=.08+.27*rand()
  festival.post(i%3?amber:sun,u,q,v,k*.92,k,1.99*k,7)
  festival.post(ink,u,q-k,v,k,k*.72,.34*k,7)
  festival.petal(sun,u,q-k*1.6,v,.24*k,.78*k,.21*k)
 }
 const lanterns=festival.mesh(root)
 let restored=[0,0,0],lastTime=-1,age=0
 return (t,feet,chapter,lit)=>{
  root.visible=feet.z<22 && feet.x<100
  const first=lastTime<0,dt=first?0:Math.min(.12,Math.max(0,t-lastTime))
  lastTime=t
  const end=chapter>=7,wind=U.breeze.value
  if(end)age=first||!wind?12:age+dt
  else age=0
  returned.value=ease(clamp(age/2.3))
  if(!root.visible)return
  for(let i=0;i<3;i++){
   const on=end||lit>i
   restored[i]=first||!wind||!on?+on:Math.min(1,restored[i]+dt*1.44)
   rings[i](ease(restored[i]))
  }
  const power=restored[0]+restored[1]+restored[2]
  star.visible=power>.01
  star.scale.setScalar(.31*power+.095*returned.value)
  star.rotation.z=wind*(.13*t+.9*returned.value)
  halo.material.opacity=.024*power+returned.value*.067
  tips.visible=power>1.2
  lanterns.visible=end
  lanterns.position.set(1.3*sin(t*.24)*wind,y-12+Math.min(20,2.46*age)+sin(t*.51)*wind,0)
 }
}
