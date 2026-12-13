// Small tools for turning, folding and gilding the siblings' seaside toys.
// Coordinates are in the toy's own frame. The pigment grain travels with it.
import {pi,sin,cos,rgb} from './atelier.js';
import {nearScenery} from './sightline.js';
import {Vector3} from 'three';

export const ink='282042', lacquer='692e46', gold='ffc360', brass='ba6931',
  ivory='fff0bb', jade='198589', vermilion='ee4d3e', indigo='33477f',
  foam=rgb('56f5fc').multiplyScalar(1.19), sun=rgb('ffc95c').multiplyScalar(1.18);
export const tau=pi*2;
export function mount(b,root,x=0,y=0,z=0){
  const m=b.mesh(root,x,y,z);
  m.material=nearScenery;
  return m;
}
const pigment=c=>typeof c==='string'?rgb(c):c;
function vertex(b,p,n,c,k=1,wind=0){
  b.p.push(...p);b.n.push(...n);b.c.push(c.r*k,c.g*k,c.b*k);b.f.push(wind);
}
const side=new Vector3(),up=new Vector3(),origin=new Vector3();
// Broad strokes in sailcloth and nacre. Duplicate the normal at a hard fold.
export function stroke(b,tone,p,q,r,s,wind=0){
  const n=b.f.length,c=pigment(tone);
  origin.fromArray(p);
  const normal=side.fromArray(q).sub(origin).cross(up.fromArray(r).sub(origin)).normalize().toArray();
  vertex(b,p,normal,c,.96);vertex(b,q,normal,c,1);
  vertex(b,r,normal,c,1,wind);vertex(b,s,normal,c,.92,wind);
  b.i.push(n,n+1,n+2,n+2,n+3,n);
}
// Profile entries are height, radius and the colour of the band below it.
// Split each horizontal bevel and blend normals around the circumference.
export function spin(b,profile,steps=16,x=0,z=0){
  for(let i=1;i<profile.length;i++){
    const [y0,r0]=profile[i-1],[y1,r1,tone]=profile[i];
    const len=Math.hypot(y1-y0,r0-r1),col=pigment(tone);
    const base=b.f.length;
    for(let j=0;j<steps;j++){
      const a=j*tau/steps,dx=sin(a),dz=cos(a);
      const normal=[dx*(y1-y0)/len,(r0-r1)/len,dz*(y1-y0)/len];
      const k=1-.064*cos(j*6.74+i*2.39);
      vertex(b,[x+r0*dx,y0,z+r0*dz],normal,col,.87*k);
      vertex(b,[x+r1*dx,y1,z+r1*dz],normal,col,k);
      const m=base+j*2,l=base+(j+1)%steps*2;
      b.i.push(m,l,m+1,l,l+1,m+1);
    }
  }
}
// The little wake of stones follows the shape of the hill. Each gets
// one low domed cap with a thumb streak across its top.
export function shellStone(b,x,y,z,w,d,a,c){
  const index=b.f.length,col=pigment(c);
  const shape=(u,v,t)=>[x+cos(a)*u*w+sin(a)*v*d,y+t,z+cos(a)*v*d-sin(a)*u*w];
  for(let j=0;j<6;j++){
    const u=sin(j*tau/6),v=cos(j*tau/6);
    vertex(b,shape(u,v,-.112),[u,.22,v],col,.67);
    vertex(b,shape(u*.84,v*.766,.027+(j%2)*.034),[u*.22,.942,v*.32],col,.841+j*.027);
    const i=index+j*2,l=index+(j+1)%6*2;
    b.i.push(i,l,i+1,l,l+1,i+1,i+1,l+1,index+12);
  }
  vertex(b,shape(.052,-.17,.079),[0,1,0],col,1.14);
}
function brim(b,x,z,h,r,belt){
  spin(b,[[h,.99*r],[h+.08*r,r,brass],[h+.174*r,.53*r,ivory],
    [h+.274*r,.45*r,belt],[h+.352*r,.4*r,gold],[h+.521*r,.05*r,ivory]],12,x,z);
  for(let j=0;j<8;j++){
    const a=j*pi/4;
    b.petal(brass,x+r*sin(a)*.74,h+.139*r,z+r*cos(a)*.74,.022,.014,r*.241,[.22,a,0]);
  }
}
export function cache(b,size){
  spin(b,[[-.65,.85],[-.09,.85,ink],[.085,.79,'654963'],[.12,.77,brass],
    [.15,.65,ink],[.35,.57,jade],[.42,.67,'17596f'],[.46,.73,gold],
    [.49,.74,brass],[.53,.646,ink],[.54,.02,'412948']],12);
  if(size){
    // The large and little straw brims are tied together at each meeting place.
    brim(b,-.21,.36,.517,.39,'1972b4');brim(b,.24,.47,.543,.25,vermilion);
  }
  for(let j=0;j<12;j++){
    const a=j*pi/6;
    b.petal(j%2?'eb864c':gold,.622*sin(a),.269,.622*cos(a),.052,.112,.052,[0,a,0]);
    shellStone(b,.79*sin(a),0,.79*cos(a),.204,.196,a,j%2?'745568':'535078');
  }
}
export function star(b,x,y,z,r,c=sun){
  b.petal(c,x,y,z,r*.34,r,.045);
  b.petal(c,x,y,z,r*.87,r*.306,.042);
}
export function paper(b,lit){
  const rim=lit?'f75420':'883557',mid=lit?'ff9c36':'b95050',core=lit?sun:'db7858';
  spin(b,[[-.98,.024],[-.68,.081,vermilion],[-.63,.077,gold],[-.57,.042,vermilion],
    [-.535,.243,brass],[-.475,.299,ink],[-.445,.331,gold],
    [-.3,.481,rim],[-.152,.553,mid],[.076,.576,core],[.271,.51,mid],
    [.451,.284,rim],[.493,.308,brass],[.514,.351,gold],[.596,.139,ink],
    [.624,.133,gold],[.678,.03,brass]],16);
  for(let j=0;j<8;j++){
    const a=j*pi/4;
    const at=(h,r)=>[sin(a)*r,h,cos(a)*r];
    b.line(lacquer,at(-.44,.339),at(-.224,.535),.016,.017,4);
    b.line(lacquer,at(-.224,.535),at(.118,.59),.018,.016,4);
    b.line(lacquer,at(.118,.59),at(.444,.31),.016,.019,4);
    b.petal(gold,...at(-.329,.471),.055,.118,.032,[.668,a,0]);
    b.petal(j%2?vermilion:gold,...at(-.634,.34),.03,.208,.026,[0,a,.086],.064);
  }
}
export function shell(b,top){
  // Grow eleven radial ribs from the hinge. A scalloped fan with lining
  // and an ivory lip; successive rings become steeper near the hinge.
  const palette=top?['af415e','ff6961','f48664','ffb988']:['0a6a88','32aaaa','86d6c8','f5de90'];
  const point=(j,i)=>{
    const a=(j/22-.5)*pi*.91,t=[.024,.26,.59,.94,1][i];
    const rib=j%2, r=t*(1-.118*Math.abs(sin(a))+.045*rib);
    return [r*sin(a)*1.06, (.339*sin(t*pi)+.078*rib*t)*(top?1:-1)+.124*t,
      r*(.57+1.07*cos(a))];
  };
  for(let j=0;j<22;j++){
    for(let i=0;i<4;i++){
      const color=i===3?(j%2?gold:ivory):palette[i+(j%2)];
      stroke(b,color,point(j,i),point(j,i+1),point(j+1,i+1),point(j+1,i));
    }
    if(j%2){
      const [x,y,z]=point(j,4);
      b.petal(j%4===1?sun:ivory,x,y,z,.047,.053,.051);
    }
  }
}
export function sail(b,huge){
  // Two separately folded paper wings with an ochre eye and hand cut tails.
  const span=huge?1.55:.73;
  for(const s of [-1,1]){
    const p=(x,y,z=0)=>[x*s*span,y,z];
    const point=p(0,.872,.012),wing=p(1,.11,-.137),keel=p(0,-.88),nose=p(0,.14,.26);
    stroke(b,s>0?'13bace':'2791c8',point,nose,p(.78,.151,-.04),wing);
    stroke(b,s>0?'2049a0':'393073',wing,p(.78,.151,-.04),nose,keel);
    stroke(b,ivory,p(.05,.59,.134),p(.083,.348,.208),p(.88,.144,-.04),p(.77,.259,-.03));
    stroke(b,vermilion,p(.055,.036,.233),p(.078,-.369,.171),p(.619,-.138,.048),p(.904,.078,-.041));
    b.line(gold,point,wing,.022,.029,4);b.line(gold,wing,keel,.023,.016,4);
    b.petal(gold,...p(.249,.195,.207),.122,.127,.038);
    b.petal(ink,...p(.249,.197,.235),.073,.086,.029);
    let last=p(.0,-.78,.015);
    for(let j=0;j<7;j++){
      const next=p(.18+.07*j+.088*sin(j*1.72),-.91-.159*j,.07*sin(j*.81));
      const w=.061-j*.004;
      stroke(b,j%3===0?gold:s<0?vermilion:jade,last,[last[0]+s*w,last[1],last[2]],
        [next[0]+s*w,next[1],next[2]],next);
      last=next;
    }
  }
  b.petal(ivory,0,.02,.241,.065,.294,.097);
}
export function chime(b,n){
  spin(b,[[-1.337,.03],[-1.187,.07,vermilion],[-1.157,.062,gold],[-.875,.021,ink],
    [-.883,.437,ink],[-.84,.465,gold],[-.775,.432,brass],
    [-.717,.421,'f4a548'],[-.588,.342,'995537'],[-.528,.342,gold],
    [-.219,.291,n===2?'197990':n===1?'bc515b':'32537a'],[-.155,.262,brass],
    [-.072,.111,gold],[-.043,.122,brass],[.01,.054,ink]],16);
  for(let j=0;j<8;j++){
    const a=j*pi/4;
    b.petal(gold,.327*sin(a),-.378,.327*cos(a),.05,.138,.035,[-.15,a,0]);
  }
  b.ball(brass,0,-.951,0,.096,.108,.096);
}
export function crescent(b,r){
  // Inset the umbra on the right, leaving a silhouette even in daylight.
  const pos=(j,ri,z)=>{
    const a=pi*(.295+1.41*j/20),width=.395*sin(j*pi/20);
    return [r*(cos(a)*(1-ri*width)+ri*width*.35),r*sin(a)*(1-ri*width),z];
  };
  const shimmer=['ffb152','ffd573','ffce69','ffefc7','ffda83'].map(c=>rgb(c).multiplyScalar(1.31));
  for(let j=0;j<20;j++){
    for(const s of [1,-1]){
      stroke(b,shimmer[j%2],pos(j,0,0),pos(j+1,0,0),pos(j+1,.34,s*.12),pos(j,.34,s*.12));
      stroke(b,shimmer[2+j%3],pos(j,.34,s*.12),pos(j+1,.34,s*.12),pos(j+1,1,0),pos(j,1,0));
    }
  }
  star(b,r*.23,r*.16,0,r*.32,foam);
}
export function carp(b,col){
  // Hand-painted koi facing +Z. Split the back into rippling scales.
  const profile=[[-.75,.041,.051],[-.48,.119,.106],[-.13,.202,.205],
    [.204,.236,.218],[.469,.211,.183],[.612,.119,.124],[.657,.031,.046]];
  function pt(j,k){
    const [z,w,h]=profile[j],a=k*tau/12;
    return [w*sin(a),h*cos(a)+.064*cos(z*3.51),z];
  }
  for(let j=0;j<6;j++){
    for(let k=0;k<12;k++){
      const tone=k>3&&k<9?ivory:(j===2||j===4||j===1&&k<2)?col:j===5?gold:'ffdb9a';
      stroke(b,tone,pt(j,k),pt(j+1,k),pt(j+1,k+1),pt(j,k+1));
    }
  }
  b.petal(col,0,.198,-.032,.046,.185,.33,[-.35,0,0]);
  for(const s of [-1,1]){
    b.petal(col,s*.342,.021,-.08,.132,.049,.316,[0,-s*.73,0]);
    b.petal(gold,s*.158,.026,-.921,.102,.036,.31,[0,-s*.631,0]);
    b.petal(col,s*.117,.052,-.866,.091,.026,.224,[0,-s*.591,0]);
    b.ball(ink,s*.166,.147,.441,.058,.062,.062);
    b.rock(ivory,s*.185,.183,.466,.023,.022,.021);
    b.line(gold,[s*.094,.023,.638],[s*.227,.006,.75],.018,.007,4);
  }
}
