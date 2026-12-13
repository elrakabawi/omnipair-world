import * as T from 'three'
import {HEARTS,FULL,LIMIT,COOL} from './flight.js'
const {sin,cos,PI}=Math
const parchment='#fff2d3',sun='#ffca6d',aqua='#77ffeb',red='#ff735d',ink='#151328'
const point=new T.Vector3()
export function cockpit(renderer,touch){
  const page=document.createElement('canvas'),g=page.getContext('2d')
  const paper=new T.CanvasTexture(page)
  paper.generateMipmaps=false;paper.minFilter=T.LinearFilter
  const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2)
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{page:{value:paper}},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 st;uniform sampler2D page;void main(){gl_FragColor=texture2D(page,st);}'
  })))
  let w,h,tall,button
  const layout={}
  function fit(){
    const k=Math.min(1.6,Math.max(.49,Math.min(innerWidth/800,innerHeight/590)))
    w=Math.round(innerWidth/k);h=Math.round(innerHeight/k)
    tall=innerHeight>innerWidth
    if(tall){w=625;h=Math.round(w*innerHeight/innerWidth)}
    const ratio=Math.min(1.35,Math.max(1,innerWidth/w))
    page.width=Math.round(w*ratio);page.height=Math.round(h*ratio);g.setTransform(ratio,0,0,ratio,0,0)
    Object.assign(layout,{w,h,mute:[w-40,43,31],pause:[w-107,43,31],stick:[124,h-122,92],fire:[w-96,h-104,66],dash:[w-230,h-85,49]})
  }
  fit()
  function label(text,x,y,size,color=parchment,align='left',font='700',face='system-ui'){
    g.fillStyle=color;g.font=font+' '+size+'px '+face;g.textAlign=align;g.textBaseline='middle'
    g.fillText(text,x,y)
  }
  function line(points,color,width=2,fill=false){
    g.beginPath()
    points.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y))
    if(fill){g.fillStyle=color;g.fill()}else{g.strokeStyle=color;g.lineWidth=width;g.stroke()}
  }
  function circle(x,y,r,color,width=0,t=1){
    g.beginPath();g.arc(x,y,r,-PI*.5,PI*(2*t-.5))
    if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke()}else{g.fillStyle=color;g.fill()}
  }
  function panel(x,y,w,h,color,r=9){
    g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
  }
  function chip(x,y,size,color){
    line([[x,y-size],[x+.66*size,y],[x,y+size],[x-.66*size,y]],color,0,true)
  }
  function controls(paused,muted,active){
    const [x,y]=layout.mute
    circle(x,y,24,'#17152aaf');circle(x,y,23,sun+'99',1)
    line([[x-12,y-4],[x-8,y-4],[x-2,y-10],[x-2,y+10],[x-8,y+4],[x-12,y+4]],parchment,0,true)
    if(muted){
      line([[x+4,y-5],[x+12,y+5]],red,2.7)
      line([[x+12,y-5],[x+4,y+5]],red,2.7)
    }else for(let j=0;j<2;j++){g.beginPath();g.arc(x-1,y,7+j*5,-.81,.81);g.strokeStyle=parchment;g.lineWidth=2;g.stroke()}
    if(active){
      circle(x-67,y,24,'#17152aaf')
      label(paused?'▶':'Ⅱ',x-67,y+1,19,parchment,'center')
    }
  }
  function menu(s,paused){
    const won=s.mode==='won',first=s.mode==='ready'
    const grad=g.createLinearGradient(0,0,tall?0:w,tall?h:0)
    grad.addColorStop(0,'#0f122eea');grad.addColorStop(.36,'#161331bf');grad.addColorStop(.72,'#1a122b00')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
    const x=tall?42:Math.max(49,w*.062),y=tall?h*.12:h*.205
    const titleSize=Math.min(111,w*(tall?.148:.093))
    label('P A I R L A N D S',x+4,y,15,sun)
    line([[x+192,y],[x+262,y]],sun+'99',1.2);chip(x+263,y,6,sun)
    if(first){
      label('Sunwake',x-5,y+titleSize*.72,titleSize,parchment,'left','italic bold','Georgia, serif')
      label('Outfly the thief. Take back the sun.',x+4,y+titleSize*1.41,Math.min(25,w*.031),parchment,'left','italic','Georgia, serif')
    }else{
      label(paused?'Windstill':won?'Sun reclaimed':s.life?'Dusk fell':'Wings broken',x,y+72,Math.min(71,w*.094),parchment,'left','italic bold','Georgia, serif')
      label(Math.floor(s.score).toLocaleString()+' points   ·   '+s.best+' hit chain   ·   '+s.time.toFixed(1)+' s',x+4,y+132,19,aqua)
    }
    const copyY=y+(first?titleSize*1.41:132)+48
    const lines=first||paused?
      (touch?['Drag left to fly. Dash into reach.','Hold Strike and steer to chain cuts.']:['WASD  Fly      SPACE  Dash      J / Click  Strike','Dash close. Hold strike and steer into each cut.']):
      [won?'The gardens rise into the morning.':'Dash through the red flare just before it lands.','Every third hit restores your dash.']
    for(let j=0;j<2;j++)label(lines[j],x+4,copyY+28*j,Math.min(17,w*.024),j?'#f6e1d2':sun,'left',j?'500':'700')
    const pos=copyY+65,width=touch?246:275
    button=[x,pos,width,60]
    line([[x,pos+29],[x+15,pos],[x+width-9,pos],[x+width,pos+27],[x+width-16,pos+56],[x+10,pos+56]],sun,0,true)
    label(paused?'Resume flight':first?'Take flight':'Fly again',x+33,pos+27,24,ink,'left','italic bold','Georgia, serif')
    label(touch?'TAP  ›':'ENTER  ›',x+width-28,pos+29,14,'#59372f','right','800')
    if(!touch)label('M   Sound       Esc   Pause',x+5,Math.min(h-23,pos+87),14,parchment)
  }
  function hud(s,cam,input){
    const project=(x,y,z)=>{point.set(x,y,z).project(cam);return [(point.x+1)*w*.5,(1-point.y)*h*.5]}
    if(s.dash>.095&&s.mode==='play'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const boost=s.dash/.46
      g.save()
      g.globalAlpha=boost*.51
      for(let j=0;j<32;j++){
        const a=j*2.4+.093*sin(j*10),u=cos(a)*w*.65,v=sin(a)*h*.72
        const q=.49+.34*((j*.21+s.time*1.91)%1)
        line([[w*.5+u*q,h*.41+v*q],[w*.5+u*(q+.18),h*.41+v*(q+.18)]],j%2?aqua:parchment,j%3+1)
      }
      g.restore()
    }
    const dark=g.createLinearGradient(0,0,0,125)
    dark.addColorStop(0,'#141126bc');dark.addColorStop(1,'#1b113000')
    g.fillStyle=dark;g.fillRect(0,0,w,125)
    const x=w*.5,y=tall?112:45,b=Math.min(329,w*.32)
    label('SUN THIEF',x,y-15,14,parchment,'center','800')
    panel(x-b/2-4,y,b+8,15,'#261930',7)
    if(s.enemy)panel(x-b/2,y+4,b*s.enemy/FULL,7,s.flash>0?'#fff0a0':'#f77052',3)
    for(const side of [-1,1])chip(x+side*b/6,y+7,7,ink)
    chip(x-b/2,y+7,9,sun);chip(x+b/2,y+7,9,sun)
    label(Math.ceil(LIMIT-s.time)+' s',s.lock?x+b/2+38:x,s.lock?y+6:y+34,17,s.time>45?red:parchment,'center')
    for(let j=0;j<HEARTS;j++){
      chip(37+j*25,38,14,ink);chip(37+j*25,38,11,j<s.life?aqua:'#685460')
    }
    label(String(s.score).padStart(5,'0'),27,73,25,parchment,'left','bold','Georgia, serif')
    if(s.combo){
      label('×'+s.combo,28,120,40,sun,'left','italic bold','Georgia, serif')
      label('CHAIN',s.combo>9?119:93,122,13,parchment)
      panel(29,145,126*Math.min(1,s.trail/2.26),3,aqua,1)
    }
    const [ex,ey]=project(s.ex,s.ey+1.11,-s.ez)
    const [px,py]=project(s.x,s.y,0)
    const safeX=Math.min(w-54,Math.max(54,ex)),safeY=Math.min(h-70,Math.max(89,ey))
    const tint=s.reach?aqua:sun
    if(!s.reach){
      g.save();g.setLineDash([3,10]);line([[px,py],[safeX,safeY]],'#fff0b496',2);g.restore()
    }
    const radius=Math.min(113,h*1.14/(s.ez+5))
    for(let j=0;j<4;j++){
      const a=PI*(j*.5+.25)+s.time*.47
      g.beginPath();g.arc(safeX,safeY,radius,a-.24,a+.24)
      g.lineWidth=3;g.strokeStyle=tint;g.stroke()
    }
    if(s.shot){
      const p=s.shot,[sx,sy]=project(p.x,p.y,0)
      const f=p.life/p.total
      const k=h*.117
      circle(sx,sy,k,'#ff26251f')
      circle(sx,sy,k,'#ff674b',2)
      circle(sx,sy,k*(1+f),'#fff5b2',3)
      for(let j=0;j<6;j++){
        const a=PI*j/3+f
        chip(sx+cos(a)*k,sy+sin(a)*k,7,red)
      }
      // The urgent dodge notice has a reserved position outside the
      // vertical seal's instruction and the reward banner at the foot.
      const alertX=w-78,alertY=tall?191:110
      panel(alertX-57,alertY-20,114,40,'#521322ec')
      label('EVADE',alertX+8,alertY,16,parchment,'center')
      circle(alertX-37,alertY,9,sun,3,1-f)
    }
    const shield=s.lock>0?(touch?'↑  Rise + Strike':'↑  W + Strike'):(touch?'↓  Dive + Strike':'↓  S + Strike')
    if(s.lock){
      const xx=x,yy=y+41
      panel(xx-77,yy-19,154,38,'#201432e0')
      label(shield,xx,yy,18,sun,'center')
    }
    const text=s.lock&&s.ez<10.9?(s.reach?'Break the seal':'Align with target'):s.noticeTime>0?s.notice:s.tagTime>0?s.tag:s.ez>10.9?'Dash closer':s.reach?'Strike':'Align with target'
    const y2=h-(touch&&tall?234:44)
    const cueX=x+(tall?0:48)
    panel(cueX-105,y2-20,210,41,'#17172ad7',18)
    label(text,cueX,y2,18,s.tagTime>0?sun:s.reach?aqua:parchment,'center')
    if(!touch){
      panel(24,h-81,189,55,'#17152ac7',14)
      label('SPACE    DASH',40,h-61,14,s.charge>0?parchment:aqua)
      panel(40,h-46,154*(1-s.charge/COOL),6,aqua,3)
      panel(w-199,h-81,174,55,'#17152ac7',14)
      label('J   /   STRIKE',w-112,h-53,15,sun,'center')
    }else{
      const [cx,cy]=layout.stick
      circle(cx,cy,69,'#100c2366');circle(cx,cy,69,'#fff1c686',2)
      circle(cx+input.x*44,cy-input.y*44,30,'#fff3dbaa')
      for(const key of ['dash','fire']){
        const [bx,by,r]=layout[key]
        circle(bx,by,r,'#13122ab5')
        circle(bx,by,r-3,key==='dash'?aqua:sun,4,key==='dash'?1-s.charge/COOL:1)
        label(key==='dash'?'Dash':'Strike',bx,by,22,parchment,'center','italic bold','Georgia, serif')
      }
    }
  }
  function draw(s,cam,input,mute,paused){
    g.clearRect(0,0,w+1,h+1)
    const grad=g.createRadialGradient(w*.5,h*.45,h*.19,w*.5,h*.45,w*.68)
    grad.addColorStop(0,'#120e2700');grad.addColorStop(1,s.hurt>0?'#dc102b9f':'#270d3838')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
    if(s.mode==='play'&&!paused)hud(s,cam,input)
    else if(s.mode==='ready'||paused||s.age>.8)menu(s,paused)
    controls(paused,mute,s.mode==='play')
    paper.needsUpdate=true
    renderer.render(scene,eye)
  }
  return {fit,draw,layout,hit(x,y){
    for(const key of ['mute','pause','fire','dash']){
      const [u,v,r]=layout[key]
      if(Math.hypot(x-u,y-v)<r+8)return key
    }
    if(button&&x>button[0]&&x<button[0]+button[2]&&y>button[1]&&y<button[1]+button[3])return 'launch'
    return ''
  }}
}
