// Landmarks are legible from the deck first. Fine ornament rides a second batch.
import {sin,cos,pi} from './atelier.js'
import {heightAt as H} from './land.js'
import {TAU,ink} from './atoll-ink.js'
const gold='edab45',cedar='522233',brass='ac6332',jade='176372',wood='422139'
const fire=ink('ffab40').clone().multiplyScalar(1.32)
const paper=ink('ffd878').clone().multiplyScalar(1.18)
const silver=ink('b7faff').clone().multiplyScalar(1.13)

function lamp(b,x,y,z,s){
  b.wheel(x,y,z,[[-.84,.38,cedar],[-.7,.4,gold],[-.61,.56,'d54825'],[-.02,.7,fire],[.47,.59,paper],[.66,.42,'ee6528'],[.71,.49,gold],[.85,.31,cedar]],7,{scale:s})
  b.reed('c33828',[[x,y-.73*s,z,.085*s],[x+.09*s,y-1.5*s,z+.13*s,.17*s,gold]],4,.075)
}
function roof(b,f,x,y,z,size,top){
  // Alternating ribs lift the eight corners. Wide dark scoops collect gilt light.
  const q=size/7
  b.wheel(x,y,z,[[-.87,3.2,wood],[-.43,6.55,cedar],[-.21,7,brass],[.04,7.13,gold],[.23,7.06,'184055'],[.49,5.48,'17616a'],[1.36,3.69,'257372'],[top?4.3:2.43,top?.22:2.18,'233451']],16,{scale:q,lift:.164})
  for(let j=0;j<8;j++){
    const a=pi*j/4,u=cos(a)*q,v=sin(a)*q
    const at=(r,h,w)=>[x+u*r,y+q*h,z+v*r,w*q]
    b.reed('a96932',[at(top?.22:2.16,top?4.33:2.81,.13),at(3.72,2.02,.13),at(5.48,1.46,.14),at(7.1,1.45,.15),at(7.58,2.03,.04)],5)
    f.reed(cedar,[at(2.65,-.83,.21),at(6.67,.52,.14)],5)
    const p=at(6.68,.6,.03)
    f.reed(brass,[p,at(6.68,-.2,.03)],4)
    lamp(f,p[0],y-.63*q,p[2],.55*q)
  }
}
function pagoda({far:b,near:f,motion:m,r},x,y,z){
  b.wheel(x,y,z,[[-6,5.35,'493652'],[.55,4.98,'78535a'],[.9,4.99,'bc7858'],[1.08,4.43,'3a3b4c'],[1.33,4.63,brass],[1.54,4.42,'632941']],8)
  for(let j=0;j<4;j++){
    const h=[1.38,8.21,14.18,19.57][j],d=[6.83,5.97,5.39,5.13][j],s=[1,.846,.731,.63][j],k=y+h
    b.wheel(x,k,z,[[0,4.2,cedar],[.29,4.38,gold],[.47,3.4,'9b2730'],[.58,2.33,'401e37'],[d*.38,2.28,'882334'],[d*.45,2.37,brass],[d*.48,2.2,j===3?fire:'c2532a'],[d*.71,2.19,j===3?paper:fire],[d*.75,2.36,brass],[d,2.57,cedar]].map(([h,r,c])=>[h,r*s,c]),8)
    for(let i=0;i<8;i++){
      const a=pi*i/4,u=cos(a)*s,v=sin(a)*s
      const at=(rad,dy,w)=>[x+u*rad,k+dy,z+v*rad,w*s]
      b.reed('af3229',[at(3.48,0,.34),at(3.18,d,.3)],7)
      f.reed('472638',[at(2.41,.36,.12),at(2.37,d,.12)],5)
      for(const sign of [-1,1]){
        f.reed('bc4d28',[at(3.21,d-2,.15),[x+3.38*u-sign*v*1.13,k+d-.49,z+3.38*v+sign*u*1.13,.2]],5)
      }
      const [px,py,pz]=at(3.45,.69,.2)
      f.wheel(px,py,pz,[[-.22,.48,wood],[.03,.39,gold],[.24,.34,brass]],7,{scale:s})
      f.reed('c0773e',[at(3.77,1.39,.09),[x+3.77*s*cos(a+pi/4),k+1.39,z+3.77*s*sin(a+pi/4),.09]],5)
    }
    roof(b,f,x,k+d-.86,z,7.9*s,j===3)
  }
  b.wheel(x,y+26.67,z,[[-.6,.57,cedar],[0,.4,gold],[.69,.22,brass],[.97,.56,gold],[1.48,.24,brass],[1.7,.42,fire],[2.12,.21,gold],[3.66,.025,gold]],8)
  for(let j=0;j<2;j++){
    const s=j?-1:1
    b.vane([[x,y+29.5-j*.42,z,.11,'d83922'],[x+1.89,y+29.95-j,z+s*.6,.37,'ed7432'],[x+4.8,y+29-j,z+s*1.1,.18,gold],[x+6.7,y+29.73-j,z+s*2.4,0,'d42c24']],[0,1,0],.93)
  }
  // A procession of candle balloons high above the cliff, never at pickup height.
  for(let j=0;j<19;j++){
    const a=r()*TAU,d=10+r()*25,h=y+9+r()**.78*24
    lamp(m,x+d*cos(a),h,z+d*sin(a),.45+r()*.66)
  }
}

// The lower valve is a shallow dish. Eleven fluted lobes fold around the pearl.
function conch({far:b,near:f,motion:m},x,y,z,face){
  const u=cos(face),v=sin(face)
  const at=(a,h,d)=>[x+a*v+d*u,y+h,z-a*u+d*v]
  b.wheel(x,y,z,[[-4,5,'734343'],[.58,4.5,'9d474c'],[1.65,3.28,'dd6256'],[2.52,2.31,'ac5262']],10)
  for(let j=0;j<2;j++){
    let prev
    for(let i=0;i<=44;i++){
      const t=i/44,a=(t-.5)*2.71,e=.94+.066*cos((i%4-2)*pi*.5)
      const start=b.f.length
      const length=(j?8.6:16.75)*(1-.31*Math.abs(t-.5))*e
      for(let k=0;k<=7;k++){
        const q=k/7
        const w=sin(a)*length*q*(j?1:.83)
        const h=2+q*(j?1.33+2.4*q:cos(a)*length)
        const d=j?cos(a)*length*q+1.82*sin(q*pi):-4.86*q+3.96*q*q+Math.abs(a)**2*3.19*q
        const color=['84234b','c6495d','e87772','e7998b','f5b797','ffe2ae','ea8574','ffd79e'][k]
        b.v(...at(w,h,d),u+sin(a)*v,.48+(j?.57:0),v-sin(a)*u,color,0,.88-.11*cos(i*pi*.5))
      }
      if(i)b.join(prev,start,8,false)
      prev=start
      if(i%4===2){
        const path=[]
        for(let k=0;k<=6;k++){
          const q=k/6,w=sin(a)*length*q*(j?1:.83)
          path.push([...at(w,2+q*(j?1.33+2.4*q:cos(a)*length),j?cos(a)*length*q+1.82*sin(q*pi):-.01-4.86*q+3.96*q*q+Math.abs(a)**2*3.19*q),.07+.12*q])
        }
        f.reed('fff0bf',path,5)
      }
    }
  }
  const pearl=[]
  for(let i=0;i<=12;i++)pearl.push([3.17*sin(pi*(i/12-.5)),3.17*cos(pi*(i/12-.5)),['b16b7f','d9a0a7','f9e0c7','fff6d6','f6fabf'][Math.floor(i/3)]])
  b.wheel(...at(0,7.06,2.46),pearl,20)
  f.dab(paper,...at(-.93,8.47,5.12),.32,.24,.31)
  for(let j=0;j<7;j++){
    const q=j*.86,s=.34+.18*sin(j*4.12)
    f.dab(j%2?'ffd0a3':'ff8172',...at((j-3)*.95,1.41+.4*sin(q),3.6+.35*cos(q)),s+.14,s*.96,s*1.39)
  }
  for(let j=0;j<18;j++){
    const a=j*2.4,d=.9+((j*19)%11)/5,s=.085+.2*(j%4)/4
    m.dab(j%3?'f6bc8e':silver,...at(d*sin(a),11+j*.39,2.46+d*cos(a)),s,s*1.19,s)
  }
}

// The milliners paint swallows on silk. One long split tail trails from each keel.
export function swallow(b,x,y,z,s,turn,red=false){
  const u=cos(turn),v=sin(turn)
  const at=(w,h,d)=>[x+s*(w*v+d*u),y+s*h,z+s*(-w*u+d*v)]
  const indigo=red?'50204a':'162453',a=red?'d02338':'15638b',c=red?'ff6646':'24bcbd',rim='ffe3ab'
  for(const side of [-1,1]){
    let prev
    for(const [w,h,d,span] of [[0,.09,1.68,3.5],[1.23,.78,1.03,3.1],[2.77,1.85,.56,2.6],[4.38,2.23,.2,1.6],[6.36,2.21,-1.1,.1]]){
      const start=b.f.length
      let j=0
      for(const t of [0,.1,.26,.43,.59,.79,.84,1]){
        b.v(...at(w*side,h-t*span*.94+.5*sin(pi*t),d-t*span),u+.3*side*v,.71,v-.3*side*u,[indigo,gold,rim,c,a,a,rim,indigo][j++],w*.081)
      }
      if(prev!==undefined)b.join(prev,start,8,false)
      prev=start
    }
    b.vane([[...at(.27*side,-1.09,-.95),.36*s,rim],[...at(.64*side,-2.9,-2.09),.59*s,c],[...at(1.3*side,-4.7,-3.54),.4*s,a],[...at(2.25*side,-6.63,-4.63),.28*s,indigo],[...at(2.94*side,-9.02,-6.71),.01*s,gold]],[v,0,-u],.92)
  }
  b.reed(indigo,[[...at(0,-2.86,-2.19),.14*s],[...at(0,-.43,1.34),.58*s],[...at(0,.34,1.78),.39*s],[...at(0,.26,2.62),.02*s,gold]],7)
}
// Painted silk fish mark the windy ascent while the higher kites are
// still above the field of view of a traveller coming off the skiff.
function carp(b,x,z,side,h){
  const y=H(x,z),red=side<0,scale=red?1.16:1.04
  const ink=red?'73193b':'132759',back=red?'da2f27':'164f80',fin=red?'f87731':'13acaa',belly='ffe1a0'
  b.reed(wood,[[x,y-.62,z,.096],[x,y+h+.11,z,.055]],6)
  b.wheel(x,y,z,[[.01,.21,wood],[.21,.19,brass],[.31,.18,gold],[.34,.16,cedar],[.64,.15,wood]],6)
  b.dab(gold,x,y+h+.1,z,.15,.13,.13)
  const pos=t=>[x-.13-t*scale*.36,y+h-.32+.12*sin(t*2.6)-t*.11,z+side*(.52+1.04*t*scale)]
  const [px,py,pz]=pos(0)
  for(const s of [-1,1])b.reed(brass,[[x,y+h,z,.024],[px,py+s*.34*scale,pz,.023]],4)
  let prev
  for(const [t,w,c] of [[0,.38,gold],[.08,.39,belly],[.13,.385,ink],[.31,.408,back],[.54,.424,fin],[.62,.434,ink],[.71,.44,belly],[.78,.45,back],[1.03,.43,fin],[1.14,.42,belly],[1.24,.42,ink],[1.48,.36,back],[1.73,.33,fin],[1.86,.29,belly],[2.14,.21,ink],[2.34,.18,back]]){
    const [X,Y,Z]=pos(t),start=b.f.length
    for(let j=0;j<10;j++){
      const a=TAU*j/10,u=cos(a)*.948,v=sin(a),d=cos(a)*.323*side
      b.v(X+w*u*scale,Y+w*v*scale,Z+w*d*scale,u,v,d,v<-.77?belly:c,.059*t)
    }
    if(prev!==undefined)b.join(prev,start,10)
    prev=start
  }
  for(const s of [-1,1]){
    const [X,Y,Z]=pos(.394)
    b.dab(belly,X+.367*s*scale,Y+.04,Z+.136*side*s*scale,.132,.131,.112,.04,.024,8)
    b.dab(ink,X+.426*s*scale,Y+.06,Z+.148*side*s*scale,.085,.087,.074,.04,.024,7)
    const [a,h,c]=pos(2.28),[d,k,q]=pos(3.1)
    b.vane([[a,h,c,.171*scale,ink],[d+.12,k+.25*s,q-.41*side,.19*scale,fin],[d,k+.49*s,q,.014,belly]],[0,1,0],.24)
  }
}
function kitehouse({far:b,near:f,motion:m,r,i},x,y,z,face){
  carp(f,i.x-34.5,i.z-6.78,-1,2.31)
  carp(f,i.x-31.5,i.z+6.08,1,2.52)
  const u=cos(face),v=sin(face),at=(w,h,d)=>[x+w*v+d*u,y+h,z-w*u+d*v]
  for(let j=0;j<3;j++){
    const side=[0,-1,1][j],h=[16.9,8.2,11.33][j]
    const p=at(side*3.89,0,0)
    b.reed(cedar,[[...at(side*3.56,-4,0),.62],[...at(side*4,h*.41,0),.44,'93462d'],[...at(side*5.6,h,.02),.13,gold]],8)
    f.wheel(...p,[[-3,1.34,'583542'],[1,1.08,'714451'],[1.26,1.23,brass],[1.47,1,'b04b32']],7)
    // Woven reels and streamers sit below the horizon on the steep approach.
    f.wheel(...p,[[1.39,.63,cedar],[1.71,.78,gold],[1.86,.62,wood],[3.71,.59,'ac5131'],[3.79,.85,gold],[3.96,.66,wood]],9)
    for(let k=0;k<5;k++){
      const tone=['ce2941','20b1ae','ffad3f','223c6c','ffe3a4'][k]
      const a=4+k*1.13
      b.vane([[...at(side*a,h-a*.17,.04),.26,tone],[...at(side*(a+1.83),h-a*.14,-2),.48,tone],[...at(side*(a+2.91),h-a*.22,-5),.24,'f7d998'],[...at(side*(a+3.15),h-a*.56,-7.1),.02,tone]],[0,1,0],.79)
    }
  }
  for(const side of [-1,1]){
    const wire=[]
    for(let j=0;j<=12;j++){
      const t=j/12,h=4.46+3.39*t-1.26*sin(t*pi)
      const p=at(side*(4.41-4.41*t),h,.04)
      wire.push([...p,.057])
      if(j%2)b.vane([[...p,.29,j%3?'f8e77b':'f76537'],[...at(side*(4.41-4.41*t),h-1.17,-.47),.01,j%3?'e64a22':'165884']],[v,0,-u],.16)
    }
    b.reed(cedar,wire,4)
  }
  for(let j=0;j<9;j++){
    const w=j?(j%2?-1:1)*(10+r()*20):0,h=j?12+r()*18:27,d=j?-3-r()*11:-9
    const p=at(w,h,d)
    m.reed('ac743f',[[...at(Math.sign(w)*4.17,5,0),.031],[...at(w*.64,h*.47,d*.41),.041],[...p,.026]],3)
    swallow(m,...p,j?.34+r()*.46:1.73,face+.42*sin(j*1.76),j%3!==1)
  }
}
function bellhouse({far:b,near:f,motion:m},x,y,z,face){
  const u=cos(face),v=sin(face)
  const at=(w,h,d)=>[x+w*v+d*u,y+h,z-w*u+d*v]
  for(const s of [-1,1]){
    const p=at(5.61*s,0,0)
    b.wheel(...p,[[-6,2.44,'322741'],[.51,2.07,'47607a'],[.7,2.22,'b0815a'],[1.39,1.55,'578592'],[2.71,1.34,'2d4859'],[3,1.4,brass],[3.36,1.14,gold]],8)
    b.reed(wood,[[...at(5.61*s,.21,0),1.13],[...at(5.67*s,9,0),.97],[...at(5.37*s,16,0),.87,'94452a'],[...at(2.98*s,19,0),.72],[...at(0,20,0),.52,gold]],9)
    for(const d of [-1,1]){
      f.reed(brass,[[...at(5.62*s,2,d*.95),.16],[...at(5.49*s,14,d*.81),.21],[...at(3.22*s,17,d*.75),.32],[...at(0,18,d*.42),.29]],5)
      b.reed(jade,[[...at(6.19*s,14,d*.12),.41],[...at(7.68*s,18,d*1.2),.42],[...at(7.41*s,20,d*1.38),.23],[...at(6.53*s,20.73,d*1.59),.04,gold]],7)
      f.vane([[...at(7.61*s,18,d*1.18),.28,gold],[...at(8.24*s,16,d*1.7),.51,'57417c'],[...at(8.28*s,13,d*1.93),.43,'363c68'],[...at(8.53*s,11,d*2.8),.01,'9a74b4']],[v,0,-u],.68)
    }
  }
  b.reed('593032',[[...at(-8.52,17,0),.38,gold],[...at(-6,16.62,0),.66],[...at(0,16.49,0),.64],[...at(6,16.62,0),.66],[...at(8.52,17,0),.38,gold]],9)
  // Copper crown and flared lip, with a dark reflected sky on the inner wall.
  b.wheel(x,y,z,[[5.91,3.49,'2b2135'],[5.83,3.98,brass],[6,4.13,gold],[6.49,3.91,'99522e'],[6.75,3.62,'ffbb53'],[7,3.46,'945532'],[7.51,3.09,'694037'],[9.28,2.69,'78957c'],[11.23,2.48,'2d626b'],[11.67,2.62,brass],[11.8,2.68,gold],[12.1,2.43,brass],[13.39,2.29,'3f7369'],[14,1.72,'984337'],[14.38,.94,gold],[14.45,.05,wood]],24)
  for(let i=0;i<12;i++){
    const a=TAU*i/12,p=(d,h,s)=>[x+cos(a)*d,y+h,z+sin(a)*d,s]
    f.reed(brass,[p(3.9,6.56,.106),p(3.12,7.56,.125),p(2.69,9.26,.085),p(2.59,11.9,.09)],5)
    f.vane([[...p(2.68,9.2,.01),brass],[...p(2.64,10.49,.39),gold],[...p(2.57,11.39,.01),brass]],[-sin(a),0,cos(a)])
  }
  // The thick spindle crosses the throat of the bell and the underside of the beam.
  b.wheel(x,y,z,[[13.82,1.37,'553339'],[14.24,.79,gold],[14.49,.62,brass],[15.47,.58,wood],[15.94,1.15,brass],[16.51,.94,'883f2b']],9)
  b.ring(brass,x,y+15.41,z,1.26,.32,[0,pi*.5-face,0])
  for(const s of [-1,1]){
    b.reed(brass,[[...at(s*1.17,13.87,0),.18],[...at(s*1.46,15,.02),.22],[...at(s*1.37,16.57,0),.26]],6)
  }
  b.wheel(x,y,z,[[19,1.85,'332941'],[19.77,2.8,brass],[20.05,3.65,gold],[20.54,3.35,'295064'],[22.68,1.13,'207780'],[24,.41,'46978f'],[24.2,.63,gold],[27,.04,brass]],10,{lift:.24})
  // Pivot the clapper below its invisible axle, inside the lip.
  m.wheel(0,0,0,[[-5.86,.04,brass],[-5.26,.91,gold],[-4.75,.75,brass],[-4.38,.24,wood],[.41,.19,brass]],10)
  return (mesh,t)=>{mesh.position.set(x,y+9,z);mesh.rotation.z=.16*sin(t*1.33)}
}

function moon({far:b,near:f,motion:m},x,y,z,face){
  const u=cos(face),v=sin(face)
  const at=(w,h,d)=>[x+w*v+d*u,y+h,z-w*u+d*v]
  // Carved crescent, tips and engraved channels taper to meet at the horns.
  const arc=(t,a,d)=>{
    const q=pi*.68*t+.51,k=cos(pi*t*.5)
    return at(-cos(q)*11.6+a*k,13.6+sin(q)*11.6,d*k)
  }
  let prev
  for(let j=0;j<=38;j++){
    const t=j/19-1,start=b.f.length
    for(const [a,d,c] of [[0,0,gold],[.51,.94,'a6cdbe'],[.81,1.08,'fff3c3'],[1.16,1.19,j%2?'8cbac0':'93cbc8'],[3.71,1.46,'e0f3d1'],[4.14,1.17,gold],[4.62,.83,silver],[4.99,0,'faffde'],[4.62,-.83,'8fcbc4'],[1,-1.13,'317c89'],[0,0,gold]]){
      b.v(...arc(t,a,d),u*d+v*(a-2.5)*.41,.61+sin(t*pi*.5),v*d-u*(a-2.5)*.41,c)
    }
    if(j)b.join(prev,start,11,false)
    prev=start
  }
  for(let i=0;i<13;i++){
    const t=i*.111-.7
    f.dab(i%3?'fce3a3':silver,...arc(t,2.57,1.46),.19,.41,.19)
  }
  const foot=at(.19,0,0)
  b.wheel(...foot,[[-6,4.68,'383453'],[1,4.5,'31707a'],[1.45,4.82,gold],[1.82,3.71,'417892'],[2.49,2.77,'164351'],[3.29,2.25,'aacdc4']],14)
  for(let j=0;j<9;j++){
    const t=.44+j*.061
    const p=arc(t,1.08,0),q=[p[0],p[1]-3.1-2.37*sin(j*.84),p[2]]
    b.reed('bb834b',[[...p,.037],[...q,.043]],3)
    b.dab(j%3===1?silver:gold,...q,.27,.77,.28)
  }
  for(let j=0;j<4;j++){
    const t=TAU*j/4
    const p=at(1,12.68,0)
    m.vane([[...p,.39,'68ccca'],[...at(1+cos(t)*.86,12.68+sin(t)*1.17,.24),.62,silver],[...at(1+cos(t)*2.09,12.68+sin(t)*3.64,.04),0,'fff6c9']],[v*sin(t),cos(t),-u*sin(t)])
  }
}
const builders={reach:pagoda,coral:conch,kites:kitehouse,bells:bellhouse,lagoon:moon}
export function landmark(ctx,x,y,z,face){
  return builders[ctx.i.id](ctx,x,y,z,face)
}
