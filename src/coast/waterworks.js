import {screenTrees} from './tree-view.js'
// The tide mill lifts water through five flumes. Two flanking sluices are the
// adjustable bounds. The open central lane stays clear even in the reverse view.
import * as T from 'three'
import {foregroundPaint,Brush,rgb,pi,sin,cos} from './atelier.js'
import {heightAt as H,wayX as X} from './land.js'
import {grove,rootShade,seeded,roadstone} from './highlands.js'
import {notches} from './riddles.js'
const stone='796680',terra='aa6351',blue='263555',ink='35304b',trim='f2af59',jade='1595ac',silver='f5dfa2'
const foam=rgb('8dffff').multiplyScalar(1.3)
function treadwheel(parent,x,y,z,r) {
 const wheel=new Brush(), frame=new Brush()
 for(const s of [-1,1]){
  for(const [k,t,c] of [[1,.143,ink],[.94,.09,terra],[1.02,.034,trim],[.27,.092,blue],[.25,.052,trim]])wheel.ring(c,0,0,s*.54,r*k,t)
  for(let i=0;i<16;i++){
   const a=pi*i/8,u=r*sin(a),v=r*cos(a)
   wheel.line(i%2?terra:'6b3542',[0,0,.54*s],[u,v,.54*s],.12,.086,6)
   wheel.petal(trim,u*.965,v*.965,s*.683,.106,.162,.066,[0,0,-a])
   if(s<0)wheel.box(i%2?'693d51':'ab5945',u*1.018,v*1.018,0,.5,.17,1.38,[0,0,-a])
  }
  for(const j of [-1,1])frame.line('533646',[x+j*2.22,y-r-2,z+s*1.18],[x,y,z+s*1.18],.25,.17)
  frame.line(trim,[x-.34,y-.36,z+s*1.18],[x+.34,y-.36,z+s*1.18],.14)
 }
 frame.line(blue,[x,y,z-1.48],[x,y,z+1.48],.34)
 frame.ball(trim,x,y,z+1.48,.39,.39,.187)
 frame.mesh(parent)
 return wheel.mesh(parent,x,y,z)
}

function pavilion(b,x,y,z,k){
 b.post('605472',x,y-1.7,z,2*k,2.8*k,4.1,8)
 for(const a of [-1,1])for(const c of [-1,1]){
  b.post('7d3843',x+a*1.49*k,y+1.7*k,z+c*1.46*k,.164*k,.212*k,3.4*k,8)
  for(let i=0;i<3;i++)b.box(trim,x+a*1.49*k,y+(2.7+.17*i)*k,z+c*1.46*k,(.48+.17*i)*k,.08*k,(.47+.14*i)*k)
 }
 for(const [h,r] of [[3.28,3.79],[5.38,2.07]]){
  for(let i=0;i<6;i++)b.post(['352c4b','0b485f','116676','15788b','266079','197782'][i],x,y+(h+.28*i)*k,z,r*(1-(i+1)*.136)*k,r*(1-i*.136)*k,.35*k,8)
  b.post(trim,x,y+(h-.15)*k,z,r*k,r*k,.097*k,8)
  for(let i=0;i<8;i++){
   const a=pi*i/4,u=sin(a)*r*k,v=cos(a)*r*k
   b.line(trim,[x+u*.58,y+(h+.76)*k,z+v*.58],[x+u*1.06,y+(h+.043)*k,z+v*1.06],.055*k)
   b.petal(trim,x+u*1.059,y+(h+.145)*k,z+v*1.059,.131*k,.24*k,.106*k,[.5,a,0])
  }
 }
 b.post(ink,x,y+5.03*k,z,.93*k,1.21*k,.91*k,8)
 b.post(trim,x,y+7.1*k,z,.015*k,.186*k,1.53*k,7)
 b.petal(trim,x,y+7.79*k,z,.205*k,.39*k,.171*k)
}
export function tideMill(scene,solids) {
 const root=new T.Group(),b=new Brush(),shrub=new Brush(),rand=seeded(17335)
 scene.add(root)
 const x=X(115),z=115,y=H(x,z)
 // Channel bridge across the escarpment behind the court.
 const wx=x+9.5,wz=z-17.5,wy=y+6.23,top=y+11.6
 const wheel=treadwheel(root,wx,wy,wz,4.89)
 for(let i=-1;i<4;i++){
  const a=x+9.5+12*i,v=wz-2.8,bottom=H(a,v)-1
  for(let j=0;j<2;j++){
   const u=a+12*j-6
   const base=Math.min(H(u,v)-1,bottom,top-5.7)
   b.box('62516a',u,(top+base)/2,v,1.65,top-base,2.7)
   for(let n=0;n<6;n++){
    const width=1.94+(n===5?.65:0)
    b.box(n===4?trim:'93625d',u,top-.48-n*1.58,v,width,.21,2.94)
   }
   if(!j&&H(u,v)>2)solids.push({x:u,y:H(u,v)+2,z:v,hx:.82,hy:3,hz:1.3,yaw:0})
  }
  for(let j=0;j<25;j++){
   const a0=pi*(j+.5)/25,xx=a+cos(a0)*5.5,h=top-6.38+sin(a0)*5.42
   b.box(j%3?'81607a':'a26c64',xx,h,v,1.31,.79,2.6,[0,0,a0])
   b.box(j%2?'e3a262':'cb9056',xx,h,v+1.38,.25,.78,.24,[0,0,a0])
  }
  b.box(ink,a,top-.33,v,12.21,1.19,2.92)
  b.box(terra,a,top+.22,v,12,.77,2.63)
  b.box(trim,a,top+.47,v+1.32,12,.098,.18)
  b.box(jade,a,top+.62,v,12.1,.105,2.21)
  for(let j=0;j<15;j++){
   const u=a-5.7+j*.8
   b.petal(j%3?'227769':'5a9052',u,top+.31,v+1.46,.52,.26+.43*rand(),.39,[.25,.7,j],.055)
   if(j%5===0)b.petal('f57458',u,top+.54,v+1.68,.323,.52,.194,[.15,.26,j*.7])
  }
 }
 pavilion(b,wx+8,top+.4,wz-2.9,1.41)
 pavilion(b,wx+32,H(wx+32,128)+1,128,1.21)
 const sheet=new Brush()
 for(let i=0;i<17;i++){
  const dx=(i-8)*.105,xx=wx+3.37+dx
  const end=H(xx,wz+1.75)
  b.line(i%3?'157f9b':'39c6b2',[xx,top+.67,wz-2.7],[xx,top+.62,wz-.15],.107)
  b.line(i%3?'188caa':'78e5d7',[xx,top+.62,wz-.15],[xx,end,wz+.049],.081,.145)
  for(let j=0;j<4;j++)sheet.petal(i%3?'b1fcff':foam,xx,top-.57-j*2.3-.86*rand(),wz+.142,.034,.14+.36*rand(),.052)
 }
 const water=sheet.mesh(root)
 for(let i=0;i<380;i++){
  const side=i%2?1:-1, a=rand()*pi-.96,u=x+side*(12.4+rand()*2.3+sin(a)*1.34),v=z-1-cos(a)*11.8+rand()*5
  const h=H(u,v),k=rand()
  if((side>0&&v>103&&v<109.4)||h<3||Math.abs(v-z+3)<2.85)continue
  shrub.rock(k<.45?'275367':k<.76?'377862':'778e42',u,h+.12,v,.61+.37*k,.34+.61*k,.82,[.13,a,.084])
  if(i%3===0)shrub.petal(i%4?'ff8861':'eaa6dc',u,h+.66+.42*k,v,.28,.34,.18,[.37,a,.42],.083)
 }
 const forestStart=shrub.f.length
 for (const [u,v,k] of [[-9,-8,1.21],[-8,4,1.06],[10,4,1.49],[15,-15,1.28],[26,8,1.16],[31,-10,1.57],[43,10,1.65],[52,-13,1.36],[15,9,1.24]])grove(shrub,x+u,z+v,k,k<1.3?1:0,-1,rand)
 b.mesh(root)
 const trees=shrub.mesh(root);trees.material=foregroundPaint
 screenTrees(trees,[[forestStart,shrub.f.length]])
 return (feet,t,wind)=>{
  root.visible=feet.z<218 && feet.z>0
  trees.visible=feet.z<187 && Math.hypot(feet.x-x,feet.z-z)<112
  if(!root.visible)return
  wheel.rotation.z=-.096*t*wind
  water.position.y=-((t*2.28*wind)%1.8)
 }
}

// Five treads behind each adjustment stone, the wet band is read from either bank.
export function cascade(b,centre){
 const {x,y,z}=centre
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const h=y+.39+i*.54,u=x+side*(8.93+i*.61),active=i+1>=notches[0]&&i+1<=notches[1]
   for(let j=-4;j<=4;j++){
    if(side===1&&(j===0||j<=-3))continue
    const v=z-3.15+j*1.74,xx=u-side*.055*j*j
    b.box(i%2?stone:'71647b',xx,h-1.53,v,.85,3.03,1.7,[0,-.049*side*j,0])
    b.box(active?'159da6':blue,xx,h+.019,v,.87,.125,1.77)
    b.box(active?'59f1e2':terra,xx-side*.447,h-.21,v,.075,.44,1.75)
    b.box(active?foam:trim,xx-side*.469,h+.044,v,.064,.047,1.75)
    if(!active || j===-4 || j===4){
     for(let n=0;n<7;n++){
      const a=n*2.4,hh=.164+.23*cos(n*j+3)
      b.petal(n%3?'365968':'899c4e',xx+.22*sin(a),h+.21,v+.68*cos(a),.094,.38+hh,.12,[.24,a,.41],.081)
      if(n%3===0)b.petal(j%2?'ffc745':'eb6489',xx+.23*sin(a),h+.59+hh,v+.62*cos(a),.094,.113,.09)
     }
    }
   }
  }
 }
 // Surround the hearth with radiating worn flagstones, leaving a calm centre.
 const rand=seeded(541)
 for(let j=0;j<7;j++){
  const n=9+j*6
  for(let i=0;i<n;i++){
   const a=2*pi*(i+(j%2)*.5)/n,r=.94+j*.741,u=x+sin(a)*r,v=z-2+cos(a)*r
   b.box(['655776','75637b','756274','675975','635574'][Math.floor(rand()*5)],u,H(u,v)+.018,v,r*6.14/n,.073,.725,[0,a,0])
  }
 }
 for(const side of [-1,1]) rootShade(b,x+side*3.5,z-3.2,1.26)
}
