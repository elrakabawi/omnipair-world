// At most four defeated bodies can be in the current encounter. The pieces
// share one draw, and are only submitted between the strike and the last fleck.
import * as T from 'three';
import { rgb } from './atelier.js';
const palette=['ffcd66','fff4cd','61e3ec','a493ff','f65169','ffa751'].map(rgb);

export function lastLight(parent) {
  const sweep=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),4*24);
  sweep.visible=false;sweep.frustumCulled=false;
  sweep.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const v=new T.Object3D();
  parent.add(sweep);
  const falling=new Set();
  function cancel(enemy){
    if(!falling.delete(enemy))return;
    enemy.model.userData.revive();
    enemy.model.visible=false;
    if(!falling.size)sweep.visible=false;
  }
  function clear(){for(const e of falling)cancel(e)}
  function begin(enemy){
    enemy.lastLight=0;
    enemy.model.userData.release(enemy);
    falling.add(enemy);
  }
  function tick(dt){
    if(!falling.size)return;
    let n=0;
    for(const e of falling){
      const t=(e.lastLight+=dt)/(e.boss?.86:.54);
      if(t>=1){cancel(e);continue}
      e.model.userData.bow(t);
      const count=e.boss?24:10;
      const {x,y,z}=e.model.position;
      for(let j=0;j<count;j++){
        const b=(t-.19-(j%5)*.059)/.56;
        if(b<=0||b>=1)continue;
        const a=j*2.39996+b*.92,r=(e.boss?1.53:.91)*Math.sin(b*2.12)*(.53+(j%7)*.1);
        const s=(e.boss?.095:.067)*Math.sin(b*Math.PI);
        v.position.set(x+Math.sin(a)*r,y+(e.boss?1.67:.99)+b*(.98+j%6*.37)-1.84*b*b,z+Math.cos(a)*r);
        v.rotation.set(.4+j,b*4.1,a+.4);
        v.scale.set(s*.42,s*2.74,s*.31);v.updateMatrix();
        sweep.setMatrixAt(n,v.matrix);
        sweep.setColorAt(n++,palette[j%3? (e.kind==='warden'?2:4)+j%2:j%2]);
      }
    }
    sweep.visible=n>0;sweep.count=n;
    if(n){sweep.instanceMatrix.needsUpdate=true;sweep.instanceColor.needsUpdate=true}
  }
  return {begin,clear,cancel,tick};
}
