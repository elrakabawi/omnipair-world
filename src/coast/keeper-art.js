// Articulated cast and their separate wind-driven wings and regalia.
import {human} from './human-cast.js'
import * as T from 'three'
import {Brush,V,pi,sin,cos,rgb,paint,U} from './atelier.js'
const gold='ffc267',brass='ac5a38',jade='23e5de'
const accents=[
 ['283262','b6353d','ffbd65','e8ce9d','ffba81'], null,
 ['115d78','f1654c','41f1da','9c3826','ffc59b'],
 ['232650','318987','97e8eb','2a1732','b96846'],
 ['462645','ae4335','ffb14d','6c3b36','da844f'],
 ['202b50','4773c7','ffb74b','28314c','e79961'],
 ['31204a','843c74','ffad77','edbec6','ffc5a6']
]
// A raised, tapered ribbon. Section centres run from root to tip. Both sides catch light.
function blade(b, tint, a, mid, end, width, curl=0, flutter=0) {
 const A=new V(...a), B=new V(...mid), C=new V(...end)
 const rail=new T.QuadraticBezierCurve3(A,B,C)
 const face = new V(0,0,1), c=rgb(tint), start=b.f.length
 for(let j=0;j<=6;j++){
  const t=j/6, p=rail.getPoint(t), tan=rail.getTangent(t), right=new V().crossVectors(tan,face).normalize()
  const w=width*(.02+Math.pow(sin(pi*(.13+.87*t)),.8))*(1-.24*t)
  for(let s=-1;s<=1;s++){
   const q=p.clone().addScaledVector(right,w*s)
   q.z+=w*(s===0?.39:-.075)+curl*t*t
   b.p.push(q.x,q.y,q.z)
   const n=face.clone().addScaledVector(right,s*.83).normalize()
   b.n.push(n.x,n.y,n.z)
   const v=(.55+.39*t)*(s===0?1.1:s<0?.81:1)
   b.c.push(c.r*v,c.g*v,c.b*v);b.f.push(t*t*flutter)
   const i=start+3*j+s+1
   if(j && s> -1)b.i.push(i-4,i-1,i,i-4,i,i-3)
  }
 }
}
function arc(b,tint,from,bend,to,w,n=9){
 const path=new T.QuadraticBezierCurve3(new V(...from),new V(...bend),new V(...to))
 for(let i=0;i<n;i++)b.line(tint,path.getPoint(i/n).toArray(),path.getPoint((i+1)/n).toArray(),w,w,5)
}
function halo(b,idx){
 const rr=idx===0?.542:idx===4?.393:.464
 const y=idx===0?1.84:idx===4?1.774:1.99
 b.ring(gold,0,y,-.327,rr,.013)
 b.ring(brass,0,y,-.331,rr+.037,.008)
 for(let j=0;j<24;j++){
   const t=j*pi/12
   b.petal(j%3?gold:accents[idx][2],(rr+.039)*sin(t),y+(rr+.039)*cos(t),-.333,.016,j%3?.037:.104,.013,[0,0,-t])
 }
}
// The same pigment and light as the landscape. Clear a sightline when a keeper
// steps between the player's eyes and the follow camera. No camera pushes.
function animate(model,idx,actor,wings,veil,staff){
 const anchor=new T.Vector3(),inverse=new T.Matrix4()
 const mat=new T.ShaderMaterial({
   uniforms:{...U,veil},vertexShader:paint.vertexShader,side:T.DoubleSide,vertexColors:true,
   fragmentShader:'uniform float veil;\n'+paint.fragmentShader.replace('void main(){',`void main(){
      if(veil<1. && fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>veil)discard;
    `)
 })
 // The grip follows the final swing in this frame, including a 20 ms
 // strike. Field gear remains the sole owner of timing and contact FX.
 const hammer=staff?model.getObjectByName('ForgeHammer'):null
 let lastAngle
 if(hammer)actor.mesh.followTool=()=>{
   if(hammer.visible&&hammer.rotation.x!==lastAngle){
     actor.forge(hammer)
     lastAngle=hammer.rotation.x
   }
 }
 model.traverse(o=>{if(o.material===paint)o.material=mat})
 model.userData.pose=(t,feet,eye)=>{
   const pos=model.position
   const px=pos.x-feet.x,pz=pos.z-feet.z,ax=eye.x-feet.x,az=eye.z-feet.z
   const depth=Math.hypot(ax,az)||.01,along=(px*ax+pz*az)/depth
   const side=Math.abs(px*az-pz*ax)/depth
   const edge=wings?1.36:.61
   const smooth=T.MathUtils.smoothstep
   const cut=smooth(along,-.14,.51)*(1-smooth(side,edge-.19,edge+.46))*(1-smooth(along-depth,.14,.7))
   veil.value=1-cut;model.visible=veil.value>.008 && (px*px+pz*pz<5800)
   if(!model.visible)return
   actor.mesh.detail(Math.hypot(pos.x-eye.x,pos.z-eye.z))
   const tool=hammer?.visible?hammer:null
   lastAngle=tool?.rotation.x
   const offer=1-smooth(px*px+pz*pz,7,53)
   actor.pose(t,offer,tool)
   if(staff?.visible){
     // The hand takes the weight at the grip, the ferrule stays on the ground.
     actor.grip.updateWorldMatrix(true,false)
     inverse.copy(model.matrixWorld).invert()
     anchor.set(0,-.091,-.033).applyMatrix4(actor.grip.matrixWorld).applyMatrix4(inverse)
     staff.position.set(anchor.x-.544,0,anchor.z-.34)
   }
   if(wings)wings.forEach((w,i)=>{
     w.rotation.y=(i?1:-1)*(.14+.135*U.breeze.value*sin(1.57*t+idx))
     w.rotation.z=(i?1:-1)*.064*U.breeze.value*cos(1.57*t+idx)
   })
 }
}
export function buildKeeper(model,idx,staff,wings){
 const old=!!staff
 const b=new Brush(),veil={value:1},actor=human(model,idx,veil)
 halo(b,idx)
 const [base,cloth,light]=accents[idx]
 if(old){
   const rod=new Brush()
   rod.post('73352b',.544,1.075,.34,.019,.029,2.15)
   for(let y of [.125,.174,.732,.874,1.43,1.811,1.844,2.12])rod.post(gold,.544,y,.34,.047,.047,.027)
   if(idx===4){
     rod.post('924233',.544,1.99,.34,.122,.052,.231,10)
     for(const s of [-1,1]){
       rod.line(gold,[.544,1.971,.34],[.544+s*.107,2.108,.34],.034,.046)
       rod.line(gold,[.544+s*.107,2.108,.34],[.544+s*.136,2.29,.34],.046,.027)
     }
     rod.post(gold,.544,2.051,.34,.124,.12,.022)
     rod.petal(rgb('ff9441').multiplyScalar(1.35),.544,2.171,.34,.083,.171,.083)
   }else{
     rod.ring(gold,.544,2.142,.34,.162,.019)
     rod.ring(brass,.544,2.142,.34,.201,.009)
     rod.petal(rgb(jade).multiplyScalar(1.35),.544,2.142,.34,.066,.159,.077)
   }
   rod.mesh(staff)
   model.add(staff)
 } else {
   for(const s of [-1,1]){
     const feather=new Brush()
     for(let layer=0;layer<3;layer++){
       for(let j=0;j<13;j++){
         const u=j/12
         const length=(1-.245*layer)*(.96+.46*u)
         const x=length*(.4+.72*u)*s*(idx===6?.849:idx===5?.913:idx===3?1.05:1)
         const sweep=idx===2?.74:idx===3?.923:idx===6?1.091:1
         const y=(-.71+1.59*u+u*u*.28)*length*sweep-.23*(idx===3?sin(pi*u):0)
         const tint=layer===0?(j%2?'7869af':base):layer===1?(j%2?'edbb87':light):j%3?idx===6?'ffcddb':idx===3?'badedf':'fff0d1':'fff9ef'
         const A=[s*(.03+.48*u),.36*u+.037*layer,.036*layer], B=[s*(.29+.84*u),.41*u-.24+.035*layer,-.185+.036*layer], C=[x,y,.06*layer-.184]
         blade(feather,tint,A,B,C,.129,.03,.062)
         if(layer===2||j%3===0)arc(feather,layer===2?gold:cloth,A,[B[0],B[1],B[2]+.084],C,.006,5)
       }
     }
     wings.push(feather.mesh(model,.174*s,1.489,-.193))
   }
 }
 b.mesh(model)
 animate(model,idx,actor,old?null:wings,veil,staff)
}
