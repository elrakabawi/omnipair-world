import {screenTrees} from './tree-view.js'
import {equinox} from './equinox.js'
import {highlands} from './highlands.js'
import {tideMill} from './waterworks.js'
import {walker,veil} from './sightline.js'
import {vista} from './vista.js'
import {sundial,returned} from './sundial.js'
import {lantern as light, lightAtmosphere} from './lantern.js'
import * as T from 'three'
import {Brush,V,U,paint,paintSheet,shadePlate,r,pick,rgb,pi,sin,cos} from './atelier.js'
import {heightAt as H,wayX as X} from './land.js'
import {noise} from '../world/noise.js'
import {garden,terrain,pine,shoreSolids} from './meadow.js'
import {isleGarden} from './isle-garden.js'
export {shoreSolids}
const gold='ffbc55',cream='fff3ca',ink='352746',wood='704044',tile='176385',glow=rgb('ffb332').multiplyScalar(1.5)
function horizon(scene){
const dome=new T.Mesh(new T.SphereGeometry(3200,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,
vertexShader:`varying vec3 pos; void main(){pos=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
fragmentShader:`uniform sampler2D pigment;uniform vec3 sun;uniform float clock,breeze,phase,returned;varying vec3 pos;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.7,519.31)))*42758.17);}
// Wrap each lattice octave over a whole longitude. Both endpoints share
// corner samples, so a dusk cloud stays continuous across the south meridian.
float cloudNoise(vec2 p,float period){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  vec2 a=vec2(mod(i.x,period),i.y),b=vec2(mod(i.x+1.,period),i.y);
  return mix(mix(hash(a),hash(b),f.x),mix(hash(a+vec2(0,1)),hash(b+vec2(0,1)),f.x),f.y);
}
void main(){
 vec3 v=normalize(pos),s=sun;float h=v.y,d=length(s-v);
 float theta=atan(v.x,-v.z);
 vec2 uv=vec2(theta*(5./6.28318530718),h*1.5);
 float b=textureLod(pigment,uv*vec2(1.2,2.4),0.).x-.5;
 vec3 sky=mix(vec3(1.,.63,.36),vec3(.97,.52,.46),smoothstep(.01,.19,h));
 sky=mix(sky,vec3(.135,.355,.67),smoothstep(.07,.435,h+b*.06));
 float noon=sin(3.14159*phase),late=smoothstep(.63,1.,phase);
 vec3 blue=mix(vec3(.78,.921,.992),vec3(.084,.37,.78),smoothstep(.015,.55,h+b*.047));
 sky=mix(sky,blue,smoothstep(.04,.41,phase)*(1.-smoothstep(.53,.77,phase)));
 vec3 evening=mix(vec3(1.18,.43,.23),vec3(.41,.21,.52),smoothstep(-.014,.149,h+.032*b));
 evening=mix(evening,vec3(.043,.064,.236),smoothstep(.09,.39,h));
 sky=mix(sky,evening,late);
 vec2 q=uv*vec2(4.,6.)+vec2(clock*.013*breeze,0.);
 float m=cloudNoise(q,20.)*.55+.3*cloudNoise(q*2.5,50.)+.15*cloudNoise(q*6.,120.)+b*.097;
 float f=smoothstep(.49,.56,m)*smoothstep(-.03,.13,h);
 vec3 clouds=mix(vec3(1.,.76,.52),vec3(.64,.42,.61),smoothstep(.5,.64,m));
 clouds=mix(clouds,mix(vec3(1.,.98,.922),vec3(.57,.72,.9),smoothstep(.52,.72,m)),noon);
 clouds=mix(clouds,mix(vec3(1.,.39,.24),vec3(.21,.128,.34),smoothstep(.47,.66,m)),late);
 sky=mix(sky,clouds,f*.87);
 vec2 stars=uv*183.;stars.x=mod(stars.x,915.);
 sky+=late*smoothstep(.08,.31,h)*step(.989,hash(floor(stars)))*(1.-smoothstep(.06,.25,length(fract(stars)-.5)));

 sky+=vec3(.52,.27,.055)*exp(-d*4.)*(1.-.65*noon)+vec3(.42,.41,.17)*exp(-d*13.);
 sky+=vec3(1.,1.,.93)*(1.-smoothstep(.042,.044,d));
 if(returned>.001&&h>0.){
   float trail=sin(theta*6.+clock*.15*breeze);
   float arc=h-.257-.055*trail-.032*sin(theta*13.-clock*.19*breeze)-b*.064;
   float veil=exp(-abs(arc)*14.)*(.52+.48*cloudNoise(vec2(uv.x*110.,clock*.06*breeze),550.));
   vec3 ribbon=mix(vec3(.88,.32,.138),vec3(.02,.77,.769),.5+.5*trail);
   sky+=returned*ribbon*veil*.64;
 }
 gl_FragColor=vec4(sky+b*.056,1.);}`}))
dome.frustumCulled=false;dome.renderOrder=-20;scene.add(dome)
const sea=new T.Mesh(new T.PlaneGeometry(3400,3400),new T.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`varying vec3 p;uniform vec3 sun;uniform sampler2D pigment;uniform float clock,breeze,phase;
void main(){vec3 v=p-cameraPosition;float d=length(v);vec2 uv=p.xz*vec2(.03,.144);float t=clock*breeze*.025;
float a=texture2D(pigment,uv+vec2(t,t)).r;float b=texture2D(pigment,uv*.33-vec2(t*.56,t)).r;
vec3 sea=mix(vec3(.012,.73,.71),vec3(.055,.24,.6),smoothstep(42.,193.,d+21.*b));
sea+=.21*(a+b-1.);sea+=vec3(.6,.55,.41)*smoothstep(.61,.82,a*.55+b*.45);
float g=length(normalize(v.xz)-normalize(sun.xz));
float late=smoothstep(.64,1.,phase);
sea=mix(sea,sea*vec3(.59,.3,.75)+vec3(.131,.06,.1),late);
sea+=vec3(1.,.67,.18)*exp(-g*9.)*(.27+smoothstep(.49,.64,b)*1.45);
sea=mix(sea,mix(vec3(.96,.68,.62),vec3(.45,.22,.50),late),smoothstep(100.,700.,d));gl_FragColor=vec4(sea,1.);}`}))
sea.rotation.x=-pi/2;scene.add(sea)
}
function trail(scene){
 const road=new Brush()
 for(let i=0;i<1750;i++){
 const z=318-i*.08,x=X(z)+sin(z*.32)*.64+(r()-.5)*2.65
 road.rock(pick(['cd975f','f2c987','c48a61','ddb278']),x,H(x,z)+.006,z,.21+.52*r(),.037+r()*.053,.12+.25*r(),[0,r()*.6-.3,0])
 }
 road.mesh(scene)
}
function tower(b,x,y,z,k,wind,scene,updates){
 if(x>0)shoreSolids.push({x,y:y+3*k,z,hx:1.97*k,hy:5*k,hz:1.97*k,yaw:0})
 const post=(c,v,a,d,h,n=14)=>b.post(c,x,y+v*k,z,a*k,d*k,h*k,n)
 post('e6a979',3.6,1.7,2.53,8.6);post('695269',.31,2.56,2.69,1.3)
 for(let i=0;i<14;i++){
 let t=i*pi/7,A=sin(t),B=cos(t)
 for(let j=0;j<2;j++){
 const d=2.36-j*.254
 b.box(ink,x+d*A*k,y+(2.13+2.61*j)*k,z+d*B*k,.48*k,1.25*k,.16*k,[0,t,0])
 b.box(glow,x+(d+.04)*A*k,y+(2.16+2.61*j)*k,z+(d+.04)*B*k,.28*k,.94*k,.13*k,[0,t,0])
 }
 b.line(wood,[x+A*2.85*k,y+7.7*k,z+B*2.85*k],[x+A*1.86*k,y+6.23*k,z+B*1.86*k],.104*k)
 b.post(wood,x+A*2.7*k,y+8.3*k,z+B*2.7*k,.054*k,.083*k,1.35*k)
 }
 for(const v of [1,3.31,6.21,7.01,7.67,8.95])post(wood,v,v>7.5?2.83:2.58-v*.081,v>7.5?2.83:2.68-v*.081,v===8.95?.09:.24)
 post(glow,8.8,1.54,1.65,2);post(ink,9.91,2.81,3,.28)
 for(let i=0;i<7;i++)post(i%2?tile:'244373',10.23+i*.47,2.35-i*.36,3-i*.394,.75)
 post(gold,13.59,.052,.2,1.72);post(gold,14.55,.03,.18,.38)
 if(!wind)return
 const blades=new Brush()
 for(let j=0;j<4;j++){
 const a=j*pi/2,pt=(v,u)=>[v*cos(a)-u*sin(a),v*sin(a)+u*cos(a),0]
 blades.line(wood,pt(0,0),pt(6.75,0),.17,.072)
 for(let m=0;m<10;m++){
 let d=1.39+m*.55,w=.32+d*.174
 blades.box(m===8?'dd492f':cream,...pt(d,w*.54),.52,w,.07,[0,0,a])
 blades.line(gold,pt(d-.26,0),pt(d-.26,w),.035)
 }
 }
 blades.ball(gold,0,0,0,.58,.58,.49)
 let rotor=blades.mesh(scene,x,y+8.3*k,z+3*k);rotor.scale.setScalar(k)
 updates.push(t=>rotor.rotation.z=t*.21+.31)
}
function festival(b,x,y,z){
 for(let side of [-1,1]){
 const u=x+5.72*side
 b.post(wood,u,y+2.3,z,.099,.18,5.4)
 b.post(gold,u,y+5.14,z,.01,.18,.59)
 for(let h of [1,3.32,4.44,4.84])b.post(gold,u,y+h,z,.155,.16,.12)
 light(b,u,y+2.96,z+.2,.94)
 }
 const point=t=>[x+11.44*(t-.5),y+4.78-3.65*t*(1-t),z]
 for(let j=0;j<21;j++){
 let t=j/21,[a,h]=point(t)
 b.line('603348',point(t),point(t+1/21),.024)
 if(j>0)b.shape(new T.ConeGeometry(.195,.65+(j%3)*.12,4),[gold,'008a97','fb493b',cream][j%4],a,h-.33,z,1,1,.18,[0,0,pi-.18],.13)
 }
}
export function shore(scene,renderer){
 U.returned=returned;paintSheet();horizon(scene)
 const staticWorld=new T.Scene(),updates=[]
 terrain(staticWorld)
 const groundTiles=staticWorld.children.slice()
 trail(staticWorld)
 const b=new Brush()
 for(const [dx,z,k,red] of [[6.35,295,1.19,true],[-5.6,304,.89,false],[-6.4,280,.66,true],[10,276,1.14,false],[7,263,1.42,true],[-9.3,253,1.08,false],[12,240,1.06,true],[16,245,1.58,false],[6,223,1.47,false],[-7,213,.86,true],[9,196,1,true],[-9.4,184,1.29,false]])pine(b,X(z)+dx,z,k,red)
 const pineEnd=b.f.length
 const avenue=new Brush()
 for(let i=0;i<14;i++){
 let z=297-4.64*i,x=X(z)+(i%2?1:-1)*((z<254?8.36:(i===2||i===8?5.2:2.85))+.57*r());light(avenue,x,H(x,z)+1.55,z,.92)
 }
 festival(avenue,X(289),H(X(289),289),289)
 festival(avenue,X(262),H(X(262),262),262)
 tower(b,X(268)+14,H(X(268)+14,268),268,1.45,true,scene,updates)
 for(const [x,z,k] of [[-15,189,1.37],[-106,214,.76],[-38,108,.81]]){
 const y=x<0?11+9*k:H(x,z)
 if(x<0){for(let j=0;j<28;j++){
 let a=r()*pi*2,m=2+r()*8
 b.post(pick(['534069','745576','986477','b37c79']),x+m*sin(a),y*.36,z+m*cos(a),r()*2+1.1,5,y*(1.2-.046*m),7)
 }
 b.post('684459',x,y*.44,z,5.3,10,y*1.12)
 b.post('748239',x,y-.41,z,5.52,6.42,1.1)
 for(let h=0;h<42;h++){
 let a=h*2.4,m=7+2.7*r(),hh=r()*y*.73
 b.rock(pick(['765363','664668','986555']),x+sin(a)*m,hh,z+cos(a)*m,2.16,2+r()*3,1.93,[0,a,.12])
 }
 for(let n=0;n<21;n++){
 const dx=cos(n*2.4)*(4+r()*2),dz=sin(n*2.4)*(4+r()*2)
 b.rock(pick(['236653','427346','95913e']),x+dx,y-.4,z+dz,1.42,1.8*r()+.5,1.68)
 b.rock('517951',x+dx*1.48,y*.82,z+dz*1.48,1.6,1.65*r(),2)
 }
 for(let j=0;j<23;j++){
 let a=j*pi/12
 b.rock('a9e0dc',x+sin(a)*14,.11,z+cos(a)*14,2+r()*2,.22,.51,[0,a,0])
 }}
 tower(b,x,y,z,k,false,scene,updates)
 }
 const forestStart=b.f.length
 for(let i=0;i<38;i++){
 const z=122+r()*93,x=X(z)+r()*40+8,y=H(x,z)
 if(y<4)continue
 let k=1+r()*1.5
 b.line('60444e',[x,y-.3,z],[x,y+4*k,z],.52,.18)
 for(let j=0;j<8;j++)b.rock(pick(['275264','356553','707a40','a48c46']),x+cos(j*2.4)*k,y+(3+j*.34)*k,z+sin(j*2.4)*k,1.9*k,1.24*k,1.67*k)
 }
 const forestEnd=b.f.length
 vista(scene)
 for(let i=0;i<360;i++){
 let z=311-r()*139,x=X(z)+pick([-1,1])*(3.22+13*r()),y=H(x,z),k=.14+r()**3*1.4
 if(y<4||Math.abs(x-X(z))<6)continue
 // Keep the old seeded colour and orientation sequence, but scatter only
 // small stones where the new paths cross the opening meadow.
 if((x>34&&Math.abs(z-300)<3.8)||(x<33&&Math.abs(z-277)<3.6))k*=.13
 b.rock(pick(['785768','a47866','72616d']),x,y,z,k,k*.78,k*.8,[0,r()*6,.26])
 }
 screenTrees(b.mesh(staticWorld),[[0,pineEnd],[forestStart,forestEnd]])
 veil(avenue,staticWorld)
 shadePlate(renderer,staticWorld);scene.add(...staticWorld.children.slice())
 const updateOrchard=isleGarden(scene,renderer,groundTiles,shoreSolids)
 const updateTrails=highlands(scene,shoreSolids),updateMill=tideMill(scene,shoreSolids)
 const updateFork=equinox(scene,shoreSolids)
 const updateDial=sundial(scene)
 const updateLights=lightAtmosphere(scene)
 const wild=new T.Group();garden(wild);scene.add(wild)
 const flock=[]
 for(let i=0;i<8;i++){
 const bird=new Brush()
 for(const s of [-1,1]){
 bird.line('473349',[0,0,0],[s*.5,.22,0],.051,.079)
 bird.line('473349',[s*.5,.22,0],[s*1.18,.08,-.12],.09,.006)
 }
 const m=bird.mesh(scene);flock.push(m)
 }
 const motes=new Brush()
 for(let j=0;j<162;j++)motes.petal(j%4?'ffbe54':'ff6843',r()*24-12,r()*7,15-r()*55,.027,.011,.023,[0,r()*6,r()*3],.42)
 const dust=motes.mesh(scene,X(290),H(X(290),290),290)
 return (time,feet,shared,chapter,stake,lit)=>{
 walker.value.copy(feet)
 const phase=U.phase.value=shared.uJourneyPhase.value
 U.sun.value.set(-.633+.31*sin(phase*pi),.123+1.26*sin(phase*pi)-.1*phase,-1).normalize()
 shared.uSunDir.value.copy(U.sun.value)
 const t=time*U.breeze.value;U.clock.value=t;updateLights(time,phase)
 for(const f of updates)f(t)
 updateDial(time,feet,chapter,lit);updateFork(feet,time,U.breeze.value,stake);updateTrails(feet);updateMill(feet,time,U.breeze.value)
 updateOrchard(feet)
 flock.forEach((m,i)=>{
 let a=.07*t+i*.146
 m.position.set(-8+15*sin(a)+i*1.41,34+2.04*cos(a*4)+i*.24+sin(i*91)*1.14,235+10*cos(a)+i*.82)
 m.scale.y=.82+.65*sin(3.4*t+i*3.22);m.rotation.z=.16*sin(.6*t+i)
 })
 dust.position.x=31+sin(t*.41)*3;dust.position.y=H(31,290)+sin(t*.68)
 for(const m of wild.children)m.visible=Math.abs(304-m.userData.range*10-feet.z)<49&&Math.abs(feet.x-32)<63
 }
}
