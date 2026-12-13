import * as T from 'three';
import {duelRules} from './tempo.js';
import {actors} from './actors.js';
import {garden} from './garden.js';
import {display} from './ui.js';
import {score} from './audio.js';
import {effects} from './sparks.js';

const canvas=document.querySelector('#arena'),overlay=document.querySelector('#ink');
const sound=score(),hud=display(overlay),scene=new T.Scene();
const mobile=matchMedia('(pointer: coarse)').matches;
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.outputColorSpace=T.LinearSRGBColorSpace;
const camera=new T.PerspectiveCamera(36,1,.08,190);
const wind=garden(scene),fighter=actors(scene),fx=effects(scene);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const announce=document.querySelector('#read');
let paused=false,begin=0,pauseAt=0,last=performance.now(),world=0,ended=0,push=0;
function event(name,state,n){
  sound.event(name,state,n);fx.trigger(name,state,n);
  if(name==='won'||name==='lost'){
    ended=performance.now();
    announce.textContent=name==='won'?'Dawn restored! Enter to replay.':'Defeated. Enter to retry.';
  }
  if(name==='tell')announce.textContent=state.kind==='wave'?'Dodge':'Parry';
  if(name==='catch')announce.textContent='Counter';
  if(name==='hurt'||name==='catch'||name==='contact'||name==='break')push=name==='break'?.211:.089;
}
const game=duelRules(event);
function fit(){
  const density=Math.min(mobile?1.45:1.6,devicePixelRatio,Math.sqrt(3200000/(innerWidth*innerHeight)));
  renderer.setPixelRatio(density);renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.fov=2*Math.atan(Math.tan(.314)*Math.max(1,1.388/camera.aspect))*180/Math.PI;
  camera.updateProjectionMatrix();hud.resize(Math.min(devicePixelRatio,2));
}
addEventListener('resize',fit);
function toggle(){
  if(game.state().mode!=='fight')return;
  paused=!paused;
  if(paused)pauseAt=performance.now();else begin+=performance.now()-pauseAt;
  sound.pause(paused);
}
function press(key,at){
  const s=game.state();
  if(!paused)sound.unlock();
  if(key==='mute'){sound.toggle();return}
  if(key==='pause'||(paused&&key==='start')){toggle();return}
  if(s.mode!=='fight'&&key==='start'){
    begin=performance.now();game.start();return;
  }
  if(paused||s.mode!=='fight')return;
  if(['parry','strike','dodge'].includes(key))game.input(key,(at-begin)*.001);
}
const bindings={Enter:'start',KeyR:'start',Space:'parry',KeyF:'parry',KeyJ:'strike',KeyX:'strike',ShiftLeft:'dodge',ShiftRight:'dodge',KeyK:'dodge',KeyM:'mute',Escape:'pause',KeyP:'pause'};
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||!bindings[e.code])return;
  e.preventDefault();
  if(!e.repeat)press(bindings[e.code],e.timeStamp);
});
overlay.addEventListener('pointerdown',e=>{
  e.preventDefault();
  const button=hud.hit(e.clientX,e.clientY);
  press(button||(e.pointerType==='mouse'?(e.button===2?'parry':'strike'):''),e.timeStamp);
});
overlay.oncontextmenu=e=>e.preventDefault();
overlay.onpointermove=e=>{overlay.style.cursor=hud.hit(e.clientX,e.clientY)?'pointer':'default'};
function suspend(){if(!paused&&game.state().mode==='fight')toggle()}
addEventListener('blur',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
fit();
function frame(){
  const now=performance.now(),dt=Math.min(.075,(now-last)*.001);last=now;
  const s=game.state();
  if(!paused){
    world+=dt;
    game.advance((now-begin)*.001);
    sound.update(s);
  }
  const after=['lost','won'].includes(s.mode)?(now-ended)*.001:0;
  const dawn=s.mode==='won'?T.MathUtils.smoothstep(after,0,1.74):0;
  const pace=calm?0:world;
  if(!paused){
    wind(pace,dawn);
    fighter(s,world,dt,after);
    fx.update(s,dt);
    push*=Math.exp(-20*dt);
  }
  const bump=calm?0:push;
  const zoom=calm?1:1-.063*Math.max(0,1-Math.abs(s.t+after-s.hit)/.439);
  camera.position.set(-3.961*zoom+dawn*1.102+Math.sin(pace*.423)*.26,2.327+Math.sin(pace*1.546)*.049+Math.sin(world*59)*bump,6.953*zoom);
  camera.lookAt(.12+Math.sin(world*91)*bump-.531*dawn,1.539+.11*dawn,0);
  renderer.render(scene,camera);
  hud.draw(s,sound.mute,paused,after);
  if(window.duelCapture)window.duelCapture(canvas,overlay);
  requestAnimationFrame(frame);
}
frame();
document.querySelector('#loading').remove();
window.duel={read:()=>({...game.state(),mute:sound.mute,paused}),ready:true};
