import * as T from 'three'
import {Brush,U,rgb} from './atelier.js'
import {heightAt} from './land.js'

// A pair of tapered milestones and a woven seal. One stone batch per pass.
// The terrain beneath the two pillars can differ by more than a metre.
export function makePassage(root,x,z,y,last) {
 const b=new Brush(),gold='f0aa51',stone=last?'413766':'445079',colour=last?'dd80ef':'54dbd0'
 for(const side of [-1,1]){
   const i=4.14*side,h=heightAt(x+i,z)-y
   b.post('403044',i,h-.11,0,.61,.87,1.18,8)
   b.post('a2705c',i,h+.42,0,.56,.64,.16,8)
   b.post(stone,i,h+1.67,0,.26,.49,2.53,8)
   for(const [j,k] of [[.65,.491],[.75,.471],[2.54,.32],[2.84,.34],[2.96,.37]])
     b.post(j===2.84?'251e45':gold,i,h+j,0,k,k,.067,8)
   b.line(gold,[i,h+.85,.46],[i,h+2.37,.294],.024,.018)
   b.rock('715077',i,h+3.1,0,.53,.25,.53)
   for(const t of [-1,1]){
     b.line(gold,[i+t*.28,h+3.1,0],[i+t*.39,h+3.55,0],.09,.046)
     b.line(gold,[i+t*.39,h+3.55,0],[i+t*.06,h+4.04,0],.05,.019)
   }
   b.petal(rgb(colour).multiplyScalar(1.77),i,h+3.63,0,.25,.46,.25)
 }
 b.mesh(root)
 const seal=new T.Mesh(new T.PlaneGeometry(8.14,5.2),new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,
   uniforms:{phase:U.clock,breeze:U.breeze,tint:{value:rgb(colour)}},
   vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 q;uniform float phase,breeze;uniform vec3 tint;
     void main(){
       float x=q.x*2.-1.,wave=.064*sin(12.*q.x+phase*breeze);
       float arch=q.y+.13*(1.-x*x)+wave*.29;
       float strands=pow(.5+.5*cos(30.*arch+wave*6.),18.);
       float edges=smoothstep(.77,1.,abs(x));
       float a=(.08+.29*strands+.23*edges)*(1.-smoothstep(.68,.96,arch));
       gl_FragColor=vec4(mix(tint,vec3(1.,.84,.53),edges),a);
     }`
 }))
 seal.position.y=1.61
 root.add(seal)
 const medallion=new Brush()
 medallion.ring(gold,0,0,0,.86,.04)
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   medallion.petal(i%2?colour:'ffe3ac',.86*Math.sin(a),.86*Math.cos(a),0,.053,i%2?.146:.27,.065,[0,0,-a])
 }
 medallion.petal('ffebb1',0,0,0,.19,.48,.14)
 const rune=medallion.mesh(root,0,1.94,.045)
 return {seal,rune}
}
