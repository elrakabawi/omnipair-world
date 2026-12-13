import {walker,clearView,ditherMask} from './sightline.js'
import * as T from 'three'
import { U, rgb } from './atelier.js'
import { heightAt } from './land.js'

// Collected during the synchronous shore build, consumed once after the shadow bake.
const pending = []
const step = Math.PI / 4
const brass = 'df903e', gilt = 'ffce72', bronze = '703d35', ink = '30243c'
const enamel = '105164', patina = '268583'
const panes = [[-.255,.153],[-.166,.201],[-.045,.218],[.123,.205],[.246,.159]]

export function lantern(b,x,y,z,s=1) {
  pending.push({x,y,z,s})
  // Turn the metalwork in open bands. Alternate high corners curl the eaves.
  function turn(profile) {
    for(let i=1;i<profile.length;i++) {
      const [h,r,,curl=0] = profile[i-1]
      const [top,radius,color,lift=0] = profile[i]
      const c = rgb(color), base = b.f.length
      for(let j=0;j<8;j++) {
        const a = j*step, dx=Math.sin(a), dz=Math.cos(a)
        const low = h + (j%2)*curl, high = top + (j%2)*lift
        const len = Math.hypot(high-low,r-radius)
        const k=(high-low)/len
        const stroke = 1+.08*Math.sin(j*11+i*4)
        for(const [v,w] of [[low,r],[high,radius]]) {
          b.p.push(x+s*w*dx,y+s*v,z+s*w*dz)
          b.n.push(dx*k,(r-radius)/len,dz*k)
          b.c.push(c.r*stroke,c.g*stroke,c.b*stroke)
          b.f.push(0)
        }
        const m=base+2*j,n=base+2*((j+1)%8)
        b.i.push(m,n,m+1,n,n+1,m+1)
      }
    }
  }
  turn([[-2.1,.097],[-1.39,.086,'583040'],[-1.35,.104,brass],[-1.29,.1,enamel],
    [-1.27,.072,gilt],[-.65,.062,'753f3c'],[-.62,.087,brass],[-.52,.09,enamel],
    [-.49,.096,gilt],[-.46,.073,bronze],[-.42,.102,brass],[-.375,.144,ink],
    [-.322,.221,enamel],[-.302,.237,brass],[-.277,.237,gilt],[-.252,.173,bronze],
    [-.242,.172,gilt],[-.241,0,bronze]])
  turn([[.23,0],[.231,.158,bronze],[.248,.206,brass],[.272,.21,ink],[.282,.322,bronze,.044],
    [.305,.332,gilt,.044],[.338,.246,patina,.012],[.404,.139,enamel],
    [.486,.084,'143349'],[.496,.102,brass],[.519,.098,gilt],[.535,.042,bronze],
    [.552,.04,brass],[.592,.075,gilt],[.695,0,brass]])
  for(let j=0;j<8;j++){
    const a=j*step,dx=Math.sin(a),dz=Math.cos(a)
    const point=(h,r)=>[x+dx*r*s,y+h*s,z+dz*r*s]
    // One continuous folded strip per rib, sharing vertices along the curve.
    const base=b.f.length, c=rgb(ink)
    for(const [i,[h,r]] of panes.entries()){
      for(const k of [-1,0,1]){
        const u=a+k*1.25
        b.p.push(x+s*((r+.003)*dx+.016*Math.sin(u)),y+h*s,
          z+s*((r+.003)*dz+.016*Math.cos(u)))
        b.n.push(Math.sin(u),0,Math.cos(u))
        b.c.push(c.r,c.g,c.b)
        b.f.push(0)
        const m=base+3*i+k+1
        if(i && k<1)b.i.push(m-3,m-2,m,m-2,m+1,m)
      }
    }
    b.petal(brass,...point(-.166,.21),.033*s,.064*s,.025*s,[0,a,0])
    if(j%2){
      b.line(brass,point(.358,.327),point(.393,.159),.009*s,.006*s,4)
      b.petal(gilt,...point(.349,.329),.027*s,.049*s,.027*s)
    }
  }
}

// Match the two-metre terrain triangles, including the ground mesh's vertical offset.
function ground(x,z){
  const a=2*Math.floor(x/2), c=2*Math.floor(z/2), u=(x-a)/2, v=(z-c)/2
  return (u+v<1 ? heightAt(a,c)*(1-u-v)+heightAt(a+2,c)*u+heightAt(a,c+2)*v
    : heightAt(a+2,c+2)*(u+v-1)+heightAt(a+2,c)*(1-v)+heightAt(a,c+2)*(1-u))-.025
}

function batch(){
  const positions=[], data=[], indices=[]
  return {
    vertex(x,y,z,u,v,seed,size=0){
      positions.push(x,y,z)
      data.push(u,v,seed,size)
    },
    grid(w,h){
      const start=positions.length/3
      for(let i=0;i<h;i++)for(let j=0;j<w;j++){
        const k=start+i*(w+1)+j
        indices.push(k,k+1,k+w+1,k+1,k+w+2,k+w+1)
      }
    },
    mesh(scene,name,material){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      g.setAttribute('lamp',new T.Float32BufferAttribute(data,4))
      g.setIndex(indices)
      const m=new T.Mesh(g,material)
      m.name=name
      scene.add(m)
    }
  }
}

const vertex = `
  attribute vec4 lamp;
  ${clearView}
  varying float visibility;
  varying float halo;
  uniform float flameTime, intensity;
  varying vec2 q;
  varying float power, fade;
  void main(){
    visibility=visibilityAt(position);
    q=lamp.xy;
    halo=step(.001,lamp.w);
    float t=flameTime+lamp.z;
    power=intensity*(1.+.034*sin(4.1*t)+.017*sin(9.7*t));
    vec4 p=modelViewMatrix*vec4(position,1.);
    fade=1.-smoothstep(32.,70.,length(p.xyz));
    if(lamp.w>0.){
      // Place the veil just in front of the glass so the frame still occludes the core.
      p.xyz+=normalize(-p.xyz)*.227*lamp.w;
      p.xy+=q*lamp.w*1.18;
      fade*=smoothstep(.4,1.8,length(p.xyz));
    }
    gl_Position=projectionMatrix*p;
  }`

export function lightAtmosphere(scene){
  const glass=batch(), glow=batch()
  for(const {x,y,z,s} of pending.splice(0)){
    const seed=x*3.17+z*.74
    glass.grid(8,panes.length-1)
    for(const [h,r] of panes)for(let j=0;j<=8;j++)
      glass.vertex(x+s*r*Math.sin(j*step),y+s*h,z+s*r*Math.cos(j*step),j,h*4,seed)
    glow.grid(1,1)
    for(const v of [-1,1])for(const u of [-1,1])glow.vertex(x,y,z,u,v,seed,s)
    glow.grid(8,8)
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const a=x+j*.52*s,c=z+i*.52*s
      glow.vertex(a,ground(a,c),c,j/4,i/4,seed)
    }
  }
  const uniforms={walker,flameTime:{value:0},intensity:{value:.72},pigment:U.pigment}
  glass.mesh(scene,'Amber cut glass',new T.ShaderMaterial({
    uniforms, vertexShader:vertex,
    fragmentShader:`
      varying vec2 q;
      varying float visibility;
      varying float power,fade;
      uniform sampler2D pigment;
      void main(){
        ${ditherMask}
        float u=fract(q.x), h=q.y;
        float stroke=texture2D(pigment,q*vec2(.049,.12)).r-.5;
        float edge=abs(u-.5)*2.;
        float core=max(0.,1.-abs(h+.13)*.92-.35*edge*edge+.18*stroke);
        vec3 c=mix(vec3(.43,.14,.115),vec3(.98,.55,.19),smoothstep(0.,.6,core));
        c=mix(c,vec3(1.,.89,.52),core*core);
        c*=.83+.11*sin(floor(q.x)*2.37)+.2*stroke;
        c+=power*vec3(.61,.36,.14)*(.33+core);
        float glint=1.-smoothstep(.012,.055,abs(u-.19-.055*h));
        c+=vec3(.29,.28,.23)*glint*smoothstep(-.3,.6,h);
        gl_FragColor=vec4(mix(vec3(.76,.56,.4),c,.65+.35*fade),1.);
      }`
  }))
  glow.mesh(scene,'Lantern haze and light pools',new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:vertex,
    fragmentShader:`
      varying vec2 q;
      varying float visibility;
      varying float power,fade,halo;
      void main(){
        float d=dot(q,q);
        float f=max(0.,1.-d);
        float amount=mix(.32*f*f*f,.38*f*f/(1.+12.*d),halo);
        gl_FragColor=vec4(vec3(1.,.49,.115),amount*power*fade*visibility);
      }`
  }))
  return function update(time,phase=0){
    uniforms.flameTime.value=time*U.breeze.value
    const night=T.MathUtils.smoothstep(Math.abs(phase-.5),.14,.5)
    uniforms.intensity.value=.025+night*(phase<.5?.695:.975)
  }
}
