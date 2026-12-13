import {nearScenery,crossesCamera} from './sightline.js'
import * as T from 'three'
import {Brush,U,rgb,pi,sin,cos} from './atelier.js'
const gilt='ffb543',dark='27254c',copper='9d5966',pearl='fff3cb'
const gleam=rgb('35eeff').multiplyScalar(1.42),honey=rgb('ff972a').multiplyScalar(1.62)
let field
export function aura(parent,x,y,z,tint,size){
 if(!field && typeof document!=='undefined'){
 const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#fffffff9');g.addColorStop(.18,'#ffffff99');g.addColorStop(.48,'#ffffff39');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 field=new T.CanvasTexture(c)
 }
 const s=new T.Sprite(new T.SpriteMaterial({map:field??null,color:tint,transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false}))
 s.position.set(x,y,z);s.scale.setScalar(size);parent.add(s);return s
}
export function shard(i){
 const root=new T.Group(),b=new Brush(),c=i?honey:gleam
 b.petal(i?'e95925':'0aa8c5',0,0,0,.195,.485,.189)
 b.petal(c,0,.06,.053,.163,.365,.161)
 for(let j=0;j<6;j++){
 const a=j*pi/3
 b.line(gilt,[0,-.53,0],[sin(a)*.223,-.07,cos(a)*.223],.023,.006)
 b.petal(c,.32*sin(a),cos(2*a)*.4,.32*cos(a),.019,.064,.019)
 }
 b.ring(gilt,0,0,0,.341,.011,[1.02,0,.33])
 b.mesh(root);aura(root,0,0,0,c,2.3)
 return root
}
export function wisp(model,ember){
 const b=new Brush()
 b.ball(dark,0,1.38,0,.38,.414,.34)
 b.ring(gilt,0,1.4,.17,.422,.034)
 for(let s of [-1,1]){
 b.petal(pearl,s*.143,1.43,.315,.09,.043,.043,[0,0,s*.46])
 b.line(copper,[s*.244,1.6,0],[s*.437,1.976,-.162],.121,.006)
 for(let i=0;i<6;i++)b.petal(i%2?'9f4ab5':'683976',s*(.39+.067*i),1.36+.065*i,-.1,.127,.37,.089,[.32,0,-s*(1.4-i*.18)],.05)
 }
 for(let i=-2;i<=2;i++)b.petal('53459b',i*.129,.888,0,.121,.46-.062*Math.abs(i),.12,[.22,0,.11*i],.114)
 b.mesh(model)
 const core=new T.Mesh(new T.OctahedronGeometry(.109),ember);core.position.set(0,1.24,.34);model.add(core)
 aura(model,0,1.33,.4,honey,1.17)
}
export function basin(root,i){
 const b=new Brush(),c=i?gleam:honey
 b.post(dark,0,.17,0,.46,.76,.5)
 b.post('357080',0,.468,0,.57,.406,.38)
 b.post(gilt,0,.678,0,.67,.55,.11)
 b.post(c,0,.724,0,.56,.56,.027)
 for(let j=0;j<12;j++){
 const a=j*pi/6;b.petal(j%2?copper:gilt,.6*sin(a),.593,.6*cos(a),.126,.246,.09,[.53,a,0])
 }
 b.mesh(root)
}
export function firstPool(model){
 const b=new Brush()
 for(let j=0;j<3;j++)b.post([dark,copper,'298da2'][j],0,.045+j*.11,0,1.99-j*.23,2.13-j*.23,.17,48)
 for(let j=0;j<24;j++){
 const a=pi*j/12
 b.rock(j%2?dark:'41457c',sin(a)*1.8,.32,cos(a)*1.8,.245,.16,.32,[0,a,0])
 b.petal(gilt,sin(a)*1.81,.468,cos(a)*1.81,.076,.032,.166,[0,a,0])
 }
 b.post('0edada',0,.32,0,1.56,1.56,.041,48)
 b.mesh(model)
 const hoops=[]
 for(let j=0;j<2;j++){
 const c=j?gleam:honey,g=new Brush(),arm=.98+.196*j
 g.ring(c,0,0,0,arm,.028);g.ring(gilt,0,0,0,arm+.072,.013)
 for(let i=0;i<16;i++){
 const a=i*pi/8;g.petal(c,arm*sin(a),arm*cos(a),0,.043,i%4?.098:.249,.046,[0,0,-a])
 }
 hoops.push(g.mesh(model,0,1.83,0))
 }
 const heart=new Brush().petal(gleam,0,0,0,.38,.77,.38).ring(gilt,0,0,0,.56,.043,[1.12,.32,0]).mesh(model,0,1.84,0)
 const halo=aura(model,0,1.87,0,gleam,4.62)
 for(const piece of [...hoops,heart])piece.material=nearScenery
 model.userData.clearGlow=(feet,eye)=>{halo.visible=!crossesCamera(model.position,feet,eye,1.32)}
 model.userData.wake=(t,one,both)=>{
 t*=U.breeze.value
 heart.rotation.y=t;heart.position.y=1.88+.14*sin(t*1.8)
 hoops.forEach((g,i)=>{const active=i?both:one
 g.rotation.set(active?.33*sin(t):1.55,i?.51:-.51,t*(i?-.57:.42))
 g.position.y=active?1.89:.57+i*.1})
 halo.material.opacity=both?.84:one?.49:.24
 }
}
