import * as T from 'three';
import {aura} from '../coast/sea-magic.js';
export function effects(scene){
  const gleam=aura(scene,0,1.215,.417,0xffffff,1);
  const strike=new T.Mesh(new T.RingGeometry(.958,1,44),new T.MeshBasicMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide}));
  scene.add(strike);
  strike.rotation.x=-.221;
  strike.rotation.y=-.531;
  let flare=1;
  const shade=new T.Color();
  const m=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),116);
  m.frustumCulled=false;scene.add(m);
  const o=new T.Object3D();
  const bits=[];let cursor=0;
  function trigger(name,s,n){
    if(name==='start'){bits.length=cursor=0;flare=1;return}
    if(!['contact','hurt','break','catch','won'].includes(name))return;
    const x={hurt:-1.273,contact:.491,break:.534,catch:-.626,won:.711}[name];
    const hue={hurt:0xff3821,contact:0xffef87,break:0x6affff,catch:0xffce55,won:0x9afffa}[name];
    gleam.position.x=x;
    gleam.material.color.setHex(hue);
    strike.position.copy(gleam.position);
    strike.material.color.copy(gleam.material.color);
    flare=0;
    for(let j=0;j<(name==='won'?96:name==='break'?47:22);j++){
      const az=Math.random()*6.283,r=2+Math.random()*5;
      bits[cursor]={x,vx:Math.cos(az)*r,vy:Math.sin(az)*r+2.173,vz:Math.random()*3,age:0,len:.211+Math.random()*.44,hue:j%4?hue:0xffffff};
      cursor=(cursor+1)%m.instanceMatrix.count;
    }
  }
  return {trigger,update(s,dt){
    flare+=dt;
    gleam.visible=strike.visible=flare<.27;
    if(gleam.visible){
      gleam.scale.setScalar(2.87+flare*4);
      gleam.material.opacity=1.46*Math.pow(1-flare/.27,2);
      strike.scale.setScalar(.144+flare*4);
      strike.material.opacity=.88*(1-flare/.27);
    }
    let count=0;
    for(const p of bits){
      const t=p.age+=dt;
      if(t>=p.len)continue;
      o.position.set(p.x+t*p.vx,1.283+t*p.vy-t*t*5.494,.31+t*p.vz);
      o.rotation.z=Math.atan2(p.vy-t*11,p.vx);
      o.scale.setScalar(1-t/p.len).multiplyScalar(.034);o.scale.x*=5;
      o.updateMatrix();m.setMatrixAt(count,o.matrix);m.setColorAt(count++,shade.setHex(p.hue));
    }
    m.count=count;m.visible=!!count;
    if(count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }};
}
