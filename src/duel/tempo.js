// All combat times are absolute seconds in the same score. Input and frame
// events enter the same reducer. A late frame can never widen a parry.
export const beat=60/104, parry=.205, grace=.091, answer=.74, hearts=5, armor=4, life=144;
const forms=[
  ['sweep',4],['slam',4],['wave',3],['sweep',3],
  ['slam',4],['sweep',2.5],['wave',3],['slam',3.5],
  ['wave',3],['sweep',2],['slam',3.5],['wave',2.5],
  ['slam',3],['sweep',2.5],['sweep',2],['wave',3.5]
];
export function duelRules(report){
  let s,queued,strikeAt=0;
  function reset(mode='title'){
    queued=null;strikeAt=0;
    s={
      mode,t:0,elapsed:0,life,hearts,move:0,kind:forms[0][0],at:4*beat,lead:3*beat,
      readyAt:0,counter:0,bank:0,stance:0,breakUntil:0,slashes:0,swings:0,perfect:0,
      streak:0,best:0,parries:0,dodges:0,breaks:0,hits:0,call:'',flash:-10,over:-10,
      action:'',stamp:-10,block:-10,hit:-10,recoil:-10,rev:-10,warning:false,impact:0,
      trail:0,damage:0,miss:'',last:'',lastAt:-10,delay:0
    };
  }
  const say=(phrase)=>{s.call=phrase;s.flash=s.t};
  function cue(kind,detail=0){report(kind,s,detail)}
  function schedule(extra=0){
    s.move=(s.move+1)%forms.length;
    const [type,length]=forms[s.move];
    s.kind=type;s.warning=false;
    s.at+=length*beat+extra;
    s.lead=Math.min(length-.31,2.6)*beat;
  }
  function finish(win){
    s.mode=win?'won':'lost';s.elapsed=s.t;s.over=s.t;
    s.counter=0;s.breakUntil=0;s.warning=false;
    queued=null;cue(s.mode);
  }
  function takeHit(){
    s.hearts--;
    s.recoil=s.t;s.streak=0;s.bank=0;s.counter=0;
    s.readyAt=s.t+.178;
    const wrong=s.miss==='parry'&&s.kind==='wave';
    say(wrong?'Dodge blue':s.miss&&s.t-s.stamp<.83?'Too early':'Late');
    s.miss='';
    cue('hurt');
    if(!s.hearts)finish(false);
    else schedule();
  }
  function defend(key){
    const wave=s.kind==='wave',diff=s.t-s.at;
    const evade=key==='dodge';
    s.action=key;s.stamp=s.t;
    s.readyAt=s.t+(evade?.535:.421);
    s.miss=key;
    cue(key);
    if((wave&&!evade)||diff<-(evade?.267:parry)||diff>grace){
      if(s.at-s.t<.803)say(wave&&!evade?'Dodge blue':'Early');
      return;
    }
    const exact=Math.abs(diff)<=.078;
    const glancing=evade&&!wave;
    s.miss='';
    s.last=key;s.lastAt=s.at;s.delay=diff;s.previous=s.kind;s.priorLead=s.lead;
    s.block=Math.max(s.t,s.at);
    s.readyAt=s.block;
    s.counter=s.block+answer;
    s.impact=glancing?4:exact?12:9;
    if(!glancing&&exact)s.perfect++;
    if(evade)s.dodges++;else s.parries++;
    s.best=Math.max(s.best,++s.streak);
    schedule();
  }
  function cut(){
    const opened=s.counter>s.t&&s.t>=s.block,shattered=s.breakUntil>s.t;
    const power=opened&&s.impact>4?s.bank:0;
    const damage=shattered?12:opened?s.impact+power*13:1;
    const pips=opened&&s.impact>4?Math.min(4,1+power+(power===2?1:0)):0;
    s.action=shattered?'burst':opened?'riposte':'cut';
    s.stamp=s.t;s.swings++;
    s.trail=power;
    if(opened){s.counter=0;if(s.impact>4)s.bank=0}
    if(shattered)s.slashes++;
    s.readyAt=s.t+(shattered?.425:opened?.319:.383);
    queued={at:s.t+.109,damage,pips,shattered,power};
    cue('cut',damage);
  }
  function connect(){
    const {damage,pips,shattered,power}=queued;
    queued=null;
    s.hit=s.t;s.damage=damage;s.life=Math.max(0,s.life-damage);s.hits++;
    s.stance+=pips;
    say(shattered?'Fracture':pips?power===2?'Full peal':power?'Double toll':'Riposte':'Glance');
    cue('contact',damage);
    if(!s.life){finish(true);return}
    if(s.stance>=armor){
      s.stance=0;s.breaks++;s.slashes=0;
      s.rev=s.t;s.breakUntil=s.t+beat*3.36;
      s.at+=beat*4;
      s.warning=false;
      say(power===2?'Full peal':'Shatter');cue('break');
    }
  }
  function advance(t){
    if(s.mode!=='fight')return;
    s.t=Math.max(t,s.t);
    if(queued&&s.t>=queued.at)connect();
    if(s.mode!=='fight')return;
    if(s.counter&&s.t>=s.block&&s.block>s.lastRing){
      s.lastRing=s.block;
      say(s.impact===12?'Perfect':s.impact===4?'Evaded':s.last==='parry'?'Deflected':'Slipped');
      cue('catch',s.impact);
    }
    if(strikeAt&&s.t>=strikeAt){
      strikeAt=0;
      if(s.counter>s.t||(s.breakUntil>s.t&&s.slashes<3))cut();
    }
    if(s.counter&&s.counter<=s.t){
      s.counter=0;
      if(s.impact>4&&s.bank<2){
        s.bank++;
        say('Banked × '+s.bank);cue('bank',s.bank);
      }
    }
    if(s.t>s.at+grace)takeHit();
    if(s.mode==='fight'&&!s.warning&&!s.counter&&!(queued?.pips)&&s.t>=s.at-s.lead&&s.t>=s.breakUntil){
      s.warning=true;cue('tell');
    }
  }
  function input(key,time){
    advance(time);
    if(s.mode!=='fight')return;
    // Keep the last deliberate strike at the edge of a return. Repeated
    // keydown events never enter the reducer and cannot stash a combo.
    if(s.t+1e-6<s.readyAt){
      if(key==='strike'&&s.readyAt-s.t<=.096&&(s.counter||s.breakUntil>s.t))strikeAt=s.readyAt;
      return;
    }
    if(s.breakUntil>s.t&&(key!=='strike'||s.slashes>=3))return;
    if(key==='strike')cut();
    else if(!s.counter)defend(key);
  }
  reset();
  return {
    state:()=>s,advance,input,
    start(){reset('fight');s.lastRing=-1;cue('start')}
  };
}
