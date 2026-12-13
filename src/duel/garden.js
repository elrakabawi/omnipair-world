// At the rim of a flooded belfry. One shared ink atlas, warm and cool
// silhouettes at three depths, and a brass inlay ground into the paving.
import * as T from 'three';
import {Brush,V,pi,sin,cos,rgb,U,paintSheet} from '../coast/atelier.js';
import {aura} from '../coast/sea-magic.js';
export const gold='f3ae50',ink='262142',teal='155569',rust='af3c36';
export const fire=rgb('ffb448').multiplyScalar(1.36),ice=rgb('55ebff').multiplyScalar(1.34);
const tau=pi*2;
function sky(scene){
  const m=new T.Mesh(new T.SphereGeometry(130,40,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:U,
    vertexShader:`varying vec3 v;void main(){ v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;uniform sampler2D pigment;uniform float clock,phase;
    void main(){
      vec3 ray=normalize(v);
      vec2 p=vec2(atan(ray.x,-ray.z),ray.y);
      float grain=texture2D(pigment,p*2.5).r-.5;
      float d=length(p-vec2(.31,.103))+.004*grain;
      float h=ray.y+.036*grain;
      vec3 c=mix(vec3(1.,.566,.264),vec3(.95,.264,.254),smoothstep(-.04,.16,h));
      c=mix(c,vec3(.154,.089,.331),smoothstep(.09,.397,h));
      c=mix(c,vec3(.12,.64,.91),phase*smoothstep(.06,.24,h));
      vec2 q=p*vec2(1.9,13.)-vec2(clock*.014,0.);
      float n=texture2D(pigment,q*.347).r+.21*texture2D(pigment,q*1.2).r;
      c+=vec3(.47,.234,.136)*smoothstep(.64,.95,n);
      c+=vec3(.42,.33,.17)*exp(-6.*d)+vec3(.58,.47,.42)*(1.-smoothstep(.066,.067,d));
      gl_FragColor=vec4(c,1.);
    }`}));
  m.renderOrder=-5;scene.add(m);
  const waves=new T.Mesh(new T.PlaneGeometry(195,195),new T.ShaderMaterial({
    uniforms:U,vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;uniform sampler2D pigment;uniform float clock;
    void main(){
      vec3 dir=normalize(p-cameraPosition);
      float x=atan(dir.x,-dir.z);
      float b=texture2D(pigment,vec2(p.x*.039,p.z*.31+clock*.072)).r;
      vec3 c=mix(vec3(.02,.21,.32),vec3(.11,.79,.79),b);
      c=mix(c,vec3(1.,.53,.29),max(0.,1.-abs(x-.31)*8.+b*.4));
      c+=vec3(.64,.64,.41)*smoothstep(.73,.86,b);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  waves.rotation.x=-pi/2;waves.position.y=-1.6;scene.add(waves);
}
export function garden(scene){
  paintSheet();U.phase.value=0;U.sun.value.set(.62,.429,-.631).normalize();
  U.lightVP.value.makeTranslation(300,0,0);
  sky(scene);
  let seed=473;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const b=new Brush(),horizon=new Brush();
  const floor=b;
  floor.post('523951',0,-.368,0,5.89,5.043,.684,72);
  floor.post('865959',0,-.099,0,5.79,5.79,.187,72);
  for(let i=0;i<6;i++){
    const n=12+9*i,r=.772+.898*i;
    for(let j=0;j<n;j++){
      const a=tau*(j/n+.079*i),w=tau*r/n;
      floor.box(['704e5e','82565f','69516a','885962','736077'][Math.floor(rnd()*5)],
        r*sin(a),-.076+rnd()*.007,r*cos(a),w*.978,.151,.87,[0,a,0]);
    }
  }
  for(const r of [.63,.711,2.43,2.487,3.96,4.08,5.567])floor.ring(gold,0,.008,0,r,.016,[pi/2,0,0]);
  for(let i=0;i<48;i++){
    const a=i*pi/24;
    const p=(r,x=0,h=.022)=>[r*sin(a+x),h,r*cos(a+x)];
    b.petal(i%4?gold:fire,...p(4.086),.074,.021,i%4?.148:.391,[0,a,0]);
    if(i%3===0){
      for(const s of [-1,1])b.line(gold,p(2.542),p(3.943,s*.143),.012,.013,4);
      b.petal(teal,...p(3.282),.125,.017,.491,[0,a,0]);
    }
    if(i%4===0)b.petal(gold,...p(.844),.071,.016,.316,[0,a,0]);
  }
  for(let i=0;i<225;i++){
    const a=rnd()*tau,r=2.78+rnd()*3;
    b.petal(i%3?'e64b39':'ffb47c',r*sin(a),.041,r*cos(a),.032,.016,.088,[0,rnd()*5,0]);
  }
  // Build the coast in successive washes. A high, broken edge of
  // rocks and pines, then progressively warmer islands in the mist.
  for(let layer=0;layer<3;layer++){
    const front=layer===2,d=[78,55,33][layer],offset=layer*1.369;
    const col=['d0858b','985579','553862'][layer];
    const crest=['e69896','bb667b','894764'][layer];
    const profile=a=>1.44+(.51+Math.min(1.26,Math.abs(a-.33)*1.33))*
      (2.384+1.53*sin(a*11+offset)+.643*sin(a*34-offset)+.336*cos(a*71)+.116*sin(a*243))-1.204*layer;
    const n=380,base=horizon.f.length;
    for(let k=0;k<=n;k++){
      const a=-.851+2.566*k/n,r=d+1.52*sin(17*a)+rnd()*.335,h=profile(a)+rnd()*.225;
      const p=(dist,y)=>[-4+dist*sin(a),y,7-dist*cos(a)];
      for(let j=0;j<4;j++){
        horizon.p.push(...p(r-[0,.601,1.549,2.647][j],[h,h*.72-.114,h*.09-.761,-2.281][j]));
        horizon.c.push(...rgb(j===0?crest:col).toArray());
        horizon.n.push(-sin(a),j===0?.671:.34,cos(a));horizon.f.push(0);
        if(j>0&&k>0){
          const x=base+k*4+j;
          horizon.i.push(x-5,x-4,x,x-5,x,x-1);
        }
      }
    }
    if(layer>0)for(let k=0;k<190;k++){
      const a=-.281+rnd()*1.471,r=d+1.52*sin(17*a),h=profile(a);
      const x=-4+r*sin(a),z=7-r*cos(a);
      const l=.149+rnd()*.526;
      horizon.petal(col,x,h+l*.16,z,l*.42,l,l*.417);
      if(front&&k%2)horizon.rock('a44b5b',x,h+l*.524,z,l*.463,l*.298,l*.427,[0,a,.24]);
    }
  }
  function tower(x,z,scale){
    const b=new Brush();
    b.post('5b3459',0,-1,0,2.51,3.1,4,8);
    for(let i=0;i<4;i++){
      const r=2.31-.299*i,y=1+i*2.266;
      b.post(rust,0,y,0,r*.6,r*.74,2.6,8);
      b.post(fire,0,y+.338,0,r*.738,r*.724,.57,8);
      b.post(ink,0,y+.893,0,r*1.24,r*1.25,.29,8);
      b.post(teal,0,y+1.411,0,r*.276,r*1.29,.91,8);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        b.line(gold,[.28*r*sin(a),y+1.82,.28*r*cos(a)],[r*1.29*sin(a),y+1.041,r*1.29*cos(a)],.033);
        b.petal(ink,r*1.239*sin(a),y+1.091,r*1.239*cos(a),.168,.463,.173,[.7,a,0]);
        b.post('5a2236',r*.738*sin(a),y+.29,r*.738*cos(a),.068,.086,1,6);
      }
    }
    b.post(gold,0,10.738,0,.011,.18,3.72,7);
    const m=b.mesh(scene,x,0,z);m.scale.setScalar(scale);
  }
  tower(-.417,-18,.669);tower(25,-12,.785);tower(29,-13,.492);
  for(const [x,z] of [[-.417,-18],[25,-12],[29,-13]]){
    for(let i=0;i<18;i++){
      const a=i*2.4,r=rnd()*3.5;
      const u=x+sin(a)*r,v=z+cos(a)*r;
      horizon.rock(i%2?'4e3056':'704361',u,-1.67,v,2.411-r*.251,2.478,1.894,[.23,a,.345]);
      horizon.rock(i%4?'b73d47':'de5436',u,.053+rnd()*.644,v,1.161,.284+rnd()*.362,.963);
    }
  }
  function pine(x,z,s,sign){
    const a=new Brush();
    const p=(u,v,w)=>[u*sign,v,w];
    a.line(ink,p(0,-3,0),p(.858,2.614,-.622),.67,.348);
    a.line('46253f',p(.858,2.614,-.622),p(.412,5.928,-.356),.394,.168);
    for(let i=0;i<9;i++){
      const t=i/9,y=2.019+t*4.218,wide=1.7+rnd()*2.8;
      const dir=i%4===1?-1:1,depth=rnd()*2-1;
      const end=p(wide*dir,y+1.72,depth);
      a.line(ink,p(.717,y,-.488),p(dir*wide*.528,y+.49,depth*.279),.197,.104,6);
      for(let j=0;j<9;j++){
        const dx=rnd()*2-1,dz=rnd()*2-1;
        a.rock(j%2?'ce493c':'ad2e37',dir*sign*wide*.528+dx*.96,y+.642+dz*.326,depth*.279+dz*.57,.442,.132+rnd()*.126,.551,[.241,rnd()*.52,.23*dx]);
      }
      a.line('512541',p(dir*wide*.528,y+.49,depth*.279),end,.115,.056,6);
      for(let j=0;j<28;j++){
        const dx=rnd()*2-1,dz=rnd()*2-1,k=1-.54*(dx*dx+dz*dz);
        a.rock(['852143','bc2238','f74b35','fe7238','fc9456'][Math.max(0,Math.floor(k*3+rnd()*1.93))],
          end[0]+1.65*dx,end[1]+k*.846+rnd()*.428,end[2]+1.83*dz,
          .312+rnd()*.612,.101+rnd()*.175,.442+rnd()*.376,[.195*rnd(),rnd()*4,.32*dx]);
      }
    }
    a.mesh(scene,x,0,z).scale.setScalar(s);
  }
  pine(-5.949,-3.163,1.072,1);pine(10.779,-2.383,1.067,-1);
  for(let j=-4;j<=5;j++){
    const a=.259+j*.392;
    const x=5.781*sin(a),z=-5.781*cos(a);
    if(z>1)continue;
    b.post(ink,x,.145,z,.19,.245,1.159,7);
    b.post(gold,x,.656,z,.217,.208,.163,8);
    b.post(rust,x,.838,z,.269,.231,.214,8);
    b.post('f29a3e',x,1.113,z,.174,.151,.414,8);
    b.post(fire,x,1.106,z,.181,.178,.272,8);
    b.post(gold,x,.932,z,.186,.182,.058,8);
    b.post(ink,x,1.286,z,.206,.182,.066,8);
    b.post(gold,x,1.298,z,.342,.338,.037,8);
    b.post(teal,x,1.423,z,.05,.365,.286,8);
    b.petal(gold,x,1.597,z,.061,.175,.062);
    for(let k=0;k<4;k++){
      const dx=.156*sin(k*pi/2),dz=.156*cos(k*pi/2);
      b.line(ink,[x+dx,.862,z+dz],[x+dx,1.396,z+dz],.024);
    }
    const glow=aura(scene,x,1.117,z,fire,1.422);glow.material.opacity=.528;
    if(j>-4){
      const next=[5.781*sin(a-.392),.592,-5.781*cos(a-.392)];
      b.line(rust,[x,.592,z],next,.052);
    }
  }
  horizon.mesh(scene);b.mesh(scene);
  const leaves=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:0xff7554}),73);
  const scratch=new T.Object3D();
  leaves.frustumCulled=false;scene.add(leaves);
  return (t,dawn)=>{
    U.clock.value=t;U.phase.value=dawn*.51;
    for(let i=0;i<73;i++){
      const a=i*7.654;
      scratch.position.set(((t*1.71+a)%13)-6.5,6.751-(t*.74+i*.842)%7,3.119*sin(a)-2.29);
      scratch.scale.set(.071,.011,.033);scratch.rotation.set(t*4+a,a+2*t,t*2.33);
      scratch.updateMatrix();leaves.setMatrixAt(i,scratch.matrix);
    }
    leaves.instanceMatrix.needsUpdate=true;
  };
}
