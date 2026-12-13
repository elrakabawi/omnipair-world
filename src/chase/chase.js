import * as T from 'three'
import {sky} from './sky.js'
import {actors,effects} from './actors.js'
import {createFlight} from './flight.js'
import {orchestra} from './music.js'
import {cockpit} from './hud.js'

const canvas=document.getElementById('flight')
const phone=matchMedia('(pointer:coarse)').matches
const motion=matchMedia('(prefers-reduced-motion:reduce)').matches?0:1
const renderer=new T.WebGLRenderer({canvas,antialias:!phone,alpha:false,powerPreference:'high-performance'})
renderer.autoClear=false
renderer.setPixelRatio(Math.min(devicePixelRatio,phone?1.22:1.42))
const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.08,505)
const paint=sky(scene),pose=actors(scene),fx=effects(scene)
const audio=orchestra(),hud=cockpit(renderer,phone)
const {s,reset,dash,queue,step}=createFlight(audio.play,fx.burst)
function resize(){
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();hud.fit()
}
resize()
window.addEventListener('resize',resize)
const keys=new Set(),pointers=new Map(),input={x:0,y:0,fire:false}
let paused=false,last=performance.now(),t=0
function release(){
  keys.clear();pointers.clear();input.x=0;input.y=0;input.fire=false
}
function pause(value){
  if(s.mode!=='play')return
  release();paused=value;last=performance.now();audio.pause(paused)
}
function launch(){
  if(paused){audio.wake();pause(false);return}
  if(s.mode==='play'||(s.mode!=='ready'&&s.age<.78))return
  release();reset('play');fx.clear();audio.wake();audio.play('start')
  camera.position.set(1.51,2.52,6.27)
  last=performance.now()
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.code
  if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
  if(e.repeat)return
  if(k==='KeyM'){audio.mute();return}
  if(k==='Escape'||k==='KeyP'){pause(!paused);return}
  if(s.mode!=='play'||paused){
    if(['Enter','KeyR','Space'].includes(k))launch()
    return
  }
  keys.add(k)
  if(['Space','ShiftLeft','ShiftRight','KeyK'].includes(k))dash()
  if(k==='KeyJ')queue()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{pause(true);release()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)})
canvas.addEventListener('contextmenu',e=>e.preventDefault())
function coords(e){return [e.clientX*hud.layout.w/innerWidth,e.clientY*hud.layout.h/innerHeight]}
canvas.addEventListener('pointerdown',e=>{
  e.preventDefault()
  const [x,y]=coords(e),action=hud.hit(x,y)
  if(action==='mute'){audio.mute();return}
  if(s.mode!=='play'||paused){
    if(s.mode==='ready'||action==='launch'||paused||s.age>1.18)launch()
    return
  }
  if(action==='pause'){pause(true);return}
  canvas.setPointerCapture(e.pointerId)
  const touch=e.pointerType!=='mouse'
  const control=touch?(x<hud.layout.w*.48?'stick':action==='dash'?'dash':'fire'):e.button===2?'dash':'fire'
  pointers.set(e.pointerId,{control,x,y})
  if(control==='dash')dash()
  if(control==='fire')queue()
})
canvas.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId)
  if(!p)return
  const [x,y]=coords(e)
  p.x=x;p.y=y
})
for(const ev of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(ev,e=>pointers.delete(e.pointerId))
function read(){
  const pressed=(a,b)=>Number(keys.has(a)||keys.has(b))
  input.x=pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA')
  input.y=pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS')
  input.fire=keys.has('KeyJ')
  for(const p of pointers.values()){
    if(p.control==='fire')input.fire=true
    if(p.control==='stick'){
      const [x,y]=hud.layout.stick,dx=p.x-x,dy=y-p.y,n=Math.hypot(dx,dy)
      const f=Math.min(1,Math.max(0,(n-9)/52))/Math.max(n,.01)
      input.x=dx*f;input.y=dy*f
    }
  }
}
const to=new T.Vector3(),goal=new T.Vector3()
function frame(now){
  const dt=Math.min(.055,Math.max(0,(now-last)/1e3))
  last=now
  if(!paused){
    t+=dt;read()
    for(let remain=dt;remain>0;remain-=1/90)step(Math.min(1/90,remain),input)
    audio.tick(s);paint(s,t);pose(s,t);fx.tick(s,t,dt)
  }
  const title=s.mode==='ready'
  const zoom=innerWidth<innerHeight?1.36:1
  const shake=motion*s.shake*.22
  const finish=s.mode==='won'||s.mode==='lost'
  const side=title?-1.17:finish?-1.72:1.51
  const rise=title?1.08:finish?1.48:2.52
  goal.set(s.x*.94+side+shake*Math.sin(t*90),s.y*.93+rise+shake*Math.cos(t*101),(title?5.42:6.27)*zoom+s.dash*motion*.31)
  if(title)camera.position.copy(goal)
  else if(!paused)camera.position.lerp(goal,1-Math.exp(-dt*12.1))
  if(title)to.set(-1.16,.95+s.ey*.16,-7)
  else if(finish)to.set(s.x-1.72,s.y+.51,-7)
  else to.set(s.x*.67+.27*s.ex+.69,.33+s.y*.66+s.ey*.23,-8)
  camera.lookAt(to)
  camera.rotateZ(s.bank*.078*motion)
  camera.fov=55+s.dash*21*motion+s.strike*3
  camera.updateProjectionMatrix()
  renderer.clear();renderer.render(scene,camera)
  hud.draw(s,camera,input,audio.muted,paused)
  requestAnimationFrame(frame)
}
document.getElementById('dawn').remove()
window.sunwake=()=>({...s,paused,muted:audio.muted,t,controls:{...input}})
requestAnimationFrame(frame)
