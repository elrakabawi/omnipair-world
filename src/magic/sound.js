// One dry bus and a short, filtered, stereo stone-chamber reflection.
// No samples, external tracks, input devices or persisted preferences.
export function score(){
  let ctx,bus,room,next=0,beat=0,muted=false
  function unlock(){
    if(ctx){if(ctx.state==='suspended')ctx.resume();return}
    ctx=new AudioContext()
    const comp=ctx.createDynamicsCompressor()
    bus=ctx.createGain();bus.gain.value=muted?0:.68
    bus.connect(comp);comp.connect(ctx.destination)
    const reverb=ctx.createConvolver(),length=ctx.sampleRate*1.94|0
    const buf=ctx.createBuffer(2,length,ctx.sampleRate)
    for(let i=0;i<2;i++){
      const a=buf.getChannelData(i)
      let y=0
      for(let j=0;j<length;j++){y=.79*y+(Math.random()-.5)*.42;a[j]=y*(1-j/length)**3}
    }
    reverb.buffer=buf
    room=ctx.createGain();room.gain.value=.38;room.connect(reverb);reverb.connect(bus)
    ctx.resume()
  }
  function note(n,amp=.13,span=.9,delay=0,kind='sine',glide=0,attack=.012){
    if(!ctx||muted)return
    const at=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain(),hz=440*2**((n-69)/12)
    o.type=kind;o.frequency.setValueAtTime(hz,at)
    if(glide)o.frequency.exponentialRampToValueAtTime(hz*2**(glide/12),at+span*.85)
    g.gain.setValueAtTime(.00001,at);g.gain.linearRampToValueAtTime(amp,at+attack)
    g.gain.exponentialRampToValueAtTime(.00001,at+span)
    o.connect(g);g.connect(bus);g.connect(room)
    o.start(at);o.stop(at+span+.03)
  }
  const pluck=(n,d=0,a=.115)=>{note(n,a,1.8,d);note(n+12,a*.29,.84,d+.002,'triangle');note(n+19.06,a*.16,.39,d)}
  function event(k,s){
    switch(k){
      case 'start':next=beat=0;[50,57,62,64,69].forEach((n,i)=>pluck(n,i*.085));break
      case 'move':note(57,.075,.19,0,'sine',9);break
      case 'launch':note(s.thorn?49:74,.09,.58,0,s.thorn?'triangle':'sine',s.thorn?-6:-12);break
      case 'catch':pluck(74);pluck(81,.08);break
      case 'gold':pluck(86,0,.081);pluck(90,.062,.067);break
      case 'cast':note(60,.18,.46,0,'triangle',26);note(44,.25,.38,0,'sine',-14);break
      case 'hit':note(48,.48,.65,0,'sine',-21);[62,69,74,81].slice(0,s.power===2?4:2).forEach((n,i)=>pluck(n,i*.05));break
      case 'miss':note(56,.21,.65,0,'triangle',-21);note(33,.32,1.1);break
      case 'dodge':pluck(76);break
      case 'loss':[53,52,45,38].forEach((n,i)=>pluck(n,i*.24));break
      case 'win':[50,57,62,66,69,74,76,81,78,74,86].forEach((n,i)=>pluck(n,i*.117,.136));note(38,.3,4);break
    }
  }
  function play(s){
    if(!ctx||!s.play||muted||ctx.currentTime<next)return
    const step=beat%8,chord=[[38,45,53,64],[34,41,50,57],[41,48,57,64],[36,43,52,62]][(beat>>3)%4]
    if(!step){
      note(chord[0],.24,3.36,0,'sine',0,.144)
      for(const n of chord.slice(1))note(n,.071,4,0,'triangle',-.04,.65)
    }
    if(step===0||step===5||s.hp<=6&&step===3)note(47,.28,.42,0,'sine',-22)
    const n=[74,0,69,72,0,65,0,64,62,0,0,0,57,0,0,0,69,0,72,76,0,74,0,69,67,64,0,0,0,0,0,0][beat%32]
    if(n)pluck(n,0,.077)
    next=ctx.currentTime+(s.hp>6?.293:.251);beat++
  }
  function damp(on){if(ctx)bus.gain.setTargetAtTime(muted||on?0:.68,ctx.currentTime,.029)}
  return {unlock,event,play,damp,get muted(){return muted},toggle(){muted=!muted;damp(false);if(!muted)pluck(74)}}
}
