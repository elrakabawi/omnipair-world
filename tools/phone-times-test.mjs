// Protocol checks use a disposable leaderboard. No calls to the real preview.
import assert from 'node:assert/strict'
import {privateTrial} from './phone-test-board.mjs'
const trial=await privateTrial()
try{
  const {origin,link}=trial
  const board=origin+'/api/speedrun'
  assert.equal((await fetch(board)).status,404)
  const claim=await fetch(link,{redirect:'manual'})
  assert.equal(claim.status,303)
  const cookie=claim.headers.get('set-cookie').split(';')[0]
  const headers={cookie,origin,'content-type':'application/json'}
  const post=(json,h=headers,url=board)=>fetch(url,{method:'POST',headers:h,body:JSON.stringify(json)})
  const read=async()=>await (await fetch(board,{headers})).json()
  assert.equal((await fetch(link,{redirect:'manual'})).status,404)
  assert.equal((await fetch(board)).status,404)
  assert.equal((await fetch(origin+'/src/boot.js',{headers})).status,404)
  assert.equal((await post({action:'start'},{...headers,cookie:''})).status,404)
  assert.equal((await post({action:'start'},{...headers,origin:'http://localhost:12345'})).status,404)
  assert.equal((await post({action:'start'},headers,board+'/other')).status,404)
  assert.equal((await post({action:'start'},headers,board+'?extra=1')).status,404)
  assert.equal((await post({action:'unknown'})).status,404)
  assert.equal((await post({action:'start',extra:'x'.repeat(1200)})).status,404)
  assert.equal(trial.requests.length,0)
  assert.deepEqual((await read()).scores,[])
  const {token}=await (await post({action:'start'})).json()
  assert.equal((await post({action:'status',token})).status,200)
  assert.equal((await post({action:'advance',token,chapter:7})).status,409)
  assert.equal((await post({action:'advance',token,chapter:1,elapsed:1})).status,400)
  assert.equal((await post({action:'invalidate',token})).status,200)
  assert.equal((await post({action:'status',token})).status,409)
  assert.deepEqual((await read()).scores,[])
  console.log('Timed phone pairing, one browser only, exact same-origin API route, ordered progress and score isolation passed.')
}finally{trial.close()}
