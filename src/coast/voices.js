import {cue,hintCue} from './dialogue.js'
import {voiceHintEvent} from './riddles.js'
let files={}
fetch('./voices/index.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{files=data}).catch(()=>{})
import './voices.css'

export function createVoices(adventure,music,blocked){
 const bar=document.createElement('button')
 bar.id='spoken';bar.hidden=true;bar.type='button';bar.title='Skip dialogue (X)'
 const name=document.createElement('strong'),words=document.createElement('span')
 bar.append(name,words);document.body.append(bar)
 let unlocked=false,enabled=true,last='',hint='',playing=null,timeout
 function stopAudio(){
  if(!playing)return
  const sound=playing;playing=null
  sound.onplaying=sound.onended=sound.onerror=null
  sound.pause();music?.duck(false)
 }
 function skip(){hint='';clearTimeout(timeout);stopAudio();bar.hidden=true}
 function show(line,requested=false){
  skip()
  if(requested)hint=line.id
  else last=line?.id||''
  if(!line)return
  adventure.welcome?.(line.id)
  name.textContent=line.speaker
  words.textContent=line.text
  bar.hidden=false
  timeout=setTimeout(skip,Math.max(4200,line.text.length*73))
  const file=files[line.id]
  if(!enabled||!file||!/^[-a-z0-9]+\.mp3$/.test(file))return
  const sound=playing=new Audio('./voices/'+file)
  // Match the much hotter source recordings to the quieter cast.
  sound.volume=({post:.29,pledge:.68,fork:.43})[line.id]??1
  sound.onplaying=()=>{
   if(playing!==sound)return
   music?.duck(true)
   clearTimeout(timeout)
   timeout=setTimeout(skip,Math.max(5000,(sound.duration||10)*1000+750))
  }
  sound.onerror=()=>{if(playing===sound)stopAudio()}
  sound.onended=()=>{if(playing===sound)skip()}
  sound.play().catch(()=>{if(playing===sound)stopAudio()})
 }
 function update(){
  if(!unlocked||document.hidden||blocked()){if(!bar.hidden)skip();return}
  const state=adventure.dialogueState()
  if(state.recalling){if(!bar.hidden)skip();return}
  if(hint){
   if(hintCue(state,hint))return
   skip()
  }
  const next=cue(state)
  if((next?.id||'')!==last)show(next)
 }
 // The encounter dismisses a previous memory immediately after attempt().
 // Recheck the state at the end of the same input event, before playback.
 addEventListener(voiceHintEvent,e=>queueMicrotask(()=>{
  if(document.hidden||blocked())return
  const state=adventure.dialogueState()
  const line=hintCue(state,e.detail)
  if(!line||state.recalling||hint===line.id)return
  unlocked=true
  show(line,true)
 }))
 function start(e){
  if(e.code==='KeyX'){skip();return}
  if(unlocked||blocked()||(e.target.closest?.('button,input,dialog')&&!e.target.closest('#shore-touch [data-act]')))return
  unlocked=true;update()
 }
 addEventListener('keydown',start,true)
 addEventListener('pointerdown',start,true)
 addEventListener('blur',skip)
 document.addEventListener('visibilitychange',skip)
 bar.onclick=skip
 const hud=document.getElementById('adventure-hud')
 if(hud)new MutationObserver(()=>{if(hud.classList.contains('recalling')&&!bar.hidden)skip()}).observe(hud,{attributeFilter:['class']})
 setInterval(update,160)
 return {enable(on){enabled=on;if(!on)stopAudio()},reset(){skip();last='';unlocked=false}}
}
