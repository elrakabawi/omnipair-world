// Real keyboard in a disposable practice context. Does not modify gameplay state.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('.test/inputs',{recursive:true})
const root=process.env.GAME_URL||'http://127.0.0.1:5407/'
const tag=process.argv[2]||'test'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[]),'--ignore-gpu-blocklist','--mute-audio']})
try {
 const p=await browser.newPage({viewport:{width:1100,height:620},serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.routeWebSocket('**/*',()=>{})
 await p.route('**/*',r=>r.request().url().startsWith(root)&&r.request().method()==='GET'&&!r.request().url().includes('api/')?r.continue():r.abort())
 const k=p.keyboard,delay=t=>p.waitForTimeout(t)
 await p.goto(root)
 await p.waitForFunction(()=>navigator.webdriver&&window.lab?.controlsReady)
 const info=await p.evaluate(()=>{
  const f=window.framesSeen=[],ms=performance.now()
  function watch(){
   const {player:a,input,animator:b}=lab
   const round=n=>Math.round(n*1000)/1000
   f.push({t:round((performance.now()-ms)/1e3),keys:[...input.keys].join('+'),x:round(a.feet.x),y:round(a.feet.y),z:round(a.feet.z),speed:round(a.speed),level:round(a.stamina.level),ex:a.stamina.exhausted,m:a.mode,blocked:a.blocked,dash:round(a.dashTime),loco:b.debug.loco})
   requestAnimationFrame(watch)
  }
  requestAnimationFrame(watch)
  return {practice:document.querySelector('#run-clock small')?.hidden===false}
 })
 assert(info.practice)
 const marks=[]
 const mark=async(label,ms)=>{await delay(ms);let x=await p.evaluate(()=>framesSeen.at(-1));marks.push({label,...x});console.log(label,x.t,x.x,x.z,x.speed,x.level,x.loco)}
 await mark('ready',200)
 await k.down('ShiftLeft');await mark('armed',440);await k.down('w');await mark('moving',350)
 for(let n=0;n<10;n++){await k.down('ShiftLeft');await mark('repeat'+n,650)}
 await k.up('w');await k.up('ShiftLeft');await mark('rest',400)
 await k.down('s');await k.down('ShiftRight');await mark('reverse',350)
 await k.up('s');await k.down('w');await mark('pivot',180)
 await k.press('Space');await mark('air',245);await mark('landed',610)
 await k.up('w');await k.up('ShiftRight')
 await mark('recovered',3150)
 await k.press('ShiftLeft',{delay:65});await mark('tap',50)
 await mark('idle',500)
 await k.down('ShiftLeft');await k.down('w');await mark('momentum',410)
 await k.press('m');await mark('map',240);await k.press('m');await mark('closed',220)
 await k.up('w');await k.up('ShiftLeft')
 await k.down('w');await k.down('ShiftLeft');await mark('resumed',350)
 await k.up('w');await k.up('ShiftLeft')
 const frames=await p.evaluate(()=>framesSeen)
 const stuck=frames.filter(a=>a.keys.includes('KeyW')&&a.speed<.2&&a.t>1&&a.t<7.04)
 console.log('stalled open run',stuck.length,stuck[0])
 writeFileSync('.test/inputs/'+tag+'.json',JSON.stringify({marks,stuck:stuck.slice(0,3),errors}))
 assert.deepEqual(errors,[])
 if(tag!=='before'){
   const at=name=>marks.find(m=>m.label===name)
   assert(at('armed').speed===0 && at('armed').level===1)
   assert(at('moving').speed>6.2)
   assert(!stuck.length)
   assert(!at('recovered').loco.includes('Idle_Tired'))
   assert(at('tap').dash>0)
   assert(at('resumed').speed>5.6)
 }
} finally {await browser.close()}
