import {parry,armor,life,hearts,answer} from './tempo.js';
const white='#fff5d8',gold='#ffcb67',aqua='#78fff6',rose='#ff876b',ink='#141229';
const clamp=x=>Math.max(0,Math.min(1,x));
export function display(canvas){
  const c=canvas.getContext('2d'),buttons=[];
  let w,h,k,touch;
  function resize(pixel){
    touch=matchMedia('(pointer:coarse)').matches||innerWidth<720;
    const u=Math.min(innerWidth/960,innerHeight/540);
    k=Math.max(u,Math.min(innerWidth/550,innerHeight/780));
    w=innerWidth/k;h=innerHeight/k;
    canvas.width=Math.round(innerWidth*pixel);canvas.height=Math.round(innerHeight*pixel);
    c.setTransform(k*pixel,0,0,k*pixel,0,0);
  }
  function text(t,x,y,size,color=white,weight=600,font='system-ui',align='center'){
    c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.shadowBlur=5;c.shadowColor='#110c2a';c.shadowOffsetY=1.5;
    c.fillText(t,x,y);c.shadowBlur=c.shadowOffsetY=0;
  }
  function rect(x,y,l,m,color,r=0){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,l,m,r);c.fill();
  }
  function diamond(x,y,r,color,fill=true){
    c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=c.strokeStyle=color;
    if(fill)c.fillRect(-r,-r,2*r,2*r);else c.strokeRect(-r,-r,2*r,2*r);
    c.restore();
  }
  function line(x,y,X,Y,color,width=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();c.lineWidth=1;
  }
  function ring(x,y,r,color,width=1,progress=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);c.stroke();c.lineWidth=1;
  }
  const region=(key,x,y,a,b)=>buttons.push({key,x,y,a,b});
  function button(key,x,y,width,height,label,accent=gold,hot=false,size=14){
    rect(x-width/2,y-height/2,width,height,accent,5);
    rect(x-width/2+1,y-height/2+1,width-2,height-2,hot?accent:'#15152cf5',4);
    if(hot){
      c.fillStyle=ink;c.font='700 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y);
    }else text(label,x,y,size,white,600);
    region(key,x,y,width,height);
  }
  function shade(top,span){
    const y=top?0:h,b=top?span:h-span;
    const grad=c.createLinearGradient(0,y,0,b);
    grad.addColorStop(0,'#0b0b25f8');grad.addColorStop(.52,'#0f102eac');grad.addColorStop(1,'#100f2500');
    rect(0,b<y?b:y,w,span,grad);
  }
  function heading(x,y,title,sz){
    text(title,x,y,sz,white,500,'Georgia');
    line(x-122,y+sz*.74,x+122,y+sz*.74,'#e4b77985');
    diamond(x,y+sz*.74,3,gold);
  }
  function draw(s,mute,paused,after){
    c.clearRect(0,0,w,h);buttons.length=0;
    const x=w/2,tall=h>w,cart=s.mode!=='fight'||paused;
    const foot=touch?58:45;
    shade(true,cart?184:116);shade(false,cart?252:185);
    const clock=s.t;
    if(cart){
      const title=s.mode==='title',win=s.mode==='won';
      const y=tall?118:52;
      text('P A I R L A N D S',x,y-24,12,gold,700);
      heading(x,y+10,title?'A Bell for Dawn':paused?'Duel paused':win?'The bell sings':'The last toll',tall?48:41);
      const bottom=h-(tall?143:112);
      if(title){
        text('Break the Tollkeeper’s guard.',x,bottom-50,21,white,500,'Georgia');
        text('When the marks meet, parry gold or dodge blue.',x,bottom-23,15);
        text('Strike back on the flash. Wait to bank a stronger counter.',x,bottom-2,14,gold);
      }else if(!paused){
        text(win?'Dawn reaches the harbor.':'Watch the center. Tap as the marks meet.',x,bottom-36,21,white,500,'Georgia');
        text(s.perfect+' perfect   ·   '+s.best+' chain   ·   '+s.breaks+' breaks   ·   '+s.elapsed.toFixed(2)+' s',x,bottom-6,15,gold);
      }
      const label=title?'Begin duel':paused?'Resume':'Duel again';
      button('start',x,bottom+37,touch?198:220,43,touch?label:label+'    ↵',gold,true,16);
    }else{
      const len=Math.min(w*.323,289);
      const l=26,r=w-l;
      text('Bell bearer',l,24,19,white,600,'Georgia','left');
      for(let i=0;i<hearts;i++){
        const u=l+8+i*28;
        diamond(u,50,8,i<s.hearts?gold:'#715068');
        if(i<s.hearts)diamond(u,50,4,white);
      }
      text('The Tollkeeper',r,24,19,white,600,'Georgia','right');
      rect(r-len-1,40,len+2,11,'#311835',3);
      rect(r-len,41,len*s.life/life,9,clock-s.hit<.157?white:rose,2);
      for(let i=0;i<armor;i++)rect(r-len+i*len/armor,55,len/armor-3,4,i<s.stance?gold:'#946878');
      if(s.best>1)text(s.streak+' chain',l,78,14,white,600,'system-ui','left');
      if(s.bank)text('◆ '.repeat(s.bank)+'banked',l,s.best>1?101:78,14,aqua,700,'system-ui','left');
      const y=h-foot-39;
      const charge=(clock<s.block?s.lastAt:s.at)-clock;
      const counter=s.counter>clock&&s.block<=clock;
      const broken=s.breakUntil>clock&&s.slashes<3;
      const cue=s.warning||clock<s.block;
      const kind=clock<s.block?s.previous:s.kind;
      const wave=kind==='wave';
      const active=broken||counter?'strike':cue?wave?'dodge':'parry':'';
      const tone=active==='strike'?white:wave?aqua:gold;
      const title=broken?'Guard broken   ·   Strike '+(3-s.slashes)+'×':counter?
        (s.impact===4?'Glancing strike':s.bank===2?'Full peal   ·   Strike':s.bank?'Double toll   ·   Strike':'Strike now') :cue?
          (wave?'Dodge':kind==='slam'?'Heavy parry':'Parry'):'';
      if(clock-s.flash<.71&&s.call){
        const hit=s.flash===s.hit;
        const txt=s.call+(hit?'   −'+s.damage:'');
        text(txt,x,89,22,clock-s.recoil<.38?rose:gold,600,'Georgia');
      }
      if(active){
        const sx=Math.min(w*.22,212);
        const span=broken?(s.breakUntil-clock)/1.92:counter?(s.counter-clock)/answer:
          clamp(charge/(clock<s.block?s.priorLead:s.lead));
        const good=charge<=(wave?.267:parry)&&charge>-.092;
        rect(x-sx-14,y-16,2*sx+28,32,'#10122ac9',19);
        text(title,x,y-38,22,tone,700,'Georgia');
        for(const dir of [-1,1]){
          line(x+dir*15,y,x+dir*sx,y,'#fff1ca73');
          const xx=x+dir*(span*(sx-19)+9);
          line(x+dir*9,y,xx,y,tone,3);
          diamond(xx,y,5.7,tone);
        }
        diamond(x,y,9,tone,false);
        if(good||counter||broken)diamond(x,y,5,tone);
      }
      if(counter&&s.bank<2&&s.impact>4)text('Wait to bank  '+(s.bank+1)+'/2',x,y-63,14,aqua);
      const d=touch?Math.min(149,w*.302):161;
      for(const [i,key] of ['parry','strike','dodge'].entries()){
        const ready=active===key&&(key==='strike'?s.t>=s.readyAt:charge<=(wave?.267:parry));
        const label=touch?['Parry','Strike','Dodge'][i]:['Space   Parry','J   Strike','Shift   Dodge'][i];
        button(key,x+(i-1)*(d+11),h-(touch?36:30),d,touch?51:36,label,[gold,white,aqua][i],ready,touch?18:14);
      }
    }
    if(cart&&!touch)text('Space  Parry      J  Strike      Shift  Dodge',x,h-24,14,white);
    const bx=cart?w-43:x+30;
    button('mute',bx,28,63,31,mute?'Muted':'Sound','#e8c583a6',false,12);
    if(!cart)button('pause',x-28,28,36,31,'Ⅱ','#e8c583a6',false,13);
  }
  return {draw,resize,hit(px,py){
    for(const {key,x,y,a,b} of buttons)if(Math.abs(px/k-x)<a/2&&Math.abs(py/k-y)<b/2)return key;
    return '';
  }};
}
