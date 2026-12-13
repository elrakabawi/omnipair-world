// Legacy profile made in memory, without reading a person's actual saves.
// Checks additions to the chart and their removal on confirmed replay.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=process.env.GAME_URL||'http://127.0.0.1:5407/'
const output='.test/atlas/'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
try{
 const ctx=await browser.newContext({viewport:{width:1300,height:770},serviceWorkers:'block'})
 const page=await ctx.newPage(),errors=[],denied=[]
 await page.routeWebSocket('**/*',()=>{})
 await page.route('**/*',r=>{
   if(!r.request().url().startsWith(url)||r.request().method()!=='GET'){denied.push(r.request().method());return r.abort()}
   if(r.request().url().includes('/api/'))return r.fulfill({json:{scores:[],storage:'Practice'}})
   return r.continue()
 })
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>{
   if(sessionStorage.fixtureLoaded)return
   sessionStorage.fixtureLoaded='yes'
   localStorage.setItem('omnipair-world.adventure.v1','4')
   localStorage.setItem('omnipair-world.story.v1',JSON.stringify({stage:4,low:1,high:2,shards:9,seals:6,collateral:0,debt:0,defeated:[1],actions:[],collected:[],choice:null,loan:0,loanTotal:0}))
   localStorage.setItem('omnipair-world.gear.v1',JSON.stringify({embers:8,ranks:{sword:1,shield:2},claimed:['old']}))
 })
 const ready=()=>page.waitForFunction(()=>window.lab?.controlsReady&&navigator.webdriver)
 const read=()=>page.evaluate(()=>{
   const {stage,shards,seals,low,high,defeated}=lab.adventure.state().mission
   return {progress:{stage,shards,seals,low,high,defeated,gear:JSON.parse(localStorage.getItem('omnipair-world.gear.v1'))},chart:lab.atlas.state()}
 })
 await page.goto(url);await ready()
 const first=await read()
 assert.deepEqual(first.progress,{stage:4,shards:9,seals:6,low:1,high:2,defeated:[1],gear:{embers:8,ranks:{sword:1,shield:2},claimed:['old']}})
 assert.equal(first.chart.visited['chapter-4'],true)
 assert(!first.chart.visited['chapter-6']&&!first.chart.visited.coral)
 await page.keyboard.press('m')
 await page.locator('[data-chart=index]').click()
 assert(!/Vampire.*Dusk Point|Bellweather|Kiteholm|Mirror Cay|Coral Court|Lantern Reach|story of Dusk/i.test(await page.locator('#omni-map').innerText()))
 assert.equal(await page.evaluate(()=>lab.map.travel('chapter-7')),false)
 await page.keyboard.press('Escape')
 await page.waitForTimeout(620);await page.reload();await ready()
 assert.deepEqual((await read()).progress,first.progress)
 console.log('Legacy stage 4, two partially set gauges, shards, seals, defeated enemy and equipment survived chart open and reload.')
 // Inspect the unlocked physical return spokes with actual E and Land now.
 async function at(id){
   await page.evaluate(key=>{const p=lab.atlas.ports[key];lab.teleport(p.x,p.z,p.water.x,p.water.z)},id)
   await page.waitForTimeout(180)
 }
 async function sail(id,from){
   await page.keyboard.press('e')
   await page.locator('#atlas-berth [data-sail-to='+id+']').click({timeout:2000})
   await page.waitForFunction(()=>!!lab.voyage(),null,{timeout:2000})
   await page.keyboard.press('e')
   await page.waitForFunction(()=>!lab.voyage(),null,{timeout:2000})
   assert(await page.evaluate(id=>{const p=lab.atlas.ports[id];return Math.hypot(lab.player.feet.x-p.x,lab.player.feet.z-p.z)<1},id))
   console.log('Staged walk-up then passage',from,'to',id)
 }
 await at('bank')
 await sail('lagoon','bank')
 await page.reload();await ready()
 assert.equal((await read()).chart.berth,'lagoon')
 assert.deepEqual((await read()).progress,first.progress)
 await sail('bank','lagoon')
 await at('summer')
 await sail('bells','summer')
 await sail('summer','bells')
 await sail('kites','summer')
 await sail('summer','kites')
 await page.keyboard.press('m')
 await page.keyboard.press('Home');await page.keyboard.press('p')
 await page.keyboard.press('Escape')
 assert((await read()).chart.pin)
 await page.locator('#run-clock').click()
 const replay=page.locator('#run-board [data-replay]')
 await replay.click();await page.locator('#run-board [data-close]').click()
 assert.deepEqual((await read()).progress,first.progress)
 await page.locator('#run-clock').click()
 await replay.click()
 await Promise.all([page.waitForNavigation(),replay.click()])
 await ready()
 const fresh=await read()
 assert.equal(fresh.progress.stage,0)
 assert.equal(fresh.chart.pin,null)
 assert.equal(fresh.chart.berth,null)
 assert.deepEqual(Object.keys(fresh.chart.visited),['start'])
 assert.deepEqual(fresh.chart.solved,{})
 assert.deepEqual(fresh.chart.sailed,{})
 assert.deepEqual(fresh.chart.pieces,{})
 assert(!await page.evaluate(()=>lab.atlas.known(250,12)))
 assert.deepEqual(errors,[]);assert.deepEqual(denied,[])
 console.log('Confirmed replay clears this chart. Cancel keeps progress. No external traffic, network writes or page errors.')
}finally{await browser.close()}
