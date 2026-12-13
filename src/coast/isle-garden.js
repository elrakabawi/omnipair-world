import {screenTrees} from './tree-view.js'
// Summer Isle • the salt orchards. Decorative geometry follows the playable hill.
// A private seed keeps the rest of the shore identical, including on touch devices.
import {cameraTrunk} from '../figure/camera-trees.js'
import * as T from 'three'
import {Brush, U, paint, rgb, sin, cos, pi} from './atelier.js'
import {heightAt, ISLE} from './land.js'
import {noise} from '../world/noise.js'

const tau = 2*pi
const compact = matchMedia('(pointer: coarse), (max-width: 700px)').matches
const colors = s => s.split(' ').map(rgb)
const jade = colors('152e49 135358 297261 55954c 9abf53 cad572')
const mandarin = colors('432640 812d46 ca3941 f56535 ff953a ffd279')
const flint = colors('56425b 725769 925f59 b18867 c39977')
const straw = colors('906934 c58d39 ebaa42 f7ca63 ffd68c')
const leaves = colors('185158 1b6862 478450 7da447 9cb446')
const petal = colors('ef3547 ff6446 ffc172 bae4e1 8883cc')
const clamp = n => Math.max(0,Math.min(1,n))
const dist = (x,z) => Math.hypot(x-ISLE.x,(z-ISLE.z)*1.2)
const approach = x => 150+1.7*Math.sin(clamp((x-219)/23)*pi)
const road = x => x<242 ? approach(x) : x<250 ? 149 : 149+1.85*sin(clamp((x-250)/18)*pi)-3*clamp((x-260)/8)
const court = (x,z) => Math.hypot(x-276,z-144)
const ochre = rgb('b17750'), dust = rgb('c29268'), violet = rgb('534056')
const trees = [
  // x, z, scale, fruiting
  [225,143,.78,0],[227,162.7,1.02,1],[237,143,.93,1],[239,166,.7,0],
  [243,140,1.12,0],[251,138,.72,1],[255,158,1.04,0],[260,162,.62,1],
  [263,140,.74,1],[276,157,1.2,1],[286,150,1.08,0],[287,139,.8,1],
  [278,133,1.06,0],[271,131,.79,1],[265,170,.77,0],[245,128,.79,0]
]
const towers = [[260,133,2.54],[270,158,1.15]]

function random() {
  let seed = 42286
  return () => (seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296
}

// Interpolate the *rendered* two-metre triangles, including their small offset.
function ground(x,z) {
  const a=2*Math.floor(x/2), b=2*Math.floor(z/2), u=(x-a)/2, v=(z-b)/2
  return -.04+(u+v<1
    ? heightAt(a,b)*(1-u-v)+heightAt(a+2,b)*u+heightAt(a,b+2)*v
    : heightAt(a+2,b+2)*(u+v-1)+heightAt(a+2,b)*(1-v)+heightAt(a,b+2)*(1-u))
}

// The same island footprint as the physical ground. Only tint existing vertices.
function underpaint(tiles,material) {
  const c=new T.Color()
  for(const mesh of tiles){
    const {position:p,color}=mesh.geometry.attributes
    if(p.getX(0)>316 || p.getX(p.count-1)<208 || p.getZ(0)>198 || p.getZ(p.count-1)<102)continue
    mesh.material=material
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
      if(y<1.5||dist(x,z)>51)continue
      const a=noise(x*.19,z*.19),b=noise(x*.46,z*.37)
      const path=Math.abs(z-road(x))
      c.copy(leaves[1]).lerp(leaves[3],clamp(.45+a*.77+b*.45))
      c.lerp(straw[1],clamp(.28+.32*cos(.72*z+.3*x)+.52*b))
      c.lerp(ochre,clamp(1.37-path*.51)*clamp((272-x)*.5))
      c.lerp(dust,clamp((8.2-court(x,z))*.44)*(.7+.23*b))
      c.lerp(violet,clamp(1.3-Math.hypot(x-246,z-151)*.19)*.36)
      for(const [u,v,k] of trees)c.lerp(jade[0],clamp(1.1-Math.hypot(x-u,z-v)/(k*4.4))*.8)
      for(const [u,v,k] of towers)c.lerp(violet,clamp(1.55-Math.hypot(x-u,z-v)/(2.45*k))*.9)
      c.lerp(straw[4],clamp((3.8-y)*.42))
      color.setXYZ(i,c.r,c.g,c.b)
    }
    color.needsUpdate=true
  }
}

// A folded, tapered brushstroke. One ridge catches the breeze and the sun.
function dab(b,c,x,y,z,dx,dy,dz,w,a,wind=0){
  const j=b.f.length, u=cos(a)*w,v=sin(a)*w
  b.p.push(x,y,z, x+.48*dx+u,y+.47*dy,z+.48*dz+v, x+dx,y+dy,z+dz, x+.55*dx-u,y+.51*dy+.16*w,z+.55*dz-v)
  b.n.push(0,.42,.66, .46*cos(a),.84,.46*sin(a), .25,.91,-.3, -.64*cos(a),.58,-.64*sin(a))
  for(const k of [.59,.94,1.02,.77])b.c.push(c.r*k,c.g*k,c.b*k)
  b.f.push(0,wind*.45,wind,wind*.43)
  b.i.push(j,j+1,j+2,j,j+2,j+3)
}

// Wind-pruned citrus. Broad underpainting, then scalloped tips and fruit.
function orchard(b,detail,solid,r,x,z,k,scarlet){
  const c=scarlet?mandarin:jade, y=ground(x,z)
  const at=(u,v,w)=>[x+u*k,y+v*k,z+w*k]
  const stem=(a,d,s,t)=>b.line('513044',at(...a),at(...d),s*k,t*k)
  stem([0,-.45,0],[-.23,1.6,.04],.47,.28)
  stem([-.23,1.6,.04],[.64,3.22,0],.29,.19)
  stem([.64,3.22,0],[1.24,5.2,.21],.22,.083)
  solid.push(cameraTrunk({x,y:y+1.3*k,z,hx:.36*k,hy:1.65*k,hz:.36*k,yaw:0}))
  for(let i=0;i<5;i++){
    const u=x+1.39*k*cos(i*2.4), v=z+1.39*k*sin(i*2.4)
    b.line('673945',at(0,.59,0),[u,ground(u,v)-.12,v],k*.21,k*.066)
  }
  for(let j=0;j<10;j++){
    const a=j*2.4,rad=j===9?.63:1.42+r()*.96, h=3.54+j*.229+r()*.47
    const u=rad*cos(a)+.21*h, v=rad*sin(a)
    const shoulder=[j<4?-.1:.58,j<4?1.95:3.1,0]
    const elbow=[u*.68,h-.96,v*.68]
    stem(shoulder,elbow,.17,.104);stem(elbow,[u,h,v],.112,.048)
    for(let n=0;n<6;n++){
      const theta=n*2.4+.14*j, size=n===5?.18:1.03
      b.rock(c[n===5?4:n%2+1],...at(u+size*cos(theta),h+(n===5?.54:.13*n),v+size*sin(theta)),
        k*(1.14+.32*r()),k*.58,k*.97,[.12,theta,.14],.045)
    }
    for(let i=0;i<(compact?37:72);i++){
      const alpha=r()*tau, t=Math.sqrt(r()), l=.32+.47*r()
      const px=u+2.03*t*cos(alpha),pz=v+1.93*t*sin(alpha), py=h+1.19-.91*t*t+.53*(r()-.5)+.21*cos(alpha)
      const color=c[Math.max(1,Math.min(5,Math.floor(2+2.25*(py-h)+r())))]
      dab(detail,color,...at(px,py,pz),k*l,k*(.27*r()-.06),k*.54*sin(alpha),k*(compact?.28:.204),alpha+pi*.5,.113)
    }
    if(!scarlet)for(let i=0;i<3;i++){
      const alpha=r()*tau
      detail.rock(i?'fd9d23':'e7431d',...at(u+1.38*cos(alpha),h-.14,v+1.32*sin(alpha)),.128*k,.161*k,.128*k)
    }
  }
}

// Lay the rising ferry stair against the slope. The existing loan path takes over at the vault.
function terraces(b,r){
  for(let n=0;n<48;n++){
    const x=219+n*.475,z=approach(x)
    for(let side=-1;side<=1;side++){
      const u=x+.15*r(),v=z+side*.77+.24*(r()-.5)
      const tilt=Math.atan2(ground(u+.34,v)-ground(u-.34,v),.68)
      b.rock(flint[2+Math.floor(3*r())],u,ground(u,v)-.035,v,.49,.103,.59+r()*.28,[0,.05*r(),tilt])
    }
    for(const s of [-1,1]){
      const v=z+s*(1.52+.28*r())
      if(r()>.14)b.rock(flint[n%4],x,ground(x,v),v,.46,.13+.11*r(),.24,[0,.22,r()*.29])
    }
  }
  // Split field walls and courses of sea-worn rock on the steeper banks.
  for(const [x,z,length,bend] of [[223,140,15,1],[227,156,13,.65],[239,144,14,-.48],[251,154,15,.86],[256,144,10,-.7],[274,134,12,.3],[274,154,11,-.65]]){
    for(let j=0;j<length;j++){
      const u=x+j*.72,v=z+bend*sin(j*.4),h=ground(u,v)
      b.rock(flint[j%3],u,h+.03,v,.72,.34+r()*.27,.47,[0,j*.33,.09])
      if(r()>.3)b.rock(leaves[j%4],u+.16,h+.33,v,.64,.23,.38,[0,j,.14])
    }
  }
  // The threshing floor. Broken, low, unsaturated paving keeps attack rings legible.
  for(let row=0;row<6;row++){
    const count=8+row*7
    for(let j=0;j<count;j++){
      if(r()<.17)continue
      const a=tau*(j+.4*(row%2))/count,rad=1.12+row*.92+.12*r()
      const x=276+rad*cos(a),z=144+rad*sin(a)
      const color=(row===4&&j%3===0)?'74605c':flint[r()<.6?2:3]
      const p=ground(x+.44,z)-ground(x-.44,z), q=ground(x,z+.44)-ground(x,z-.44)
      b.rock(color,x,ground(x,z)-.058,z,.62+r()*.24,.12,.52+r()*.16,[-q,0,p])
    }
  }
}

// Weathered timber mooring poles. Two forked streamers lean inland up the ferry stair.
function windsocks(b){
  for(const [x,side,h] of [[222,-1,3.86],[222,1,3.82]]){
    const z=approach(x)+side*2.96, y=ground(x,z)
    b.post('5d3b47',x,y+h*.47,z,.061,.123,h*1.12,8)
    for(const dy of [.32,h-.52,h-.07])b.post('d9904e',x,y+dy,z,.114,.118,.12,8)
    b.petal('f5bd5c',x,y+h+.12,z,.122,.241,.122)
    for(let j=0;j<12;j++){
      const t=j/11, dx=t*1.82, bend=.14*sin(t*5.6)
      const half=.18+.083*t
      for(const s of [-1,1]){
        const split=Math.max(0,t-.65)
        const c=(j===1||j===8)?'ffb65b':s===side?'198b91':'e84c36'
        b.box(c,x+.12+dx,y+h-.23+bend+s*(half*.48+split*.29),z+side*.49*t,
          .224,half-.2*split,.022,[0,-.265*side,.39*cos(t*5.6)],.095*t)
      }
    }
  }
}

// A few distinct drifts, with rows of bent grain on either side of the causeway.
function crops(fields,r){
  const count=compact?4600:8200
  for(let i=0;i<count;i++){
    const x=220+r()*70, z=132+r()*36, y=ground(x,z)
    const lane=Math.abs(z-road(x))
    if(y<1.58||lane<1.61||court(x,z)<7.8||Math.hypot(x-246,z-152)<3.5||Math.hypot(x-268,z-146)<3.6)continue
    const band=sin(.38*x+.32*z)+.64*sin(z*1.29-.91*x)+.36*sin(x*2.4+z*.25)
    const bed=lane>3.5 && lane<10 && (x<240||x>250&&x<268)
    const grain=bed && sin(4.1*(z-.68*sin(.44*x)))>-.24
    if(!grain&&lane>2.7&&band<-.34)continue
    const b=fields[Math.floor((x-220)/17.5)]
    const s=clamp((lane-1.35)*.8)*.59+.32
    const h=(grain?.71:.27)*s*(.75+r()*.56),a=tau*r()
    const w=compact?.139:.103
    for(let j=0;j<(grain?2:3);j++){
      const u=a+j*2.4
      dab(b,leaves[Math.floor(5*r())],x+.072*j,y-.057,z,.18+.24*cos(u),h+.05,.26*sin(u),w,u,.064)
    }
    if(grain){
      dab(b,straw[1],x,y-.06,z,.14,h+.06,0,.037,pi*.5,.074)
      dab(b,straw[2+i%3],x+.14,y+h-.045,z,.19,.32,.047,.092,a,.102)
    }else if(band>.62 && r()<.47){
      const hue=petal[lane<3||band>1.27?i%3:3+i%2]
      const py=y+h+.21
      dab(b,leaves[2],x,y-.04,z,.15,h+.31,0,.032,pi*.5,.039)
      for(let j=0;j<5;j++){
        const t=a+j*tau/5
        dab(b,hue,x+.15,py,z,.181*cos(t),.09+.033*cos(j),.181*sin(t),.104,t+pi*.5,.058)
      }
      dab(b,straw[4],x+.1,py+.034,z,.095,.084,.01,.066,pi*.5,.045)
    }
  }
  // Coral thrift hugs the field walls, with a few pale flowers among the red.
  for(let i=0;i<68;i++){
    const ax=221+r()*44, az=road(ax)+(i%2?1:-1)*(1.84+2.24*r())
    const b=fields[Math.floor((ax-220)/17.5)]
    const c=petal[i%7===0?3:i%3]
    for(let j=0;j<(compact?6:10);j++){
      const x=ax+.74*cos(j*2.4)*r(), z=az+.44*sin(j*2.4)*r(), y=ground(x,z)
      if(Math.hypot(x-246,z-152)<2.75||Math.abs(z-road(x))<1.58)continue
      const h=.22+r()*.31, angle=r()*tau
      dab(b,jade[j%3],x,y-.032,z,.13,h+.072,0,.038,pi*.5,.04)
      for(let s=0;s<4;s++){
        const a=angle+s*pi/2
        dab(b,c,x+.13,y+h,z,.145*cos(a),.102,.145*sin(a),.122,a+pi*.5,.047)
      }
      dab(b,straw[3],x+.08,y+h+.065,z,.108,.057,0,.052,pi*.5,.048)
    }
  }
}

// Coursed limestone skirt, cobalt eyebrows, copper flashings and high glazed lantern.
function watchtower(b,glass,solid,r,x,z,scale){
  const k=scale, y=heightAt(x,z), ink='372744', patina='19777d', copper='a55238', cream='ffc690'
  const ring=(c,v,a,d,h)=>b.post(c,x,y+v*k,z,Math.max(.04,a)*k,d*k,h*k,16)
  const at=(a,d,h)=>[x+sin(a)*d*k,y+k*h,z+cos(a)*d*k]
  const wall=(c,a,d,h,w,t,l)=>b.box(c,...at(a,d,h),w*k,t*k,l*k,[0,a,0])
  const lamp=(a,d,h,w,t)=>glass.box('ffffff',...at(a,d,h),w*k,t*k,.041*k,[0,a,0])
  solid.push({x,y:y+3*k,z,hx:2.04*k,hy:5*k,hz:2.04*k,yaw:0})
  ring('51405b',-.31,2.34,2.62,2.76)
  ring('e9b286',3.54,1.55,2.22,5.28)
  for(let j=0;j<3;j++)for(let i=0;i<16;i++){
    const a=tau*(i+.5*(j%2))/16
    wall(flint[Math.floor(r()*4)],a,2.37-.048*j,.06+j*.36,.88,.338,.156)
  }
  for(const v of [1.03,3.52,6.12]){
    const d=2.39-.123*v
    ring(ink,v-.067,d,d+.035,.15)
    ring(v===3.52?patina:copper,v+.07,d-.052,d,.153)
    ring(cream,v+.169,d-.086,d-.045,.042)
  }
  for(let i=0;i<8;i++){
    const a=(i+.25)*tau/8
    for(let floor=0;floor<2;floor++){
      const h=2.22+2.5*floor, d=2.10-floor*.31
      wall(ink,a,d,h,.65,1.22,.21)
      wall(patina,a,d+.12,h,.54,1.089,.075)
      lamp(a,d+.168,h,.413,.927)
      wall(ink,a,d+.21,h,.045,1.04,.056)
      for(const dh of [-.154,.154])wall(ink,a,d+.21,h+dh,.494,.036,.054)
      wall(copper,a,d+.075,h-.595,.78,.106,.408)
      wall(cream,a,d+.081,h-.53,.79,.04,.42)
      b.shape(new T.TorusGeometry(.274,.083,4,10,pi),ink,...at(a,d+.095,h+.522),k,k,k,[0,a,0])
      b.post(copper,...at(a,d+.149,h+.635),.066*k,.53*k,.325*k,6)
      wall(cream,a,d+.22,h+.43,.72,.046,.26)
      const angle=a+pi/8
      for(let m=0;m<8;m++){
        const u=angle+.34*(r()-.5),v=h+(r()-.47)*1.74
        wall(m%2?'c58368':'edbe93',u,2.343-.127*v,v,.09+.25*r(),.052+.086*r(),.057)
      }
    }
    b.line(ink,at(a,1.53,5.5),at(a,2.17,6.27),k*.073,k*.099,6)
  }
  ring(ink,6.32,2.36,1.68,.315)
  ring(patina,6.5,2.39,2.39,.119)
  ring(cream,6.591,2.33,2.32,.068)
  ring(ink,7.33,1.57,1.64,1.5)
  for(let i=0;i<16;i++){
    const a=tau*i/16
    lamp(a,1.636,7.38,.56,1.35)
    b.post(ink,...at(a+pi/16,1.691,7.24),.053*k,.093*k,1.68*k,6)
    b.line(copper,at(a,2.17,6.57),at(a,2.17,7.07),.027*k,.051*k,5)
    b.line(ink,at(a,2.17,7.07),at(a+pi/8,2.17,7.07),.039*k,.039*k,5)
  }
  ring(ink,8.16,2.34,2.38,.19)
  for(let i=0;i<6;i++){
    const d=2.46*(1-i/6)**1.39
    const upper=2.46*(1-(i+1)/6)**1.39
    ring(i%2?'146677':'194763',8.46+i*.33,upper,d,.391)
    ring(i%2?patina:'bc734b',8.275+i*.33,d+.014,d+.047,.064)
  }
  b.line(ink,at(0,0,9.94),at(0,0,11.5),.077*k,.027*k)
  b.petal(cream,...at(0,0,11.48),k*.11,k*.23,k*.109)
  for(let j=0;j<14;j++){
    const t=j/14
    b.box(j===1||j===12?'ffc463':'cf3240',x+(t*2.41+.076)*k,y+(11.12+.1*sin(t*6))*k,z,
      k*.193,k*(.55-.45*t),k*.029,[0,0,.26*cos(6*t)],.11*t)
  }
}

function panes(parent,glass){
  const mesh=glass.mesh(parent)
  mesh.material=new T.ShaderMaterial({
    uniforms:U,
    vertexShader:`varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float phase;uniform sampler2D pigment;varying vec3 p;
      void main(){
        float light=1.-smoothstep(.13,.52,sin(3.14159*phase));
        float brush=texture2D(pigment,p.xz*.15+p.y*vec2(.16,.36)).r;
        float fleck=.5+.5*sin(dot(p,vec3(-.54,2.95,.61))+brush*1.7);
        vec3 glass=mix(vec3(.052,.138,.24),vec3(.49,.83,.86),fleck*.77+brush*.2);
        vec3 gold=mix(vec3(.93,.34,.075),vec3(1.,.97,.54),fleck);
        vec3 col=mix(glass,gold,light);
        gl_FragColor=vec4(mix(col,vec3(.58,.51,.64),smoothstep(50.,345.,distance(p,cameraPosition))*.55),1.);
      }`
  })
}

// One local depth bake for the midday tree and tower silhouettes. Reuse the shore's
// paint program and time uniforms without modifying its shadow map or its seed.
function localLight(renderer,group){
  const size=compact?768:1024
  const target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size)})
  const cam=new T.OrthographicCamera(-46,46,46,-46,1,138)
  const centre=new T.Vector3(257,8,150)
  cam.position.copy(centre).add(new T.Vector3(-17,65,-48))
  cam.lookAt(centre)
  cam.updateMatrixWorld()
  const depth=new T.MeshBasicMaterial({side:T.DoubleSide})
  const previous=renderer.getRenderTarget()
  group.overrideMaterial=depth
  renderer.setRenderTarget(target)
  renderer.clear()
  renderer.render(group,cam)
  renderer.setRenderTarget(previous)
  group.overrideMaterial=null
  depth.dispose()
  return new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,
    uniforms:{...U,lightVP:{value:new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)},depthMap:{value:target.depthTexture}},
    vertexShader:paint.vertexShader,fragmentShader:paint.fragmentShader})
}

// Subtle moving foot contact across the grass and worn paving, without a live shadow pass.
function contact(scene){
  const g=new T.PlaneGeometry(1.76,1.56,4,4).rotateX(-pi/2)
  const position=g.attributes.position
  const shadow=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
    vertexShader:`varying vec2 tc;
      void main(){tc=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 tc;uniform float strength;
      void main(){gl_FragColor=vec4(.054,.028,.114,strength*pow(max(0.,1.-dot(tc,tc)),2.));}`
  }))
  shadow.frustumCulled=false
  scene.add(shadow)
  return (p,d)=>{
    shadow.visible=d<49&&p.y>.85
    if(!shadow.visible)return
    const x=p.x+.09,z=p.z+.18
    const y=ground(x,z)
    shadow.position.set(x,y,z)
    shadow.material.uniforms.strength.value=.57*clamp(1.13-(p.y-y)*.61)
    for(let i=0;i<position.count;i++){
      const px=x+position.getX(i),pz=z+position.getZ(i)
      const lift=(px<242&&Math.abs(pz-road(px))<1.7)||court(px,pz)<7 ? .091 : .048
      position.setY(i,ground(px,pz)-y+lift)
    }
    position.needsUpdate=true
  }
}

// Pack leaf normals and pigment like the shore meadow. Keep nearby detail in
// sections so walking up from the dock never submits the entire harvest.
function plot(scene,b,material){
  const g=new T.BufferGeometry()
  const normals=new Int8Array(b.n.length), tint=new Uint8ClampedArray(b.c.length)
  for(let i=0;i<normals.length;i++){
    normals[i]=Math.round(b.n[i]*127)
    tint[i]=b.c[i]*255
  }
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  g.setAttribute('color',new T.BufferAttribute(tint,3,true))
  g.setAttribute('flutter',new T.BufferAttribute(Uint8Array.from(b.f,v=>v*255),1,true))
  g.setIndex(b.i)
  const mesh=new T.Mesh(g,material)
  scene.add(mesh)
  return mesh
}

export function isleGarden(scene,renderer,groundTiles,solid){
  const r=random(),island=new T.Scene()
  const stone=new Brush(), glass=new Brush(), grove=new Brush()
  const fields=Array.from({length:4},()=>new Brush())
  for(const tower of towers)watchtower(stone,glass,solid,r,...tower)
  for(const args of trees)orchard(grove,fields[Math.floor((args[0]-220)/17.5)],solid,r,...args)
  terraces(stone,r)
  windsocks(stone)
  const hard=stone.mesh(island),wood=grove.mesh(island)
  const material=localLight(renderer,island)
  hard.material=wood.material=material
  screenTrees(wood)
  underpaint(groundTiles,material)
  scene.add(hard,wood)
  panes(scene,glass)
  const leafEnds=fields.map(b=>b.f.length)
  crops(fields,r)
  const plots=fields.map((b,i)=>screenTrees(plot(scene,b,material),[[0,leafEnds[i]]]))
  const shadow=contact(scene)
  return feet=>{
    const d=dist(feet.x,feet.z)
    shadow(feet,d)
    for(let i=0;i<plots.length;i++)
      plots[i].visible=d<76&&Math.abs(228.75+i*17.5-feet.x)<(compact?35:41)
    wood.visible=d<166
  }
}
