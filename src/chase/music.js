// A 16-bar chase in six-eight. Bowed fifths, plucked glass and a skin
// drum pass the same rising figure back and forth between the channels.
export function orchestra(){
  let c,bus,delay,noise,wind,next,beat,muted=false,paused=false,wing=0,duck=0,ringUntil=0
  const scale=n=>440*2**((n-69)/12)
  function level(){
    if(c)bus.gain.setTargetAtTime(muted?0:paused?.03:.52,c.currentTime,.024)
  }
  function wake(){
    if(!c){
      c=new AudioContext()
      bus=c.createGain();bus.connect(c.destination)
      const send=c.createGain();send.gain.value=.21
      delay=c.createDelay(1);delay.delayTime.value=.284;delay.connect(send);send.connect(bus);send.connect(delay)
      const src=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
      const data=src.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      noise=src
      wind=c.createGain();wind.gain.value=.04
      const breeze=c.createBufferSource();breeze.buffer=noise;breeze.loop=true
      const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=784
      breeze.connect(filter);filter.connect(wind);wind.connect(bus);breeze.start()
      level()
    }
    c.resume().catch(()=>{})
  }
  function tone(f,d,v,when,type='sine',end=f,attack=.011,pan=0,echo=false){
    const o=c.createOscillator(),a=c.createGain(),p=c.createStereoPanner()
    o.type=type;o.frequency.setValueAtTime(f,when);o.frequency.exponentialRampToValueAtTime(end,when+d)
    a.gain.setValueAtTime(.00001,when);a.gain.linearRampToValueAtTime(v,when+attack);a.gain.exponentialRampToValueAtTime(.00003,when+d)
    p.pan.value=pan;o.connect(a);a.connect(p);p.connect(bus)
    if(echo)p.connect(delay)
    o.start(when);o.stop(when+d+.02)
  }
  function blow(freq,end,d,v,when,pan=0){
    const n=c.createBufferSource(),filter=c.createBiquadFilter(),a=c.createGain(),p=c.createStereoPanner()
    n.buffer=noise;filter.type='bandpass';filter.Q.value=.81
    filter.frequency.setValueAtTime(freq,when);filter.frequency.exponentialRampToValueAtTime(end,when+d)
    a.gain.setValueAtTime(.00001,when);a.gain.linearRampToValueAtTime(v,when+d*.13);a.gain.exponentialRampToValueAtTime(.0001,when+d)
    p.pan.value=pan;n.connect(filter);filter.connect(a);a.connect(p);p.connect(bus)
    n.start(when,Math.random()*.85);n.stop(when+d+.01)
  }
  function play(key,j=0){
    if(!c)return
    const t=c.currentTime+.006
    if(['dash','hit','parry'].includes(key))duck=t+.37
    const space=t<ringUntil?.31:1
    // On the actual break, replace both impact drums with one ringing answer.
    // An ascending five-note figure and its descending reply share the victory cadence.
    if(key==='unseal'){
      ringUntil=t+1.19
      const up=j>0
      const phrase=up?[62,69,72,76,81]:[81,76,72,69,62]
      const onset=[0,.116,.248,.484,.677]
      blow(4600,1790,.19,.135,t)
      phrase.forEach((m,i)=>{
        const f=scale(m),at=t+onset[i],pan=(up?1:-1)*(i-2)*.214
        const tail=i===4?1.74:.82
        tone(f,tail,.295,at,'sine',f,.01,pan,true)
        tone(f*.5,tail+.14,.117,at,'triangle',f*.501,.043,-pan,true)
        tone(f*2.003,.34,.073,at+.005,'sine',f*2,.008,pan)
      })
      tone(scale(57),1.76,.116,t+.11,'sine',scale(57),.18,.11,true)
      return
    }
    if(key==='dash'){
      // Two wing tips sweep outward, the second vane of each lagging the first.
      for(const side of [-1,1]){
        blow(2100,312,.32,.33,t+.021*(side+1),side*.77)
        blow(562,4600,.36,.28,t+.094,side*.54)
      }
      tone(146,.41,.16*space,t,'triangle',674)
      tone(740,.62,.063,t+.072,'sine',1110,.041,.43,true)
    }else if(key==='cut'){
      blow(920+190*j,4820,.27,.31*space,t,j===1?-.67:.67)
    }else if(key==='hit'||key==='parry'){
      if(t<ringUntil){
        blow(2100,890,.15,.12,t)
        return
      }
      const heavy=j===2
      tone(heavy?199:241,heavy?.32:.19,.274,t,'sine',heavy?40:63)
      blow(2870,220,.19,.41,t)
      blow(5600,2440,.096,.13,t+.033,.32)
      if(heavy){
        tone(225,.45,.112,t+.018,'triangle',61)
        blow(670,90,.47,.37,t+.042,-.23)
        tone(1244,.65,.062,t+.05,'sine',1244,.009,-.28,true)
      }
      const f=scale(key==='parry'?83:[69,72,76][j])
      tone(f,.53,.18,t,'sine',f,.005,0,true);tone(f*2.008,.24,.061,t+.01)
    }else if(key==='guard'){
      tone(272,.18,.14,t,'triangle',216);blow(1875,602,.12,.15,t)
    }else if(key==='seal'){
      const notes=j?[76,69,64]:[64,69,76]
      notes.forEach((m,i)=>tone(scale(m),.67,.098,t+i*.12,'sine',scale(m),.012,0,true))
    }else if(key==='hurt'){
      tone(170,.48,.36,t,'triangle',35);blow(2100,140,.44,.42,t)
    }else if(key==='threat'){
      tone(204,.6,.072,t,'triangle',360,.27);tone(188,.54,.062,t,'sine',370,.28)
    }else if(key==='start'){
      beat=0;next=t+.08;ringUntil=0;tone(98,.74,.27,t,'triangle',147,.046);blow(640,2700,.76,.21,t)
    }else if(key==='lost'||key==='won'){
      const notes=key==='won'?[50,57,62,66,69,74,81]:[50,48,45,38]
      blow(1570,440,.75,.39,t)
      notes.forEach((m,j)=>{
        const f=scale(m),time=t+j*(key==='won'?.115:.255)
        tone(f,2.2,.17,time,'triangle',f,.065,0,true)
        tone(f*1.501,1.73,.049,time+.07,'sine',f*1.5,.1,j%2?.47:-.47,true)
      })
    }
  }
  const roots=[38,38,34,36,38,41,36,33,34,36,38,41,34,31,33,33]
  const melody=[62,69,72,74,72,65,67,64,69,74,77,76,72,67,69,61]
  function tick(s){
    if(!c||c.state!=='running')return
    const now=c.currentTime
    wind.gain.setTargetAtTime(s.mode==='play'?.063+.17*s.dash:.022,now,.078)
    if(s.mode!=='play'||paused)return
    const wave=Math.floor((s.time*5.57+1.63)/(2*Math.PI))
    if(wave!==wing){
      wing=wave
      const vol=now<duck?.067:.15
      blow(1400,312,.39,vol,now+.01,-.56)
      blow(2190,575,.28,vol*.92,now+.082,.56)
      blow(870,256,.51,vol*.74,now+.106,.2)
    }
    if(next<now-.1)next=now+.025
    while(next<=now+.14){
      const bar=Math.floor(beat/6)%16,k=beat%6,h=roots[bar],t=next
      const swells=t<ringUntil?0:t<duck?.17:.52
      if(k===0||k===3){
        if(!k&&bar%4!==3){
          tone(bar%3?104:123,.35,swells*(bar%2?.121:.145),t,'sine',bar%2?48:55)
          blow(620,166,.24,.069*swells,t)
        }else if(bar%3!==1)blow(1404,442,.2,.079*swells,t-.002,.3)
        if(bar%4===3&&k===3)blow(521,1390,.37,.1*swells,t,-.41)
        const f=scale(h+(k===3?7:0))
        tone(f,.76,.086,t,'triangle',f*.996,.031,-.17)
      }
      if(k===0){
        const f=scale(h+19)
        tone(f,1.52,.067,t,'triangle',f*.998,.27,.42,true)
        tone(f*1.004,1.47,.052,t,'sine',f,.34,-.41)
      }
      if(k===1||k===4||s.enemy<25&&k===5&&bar%2)blow(3800,1310,.14,.026*swells,t,k===1?-.53:.51)
      if(t>=ringUntil&&(k===0||k===4&&bar%2===0)){
        const f=scale(melody[bar]-(k?5:0))
        tone(f,1.36,.082,t,'sine',f,.017,-.27,true)
        tone(f*2.01,.34,.023,t+.01,'sine',f*2,.009,.27)
      }
      next+=s.enemy<22?.151:.17;beat++
    }
  }
  return {wake,tick,play,mute(){muted=!muted;level()},pause(v){paused=v;level()},get muted(){return muted}}
}
