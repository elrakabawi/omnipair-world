import * as T from 'three'
import {court} from './court.js'
import {duet} from './duet.js'
import {score} from './sound.js'
import {createHUD} from './hud.js'

const canvas=document.querySelector('#world')
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.outputColorSpace=T.LinearSRGBColorSpace
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,270)
const arena=court(scene),actors=duet(scene,camera),music=score(),hud=createHUD(camera,music)
const less=matchMedia('(prefers-reduced-motion: reduce)').matches
const s={origin:new T.Vector3(),stage:'title',lane:0,x:0,glide:0,flash:0,hurt:0,u:0,t:0,age:0,down:false,
  play:false,paused:false,score:0,hp:12,heart:3,power:0,thorn:false,target:0,second:null,streak:0,turn:0,time:0,message:'',msgAge:0}
const held=new Set()
const event=k=>{actors.event(k,s);music.event(k,s)}
const stage=(name,len=1)=>{s.stage=name;s.age=s.u=0;s.duration=len}
const message=(text,ttl=.65)=>{s.message=text;s.msgAge=ttl}
const rnd=a=>a[Math.floor(Math.random()*a.length)]
function castTurn(){
  s.power=0;s.second=null
  s.thorn=s.turn%4===2||s.hp<=5&&s.turn%4===0
  if(s.thorn){
    s.target=s.lane
    if(s.hp<=6)s.second=rnd([-1,0,1].filter(i=>i!==s.lane))
  }else s.target=s.turn===0?0:rnd([-1,0,1].filter(i=>i!==s.target))
  stage('wind',s.turn===0?.91:.46)
  s.turn++
}
function resetHands(){held.clear();s.down=false;s.resumeGrip=false}
function start(){
  music.unlock();resetHands()
  Object.assign(s,{play:true,paused:false,lane:0,x:0,glide:0,flash:0,hurt:0,hp:12,heart:3,score:0,turn:0,time:0,
    streak:0,perfect:0,returns:0,miss:0,msgAge:0,resumeGrip:false})
  music.damp(false);event('start');castTurn()
}
function end(ok){
  if(ok)s.score+=s.heart*100
  s.play=false;resetHands();stage(ok?'win':'loss');event(s.stage)
}
function miss(why){
  s.heart--;s.streak=0;s.hurt=1;s.miss++
  event('miss');message(why,.83)
  if(!s.heart)end(false);else stage('rest',.8)
}
function move(n){
  if(!s.play||s.paused)return
  const lane=T.MathUtils.clamp(n,-1,1)
  if(s.lane===lane)return
  s.lane=lane;event('move')
}
function grip(id){
  if(!s.play||s.paused)return
  held.add(id);s.down=true;s.resumeGrip=false
}
function release(id){
  if(!held.delete(id))return
  s.down=held.size>0
  if(s.paused){
    if(!s.down)s.resumeGrip=true
    return
  }
  if(s.stage==='held'&&!s.down){
    s.power=gold()?2:1
    event('cast');stage('return',.57)
  }
}
function gold(){return s.stage==='held'&&s.age>=.43&&s.age<.98}
function update(dt){
  if(s.paused||s.resumeGrip)return
  s.t+=dt;s.age+=dt;s.u=Math.min(1,s.age/s.duration)
  s.x=T.MathUtils.damp(s.x,s.lane*3.11,19,dt)
  s.glide=Math.min(1,Math.abs(s.lane*3.11-s.x))
  s.flash=Math.max(0,s.flash-dt*2.32);s.hurt=Math.max(0,s.hurt-dt*2.39)
  s.msgAge-=dt
  if(!s.play)return
  s.time+=dt
  music.play(s)
  if(gold()&&!s.power){s.power=2;event('gold')}
  if(s.stage==='held'&&!gold())s.power=0
  if(s.u<1)return
  switch(s.stage){
    case 'rest':castTurn();break
    case 'wind':event('launch');stage('flight',s.thorn?1.12:1.06+s.hp*.042);break
    case 'flight':
      if(s.thorn){
        if([s.target,s.second].includes(s.lane))miss('Thorns · move off red')
        else {event('dodge');message('DODGED');stage('rest',.39)}
      }else if(s.lane!==s.target)miss('Reach the marked seal')
      else if(!s.down)miss('Hold before impact')
      else {stage('held',1.28);event('catch')}
      break
    case 'held':miss('Too late · release sooner');break
    case 'return':
      // Pay for actual seals, never for extra turns, extra dodges or overkill.
      // A well-timed cast breaks two seals and doubles the value of each.
      const broken=Math.min(s.hp,s.power)
      s.hp-=broken;s.streak++;s.flash=1;s.returns++
      const points=100*broken*s.power
      s.score+=points
      if(s.power===2)s.perfect++
      event('hit')
      if(!s.hp)end(true)
      else {message((s.power===2?'MOONSTRIKE  +':'RETURN  +')+points,.52);stage('rest',.39)}
      break
  }
}
// Manual pause keeps physical ownership. A key-up while paused is not
// a throw. On actual focus loss the browser can drop all up events, so
// disarm and freeze the catch at its exact charge until the next grip.
function pause(interrupted=false){
  if(!s.play)return
  s.paused=interrupted||!s.paused
  if(interrupted){
    s.resumeGrip=s.resumeGrip||s.down||s.stage==='held'
    held.clear()
    s.down=false
  }
  music.damp(s.paused||s.resumeGrip)
}
function action(a,id){
  if(a==='mute'){music.unlock();music.toggle();if(s.paused)music.damp(true);return}
  if(a==='pause'){pause();return}
  if(!s.play){
    if(a==='start'||a==='cast'){
      if(s.stage==='title'||s.age>.56){start();if(a==='cast')grip(id)}
    }
    return
  }
  if(s.paused){
    if(a!=='start'&&a!=='cast')return
    pause()
  }
  if(a==='cast'){grip(id);music.damp(false)}
  if(a==='left')move(s.lane-1)
  if(a==='right')move(s.lane+1)
  if(typeof a==='number')move(a)
}
const keys={Space:'cast',Enter:'start',KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',
  Digit1:-1,Digit2:0,Digit3:1,KeyM:'mute',Escape:'pause',KeyP:'pause',KeyR:'start'}
addEventListener('keydown',e=>{
  if(!(e.code in keys)||e.altKey||e.metaKey||e.ctrlKey)return
  e.preventDefault();if(!e.repeat)action(keys[e.code],e.code)
})
addEventListener('keyup',e=>release(e.code))
canvas.onpointerdown=e=>{
  if(e.button!==0)return
  e.preventDefault();canvas.setPointerCapture(e.pointerId)
  const a=hud.action(s,e)
  action(a,e.pointerId)
}
canvas.onpointerup=e=>release(e.pointerId)
canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(held.has(e.pointerId))pause(true)
}
addEventListener('blur',()=>pause(true))
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)})
function layout(){
  camera.aspect=innerWidth/innerHeight
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(.388,.576/camera.aspect)))
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2380000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
  hud.resize()
}
layout();addEventListener('resize',layout)
let last=performance.now()
function loop(now){
  const dt=Math.max(0,Math.min(.067,(now-last)*.001));last=now
  update(dt)
  const f=s.stage==='win'?T.MathUtils.smoothstep(s.age,0,1.47):0
  const shake=less?0:.093*s.hurt+.034*s.flash
  camera.position.set(.062*s.x+shake*Math.sin(s.t*121),4.15+shake*Math.sin(141*s.t),12.26)
  camera.lookAt(.023*s.x,2.39+.29*f,0)
  camera.updateMatrixWorld()
  arena.update(s.t,f)
  const targets=actors.update(s,s.t,s.paused||s.resumeGrip?0:dt,f)
  arena.pads.forEach((ring,j)=>{
    const aim=['wind','flight'].includes(s.stage)&&[s.target,s.second].includes(j-1)
    const color=aim?(s.thorn?'ff1939':'ffca52'):s.lane===j-1?'58f8f5':'8a6066'
    ring.material.color.setStyle('#'+color,T.LinearSRGBColorSpace)
    ring.position.y=aim?.08+.13*(1+Math.sin(s.t*8)):.055
  })
  renderer.render(scene,camera)
  hud.draw(s,targets)
  if(window.__captureFrame)window.__captureFrame(canvas,document.querySelector('#veil'))
  requestAnimationFrame(loop)
}
Object.defineProperty(window,'mothwake',{get:()=>({stage:s.stage,age:s.age,u:s.u,down:s.down,turn:s.turn,lane:s.lane,
  target:s.target,thorn:s.thorn,second:s.second,hp:s.hp,heart:s.heart,streak:s.streak,returns:s.returns,
  power:s.power,score:s.score,time:s.time,paused:s.paused,regroup:!!s.resumeGrip,muted:music.muted,perfect:s.perfect,draws:renderer.info.render.calls})})
requestAnimationFrame(loop)
document.querySelector('#loader').remove()
