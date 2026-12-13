// A keepsake in two halves. Nothing here owns the clock or intercepts movement.
import './homeward.css'
const labels = ['His little sister used to tug the straw brim over his eyes when they said goodbye. At dawn she straightens it politely, as if they had never met.', 'She straightens his hat, then pulls the brim over his eyes and runs away laughing.']
export function painting(last=false) {
 const pic=document.createElement('div')
 pic.className='brim'+(last?' homecoming':'')
 pic.role='img'
 pic.setAttribute('aria-label',labels[+last])
 pic.innerHTML='<i></i><i></i>'
 return pic
}
export function mountStory(journey,player) {
 if(!journey)return
 const canvas=document.getElementById('adventure-hud')
 if(!canvas)return
 // The same prints remain under L. Movement and the first interaction turn the page early.
 if(!journey.count){
   const start=painting()
   start.id='before-the-tide'
   start.style.setProperty('--stroke',vignette())
   canvas.append(start)
   const end=()=>{start.hidden=true}
   const away=()=>{start.classList.add('leaving');setTimeout(end,360)}
   const observer=new MutationObserver(()=>{
     if(document.getElementById('loading'))return
     observer.disconnect()
     const scope=new AbortController()
     const close=()=>{scope.abort();away()}
     const listen={signal:scope.signal,capture:true}
     window.addEventListener('keydown',close,listen)
     window.addEventListener('pointerdown',close,listen)
     const follow=()=>{
       if(scope.signal.aborted)return
       if(player?.speed>.13)close()
       else requestAnimationFrame(follow)
     }
     requestAnimationFrame(follow)
     const timer=setTimeout(close,7000)
     scope.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
   })
   observer.observe(document.body,{childList:true})
 }
}
export function hatMark(){
 const sketch=document.createElement('span')
 sketch.className='hat-mark'
 sketch.setAttribute('aria-hidden','true')
 sketch.innerHTML=`<svg viewBox="0 0 140 64" fill="none" stroke="#ffe4a5" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
 <path d="M4 49 q32 0 68 3 M8 34 l18-17 16 15 M12 34l-1 15 25 1v-18 M21 49v-10l6-1v10 M39 21V12M44 23l6-6M34 17l-3-4"/>
 <path d="M48 29q4-4 16-4l4-12q5-5 16-2l5 11 14 4q-30 9-55 3Zm15-5l25-2 M67 32q5 14 16-1 M74 38l-2 11-7 8m7-8 9 7m-20-14 13-1 16 1"/>
 <path stroke="#ff8d72" d="M95 35c-4-10 13-12 12-2s-14 9-12 2M94 31l-6 6m19-8 6 6m-23 7 11-2 10 6m-11-6-7 11h13l-6-11m-2 12-3 6m8-6 4 5M119 14c5-8 15-5 2 10-14-6-12-16-2-10Z"/>
 </svg>`
 return sketch
}

// A single dry-brush matte, cached for the two prints. The grain only erodes
// the perimeter, preserving the original painting and both faces.
let cutout
function vignette() {
 if(cutout)return cutout
 const c=document.createElement('canvas');c.width=520;c.height=350
 const g=c.getContext('2d'),image=g.createImageData(c.width,c.height)
 let n=8321
 for(let y=0;y<350;y++)for(let x=0;x<520;x++) {
  const u=x-.38*y,v=y+.14*x
  const mark=5*Math.sin(v*.74+Math.sin(u*.07))+4*Math.cos(1.7*v)+5*Math.sin(u*.159+v*.37)
  const rim=Math.min(x-8*Math.sin(y*.064),519-x-8*Math.sin(v*.15),y-6*Math.cos(x*.099),349-y-7*Math.cos(x*.07))
  const round=1-((x-263)/266)**6-((y-172)/181)**6
  n=(Math.imul(n,1664525)+1013904223)>>>0
  const coverage=Math.min(rim,round*76)+mark+8*(n/4294967296-.5)
  image.data[(y*520+x)*4+3]=Math.min(255,Math.max(0,(coverage-5)*8.1))
 }
 g.putImageData(image,0,0)
 cutout='url('+c.toDataURL()+')'
 return cutout
}
