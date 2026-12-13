import * as T from 'three'
import {human} from '../coast/human-cast.js'
import {sculpt} from '../coast/beast-art.js'
import {Brush,rgb,paint} from '../coast/atelier.js'
const {sin,cos,PI}=Math
const v=(...a)=>new T.Vector3(...a)
const gold=rgb('ffbd56'),mint=rgb('43fff1'),red=rgb('ff3552'),white=rgb('fff1ac')
const flare=new T.CanvasTexture((()=>{
  const el=document.createElement('canvas');el.width=el.height=96
  const g=el.getContext('2d'),s=g.createRadialGradient(48,48,0,48,48,48)
  for(const [f,c] of [[0,'#fff'],[.16,'#fffc'],[.4,'#fff4'],[1,'#fff0']])s.addColorStop(f,c)
  g.fillStyle=s;g.fillRect(0,0,96,96)
  return el
})())
function glow(scene,c,size){
  const s=new T.Sprite(new T.SpriteMaterial({color:c,map:flare,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
  s.scale.set(size,size,1);scene.add(s);return s
}
function star(scene,camera){
  const body=new T.Group()
  const aura=glow(body,gold,2.3)
  const bodyShape=new T.Shape()
  for(let j=0;j<10;j++){
    const a=PI*j/5,r=j%2?.185:.408
    const x=sin(a)*r,y=cos(a)*r
    if(!j)bodyShape.moveTo(x,y);else bodyShape.lineTo(x,y)
  }
  bodyShape.closePath()
  const cut=new T.ExtrudeGeometry(bodyShape,{depth:.056,bevelSize:.02,bevelThickness:.021,bevelSegments:1})
  const core=new T.Mesh(cut,new T.MeshBasicMaterial({color:gold}))
  const inset=new T.Mesh(cut,new T.MeshBasicMaterial({color:white}))
  inset.scale.setScalar(.66);inset.position.z=.052
  const border=new T.Mesh(cut,new T.MeshBasicMaterial({color:rgb('25152e')}))
  border.scale.setScalar(1.19);border.position.z=-.084
  core.add(inset,border)
  body.add(core);scene.add(body)
  const glass=new T.Mesh(new T.CircleGeometry(.645,56),new T.MeshBasicMaterial({
    color:rgb('160e30'),transparent:true,opacity:.975,depthWrite:false,side:T.DoubleSide}))
  glass.renderOrder=-1
  body.add(glass)
  const thorn=new Brush()
  for(let n=0;n<11;n++){
    const a=n*2*PI/11
    thorn.petal('ff223e',sin(a)*.265,cos(a)*.265,0,.172,.43,.148,[.44,0,-a])
    thorn.petal('341433',sin(a)*.265,cos(a)*.265,.081,.111,.344,.162,[.34,0,-a])
  }
  const spike=thorn.mesh(body)
  const streak=new T.InstancedMesh(new T.OctahedronGeometry(.143),new T.MeshBasicMaterial({color:mint}),24)
  streak.frustumCulled=false;scene.add(streak)
  const path=Array.from({length:24},()=>v()),dummy=new T.Object3D()
  let prev=false
  return (p,t,mode,power,dt)=>{
    const on=!!p
    body.visible=streak.visible=on
    if(!on){prev=false;return}
    const thorn=mode==='thorn',returning=mode==='return'
    const c=thorn?red:returning?(power===2?gold:mint):mode==='held'&&!power?mint:gold
    if(!prev)for(const q of path)q.copy(p)
    prev=true
    body.position.copy(p);core.rotation.z=mode==='held'?.16*sin(3*t):t*2.7;spike.rotation.z=-t*5
    body.quaternion.copy(camera.quaternion)
    glass.visible=mode==='held'
    glass.position.z=-.067
    core.material.color.copy(power===2?gold:mode==='held'?mint:gold)
    inset.material.color.copy(power===2?white:mode==='held'?mint:white)
    core.visible=!thorn;spike.visible=thorn
    aura.material.color.copy(c);aura.material.opacity=mode==='held'?.39:.75
    body.scale.setScalar((mode==='held'?(power===2?1.085:1):power===2?1.56:1)+.021*sin(t*16))
    streak.visible=mode!=='held'
    streak.material.color.copy(c)
    for(let j=0;j<path.length;j++){
      const m=j/path.length
      path[j].lerp(j?path[j-1]:p,1-Math.exp(-dt*65))
      dummy.position.copy(path[j]);dummy.position.y+=.116*sin(22*m+t*7)
      dummy.position.x+=.144*cos(m*22+t*7)
      dummy.scale.setScalar((1-m)*(power===2?1.42:1))
      dummy.rotation.z=t+j*.61
      dummy.updateMatrix();streak.setMatrixAt(j,dummy.matrix)
    }
    streak.instanceMatrix.needsUpdate=true
  }
}
// A pleated mantle with woven selvedges. Cloth trails the previous step,
// the shoulder pin stays in place and the folds travel down to the hem.
function nightSilk(root){
  const cuts=40,rows=32,xyz=[],dye=[],tri=[]
  const shadow=rgb('10245e'),azure=rgb('379fce'),gilt=rgb('ffc76b')
  for(let i=0;i<=rows;i++)for(let j=0;j<=cuts;j++){
    const u=2*j/cuts-1,t=i/rows,k=i*(cuts+1)+j
    xyz.push(0,0,0)
    const h=.56+.21*cos(u*13.5+t*1.4)+.085*sin(t*11+14*u)+.087*sin(j*32+i*17)+.063*sin(73*j)
    const color=shadow.clone().lerp(azure,h)
    const emblem=Math.abs(Math.hypot(u,.98*(t-.296)*3.6)-.368)<.049||Math.abs(u)*.37+Math.abs(t-.296)<.064
    if(emblem||j===0||j===cuts||i===rows||i===rows-3&&j%2===0)color.copy(gilt)
    dye.push(color.r,color.g,color.b)
    if(i&&j)tri.push(k-cuts-2,k-cuts-1,k,k-cuts-2,k,k-1)
  }
  const geo=new T.BufferGeometry()
  const pos=new T.Float32BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',new T.Float32BufferAttribute(dye,3))
  geo.setAttribute('flutter',new T.Float32BufferAttribute(new Float32Array(xyz.length/3),1))
  geo.setIndex(tri)
  const fabric=new T.Mesh(geo,paint)
  fabric.frustumCulled=false;root.add(fabric)
  let lag=0
  return (time,trail,dt,cast)=>{
    lag=T.MathUtils.damp(lag,trail*.31,7,dt)
    for(let i=0;i<=rows;i++){
      const t=i/rows,a=t*t
      for(let j=0;j<=cuts;j++){
        const u=2*j/cuts-1
        const sweep=a*(.163*sin(4*t-time*2.83)+lag)
        const x=u*(.243+.293*t)+sweep
        const y=1.5-t*(1.293-.105*u*u)+a*(.056*cos(u*7+time*2.2)+.189*Math.abs(lag)+.071*cast)
        const z=-.204-.226*t-.072*(1-u*u)-(.044+.049*t)*cos(13*u+.84*t)-.151*a*(1+sin(5*t-time*3.2))
        pos.setXYZ(i*(cuts+1)+j,x,y,z)
      }
    }
    pos.needsUpdate=true;geo.computeVertexNormals()
  }
}
export function duet(scene,camera){
  const moth=sculpt('wisp')
  scene.add(moth)
  const part=k=>moth.getObjectByName(k)
  const torso=part('torso'),head=part('head'),skin=part('WispSkin')
  const eyes=part('eyes'),tail=part('tail'),pennon=part('pennon')
  const wings=[-1,1].map(s=>({s,wing:part('wing'+s),fan:part('fan'+s),hem:part('hem'+s),antenna:part('antenna'+s)}))
  const hero=new T.Group()
  scene.add(hero)
  const caster=human(hero,0)
  const find=name=>hero.getObjectByName(name)
  const spine=find('Spine')
  const arms=['L','R'].map(k=>({arm:find('Shoulder_'+k),elbow:find('Elbow_'+k)}))
  const silk=nightSilk(hero)
  const legs=['L','R'].map(k=>({hip:find('Thigh_'+k),knee:find('Shin_'+k)}))
  const ward=new T.Group()
  const circle=new Brush()
  for(const r of [.767,.82])circle.ring(rgb('76fff4').multiplyScalar(1.3),0,0,0,r,.012)
  for(let j=0;j<24;j++){
    const a=j/24*PI*2
    circle.petal('ffebb1',.82*sin(a),.82*cos(a),0,.021,j%6?.055:.23,.016,[0,0,-a])
  }
  circle.mesh(ward)
  const field=glow(ward,mint,2.15)
  field.material.opacity=.33;scene.add(ward)
  const shadow=new T.Mesh(new T.PlaneGeometry(2.62,1.46),new T.MeshBasicMaterial({map:flare,transparent:true,depthWrite:false,color:rgb('0b0a27')}))
  shadow.rotation.x=-PI/2;scene.add(shadow)
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const lamp=glow(scene,gold,1.51-i*.081)
    lamp.material.opacity=.48
    lamp.position.set(side*(5.47+.2*i),.739,1.07-i*1.42)
  }
  const particles=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),376)
  particles.frustumCulled=false;scene.add(particles)
  const bits=Array.from({length:376},(_,i)=>({p:v(Math.random()*22-11,Math.random()*8,-10+Math.random()*16),d:v(),life:0,n:i}))
  const dummy=new T.Object3D()
  const flame=glow(scene,gold,3.78),sparks=[star(scene,camera),star(scene,camera)]
  const source=v(),dest=v(),p=v(),q=v()
  let cursor=152
  function burst(at,c,count=54){
    for(let j=0;j<count;j++){
      if(cursor>=bits.length)cursor=152
      const b=bits[cursor++],a=Math.random()*2*PI,s=1+Math.random()*6
      b.p.copy(at);b.d.set(cos(a)*s,sin(a)*s+1.78,Math.random()*5-2.5)
      b.life=.52+Math.random()*.69
      particles.setColorAt(b.n,j%3?c:white)
    }
    particles.instanceColor.needsUpdate=true
  }
  for(let i=0;i<152;i++)particles.setColorAt(i,i%3?gold:mint)
  let hand=0
  function event(type,s){
    if(type==='catch')burst(dest,mint,40)
    if(type==='cast')burst(dest,s.power===2?gold:mint)
    if(type==='hit')burst(source,s.power===2?gold:mint,80)
    if(type==='miss')burst(hero.position.clone().add(v(0,1,0)),red)
    if(type==='win')burst(source,gold,170)
    if(type==='move')burst(hero.position,mint,21)
    if(type==='start')for(const b of bits)b.life=0
  }
  function update(s,t,dt,win){
    const z=3.52,x=s.x
    const hit=s.flash,fly=s.stage==='flight',holding=s.stage==='held',back=s.stage==='return'
    const aim=s.stage==='wind'?s.u:0
    const xMoth=sin(.82*t)*1.12
    const flap=sin(t*5.46+hit),lift=.181*sin(t*2.73)
    moth.scale.setScalar(3.61-2.56*win)
    moth.position.set(xMoth,3.71-1.36*moth.scale.y+lift+hit*.38+win*.32,-6.46-1.13*hit+win*2.1)
    moth.rotation.set(-.244*hit+.164*aim,-.088*xMoth,.075*sin(t*1.75)+.111*hit)
    skin.material.uniforms.impact.value=hit*.96
    torso.rotation.x=.101*flap-.28*hit
    head.rotation.set(.058+.072*sin(t*1.52),.075*(x-xMoth),.085*sin(t*1.4))
    eyes.scale.y=Math.max(.061,1-Math.max(0,sin(2.1*t)-.992)*120-.52*aim)
    tail.rotation.set(.21*sin(3*t),.18*sin(t*3),.19*cos(2*t));pennon.rotation.z=.48*sin(t*3+.61)
    for(const {s,wing,fan,hem,antenna} of wings){
      wing.rotation.set(.11*cos(t*5.46),s*(.193+.516*flap+.16*hit),s*(.124*flap+.246*aim-.281*hit))
      fan.rotation.y=s*.21*sin(t*5.46-1.21);hem.rotation.x=.19*sin(t*5.46-1)
      antenna.rotation.z=s*.114*sin(t*3.32)
    }
    hero.position.set(x,.052+.25*s.glide,z)
    shadow.position.set(x,.062,z)
    hero.rotation.set(-.26*s.hurt,PI+(x-xMoth)*.077,.19*s.glide*(s.lane*3.11-x))
    caster.pose(t)
    hand=T.MathUtils.damp(hand,(s.down||holding)?1:0,22,dt)
    const fire=back?Math.max(0,1-s.u*2.2):0
    for(let j=0;j<2;j++){
      const m=j?1:-1
      arms[j].arm.rotation.set(-.29-hand*1.14-1.25*fire,0,-m*(.39+.38*hand+.26*fire))
      arms[j].elbow.rotation.set(-.61-.43*hand,0,m*.16)
    }
    spine.rotation.x+=.218*fire-.071*hand
    silk(t,s.lane*3.11-x,dt,fire)
    for(let j=0;j<2;j++){
      legs[j].hip.rotation.z=(j?1:-1)*(.103+s.glide*.242)
      legs[j].knee.rotation.x+=s.glide*(j?.62:.44)
    }
    source.set(xMoth,3.46+lift,-5.02)
    dest.set(x+.835,2.48+hero.position.y,2.96)
    ward.position.copy(dest);ward.rotation.z=-t*.85;ward.scale.setScalar(.72+.11*hand+.062*sin(t*4))
    ward.visible=s.play&&s.down&&!holding
    flame.position.copy(source);flame.material.color.copy(s.thorn?red:gold)
    flame.material.opacity=aim*.76+hit*.91
    const u=s.u
    const bolt=(pos,lane)=>{
      if(fly){
        pos.copy(source).lerp(q.set(lane*3.11+.835,2.54,2.96),u)
        pos.y+=sin(PI*u)*.77
      }else if(back){
        pos.copy(s.origin).lerp(source,u)
        pos.x+=sin(PI*u)*1.2;pos.y+=sin(PI*u)*1.4
      }else pos.copy(dest)
      return pos
    }
    if(holding)s.origin.copy(dest)
    sparks[0](fly||holding||back?bolt(p,s.target):null,t,s.thorn?'thorn':s.stage,s.power,dt)
    sparks[1](fly&&s.second!=null?bolt(p,s.second):null,t,'thorn',0,dt)
    for(const b of bits){
      if(b.n<152){
        b.p.x+=dt*(.32+.16*cos(t+b.n));if(b.p.x>11)b.p.x=-11
        dummy.position.copy(b.p);dummy.position.y+=sin(t*1.21+b.n)*.51
        const h=.016+.012*cos(t*2+b.n)
        dummy.scale.set(h,h*(b.n%4?1.62:3.2),h)
      }else if(b.life>0){
        b.p.addScaledVector(b.d,dt)
        b.life-=dt;b.d.y-=dt*6.2
        dummy.position.copy(b.p);dummy.scale.set(.047,.16,.034).multiplyScalar(Math.max(0,b.life))
      }else dummy.scale.setScalar(0)
      dummy.rotation.set(.32,t*2+b.n,t*2+b.n)
      dummy.updateMatrix();particles.setMatrixAt(b.n,dummy.matrix)
    }
    particles.instanceMatrix.needsUpdate=true
    return {source,dest}
  }
  return {update,event}
}
