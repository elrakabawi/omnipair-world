// Isolated clock integration fixture. No connection to the game server or its saves.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';
import test from 'node:test';
import assert from 'node:assert/strict';
import { handler,LAST } from './runs.mjs';
import { sqlite } from './sqlite.mjs';

test('browser resume, finish, nickname, replay, practice and shared leaderboard',async t=>{
  const store=sqlite(':memory:');
  const api=handler(store);
  const css=readFileSync('src/coast/speedrun.css','utf8');
  // Exercise the ranked path on this disposable server only.
  const script=readFileSync('src/coast/speedrun.js','utf8')
    .replace("import { CHAPTERS } from './chapters.js';",'const CHAPTERS=Array('+LAST+');')
    .replace("import './speedrun.css';",'')
    .replace('navigator.webdriver ||','');
  const server=createServer((req,res)=>{
    if(req.url==='/api/speedrun') return api(req,res);
    res.setHeader('Content-Type','text/html');
    res.end(`<body data-ui="walk"><style>${css}</style><script type="module">
      ${script}
      const journey={count:Number(localStorage.count||0)};
      window.run=startRun({journey,reset(){localStorage.count=0}});
      window.next=()=>{localStorage.count=++journey.count;run.advance()};
    </script>`);
  });
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>{server.close();store.close()});
  const url='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({channel:'chrome',headless:true});
  t.after(()=>browser.close());
  const p=await browser.newPage(), b=await browser.newPage();
  const errors=[];
  for(const page of [p,b]) {
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pairlands.run.v1'))?.token);
  }
  const token=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pairlands.run.v1')).token);
  const first=await token();
  await b.evaluate(()=>run.invalidate());
  await b.reload();
  await b.waitForSelector('small:visible');
  for(let i=0;i<LAST;i++){
    await p.waitForTimeout(1100);
    await p.evaluate(()=>next());
    await p.waitForFunction(()=>!JSON.parse(localStorage.getItem('pairlands.run.v1')).pending);
    if(i===1){
      await p.reload();
      assert.equal(await token(),first);
      await p.waitForFunction(()=>document.querySelector('#run-clock span').textContent.startsWith('00:02'));
    }
  }
  await p.waitForSelector('dialog[open]');
  assert.equal(store.top().length,1);
  await p.locator('input').pressSequentially('Tide');
  await p.locator('form button').click();
  await p.waitForSelector('li:has-text("Tide")');
  await b.keyboard.press('t');
  await b.waitForSelector('li:has-text("Tide")');
  await b.keyboard.press('t');
  assert.equal(await b.locator('dialog[open]').count(),0);
  await p.reload();
  await p.waitForSelector('li:has-text("Tide")');
  await p.locator('[data-replay]').click();
  assert.equal(await token(),first);
  await Promise.all([p.waitForNavigation(),p.locator('[data-replay]').click()]);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('pairlands.run.v1'))?.token);
  assert.notEqual(await token(),first);
  assert.equal(store.top().length,1);
  assert.deepEqual(errors,[]);
});
