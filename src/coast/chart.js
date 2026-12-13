// An atlas that can only see what the pilot has actually charted. Positions,
// pins, navigation, labels and gestures all use one north-up transform.
import {plotFor} from './atoll-tint.js'
import {waymark,copse} from './engravings.js'
import {sightings,crossings,sticker,scraps,stampOrder} from './pilotage.js'
import {ports} from './archipelago.js'
import {heightAt,START,docks} from './land.js'
import {tideStamps} from './tide-riddles.js'
import './chart.css'

const tau=Math.PI*2,clamp=(v,l,r)=>Math.max(l,Math.min(v,r))
const glyph={
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  center:'M12 1v5m0 12v5M1 12h5m12 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  all:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M7 16l3-7 3 5 2-3 2 5z',
  close:'M5 5l14 14M5 19 19 5',
  index:'M3 4c4-1 6 .2 9 2 3-1.8 5-3 9-2v15c-3-1-6-.5-9 1-3-1.5-6-2-9-1zM12 6v14',
  pin:'M12 21c-2-4-7-7-7-12a7 7 0 0 1 14 0c0 5-5 8-7 12zM14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
}
const icon = id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+glyph[id]+'"/></svg>'
const control=(id,name)=>'<button type="button" data-chart="'+id+'" aria-label="'+name+'" title="'+name+'">'+icon(id)+'</button>'
function paper(){
 const c=document.createElement('canvas')
 c.width=c.height=256
 const g=c.getContext('2d')
 let seed=443
 const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 for(let i=0;i<39000;i++){
   const x=rnd()*256,y=rnd()*256
   g.fillStyle=rnd()>.5?'rgba(69,28,8,.067)':'rgba(255,253,207,.14)'
   g.fillRect(x,y,1+rnd()**6*8,.48+rnd())
 }
 return c
}
const currentName=(m)=>m.kind==='port'&&m.name==='Skiff'?ports()[m.id.slice(5)].name+' · Pier':m.name
const sq=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function seaChart({places,chart,place,onTravel,onOpen,busy,afloat,journey}){
 const root=document.createElement('section')
 root.id='omni-map';root.className='vellum'
 root.setAttribute('aria-label','Sea chart')
 root.setAttribute('role','dialog')
 root.innerHTML='<div class="folio"><header><h2 class="map-title">The Pairlands</h2><div class="plot-title">Pilot’s chart</div><div class="atlas-top">'+
 '<button data-chart="index" aria-label="Discovered places and stamps">'+icon('index')+'<span>Logbook</span></button>'+
 '<button class="map-close" data-chart="close" aria-label="Close the map">'+icon('close')+'</button></div></header>'+
 '<main class="sheet"><canvas class="soundings" aria-label="Drag the chart or pinch to zoom. Tap explored waters or land to pin."></canvas>'+
 '<div class="plot-controls">'+control('plus','Zoom in')+control('minus','Zoom out')+control('center','Find me')+control('all','Fit discoveries')+'</div>'+
 '<div class="plot-rose" aria-hidden="true">N</div>'+
 '<aside class="plot-index" hidden></aside>'+
 '<div class="plot-nav" hidden></div></main>'+
 '<footer><span class="plot-scale"></span><span class="plot-note" role="status"></span><button data-chart="clear" hidden>Clear pin</button></footer></div>'
 document.body.append(root)
 const find=s=>root.querySelector(s)
 const canvas=find('canvas'),g=canvas.getContext('2d'),nav=find('.plot-nav'),index=find('.plot-index'),note=find('.plot-note')
 const ctl=k=>find('[data-chart="'+k+'"]')
 const stain=g.createPattern(paper(),'repeat')
 const here={x:START.x,z:START.z,yaw:Math.PI},mid={...here}
 let w,h,dpr,scale=3,open=false,select=null,labels=[],dirty=0,back=false
 const points=new Map()
 const screen=p=>({x:w/2+(p.x-mid.x)*scale,y:h/2+(p.z-mid.z)*scale})
 const world=(x,y)=>({x:mid.x+(x-w/2)/scale,z:mid.z+(y-h/2)/scale})
 function reachable(id){
   if(!chart.progress.visited[id])return
   // Campaign arrivals remain usable even before the next keeper is met.
   // Side trips are always by bridge or skiff, including the return.
   if(id.startsWith('dock-')){
     const d=docks()[id.slice(5)]
     if(d&&chart.sample(d.x,d.z))return {go:{x:d.x,z:d.z,fx:2*d.x-d.water.x,fz:d.z}}
   }
   return places.find(p=>p.go && p.id===id && p.available?.()!==false && chart.sample(p.go.x,p.go.z))
 }
 const redraw=()=>{if(!dirty&&open)dirty=requestAnimationFrame(()=>{dirty=0;if(open)draw()})}
 function travel(id){
   const p=reachable(id)
   if(!p||afloat())return false
   place(p.go);onTravel(id);close()
   chart.observe(p.go.x,p.go.z)
   return true
 }
 function draw(){
   mid.x=clamp(mid.x,-204,458);mid.z=clamp(mid.z,-243,382)
   g.setTransform(dpr,0,0,dpr,0,0)
   g.clearRect(0,0,w,h)
   g.save()
   g.fillStyle='#f2dba5';g.fillRect(0,0,w,h)
   const stainAt=(x,y,r,a)=>{
     const b=g.createRadialGradient(x,y,0,x,y,r)
     b.addColorStop(0,'rgba(132,57,13,'+a+')');b.addColorStop(1,'#a8440a00')
     g.fillStyle=b;g.fillRect(x-r,y-r,2*r,2*r)
   }
   for(let i=0;i<35;i++)stainAt(w*(.5+.55*Math.sin(i*11)),h*(.5+.52*Math.cos(i*19)),w*(.22+.09*Math.sin(i)),.03)
   chart.draw(g,{x:mid.x,z:mid.z,scale,w,h})
   // Bearing lines on the back of the page; no landmarks until found.
   g.strokeStyle='#62351924';g.lineWidth=.7
   const rose=find('.plot-rose'),rx=rose.offsetLeft+rose.offsetWidth/2,ry=rose.offsetTop+rose.offsetHeight/2+5
   g.beginPath()
   for(let i=0;i<24;i++){const a=tau*i/24;g.moveTo(rx,ry);g.lineTo(rx+Math.sin(a)*2200,ry+Math.cos(a)*2200)}
   for(let i=1;i<=4;i++){g.moveTo(rx+rose.offsetWidth*.58*i,ry);g.arc(rx,ry,rose.offsetWidth*.58*i,0,tau)}
   g.stroke()
   const interval=[5,10,20,25,50,100,200,500].find(n=>n*scale>59)||500
   const gap=interval*scale
   g.beginPath();g.strokeStyle='#57341e2b'
   for(let x=(w/2-mid.x*scale)%gap;x<w;x+=gap){g.moveTo(x,0);g.lineTo(x,h)}
   for(let y=(h/2-mid.z*scale)%gap;y<h;y+=gap){g.moveTo(0,y);g.lineTo(w,y)}
   g.stroke()
   const meter=find('.plot-scale')
   meter.style.width=gap+'px';meter.textContent=interval+' m'
   // Small patches of pen hatching on charted high ground.
   g.lineCap='round';g.lineJoin='round';g.strokeStyle='#634b3690';g.lineWidth=.8
   if(scale>1){
     const a=world(0,0),b=world(w,h),grid=scale<3?14:8
     g.beginPath()
     for(let i=Math.floor(a.x/grid);i<=b.x/grid;i++)for(let j=Math.floor(a.z/grid);j<=b.z/grid;j++){
       const x=(i+Math.sin(i*13+j)*.32)*grid,z=(j+Math.cos(j*4-i)*.4)*grid
       if(!chart.sample(x,z)||heightAt(x,z)<4||Math.sin(i*11+j*7)<-.1)continue
       const p=screen({x,z}),l=clamp(scale*1.5,3,8)
       g.moveTo(p.x-l,p.y);g.lineTo(p.x,p.y-l);g.lineTo(p.x+l,p.y)
       g.moveTo(p.x-1,p.y-l*.54);g.lineTo(p.x-l*.34,p.y)
       g.moveTo(p.x+l*.55,p.y-l*.61);g.lineTo(p.x+l,p.y-l*1.2);g.lineTo(p.x+l*2,p.y)
     }
     g.stroke()
   }
   g.globalAlpha=.56;g.fillStyle=stain;g.fillRect(0,0,w,h)
   g.restore()
   const player=screen(here),compact=h<350||w<490
   const font=compact?13:16
   const reserve=[[rx-rose.offsetWidth*.5,ry-rose.offsetHeight*.5,rose.offsetWidth,rose.offsetHeight],
     [w-62,h-204,62,204],[player.x-13,player.y-15,26,30]]
   const fits=r=>r[0]>7&&r[0]+r[2]<w-7&&r[1]>4&&r[1]+r[3]<h-4&&!reserve.some(([x,y,w,h])=>r[0]<x+w&&r[0]+r[2]>x&&r[1]<y+h&&r[1]+r[3]>y)
   const outline=(x,y,r,c)=>{
     g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()
     g.strokeStyle='#fff0ba';g.lineWidth=2;g.stroke()
   }
   labels=[]
   // Set island type before chapter captions. On a crowded sheet keep
   // secondary names in the logbook and make the marker itself tappable.
   const priority=m=>m.kind==='island'?0:m.id==='start'?1:m.id===select?2:m.kind==='port'?4:3
   const marks=chart.marks().slice().sort((a,b)=>priority(a)-priority(b))
   const overview=marks.some(m=>m.kind==='island')&&scale<1.85
   if(scale>1.03){
     for(const m of marks){
       if(m.kind!=='island')continue
       const centre=screen(m),planted=[]
       for(const [a,b] of plotFor(m).stand){
         const p=screen({x:a,z:b}),sz=clamp(scale*.37,.55,1.24)
         if(p.x<0||p.x>w||p.y<0||p.y>h||!chart.sample(a,b))continue
         if(Math.hypot(p.x-centre.x,p.y-centre.y)<24||Math.hypot(p.x-player.x,p.y-player.y)<24)continue
         if(planted.some(t=>Math.hypot(p.x-t.x,p.y-t.y)<30*sz))continue
         copse(g,m.id,p.x,p.y,sz);planted.push(p)
         if(planted.length>=Math.min(7,Math.ceil(scale*1.8)))break
       }
     }
   }
   // Occupy every inked symbol before setting type, including ports
   // which appear later in the paint order.
   for(const m of marks){
     const {x,y}=screen(m),pad=m.kind==='port'?8:11
     reserve.push([x-pad,y-pad,pad*2,pad*2])
   }
   for(const m of marks){
     const {x,y}=screen(m)
     if(x<0||y<0||x>w||y>h)continue
     const close=Math.hypot(x-player.x,y-player.y)<18
     const emblem=m.kind==='island'||m.id==='start'
     const size=clamp(scale*.44,.63,1.23)
     if(!close && emblem){
       waymark(g,m,x,y,size)
       reserve.push([x-size*16,y-size*19,size*32,size*34])
     }else if(!close){
       if(scale<.75&&m.kind==='port'){
         g.fillStyle='#163b55';g.fillRect(x-5,y-5,10,10);g.lineWidth=1.5;g.strokeStyle='#ffebbc';g.strokeRect(x-5,y-5,10,10)
       }else{
       outline(x,y,m.id===select?11:8,m.kind==='port'?'#24536b':m.accent)
       g.font='bold 12px Georgia';g.fillStyle='#fff1c4';g.textAlign='center';g.textBaseline='middle'
       g.fillText(m.kind==='port'?'⚓':m.solved?'✓':m.kind==='island'?'✧':'◆',x,y+.5)
       }
     }
     if((m.name==='Skiff'&&scale<2.45)||(scale<.76&&m.kind==='port')||(overview&&!emblem&&m.kind!=='port'&&m.id!==select)){labels.push({m,x,y});continue}
     const caption=m.name==='Skiff'?'Landing':currentName(m)
     g.font='italic bold '+font+'px Georgia,serif';g.textBaseline='middle';g.textAlign='left'
     const width=g.measureText(caption).width
     let rect
     const offset=emblem?clamp(scale*50,26,65):28
     const side=width/2+20
     const below=m.id==='coral'||m.id==='start'
     const candidates=[[0,below?offset:-offset],[0,below?-offset:offset],[side,0],[-side,0],[side,-22],[-side,-22],[side,22],[-side,22]]
     if(m.id==='start'&&overview&&w<490)candidates.unshift([-width*.22,offset])
     if(emblem&&overview){
       // Shift captions in from the paper's edge and work around the rose.
       for(let step=0;step<=3;step++)for(const dir of [-1,1])for(const shift of [0,-.36,.36,-.7,.7]){
         candidates.push([shift*width,(offset+step*(font+5))*dir])
       }
     }
     for(const [vx,vy] of candidates){
       const cx=clamp(x+vx,12+width/2,w-12-width/2)
       const box=[cx-width/2-3,y+vy-font/2-4,width+6,font+8]
       if(!fits(box))continue
       rect=box;reserve.push(box)
       if(emblem&&Math.abs(vy)>offset+10){
         const endX=clamp(x,box[0]+8,box[0]+box[2]-8),endY=y+vy-Math.sign(vy)*font*.67
         g.beginPath();g.moveTo(x,y+Math.sign(vy)*14);g.lineTo(endX,endY);g.lineWidth=.95;g.strokeStyle='#60422eee';g.stroke()
       }
       g.lineWidth=4;g.strokeStyle='#f6dfa9';g.strokeText(caption,box[0]+3,box[1]+font/2+5)
       g.fillStyle='#3d2b2b';g.fillText(caption,box[0]+3,box[1]+font/2+5);break
     }
     labels.push({m,x,y,rect})
   }
   canvas.setAttribute('aria-label','Charted places. '+labels.filter(m=>m.rect).map(({m})=>currentName(m)).join(', ')+'. Drag to pan, pinch to zoom or tap explored ground to pin.')
   if(chart.pin){
     const p=screen(chart.pin)
     g.setLineDash([3,5]);g.strokeStyle='#98391e';g.lineWidth=1.5
     g.beginPath();g.moveTo(player.x,player.y);g.lineTo(p.x,p.y);g.stroke()
     g.setLineDash([]);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x,p.y-22);g.stroke()
     outline(p.x,p.y-22,7,'#b43223')
   }
   g.save();g.translate(player.x,player.y);g.rotate(Math.PI-here.yaw)
   g.shadowColor='#311f19';g.shadowBlur=5
   g.beginPath();g.moveTo(0,-17);g.lineTo(10,11);g.lineTo(0,6);g.lineTo(-10,11);g.closePath()
   g.fillStyle='#073c70';g.fill();g.lineWidth=2.3;g.strokeStyle='#fff6d6';g.stroke()
   g.shadowBlur=0;g.beginPath();g.moveTo(-8,9);g.lineTo(0,6);g.lineTo(0,-13);g.fillStyle='#05b5c8';g.fill()
   g.restore()
 }
 function hint(){
   const pin=chart.pin
   ctl('clear').hidden=!pin
   note.textContent=pin?'Pin · '+Math.round(sq(pin,here))+' m':(w<500?'Tap to pin':'Drag to pan   ·   Tap explored ground to pin')
 }
 function setPin(p){
   if(chart.setPin(p)){hint();redraw()}
   else note.textContent='Sail or walk here to chart it.'
 }
 function dismiss(){nav.hidden=index.hidden=true;select=null;ctl('index').setAttribute('aria-expanded','false');hint()}
 function focus(p){
   mid.x=p.x;mid.z=p.z;scale=clamp(Math.min(w,h)/104,2.1,7);redraw()
 }
 function action(label,cb){
   const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=cb;return b
 }
 function inspect(m){
   dismiss();select=m.id;nav.hidden=false;nav.replaceChildren()
   const text=document.createElement('div'),title=document.createElement('strong')
   title.textContent=currentName(m);text.append(title)
   const solved=chart.progress.solved[m.id]||m.id==='hat'
   if(solved)nav.append(sticker(m.id))
   const detail=document.createElement('span')
   const port=m.kind==='port'?ports()[m.id.slice(5)]:null
   detail.textContent=solved?scraps[m.id]:port?'Passages  ·  '+crossings(port.id,journey.count).map(c=>c.bearing+(chart.progress.visited['quay-'+c.to]?' '+ports()[c.to].name:' '+sightings[c.to])).join('  /  '):Math.round(sq(here,m))+' m away'
   text.append(detail);nav.append(text)
   if(m.id!=='hat')nav.append(action('Pin',()=>{dismiss();setPin({x:m.x,z:m.z})}))
   if(!afloat()&&reachable(m.id))nav.append(action('Travel',()=>travel(m.id)))
   nav.append(action('×',()=>{dismiss();redraw()}))
   nav.lastChild.setAttribute('aria-label','Close details')
   redraw()
 }
 function catalog(){
   if(!index.hidden){dismiss();return}
   dismiss();index.hidden=false;index.replaceChildren();ctl('index').setAttribute('aria-expanded','true')
   const marks=chart.marks(),count=Object.keys(chart.progress.solved).length
   const head=document.createElement('h3')
   head.textContent='Her hiding places  ·  '+count+' / 5'
   index.append(head)
   const stamps=document.createElement('div')
   stamps.className='stamps'
   for(const id of stampOrder){
     if(id==='hat'&&count!==5)break
     const earned=chart.progress.solved[id]||id==='hat'
     const b=action(earned?'':'·',()=>{
       const m=marks.find(m=>m.id===id)
       if(m)focus(m)
       inspect(m||{id:'hat',name:'Race you home'})
     })
     if(earned)b.append(sticker(id))
     b.disabled=!earned
     b.setAttribute('aria-label',earned?tideStamps[id]?.name||'Race you home':'Undiscovered stamp')
     stamps.append(b)
   }
   index.append(stamps)
   const passage=document.createElement('p')
   passage.textContent=count?'Tap a stamp to read her note.':'“Look west for lamps, east for sails.”'
   index.append(passage)
   for(const m of marks){
     const b=action(currentName(m),()=>{focus(m);inspect(m)})
     b.dataset.place=m.id
     const dist=document.createElement('small');dist.textContent=Math.round(sq(m,here))+' m';b.append(dist)
     index.append(b)
   }
 }
 function zoom(factor,x=w/2,y=h/2){
   const a=world(x,y)
   scale=clamp(scale*factor,Math.min(w/730,h/710),11)
   const b=world(x,y)
   mid.x+=a.x-b.x;mid.z+=a.z-b.z;redraw()
 }
 function fit(){
   const {left,right,top,bottom}=chart.bounds
   mid.x=(left+right)/2;mid.z=(top+bottom)/2
   // Spend less height on empty margins on short landscape screens.
   const margin=h<350&&bottom-top>265?43:96
   scale=Math.min(6.5,(w-54)/(right-left+98),(h-18)/(bottom-top+margin))
   mid.x+=(w<490?5:12)/scale
   if(w<490&&chart.marks().some(m=>m.kind==='island'))mid.z+=h*.065/scale
   redraw()
 }
 function measure(){
   const box=canvas.getBoundingClientRect();w=box.width;h=box.height;dpr=Math.min(devicePixelRatio,2)
   canvas.width=w*dpr;canvas.height=h*dpr;hint();redraw()
 }
 function show(){
   if(open||busy())return
   open=true;document.exitPointerLock?.()
   root.classList.add('on');document.body.classList.add('pilot-open');onOpen(true)
   measure();dismiss();fit();draw()
   if(navigator.maxTouchPoints&&history.state?.pilot!==true){
     try{history.pushState({pilot:true},'');back=true}catch{}
   }
 }
 function close(pop=false){
   if(!open)return
   open=false;points.clear();root.classList.remove('on');document.body.classList.remove('pilot-open');onOpen(false)
   if(back&&!pop&&history.state?.pilot)history.back()
   back=false
 }
 function tap(x,y){
   if(!index.hidden||!nav.hidden){dismiss();redraw();return}
   const hit=labels.find(({rect:r})=>r&&x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3])||
     labels.filter(p=>Math.hypot(x-p.x,y-p.y)<16).sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0]
   if(hit)inspect(hit.m)
   else setPin(world(x,y))
 }
 let dragged=false,start
 function local(e){
   const r=canvas.getBoundingClientRect()
   return {x:e.clientX-r.left,y:e.clientY-r.top}
 }
 const radius=()=>{const [a,b]=points.values();return b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):1}
 canvas.onpointerdown=e=>{
   if(e.button!==0||points.size>1)return
   canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,local(e))
   start=local(e);dragged=points.size>1
 }
 canvas.onpointermove=e=>{
   const old=points.get(e.pointerId)
   if(!old)return
   const p=local(e),r=radius()
   if(!dragged&&Math.hypot(p.x-start.x,p.y-start.y)<6)return
   dragged=true;points.set(e.pointerId,p)
   mid.x-=(p.x-old.x)/scale/points.size
   mid.z-=(p.y-old.y)/scale/points.size
   if(points.size===2){
     const [a,b]=points.values()
     zoom(radius()/r,(a.x+b.x)/2,(a.y+b.y)/2)
   }
   redraw()
 }
 canvas.onpointerup=e=>{
   if(points.delete(e.pointerId)&&!dragged)tap(start.x,start.y)
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>points.delete(e.pointerId)
 canvas.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);zoom(Math.exp(-e.deltaY*.0018),p.x,p.y)},{passive:false})
 ctl('plus').onclick=()=>zoom(1.55);ctl('minus').onclick=()=>zoom(1/1.55)
 ctl('center').onclick=()=>{dismiss();focus(here)}
 ctl('all').onclick=()=>{dismiss();fit()}
 ctl('close').onclick=()=>close()
 ctl('clear').onclick=()=>setPin(null)
 ctl('index').onclick=catalog
 addEventListener('popstate',()=>{if(back)close(true)})
 addEventListener('blur',()=>points.clear())
 addEventListener('resize',()=>{if(open){points.clear();measure();fit()}})
 addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return
   if(e.code==='KeyM'&&!e.repeat){
     if(open)close();else show()
   }else if(open){
     if(e.code==='Escape')close()
     else if(e.key==='+'||e.key==='=')zoom(1.55)
     else if(e.key==='-')zoom(1/1.55)
     else if(e.code==='Home')focus(here)
     else if(e.code==='Delete')setPin(null)
     else if(e.code==='KeyP')setPin({x:mid.x,z:mid.z})
     else if(e.code==='KeyL'&&!e.repeat)catalog()
     else if(e.key.startsWith('Arrow')){
       const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
       const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
       mid.x+=dx*40/scale;mid.z+=dy*40/scale;redraw()
     }else if(e.key==='Tab'||e.key==='Enter'||e.key===' ')return
   }else return
   e.stopImmediatePropagation();e.preventDefault()
 },true)
 return {places,open:show,close,travel,get isOpen(){return open},
   update(x,z,yaw){if(open&&Math.hypot(x-here.x,z-here.z)>.1)redraw();here.x=x;here.z=z;here.yaw=yaw}}
}
