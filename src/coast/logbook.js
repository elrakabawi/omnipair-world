// The save stores traversed 4m cells, not a painted bitmap. Each one wets
// a circle on vellum; loading a save works at any pixel density or zoom.
import { BRIDGE,islands,ports,lanes,landsAt,spit } from './archipelago.js'
import { START,docks,heightAt,shoreAt,wayX } from './land.js'
const KEY='pairlands.pilot.v1'
const dim=256, step=4, origin=512
const ix=x=>Math.floor((x+origin)/step)
const centre=i=>step*i+step/2-origin
const dot=(x,z)=>ix(z)*dim+ix(x)
const distance=(x,z,p)=>Math.hypot(x-p.x,z-p.z)
function blank(){return {solved:{},pieces:{},visited:{},sailed:{},pin:null,berth:null}}
const tones={reach:[190,137,66],coral:[222,148,116],kites:[199,163,70],bells:[143,153,155],lagoon:[100,164,139]}
function canvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d')
}
// Relief is drawn once into the same coordinate space as the fog. Mutating
// small dirty rectangles avoids redrawing the whole ocean for every footstep.
function engraving(){
 const g=canvas(1024,1024)
 const img=g.createImageData(1024,1024),data=img.data
 for(let z=-260;z<400;z++) for(let x=-210;x<460;x++){
   const j=((z+512)*1024+x+512)*4,h=heightAt(x,z)
   const grain=((Math.imul((x*163+z*7897)^731,1597334677)>>>20)/4096-.5)*10
   let r,b,v
   if(h<.1){
     const d=shoreAt(x,z)
     const n=(1-Math.min(1,d/40)),wash=grain+3*Math.sin(z*.24+x*.05)+3*Math.sin(z*.11-x*.13)
     const wave=d<25&&Math.abs(((d+.52)%5)-1.25)<.4?28:0
     r=42+n*99+wash+wave;v=119+n*70+wash+wave;b=141+n*42+wash+wave
   }else{
     const island=landsAt(x,z),c=island && tones[island.id]
     const dy=heightAt(x-1,z-1)-heightAt(x+1,z+1)
     const lit=grain+Math.max(-46,Math.min(38,dy*11))+(h%4<.32?-14:0)
     const t=Math.min(1,h/(island?island.high*.8:25))
     r=248+(c?c[0]-248:-71)*t+lit;v=215+(c?c[1]-215:-47)*t+lit;b=153+(c?c[2]-153:-52)*t+lit
     if(heightAt(x-1,z)<.1||heightAt(x,z-1)<.1||heightAt(x+1,z)<.1||heightAt(x,z+1)<.1){r=94;v=77;b=61}
   }
   data[j]=r;data[j+1]=v;data[j+2]=b;data[j+3]=255
 }
 g.putImageData(img,0,0)
 // Ochre shore paths and the wooden span are inked before masking. A
 // traveller can see the crossroads without seeing where they end.
 g.save();g.translate(512,512);g.lineCap='round';g.lineJoin='round'
 function road(pts,weight=2.3){
   g.beginPath()
   pts.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z))
   g.strokeStyle='#765330bc';g.lineWidth=weight+1;g.stroke()
   g.lineWidth=weight;g.strokeStyle='#f9ce87';g.stroke()
 }
 road(Array.from({length:465},(_,n)=>[wayX(307-n),307-n]),2.2)
 road([[START.x,300],[ports().home.x,300]])
 road([[wayX(277),277],[-50,277]])
 road([[wayX(182),182],[docks().shore.x,182]],1.3)
 road([[wayX(115),115],[118,106],[docks().terrace.x,106]],1.3)
 for(const i of islands.slice(1))road([[ports()[i.id].x,i.z],[i.x,i.z]],1.7)
 g.strokeStyle='#492c1f';g.lineWidth=1
 for(const side of [-2,2]){
   g.beginPath();g.moveTo(BRIDGE.start,277+side);g.lineTo(BRIDGE.end,277+side);g.stroke()
 }
 for(let x=BRIDGE.end;x<BRIDGE.start;x+=2){
   g.beginPath();g.moveTo(x,275);g.lineTo(x,279);g.stroke()
 }
 g.restore()
 return g.canvas
}
export function createLogbook(journey){
 const state=blank(),trail=new Map(),known=new Uint8Array(dim*dim)
 let revision=0,pending=0,cleared=false,prev=-1,source,dirty=true,cache=[],atSea=false
 let bounds={left:START.x,right:START.x,top:START.z,bottom:START.z}
 const ink=canvas(1024,1024),fog=canvas(1024,1024)
 const sample=(x,z)=>Math.abs(x)<512&&Math.abs(z)<512&&!!known[dot(x,z)]
 function save(){
   clearTimeout(pending);pending=0
   if(cleared)return
   try{localStorage.setItem(KEY,JSON.stringify({...state,stage:journey.count,trail:Array.from(trail,([k,v])=>v?k:-1-k)}))}catch{}
 }
 function change(now=false){
   revision++;dirty=true
   if(now)save()
   else if(!pending)pending=setTimeout(save,550)
 }
 function reveal(k,sea){
   if(trail.has(k)&&(!trail.get(k)||sea))return
   trail.set(k,sea)
   const i=k%dim,j=k>>8,x=centre(i),z=centre(j),r=sea?36:45
   bounds.left=Math.min(bounds.left,x);bounds.right=Math.max(bounds.right,x)
   bounds.top=Math.min(bounds.top,z);bounds.bottom=Math.max(bounds.bottom,z)
   for(let a=-11;a<=11;a++)for(let b=-11;b<=11;b++)if(a*a+b*b<=(r-4)**2/16)known[k+a*dim+b]=1
   const cx=x+512,cz=z+512
   const fade=fog.createRadialGradient(cx,cz,r-9,cx,cz,r+2)
   fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0')
   fog.fillStyle=fade;fog.fillRect(cx-r-2,cz-r-2,r*2+4,r*2+4)
   if(source)coat(cx-r-3,cz-r-3,2*r+6,2*r+6)
   revision++;dirty=true
 }
 // On first landfall a survey of the visible outline is added to the
 // logbook. This only uncovers the reached island and a slim ring of surf.
 function outline(i){
   const east=spit(i),cx=i.x+east/2,x=cx+512,z=i.z+512,a=i.rx+18+east/2,b=i.rz+17
   bounds.left=Math.min(bounds.left,i.x-i.rx);bounds.right=Math.max(bounds.right,i.x+i.rx+east)
   bounds.top=Math.min(bounds.top,i.z-i.rz);bounds.bottom=Math.max(bounds.bottom,i.z+i.rz)
   for(let j=ix(i.z-b);j<=ix(i.z+b);j++)for(let k=ix(cx-a);k<=ix(cx+a);k++){
     if(((centre(k)-cx)/(a-4))**2+((centre(j)-i.z)/(b-4))**2<1)known[j*dim+k]=1
   }
   fog.save();fog.translate(x,z);fog.scale(a,b)
   const wash=fog.createRadialGradient(0,0,.81,0,0,1.05)
   wash.addColorStop(0,'#fff');wash.addColorStop(1,'#fff0')
   fog.fillStyle=wash;fog.fillRect(-1.06,-1.06,2.12,2.12);fog.restore()
   if(source)coat(x-a-6,z-b-6,a*2+12,b*2+12)
 }
 function coat(x,z,w,h){
   // destination-in clears outside its source, so the clip must include
   // only the new reveal, even after many trips without a page refresh.
   ink.save();ink.beginPath();ink.rect(x,z,w,h);ink.clip()
   ink.clearRect(x,z,w,h)
   ink.drawImage(source,x,z,w,h,x,z,w,h)
   ink.globalCompositeOperation='destination-in'
   ink.drawImage(fog.canvas,x,z,w,h,x,z,w,h)
   ink.restore()
 }
 const quays=Object.values(ports()),charts=journey.mapPlaces
 function visit(id){if(!state.visited[id]){state.visited[id]=true;change()}}
 const portKey=id=>'quay-'+id
 function observe(x,z,sea=false){
   if(cleared||!Number.isFinite(x+z)||Math.max(Math.abs(x),Math.abs(z))>481)return
   const k=dot(x,z)
   if(k===prev&&sea===atSea)return
   prev=k;atSea=sea
   const stamp=revision
   reveal(k,sea)
   if(!sea){
     for(const p of quays)if(distance(x,z,p)<12&&(!(p.id==='summer'||p.id==='bank')||journey.count>=4))visit(portKey(p.id))
     const island=landsAt(x,z)
     if(island&&!state.visited[island.id]&&heightAt(x,z)>.3){visit(island.id);outline(island)}
     if(x<BRIDGE.start+8 && Math.abs(z-BRIDGE.z)<10)visit('bridge')
     if(distance(x,z,START)<20)visit('start')
     for(const p of charts)if(p.available() && distance(x,z,p)<16)visit(p.id)
     for(const [id,p] of Object.entries(docks()))if(distance(x,z,p)<12&&journey.count>=({shore:2,isle:3,terrace:4})[id])visit('dock-'+id)
     const quay=quays.find(p=>state.visited[portKey(p.id)]&&distance(x,z,p)<9)
     const next=x<BRIDGE.start&&x>=BRIDGE.end&&Math.abs(z-277)<4?'bridge':island?.id || (quay?portKey(quay.id):null)
     if(next!==state.berth){state.berth=next;change()}
   }
   if(stamp!==revision&&!pending)pending=setTimeout(save,550)
 }
 function arrived(id,course){
   if(course)state.sailed[course]=true
   const p=ports()[id]||docks()[id]
   if(!p)return
   prev=-1;observe(p.x,p.z)
   if(id==='summer'||id==='bank'||id==='home')state.berth='quay-'+id
   change(true)
 }
 function checkpoint(){
   const id=state.berth
   if(!id)return
   if(id==='bridge')return {x:27,z:277,fx:-60,fz:277}
   if(id==='reach')return {x:-40,z:277,fx:-60,fz:277}
   const p=ports()[id.replace(/^quay-/,'')]
   if(!p||((p.id==='bank'||p.id==='summer')&&journey.count<4))return
   return {x:p.x,z:p.z,fx:2*p.x-p.water.x,fz:p.z}
 }
 let existing
 try{existing=JSON.parse(localStorage.getItem(KEY))}catch{}
 if(existing && existing.stage<=journey.count && Array.isArray(existing.trail)){
   const {stage,trail:points,...saved}=existing
   Object.assign(state,saved)
   for(const v of points)if(Number.isInteger(v)&&v>=-dim*dim&&v<dim*dim)reveal(v<0?-1-v:v,v>=0)
   for(const i of islands)if(state.visited[i.id])outline(i)
   if(state.pin&&!sample(state.pin.x,state.pin.z))state.pin=null
 }else{
   observe(START.x,START.z)
   // Pre-chart saves know completed chapters, not every locked location.
   for(const p of charts.slice(0,journey.count))observe(p.x,p.z)
 }
 addEventListener('pagehide',()=>{if(pending)save()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)save()})
 function marks(){
   if(!dirty)return cache
   dirty=false;cache=[]
   for(const p of [{...START,id:'start',name:'First Light Shore',kind:'chapter'},...charts]){
     if(state.visited[p.id]&&(!p.available||p.available()))cache.push({...p,accent:'#214557'})
   }
   for(const i of islands)if(state.visited[i.id]&&sample(i.x,i.z))cache.push({...i,kind:'island',solved:!!state.solved[i.id]})
   for(const p of quays)if(state.visited[portKey(p.id)])cache.push({...p,id:portKey(p.id),name:islands.some(i=>i.id===p.id&&sample(i.x,i.z))?'Skiff':p.name,kind:'port',accent:'#225677'})
   for(const [id,p] of Object.entries(docks()))if(state.visited['dock-'+id])cache.push({...p,id:'dock-'+id,kind:'port',accent:'#225677'})
   return cache
 }
 function routes(){
   const segments=[]
   for(const l of lanes())if(state.sailed[l.id])segments.push(l.points)
   if(state.sailed.isle)segments.push([docks().shore.water,docks().isle.water])
   if(state.sailed.terrace)segments.push([docks().isle.water,docks().terrace.water])

   return segments
 }
 function draw(g,{x,z,scale,w,h,mini=false}){
   if(!source){source=engraving();coat(0,0,1024,1024)}
   g.save()
   if(mini){g.fillStyle='#e7c88f';g.fillRect(0,0,w,h)}
   const ox=w/2-x*scale,oz=h/2-z*scale
   g.translate(ox,oz);g.scale(scale,scale)
   g.drawImage(ink.canvas,-512,-512)
   g.lineWidth=(mini?1.5:2)/scale;g.strokeStyle='#6e3629';g.setLineDash([4/scale,4/scale])
   for(const path of routes()){
     g.beginPath()
     let down=false
     for(let i=1;i<path.length;i++){
       const l=path[i-1],r=path[i],n=Math.ceil(distance(l.x,l.z,r)/3)
       for(let j=0;j<=n;j++){
         const a=l.x+(r.x-l.x)*j/n,b=l.z+(r.z-l.z)*j/n
         if(!sample(a,b)){down=false;continue}
         if(down)g.lineTo(a,b);else g.moveTo(a,b)
         down=true
       }
     }
     g.stroke()
   }
   g.restore()
 }
 return {sample,draw,observe,arrived,change,progress:state,marks,checkpoint,bounds,save,
   get pin(){return state.pin},get revision(){return revision},
   setPin(p){if(p&&!sample(p.x,p.z))return false;state.pin=p;change(true);return true},
   state:()=>structuredClone({...state,cells:trail.size,revision}),
   reset(){cleared=true;clearTimeout(pending);Object.assign(state,blank());try{localStorage.removeItem(KEY)}catch{}}
 }
}
