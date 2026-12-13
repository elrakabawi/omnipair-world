// Run in a Node process, separate from the game's collider registry.
import assert from 'node:assert/strict'
import {cameraTrunk,cameraHit} from '../src/figure/camera-trees.js'
import {Vector3} from 'three'
for(const x of [2,2.6,4])cameraTrunk({x,y:0,z:0,hx:.4,hy:1.6,hz:.4})
const blocks=[[1.6,2.4],[2.2,3],[3.6,4.4],[5,5.7]]
function test(x,d,limit,result) {
 const cast=(o,dir,m)=>{
  const distances=blocks.map(([lo,hi])=>dir.x>0?[lo-o.x,hi-o.x]:[o.x-hi,o.x-lo])
    .filter(([a,b])=>a<=m&&b>=0).map(([a])=>Math.max(0,a))
  return distances.length?Math.min(...distances):null
 }
 const hit=cameraHit(cast,new Vector3(x,0,0),new Vector3(d,0,0),limit,new Vector3())
 if(result===null)assert.equal(hit,null)
 else assert(hit!==null&&Math.abs(hit-result)<1e-6)
}
test(0,1,7,5)
test(2,1,5,3)
test(0,1,4.2,null)
test(4.8,-1,9,null)
test(5.5,1,2,0)
console.log('Passed overlapping trunks, inside trunk, wall beyond, short ray, reverse and inside wall')
