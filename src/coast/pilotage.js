import {BRIDGE,islands,ports,lanes,landsAt,track} from './archipelago.js'
import {createTideRiddles,tideStamps} from './tide-riddles.js'
import {makeBoat} from './story-world.js'
import {createLogbook} from './logbook.js'
import {createCompass} from './compass.js'
import {heightAt} from './land.js'
import './pilotage.css'

export const stampOrder=['reach','coral','kites','bells','lagoon','hat']
export const scraps={
 reach:'Two shadows in the lantern. One hat between us.',
 coral:'She kept the pearl. I got the noisy half.',
 kites:'I tied her kite to my belt. We both went flying.',
 bells:'Two clear notes, then a knock. Our secret call.',
 lagoon:'She drew the moon in a puddle and jumped in.',
 hat:'On the back, in her smallest writing — “Race you home.”'
}
export function sticker(id){
 const i=stampOrder.indexOf(id),s=document.createElement('i')
 s.className='pilot-seal'
 s.style.backgroundPosition=(i%3*50)+'% '+(i>2?100:0)+'%'
 s.setAttribute('aria-hidden',true)
 return s
}
export function bridgeSolids(){
 const {start,end,half,z,deck}=BRIDGE
 const base={x:(start+end)/2,hx:(start-end)/2,z,yaw:0}
 return [{...base,y:deck()-.18,hy:.18,hz:half},
   ...[-1,1].map(side=>({...base,y:deck()+.69,hy:.69,hz:.095,z:z+side*(half-.06)}))]
}
export const sightings={home:'Two red flags',coral:'Rose-pink surf',kites:'Silk in the wind',bells:'Distant chimes',lagoon:'Silver ripples',summer:'Amber orchard',bank:'The waterwheel'}
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export function crossings(id,count){
 return lanes().filter(l=>(l.a===id||l.b===id)&&l.unlock<=count).map(l=>{
   const to=l.a===id?l.b:l.a
   const path=track(l.a===id?l.points:[...l.points].reverse())
   const a=ports()[id],b=ports()[to],d=Math.atan2(b.x-a.x,a.z-b.z)
   const bearing=['N','NE','E','SE','S','SW','W','NW'][(Math.round(4*d/Math.PI)+8)%8]
   return {from:id,to,path,key:l.id,bearing,heading:d}
 })
}
export function pilotage({scene,journey,openMap,sail,modal,effect}){
 const chart=createLogbook(journey),state=chart.progress
 const compass=createCompass({open:openMap,chart})
 const berth=document.createElement('dialog')
 berth.id='atlas-berth'
 berth.setAttribute('aria-labelledby','quay-name')
 berth.innerHTML='<div class="pier-head"><div><small>Free passage</small><h2 id="quay-name"></h2></div><button aria-label="Stay ashore">×</button></div><div class="berth-list"></div>'
 const toast=document.createElement('div')
 toast.id='pilot-stamp';toast.hidden=true;toast.setAttribute('role','status')
 document.body.append(berth,toast)
 let tid
 function award(id){
   state.solved[id]=true
   chart.change(true)
   effect('beacon-swap')
   const all=Object.values(state.solved).filter(Boolean).length===5
   toast.replaceChildren(sticker(all?'hat':id))
   const t=document.createElement('div')
   t.innerHTML='<b>'+(all?'Five stamps · The return':tideStamps[id].name)+'</b>'+scraps[all?'hat':id]
   toast.append(t);toast.hidden=false
   clearTimeout(tid);tid=setTimeout(()=>{toast.hidden=true},3800)
 }
 const puzzles=createTideRiddles(scene,{progress:state,award,effect})
 const quays=Object.values(ports())
 const moored=makeBoat()
 scene.add(moored);moored.visible=false
 function close(){if(berth.open){berth.close();if(berth.contains(document.activeElement))document.activeElement.blur();modal(false)}}
 berth.querySelector('button').onclick=close
 berth.oncancel=e=>{e.preventDefault();close()}
 berth.onkeydown=e=>{
   if(!berth.open)return
   if(e.code==='Escape'){e.preventDefault();close()}
   const buttons=Array.from(berth.querySelectorAll('[data-sail-to]'))
   if(/^Digit[1-4]$/.test(e.code))buttons[Number(e.key)-1]?.click()
   if(/^Arrow/.test(e.code)){
     const reverse=/Up|Left/.test(e.code)
     buttons[(buttons.indexOf(document.activeElement)+(reverse?-1:1)+buttons.length)%buttons.length]?.focus()
     e.preventDefault()
   }
   e.stopPropagation()
 }
 function choose(p){
   const list=berth.querySelector('.berth-list')
   berth.querySelector('h2').textContent=p.name
   list.replaceChildren()
   crossings(p.id,journey.count).forEach((route,i)=>{
     const b=document.createElement('button'),q=ports()[route.to]
     const name=state.visited['quay-'+q.id]?q.name:sightings[q.id]
     b.dataset.sailTo=q.id
     b.innerHTML='<span style="transform:rotate('+route.heading+'rad)">↑</span><strong>'+route.bearing+'</strong><div>'+name+'</div><small>'+Math.round(route.path.length)+' m</small>'
     b.onclick=()=>{close();sail(route)}
     list.append(b)
   })
   modal(true)
   berth.showModal();list.firstChild.focus()
 }
 function valid(p){return journey.count>=4 || !['summer','bank'].includes(p.id)}
 function current(feet){
   return quays.find(p=>valid(p)&&dist(p,feet)<=4.25&&Math.abs(heightAt(p.x,p.z)-feet.y)<3.4)
 }
 function use(feet){
   const p=current(feet)
   if(p){choose(p);return true}
   if(puzzles.use(feet)){chart.change(true);return true}
   return false
 }
 function frame(t,feet,eye,yaw,voyage){
   chart.observe(feet.x,feet.z,!!voyage)
   compass.update(feet.x,feet.z,yaw)
   puzzles.update(t,feet,eye)
   let near=null,best=72
   if(!voyage)for(const q of quays){
     const d=dist(q,feet)
     if(valid(q)&&d<best){near=q;best=d}
   }
   moored.visible=!!near
   if(near){
     moored.position.set(near.water.x,.11+.06*Math.sin(t*1.7),near.z)
     moored.rotation.set(.025*Math.sin(t*1.2),near.dir===1?0:Math.PI,.025*Math.cos(t))
   }
   if(voyage){
     return voyage.path?{region:'Free passage',title:state.visited['quay-'+voyage.to]?ports()[voyage.to].name:sightings[voyage.to],task:'',prompt:'E · Land now'}:null
   }
   const p=current(feet)
   const island=landsAt(feet.x,feet.z)
   if(island && state.visited[island.id] && !(feet.x>-36 && feet.x<23 && Math.abs(feet.z-277)<4)){
     const solved=state.solved[island.id]
     const pier=island.id==='reach'?{x:-36,z:277}:ports()[island.id]
     return {region:'Little sister’s chart  ·  '+Object.keys(state.solved).length+' / 5',
       title:island.name,task:solved?tideStamps[island.id].name+'  ·  '+(island.id==='reach'?'Bridge':'Skiff')+' '+Math.round(dist(pier,feet))+' m':(dist(feet,island)>17?'Find the carving at the heart of the island.':'Read the carving. Try the three shrines.'),
       prompt:p?'E · Choose passage':puzzles.prompt(feet),target:solved?pier:null}
   }
   if(p)return {region:'Skiff landing',title:p.name,task:'Sail a free crossing.',prompt:'E · Choose passage'}
   if(feet.x<24&&feet.x>=-36&&Math.abs(feet.z-277)<4)return {region:'Little sister’s chart',title:'The lamp bridge',task:state.visited.reach?'Shore to the east · Lamps to the west':'Follow the lights west.'}
   if(feet.x>51&&Math.abs(feet.z-300)<9&&(!state.visited['quay-home']||Math.sin(yaw)>.5))return {region:'Free passage',title:'Tern Quay',task:'Take a skiff at the foot of the hill.',target:ports().home}
   return null
 }
 function reset(){chart.reset();puzzles.reset();compass.reset()}
 return {chart,frame,use,reset,close,get active(){return berth.open},debug:{ports:ports(),lanes:lanes(),islands,bridge:BRIDGE,state:chart.state,known:chart.sample}}
}
