// The mirror court. The background is a static wash on paper behind the
// real stonework, waves, terraces, moving astrolabe and foreground garden.
import * as T from 'three'
import {Brush,U,paintSheet,rgb} from '../coast/atelier.js'
const {sin,cos,PI}=Math,turn=PI*2
let seed=3512
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(rand()*a.length)]
const gold='ecaa54',ivory='ffe2a0',blue='15264a',bronze='965044'
const bright=c=>rgb(c).multiplyScalar(1.38)
const cyan=bright('43e3eb'),light=bright('ffeb92')
function wash(){
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=2048;c.height=1024
  const sky=g.createLinearGradient(0,0,0,520)
  for(const [k,v] of [[0,'#0f1841'],[.22,'#393365'],[.46,'#9c5483'],[.69,'#ffa775'],[.86,'#ffc784'],[1,'#2a526f']])sky.addColorStop(k,v)
  g.fillStyle=sky;g.fillRect(0,0,c.width,c.height)
  // Pigment dragged into broken bands around the setting sun.
  for(let n=0;n<4500;n++){
    const x=rand()*2048,y=rand()**1.4*475,l=5+rand()**2*140
    g.fillStyle=pick(['#ffd19d14','#e698a917','#3d386017','#ffc89712'])
    g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y-6);g.lineTo(x+l*.74,y+rand()*9);g.lineTo(x-5,y+rand()*6);g.fill()
  }
  for(let i=0;i<700;i++){
    const x=rand()*2048,y=rand()*265,a=rand()
    g.fillStyle=a>.7?'#fff0be':'#fff5d390';g.fillRect(x,y,a*2,a*2)
    if(a>.966){g.fillRect(x,y-4,1,10);g.fillRect(x-3,y,7,1)}
  }
  for(let i=0;i<36;i++){
    const x=rand()*2100,y=112+rand()*218
    for(let j=0;j<108;j++){
      const dx=rand()*230-115,q=1-Math.abs(dx)/127,dy=(rand()-.64)*q*52
      g.fillStyle=dy>3?pick(['#ffb58773','#ed82798a','#ffde9c77']):pick(['#533663a1','#784778c0','#513970aa'])
      g.beginPath();g.ellipse(x+dx,y+dy-dx*.123,9+rand()*44,1+rand()*7,-.14,0,turn);g.fill()
    }
  }
  const t=new T.CanvasTexture(c)
  return t
}
function water(scene){
  const mat=new T.ShaderMaterial({uniforms:{clock:U.clock,grain:U.pigment,dawn:{value:0}},
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float clock,dawn;uniform sampler2D grain;varying vec3 p;
      void main(){
       vec2 uv=p.xz;
       vec2 drift=uv*vec2(.011,.013)+vec2(.002,-.008)*clock;
       float swell=texture2D(grain,drift).r;
       uv.y+=.42*sin(uv.x*.69+uv.y*2.14+clock*.48)+.73*swell;
       float brush=texture2D(grain,uv*vec2(.008,.031)+vec2(clock*.003,-clock*.016)).r;
       float chop=texture2D(grain,uv*vec2(.044,.18)-vec2(clock*.017,.094*clock)).r;
       float crest=sin(7.*uv.y+.13*uv.x-clock*1.75+5.*brush+1.18*sin(2.*uv.x+.57*clock))+chop;
       float band=smoothstep(.9,1.85,crest+.5*brush);
       float afar=smoothstep(2.,39.,-p.z);
       float reach=abs(uv.x+.47*sin(uv.y+chop*3.)+brush*2.-1.);
       vec3 sky=mix(vec3(.027,.113,.241),vec3(.51,.41,.55),afar);
       vec3 blue=sky+vec3(.02,.27,.29)*(.29*brush+.52*band+.25*chop+.41*swell);
       vec3 fire=mix(vec3(.63,.21,.28),vec3(1.,.84,.47),.52*brush+.69*band);
       vec3 col=mix(blue,fire,(.43+.47*band)*exp(-.21*reach*reach));
       col+=smoothstep(.68,.87,brush)*band*vec3(.51,.49,.41);
       float lamps=abs(abs(uv.x)-5.37-uv.y*.13+swell*1.1-.55);
       col+=vec3(.97,.45,.12)*band*exp(-2.*lamps);
       col*=1.-.45*smoothstep(4.,5.1,abs(uv.x));
       col+=vec3(.23,.15,.04)*dawn;
       gl_FragColor=vec4(mix(col,vec3(1.,.66,.49),smoothstep(49.,128.,-uv.y)),1.);
      }`})
  const geo=new T.PlaneGeometry(480,245).rotateX(-PI/2).translate(0,-.65,-105)
  scene.add(new T.Mesh(geo,mat))
  return mat.uniforms.dawn
}
function horizon(scene){
  scene.background=wash()
  const b=new Brush()
  for(let n=0;n<3;n++){
    const z=-64+n*16
    for(let j=-24;j<=24;j++){
      const x=j*4+rand()*2
      const h=1+(2+rand()*8)*(Math.abs(sin(j*.4+n))**2+.35)
      const color=['735682','4b4162','25355a'][n]
      b.rock(color,x,h*.04-2,z,rand()*4+5,h,5,[rand()*.2,rand(),rand()*.65-.32])
      for(let k=0;k<7;k++)b.rock(color,x+(rand()-.5)*7,-2,z+2,1+rand()*2,h*(.3+rand()*.62),3)
    }
  }
  for(const d of [-1,1])for(let k=0;k<3;k++){
    const x=d*(14+k*5),z=-18-k*7,h=5+rand()*6
    for(let j=0;j<23;j++) b.rock(pick(['23254b','473059','372954']),x+(rand()-.5)*7,-1,z+rand()*6,1.4+rand()*2.6,1+rand()*3,3.4)
    for(let j=0;j<5;j++){
      const y=j*h/5,w=2.35-.25*j
      b.post('212044',x,y,z,w*.66,w*.75,h/5,8)
      b.post('c07158',x,y+h/15,z,w*.69,w*.72,.11,8)
      b.post('221e40',x,y+h/10,z,w*.34,w,.67,8)
      for(let q=0;q<6;q++)b.box(light,x+(q-2.5)*.28,y+.2,z+w*.69,.09,.31,.08)
    }
    b.post('34224b',x,h+.2,z,.015,.49,2.8)
  }
  b.mesh(scene)
}
function gateway(scene){
  const group=new T.Group()
  group.position.set(0,3.81,-10.8);scene.add(group)
  const bezel=new Brush()
  for(const [r,w,c] of [[5.48,.25,blue],[5.27,.036,light],[5.63,.066,gold],[4.98,.039,gold],[4.9,.009,light]])bezel.ring(c,0,0,0,r,w)
  for(let i=0;i<96;i++){
    const a=turn*i/96
    bezel.petal(i%4?gold:light,5.47*sin(a),5.47*cos(a),.26,i%4?.026:.08,i%4?.093:.21,.03,[0,0,-a])
    if(i%8===0){
      bezel.petal(gold,5.01*sin(a),5.01*cos(a),.1,.255,.56,.13,[0,0,-a])
      bezel.petal(cyan,4.99*sin(a),4.99*cos(a),.21,.108,.27,.081,[0,0,-a])
    }
  }
  bezel.mesh(group)
  const disk=new T.Mesh(new T.CircleGeometry(4.96,90),new T.MeshBasicMaterial({color:rgb('ffda8f')}))
  disk.position.set(0,3.81,-11.1);scene.add(disk)
  const shade=new T.Mesh(new T.CircleGeometry(4.59,90),new T.MeshBasicMaterial({color:rgb('482554')}))
  shade.position.set(0,4.59,-10.93);scene.add(shade)
  return (t,f)=>{group.rotation.z=t*.061+f*.54;shade.scale.setScalar(1-f)}
}
function gardens(scene){
  const b=new Brush()
  for(const s of [-1,1]){
    for(let k=0;k<3;k++){
      const x=s*(6.22+k*1.56),z=1-k*6,h=4.85+.91*k
      b.post(blue,x,.16,z,.84,1.3,1.2,8)
      b.post('482844',x,h*.47,z,.264,.41,h,8)
      for(let k=0;k<8;k++){
        const a=k*PI/4
        b.line(k%2?'835036':'af6846',[x+.386*sin(a),.8,z+.386*cos(a)],[x+.283*sin(a),h-.46,z+.283*cos(a)],.024,.027,5)
        for(const y of [1.21,h-.81])b.petal(gold,x+.36*sin(a),y,z+.36*cos(a),.068,.29,.071)
      }
      for(let j=0;j<3;j++)b.post(j===1?'433055':gold,x,.55+j*.125,z,.683-.072*j,.74-.072*j,.14,8)
      for(let j=0;j<10;j++){
        const y=(j+.4)*h/10
        b.post(j%3?'8c4647':gold,x,y,z,.356-.01*j,.375-.01*j,.081,8)
      }
      for(let j=0;j<4;j++)b.post([bronze,blue,gold,blue][j],x,h-.56+j*.136,z,.49+j*.15,.37+j*.17,.168,8)
      b.post('cb614d',x,h+.43,z,.35,.57,.98,8)
      b.post(light,x,h+.39,z,.427,.501,.71,8)
      b.post('221939',x,h+1,z,.165,.86,.56,8)
      b.petal(gold,x,h+1.43,z,.101,.465,.107)
      for(const v of [-1,1])b.line(gold,[x+v*.44,h-.031,z+.163],[x+v*.331,h+.783,z+.147],.033)
      for(let q=0;q<8;q++){
        const a=turn*q/8
        b.petal('c85749',x+.56*sin(a),h-.22,z+.56*cos(a),.144,.48,.19,[.83*cos(a),0,-.83*sin(a)])
      }
      for(let i=0;i<17;i++){
        const x0=x+s*(rand()-.32)*3.2,z0=z+rand()*3.8-1.9
        b.rock(pick(['433451','243551','534057']),x0,0,z0,.61+rand()*.55,.23+rand()*.84,.92,[0,rand()*3,rand()])
      }
    }
    const a=[s*7.1,.5,1.21],p=[s*6.43,4.39,1.24],q=[s*4.55,5.44,.8]
    b.line('31193b',a,p,.19,.45,9);b.line('40203e',p,q,.06,.27,8)
    for(let j=0;j<18;j++){
      const x=s*(4.15+rand()*5.2),y=5+rand()*1.55,z=-1+rand()*3.2
      b.line('40203e',p,[x,y,z],.025,.11,6)
      for(let k=0;k<32;k++)b.rock(pick(['692346','a43555','fa724e','de4568','ee5040']),x+2*rand()-1,y+rand()*.64,z+rand()*1.4,.29+rand()*.43,.15,.38,[rand(),rand(),rand()*.72],.084)
      for(let k=0;k<30;k++)b.petal(pick(['ffcc8a','ff7467','f5857d']),x+rand()*1.7-1,y+rand()*.72,z+rand()*1.6,.091,.176,.049,[0,rand()*6,rand()*6],.18)
    }
    for(let j=0;j<145;j++){
      const x=s*(3.55+rand()*3.7),z=4.46+rand()*2.29
      const y=rand()*.86-.27
      b.rock('1b2348',x,-.27,z,.62,.45,.62)
      for(let k=0;k<4;k++)b.petal(pick(['0e4568','2d8e8d','72b896']),x,y,z,.08,.47,.065,[rand(),rand(),rand()*2.5-1.2],.15)
      if(j%2)for(let k=0;k<6;k++)b.petal(pick(['fd3c63','fa8560','ffbf86']),x+.105*sin(k),y+.34,z+.105*cos(k),.09,.153,.053,[cos(k),0,-sin(k)],.076)
    }
  }
  b.mesh(scene)
}
export function court(scene){
  paintSheet()
  U.lightVP.value.makeTranslation(500,500,0)
  U.sun.value.set(-.52,.5,.57).normalize();U.phase.value=.71
  horizon(scene)
  const dawn=water(scene),gate=gateway(scene)
  gardens(scene)
  const b=new Brush()
  for(let j=-2;j<=2;j++){
    const z=3.55+j*.89
    for(let k=-4;k<=4;k++){
      b.box(pick(['243454','27304e','2c3857','302c4c']),k*1.24,-.37,z,1.221,.62,.882)
      for(let n=0;n<6;n++)b.box('424669',k*1.24+(rand()-.5),-.057,z+rand()*.72-.41,.3*rand(),.006,.023,[0,rand()*.54,0])
    }
    b.box(bronze,0,-.043,z-.44,11.1,.018,.023)
  }
  for(const s of [-1,1]){
    b.box(gold,0,-.04,3.55+s*2.145,11.1,.052,.062)
    for(let i=0;i<7;i++){
      const x=s*(5.47+.2*i),z=.82-i*1.42
      b.box('282d52',x,-.33,z,1.9,.82,1.37)
      b.box(bronze,x,.07,z+.58,1.87,.06,.04)
      b.post('2e2043',x,.28,z,.257,.28,.51,6)
      b.post(gold,x,.52,z,.26,.24,.069,8)
      b.post(gold,x,.853,z,.222,.241,.04,8)
      for(const v of [-1,1])b.line('7e4236',[x+v*.125,.545,z+.13],[x+v*.109,.855,z+.13],.018,.027)
      b.post(light,x,.69,z,.127,.205,.34,6)
      b.post(blue,x,.91,z,.072,.319,.192,6)
      b.petal(gold,x,1.05,z,.069,.183,.074)
    }
  }
  const pads=[]
  for(let k=-1;k<=1;k++){
    const x=k*3.11,z=3.52
    b.post(blue,x,-.1,z,1.445,1.49,.21,40)
    for(const [r,col,w] of [[1.42,gold,.033],[1.31,bronze,.018],[1.1,gold,.012],[.8,'b07f74',.024]])b.ring(col,x,.026,z,r,w,[PI/2,0,0])
    for(let i=0;i<32;i++){
      const a=turn*i/32
      b.petal(i%4?gold:ivory,x+1.2*sin(a),.022,z+1.2*cos(a),i%4?.026:.072,.017,i%4?.083:.184,[0,a,0])
      if(i%4===0)b.petal('927072',x+.5*sin(a),.024,z+.5*cos(a),.128,.014,.414,[0,a,0])
    }
    const ring=new T.Mesh(new T.TorusGeometry(1.335,.041,6,72),new T.MeshBasicMaterial())
    ring.rotation.x=PI/2;ring.position.set(x,.052,z);scene.add(ring)
    pads.push(ring)
  }
  b.mesh(scene)
  return {pads,update(t,win){U.clock.value=t;U.phase.value=.74-win*.31;gate(t,win);dawn.value=win}}
}
