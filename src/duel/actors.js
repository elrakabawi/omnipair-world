import * as T from 'three';
import {aura} from '../coast/sea-magic.js';
import {Brush,sin,cos,pi} from '../coast/atelier.js';
import {human} from '../coast/human-cast.js';
import {makeCreature} from '../coast/beasts.js';
import {gold,ink,teal,fire,ice} from './garden.js';
const smooth=T.MathUtils.smoothstep;
const hump=(t,max,end)=>smooth(t,0,max)*(1-smooth(t,max,end));
function pool(scene){
  const g=new T.CircleGeometry(1,30).rotateX(-pi/2),a=[];
  for(let i=0;i<g.attributes.position.count;i++)a.push(.06,.024,.118,i?0:.88);
  g.setAttribute('color',new T.Float32BufferAttribute(a,4));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
  m.scale.set(1.057,1,.75);scene.add(m);return m;
}
// A brush stroke drawn through the actual edge path. At any frame rate
// there is at most one strip, covering at most the last tenth of a second.
function bladePaint(scene,blade){
  const geo=new T.BufferGeometry(),count=18;
  const points=new T.BufferAttribute(new Float32Array(count*6),3);
  const colors=new T.BufferAttribute(new Float32Array(count*8),4);
  geo.setAttribute('position',points);geo.setAttribute('color',colors);
  const indices=[];
  for(let i=0;i<2*count-2;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2);
  geo.setIndex(indices);
  const sweep=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,
    vertexColors:true,depthWrite:false,blending:T.AdditiveBlending}));
  sweep.frustumCulled=false;scene.add(sweep);
  const tmp=new T.Vector3(),history=new Float32Array(count);
  let last=-1;
  return (age,charge)=>{
    sweep.visible=age>=.031&&age<.315;
    if(!sweep.visible){last=-1;return}
    if(age<last||last<0)history.fill(-1);
    last=age;
    history.copyWithin(1,0,count-1);history[0]=age;
    points.array.copyWithin(6,0,(count-1)*6);
    for(let k=0;k<2;k++){
      tmp.set(0,k?1.657:.303,0).applyQuaternion(blade.quaternion).add(blade.position);
      points.setXYZ(k,tmp.x,tmp.y,tmp.z);
    }
    let n=0;
    for(;n<count&&age-history[n]<.118;n++){
      const a=(1-(age-history[n])/.118)*(1-smooth(age,.168,.315));
      colors.setXYZW(2*n,.145,.72,.976,a*.112);
      colors.setXYZW(2*n+1,charge?1:.231,charge?.71:1,charge?.251:1,a*.674);
    }
    geo.setDrawRange(0,(n-1)*6);
    points.needsUpdate=colors.needsUpdate=true;
  };
}
function player(scene){
  const model=new T.Group();scene.add(model);
  const h=human(model,5),bone=n=>model.getObjectByName(n);
  const hips=bone('Hips'),chest=bone('Spine'),neck=bone('Neck');
  const arm=bone('Shoulder_R'),elbow=bone('Elbow_R'),wrist=bone('Wrist_R');
  const off=bone('Shoulder_L'),guard=bone('Elbow_L');
  const b=new Brush();
  b.post('d59140',0,.188,0,.568,.47,.054,24);
  b.post('eabb5b',0,.256,0,.226,.566,.132,24);
  b.post('643546',0,.332,0,.221,.249,.059,20);
  b.post('ffcb6c',0,.406,0,.051,.212,.121,20);
  for(let i=0;i<28;i++){
    const a=i*pi/14;
    b.line(i%3?'be7739':gold,[sin(a)*.239,.324,cos(a)*.239],[sin(a)*.543,.223,cos(a)*.543],.007,.01,4);
  }
  b.petal(fire,-.14,.354,.21,.055,.131,.039);
  b.mesh(h.head,0,.056,0).rotation.x=-.117;
  const scarf=new Brush();
  for(let i=0;i<2;i++){
    const path=new T.PlaneGeometry(1,1,2,18),pos=path.attributes.position;
    for(let n=0;n<pos.count;n++){
      const v=.5-pos.getY(n),u=pos.getX(n),a=v*6.41+i*.918;
      pos.setXYZ(n,.115*sin(v*4+i*2)+.052*u*sin(a)-.068*i,
        .384-v*.401+.144*sin(a)+u*(.185-.087*v)+.024*cos(u*7),
        -.168-v*(1.56-i*.303)+.152*v*v*Math.abs(u));
    }
    path.computeVertexNormals();
    scarf.shape(path,i?'329fcb':'0d5fac',0,0,0);
  }
  const ribbon=scarf.mesh(chest);
  const edge=new Brush();
  edge.post(ink,0,0,0,.045,.041,.48,8);
  edge.post(gold,0,.219,0,.137,.091,.083,8);
  edge.petal(ice,0,-.235,0,.062,.118,.063);
  edge.petal(gold,0,.19,0,.24,.048,.044);
  for(const s of [-1,1])edge.line(gold,[s*.13,.213,0],[s*.249,.354,0],.058,.009,6);
  edge.petal('3174a3',0,.776,0,.124,.72,.058);
  edge.petal(ice,0,.849,0,.113,.822,.047);
  edge.petal('f5fefc',0,.921,0,.056,.692,.061);
  const blade=edge.mesh(scene),brush=bladePaint(scene,blade);
  const shadow=pool(scene);
  const shield=new Brush();
  for(const r of [.539,.631])shield.ring(ice,0,0,0,r,.016);
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    shield.petal(fire,.6*sin(a),.6*cos(a),0,.043,.166,.039,[0,0,-a]);
  }
  const disk=shield.mesh(model,0,1.184,.638);
  model.rotation.y=pi/2;
  return (s,t,after)=>{
    h.pose(t);
    const now=s.t+after,u=now-s.stamp;
    const parry=s.action==='parry'?hump(u,.084,.452):0;
    const step=s.action==='dodge'?hump(u,.142,.611):0;
    const hit=hump(now-s.recoil,.085,.52);
    const swinging=['riposte','burst','cut'].includes(s.action);
    const drive=swinging?hump(u,.115,.431):0;
    const arc=swinging?smooth(u,.018,.201)*(1-smooth(u,.227,.505)):0;
    const load=swinging?hump(u,.036,.115):0;
    const side=s.swings%2===1?1:-1;
    const down=s.mode==='lost'?smooth(after,.02,.755):0;
    const end=s.mode==='won'?smooth(after,.31,1.56):0;
    const lean=.093+.082*drive+.115*parry+.225*step+.38*down;
    model.position.set(-1.724+drive*(s.action==='burst'?.703:.832)-step*.336-hit*.442+.072*sin(2*t)+end*.989,.016,step*.821);
    model.rotation.y=pi/2+.253*step-.634*end;
    shadow.position.copy(model.position);shadow.position.y=.033;
    hips.position.y=hips.userData.rest[1]-lean;
    chest.rotation.set(.117+.421*drive-.386*hit+.268*parry+.642*step+.55*down,
      -.295+side*(.762*arc-.55*load),-.427*step+.145*hit,'YXZ');
    neck.rotation.set(-.21-.187*drive+.494*down,-.617*chest.rotation.y,.116*step);
    arm.rotation.set(-.288-1.052*drive-.622*parry-.903*end,
      side*(.81*load-.96*arc),-.455-.231*load-.288*drive,'YXZ');
    elbow.rotation.set(-.947+.708*drive-.391*parry-.577*load,0,.128);
    wrist.rotation.set(.028,-1.41,0);
    bone('Knuckles_R').rotation.x=1.39;bone('Fingertips_R').rotation.x=1.31;
    off.rotation.set(-.472-.726*parry+.979*drive,.34,.414+.405*hit);
    guard.rotation.set(-.81+.539*drive,.184,-.172);
    for(const [k,dir] of [['R',1],['L',-1]]){
      const bend=(k==='R'?-.751:-.142)-.263*step-.274*drive*dir-.75*down;
      const knee=(k==='R'?.747:.712)+.579*step+.258*drive+1.069*down;
      bone('Thigh_'+k).rotation.set(bend,0,-dir*.163);
      bone('Shin_'+k).rotation.x=knee;
      bone('Foot_'+k).rotation.set(-bend-knee,-dir*.127,dir*.159);
    }
    ribbon.rotation.x=.121*sin(t*5)-lean*.861;
    ribbon.rotation.y=.282*sin(t*3.14)+.51*drive;
    disk.visible=parry>.04;disk.scale.setScalar(.35+.86*parry);disk.rotation.z=parry;
    wrist.getWorldPosition(blade.position);
    blade.position.y-=.049;
    blade.rotation.set(.542+.124*sin(2*t)+.849*drive-1.071*load+.066*parry+.069*end+1.531*down,
      model.rotation.y+side*(-.916*load+1.102*arc),-.437+.091*end+.69*parry+.061*sin(2.2*t),'YXZ');
    brush(swinging?u:-1,s.trail);
  };
}
// The twelve marks of the broken clock return as the skirt of the bell.
function keepsake(scene){
  const root=new T.Group(),b=new Brush(),dark='125469';
  scene.add(root);
  b.ring(gold,0,.471,0,.138,.034);
  b.ring(fire,0,.471,0,.114,.013);
  b.post('c86b38',0,.324,0,.103,.259,.114);
  b.post(dark,0,.037,0,.216,.342,.485,24);
  b.post(gold,0,-.269,0,.348,.517,.151,24);
  b.post(ink,0,-.346,0,.499,.457,.051,24);
  b.post(fire,0,-.387,0,.456,.468,.034,24);
  for(const [r,h] of [[.237,.2],[.241,.16],[.332,-.133],[.352,-.199]])b.ring(gold,0,h,0,r,.013,[pi/2,0,0]);
  for(let i=0;i<12;i++){
    const a=i*pi/6;
    b.petal(i%2?ice:fire,.288*sin(a),.014,.288*cos(a),.052,.113,.033,[-.261,a,0]);
    b.petal(dark,.411*sin(a),-.254,.411*cos(a),.069,.079,.034,[-.801,a,0]);
  }
  b.mesh(root);
  const tail=new Brush();
  tail.post(gold,0,-.149,0,.038,.053,.291);
  tail.ball(fire,0,-.339,0,.107,.122,.107);
  tail.petal('ce3e37',0,-.57,0,.093,.223,.036);
  tail.petal(gold,0,-.552,.042,.032,.072,.016);
  const cord=tail.mesh(root,0,-.154,0);
  const light=aura(root,0,-.31,0,fire,3);
  const dial=new Brush();
  dial.ring(fire,0,0,0,.868,.009);
  for(let i=0;i<12;i++){
    const a=i*pi/6;
    dial.petal(i%3?fire:ice,.868*sin(a),.868*cos(a),0,.032,i%3?.066:.118,.029,[0,0,-a]);
  }
  const band=dial.mesh(root,0,-.074,-.176);
  return (won,t)=>{
    root.visible=won&&t>.359;
    if(!root.visible)return;
    const grow=smooth(t,.359,1.153);
    root.position.set(1.181,1.001+.861*grow+.078*sin(t*3.6),.073);
    root.scale.setScalar(.001+grow);
    root.rotation.set(.107,-.47+sin(t*2.31)*.196,.186*sin(t*5.31));
    band.rotation.z=t*.44;
    cord.rotation.z=-.442*sin(t*5.31-.53);
    light.material.opacity=.319+.132*cos(8*t);
  };
}
export function actors(scene){
  const courier=player(scene),bell=keepsake(scene);
  const {model:warden}=makeCreature('warden');
  const shadow=pool(scene);
  scene.add(warden);
  const enemy={index:0,kind:'warden',target:{position:new T.Vector3(-1.687,0,0)},flash:0,phase:1,swing:0,stagger:0};
  const pulses=[-1,1].map(side=>{
    const tip=warden.getObjectByName('talons'+side);
    const glow=aura(tip,0,-.027,.056,fire,1);
    const orbit=new T.Mesh(new T.TorusGeometry(.273,.016,5,36),new T.MeshBasicMaterial());
    tip.add(orbit);orbit.rotation.x=pi*.5;
    return {side,glow,orbit};
  });
  let prev,release=false;
  return (s,t,dt,after)=>{
    courier(s,t,after);
    if(s!==prev){
      warden.userData.revive();warden.visible=true;release=false;prev=s;
    }
    const won=s.mode==='won',lost=s.mode==='lost',broken=s.breakUntil>s.t;
    const now=s.t+after,pending=now<s.block;
    const type=pending?s.previous:s.kind;
    const delta=(pending?s.lastAt:s.at)-now;
    const span=pending?s.priorLead:s.lead;
    const active=s.mode==='fight'&&!broken&&(pending||(!s.counter&&delta<span&&delta>=-.1));
    const lean=active?smooth(span-delta,0,span):0;
    const blast=hump(now-s.hit,.104,.371);
    const catchHit=now-s.block;
    const elapsed=Math.min(catchHit>=0?catchHit:99,now-s.recoil);
    const close=Math.max(active?smooth(1-delta/span,.718,.984):0,1-smooth(elapsed,.022,.461));
    const fall=hump(catchHit,.151,.592);
    warden.scale.setScalar(1.003);
    warden.rotation.y=-1.235+.074*sin(t*2.6)+.175*fall;
    warden.position.set(1.551+.064*sin(1.3*t)-1.04*close+.281*blast+.162*fall,0,-.086);
    for(const {glow,orbit,side} of pulses){
      glow.visible=orbit.visible=active&&(side===1||type!=='sweep');
      const colour=type==='wave'?ice:fire;
      glow.material.color.copy(colour);orbit.material.color.copy(colour);
      glow.material.opacity=.14+.792*lean;
      glow.scale.setScalar(.816+lean*.637);
      orbit.scale.setScalar(.375+lean*.987);
      orbit.rotation.y=t*4.6;
    }
    shadow.position.set(warden.position.x,.044,warden.position.z);
    shadow.visible=!won||after<.66;
    bell(won,after);
    if(won){
      if(!release){release=true;warden.userData.release(enemy)}
      const u=Math.min(1,after/1.19);
      warden.userData.bow(u);
      // The shared rig restores campaign scale as it falls. Keep its arena size.
      warden.scale.setScalar(1.003*Math.max(.001,1-smooth(u,.37,.84)));return;
    }
    enemy.phase=s.life<=51?3:s.life<=91?2:1;
    enemy.flash=Math.max(0,.229-(s.t-s.hit));
    enemy.stagger=broken?.544:(catchHit>=0&&catchHit<.462?.612-catchHit:0);
    enemy.move={kind:type==='slam'?'targeted':type==='wave'?'wave':'melee',windup:span,rest:.59};
    enemy.swing=active?Math.max(.001,delta):0;
    enemy.rest=Math.max(0,.59-elapsed);
    warden.userData.pose(enemy,t,dt,active&&lean>.617);
    if(broken||lost)warden.getObjectByName('spine').rotation.x+=broken?.284:-.102;
    if(lost)warden.getObjectByName('head').rotation.x+=.11*sin(after*1.53);
  };
}
