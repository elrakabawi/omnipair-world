import {hall,orchestra} from '../coast/shore-instruments.js';
import {beat} from './tempo.js';
export function score(){
  let ctx,master,band,resonance,muted=false,step=0;
  const bells=new Set();
  function unlock(){
    if(ctx){ctx.resume().catch(()=>{});return}
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    ctx=new Audio();
    master=ctx.createGain();
    master.gain.value=muted?0:.84;
    const room=ctx.createGain();room.gain.value=.39;
    const out=ctx.createGain();
    out.connect(hall(ctx)).connect(room).connect(master);out.connect(master);
    master.connect(ctx.destination);
    resonance=out;band=orchestra(ctx,out);band.begin();
    ctx.resume().catch(()=>{});
  }
  // A cast bronze strike has inharmonic partials. The lowest modes
  // remain after the quick, slightly detuned shimmer has decayed.
  function toll(t,pitch,gain){
    for(const [ratio,weight,radius] of [[.502,.63,1.33],[1,1,1.24],[1.201,.38,.671],
      [1.498,.411,.846],[2.005,.227,.67],[2.62,.184,.244],[3.235,.215,.16],[4.13,.1,.094]]){
      const tone=ctx.createOscillator(),fader=ctx.createGain();
      tone.frequency.value=pitch*ratio;
      fader.gain.setValueAtTime(0,t);
      fader.gain.linearRampToValueAtTime(weight*gain,t+.006);
      fader.gain.exponentialRampToValueAtTime(.0001,t+radius*2.56);
      tone.connect(fader).connect(resonance);
      bells.add(tone);tone.onended=()=>bells.delete(tone);
      tone.start(t);tone.stop(t+radius*2.56+.018);
    }
  }
  function event(name,s,n){
    if(!ctx)return;
    const t=ctx.currentTime+.004;
    const {wire,bow,pluck,skin,strike}=band;
    if(name==='start'){
      for(const note of bells)note.stop(t);
      bells.clear();step=0;band.begin();wire(62,t,.119,-.11)
    }
    if(name==='tell'){
      wire(s.kind==='wave'?74:s.kind==='slam'?45:57,t,.121,.41,.751);
    }
    if(name==='parry')pluck(79,t,.079,-.32,.38);
    if(name==='dodge')skin(50,t,.145,-.32,.28);
    if(name==='catch'){
      strike(40,t,.147,-.1);
      for(const [i,v] of [69,76,83].entries())wire(v,t+i*.016,n===12?.109:.076,i*.277-.37,.923);
    }
    if(name==='bank')wire(69+n*5,t,.093,-.42,1);
    if(name==='cut')skin(54,t,.148,-.41,.199);
    if(name==='contact'){strike(n>1?33:49,t,.237,.24);wire(n>1?66:57,t,.127,.22,.662)}
    if(name==='break'){toll(t,220,.082);bow(43,t,1.433,.109,-.16);skin(32,t,.168,.38)}
    if(name==='hurt'){skin(32,t,.26,-.34);strike(38,t,.232,-.47)}
    if(name==='won'||name==='lost'){
      band.begin();
      if(name==='won')toll(t+.764,293.66,.118);
      const chord=name==='won'?[38,45,54,64,69,74]:[35,42,50,57,61];
      chord.forEach((p,i)=>wire(p,t+i*.116,.1,-.38+i*.142,2.91));
      bow(chord[0]+12,t+.09,3,.093,-.28);
    }
  }
  function update(s){
    if(!ctx||s.mode!=='fight')return;
    if(s.t+.055<step*beat/2)return;
    const t=ctx.currentTime+Math.max(.005,step*beat/2-s.t);
    const measure=Math.floor(step/8),i=step%8;
    const root=[38,34,41,36,38,43,34,33][measure%8];
    const tune=[69,74,76,77,69,67,62,64,65,69,72,76];
    if(i===0){
      band.bow(root,t,beat*4.26,.103,-.331);
      band.wire(root+19,t,.067,.24,1.609);
    }
    if(i%2===0||s.life<81)band.skin(root+(i%2?12:0),t,i%4?.067:.129,-.09,.452);
    if(i===1||i===4||i===7)band.pluck(tune[(measure*3+Math.floor(i/3))%12],t,.058,.447,.797);
    if(i===3&&measure%2===1)band.call(root+24,t,beat*3,.053,.297);
    step++;
  }
  return {unlock,event,update,get mute(){return muted},toggle(){
    muted=!muted;if(ctx)master.gain.setTargetAtTime(muted?0:.84,ctx.currentTime,.015)
  },pause(on){if(ctx)(on?ctx.suspend():ctx.resume()).catch(()=>{})}};
}
