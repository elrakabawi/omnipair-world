// Exercise the actual double-click launcher on loopback only. The invite is never logged.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'

const child=spawn(fileURLToPath(new URL('../Play Pairlands on Phone.command',import.meta.url)),['--loopback'],{stdio:['pipe','pipe','inherit']})
const exit=once(child,'exit')
let output=''
let browser
try{
 const url=await new Promise((resolve,reject)=>{
  const t=setTimeout(()=>reject(Error('No invite')),15000)
  child.stdout.on('data',chunk=>{
   output+=chunk
   const match=output.match(/http:\/\/127\.0\.0\.1:\d+\/p\/[\w-]{24}/)
   if(match){clearTimeout(t);resolve(match[0])}
  })
  child.once('exit',()=>{clearTimeout(t);reject(Error('Launcher failed'))})
 })
 const root=new URL(url).origin
 assert.equal((await fetch(root)).status,404)
 browser=await chromium.launch({channel:'chrome',args:['--ignore-gpu-blocklist','--use-angle=metal','--enable-gpu']})
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2})
 const errors=[],calls=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.url().includes('api/speedrun'))calls.push(r.method())})
 await page.goto(url)
 await page.waitForFunction(()=>window.lab?.ready,null,{timeout:45000})
 assert.equal(page.url(),root+'/')
 assert.equal((await fetch(url,{redirect:'manual'})).status,404)
 assert.equal((await fetch(root+'/voices/index.json')).status,404)
 const api=page.request
 for(const file of ['pilot-rose.jpg','sea-stamps.jpg']){
   const result=await api.get(root+'/brand/'+file)
   assert.equal(result.status(),200)
   assert.match(result.headers()['content-type'],/image\/jpeg/)
   assert.ok((await result.body()).length>12000)
 }
 for(const path of ['/.env','/.pairlands/','/src/coast/main.js','/assets/','/tools/','/api/'])assert.equal((await api.get(root+path)).status(),404)
 const range=await api.get(root+'/voices/post-eldrin.mp3',{headers:{Range:'bytes=0-1'}})
 assert.equal(range.status(),206);assert.equal((await range.body()).length,2)
 assert.equal((await api.post(root+'/api/speedrun',{data:{action:'start'}})).status(),404)
 await page.locator('#shore-browser').tap()
 await page.waitForFunction(()=>lab.controlsReady)
 assert.equal(await page.evaluate(()=>document.documentElement.hasAttribute('data-phone-practice')),true)
 await page.locator('#run-clock').tap()
 assert.match(await page.locator('#run-board').innerText(),/Phone practice/)
 await page.locator('#run-board [data-close]').tap()
 await page.reload();await page.waitForFunction(()=>window.lab?.ready)
 await page.locator('#shore-browser').tap()
 await page.waitForFunction(()=>lab.controlsReady)
 assert.deepEqual(errors,[]);assert.deepEqual(calls,[])
 assert(output.includes('█'),'offline terminal QR')
 console.log('Loopback launcher, browser claim, single use, compiled game, offline QR, byte-range voice audio, practice board, no score traffic, reload passed')
 child.stdin.write('\n')
 const [code]=await exit;assert.equal(code,0)
 assert.equal(await fetch(root).then(()=>true,()=>false),false)
 console.log('Return closed the private server')
}finally{if(child.exitCode==null)child.kill();await browser?.close()}
