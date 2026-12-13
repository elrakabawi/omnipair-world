import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { command, LAST, handler } from './runs.mjs';
import { sqlite } from './sqlite.mjs';
import { CHAPTERS } from '../src/coast/chapters.js';
import vercel from '../api/speedrun.js';

test('ordered server timing, replay safety, persistence and ranking', async t => {
  assert.equal(CHAPTERS.length, LAST);
  const dir = mkdtempSync('.run-test-');
  const file = dir + '/test.sqlite';
  let store = sqlite(file);
  t.after(() => { store.close(); rmSync(dir, { recursive: true }); });
  const start = () => command(store,{action:'start'},1000);
  const a = await start(), b = await start(), c = await start();
  const step = (player, chapter, at) => command(store,{action:'advance',token:player.token,chapter},at);
  await assert.rejects(step(a,LAST,30000), /order/);
  await assert.rejects(step(a,1,1001), /early/);
  await assert.rejects(command(store,{action:'advance',token:a.token,chapter:1,elapsed:1},4000),/Invalid/);
  await command(store,{action:'invalidate',token:c.token});
  await assert.rejects(step(c,1,5000),/Unranked/);
  assert.deepEqual(store.top(),[]);
  for (let i=1;i<LAST;i++) {
    await step(a,i,1000+i*5000);
    await step(b,i,1000+i*3000);
    await assert.rejects(step(a,i,300000),/order/);
  }
  store.close(); store = sqlite(file);
  const resumed = await command(store,{action:'status', token:a.token},32000);
  assert.equal(resumed.elapsed,31000);
  assert.equal(resumed.chapter,LAST-1);
  const finishes = await Promise.allSettled([step(a,LAST,36000),step(a,LAST,36000)]);
  assert.equal(finishes.filter(r=>r.status==='fulfilled').length,1);
  await assert.rejects(step(a,LAST,40000),/finished/);
  await step(b,LAST,22000);
  await command(store,{action:'name',token:b.token,name:'  Tides  '});
  store.close(); store = sqlite(file);
  assert.deepEqual(store.top().map(s=>[s.name,s.elapsed]),[['Tides',21000],['Anonymous',35000]]);
  assert.ok(!JSON.stringify(store.top()).includes(a.token));
});

test('HTTP API rejects cross-origin writes, missing configuration and fake times',async t=>{
  const store=sqlite(':memory:');
  const server=createServer(handler(store));
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>{ server.close();store.close(); });
  const url='http://127.0.0.1:'+server.address().port;
  const post=(body,origin=url)=>fetch(url,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await post({action:'start'},'https://example.org')).status,403);
  assert.equal((await post({action:'start',elapsed:20})).status,400);
  assert.equal((await post({action:'start'})).status,200);
  assert.deepEqual((await (await fetch(url)).json()).scores,[]);
  delete process.env.UPSTASH_REDIS_REST_URL;
  const res={ setHeader(){},end(){} };
  await vercel({method:'GET'},res);
  assert.equal(res.statusCode,503);
});
