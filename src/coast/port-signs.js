// Fittings from the shipwright's bench. The same crest is repeated on the
// trail and on the sea-facing side of the mooring, visible on the way back.
import { rgb, sin, cos, pi } from './atelier.js'
import { bronze, brass, linen, wheat, oak, ink, navy, teal, face, lathe, flag, cord } from './port-craft.js'

const glow=rgb('ff9634').multiplyScalar(1.27)
const amber=rgb('ffca69').multiplyScalar(1.14)
const marks={
  home:[[-7,-2,-4,-5,4,-5,7,-2,-7,-2],[0,-2,0,7,5,0,0,0],[-2,4,-5,0,-2,0,-2,4]],
  reach:[[-5,3,0,6,5,3,-5,3],[-4,2,-3,-4,3,-4,4,2],[0,2,0,-3],[0,-4,0,-7]],
  coral:[[0,-6,0,6],[0,-3,-5,0,-5,4],[0,-1,5,2,5,6],[-2,2,0,3,3,5],[-5,2,-7,3],[5,2,7,1]],
  kites:[[0,-2,-5,3,0,7,5,3,0,-2],[0,-2,0,7],[-5,3,5,3],[0,-2,2,-4,-1,-6,-4,-5]],
  bells:[[-6,-3,-4,0,-3,4,0,6,3,4,4,0,6,-3,-6,-3],[-1,-5,0,-6,1,-5],[-2,2,-2,1]],
  lagoon:[[4,6,-1,6,-5,3,-6,-1,-4,-4,0,-6,5,-4,0,-3,-2,0,-1,3,4,6],[3,1,6,1],[4.5,-.5,4.5,2.5]],
  summer:[[0,-4,4,0,0,4,-4,0,0,-4],[0,5,0,7],[0,-5,0,-7],[-5,0,-7,0],[5,0,7,0],[4,4,5,5],[4,-4,5,-5],[-4,-4,-5,-5],[-4,4,-5,5]],
  bank:[[0,0,4,7,7,4,0,0], [0,0,-4,7,-7,4,0,0],[0,0,-4,-7,-7,-4,0,0],[0,0,4,-7,7,-4,0,0]],
  estate:[[-7,1,0,7,7,1],[-5,1,-5,-5,5,-5,5,1],[-1.6,-5,-1.6,-1,1.6,-1,1.6,-5],[-6,1,6,1],[3,4,3,7]]
}

export function sigil(b,x,y,z,kind,size=1,field=navy,depth=.115,sideways=false){
  const n=12,r=.419*size
  const turn=(a,h,k)=>sideways?[-k,h,a]:[a,h,k]
  const point=(a,h,k)=>sideways?[x-k,y+h,z+a]:[x+a,y+h,z+k]
  const ring=(i,R,front)=>point(front,r*R*sin(i*2*pi/n),r*R*cos(i*2*pi/n))
  for(let i=0;i<n;i++) {
    const q=(i+.5)*2*pi/n
    face(b,i%3?bronze:brass,ring(i,1,-depth),ring(i,1,depth),ring(i+1,1,depth),ring(i+1,1,-depth),turn(0,sin(q),cos(q)))
  }
  for(const s of [-1,1]) {
    const pt=(i,R,a)=>ring(i,R,s*a),normal=turn(s,0,0)
    for(let i=0;i<n;i++) {
      face(b,i%3?brass:wheat,pt(i,1,depth),pt(i,.88,depth+.022),pt(i+1,.88,depth+.022),pt(i+1,1,depth),normal)
      face(b,field,pt(i,.881,depth+.019),pt(i,.0,depth+.019),pt(i+1,0,depth+.019),pt(i+1,.881,depth+.019),normal)
    }
    for(const line of marks[kind]||marks.home)for(let i=2;i<line.length;i+=2) {
      const u=line[i-2],v=line[i-1],a=line[i],d=line[i+1]
      const k=.77/Math.hypot(a-u,d-v),du=k*(d-v),dv=k*(u-a)
      const stroke=(j,l)=>point((depth+.028)*s,.041*size*l,.041*size*j*s)
      face(b,linen,stroke(u-du,v-dv),stroke(u+du,v+dv),stroke(a+du,d+dv),stroke(a-du,d-dv),normal)
    }
  }
}

export function beacon(b,x,y,z,s=1) {
  // Curved cedar shutters leave a stripe of honey between the ribs.
  lathe(b,x,y,z,[
    [0,.159],[.062,.17,bronze],[.091,.206,wheat],[.14,.187,ink],
    [.218,.218,glow],[.434,.222,amber],[.537,.176,glow],
    [.56,.205,bronze],[.608,.298,brass],[.66,.29,navy],[.745,.113,teal],
    [.762,.134,wheat],[.831,.062,bronze],[.93,0,wheat]
  ].map(([v,w,c])=>[v*s,w*s,c]),8)
  for(let i=0;i<6;i++){
    const a=pi*i/3
    const rim=(h,r)=>[x+r*cos(a)*s,y+h*s,z+r*sin(a)*s]
    b.line(ink,rim(.132,.225),rim(.565,.224),.018*s,.015*s,4)
  }
}

export function wraps(b,x,y,z,r,turns=3) {
  cord(b,t=>{
    const a=t*2*pi*turns
    return [x+r*cos(a),y+t*turns*.039,z+r*sin(a)]
  },turns*6,.024,'d5a05c',4)
}

export function pennon({rig:b,detail},x,y,z,kind,colour,dir=1,height=3.9,junction=false) {
  lathe(b,x,y,z,[[-.48,.131],[.14,.154,ink],[.21,.163,brass],[.29,.137,bronze],
    [1.26,.09,oak],[1.34,.11,brass],[height-.46,.059,oak],
    [height-.42,.079,wheat],[height,.054,navy],[height+.12,.108,brass],[height+.34,0,wheat]],7)
  sigil(b,x,y+1.78,z,kind,1.09,navy,.111,junction)
  if(junction){
    // The plaques face the existing shore path. A carved pointer is legible
    // from either direction, including when the wind drops.
    const h=y+1.81
    b.box(navy,x+dir*.76,h,z,1.3,.41,.12)
    for(const side of [-1,1]){
      const pt=(u,v,a)=>[x+dir*u,h+v,z+side*a]
      const n=[0,0,side]
      face(b,bronze,pt(1.1,.36,.07),pt(1.76,.03,.07),pt(1.1,-.34,.07),pt(1.24,0,.07),n)
      face(b,wheat,pt(1.18,.32,.08),pt(1.72,.03,.08),pt(1.18,-.3,.08),pt(1.33,0,.08),n)
      face(b,brass,pt(.43,-.03,.09),pt(1.49,-.04,.09),pt(1.52,.06,.09),pt(.43,.091,.09),n)
    }
  }
  wraps(detail,x,y+.55,z,.133)
  const top=y+height-.45
  flag(b,x,top,z,dir,colour,.99)
  // Little crossing brass keys, with a secondary wind sock below the flag.
  b.line(brass,[x,top-.74,z],[x+.35*dir,top-.69,z],.026,.017,5)
  b.petal(wheat,x+.28*dir,top-.68,z,.079,.085,.088)
  b.petal(colour,x+dir*.68,top-.93,z, .55,.077,.038,[.04,0,-.28*dir],.16)
}
