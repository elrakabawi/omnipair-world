import {contactHeader,contactInk,groundUniforms} from './grounding.js'
import * as T from 'three'
export const V=T.Vector3, pi=Math.PI, {sin,cos}=Math
let seed=3711
export const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
export const pick=a=>a[Math.floor(r()*a.length)]
export const rgb=c=>new T.Color().setStyle('#'+c,T.LinearSRGBColorSpace)
export const U={...groundUniforms,phase:{value:0},clock:{value:0},pigment:{value:null},sun:{value:new V(-.61,.31,-.73).normalize()},lightVP:{value:new T.Matrix4()},depthMap:{value:null},breeze:{value:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1}}
export function paintSheet(){
 const el=document.createElement('canvas'); el.width=el.height=1024
 const ctx=el.getContext('2d');ctx.fillStyle='#888';ctx.fillRect(0,0,1024,1024)
 for(let i=0;i<18500;i++){
 const x=r()*1024,y=r()*1024,l=6+r()**3*90,w=1+r()*13,g=40+r()*165
 ctx.save();ctx.translate(x,y);ctx.rotate(-.37+.24*sin(y*.03)+.22*r())
 ctx.fillStyle='rgba('+g+','+g+','+g+',.64)';ctx.beginPath();ctx.moveTo(-l*.5,w*.33);ctx.lineTo(-l*.45,-w*.45);ctx.lineTo(l*.5,-w*.28);ctx.lineTo(l*.41,w*.4);ctx.fill()
 ctx.fillStyle='#fff3';ctx.fillRect(-l*.42,-w*.36,l*.84,.9);ctx.fillStyle='#14092322';ctx.fillRect(-l*.3,w*.33,l*.72,1);ctx.restore()
 }
 const t=new T.CanvasTexture(el);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;U.pigment.value=t
}
export const paint=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexColors:true,
 vertexShader:`attribute float flutter; uniform float clock,breeze; varying vec3 p,n,c,local;
 void main(){local=position; p=(modelMatrix*vec4(position,1.)).xyz;
 p.x+=flutter*breeze*(sin(p.z*.82+clock*2.1+p.y)*.65+.35*sin(p.x*2.+clock*3.2));
 n=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));c=color;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform sampler2D pigment,depthMap; uniform mat4 lightVP; uniform float phase; uniform vec3 sun; varying vec3 p,n,c,local;
 ${contactHeader}
 void main(){
 vec3 eye=cameraPosition-p;float d=length(eye);
 vec2 q=local.xz+local.y*vec2(.41,1.15);
 float brush=texture2D(pigment,q*.24).r-.5;
 float swath=texture2D(pigment,q*.046).r-.5;
 vec3 N=normalize(n);float L=dot(N,sun);
 vec3 uv=(lightVP*vec4(p,1.)).xyz*.5+.5; float shade=1.;
 if(max(abs(uv.x-.5),abs(uv.y-.5))<.498){
 float bias=.00036+.001*(1.-abs(L));
 shade=0.;for(int j=0;j<4;j++){vec2 o=vec2(float(j/2),mod(float(j),2.))-.5;
 shade+=.25*step(uv.z-bias,texture2D(depthMap,uv.xy+o*.00068).x);}
 }
 float key=smoothstep(-.13,.59,L+brush*.23+swath*.18)*shade;
 float noon=sin(3.14159*phase),late=smoothstep(.66,.99,phase);
 vec3 cold=c*vec3(.51,.55,.79)+vec3(.05,.045,.119);
 vec3 warm=c*vec3(1.18,1.01,.79)+vec3(.087,.045,.03);
 cold+=noon*vec3(.055,.102,.086);
 warm=mix(warm,c*vec3(1.03,1.,.92)+.052,noon);
 warm=mix(warm,c*vec3(1.26,.63,.52)+vec3(.14,.044,.08),late);
 vec3 col=mix(cold,warm,key)*(.87+.13*N.y+.11*max(L,0.)+.27*brush+.3*swath);
 col+=vec3(.43,.25,.08)*pow(1.-abs(dot(N,eye/d)),3.)*key;
 col*=mix(vec3(1.),vec3(.74,.67,.98),late);
 col=mix(col,c,step(1.05,max(c.r,max(c.g,c.b))));
 col=mix(col,mix(mix(vec3(.74,.6,.76),vec3(.56,.77,.95),noon),vec3(.58,.29,.56),late)+vec3(.19,.1,-.11)*max(0.,dot(-eye/d,sun)),1.-exp(-.005*max(0.,d-12.)));
 ${contactInk}
 gl_FragColor=vec4(col,1.);}`})
const sphere=new T.SphereGeometry(1,12,9),cube=new T.BoxGeometry(),gem=new T.IcosahedronGeometry(1,0),leaf=new T.OctahedronGeometry(1)
const cache=new Map()
function cyl(a,b,n){const k=[a,b,n].join();if(!cache.has(k)) cache.set(k,new T.CylinderGeometry(a,b,1,n));return cache.get(k)}
export class Brush{
 constructor(){this.p=[];this.n=[];this.c=[];this.f=[];this.i=[]}
 shape(g,c,x,y,z,w=1,h=1,d=1,rotation=[0,0,0],wind=0){
 const Q=rotation.isQuaternion?rotation:new T.Quaternion().setFromEuler(new T.Euler(...rotation))
 const col=typeof c==='string'?rgb(c):c,v=new V(),{position:P,normal:N}=g.attributes,base=this.f.length
 for(let i=0;i<P.count;i++){
 v.fromBufferAttribute(P,i);let bend=wind*Math.max(0,v.y+.5)
 v.set(v.x*w,v.y*h,v.z*d).applyQuaternion(Q)
 this.p.push(x+v.x,y+v.y,z+v.z);v.fromBufferAttribute(N,i);v.set(v.x/w,v.y/h,v.z/d).normalize().applyQuaternion(Q)
 this.n.push(v.x,v.y,v.z);this.c.push(col.r,col.g,col.b);this.f.push(bend)
 }
 if(g.index)for(const i of g.index.array)this.i.push(base+i)
 else for(let i=0;i<P.count;i++)this.i.push(base+i)
 return this
 }
 ball(...a){return this.shape(sphere,...a)}
 rock(...a){return this.shape(gem,...a)}
 petal(...a){return this.shape(leaf,...a)}
 box(...a){return this.shape(cube,...a)}
 post(c,x,y,z,a,b,h,n=12){return this.shape(cyl(a,b,n),c,x,y,z,1,h,1)}
 line(c,a,b,w,v=w,n=7){let A=new V(...a),B=new V(...b),m=A.clone().lerp(B,.5);return this.shape(cyl(1,v/w,n),c,m.x,m.y,m.z,w,A.distanceTo(B),w,new T.Quaternion().setFromUnitVectors(new V(0,1,0),A.sub(B).normalize()))}
 ring(c,x,y,z,a,b,rot=[0,0,0]){return this.shape(new T.TorusGeometry(a,b,6,40),c,x,y,z,1,1,1,rot)}
 mesh(parent,x=0,y=0,z=0){
 let g=new T.BufferGeometry()
 // Half precision for pigment, unit normals and flutter on large meshes.
 // Keep world coordinates and small articulated pieces at full precision.
 const pack=this.f.length>=4096 && typeof Float16Array==='function'
 g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
 for(const [k,a] of Object.entries({color:this.c,normal:this.n,flutter:this.f})){
   const size=k==='flutter'?1:3
   g.setAttribute(k,pack?new T.BufferAttribute(new Float16Array(a),size):new T.Float32BufferAttribute(a,size))
 }
 g.setIndex(this.i);const m=new T.Mesh(g,paint);m.position.set(x,y,z);parent.add(m);return m
 }
}
export function shadePlate(renderer,scenery){
 const c=new T.OrthographicCamera(-47,47,47,-47,1,190), focus=new V(32,25,276)
 c.position.copy(focus).addScaledVector(U.sun.value,92);c.lookAt(focus);c.updateMatrixWorld()
 U.lightVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
 const resolution=matchMedia("(pointer: coarse)").matches?1024:2048;
 const rt=new T.WebGLRenderTarget(resolution,resolution);rt.depthTexture=new T.DepthTexture(resolution,resolution)
 scenery.overrideMaterial=new T.MeshBasicMaterial({side:T.DoubleSide})
 renderer.setRenderTarget(rt);renderer.clear();renderer.render(scenery,c);renderer.setRenderTarget(null)
 scenery.overrideMaterial=null;U.depthMap.value=rt.depthTexture
}

// Only close foreground foliage and creature shells receive this material.
// Thin paint inside the view cone between the camera and the Wanderer.
// The warning circle and all geometry on the other side stay fully readable.
export const foregroundPaint=new T.ShaderMaterial({
 uniforms:U,side:T.DoubleSide,vertexColors:true,vertexShader:paint.vertexShader,
 fragmentShader:paint.fragmentShader.replace('vec2 q=local',`
 if(d<9.){
   vec3 ray=shadeFoot.xyz+vec3(0.,1.14+shadeFoot.w,0.)-cameraPosition;
   float r=max(.001,dot(ray,ray)),u=-dot(eye,ray)/r;
   if(u>.0 && u<.96){
     vec3 off=eye+ray*u;
     float fade=(1.-smoothstep(.14,.95,dot(off,off)))*(1.-smoothstep(.77,.96,u));
     if(fade*.87>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838)))))discard;
   }
 }
 vec2 q=local`)
})
