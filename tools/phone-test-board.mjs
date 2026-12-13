// Disposable loopback only. The caller may exercise the ranked code path ONLY
// against this fresh in-memory board with a private, random browser session.
import {createServer} from 'node:http'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {handler} from '../server/runs.mjs'
import {sqlite} from '../server/sqlite.mjs'
import {servePhone} from './phone-preview.mjs'

export async function privateTrial(){
  const store=sqlite(':memory:'), api=handler(store),requests=[]
  const server=createServer((req,res)=>{
    assert.equal(req.url,'/api/speedrun')
    if(req.method==='POST'){
      const chunks=[]
      req.on('data',b=>chunks.push(b))
      req.on('end',()=>{
        const {action,chapter}=JSON.parse(Buffer.concat(chunks))
        requests.push({action,chapter,at:Date.now()})
      })
    }
    api(req,res)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const testPort=server.address().port
  assert(testPort!==5407&&testPort!==5406)
  const app=await servePhone({local:true,timed:true,testPort})
  assert(app.origin.startsWith('http://127.0.0.1:'))
  return {...app,requests,top:()=>store.top(),close(){app.close();server.close();server.closeAllConnections();store.close()}}
}
