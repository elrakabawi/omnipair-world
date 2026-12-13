import {screenTrees} from './tree-view.js'
// The northbound road. Colour the actual heightfield, preserving both its collision
// and the shared random sequence used for the opening. Baked into the vertex buffers.
import {wayX as X,heightAt as H} from './land.js'
import {Brush,pi,cos,sin,rgb} from './atelier.js'
import {noise} from '../world/noise.js'
import {veil} from './sightline.js'
const mix=(a,b,t)=>a+(b-a)*t
const sat=t=>Math.min(1,Math.max(0,t))
const fade=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
const swatches='315659 829549 638c67 967048 443763 794866 cc9964 446c75 3b3452 4f4466 674762 563c60 b79164'.split(' ').map(rgb)
const blot=rgb('ffffff')
export const towpath=x=>111-5*fade(34,145,x)+2.6*sin((x-36)*.059)
export function uplandTint(original,x,z,y){
 if(z>155||x>171||y<2.2)return original
 const off=x-X(z),u=Math.abs(off),s=noise(x*.26,z*.22),coarse=noise(x*.063,z*.067)
 const fork=fade(93,39,z),last=fade(-36,-111,z)
 const autumn=fade(130,57,z)
 const [fir,leaf,jade,ochre,ink,heather,sand,moss,slate,ash,wine,rose,honey]=swatches
 const road=Math.min(u, x>28?Math.abs(z-towpath(x)):1e3)
 const line=fade(3.5,1.1,road+.53*s)*fade(145,129,z)
 const stain=sat(.58+coarse*.61+s*.23)
 blot.copy(fir).lerp(leaf,stain).lerp(jade,.26+.11*s)
 blot.lerp(ochre,autumn*.56).lerp(off>0?moss:heather,fork*(.28+.18*coarse))
 blot.lerp(slate,last*.86).lerp(wine,last*.45*stain)
 blot.lerp(last>.5?ash:sand,line*.68)
 const court=Math.hypot(off,(z-113)*.94),balance=Math.hypot(off,z-15)
 if(court<13)blot.lerp(court>7?fir:moss,.65*fade(13,6,court))
 if(balance<20)blot.lerp(off>0?ink:rose,.85*fade(20,6,balance))
 if(z< -117)blot.lerp(ink,.49*fade(-117,-134,z))
 // Broken shadow bands under the raised spillway, cliff groves and the orchard.
 const ridge=.75+.26*sin(x*.245+z*.097+coarse)+.11*s
 const shade=sat(Math.max(fade(4,10,u)*.88,fade(97,108,z)*fade(128,119,z)*fade(0,6,off)))*sat(1-ridge)
 blot.multiplyScalar((1-.62*shade)*(.91+.08*s+.06*coarse))
 return blot.lerp(original,1-fade(155,132,z)*fade(2.2,6,y)*fade(171,136,x))
}

export function seeded(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function roadstone(b,x,z,width,length,a,c,y=.031){
 // follow both components of the terrain slope
 const h=H(x,z),dx=(H(x+.36,z)-H(x-.36,z))/.72,dz=(H(x,z+.36)-H(x,z-.36))/.72
 b.box(c,x,h+y,z,width,.069,length,[-Math.atan(dz),a,Math.atan(dx),'XZY'])
}
export function rootShade(b,x,z,r){
 for(let i=0;i<5;i++){
  const t=i*2.4,dx=x+cos(t)*r*.31,dz=z+sin(t)*r*.19
  b.rock(i%2?'37334f':'42384a',dx,H(dx,dz)+.021,dz,r*.89,.045,r*.47,[0,t,.016])
 }
}
const colours=[
 ['17334a','1c5256','307261','5ea566','acc34a'],
 ['542946','943542','c34035','ef6534','ffb746'],
 ['3b315b','684277','a34872','f57874','ffb381'],
 ['193045','164558','24767a','44bcb0','98dfbd']
]
// Open, wind bent crowns with broken paint at the lit edges. One mesh per grove.
export function grove(b,x,z,k,style,lean,rand){
 const y=H(x,z)
 if(y<3)return
 rootShade(b,x,z,k*1.35)
 const inks=colours[style]
 const limbs=[[x,y-.4,z],[x+lean*.22*k,y+1.48*k,z],[x-lean*.17*k,y+2.83*k,z+.31*k],[x+lean*.84*k,y+4.16*k,z+.15*k]]
 for(let i=0;i<3;i++){
  const p=limbs[i],q=limbs[i+1]
  b.line('42283b',p,q,(.36-.086*i)*k,(.29-.08*i)*k,7)
  b.line('855052',[p[0]-.13*k,p[1],p[2]+.13*k],[q[0]-.12*k,q[1],q[2]+.13*k],.055*k,.025*k,4)
 }
 for(let j=0;j<7;j++){
  const a=j*2.4,rad=k*(.78+rand()*1.3)
  const xx=x+lean*k+cos(a)*rad,zz=z+sin(a)*rad,yy=y+(3.23+j*.33+.31*rand())*k
  const mid=[mix(x,xx,.53),yy-.78*k,mix(z,zz,.6)]
  b.line('492e41',limbs[j<3?1:2],mid,.14*k,.085*k,5)
  b.line('603546',mid,[xx,yy,zz],.086*k,.034*k,5)
  const d=k*(1.05+.68*rand())
  b.rock(inks[0],xx,yy-.23*k,zz,d,.57*k,.86*d,[.14,a,.17])
  for(let n=0;n<9;n++){
   const l=n*2.4,v=rand()*.9,dx=xx+v*cos(l)*d,dz=zz+v*sin(l)*d
   const light=sat(.44+.24*rand()-.39*v*cos(l)+.26*(1-v))
   b.rock(inks[Math.min(4,Math.floor(light*4))],dx,yy+(light-.46)*.93*k,dz,d*.63,.34*k,.52*d,[.04,l,.22*lean],.025)
   if(n%2===0)b.petal(inks[4],dx-d*.14,yy+(.16+light*.54)*k,dz,.48*k,.087*k,.22*k,[.32,l,.16*lean],.073)
  }
 }
}
function bank(b,x,z,r,theme,rand){
 const y=H(x,z)
 if(y<2.5)return
 const palette=theme===2?['533458','845680','c9607b','ed9281']:theme===1?['524153','795539','cf7436','ffa94a']:['284650','347569','85a140','e7bd5d']
 for(let n=0;n<8;n++){
  const a=n*2.4,xx=x+cos(a)*r*.6,zz=z+sin(a)*r*.5,d=r*(.5+.6*rand())
  const h=H(xx,zz)
  b.rock(palette[n%3],xx,h+.06,zz,d*.68,d*.36,d*.61,[.23,a,.28])
  for(let j=0;j<3;j++)b.petal(palette[j+1],xx+sin(j*2)*d*.47,h+d*(.28+.15*rand()),zz+cos(j*2)*.43*d,.099*d,.49*d,.12*d,[.4,a,j*.7],.05)
 }
}
function verge(b,x,z,t,rand,k=1){
 const y=H(x,z)
 if(y<2)return
 const petal=t===0?'f26134':t===1?'ffba47':'ff8fa3'
 for(let j=0;j<4;j++){
  const a=rand()*6.28,h=(.22+.4*rand())*k
  b.petal(t===2?'73436a':j%2?'547344':'487b61',x+.15*cos(a),y+.18*h,z+.15*sin(a),.069*k,h*.76,.067*k,[.16,a,.58],.055)
  if(j===0 && h>.31){
   b.petal(petal,x,y+h*.82,z,.099*k,.156*k,.067*k,[.49,a,-.64],.083)
   b.petal('ffe69f',x,y+h*.88,z,.044*k,.055*k,.044*k,[0,a,0],.067)
  }
 }
}
export function highlands(scene,solids){
 const parts=[],rand=seeded(11123)
 function corridor(n,a,len,locate){
  const detail=new Brush(),trees=new Brush(),posts=new Brush()
  const t=n===0?0:n===1?1:2
  for(let i=0;i<len;i++){
   const [x,z,angle]=locate(a+i)
   if(H(x,z)<2.2)continue
   const side=i%2?-1:1,dx=cos(angle),dz=-sin(angle)
   const offset=(4+3.9*rand())*side
   if(i%6===0||i%9===0)bank(detail,x+dx*offset,z+dz*offset,.57+rand(),t,rand)
   if(i%3!==0){
    const off=(.19+.57*rand())*side
    roadstone(detail,x+dx*off,z+dz*off,.62+.77*rand(),.47+rand()*.46,angle+.25*rand(),(t===2?['665065','736277','584a66']:['af8868','c59565','cda27a'])[i%3],.012)
   }
   for(let j=0;j<4;j++){
    const d=(1.7+rand()*2.23)*(j%2?-1:1)
    verge(detail,x+dx*d,z+dz*d,t,rand,.52+rand()*.83)
   }
   if(i%19===3){
    const u=x+dx*side*3.9,v=z+dz*side*3.9,h=H(u,v)
    posts.post('574052',u,h+.61,v,.09,.16,1.47,7)
    posts.post('d3984e',u,h+1.24,v,.14,.14,.1,7)
    posts.petal(t===2?'ffad72':'fff0a3',u,h+1.51,v,.136,.24,.14)
    for(let j=0;j<3;j++)posts.petal(j===1?'fda555':t===2?'ad395b':'ee5443',u+.31+j*.408,h+1.15-j*.105,v,.38,.112,.034,[.42,.1,-.26],.112+j*.051)
   }
   if(i%13===5){
    const d=(n===0?11:9)+rand()*4,xx=x+dx*side*d,zz=z+dz*side*d
    grove(trees,xx,zz,.71+rand()*.58,t===2?2:i%3?0:1,side,rand)
   }
  }
  const near=scene
  // Keep render batches scoped to their 40–65 m stretch.
  const m=detail.mesh(scene),canopy=screenTrees(trees.mesh(scene))
  veil(posts,near)
  const signs=near.children.at(-1)
  const [cx,cz]=locate(a+len*.5)
  parts.push({m,canopy,signs,cx,cz})
 }
 // The landing faces west. The next two stretches follow the cliff north.
 for(const a of [44,99])corridor(0,a,55,x=>[x,towpath(x),pi/2])
 corridor(1,35,60,z=>[X(z),z,0])
 corridor(2,-65,53,z=>[X(z),z,0])
 corridor(2,-122,57,z=>[X(z),z,0])
 return feet=>{
  for(const {m,canopy,signs,cx,cz} of parts){
   const d=(feet.x-cx)**2+(feet.z-cz)**2
   m.visible=d<78**2
   signs.visible=d<106**2
   canopy.visible=d<158**2
  }
 }
}
