// Shallow, cut-stone tide gardens. Lip, water and bank share one surveyed
// level. The 6 cm wading depth is cosmetic and needs no new colliders.
import {heightAt as H} from './land.js'
import {shoals} from './archipelago.js'
import {TAU} from './atoll-ink.js'
import {sin,cos} from './atelier.js'
import {rng} from '../world/noise.js'

export function tidePools(i,b){
 const r=rng(577+i.x*3), lily=i.id==='lagoon'
 for(const [dx,dz,rx,rz,level] of shoals[i.id]||[]){
   const x=i.x+dx,z=i.z+dz,y=level+.068
   const outline=a=>1+.051*sin(a*5)+.035*cos(3*a)
   const spot=(a,k)=>[x+rx*k*cos(a),z+rz*k*sin(a)]
   let prev
   const n=40
   for(const [f,c] of [[.003,'155674'],[.58,lily?'087c89':'1698a1'],[.87,'4fc6b1'],[1,'a6ebe0']]){
     const start=b.f.length
     for(let k=0;k<n;k++){
       const a=TAU*k/n,[u,v]=spot(a,outline(a)*f)
       b.v(u,y,v,0,1,0,c,0,.86+r()*.14)
     }
     if(prev!==undefined)b.join(prev,start,n)
     prev=start
   }
   for(let k=0;k<n;k++){
     const a=TAU*k/n,[u,v]=spot(a,outline(a)),w=.41+r()*.38
     const h=H(u,v)
     if(k%7<2&&r()<.82)continue
     b.dab(lily?'2f5269':'8f4747',u,h-.07,v,w,.23,w*.72,.08,0,6)
     b.dab(lily?'6ca0a1':'e0956e',u,h+.12,v,w*.88,.118,w*.64,.02,0,6)
   }
   for(let k=0;k<50;k++){
     const a=TAU*r(),d=.12+.79*r(),[u,v]=spot(a,d)
     b.fleck(k%3?'c4fff0':'59bdc4',u,y+.014+r()*.014,v,.052+r()*.49,.003,.009+.039*r(),.068+.13*sin(8*a),.015)
   }
   for(let k=0;k<17;k++){
     const a=TAU*r(),[u,v]=spot(a,.57+.3*r()),s=.15+.26*r()
     if(!lily){
       // Small five-armed red stars caught among the reef shelves.
       if(k%3)continue
       for(let h=0;h<5;h++){
         const t=a+h*TAU/5
         b.fleck('ef6337',u+cos(t)*s*.44,y+.046,v+sin(t)*s*.44,.56*s,.011,.18*s,t,0)
       }
       continue
     }
     b.dab(k%2?'93c555':'589962',u,y+.041,v,s,.025,s*.8,.16,0,9)
     if(k%4)continue
     for(let j=0;j<10;j++){
       const t=j*2.4,l=s*(1-j*.045)
       b.vane([[u,y+.05,v,0,'a22d53'],[u+l*.45*cos(t),y+.096,v+l*.45*sin(t),l*.23,'ff96a5'],
         [u+l*cos(t),y+.14+.023*j,v+l*sin(t),.007,'ffe9ca']],[-sin(t),0,cos(t)],.021)
     }
     b.dab('ffbf32',u,y+.178,v,.081,.068,.081)
   }
 }
 if(i.id==='bells'){
   // Broad, split paving stones inset flush along the bell walk.
   for(let j=0;j<12;j++)for(let h=0;h<3;h++){
     const u=i.x-22+j*1.39,v=i.z+(h-1)*1.44+r()*.25,c=j%2?'6d7e95':'80959c'
     const x=u+r()*.11
     const start=b.f.length
     for(let k=0;k<8;k++){
       const a=TAU*(k+.5)/8,px=x+.73*cos(a),pz=v+.69*sin(a)
       b.v(px,H(px,pz)+.038,pz,0,1,0,c,0,.83+.13*r())
     }
     const mid=b.v(x,H(x,v)+.076,v,0,1,0,'a49e90')
     for(let k=0;k<8;k++)b.i.push(mid,start+(k+1)%8,start+k)
   }
 }
}
