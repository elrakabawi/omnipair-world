import {nearScenery} from './sightline.js';
import {cascade} from './waterworks.js';
import {twilight} from './twilight.js';
import * as T from 'three';
import {Brush,pi,sin,cos,rgb} from './atelier.js';
import {song,notches,openings} from './riddles.js';
import {heightAt} from './land.js';

const gold='ffb347', dark='302346',lit=rgb('ffda74').multiplyScalar(1.65), blue=rgb('65ffff').multiplyScalar(1.45);
function crest(b,x,y,moon,r){
  b.ball(dark,x,y,0,r,r,.087);
  b.ring(gold,x,y,.045,r,.028);
  if (moon) {
    b.ball(blue,x-r*.065,y,.089,r*.68,r*.68,.04);
    b.ball(dark,x+r*.21,y+r*.18,.13,r*.61,r*.61,.04);
  } else {
    b.ball(lit,x,y,.08,r*.38,r*.38,.05);
    for(let j=0;j<8;j++){
      const a=j*pi/4;
      b.petal(gold,x+r*.65*sin(a),y+r*.65*cos(a),.1,r*.074,r*.193,.05,[0,0,-a]);
    }
  }
}
function flames(root){
  const b=new Brush();
  b.post('493050',0,.82,0,.68,.4,.34);
  b.post(gold,0,1,0,.71,.69,.06);
  for(let j=0;j<12;j++){
    const a=j*pi/6;
    b.petal(gold,.62*sin(a),1.09,.62*cos(a),.067,.24,.075,[.25,a,0]);
  }
  b.mesh(root);
  const fire=new Brush();
  for(let j=0;j<7;j++){
    const a=j*2.4;
    fire.petal(j%2?'ff642f':lit,.21*sin(a),.37,.21*cos(a),.176,.47,.185,[.15,a,.18],.11);
  }
  fire.petal(lit,0,.44,0,.21,.64,.21,[0,0,0],.14);
  return fire.mesh(root,0,1.05,0);
}

export function createRiddleArt(group,centre,nodes,kind) {
  const root=new T.Group();
  group.add(root);
  const updateDusk=kind==='beacon'?twilight(root,nodes):null;
  const glyphs=[], fires=[], rings=[], plaques=[];
  const b=new Brush();
  if (kind==='pool') {
    const c=centre;
    b.line(gold,[c.x-1.72,c.y+3.83,c.z],[c.x+1.72,c.y+3.83,c.z],.04);
    for (let i=0;i<4;i++) {
      const x=c.x+(i-1.5)*.85, y=c.y+3.39;
      const crestArt=new Brush();
      crest(crestArt,0,0,song[i]==='reserve-moon',.366);
      const badge=crestArt.mesh(root,x,y,c.z);
      // Repeat the score as shell inlay low on both sides of the water.
      for(const sign of [-1,1]){
        const low=new Brush();crest(low,0,0,song[i]==='reserve-moon',.366);
        const tile=low.mesh(root,c.x+sign*(i-1.5)*.54,c.y+.50,c.z+sign*1.66);
        tile.rotation.order='YXZ';tile.rotation.y=sign===1?0:pi;tile.rotation.x=-.61;tile.scale.set(.64,.64,.66);
      }
      glyphs.push(new Brush().petal(blue,0,-.50,0,.084,.12,.08).mesh(badge));
    }
  }
  if (kind==='range') {
    const {x,y,z}=centre;
    const h=y+3.91;
    // A low stone court with two open avenues. All scatter stays below the camera or outside the path.
    for(let j=0;j<3;j++) {
      const rad=5.9+j*.42;
      for(let i=0;i<80;i++) {
        const a=i*pi/40,tx=x+rad*sin(a),tz=z-2+rad*cos(a);
        b.box(j===1?'9a715d':'705970',tx,heightAt(tx,tz)+.015,tz,.455,.082,.373,[0,a,0]);
      }
    }
    cascade(b,centre);
    b.box(dark,x,h,z-1.1,1.15,2.23,.22);
    for(const side of [-1,1]){
      b.box(gold,x,h+side*1.15,z-1.1,1.39,.09,.41);
      b.petal(gold,x+side*.61,h+1.31,z-1.1,.113,.262,.129);
      b.petal(blue,x,h-1.46,z-1.1,.104,.23,.094);
    }
    for(let i=1;i<=5;i++){
      const at=h+(i-3)*.38,active=i>=notches[0]&&i<=notches[1];
      b.box(active?blue:'755372',x,at,z-1.1,active?.94:.54,.22,.34);
      for(const side of [-1,1])b.petal(gold,x+side*.56,at,z-1.1,.058,.106,.24);
    }
    for(const side of [-1,1])b.line(gold,[x+side*.6,y,z-1.1],[x+side*.6,h+1.23,z-1.1],.053);
  }
  for (const node of nodes) {
    const id=node.steps[0].id, at=node.root.position;
    if(kind==='pool'){
      const sign=new Brush();crest(sign,0,0,id==='reserve-moon',.5);
      plaques.push(sign.mesh(root,at.x,at.y+1.9,at.z));
      // One shared score between the bowls stays in frame on a phone.
      if(id!=='reserve-amber')continue;
      const x=centre.x, y=at.y+1.76, z=at.z-1.54;
      b.box(dark,x,y,z,2.71,.82,.15);
      for(const side of [-1,1]){
        b.line(gold,[x-1.36,y+side*.41,z+.08],[x+1.36,y+side*.41,z+.08],.021);
        b.post('654256',x+side*.99,y-1.14,z,.078,.129,1.58);
      }
      const score=new Brush();
      for(let i=0;i<song.length;i++){
        const u=(i-1.5)*.634;
        crest(score,u,.035,song[i]==='reserve-moon',.263);
        glyphs.push(new Brush().petal(blue,0,0,0,.061,.085,.042).mesh(root,x+u,y-.313,z+.13));
      }
      score.mesh(root,x,y,z+.104);
    } else {
      const spot=new T.Group();spot.position.copy(at);root.add(spot);
      fires.push({id,at,fire:flames(spot)});
      if(kind==='range'){
        const side=id==='lower-range'?-1:1;
        // Raised tide staffs stay readable above the fox and the wisps on
        // the reverse approach, without a screen-space instruction.
        const lift=1.29, px=at.x+side*.84;
        b.post(dark,px,at.y+.22,at.z,.22,.34,.61,8);
        for(const band of [.52,1.84,2.21]) b.post(gold,px,at.y+band,at.z,.189,.194,.073,8);
        for(const d of [-1,1]) b.line(gold,[px,at.y+1.82,at.z],[px+d*.43,at.y+lift+1.07,at.z],.049);
        b.post('533948',px,at.y+.58+lift*.5,at.z,.12,.21,1.3+lift);
        for(const sign of [-1,1])b.box(gold,px,at.y+lift+2.15+sign*1.11,at.z,1.1,.09,.38);
        b.box('392041',px,at.y+lift+2.15,at.z,.95,2.18,.22);
        for (const sign of [-1,1]){
          b.line(gold,[px+sign*.49,at.y+lift+1.07,at.z],[px+sign*.49,at.y+lift+3.29,at.z],.044);
          b.line(lit,[px+sign*.32,at.y+lift+3.56-side*.14,at.z],[px,at.y+lift+3.56+side*.14,at.z],.064);
        }
        for(let i=0;i<5;i++){
          const y=lift+1.44+i*.37;
          const bar=new Brush().box(blue,0,0,0,.72,.16,.43).mesh(spot,px-at.x,y,0);
          b.box('76597f',px,at.y+y,at.z,.82,.22,.334);
          rings.push({bar,id,i});
        }
      } else {
        const [dx,dz]=openings[id], start=Math.atan2(dx,dz);
        const point=(a,r)=>{const x=at.x+sin(a)*r,z=at.z+cos(a)*r;return [x,heightAt(x,z)+.13,z]};
        for(let i=0;i<24;i++){
          const a=start+pi*(.28+i*.06);
          for(const rad of [1.23,1.46])b.line(rad===1.23?gold:lit,point(a,rad),point(a+pi*.06,rad),.052);
          if(i%3===0)b.petal(gold,...point(a,1.34),.089,.25,.095);
        }
        for(const side of [-1,1]){
          const q=point(start+side*pi*.28,1.35);
          b.post(dark,q[0],q[1]+.14,q[2],.125,.195,.49,7);
          b.petal(blue,q[0],q[1]+.52,q[2],.134,.23,.135);
        }
      }
    }
  }
  b.mesh(root);
  if(kind==='pool' || kind==='beacon'){
    root.traverse(o=>{if(o.isMesh)o.material=nearScenery;});
  }
  return {
    root,
    update(story,feet,time,eye){
      updateDusk?.(story,feet,time,eye);
      const solved=!story.next();
      const beat=solved?4:story.done('reserve-amber')?3:story.state.echo||0;
      glyphs.forEach((g,i)=>{g.visible=(i%4)<beat;});
      plaques.forEach(p=>p.rotation.y=Math.atan2(feet.x-p.position.x,feet.z-p.position.z));
      const height=id=>id==='lower-range'?(story.done(id)?notches[0]:story.state.low||0):(story.done(id)?notches[1]:story.state.high||0);
      for(const {bar,id,i} of rings)bar.visible=i<height(id);
      for(const {fire,id,at} of fires){
        const level=kind==='range'?height(id):(solved || story.done(id))?4:0;
        const proximity=Math.hypot(feet.x-at.x,feet.z-at.z);
        fire.visible=level>0;
        const flame=kind==='beacon'?T.MathUtils.smoothstep(proximity,.72,2.62):1;
        fire.scale.set(.72+.28*flame,.32+level*.23*flame+sin(time*5)*.044,.72+.28*flame);
      }
    }
  };
}
