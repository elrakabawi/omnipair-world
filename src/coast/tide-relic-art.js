import {Group,MathUtils} from 'three';
import {heightAt} from './land.js';
import {Brush,U,pi,sin,cos} from './atelier.js';
import {mount,spin,star,paper,cache,shell,sail,chime,carp,crescent,shellStone,
  ink,brass,lacquer,gold,ivory,jade,vermilion,indigo,foam,sun,tau} from './tide-relic-paint.js';

const group=(parent,x=0,y=0,z=0)=>{
  const child=new Group();parent.add(child);child.position.set(x,y,z);
  return child;
};
const damp=(a,b,dt,speed=11)=>dt>=1?b:MathUtils.damp(a,b,speed,dt);
const orient=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const digit=(p,i)=>p>>(2*i)&3;
const open=(p,i)=>(p^3)>>i&1;
const rise=(progress)=>MathUtils.smoothstep(progress,0,1);

const count=[3,1,2];
function stars(b,n,y=0){
  for(let i=0;i<n;i++)star(b,(i-(n-1)*.5)*.439,y,0,.228);
}
function hoop(b,h,r,c,n=12){
  spin(b,[[h-.019,r-.016],[h,r+.021,c],[h+.017,r-.017,c]],n);
}

// Lantern wakes inside a second skin. The lifted prongs are paper flames,
// bright enough to read at noon without a separate point light.
function wick(root,base,i){
  spin(base,[[.5,.31],[.65,.163,brass],[1.412,.094,ink],[1.616,.283,jade],
    [1.66,.313,gold],[1.686,.25,indigo]],8);
  const toy=group(root,0,2.306);
  const unlit=new Brush(),lit=new Brush();
  paper(unlit,false);paper(lit,true);
  for(let j=0;j<8;j++){
    const a=j*tau/8;
    lit.petal(j%2?sun:gold,.143*sin(a),.704,.143*cos(a),.067,.277,.07,
      [.36,a,0],.068);
  }
  const shade=mount(unlit,toy),flame=mount(lit,toy),insignia=new Brush();
  stars(insignia,count[i]);
  const badge=mount(insignia,toy,0,.986);
  return ({p,t,angle,dt,pulse,shake,done})=>{
    const on=p>=count[i];
    shade.visible=!on;flame.visible=on;
    toy.position.y=damp(toy.position.y,2.306+(on?.228:0)+done*.469+.141*pulse,dt);
    toy.rotation.z=.047*sin(t*2.6+i)+shake*.16;
    toy.rotation.y=.15*sin(t*2+i);
    badge.rotation.y=angle-toy.rotation.y;
    badge.position.y=on?1.186:.947;
    toy.scale.setScalar(1+.133*pulse);
  };
}

function valve(root,base,i,center=false){
  const col=[vermilion,'ef8656','ec8980'];
  for(let j=0;j<9;j++){
    const a=j*tau/9;
    base.petal(col[j%3],sin(a)*.64,.57,cos(a)*.64,.078,.24,.104,[.522,a,0]);
    if(j%3!==0)continue;
    const at=(r,y)=>[sin(a)*r,y,cos(a)*r];
    base.line('ef6d74',at(.56,.254),at(.896,.851),.083,.054,5);
    base.line('d75060',at(.772,.62),at(1.168,.724),.069,.043,5);
    base.petal(ivory,...at(1.163,.72),.058,.063,.059);
  }
  if(!center){
    spin(base,[[.511,.417],[.597,.529,brass],[.831,.343,jade],
      [1.239,.236,indigo],[1.438,.373,gold],[1.503,.408,ink]],12);
    for(let j=0;j<6;j++){
      const a=j*pi/3;
      base.petal(j%2?'fc7871':ivory,.443*sin(a),.881,.443*cos(a),.065,.34,.096,[.41,a,.15]);
    }
  }
  const swivel=group(root);
  const home=group(swivel,0,center?.846:1.811,-.733);
  const lower=new Brush(),upper=new Brush(),gem=new Brush();
  shell(lower,false);shell(upper,true);
  lower.line(gold,[-.31,0,0],[.31,0,0],.085,.085,7);
  for(const side of [-1,1])lower.rock(brass,side*.269,0,0,.091,.129,.129);
  const fixed=mount(lower,home),jaw=mount(upper,home);
  fixed.rotation.x=.066;
  gem.ball('f5e4c7',0,0,0,.313,.308,.316);
  gem.ball(foam,-.088,.158,.173,.101,.077,.113);
  star(gem,.089,.13,.257,.105);
  const pearl=mount(gem,home,0,.237,.844);
  let u=0;
  return ({p,t,pulse,dt,done,angle})=>{
    if(!center)swivel.rotation.y=angle;
    u=damp(u,center?done:open(p,i),dt,7.4);
    jaw.rotation.x=.036-1.34*u-.097*pulse;
    pearl.position.y=.088+u*(.578+.069*sin(t*2+i))+.113*pulse+done*.308;
    pearl.scale.setScalar(.293+u*.85);
    pearl.visible=u>.081;
    home.rotation.z=.112*pulse;
  };
}
function spool(root,base,i,target){
  const axis=group(root);
  const b=new Brush(), kite=new Brush();
  spin(base,[[.528,.235],[.614,.331,brass],[.823,.183,jade],[.916,.269,gold],
    [.952,.2,ink]],12);
  const h=2.093+.68*target;
  // Gold sight behind the sail on the same stay. It remains legible from
  // the back of the hill, even when the player approaches off the path.
  b.line(ink,[0,.657,-.198],[0,4.467,-.198],.056,.024,6);
  for(let n=0;n<3;n++){
    const y=2.192+n*.993;
    b.line(brass,[-.16,y,-.19],[.16,y,-.19],.048,.054,5);
    b.petal(n===target?sun:gold,.17,y,-.179,.067,.077,.068);
  }
  for(const s of [-1,1]){
    const tip=[s*.94,h+.081,-.139];
    b.line(sun,[0,h+1.073,-.139],tip,.046,.044,6);
    b.line(sun,[0,h-1.11,-.139],tip,.041,.047,6);
    b.petal(gold,...tip,.104,.131,.071);
    b.line('923c40',[s*.133,.746,.209],[s*.467,.81,.394],.128,.103,8);
  }
  mount(b,axis);
  sail(kite,false);
  const sheet=mount(kite,axis,0,2.093,.052);
  return ({p,t,pulse,angle,dt,done})=>{
    axis.rotation.y=angle;
    const n=digit(p,i);
    const y=2.093+.68*n+done*(.544+.173*sin(t*1.8+i));
    sheet.position.y=damp(sheet.position.y,y,dt);
    sheet.rotation.z=(n===target?.018:.112)*sin(t*2.7+i)+.192*pulse;
    sheet.rotation.x=.081*sin(t*2.03+i);
  };
}

function pearls(b,i,x,y,z){
  for(let j=0;j<=i;j++){
    b.rock(foam,x+.198*(j-i*.5),y,z,.093,.094,.073);
  }
}
function belfry(root,base,i){
  const arch=new Brush(),tone=new Brush();
  for(const s of [-1,1]){
    const x=.736*s;
    arch.line(lacquer,[x,.018,0],[x,2.56,0],.094,.083,8);
    arch.line(gold,[x,.49,0],[x,.66,0],.114,.109,8);
    arch.line(brass,[x,2.136,0],[x*.48,2.479,0],.064,.093,5);
    arch.line(jade,[0,2.567,0],[x*1.44,2.662,0],.178,.082,6);
    arch.petal(sun,x*1.44,2.745,0,.085,.124,.044);
  }
  arch.box(ink,0,2.463,0,2.095,.153,.186);
  arch.box(gold,0,2.403,0,2.154,.044,.212);
  pearls(arch,i,0,2.581,.214);
  const axis=group(root);
  mount(arch,axis);
  chime(tone,i);
  const bronze=mount(tone,axis,0,2.406,0);
  const size=1.28-.196*i;
  bronze.scale.setScalar(size);
  base.line(gold,[0,.375,0],[0,.674,0],.154,.044,7);
  base.petal(ink,0,.682,0,.078,.142,.068);

  return ({p,t,angle,swing,done})=>{
    axis.rotation.y=angle;
    bronze.rotation.z=.039*sin(t*1.77+i)+.672*swing+.177*done*sin(t*2.66-i);
    bronze.rotation.x=.171*swing;
  };
}
function lagoon(root,base,i,target){
  // Raise the swimming silhouette above the straw brim at shoulder-camera
  // distance. The stream beneath bends into the same direction as the fish.
  spin(base,[[.525,.507],[.624,.464,indigo],[.684,.389,gold],
    [1.32,.237,'265878'],[1.42,.407,brass],[1.49,.378,gold],
    [1.54,.611,jade],[1.678,.862,indigo],[1.803,.971,brass],
    [1.84,.967,gold],[1.842,.877,jade],[1.849,0,'176578']],20);
  for(let j=0;j<8;j++){
    const a=tau*j/8;
    base.petal(j%2?jade:'34c6c5',.384*sin(a),1.078,.384*cos(a),.087,.417,.075,[-.169,a,0]);
  }
  for(let j=0;j<16;j++){
    const a=j*pi/8;
    base.petal(j===0?foam:ivory,sin(a)*.924,1.857,cos(a)*.924,.045,.056,j===0?.213:.081,[0,a,0]);
  }
  // The open V and the inlaid wave both point toward the mother moon.
  for(const s of [-1,1]){
    base.line(gold,[s*.343,1.878,.887],[0,1.969,1.301],.047,.063,5);
  }
  const fish=new Brush();
  carp(fish,[vermilion,jade,'f87539'][i]);
  const koi=mount(fish,root,0,2.32);
  koi.scale.setScalar(1.182);
  const water=new Brush();
  for(let j=0;j<8;j++){
    const a=j*pi/4;
    water.petal(j%2?foam:'bcf2f3',.537*sin(a),2.071+.135*cos(j*4),.537*cos(a),.035,.099,.035,[.327,a,0]);
    if(j%2===0)water.petal(foam,.795*sin(a),2.346,.795*cos(a),.042,.065,.042);
  }
  const spray=mount(water,root);
  let turn=-target*pi/2;
  return ({p,t,dt,pulse,done})=>{
    const code=digit(p,i);
    spray.visible=code===target;
    spray.rotation.y=t*.57;
    const goal=(code-target)*pi/2;
    const delta=Math.atan2(sin(goal-turn),cos(goal-turn));
    turn+=damp(0,delta,dt,14);
    koi.rotation.y=turn+.046*sin(t*2.739+i);
    koi.rotation.x=.052*sin(t*2+i)-.332*pulse;
    koi.position.y=2.308+.064*sin(t*2.1+i)+.23*pulse+done*(.32+.212*sin(t*1.849+i));
  };
}

// The tune is made of pearls. A little boat under the stave marks the next
// beat. Keep the score on the same reading side whichever pier you use.
function score(root,large,bells){
  const frame=new Brush(),marks=new Brush();
  frame.box(ink,0,0,0,2.9,.527,.119);
  for(const s of [-1,1]){
    frame.box(gold,0,.242*s,.058,3.04,.036,.063);
    frame.petal(vermilion,s*1.48,0,0,.114,.296,.097);
    frame.line(gold,[1.536,.12*s,0],[1.705,0,0],.038,.053,4);
  }
  bells.forEach((n,j)=>{
    pearls(frame,n,(j-1.5)*.686,0,.077);
    if(j<3)frame.petal(brass,(j-1)*.686,0,.063,.024,.122,.019);
  });
  const stave=mount(frame,root,0,large?3.674:3.16);
  marks.petal(sun,0,0,0,.147,.076,.068);
  marks.petal(vermilion,0,.087,0,.054,.111,.04);
  const cursor=mount(marks,stave,-1.029,-.323,.073);
  stave.scale.setScalar(large?1.547:.797);
  return ({angle,p,t,dt})=>{
    stave.rotation.y=angle;
    cursor.visible=p<4;
    cursor.position.x=damp(cursor.position.x,(p-1.5)*.686,dt);
    cursor.position.y=-.354+.043*sin(4*t);
  };
}

function centre(root,base,id,seq){
  if(id==='coral'){
    const wreath=group(root,0,-.194);
    wreath.scale.setScalar(1.89);
    const paint=new Brush(),wave=valve(wreath,paint,0,true);
    mount(paint,wreath);
    return frame=>{
      wreath.rotation.y=frame.angle;
      wave(frame);
    };
  }
  if(id==='lagoon'){
    spin(base,[[.53,.697],[.782,1.252,jade],[.845,1.288,gold],[.894,0,'196186']],24);
    hoop(base,.917,1.142,foam,24);
    const orb=new Brush(),fry=new Brush();
    crescent(orb,1.479);
    for(let i=0;i<24;i++){
      const a=i*pi/12;
      orb.petal(i%6?gold:foam,1.679*sin(a),1.679*cos(a),0,.036,i%6?.065:.167,.042,[0,0,-a]);
    }
    carp(fry,vermilion);
    const moon=mount(orb,root,0,2.928),wheel=group(root),fish=mount(fry,wheel,1.3,1.12);
    return ({t,angle,done,pulse})=>{
      moon.rotation.y=angle;
      moon.rotation.z=.067*sin(t*2.4)+.149*pulse;
      moon.position.y=2.617+.083*sin(t*2.77)+done*.274;
      wheel.rotation.y=-t*(.32+done*.349);
      fish.position.y=1.244+.077*sin(t*3)+done*(.69+.662*sin(t*3.5));
      fish.rotation.x=-.116*cos(t*3)-done*.868*cos(t*3.5);
    };
  }
  if(id==='kites'){
    const cloth=new Brush();
    sail(cloth,true);
    const wing=mount(cloth,root,0,3.66);
    wing.scale.setScalar(1.308);
    base.line(lacquer,[0,.426,0],[0,2.927,0],.108,.052,8);
    for(let j=0;j<3;j++)hoop(base,.932+j*.287,.132,gold);
    return ({t,angle,done,pulse})=>{
      wing.rotation.set(.137*sin(t),angle,.164*sin(t*2.24)+pulse*.159,'YXZ');
      wing.position.y=3.027+.112*sin(t*1.91)+done*(.807+.267*cos(t*1.775));
      wing.position.x=done*.672*sin(t*1.357);
    };
  }
  if(id==='bells'){
    const song=score(root,true,seq),bow=new Brush(),rope=new Brush();
    chime(rope,1);
    for(const s of [-1,1]){
      bow.line(ink,[s*.969,-.35,0],[s*1.243,3.349,0],.147,.108,8);
      bow.line(gold,[s*1.095,1.844,0],[s*1.107,2.024,0],.156,.155,8);
      bow.line(lacquer,[s*1.11,2.176,0],[s*.703,3.034,0],.098,.057,6);
      bow.line(jade,[0,3.144,0],[s*1.85,3.293,0],.208,.124,6);
      for(let i=0;i<6;i++){
        const x=1.457+i*.148;
        bow.petal(i%2?jade:indigo,x*s,3.294+i*.071,0,.167,.48-.047*i,.092,[0,0,-s*1.193]);
      }
    }
    bow.box(gold,0,2.986,0,3.617,.082,.368);
    const arch=mount(bow,root),bell=mount(rope,arch,0,2.98);
    bell.scale.setScalar(1.844);
    return frame=>{
      song(frame);
      arch.rotation.y=frame.angle;
      bell.rotation.z=.39*frame.swing+(.048+.21*frame.done)*sin(frame.t*2.875);
    };
  }
  const lamp=new Brush(),crown=new Brush();
  paper(lamp,false);paper(crown,true);
  for(let i=0;i<12;i++){
    const a=i*pi/6;
    base.petal(i%2?vermilion:gold,.62*sin(a),.791,.62*cos(a),.146,.494,.142,[.597,a,0]);
  }
  const balloon=group(root,0,2.597);
  const dim=mount(lamp,balloon),on=mount(crown,balloon);
  balloon.scale.setScalar(1.88);
  const chain=new Brush();
  for(let j=1;j<=3;j++){
    for(let k=0;k<j;k++)star(chain,(j-2)*.843+(k-(j-1)*.5)*.22,(j-2)*.422,.035,.121);
    if(j<3)chain.line(gold,[(j-2)*.854+.194,(j-2)*.422,0],[(j-1)*.854-.267,(j-1)*.422,0],.016,.024,4);
  }
  const sky=mount(chain,balloon,0,.045,.636);
  return ({t,angle,done,p,pulse})=>{
    on.visible=done>.03;dim.visible=!on.visible;
    balloon.rotation.y=angle;
    balloon.rotation.z=.068*sin(t*2.2);
    balloon.position.y=2.654+.173*sin(t*1.85)+p*.095+done*.441+.124*pulse;
    sky.visible=done<.691;
  };
}

// Trace low, broken shell inlay on the height field. The coral only joins
// each end to the middle valve, so the plant itself describes the linkage.
function channels(root,isle){
  const b=new Brush();
  const coral=isle.id==='coral';
  function vein(a,d){
    const bearing=orient(a,d),dx=sin(bearing),dz=cos(bearing);
    const length=Math.hypot(a.x-d.x,a.z-d.z);
    const n=Math.ceil(length/.587),start=1.36;
    const at=(u,k=0)=>{
      const s=u*(length-start*2)+start, w=.482*sin(u*tau)+k;
      const x=a.x+s*dx+dz*w,z=a.z+s*dz-dx*w;
      return [x,heightAt(x,z)+.048,z];
    };
    let prev=at(0);
    for(let i=1;i<=n;i++){
      const p=at(i/n);
      if(coral){
        b.line(i%2?vermilion:'da5666',prev,p,.086,.079,5);
        const side=i%2===0?1:-1;
        b.petal(i%3?'ee8262':ivory,...at(i/n,.157*side),.098,.081,.286,[.046,bearing+side*.94,0]);
      }else{
        shellStone(b,...p,.121+.044*sin(i*2.16),.148+.06*cos(i*1.4),bearing+.247*sin(i),i%4?'a17763':'c09258');
        if(i%4===0)b.petal(gold,p[0],p[1]+.076,p[2],.079,.036,.136,[0,bearing,0]);
      }
      prev=p;
    }
  }
  if(coral){vein(isle.sites[0],isle.sites[1]);vein(isle.sites[1],isle.sites[2])}
  else for(const site of isle.sites)vein(site,isle);
  return mount(b,root);
}
function response(root){
  const up=new Brush(),down=new Brush();
  for(let j=0;j<11;j++){
    const a=j*tau/11;
    up.petal(j%2?foam:sun,sin(a),.298*sin(j*11),cos(a),.082,.207,.071,[.69,a,0]);
    down.petal(j%2?vermilion:gold,sin(a),0,cos(a),.123,.057,.055,[0,a,0]);
  }
  const light=mount(up,root),rust=mount(down,root);
  light.visible=rust.visible=false;
  return (pos,age,good)=>{
    light.visible=age>=0&&age<.611&&good;
    rust.visible=age>=0&&age<.611&&!good;
    const show=good?light:rust;
    if(!show.visible)return;
    const u=age/.611,k=.016+sin(u*pi);
    show.position.copy(pos);
    show.position.y+=good?1.3+u*2.177:1.429-.916*u;
    show.rotation.y=.336*u;
    show.scale.set(.712+.469*u,k,.712+.469*u);
  };
}
function celebration(parent,id){
  const dance=group(parent,0,2.96),b=new Brush();
  if(id==='coral'){
    for(let i=0;i<6;i++){
      const a=i*pi/3;
      b.petal(i%2?'ff8859':'f35863',sin(a)*.232,cos(a)*.232,0,.163,.309,.098,[0,0,-a]);
    }
    b.ball(ivory,0,0,.061,.192,.181,.132);
  }else if(id==='lagoon')carp(b,jade);
  else if(id==='kites')sail(b,false);
  else if(id==='bells')chime(b,1);
  else paper(b,true);
  const toy=mount(b,dance),orbit=[toy];
  for(let i=1;i<5;i++){const twin=toy.clone();dance.add(twin);orbit.push(twin)}
  return ({t,done,pulse})=>{
    dance.visible=done>.011;
    if(!dance.visible)return;
    dance.rotation.y=-t*.398;
    dance.position.y=(id==='kites'?3.386:id==='reach'?2.919:2.731)+.641*pulse;
    orbit.forEach((m,j)=>{
      const a=j*tau/5,r=2.04+.855*done;
      m.position.set(sin(a)*r,.755*sin(2*t+2*a),cos(a)*r);
      m.rotation.set(.272*sin(t+2*a),id==='lagoon'?a-pi/2:a,.246*cos(t*2.52+a));
      m.scale.setScalar((id==='lagoon'?.763:.635)*done);
    });
  };
}

export function createRelics(scene,isle,sequence,targets) {
  const root=group(scene),id=isle.id;
  root.name='Tide cache · '+isle.name;
  const lines=channels(root,isle),show=response(root);
  const stations=isle.sites.concat(isle).map((pt,i)=>{
    const center=i===3;
    const fixed=group(root,pt.x,heightAt(pt.x,pt.z),pt.z);
    fixed.name=id+(center?' · cache':' · site '+i);
    if(!center)fixed.rotation.y=orient(pt,isle);
    const b=new Brush();
    cache(b,center);
    const assemble={reach:wick,coral:valve,bells:belfry,kites:spool,lagoon};
    const update=center?centre(fixed,b,id,sequence):assemble[id](fixed,b,i,targets?.[i]);
    const melody=!center&&id==='bells'?score(fixed,false,sequence):null;
    const orbital=center?celebration(fixed,id):null;
    mount(b,fixed);
    const ring=new Brush();
    hoop(ring,.137,.812,foam,16);
    for(let j=0;j<6;j++)ring.petal(foam,.827*sin(j*pi/3),.216,.827*cos(j*pi/3),.056,.111,.057);
    const band=mount(ring,fixed);
    return {fixed,band,update,melody,orbital};
  });
  let last=-Infinity,hit=-Infinity,source=3,good=true,finale=false,solved=0;
  const f={};
  function reset(){last=hit=-Infinity}
  function respond(index,ok,done,t) {
    hit=t;source=index<0?3:index;good=ok;finale=done;
  }
  function update(now,feet,eye,p,done,close){
    const animate=U.breeze.value>0,age=now-hit;
    f.dt=animate&&now>=last?now-last:1;last=now;
    f.t=animate?now:0;
    f.p=p;
    solved=damp(solved,Number(done),f.dt,4);
    f.done=solved;
    const flash=age<.701&&age>=0 ? sin(pi*rise(age/.701)) : 0;
    lines.visible=close;
    show(stations[source].fixed.position,animate?age:Infinity,good);
    stations.forEach(({fixed,band,update,melody,orbital},i)=>{
      const center=i===3;
      fixed.visible=close||center;
      if(!fixed.visible)return;
      f.angle=orient(fixed.position,eye??feet)-fixed.rotation.y;
      const strike=source===i || center&&finale;
      f.pulse=strike&&animate?flash:0;
      f.shake=strike&&!good?f.pulse*sin(35*age):0;
      f.swing=strike&&animate&&age<1.8?sin(age*13)*Math.exp(-age*2.371):0;
      const matched=center?done:sequence?sequence.indexOf(i)<p:
        id==='coral'?open(p,i):digit(p,i)===targets[i];
      band.visible=!!matched;
      update(f);
      melody?.(f);
      orbital?.(f);
    });
  }
  return {root,update,respond,reset};
}
