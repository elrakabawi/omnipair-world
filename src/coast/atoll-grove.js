import * as T from 'three'
import {cos,sin,paint,U} from './atelier.js'
import {TAU,Palette} from './atoll-ink.js'
import {heightAt as H} from './land.js'
import {noise} from '../world/noise.js'

const bark='392036',oak='68313a'
const colors={
  reach:['77223b','ad2926','e13b20','eb591c','fc9c2e','ffe07a'],
  lagoon:['102e4b','104854','116665','228372','68b880','c4ee95'],
  kites:['3b3a33','56732d','68962f','9bab34','d3b639','eecc66'],
  coral:['70213b','a6224b','c3173a','e34546','fa7156','ffa578'],
  bells:['13162e','162342','193c4b','1d5356','33866d','83b889']
}

// Wide side branches, then smaller, wind-bright strokes breaking each crown.
function groveTree({far:b,near:f,i,r},x,y,z,h,turn){
  const willow=i.id==='lagoon',a=colors[i.id],s=h*.096
  const dx=cos(turn)*s,dz=sin(turn)*s
  const at=(w,k,d,q)=>[x+w*dx-d*dz,y+s*k,z+w*dz+d*dx,s*q]
  b.reed(bark,[at(-.25,-1.68,0,.86),at(-.36,.77,0,.68),at(.48,2.95,.15,.48),at(1.84,4.32,.43,.43),at(1.66,6.1,.36,.36),at(3.2,7.78,1,.19),at(2.78,9.1,1.43,.05)],7)
  for(let j=0;j<4;j++){
    const angle=turn+j*1.61
    const X=x+2.67*s*cos(angle),Z=z+2.67*s*sin(angle)
    f.reed(oak,[at(-.36,1.31,0,.35),[x+s*cos(angle),y+.19*s,z+s*sin(angle),.31*s],[X,H(X,Z)-.11,Z,.09*s]],5)
  }
  for(let j=0;j<6;j++){
    const theta=j*2.41+.27+sin(x*2+j)*.51,w=2.42+cos(theta)*3.71,d=sin(theta)*3.15,k=j===5?9.06:4.69+j*.71+r()*.9
    const p=at(j===5?2.78:w,k,j===5?1.15:d,.13)
    const [X,Y,Z]=p
    if(j!==5)b.reed(bark,[at(j<2?.91:1.79,j<2?3.28:4.36,.28,.29),at(1.27+.48*w,k-1.65,d*.57,.25),[X,Y-.89*s,Z,.14*s],p],5)
    const width=s*(1.92+r()*1.59),t=(j%2)+1
    b.dab(a[t],X,Y,Z,width*1.29,s*1.25,width*.97,.13,.11)
    b.dab(a[t+1],X+dx*.61,Y+s*.69,Z+dz*.61,width,.94*s,width*.74,.22,.16)
    for(let l=0;l<9;l++){
      const spin=l*2.4,dist=.54+r()*.67,L=X+cos(spin)*width*dist,M=Y+s*(1.91-dist*1.53+r()*.58),N=Z+sin(spin)*width*.83*dist
      const size=s*(.76+r()*.87),lift=s*(.29+r()*.35)
      const tint=a[dist>.99?2+l%2:3+l%2]
      f.dab(tint,L,M,N,size,lift,.98*s,sin(l)*.27,.13,5)
      for(let t=0;t<4;t++){
        const q=l*3.13+t*1.72+M,d=.42+t*.34
        f.fleck(a[(l+t)%5===0?5:3+t%2],L+cos(q)*d*size*.71,M+lift*(1.06-.28*t),N+sin(q)*d*s*.78,size*(.4+.16*sin(q)),.27*s*cos(q),.34*s,q,.19)
      }
      if(willow&&dist>.78){
        const drop=s*(1.9+3.6*r()),c=l%2?3:2
        f.vane([[L,M,N,.48*s,a[c+1]],[L+.56*s,M-.96*s,N,.47*s,a[c]],[L+.34*s,M-drop*.78,N-.24*s,.24*s,a[c+1]],[L+s,M-drop,N,.01,a[5]]],[.82,0,.56],.36)
      }
    }
  }
}
// Swept shelves of needles. Every second whorl bends across the previous gap.
function spruce({far:b,near:f,r},x,y,z,h,turn){
  const s=h/15,p=colors.bells
  b.reed('2a1930',[[x,y-h*.2,z,.57*s],[x+.4*s,y+h*.52,z,.32*s],[x+.85*s,y+h,z+.34*s,.07*s]],6)
  for(let l=0;l<7;l++){
    const y0=y+h*(l*.103+.181+.01*cos(turn*3+l)),d=s*(3.91-.47*l)*(.91+.17*cos(turn+l))
    const X=x+.1*l*s
    b.dab(p[l%2+1],X,y0+.49*s,z,d*.88,2.13*s,d*.88,.13,.07,8)
    for(let j=0;j<5;j++){
      const a=turn+l*3+j*1.253,u=cos(a),v=sin(a),k=d*(.85+r()*.46)
      f.vane([[X,y0+2.19*s,z,d*.23,p[3]],[X+.61*k*u,y0+s*.61,z+.61*k*v,d*.42,p[j%3+1]],[X+k*u,y0+.21*s,z+k*v,d*.19,p[3]],[X+1.21*k*u,y0+.34*s,z+1.22*k*v,.01,p[4]]],[-v,0,u],.18)
      for(const t of [-1,1]){
        f.fleck(p[j%2+2],X+.92*k*u-.18*t*v*k,y0+.51*s,z+.92*k*v+.18*t*u*k,k*.5,-.31*s,k*.17,a+t*.31,.14)
      }
    }
  }
  b.dab(p[4],x+.82*s,y+h*.88,z,.79*s,2.43*s,.78*s,.42,.14)
}
// Red fan coral curves in a plane, with forks of irregular height.
function fan({far:b,near:f,r},x,y,z,h,turn){
  const p=colors.coral,s=h/8,u=s*cos(turn),v=s*sin(turn)
  const at=(w,k,d,q,c)=>[x+w*u-d*v,y+s*k,z+w*v+d*u,s*q,c]
  b.reed(p[0],[at(0,-1.61,0,.94),at(-.6,1.53,0,.64,p[1]),at(.27,3.24,.31,.51,p[2]),at(-.12,5,0,.34,p[3]),at(-.21,8,.19,.09,p[5])],8)
  for(let j=0;j<6;j++){
    const side=j%2?1:-1,w=side*(3.84-.33*j+1.24*r()),k=1.15+.79*j,d=1.31*r()-.61
    const X=j<=1?-.47:j<=3?.18:0
    b.reed(p[1],[at(X,k,0,.32),at(w*.38,k+.87,d,.29,p[2]),at(w*.82,k+1.05,d-.2,.26,p[3]),at(w,k+2.05,d,.21,p[3]),at(w+.19*side,k+3.15,d,.045,p[5])],6)
    const Y=k+3.15
    f.dab('ff9970',...at(w+.19*side,Y,d,.19).slice(0,3),.15*s,.24*s,.16*s,.07,.04,5)
    const d2=d+.31*sin(j)
    f.reed(p[2],[at(w*.37,k+.8,d,.19),at(w*.49,k+1.61,d2,.12,p[4]),at(w*.38,k+2.29,d2+.38,.055,p[5])],5)
    for(const a of [1,-1]){
      const q=k+2.14+r(),d1=d+a*.77,w1=w+a*side
      f.reed(p[3],[at(w*.81,k+1.05,d-.22,.19),at(w1,k+1.69,d1,.17,p[4]),at(w1+.38*side,q+.61,d1,.074,p[5])],5)
      f.reed(p[3],[at(w1,k+1.7,d1,.108),at(w1-.36*side,q-.31,d1-.21,.105,p[4]),at(w1-.46*side,q+.59+.31*cos(j),d1-.42,.031,'ffcea2')],4)
      f.dab('ffbe9a',...at(w1+.38*side,q+.61,d1,.19).slice(0,3),.159*s,.21*s,.16*s,.06,.01,5)
    }
  }
}
export function tree(ctx,x,z,h,turn){
  const y=H(x,z)
  if(ctx.i.id==='bells')spruce(ctx,x,y,z,h,turn)
  else if(ctx.i.id==='coral')fan(ctx,x,y,z,h,turn)
  else groveTree(ctx,x,y,z,h,turn)
}

const herb={
  reach:['421f3b','83402a','c6782b','eb962a','ffd04f','dc3424','fee19b'],
  kites:['665139','926c2c','d29a34','e5bf56','f9e1a6','273fa5','7eafff'],
  bells:['1b283a','26434b','337069','687c76','d6cfb8','9556bb','f4aaed'],
  lagoon:['11304a','1d5656','36966f','86c275','d7ed85','54bbc4','ffeeeb'],
  coral:['4b2951','984249','d56539','e98f63','ffcf7c','f22d54','fbb699']
}
function blades(b,p,x,y,z,s,r,blossom,wheat){
  for(let j=0;j<8;j++){
    const u=cos(2.41*j),v=sin(2.41*j),w=.135*s+.051,k=(.56+.81*r())*s
    const X=x+u*k*1.18+.22*s,Z=z+v*k*1.13,Y=y+k
    const a=b.v(x+u*.54*s-w,y-.31,z+v*.54*s+w*.41,-u,.41,v,p[0])
    b.v(x+u*.54*s+w,y-.26,z+v*.53*s-w*.54,u,.56,v,p[1])
    b.v(X,Y,Z,u,.91,v,p[j%3+2],.088)
    b.i.push(a,a+1,a+2)
    if(wheat&&j%2===0){
      const n=b.v(X-.019,Y-.16*s,Z,.2,.72,.1,p[2],.079)
      b.v(X+.23*s,Y+.36*s,Z+.14*s,.61,.72,.28,p[4],.139)
      b.v(X+.13*s,Y-.04*s,Z+.07*s,.32,.87,.4,p[3],.088)
      b.i.push(n,n+1,n+2)
    }
  }
  if(blossom){
    const y0=y+s*1.34,w=.213+.141*s
    b.reed(p[1],[[x,y,z,.02],[x+.13,y0,z,.024]],3,.066)
    for(let j=0;j<5;j++){
      const u=cos(j*1.256),v=sin(j*1.256),k=j%2?5:6
      const a=b.v(x+.13,y0,z,.1,1,0,p[5],.066)
      b.v(x+.13+w*(u-v*.64),y0+w*.31,z+w*(v+u*.64),u,1,v,p[k],.087)
      b.v(x+.13+w*1.53*u,y0+w*.81,z+w*1.53*v,u,.63,v,p[6],.095)
      b.v(x+.13+w*(u+v*.61),y0+w*.42,z+w*(v-u*.61),u,.93,v,p[k],.089)
      b.i.push(a,a+1,a+2,a+2,a+3,a)
    }
    b.dab('ffd478',x+.13,y0+.08,z,w*.61,w*.44,w*.61,.07,.066,4)
  }
}

// The meadow shares two painted silhouettes per biome. One position and
// two packed components of a rotated scale replace a whole mesh per tuft.
const meadow = new T.ShaderMaterial({
  uniforms:U,side:T.DoubleSide,vertexColors:true,fragmentShader:paint.fragmentShader,
  vertexShader:`
  attribute vec3 soil;
  attribute vec2 spread;
  attribute float flutter;
  uniform float breeze,clock;
  varying vec3 p,n,c,local;
  void main(){
    mat2 spin=mat2(spread.x,spread.y,-spread.y,spread.x);
    float s=length(spread);
    vec2 base=spin*position.xz;
    local=soil+vec3(base.x,s*position.y,base.y);
    p=local;
    p.x+=flutter*breeze*s*(sin(p.z*.58+clock*2.25)*1.86+.6*sin(p.x*1.83+clock*2.7));
    vec2 facing=spin*normal.xz;
    n=normalize(vec3(facing.x,s*normal.y,facing.y));
    c=color*(.95+.085*sin(soil.x*3.5+soil.z));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
})
function scatter(parent,i,b,positions,scales,name){
  if(!positions.length)return
  const g=new T.InstancedBufferGeometry()
  g.setIndex(b.i)
  for(const [k,a] of [['position',b.p],['color',b.c],['normal',b.n],['flutter',b.f]]){
    g.setAttribute(k,new T.Float32BufferAttribute(a,k==='flutter'?1:3))
  }
  g.setAttribute('soil',new T.InstancedBufferAttribute(new Float32Array(positions),3))
  g.setAttribute('spread',new T.InstancedBufferAttribute(new Float32Array(scales),2))
  g.instanceCount=positions.length/3
  g.boundingSphere=new T.Sphere(new T.Vector3(i.x,i.high*.5,i.z),Math.max(i.rx,i.rz)+4)
  const mesh=new T.Mesh(g,meadow)
  mesh.name=name
  parent.add(mesh)
}
export function border(parent,i,r,open){
  const p=herb[i.id],wheat=i.id==='kites'
  const grass=new Palette(),flower=new Palette()
  const stems=[],turns=[],blooms=[],spins=[]
  blades(grass,p,0,0,0,1,r,false,wheat)
  blades(flower,p,0,0,0,1,r,true,false)
  const phone=matchMedia('(pointer: coarse), (max-width: 700px)').matches
  const n=phone?479:751
  for(let k=0;k<n;k++){
    const a=TAU*r(),d=Math.sqrt(.021+.82*r()),x=i.x+i.rx*d*cos(a),z=i.z+i.rz*d*sin(a)
    if(!open(x,z,1.26,true))continue
    const t=noise(x*.145,z*.156)
    if(t<-.45&&r()>.14)continue
    const bloom=t>.15&&r()>.48
    const count=t>.01?6:4
    for(let j=0;j<count;j++){
      const q=r()*TAU,h=1.23*r(),X=x+h*cos(q),Z=z+h*sin(q),Y=H(X,Z)
      if(Y<.42)continue
      const size=(.27+r()*.48+.13*t)*(wheat?1.36:1)
      const hasFlower=bloom&&j%2===0
      const s=size*(hasFlower?.88:1)
      ;(hasFlower?blooms:stems).push(X,Y,Z)
      ;(hasFlower?spins:turns).push(s*cos(q),s*sin(q))
    }
  }
  const field=new T.Group()
  field.name='Verge'
  scatter(field,i,grass,stems,turns,'Herbs')
  scatter(field,i,flower,blooms,spins,'Blooms')
  parent.add(field)
  return field
}
