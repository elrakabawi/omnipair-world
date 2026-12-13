// Island keepsakes sit outside the campaign ledger. Each shoreline has one
// small integer, so tapping twice before the next frame never drops a turn.
import { islands } from './archipelago.js';
import { createRelics } from './tide-relic-art.js';

export const tideStamps = {
  reach:  {name:'Lamplighter',icon:'✦'},
  coral:  {name:'Reef Tender',icon:'❀'},
  kites:  {name:'Wind Weaver',icon:'◇'},
  bells:  {name:'Echo Pilot',icon:'♫'},
  lagoon: {name:'Moonfinder',icon:'☾'}
};

const clues = {
  reach: 'Light the fewest stars first.',
  coral: 'Wake every pearl along the vines.',
  kites: 'Fit each kite in its gold frame.',
  bells: 'Count dots from left to right.',
  lagoon: 'Face all fish toward the moon.'
};
const sequences = {reach:[1,2,0], bells:[2,0,0,1]};
const targets = {kites:[1,2,1], lagoon:[2,1,3]};
const notes = ['beacon-dusk','beacon-swap','beacon-loan'];
const mask = [3,7,6]; // flip this shell and every shell joined directly to it
const lanes = [0,2,4];
const digit = (p,i) => (p >> lanes[i]) & 3;
const pack = digits => digits.reduce((code,d,i)=>code | (d<<lanes[i]),0);
const finished = {reach:3,coral:4,kites:pack(targets.kites),bells:4,lagoon:pack(targets.lagoon)};
function safe(id,value) {
  if(!Number.isInteger(value) || value<0 || value===finished[id])return 0;
  if(sequences[id])return value<finished[id]?value:0;
  if(id==='coral')return value<8 ? value : 0;
  return value<64 && (id!=='kites' || lanes.every(n=>((value>>n)&3)<3)) ? value : 0;
}
function open(p,i) {return !!((3^p)&(1<<i))}
function turn(id,p,i) {
  if(sequences[id])return p + Number(i===sequences[id][p]);
  if(id==='coral')return p ^ mask[i];
  const value=(digit(p,i)+1)%(id==='kites'?3:4);
  return (p & ~(3<<lanes[i])) | (value<<lanes[i]);
}
function status(id,p,i) {
  if(sequences[id])return sequences[id].indexOf(i)<p;
  if(id==='coral')return open(p,i);
  return digit(p,i)===targets[id][i];
}
function action(id,p,i) {
  switch(id){
    case 'reach': return status(id,p,i)?'Fan the flame':'Light · '+[3,1,2][i]+(i===1?' star':' stars');
    case 'coral': return (i===1?'Flip all':'Flip pair')+' · '+[0,1,2].filter(j=>open(p,j)).length+'/3 open';
    case 'kites': return digit(p,i)===2?'Reel kite in':'Loosen line';
    case 'bells': return 'Ring · '+['low','middle','high'][i];
    case 'lagoon': return 'Turn fish ↻'+(status(id,p,i)?' · Aligned':'');
  }
}
const distance2=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2;

export function createTideRiddles(scene,{progress,award,effect}) {
  const courts=islands.filter(isle=>Object.hasOwn(tideStamps,isle.id)).map(isle=>{
    const {id}=isle;
    return {
      isle,id, art:null, shown:false,
      read:()=>progress.solved[id]?finished[id]:safe(id,progress.pieces[id]),
      build:()=>createRelics(scene,isle,sequences[id],targets[id]),
    };
  });
  let clock=0,notice=null;
  function near(feet) {
    for(const court of courts){
      const {isle}=court;
      if(distance2(feet,isle)>(Math.max(isle.rx,isle.rz)+4)**2)continue;
      let best=3.2**2,site=-2;
      for(let i=-1;i<3;i++){
        const d=distance2(feet,i<0?isle:isle.sites[i]);
        if(d<=best){best=d;site=i}
      }
      if(site!==-2)return {court,site};
    }
    return null;
  }
  function prompt(feet) {
    const q=near(feet);
    if(!q)return '';
    const {court:{id,read},site}=q;
    const text=notice?.id===id&&notice.site===site&&notice.until>clock ? notice.text : '';
    if(text)return 'E · '+text;
    if(progress.solved[id])return 'E · '+tideStamps[id].icon+' '+tideStamps[id].name+' · Replay';
    return 'E · '+(site<0?'Read the carving':action(id,read(),site));
  }
  function use(feet) {
    const q=near(feet);
    if(!q)return false;
    const {court,site}=q,{id}=court;
    const art=court.art??=court.build();
    const p=court.read();
    notice=null;
    if(progress.solved[id]){
      art.respond(site,true,true,clock);
      effect?.(id==='bells'&&site>=0?notes[site]:'rune');
      return true;
    }
    if(site<0){
      notice={id,site,text:clues[id],until:clock+6};
      art.respond(-1,true,false,clock);
      effect?.('stow');
      return true;
    }
    const next=turn(id,p,site);
    const done=next===finished[id];
    // A partial turn toward a target is useful. Only answer a genuine miss
    // (including overshooting a completed setting) with a falling accent.
    const ok=sequences[id]?next!==p || (id==='reach'&&status(id,p,site))
      : id==='coral'||!status(id,p,site);
    if(next!==p)progress.pieces[id]=next;
    if(!ok)notice={id,site,text:clues[id],until:clock+2.9};
    art.respond(site,ok,done,clock);
    if(id==='bells')effect?.(notes[site]);
    else if(!done)effect?.(!ok?'puzzle-miss':id==='coral'?'bowl-moon':
      targets[id]&&!status(id,next,site)?'stow':'rune');
    if(done)award(id);
    return true;
  }
  function reset(){
    notice=null;
    for(const c of courts)c.art?.reset();
  }
  function update(t,feet,eye) {
    clock=t;
    for(const c of courts){
      const range=distance2(c.isle,feet);
      if(range>104**2){
        if(c.shown){c.art.root.visible=false;c.shown=false}
        continue;
      }
      const art=c.art??=c.build();
      if(!c.shown){art.root.visible=true;c.shown=true}
      art.update(t,feet,eye,c.read(),!!progress.solved[c.id],range<64**2);
    }
  }
  function state(){
    return {solved:{...progress.solved},pieces:{...progress.pieces}};
  }
  return {update,prompt,use,reset,state};
}
