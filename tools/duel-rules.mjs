import {duelRules,answer,grace,parry,hearts,life} from '../src/duel/tempo.js';
import assert from 'node:assert/strict';
const events=[];
const {advance,input,state,start}=duelRules((kind,s)=>events.push([kind,s.t]));
function meet(key='parry',delta=0){const t=state().at;input(key,t+delta);advance(t)}
function bank(){advance(state().block+answer+.001)}
function cut(){input('strike',state().block+.226);advance(state().stamp+.142)}
for(const [offset,exact,hit] of [[-.206,false,true],[-.204,false,false],[-.077,true,false],[.077,true,false],[.09,false,false],[.092,false,true]]){
  start();const t=state().at;
  meet('parry',offset);advance(t+grace+.004);
  assert.equal(state().hearts,hearts-Number(hit));assert.equal(state().perfect,Number(exact));
}
start();meet('dodge');bank();assert.equal(state().bank,0);
start();meet();cut();assert.equal(state().life,life-12);assert.equal(state().stance,1);
meet();bank();assert.equal(state().bank,1);assert.equal(state().kind,'wave');
const blue=state().at;meet('parry');advance(blue+grace+.002);
assert.equal(state().hearts,hearts-1);assert.equal(state().bank,0);
start();meet();bank();meet();bank();assert.equal(state().bank,2);
meet('dodge');cut();assert.equal(state().breaks,1);assert.equal(state().life,life-38);
for(let j=0;j<4;j++){input('strike',state().readyAt+.006);advance(state().stamp+.113)}
assert.equal(state().slashes,3);assert.equal(state().life,life-38-36);
start();meet('parry',-.11);input('strike',state().block+.007);advance(state().stamp+.126);
assert.equal(state().hits,1);assert.equal(state().life,life-9);
start();const t=state().at;input('parry',t-.115);input('strike',t-.062);advance(t);advance(t+.129);
assert.equal(state().hits,1);assert.equal(state().life,life-9);
start();
for(let i=1;i<300&&state().mode==='fight';i++)input('strike',i*.059);
assert.equal(state().mode,'lost');assert(state().life>life-32);
start();assert.equal(state().hearts,hearts);assert.equal(state().hits,0);
console.log('Timing boundaries, blue attack, glancing dodge, bank, stagger cap, strike buffer, mash loss and replay passed.');
