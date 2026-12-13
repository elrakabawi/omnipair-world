import * as T from 'three'
import {human} from '../coast/human-cast.js'
import {sculpt} from '../coast/beast-art.js'
import {sin,cos,pi,rgb,U} from '../coast/atelier.js'
import {Palette} from '../coast/atoll-ink.js'
const mint=rgb('62efff').multiplyScalar(1.29),gold=rgb('ffc554').multiplyScalar(1.19)
const bones=root=>Object.fromEntries(root.getObjectByProperty('isSkinnedMesh',true).skeleton.bones.map(b=>[b.name,b]))
function flightWing(parent,s){
  const b=new Palette()
  const p=(x,y,z)=>[s*x,y,z]
  b.reed('163056',[[...p(0,0,0),.138],[...p(.58,.28,.06),.166],[...p(1.42,.55,.17),.138],[...p(1.94,.65,.38),.047]],7)
  for(let tier=0;tier<3;tier++){
    const count=tier?8:11
    for(let j=0;j<count;j++){
      const t=j/(count-1),x=.11+1.44*t,y=t*.49,z=.11+.071*tier+.05*t
      const length=(1.11+t*.56)*(1-tier*.274)
      const dx=(.15+.69*t)*length,dz=(.91-.52*t)*length,dy=(-.68+1.04*t)*length
      const c=tier===0?['183078','2459ba','3898be',mint]:tier===1?['182259','154188','127a90','48cede']:['232351','295781','e47d37','ffd477']
      const root=(v,w,col)=>[...p(x+dx*v,y+dy*v+.113*sin(pi*v),z+dz*v),w,col]
      b.vane([root(0,.113,c[0]),root(.37,.17,c[1]),root(.78,.118,c[2]),root(.91,.078,c[3]),root(1,0,c[2])],[s*(1-t*.43),-.68*t,-.46*t],.045)
    }
  }
  b.reed('faa949',[[...p(0,.03,.22),.083],[...p(.83,.27,.35),.083],[...p(1.42,.49,.38),.059],[...p(2.01,.78,.51),.012]],6)
  b.dab(mint,...p(1.04,.44,.37),.094,.117,.088)
  return b.mesh(parent,s*.17,.42,.06)
}
function trailingSilk(parent){
  const b=new Palette()
  for(const s of [-1,1]){
    const path=[]
    for(let j=0;j<14;j++){
      const t=j/13
      path.push([s*(.12+.34*t+.094*sin(9*t)),.43-.59*t+.13*sin(6*t),.14+1.71*t,.144*(1-.15*t-.83*t**4),j===11?'efb547':j%3===0?'144396':'225db6'])
    }
    b.vane(path,[1,0,0],.24)
  }
  return b.mesh(parent)
}
export function actors(scene){
  const body=new T.Group(),pilot=new T.Group()
  scene.add(body);body.add(pilot)
  const avatar=human(pilot,2)
  pilot.position.set(0,-1.04,0);pilot.rotation.y=pi
  const joints=bones(pilot)
  const wings=[flightWing(body,-1),flightWing(body,1)]
  const silk=trailingSilk(body)
  const foe=sculpt('vampire'),king=bones(foe)
  const impact=foe.getObjectByProperty('isSkinnedMesh',true).material.uniforms.impact
  scene.add(foe)
  const armor=new T.Group()
  for(const a of [-1,1]){
    const b=new Palette()
    for(let j=0;j<4;j++){
      const wire=[]
      for(let k=0;k<10;k++){
        const theta=pi*(j*.5+k*.036)
        wire.push([1.76*cos(theta),1.76*sin(theta),0,k===0?.076:.03])
      }
      b.reed(a===1?gold:mint,wire,4)
    }
    const hoop=b.mesh(armor);hoop.rotation.y=.48*a
  }
  scene.add(armor)
  const jewel=new Palette()
  jewel.petal(gold,0,.34,.614,.19,.333,.144)
  jewel.ring('e7892a',0,.34,.608,.318,.033)
  jewel.mesh(king.torso)
  // The captive sun peels free as the thief folds, then rises over the gardens.
  const dawn=new Palette()
  dawn.ball(white,0,0,0,.71,.71,.71)
  dawn.ring(gold,0,0,0,.91,.047)
  for(let j=0;j<18;j++){
    const a=j*pi/9,u=cos(a),v=sin(a)
    const d=j%2?1.35:1.83
    dawn.vane([[.91*u,.91*v,0,.109,gold],[d*u,d*v,-.17,.002,white]],[-v,u,0])
  }
  const aureole=dawn.mesh(scene)
  return (s,t)=>{
    const ready=s.mode==='ready',victory=s.mode==='won'
    const boost=s.dash/.46,cut=s.strike/(s.step===2?.44:.32),push=sin(cut*pi)
    const vertical=Math.abs(s.dir)===2,hand=Math.sign(s.dir)
    const flap=sin(t*5.57+boost*1.8),speed=boost+.56*push
    const lift=s.y+.097*sin(t*3.9)
    const fold=Math.min(1,boost*.72+push*.89+s.impact*2.94)
    const bearing=ready?0:.78
    aureole.visible=victory
    if(victory){
      const k=1-Math.exp(-2.18*s.age)
      aureole.position.set(s.ex+(s.x+2.48-s.ex)*k,s.ey+1+(s.y+1.28-s.ey)*k,-s.ez+(s.ez-4.6)*k)
      aureole.rotation.z=s.age*.67
      aureole.scale.setScalar(.3+k*.78)
    }
    body.position.set(s.x,lift,-push*.39-.27*boost)
    body.rotation.set(-.51-.48*speed-.028*s.vy+(vertical?.32*hand*push:0),-.045*s.vx-(vertical?0:hand*.74*push),s.bank*.69+(vertical?0:hand*.45*push)+flap*.039,'ZYX')
    if(s.mode==='lost')body.rotation.z+=Math.min(1,s.age)*1.04
    avatar.pose(t)
    joints.Neck.rotation.x=-.39-.17*speed
    for(const [j,side] of ['R','L'].entries()){
      const sign=j?1:-1
      joints['Shoulder_'+side].rotation.set(.34-.69*push,.1*sign,sign*(.88-.51*speed+.065*flap))
      joints['Elbow_'+side].rotation.x=-.29-.44*push
      joints['Thigh_'+side].rotation.x=.03+sign*.24+.17*sin(t*4+j*.5)
      joints['Shin_'+side].rotation.x=.59+.17*sign+.44*push
      wings[j].rotation.set(.31+.13*sin(t*5.57+.54),sign*(fold*.48-.09),sign*(.27*flap-.14-fold*.88),'ZYX')
      wings[j].scale.set(1-fold*.17,1-fold*.17,1-fold*.17)
    }
    silk.rotation.x=.59+.079*sin(4*t)+boost*.17
    silk.scale.set(1.27,1,1.17+boost*.22)
    const charge=s.shot?Math.max(0,s.shot.life/s.shot.total):0
    const fall=victory?Math.min(1,s.age*1.39):0,hit=s.impact/.28
    const scale=1.49*(1-fall*fall)
    armor.visible=s.mode==='play'&&!!(s.lock||s.unlock>.28)
    if(armor.visible){
      armor.rotation.z=(s.lock<0?-1:1)*t*1.2
      armor.scale.setScalar(s.lock?1+s.block:1+(.58-s.unlock)*4.2)
      armor.position.set(s.ex,s.ey+.92,-s.ez)
    }
    foe.visible=scale>.01
    foe.position.set(s.ex,s.ey+bearing-1.47*scale-fall,-s.ez-.42*hit)
    foe.scale.setScalar(Math.max(.001,scale))
    foe.rotation.set(.15+.29*charge-.36*hit+.65*fall,.095*sin(t*1.06)-.045*(s.ex-s.x),.12*cos(t*3.1)-.41*hit+.53*fall)
    const beat=sin(t*(ready?3.71:5.26))
    king.torso.rotation.x=.17*beat-.18*charge
    king.head.rotation.x=.03+.15*charge-.078*beat
    king.jaw.rotation.x=.09+charge*.53+hit*.34
    impact.value=hit
    for(const a of [-1,1]){
      king['wing'+a].rotation.set(.13,a*(.42*beat+.31),a*(beat*.28-.13+.43*charge-.66*fall))
      king['fan'+a].rotation.y=a*.41*cos(t*5.26)
      king['arm'+a].rotation.set(-.51-.79*charge,.11*a,a*(.62+.31*beat+.52*charge))
      king['elbow'+a].rotation.x=-.41-.51*charge
      king['leg'+a].rotation.x=-.22+a*.14*sin(t*3.5)
      king['knee'+a].rotation.x=.67+a*.13
    }
  }
}

function crescent(c,size){
  const b=new Palette()
  for(let j=0;j<=42;j++){
    const t=j/42,a=(t-.5)*pi*1.49,h=sin(pi*t)
    const k=b.f.length
    for(const [r,col] of [[1-.215*h,'224783'],[1-.098*h,c],[1,white]]){
      b.v(size*r*cos(a),size*r*sin(a),-.7*h,0,.35,1,col)
    }
    if(j)b.join(k-3,k,3,false)
  }
  return b
}
const white=rgb('fffdd8').multiplyScalar(1.35)
export function effects(scene){
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({vertexColors:false}),260)
  scene.add(sparks);sparks.frustumCulled=false
  const dummy=new T.Object3D(),pool=Array.from({length:260},()=>({life:0}))
  const palette=[0xff6543,0x79fff0,0xffcf54,0xfff6c3,0x7ed9ff].map(c=>new T.Color(c))
  let cursor=0
  function emit(x,y,z,vx,vy,vz,life,w,c){
    const p=pool[cursor++%pool.length]
    Object.assign(p,{x,y,z,vx,vy,vz,life,max:life,w,c})
  }
  function burst(x,y,z,strength){
    const count=strength===3?160:strength===2?77:35
    for(let i=0;i<count;i++){
      const a=i*2.4,d=Math.random()*8+2
      emit(x,y,z,d*cos(a),d*sin(a),5*Math.random()+1,
        (strength===3?1.65:.54)*(.47+Math.random()),.025+.071*Math.random(),strength<0?0:strength===0?1:1+i%4)
    }
  }
  const slashes=[crescent(mint,1.91).mesh(scene),crescent(gold,2.61).mesh(scene)]
  const bolt=new Palette()
  const red=rgb('ff2924').multiplyScalar(1.4)
  bolt.dab(red,0,0,0,.47,.46,.54)
  for(let j=0;j<7;j++){
    const a=j*pi/3.5
    bolt.vane([[.49*cos(a),.49*sin(a),0,.18,'74123f'],[.74*cos(a+.55),.74*sin(a+.55),-.61,.23,red],[1.17*cos(a+.79),1.17*sin(a+.79),-2,.01,gold]],[-sin(a),cos(a),0])
  }
  const fire=bolt.mesh(scene)
  let carry=0
  function tick(s,t,dt){
    carry+=dt*(s.dash>0?173:49)
    while(carry>1){
      carry--
      const a=cursor%2?1:-1
      emit(s.x+a*(.71+Math.random()*1.61),s.y+.32*Math.random()-.27,.67,a*.31,.28,7+Math.random()*7,.39,.018+Math.random()*.019,cursor%3?1:3)
    }
    for(let j=0;j<2;j++){
      const m=slashes[j]
      m.visible=s.strike>0&&j===(s.step===2?1:0)
      if(!m.visible)continue
      const t=1-s.strike/(j?.44:.32),d=s.dir
      m.position.set(s.x+(s.ex-s.x)*t,s.y+(s.ey+.81-s.y)*t,-Math.min(9,s.ez)*t)
      m.rotation.set(.31,-.39,(Math.abs(d)===2?d*pi/4:d<0?pi:0)+(t-.5)*1.9*Math.sign(d))
      m.scale.setScalar(.62+sin(pi*t)*.35)
    }
    fire.visible=!!s.shot
    if(s.shot){
      const {x,y,ax,ay,az,total,life}=s.shot
      const w=1-life/total
      fire.position.set(ax+(x-ax)*w,ay+.79+(y-ay-.79)*w,az*(1-w))
      fire.rotation.z=t*9.3
    }
    let n=0
    for(const p of pool)if(p.life>0){
      p.life-=dt
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt
      const k=p.w*Math.max(0,p.life/p.max)
      dummy.position.set(p.x,p.y,p.z);dummy.scale.set(k,k*3,k*.95)
      dummy.rotation.set(t*6.72,0,Math.atan2(-p.vx,p.vy))
      dummy.updateMatrix();sparks.setMatrixAt(n,dummy.matrix);sparks.setColorAt(n++,palette[p.c])
    }
    sparks.count=n;sparks.instanceMatrix.needsUpdate=true
    if(n)sparks.instanceColor.needsUpdate=true
  }
  return {tick,burst,clear:()=>pool.forEach(p=>p.life=0)}
}
