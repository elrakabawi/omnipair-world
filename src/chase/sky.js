import * as T from 'three'
import {U,paintSheet,sin,cos,pi,rgb} from '../coast/atelier.js'
import {Palette,TAU} from '../coast/atoll-ink.js'
const white=rgb('fff4b2').multiplyScalar(1.14)
function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
function heavens(scene){
  const m=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{...U,returned:{value:0}},
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:`uniform sampler2D pigment;
    uniform float clock,returned;varying vec3 ray;
    void main(){
      vec3 d=normalize(ray);
      float h=d.y;
      vec2 p=d.xy/max(.28,-d.z);
      float l=length(p-vec2(.41,.19));
      float textureA=texture2D(pigment,p*vec2(.75,1.8)).r-.48;
      float textureB=texture2D(pigment,p*vec2(1.6,9.)+vec2(clock*.016,0.)).r-.5;
      float swath=h+textureA*.06+textureB*.024;
      vec3 c=mix(vec3(1.,.64,.47),vec3(.22,.35,.68),smoothstep(.02,.54,swath));
      c=mix(c,vec3(.43,.46,.68),1.-smoothstep(-.21,.04,h));
      c=mix(c,vec3(.17,.33,.53),1.-smoothstep(-.61,-.08,h));
      c=mix(c,mix(vec3(1.,.87,.62),vec3(.14,.67,.86),smoothstep(-.06,.52,h)),returned);
      float arc=atan(p.y-.19,p.x-.41);
      c+=vec3(.29,.22,.083)*exp(-l*2.3)*(.86+.14*sin(arc*38.));
      c+=vec3(.21,.21,.11)*(1.-smoothstep(.105,.24,l));
      c=mix(c,vec3(1.,.995,.82),1.-smoothstep(.103,.106,l));
      c+=.086*textureA+.045*textureB;
      gl_FragColor=vec4(c,1.);
    }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(390,32,18),m)
  dome.renderOrder=-12;dome.frustumCulled=false;scene.add(dome)
  return m.uniforms.returned
}
function blossom(b,x,y,z,k,r){
  const at=(w,h,d,v)=>[x+w*k,y+h*k,z+d*k,v*k]
  b.reed('402143',[at(0,-.36,0,.58),at(-.51,1.3,0,.31),at(.68,2.89,.4,.23),at(1.79,4.16,0,.11)],5)
  for(let j=0;j<5;j++){
    const a=j*2.4,w=.86+cos(a)*1.88,d=sin(a)*1.83,h=2.74+j*.41
    b.reed('5b2241',[at(.27,2.19,0,.19),at(w*.84,h-.59,d*.81,.14),at(w,h,d,.04)],4)
    const [X,Y,Z]=at(w,h,d,1)
    b.dab('ac2844',X,Y,Z,2.26*k,k,1.52*k,.28,.08)
    for(let l=0;l<8;l++){
      const u=cos(2.4*l)*k,v=sin(2.4*l)*k
      b.dab(l%3?'e54642':'ff915e',X+u*1.53,Y+(.41+.71*r())*k,Z+v,k,.52*k,.84*k,.38,.17,5)
      b.fleck('ffba73',X+u*1.87,Y+1.16*k,Z+v*1.4,k*.73,.24*k,.51*k,l)
    }
  }
}
function shrine(b,x,y,z,k,r){
  const set=(h,rad,c)=>[h,rad,c]
  for(let j=0;j<3;j++){
    const h=y+3.81*j*k,s=k*(1-j*.17)
    b.wheel(x,h,z,[[-.56,2.71,'4b3153'],[.14,2.83,'bc6640'],[.29,1.97,'311e3d'],[1.03,1.88,'a9352b'],[1.17,1.87,'ef9e50'],[2.35,1.89,white],[2.46,2.22,'753847'],[3.3,2.4,'3b2956']],8,{scale:s})
    for(let i=0;i<8;i++)b.reed('883049',[[x+2.26*s*cos(i*pi/4),h,z+2.26*s*sin(i*pi/4),.22*s],[x+2.26*s*cos(i*pi/4),h+3.21*s,z+2.26*s*sin(i*pi/4),.19*s]],5)
    b.wheel(x,h+2.86*s,z,[[0,2.21,'2c2043'],[.16,4.16,'99492f'],[.34,4.22,'fcab48'],[.49,4.17,'12465a'],[1.08,2.47,'24707b'],set(j===2?3.52:2.36,j===2?.15:1.21,'194063')],16,{scale:s,lift:.17})
  }
  b.wheel(x,y+11.73*k,z,[[-.47,.41,'ffcc76'],[.3,.19,'e97b3e'],[.56,.39,white],[2.48,.04,'d6653a']],7,{scale:k})
}
// Low, scalloped masses in the valley. Cross sections carry continuous
// shading into the painted rims, with a sliver of warm underlight.
function cloud(b,x,y,z,w,h,d,high=false){
  const hues=high?['654873','865879','b96e7f','e69172','ffb481','ffd89b']:['514b7c','755c8c','a07aa0','d28390','ffb681','ffdeb2']
  let prev
  for(let n=0;n<=5;n++){
    const a=(n/5-.5)*2.99,r=cos(a),s=sin(a),base=b.f.length
    for(let j=0;j<12;j++){
      const angle=TAU*j/12,u=cos(angle),v=sin(angle),k=r*(1+.15*sin(3*angle+x)+.06*cos(z+5*angle))
      b.v(x+w*(u*k+.069*s),y+h*(s+.23*r*sin(3*angle+y)+.17*u*k),z+d*v*k,
        u*r*.59,s+.42,v*r*.52,hues[n],0,.91+.069*sin(u*8+x))
    }
    if(n)b.join(prev,base,12)
    prev=base
  }
}
function isle(b,x,y,z,k,r,tower){
  // The roots of suspended gardens split into strata and spill into the cloud sea.
  const rings=[[-2.3,.09,'322642'],[-1.49,.48,'4c3866'],[-.8,.76,'6a4668'],[-.44,.95,'97585e'],[-.12,.99,'253751'],[0,.96,'447a61'],[.06,.73,'a3ad57'],[.13,.02,'7a9756']]
  let prev
  for(const [h,w,c] of rings){
    const n=b.f.length
    for(let j=0;j<19;j++){
      const a=TAU*j/19,d=w*(.94+.14*sin(3*a+x)+.081*cos(5*a-h))
      b.v(x+(d*cos(a)+.15*h)*k,y+(h+.049*sin(3*a))*k,z+d*sin(a)*k,cos(a),h<-.17?-.25:.86,sin(a),c,0,.74+.24*r())
    }
    if(prev!==undefined)b.join(prev,n,19)
    prev=n
  }
  for(let j=0;j<12;j++){
    const a=j*2.4,d=.91*k
    const size=k*(.15+r()*.12)
    b.wheel(x+d*cos(a),y-.25*k,z+d*sin(a),[[-.92,.063,'442c50'],[-.46,.71,'51375a'],[-.12,.96,'895262'],[.06,1.1,'835254'],[.24,.93,'386360'],[.29,.64,'739659'],[.32,.02,'8f9c4f']].map(([h,w,c])=>[h*k,w*size,c]),7,{lift:.14})
  }
  if(tower)shrine(b,x,y+.12*k,z,k*.138,r)
  for(let j=0;j<4;j++)blossom(b,x+.61*k*cos(1.6*j),y+.035*k,z+.68*k*sin(1.6*j),k*(.049+r()*.096),r)
  for(let j=0;j<5;j++){
    const X=x-Math.sign(x)*k*(.82+.071*j),Z=z+(j-2)*k*.079
    b.vane([[x-Math.sign(x)*k*.72,y+.112*k,Z,.041*k,'53dece'],[X,y-.23*k,Z,.12*k,'adebd3'],[X-.37*k*Math.sign(x),y-1.17*k,Z,.09*k,'48b5c8'],[X-.41*k*Math.sign(x),y-2.74*k,Z,.02*k,'c7f7ec']],[.25,0,1],.35)
  }
}
function gateway(b,z,turn){
  const x=turn*1.31,y=.89
  for(let j=0;j<2;j++){
    const radius=j?13.46:12.99,wire=[]
    for(let k=0;k<=62;k++){
      const a=k*TAU/62
      wire.push([x+cos(a)*radius,y+sin(a)*radius,z,j?.078:.24])
      if(j&&k%2===0)b.dab(k%4?white:'ef9f47',x+cos(a)*13.17,y+sin(a)*13.17,z+.09,.21,.41,.21)
    }
    b.reed(j?'ffd485':'963a2e',wire,6)
  }
  for(const s of [-1,1]){
    const X=x+14.67*s
    b.wheel(X,y-19,z,[[-9,3.88,'2f2340'],[10,2.54,'3b3354'],[11,2.62,'e2a058'],[12,1.93,'372744'],[19,1.67,'c0402e'],[19.22,2.43,'ef9b52'],[20,2.13,'314154'],[23,1.47,'71334a'],[24,2.8,'fab75d'],[24.46,2.93,'184a59'],[26,1.23,'104256'],[30,.09,'c96d35']],8,{lift:.16})
    for(let l=0;l<3;l++)b.vane([[X+s*l*1.18,4,z,.51,'ffb051'],[X+s*(l*1.18+.31),1,z+1,.52,'d43433'],[X+s*(l*1.27+.16),-5.31+l*.92,z+2.3,.35,'962143'],[X+s*(l*1.16+.41),-8+l*1.43,z+3.3,.02,'f7a43c']],[1,0,0],.24)
  }
}
export function sky(scene){
  U.lightVP.value.makeTranslation(2048,2048,0)
  U.sun.value.set(.56,.73,-.41).normalize()
  U.phase.value=.07
  paintSheet()
  const returned=heavens(scene)
  const r=random(27),layers=[]
  for(let j=0;j<8;j++){
    const b=new Palette()
    for(let k=0;k<2;k++){
      const s=k?1:-1,d=5+r()*6
      isle(b,s*(16+d+r()*7),-9+r()*12,-r()*22,d,r,(j+k)%3!==1)
      if(j%2===k)isle(b,s*(34+r()*28),1+r()*13,-r()*26,7+r()*9,r,true)
      for(let i=0;i<10;i++){
        const x=s*(5+r()*54),z=-r()*35,y=-16-r()*6
        cloud(b,x,y,z,17,5.22,10.57)
        cloud(b,x+4.61,y+2.52,z-3.47,9.78,5.21,7.53)
        b.fleck('ffe0a7',x,y+6.05,z+4.61,6.41,.37,1.33,.19,0)
      }
    }
    if(j%3===0)gateway(b,-4,j%2?1:-1)
    layers.push(b.mesh(scene))
  }
  const horizon=new Palette()
  for(let j=0;j<45;j++){
    const x=r()*420-210,y=2+r()**2*47
    horizon.dab('755684',x,-21,-205-r()*45,20+r()*24,y,12,.05,0,11)
    for(let k=0;k<2;k++)cloud(horizon,x+r()*44-22,4+7*sin(x)+r()*3,-170-r()*29,16+r()*18,2+r()*7,7,true)
  }
  horizon.mesh(scene)
  return (s,t)=>{
    U.clock.value=t
    returned.value=s.mode==='won'?Math.min(1,s.age*1.21):.24*(s.seals/2)
    U.phase.value=.07+.35*returned.value
    for(let i=0;i<layers.length;i++){
      const z=((s.dist+33+(8-i)*34)%272)-236
      layers[i].position.set(2.3*sin(.012*(s.dist-z)),.68*cos((s.dist-z)*.04),z)
    }
  }
}
