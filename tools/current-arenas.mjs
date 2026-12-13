// Read-only local gameplay checks. All interaction is dispatched via browser input.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const host=process.env.GAME_URL||'http://127.0.0.1:5407/'
assert.equal(new URL(host).hostname,'127.0.0.1')
const d='.test/inputs/'+(process.argv[2]||'live')
mkdirSync(d,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[]),'--ignore-gpu-blocklist','--mute-audio']})
const report=[]
try{
 for(const game of ['duel','chase','magic']){
  const p=await b.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message.slice(0,140)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
  await p.routeWebSocket('**/*',()=>{})
  await p.route('**/*',r=>{
    const q=r.request()
    if(new URL(q.url()).origin!==new URL(host).origin||q.method()!=='GET'||q.url().includes('/api/')){errors.push('unexpected request');return r.abort()}
    return r.continue()
  })
  await p.addInitScript(()=>{
    window.peek=()=>window.duel?.read?.()||window.sunwake?.()||window.mothwake
    window.sample=()=>{const a=peek();if(!a)return null;return {phase:a.mode||a.stage,age:a.t||a.time||a.age,pause:a.paused,mute:a.mute??a.muted,life:a.life??a.heart,points:a.score??a.hits,actions:a.swings??a.strike??a.returns}}
    window.signals=[]
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(target,...args){
      if(target===this.context.destination){
        const ana=this.context.createAnalyser()
        connect.call(this,ana)
        const buf=new Float32Array(ana.fftSize)
        setInterval(()=>{ana.getFloatTimeDomainData(buf);let n=0;for(const v of buf)n+=v*v;signals.push(Math.sqrt(n/buf.length))},50)
      }
      return connect.call(this,target,...args)
    }
  })
  const url=host+game+'.html'
  await p.goto(url)
  await p.waitForFunction(()=>!!peek(),null,{timeout:12000}).catch(()=>console.log(game,errors))
  const photo=async tag=>p.screenshot({path:d+'/'+game+'-'+tag+'.jpg',quality:84})
  const key=k=>p.keyboard.press(k),delay=ms=>p.waitForTimeout(ms)
  await delay(520);await photo('title')
  const old=await p.evaluate(()=>sample())
  await key('Enter');await delay(540)
  if(game==='duel'){await delay(1320);await key('Space');await delay(350);await key('j')}
  if(game==='magic'){await p.keyboard.down('Space');await delay(1460);await p.keyboard.up('Space')}
  if(game==='chase'){await p.keyboard.down('d');await delay(380);await p.keyboard.up('d');await key('Space');await delay(280);await p.keyboard.down('j')}
  await delay(315);await photo('play')
  const run=await p.evaluate(()=>sample())
  await key('m');await delay(120);await key('p');await delay(110)
  const paused=await p.evaluate(()=>sample())
  await key('p');await key('m');await delay(290)
  const last=await p.evaluate(()=>({state:sample(),peak:Math.max(0,...signals),saved:Object.keys(localStorage)}))
  report.push({url,title:await p.title(),old,run,paused,last,errors})
  console.log(game,old?.phase,run?.phase,paused?.pause,last.peak,errors)
  await p.close()
 }
 writeFileSync(d+'/report.json',JSON.stringify(report,null,2))
 for(const a of report){
   assert.deepEqual(a.errors,[])
   assert.notEqual(a.old.phase,a.run.phase)
   assert(a.paused.pause && a.paused.mute)
   assert(!a.last.state.pause && !a.last.state.mute)
   assert(a.last.peak>0)
   assert(!a.last.saved.some(k=>/pairlands|omnipair/.test(k)))
 }
}finally{await b.close()}
