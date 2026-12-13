import {screenTrees} from './tree-view.js'
// Offshore scenery. No tick, extra lights or shadow passes. The sea, sail
// and surf all use the same wind clock, including the reduced-motion setting.
import * as T from 'three'
import { Brush, paint, U, rgb, sin, cos, pi } from './atelier.js'
import { noise, rng } from '../world/noise.js'
import { heightAt, shoreAt } from './land.js'

// Two broken mountain chains, each with its own skirt of low mist. Sample
// continuous contours around a circle, including across the seam.
function ranges(scene) {
  const positions=[], colors=[], indices=[]
  for(const layer of [0,1]) {
    const n=520, start=positions.length/3
    for(let i=0;i<n;i++) {
      const a=2*pi*i/n, dx=sin(a), dz=-cos(a)
      const sample=k=>noise(k*dx+3.74+7*layer,k*dz+32.91)
      const fold=sample(12), ridge=sample(4.5)*.6+fold*.26+sample(33)*.12+sample(91)*.06
      const d=(layer?504:795)+48*sample(7)+18*fold
      const h=layer?Math.max(-4,37+95*ridge):Math.max(9,86+123*ridge)
      const split=.5+.42*sample(24)
      const tone=.39*fold+.44*sample(49)+.17*sample(151)
      const row=(height,depth,v,light)=>{
        positions.push(65+dx*(d+depth),height,71+dz*(d+depth))
        colors.push(layer,v,light)
      }
      row(-9,-57,0,.3)
      row(h*split,-25+11*sample(29),.46,.33+tone*.4)
      row(h*(.89+.14*sample(38)),-5,.9,.58+tone*.64)
      row(h,0,1,.62+tone*.58)
      for(let j=0;j<3;j++) {
        const k=start+i*4+j, m=start+(i+1)%n*4+j
        indices.push(k,m,k+1,k+1,m,m+1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  scene.add(new T.Mesh(g,new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:U,
    vertexShader:`varying vec3 v,p;
      void main(){v=color;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float phase;
      uniform sampler2D pigment;
      uniform vec3 sun;
      varying vec3 v,p;
      void main(){
        vec3 view=normalize(p-cameraPosition);
        float light=max(0.,dot(view,sun));
        float noon=sin(3.14159*phase), dusk=smoothstep(.64,1.,phase);
        vec2 cut=p.xz+vec2(1.4,.57)*p.y;
        float brush=texture2D(pigment,cut*.009).r-.5;
        float key=smoothstep(.39,.92,v.z+brush*.45);
        vec3 mist=mix(vec3(.98,.71,.58),vec3(.72,.89,.97),noon);
        mist=mix(mist,vec3(.857,.473,.515),dusk);
        vec3 stone=mix(vec3(.405,.45,.734),vec3(.258,.416,.602),v.x);
        stone=mix(stone,vec3(.24,.132,.411),dusk*.81);
        vec3 rock=mix(stone,vec3(1.,.72,.56),(.17+.17*(1.-noon))*key);
        float snow=smoothstep(86.,120.,p.y+24.*v.z+brush*44.)*smoothstep(.69,.95,v.y);
        rock=mix(rock,mix(mist,vec3(1.),noon*.53),snow*(.3+.5*key));
        float air=(.82-.23*v.x)*(1.-.65*smoothstep(.0,.94,v.y))+.18*light;
        gl_FragColor=vec4(mix(rock,mist,air)+brush*.075,1.);
      }`
  })))
}

// An irregular, undercut mass of rock. Each station carries the strata
// continuously around the headland, with lean and a broken grassy cap.
function bluff(b,rand,x,y,z,w,h,d,lean,minor=false) {
  const n=minor?6:13, start=b.f.length, angle=rand()*6.28
  const strata=minor?[[-.21,1.23,'402d4e'],[.17,1,'553756'],[.84,.7,'ac7761'],[.98,.46,'a3965a']]:
    [[-.19,.93,'323156'],[.09,1.07,'554364'],[.23,.87,'463957'],
    [.73,.89,'9e6d70'],[.9,.78,'ca885f'],[.94,.81,'536846'],[1,.69,'98ae55']]
  for(let j=0;j<n;j++) {
    const a=angle+2*pi*j/n, dx=sin(a), dz=cos(a), fault=.81+.36*rand()
    const tilt=(minor ? .13 : .044)*sin(3*a)+.06*rand()+.121*dx*cos(x)
    const tone=.61+.48*rand()
    const moss=sin(17*a+z)>.26 ? .115+.08*cos(4*a) : 0
    for(let i=0;i<strata.length;i++) {
      const [f,r,c]=strata[i], s=r*fault*(.965+.09*rand())
      const col=rgb(c).multiplyScalar(tone)
      const lip=!minor && i>=3 && i<=5
      const v=lip ? f-moss : f
      b.p.push(x+v*lean+w*dx*s,y+h*v*(1+tilt),z+d*dz*s)
      b.c.push(col.r,col.g,col.b)
      const face=a+.44*sin(3*j+x)+.11*sin(i+j)
      b.n.push(sin(face),i===strata.length-1 ? 1.65 : i>=4 ? .42 : i===2 ? -.3 : .04,cos(face))
      b.f.push(0)
      const k=start+j*strata.length+i, m=start+(j+1)%n*strata.length+i
      if(i) b.i.push(k-1,m-1,k,k,m-1,m)
      if(i===strata.length-1 && j>0 && j<n-1)b.i.push(start+i,k,m)
    }
  }
}

// Leaning umbrella pines and clumps of wind-clipped scrub.
function pine(b,rand,x,y,z,h,red=false) {
  const start=b.f.length
  const bark='453047', foliage=red?['a73a46','d84a37','f67b39']:['12465a','277066','7b9945']
  const drift=.22*cos(3*x)
  const joint=[x+(.13+drift)*h,y+.58*h,z]
  b.line(bark,[x,y-.16*h,z],joint,.065*h,.038*h,4)
  for(let i=0;i<3;i++) {
    const vx=x+h*([.45,-.11,.26][i]+drift), vy=y+h*(.54+.165*i), vz=z+h*.21*sin(i*2.34)
    b.line(bark,joint,[vx,vy,vz],.033*h,.017*h,3)
    // One indexed canopy per bough, with the warm top and deep undersides
    // carried in vertex colours.
    const n=6, m=b.f.length
    for(let j=0;j<n;j++) {
      const a=2*pi*j/n+i, dx=sin(a), dz=cos(a), w=h*(.32+.18*rand())
      const lift=h*(.074*sin(a+i)+.028*cos(x+j))
      b.p.push(vx+dx*w,vy+lift-.042*h,vz+dz*w*.81,vx+dx*w*.72,vy+lift+.14*h,vz+dz*w*.64)
      b.n.push(dx,-.3,dz,dx*.5,1,dz*.5)
      b.c.push(...rgb(foliage[j%2]).toArray(),...rgb(foliage[2]).toArray())
      b.f.push(0,.035)
      const k=m+j*2, l=m+(j+1)%n*2
      b.i.push(k,l,k+1,l,k+1,l+1)
      if(j>0&&j<n-1)b.i.push(m,k,l,m+1,k+1,l+1)
    }
    b.petal(foliage[2],vx+h*.08,vy+.115*h,vz,h*.33,h*.139,h*.296,[.08,i,-.11])
    b.petal(foliage[1],vx+h*.24,vy+.04*h,vz+h*.17,h*.27,h*.132,h*.196,[.11,-.3,.19])
  }
  b.pines.push([start,b.f.length])
}

function headlands(scene,reefs) {
  const b=new Brush(), rand=rng(83172)
  b.pines=[]
  function stack(x,z,w,h,lean,trees=0,y=0) {
    bluff(b,rand,x,y,z,w,h,w*.74,lean)
    if(!y)reefs.push([x,z,w])
    for(let i=0;i<3;i++) {
      const a=2.4*i+x, k=(.27+.36*rand())*w
      const sx=x+w*sin(a),sz=z+w*.8*cos(a)
      bluff(b,rand,sx,y,sz,k,(.15+.49*rand())*h,k*.78,lean*.46,true)
      if(!y)reefs.push([sx,sz,k])
    }
    for(let i=0;i<Math.min(trees,3);i++)
      pine(b,rand,x+lean+w*(.34*i-.23),y+h*.946,z+w*(.4*rand()-.2),
        (.41+.23*rand())*w*(1-.11*i),i===1&&sin(z)<.58)
  }
  // An eroded sea arch north of the crossing. The inverted curve of
  // the soffit leaves a window onto the more distant blue ranges.
  const span=(u,v)=>[259+13*u+.64*v,13.9-7.53*u*u+v,58+7*u]
  stack(247,51,6.8,22,1.2,3)
  stack(272,65,5.7,13,-1.4,2)
  for(let i=0;i<15;i++) {
    const u=i/7-1
    b.rock('563e65',...span(u,-1.02),2.65,2.16,3.07,[.08,-.48,-u*.71])
    b.rock(i%3?'ac6866':'c98067',...span(u,.18),2.92,2.55,3.28,[.07,-.48,-u*.54])
    b.rock(i%3?'6d873f':'969f42',...span(u,2.24),2.77,.79,2.35,[.08,-.48,-u*.63])
  }
  pine(b,rand,...span(-.24,2.65),3.84,true)
  for(const args of [[235,47,3,12,.8],[238,40,5,19,2,1],[283,64,3,7,-.8],
    [176,52,7,14,-1,2],[168,61,3,7,1],[195,57,2,9,-1],
    [220,-49,13,27,5,4],[164,-27,8,20,1,3],[327,-45,12,32,6,3],
    [406,145,12,28,-3,3],[358,164,14,16,1,2],[354,192,10,28,-3,3],
    [222,247,8,21,1,3],[-185,220,21,23,4,4],[-153,257,12,17,-1,2],
    [-91,16,17,21,1,2],[-155,-70,23,28,4,2],[-62,-295,13,18,2,2]])
    stack(...args)
  // Set the nearest stacks away from the two sailing lines and landings.
  for(const args of [[168,125,3.5,4.8,-.6,2],[174,89,4.1,7.2,-.78,2],
    [159,166,2.5,4,.6,2],[177,193,4,4.3,-.79,2],[209,176,3.4,3.9,.72,1],
    [208,132,3.6,2.1,-.73,1],[223,117,4.6,3.5,.45,2]])
    stack(...args)
  // Break the long sheer face behind Terrace Landing into shelves.
  for(const [x,z,h] of [[152,158,11],[153,147,7],[155,133,11],[157,123,9],[158,115,5],
    [157,98,11],[153,91,7],[151,84,10]]) {
    stack(x,z,3.4,h,-1.3,2,.58)
    for(let i=0;i<5;i++) {
      const a=x+1+rand()*3,d=z+rand()*8-4
      b.rock(i%3?'705160':'81635f',a,.68,d,1.1+rand(),.83+1.9*rand(),1.22,[.11,i,.26])
      if(i%2===0)pine(b,rand,a,1.48,d,2+rand()*2.5,i===2)
    }
  }
  // Back the landing with a descending line of scrub. The gap is aligned
  // with the inland footpath.
  for(let i=0;i<21;i++) {
    const z=105+sin(2.4*i)*3+i*1.93-22, x=147+6*cos(.14*(z-106))-rand()*3
    if(Math.abs(z-106)<4.5)continue
    const y=heightAt(x,z)
    if(y>7)pine(b,rand,x,y,z,2.3+rand()*2.8,i%6===0)
  }
  // Batch all ledges and trees. The shader normalises the directions, so
  // one signed byte per component is enough, including the sloped rims.
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(b.n,v=>Math.round(v*75)),3,true))
  g.setAttribute('color',new T.BufferAttribute(Uint8ClampedArray.from(b.c,v=>v*255),3,true))
  g.setAttribute('flutter',new T.BufferAttribute(Uint8Array.from(b.f,v=>Math.round(v*255)),1,true))
  g.setIndex(b.i)
  scene.add(screenTrees(new T.Mesh(g,paint),b.pines))
}

// A single transparent sheet under the boat wash, above the flat ocean.
// Only submit tiles near water. Distances follow the actual coast and its
// islands, with sand and granite receiving different widths of whitewater.
function surf(scene,reefs) {
  const n=384, left=-304, top=-338
  const data=new Uint8Array(n*n*2)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++) {
    const x=left+i*2,z=top+j*2,depth=-heightAt(x,z)
    data[k++]=Math.round(255*Math.min(1,shoreAt(x,z)/56))
    data[k++]=Math.round(255*Math.max(0,Math.min(1,depth/3)))
  }
  // Stamp the footprints of the new crags into the same coastal field.
  for(const [x,z,r] of reefs) {
    const cx=(x-left)/2, cz=(z-top)/2, reach=Math.ceil(.5*r+9)
    for(let j=Math.floor(cz)-reach;j<=cz+reach;j++)for(let i=Math.floor(cx)-reach;i<=cx+reach;i++) {
      if(i<0||i>=n||j<0||j>=n)continue
      const k=(i+j*n)*2, d=Math.max(0,2*Math.hypot(i-cx,(j-cz)*1.27)-r)
      if(d<16) data[k]=Math.min(data[k],Math.round(255/56*(d+.36*Math.max(0,d-4)**2)))
    }
  }
  const coast=new T.DataTexture(data,n,n,T.RGFormat)
  coast.minFilter=coast.magFilter=T.LinearFilter
  coast.needsUpdate=true
  const p=[],uv=[],ids=[], stride=n/8+1
  for(let j=0;j<=n;j+=8) for(let i=0;i<=n;i+=8) {
    const x=left+2*i,z=top+2*j
    const k=p.length/3
    p.push(x,.008,z)
    uv.push((i+.5)/n,(j+.5)/n)
    if(!i||!j)continue
    const mid=((j-4)*n+i-4)*2
    if(data[mid]>246 && data[mid+8]>246 && data[mid-8]>246 &&
        data[mid+8*n]>246 && data[mid-8*n]>246) continue
    ids.push(k,k-stride,k-stride-1,k,k-stride-1,k-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ids)
  const foam=new T.Mesh(g,new T.ShaderMaterial({
    side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
    uniforms:{pigment:U.pigment,clock:U.clock,phase:U.phase,coast:{value:coast}},
    vertexShader:`varying vec2 p,st;
      void main(){p=position.xz;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D coast,pigment;
      uniform float clock,phase;
      varying vec2 p,st;
      void main(){
        vec2 bank=texture2D(coast,st).rg;
        float d=bank.x*56.;
        float t=clock*.19;
        vec2 uv=p*vec2(.054,.129);
        float stroke=texture2D(pigment,uv+vec2(t*.26,-.1*t)).r;
        float wash=texture2D(pigment,uv*.27+vec2(-t*.042,.08*t)).r;
        float drift=texture2D(pigment,p*.008).r;
        float broken=stroke+wash-1.;
        float ripple=d+.82*broken+2.1*(drift-.5);
        float swell=fract(t+.17*ripple);
        float line=1.-smoothstep(.008,.135,abs(swell-.5));
        float ruffle=.77+.68*sin(t*6.28+4.*drift);
        float breakwater=1.-smoothstep(.34,2.3+.57*ruffle-.76*bank.y,ripple);
        float surf=breakwater*(.83+broken*2.7)+line*(1.-smoothstep(2.,12.,d))*(.67+2.6*broken);
        float crest=smoothstep(.16,.43,broken);
        float gleam=smoothstep(.26,.42,stroke-.52+.56*(drift-.5));
        float bright=clamp(surf+.55*crest+.76*gleam,0.,1.);
        float wet=smoothstep(2.,27.,d+7.*drift+6.*bank.y+broken*4.);
        vec3 lagoon=mix(vec3(.42,.93,.81),vec3(.018,.46,.66),wet);
        lagoon+=vec3(.08,.28,.22)*broken;
        vec3 white=vec3(.98,.988,.93);
        float late=smoothstep(.64,1.,phase);
        vec3 tint=mix(lagoon,white,bright);
        tint=mix(tint,tint*vec3(.61,.48,.78)+vec3(.1,.036,.1),late);
        float alpha=min(1.,.48+.46*bright+.16*breakwater);
        gl_FragColor=vec4(tint,alpha*(1.-smoothstep(24.,41.,d)));
      }`
  }))
  foam.renderOrder=-1
  scene.add(foam)
}

export function vista(scene) {
  const reefs=[]
  ranges(scene)
  headlands(scene,reefs)
  surf(scene,reefs)
}
