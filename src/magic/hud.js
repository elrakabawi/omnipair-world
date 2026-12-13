import {Vector3} from 'three'
const gold='#ffda86',cream='#fff1ce',cyan='#8afff3',red='#ff6682',ink='#17132ded'
const {PI,sin,cos}=Math,turn=2*PI
export function createHUD(camera,music){
  const c=document.getElementById('veil'),g=c.getContext('2d'),touch=matchMedia('(pointer:coarse)').matches
  const v=new Vector3(),rects=[]
  let w,h,m,d,left,right,top,base,portrait
  function resize(){
    w=innerWidth;h=innerHeight;portrait=w/h<1.13
    d=Math.min(devicePixelRatio,2)
    c.width=w*d;c.height=h*d;g.scale(d,d)
    m=Math.min(1.45,Math.max(.75,Math.min(w/1170,h/683)))
    const b=getComputedStyle(document.querySelector('#margin'))
    left=+parseFloat(b.paddingLeft)+18*m;right=w-parseFloat(b.paddingRight)-18*m
    top=parseFloat(b.paddingTop)+17*m;base=h-parseFloat(b.paddingBottom)-14*m
  }
  function text(s,x,y,size,color=cream,serif=false,align='center',track=0){
    g.textAlign=align;g.textBaseline='middle';g.fillStyle=color
    g.font=(serif?'normal ':'bold ')+size*m+'px '+(serif?'Georgia,serif':'system-ui,sans-serif')
    g.letterSpacing=track*m+'px'
    g.shadowBlur=color==='#291733'||color==='#281733'?0:5;g.shadowColor='#100c28';g.shadowOffsetY=g.shadowBlur?1:0;g.fillText(s,x,y)
    g.shadowBlur=g.shadowOffsetY=0
  }
  function box(x,y,width,height,fill=ink,edge=null,r=12){
    g.beginPath();g.roundRect(x-width/2,y-height/2,width,height,r)
    if(fill){g.fillStyle=fill;g.fill()}
    if(edge){g.strokeStyle=edge;g.lineWidth=1;g.stroke()}
  }
  function arc(x,y,r,color,weight=2,end=turn,start=0){
    g.beginPath();g.arc(x,y,r,start-PI/2,end-PI/2)
    g.strokeStyle=color;g.lineWidth=weight;g.stroke()
  }
  function gem(x,y,r,color){
    g.beginPath()
    for(let i=0;i<8;i++){
      const a=PI*i/4,k=i%2?.39:1
      g.lineTo(x+r*sin(a)*k,y-r*cos(a)*k)
    }
    g.closePath();g.fillStyle=color;g.fill()
  }
  function project(x,y,z){
    v.set(x,y,z).project(camera)
    return [(1+v.x)*w/2,(1-v.y)*h/2]
  }
  function target(key,x,y,a,b){rects.push({key,x,y,a,b})}
  function button(key,x,y,l,r=22*m){
    const a=Math.max(40,2*r)
    target(key,x,y,a,a)
    box(x,y,2*r,2*r,ink,'#fbd79599',r)
    text(l,x,y,19,gold)
  }
  function shade(y,end,alpha){
    const grad=g.createLinearGradient(0,y,0,end)
    grad.addColorStop(0,alpha);grad.addColorStop(1,'#110d2800')
    g.fillStyle=grad;g.fillRect(0,y,w,end-y)
  }
  function card(s){
    const title=s.stage==='title',win=s.stage==='win',pause=s.paused
    const y=portrait?h*.67:Math.min(h*.573,base-234*Math.min(m,w/535,h/519))
    const name=title?'Mothwake':pause?'The still hour':win?'Moon restored':'The light fades'
    const scale=Math.min(m,w/535,h/519)
    const old=m;m=scale
    shade(h,y-92*m,'#0a0c25ff')
    shade(h,y-69*m,'#0b0c23ec')
    const band=g.createLinearGradient(0,y-60*m,0,y+200*m)
    band.addColorStop(0,'#100f2600');band.addColorStop(.46,'#100f2780');band.addColorStop(1,'#100f2700')
    g.fillStyle=band;g.fillRect(0,y-60*m,w,260*m)
    text(title?'P A I R L A N D S    ✦    S P E L L   D U E L':pause?'P A U S E D':win?'VICTORY':'DEFEAT',w/2,y-14*m,14,gold,false,'center',1.6)
    text(name,w/2,y+35*m,title?82:64,cream,true)
    if(title||pause){
      text(touch?'Move to the lit seal. Hold ✦ to catch a star.':'A / D  to move   ·   Hold SPACE to catch a star',w/2,y+99*m,20,cream)
      text('Release to return it, or wait for gold for double power.',w/2,y+129*m,18,gold,true)
      text(pause&&(s.down||s.resumeGrip)?'Your catch waits for your grip.':'Dodge the red thorns.',w/2,y+155*m,18,'#ffabac',true)
    }else{
      text(s.score.toLocaleString('en-US')+'     ✦     '+s.returns+' returns     ·     '+s.perfect+' perfect',w/2,y+101*m,21,gold)
      text(win?'The moon moth is free.   +'+s.heart*100+' life bonus':s.message,w/2,y+139*m,22,cream,true)
    }
    const by=Math.min(base-29*m,y+211*m)
    target('start',w/2,by,252*m,57*m)
    box(w/2,by,252*m,55*m,'#f9db9d','#fff2c4',36)
    box(w/2,by,242*m,45*m,null,'#7856379c',30)
    text(pause?'RESUME':title?'BEGIN DUEL':'TRY AGAIN',w/2,by,16,'#291733',false,'center',2.2)
    if(!touch&&by+53*m<base)text('ENTER',w/2,by+47*m,12,'#fff2d6',false,'center',3)
    m=old
  }
  function draw(s,{dest}){
    rects.length=0
    g.clearRect(0,0,w,h)
    shade(0,top+98*m,'#15102dd8')
    const cy=top+22*m
    button('mute',right-23*m,cy,music.muted?'×':'♫')
    if(!s.play||s.paused){card(s);return}
    button('pause',right-82*m,cy,'Ⅱ')
    const sy=portrait?cy+65*m:cy,scale=portrait?Math.min(m,w/446):m
    text('MOON  MOTH',w/2,sy-7*scale,14,cream,false,'center',3)
    for(let i=0;i<12;i++){
      const x=w/2+(i-5.5)*25*scale
      box(x,sy+14*scale,22*scale,9*scale,i<s.hp?gold:'#201930b3','#ffe6a090',2)
    }
    for(let j=0;j<3;j++)gem(left+(12+j*27)*m,cy-3*m,13*m,j<s.heart?cyan:'#35264c')
    text(String(s.score).padStart(5,'0')+'  ·  '+s.streak+' chain',left,cy+22*m,14,cream,false,'left',1)
    const fly=s.stage==='flight',aim=fly||s.stage==='wind',caught=s.stage==='held'
    for(let j=-1;j<=1;j++){
      const [x,y]=project(j*3.11,.24,3.52),active=aim&&[s.target,s.second].includes(j)
      if(active){
        const t=s.thorn?red:gold
        const yy=project(j*3.11,2.834,3.52)[1]
        const k=Math.min(1,Math.max(.72,m))
        box(x,yy,72*k,28*k,ink,t,17)
        text(s.thorn?'DODGE':s.lane===j&&s.down?'READY':'CATCH',x,yy,13,t,false,'center',1)
        const a=project(j*3.11+1.31,0,3.52)
        g.beginPath();g.ellipse(x,y,Math.abs(a[0]-x),Math.abs(a[0]-x)*.41,0,0,turn)
        g.fillStyle=s.thorn?'#ff21485a':'#ffad273a';g.fill()
        if(s.thorn)text('×',x,y,51,cream)
        if(fly)arc(x,yy-23*k,11*k,t,2.7,turn*s.u)
      }
    }
    if(caught){
      const [x,y]=project(dest.x,dest.y,dest.z)
      const r=Math.min(w*.078,h*.088,61*m)
      arc(x,y,r,ink,13)
      arc(x,y,r+6,'#fff2c9',1.25)
      arc(x,y,r,ink,10);arc(x,y,r,'#ffb622',7,turn*.98/1.28,turn*.43/1.28)
      arc(x,y,r,s.power===2?gold:cyan,3,turn*s.u)
      const a=x+r*sin(turn*s.u),b=y-r*cos(turn*s.u)
      gem(a,b,14*m,ink);gem(a,b,10*m,cream)
    }
    const line=s.resumeGrip?'Hold to resume':caught?(s.power===2?'RELEASE  ×2':s.age>.98?'RELEASE NOW':'RELEASE  ×1'):s.msgAge>0?s.message:
      aim?(s.thorn?'Leave the red seal':s.down?'Hold until the star lands':'Hold to catch'):''
    const ly=portrait?h*.76:base-(touch?20:43)*m
    if(line){
      const hot=caught&&s.power===2&&!s.resumeGrip
      const w0=Math.min(w-30,Math.max(198,line.length*10.45)*m)
      box(w/2,ly,w0,38*m,hot?'#ffda85':ink,hot?cream:'#f7dc9166',28)
      text(line,w/2,ly,17,hot?'#281733':caught?cyan:s.thorn?red:cream)
    }
    if(!touch){
      shade(h,h-46*m,'#100f27fa')
      text(w<610?'A / D  Move     ·     SPACE  Catch':'A   D    Move       ·       Hold  SPACE  to catch       ·       Release on gold  ×2',w/2,base-4*m,14,cream)
    }else{
      const r=Math.max(26,m*33),by=base-r
      button('left',left+r,by,'❮',r);button('right',left+3.35*r,by,'❯',r)
      const x=right-r*1.34,y=base-r*1.34
      const charged=caught&&s.power===2
      button('cast',x,y,'✦',r*1.34)
      if(s.down){
        arc(x,y,r*1.33,charged?gold:cyan,4)
        if(caught){
          arc(x,y,r*1.15,charged?gold:cyan,3,turn*s.u)
          if(charged){
            box(x,y,r*2.5,r*2.5,'#ffcc59','#fff5c8',r*1.25)
            text('×2',x,y,29,'#291733')
          }else gem(x,y,r*.64,cyan)
        }
      }
    }
    if(s.hurt>.1){g.globalAlpha=.52*s.hurt;shade(0,h*.25,'#ff2f51');g.globalAlpha=1}
  }
  function action(s,e){
    for(const a of rects)if(Math.abs(a.x-e.clientX)<a.a*.5&&Math.abs(a.y-e.clientY)<a.b*.5)return a.key
    if(!s.play||s.paused)return null
    if(e.pointerType!=='touch')return 'cast'
    const x=project(3.11,0,3.52)[0]-w/2
    return Math.max(-1,Math.min(1,Math.round((e.clientX-w/2)/x)))
  }
  return {resize,draw,action}
}
