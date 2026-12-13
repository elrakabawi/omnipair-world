import * as T from 'three'
import {Brush,rgb,pi,sin,cos,V,U,paint} from './atelier.js'
import {heightAt as H} from './land.js'
const indigo='182353',blue='1554be',aqua='47dfe7',brass='ffb736',bone='fff2ce',plum='35233c',ember='e13729',hair='472138'
function face(b,y,old){
 b.ball('ffc087',0,y,0,.147,.176,.146)
 for(let s of [-1,1]){
 b.ball(plum,s*.061,y+.004,.134,.021,.032,.013)
 b.ball(bone,s*.059,y+.017,.146,.006,.009,.006)
 b.line(hair,[s*.038,y+.054,.135],[s*.094,y+.061,.104],.008)
 b.ball('e47b62',s*.092,y-.036,.104,.023,.009,.009)
 b.petal(brass,s*.153,y-.073,0,.023,.065,.023)
 }
 b.ball(old?bone:hair,0,y+.073,-.043,.18,.171,.17)
 for(let i=0;i<21;i++){
 let a=i*.299
 b.ball(old?'ffe0ab':i%3?hair:'80374a',.143*sin(a),y+.023+.1*cos(a),.14*cos(a),.049,.122-.046*cos(a),.053,[.15,a,.34])
 }
 if(old)for(let j=-3;j<=3;j++)b.petal(bone,j*.03,y-.164,.121,.061,.236-Math.abs(j)*.038,.06,[-.22,0,j*.12])
}
export function enchanter(model,staff){
 const b=new Brush()
 b.post(indigo,0,.706,0,.207,.53,1.38,24)
 for(let i=0;i<18;i++){
 let a=i*pi/9
 b.line(i%3?'58396c':'986089',[.211*sin(a),1.28,.211*cos(a)],[.48*sin(a),.078,.48*cos(a)],.049,.092)
 }
 for(let h of [.106,.19,.97,1.063])b.post(brass,0,h,0,.565-h*.25,.571-h*.25,.031,24)
 b.ball(ember,0,1.354,0,.434,.209,.316)
 for(let i=-4;i<=4;i++)b.petal(brass,i*.08,1.233+Math.abs(i)*.027,.34-.01*i*i,.048,.104,.031)
 face(b,1.692,true)
 b.post('76295e',0,1.882,0,.21,.527,.099,32);b.post(indigo,0,2.124,0,.061,.241,.409)
 b.ring(brass,0,1.848,0,.5,.019,[pi/2,0,0]);b.ring(brass,0,2.1,-.17,.534,.023)
 for(let i=0;i<12;i++)b.petal(brass,.54*sin(i*pi/6),2.1+.54*cos(i*pi/6),-.17,.038,.094,.031,[0,0,-i*pi/6])
 for(let s of [-1,1]){b.line('694781',[s*.283,1.378,0],[s*.527,1.065,.25],.158,.194);b.ball('e99e73',s*.548,1.104,.31,.091,.104,.1)}
 b.mesh(model)
 new Brush().post('8a4529',.591,1.04,.31,.036,.049,2.08).ring(brass,.591,2.106,.31,.202,.037).petal(rgb(aqua).multiplyScalar(1.4),.591,2.106,.31,.113,.19,.11).mesh(staff)
}

export function dawnKeeper(model,wings){
 const b=new Brush()
 b.post(indigo,0,.88,0,.19,.55,1.47,24)
 for(let i=0;i<20;i++){
  const a=i*pi/10
  b.petal(i%2?'af99c6':bone,.34*sin(a),.9,.34*cos(a),.12,.79,.09,[-.23,a,0])
 }
 for(const y of [.21,.26,1.3])b.ring(brass,0,y,0,.58-.21*y,.019,[pi/2,0,0])
 b.ball(bone,0,1.53,0,.33,.26,.24)
 b.petal(aqua,0,1.51,.26,.083,.158,.047)
 face(b,1.93,false)
 b.ring(brass,0,2.05,-.22,.47,.027)
 for(let i=0;i<16;i++)b.petal(brass,.48*sin(i*pi/8),2.05+.48*cos(i*pi/8),-.22,.026,i%4?.066:.157,.027,[0,0,-i*pi/8])
 for(const s of [-1,1]){
  b.line(bone,[s*.26,1.57,0],[s*.47,1.19,.14],.115,.17)
  b.ball('ffca91',s*.475,1.15,.19,.074,.103,.081)
  const w=new Brush()
  for(let j=0;j<3;j++)for(let i=0;i<12;i++){
   const t=i/11,dx=(.28+.97*t)*(1-.17*j)
   w.petal(['967ab2','f7c597',bone][j],s*dx,.08+t*t*.76+.13*j,-.035*j,.132,.45-.107*j+.16*t,.046,[0,0,-s*(.21+t*.59)])
  }
  wings.push(w.mesh(model,.17*s,1.43,-.19))
 }
 b.mesh(model)
}
