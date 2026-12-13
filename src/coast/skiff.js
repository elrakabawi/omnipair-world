// The Shipwright’s skiff. The keel runs down +X, with the passenger at (0, .5, 0).
import * as T from 'three'
import { Brush, paint, rgb, U } from './atelier.js'

const { sin, cos, PI } = Math
const ink = '241e3e', indigo = '133960', sea = '167f98', cedar = '723744'
const brass = 'e59443', gold = 'ffcf77', linen = 'fff0bd', coral = 'e74c34'
const mix = (a,b,t) => a+(b-a)*t

// Long continuous strips share normals along the grain and break sharply at each lip.
function strip(b, count, edge, reverse = false) {
  for (let i=0; i<=count; i++) {
    const [a,d] = edge(i/count,i)
    const m = b.f.length
    for (const [p,color,wind=0] of reverse ? [d,a] : [a,d]) {
      const c = typeof color === 'string' ? rgb(color) : color
      b.p.push(...p)
      b.n.push(0,0,0)
      b.c.push(c.r,c.g,c.b)
      b.f.push(wind)
    }
    if (i) b.i.push(m-2,m,m-1,m-1,m,m+1)
  }
}

function rope(b, points, thickness, color) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  const cord = new T.TubeGeometry(path,(points.length-1)*3,thickness,5)
  b.shape(cord,color,0,0,0)
  cord.dispose()
}

// Each station describes the beam and sheer. The ends rake outward above water.
function section(t) {
  const stern = (1-t)**5, bow = t**5
  return { x: mix(-2.25,2.79,t), z: .94*(1-.7*(1-t)**3.6-t**3.3),
    rise: .29*stern+.56*bow, rake: .48*bow-.35*stern }
}

function hull(b) {
  const n = 20
  // Height, half-beam, paint on the strake below. The last three turn back inside the boat.
  const mould = [
    [-.56,0],[-.23,.64,'272445'],[-.05,.84,'184866'],[-.06,.78,ink],
    [.14,.93,'195776'],[.13,.88,ink],[.29,.975,'1c8092'],[.30,.96,indigo],
    [.34,.98,brass],[.51,1,indigo],[.54,1.02,gold],[.59,1.04,cedar],
    [.65,1.025,brass],[.66,.9,'f6b462'],[.6,.88,cedar],[.46,.85,'48293c']
  ]
  function at(t,j,s) {
    const {x,z,rise,rake} = section(t), [h,w] = mould[j]
    const heel = Math.max(0,.5-h)
    return [x-rake*heel, h+rise*(1-.43*heel), s*z*w]
  }
  for (const s of [-1,1]) {
    for (let j=1;j<mould.length;j++) {
      const color = mould[j][2]
      const low = rgb(color).multiplyScalar(j===9 ? .55 : .83)
      strip(b,n,t => [[at(t,j-1,s),low],[at(t,j,s),color]],s<0)
    }
    // The gilded waves sweep into the raised prow.
    for (const [start,end,h,crest] of [[.44,.99,.21,.67],[.64,.97,.08,.42],[.04,.33,.55,.32]]) {
      strip(b,12,u => {
        const t=mix(start,end,u), [x,y,z]=at(t,8,s)
        const tip = h+(crest-h)*u+.11*sin(u*PI*2)
        const point = v => [x,y+.17*v,z*(1.009+.021*v)]
        return [[point(tip),brass],[point(tip+.25*sin(PI*u)),gold]]
      },s<0)
    }
    for (let i=2;i<19;i+=2) {
      const [x,y,z]=at(i/n,9,s)
      b.petal(gold,x,y-.064,z,.034,.046,.024)
    }
  }
  // Curved transom and cedar planking. Leave the caulk visible in the seams.
  for (let j=1;j<=13;j++)
    strip(b,1,t=>[[at(0,j-1,1-2*t),indigo],[at(0,j,1-2*t),j===9?sea:mould[j][2]]],true)
  const deck = (t,s) => {
    const {x,z,rise} = section(t)
    return [x,.495+Math.max(0,rise-.025),s*z*.92]
  }
  strip(b,n,t=>[[deck(t,1),ink],[deck(t,-1),ink]])
  for (let j=0;j<9;j++) {
    const c = ['ba6744','99503c','ce814b','b75e3d'][j%4]
    strip(b,n,t=>{
      const point = v => {
        const [x,y,z] = deck(t,1-2*(j+v)/9)
        return [x,y+.005,z]
      }
      return [[point(.035),c],[point(.965),rgb(c).multiplyScalar(.78)]]
    })
  }
  // A carved, recurved stem with a brass tip, and a matching sternpost.
  rope(b,[[2.38,-.16,0],[2.68,.56,0],[2.8,1.19,0],[3.04,1.46,0]],.1,cedar)
  rope(b,[[2.5,-.06,0],[2.77,.6,0],[2.89,1.2,0],[3.06,1.39,0]],.043,brass)
  b.petal(gold,3.04,1.46,0,.13,.29,.11,[0,0,-.89])
  b.petal(sea,3.04,1.46,0,.09,.19,.128,[0,0,-.89])
  b.line(ink,[-2.48,-.31,0],[-2.24,1.06,0],.091,.067)
  b.petal(brass,-2.24,1.05,0,.1,.155,.105)
  b.petal(sea,-2.53,.05,0,.24,.55,.056,[0,0,-.29])
  for (const [x,y] of [[-2.29,.78],[-2.36,.35]]) {
    b.line(brass,[x,y,0],[x+.39,y,0],.068,.046,6)
    b.post(gold,x,y,0,.1,.1,.056,8)
  }
  b.line(cedar,[-2.24,1.03,0],[-1.34,1.08,.22],.059,.041)
  b.line(brass,[-1.54,1.069,.17],[-1.34,1.08,.22],.05,.043)
  // Thwarts and cleats stay clear of the cloak.
  for (const [x,width] of [[-1.36,1.07],[1.49,1.16]]) {
    b.box(cedar,x,.622,0,.32,.087,width)
    b.box('d68a50',x,.671,0,.325,.02,width)
    for (const s of [-1,1]) {
      b.post(ink,x,.674,s*width*.43,.042,.061,.205,6)
      b.line(brass,[x-.106,.764,s*width*.43],[x+.106,.764,s*width*.43],.03)
    }
  }
  const coil = Array.from({length:22},(_,i)=>{
    const t=i*.84
    return [-1.35+(.075+.009*i)*cos(t),.704,.02+(.1+.015*i)*sin(t)]
  })
  rope(b,[...coil,[-1.15,.707,-.35],[-1.35,.714,-.51],[-1.48,.68,-.46]],.023,'f5b769')
}

function rig(b) {
  // A loose-footed lug sail, held out over the port rail. Both spars meet
  // the mast ahead of the standing passenger. The upper yard rises aft.
  const mx=1.07, mz=-.515
  b.post(cedar,mx,2.32,mz,.045,.093,3.66,10)
  for (const [y,r,h,c] of [[.59,.148,.18,indigo],[.71,.138,.066,brass],
    [1.39,.105,.09,brass],[1.49,.1,.1,linen],[3.54,.091,.15,brass],[4.08,.075,.12,gold]])
    b.post(c,mx,y,mz,r*.94,r,h,8)
  b.petal(gold,mx,4.21,mz,.087,.176,.087)
  const head = u => [mx-1.84*u,3.55+.94*u,mz-1.44*u]
  const foot = u => [mx-2.36*u,1.46+.39*u,mz-1.76*u]
  for (const spar of [head,foot]) {
    b.line(cedar,spar(-.16),spar(1.05),.05,.026)
    for (const u of [-.14,.07,.95,1.02])
      b.line(u<0 || u>1 ? gold : 'e7a363',spar(u-.013),spar(u+.013),u<.5?.056:.037)
  }
  rope(b,[[2.82,1.24,0],[1.79,2.65,-.19],[mx,4,mz],head(.64)],.017,'ba774f')
  rope(b,[[1.49,.76,.5],[1.21,2.65,-.12],[mx,3.91,mz]],.015,cedar)
  rope(b,[[-1.36,.76,-.51],[-1.42,1.15,-1.25],foot(1)],.017,'e7a466')

  // Dye the sun, its reflection and the crests right into the cloth. Every
  // band follows the same billow so the design can't lift or flicker in wind.
  const count=34
  const columns = Array.from({length:count+1},(_,i)=>{
    const u=i/count, a=foot(u), d=head(u)
    const wave=.152+.048*sin(9*u+.3)+.033*sin(16*u)
    const horizon=.378-.077*u+.018*sin(u*14)
    const sun=Math.sqrt(Math.max(0,.206**2-(u-.5)**2))
    const rim=horizon+.011+1.04*sun
    const ray=rim+(i%2 ? .018 : .04+.145*Math.max(0,1-3.1*Math.abs(u-.5)))
    const height=[0,.047,.069,wave,wave+.018,horizon-.057,horizon-.032,horizon,
      rim,ray,.81,.942,.963,1]
    return height.map(v=>{
      const tension=sin(v*PI)
      const wind=tension*(.085*u+.021*sin(4*PI*u))
      const belly=tension*(.42*sin(u*PI)+.034*sin(u*PI*8)+.075*u)
      const p=[mix(a[0],d[0],v)+belly*.66-.19*tension*u**4,
        mix(a[1],d[1],v)-.073*sin(PI*u)*tension,
        mix(a[2],d[2],v)-belly-.19*tension*u**4]
      return {p,wind}
    })
  })
  const dye=[indigo,gold,'194d86','65c5c4','19809b','ffe198','ef7131',linen,'ffb532','ff752e','eb4832',gold,'a42f36']
  dye.forEach((c,j)=>{
    const low=rgb(c), high=rgb(j===9?'ed492c':j===10?'cb3437':c)
    strip(b,count,(u,i)=>{
      const tone=.94+.056*cos(8*PI*u+.5)+.035*sin(i*31)
      const a=columns[i][j],d=columns[i][j+1]
      return [[a.p,low.clone().multiplyScalar(tone),a.wind],[d.p,high.clone().multiplyScalar(tone),d.wind]]
    })
  })
  // Two loose tails whip independently from the masthead.
  for (const [l,h,c,z] of [[1.58,4.1,coral,.26],[1.17,3.94,gold,.12]]) {
    strip(b,14,t=>{
      const x=mx-l*t,y=h+.078*sin(8.9*t)-.19*t,w=mz+z*t+.15*sin(7*t)
      return [[[x,y-.155*(1-t),w],c,.21*t],[[x,y,w],c,.21*t]]
    })
  }
}

// One translucent stroke at the waterline. The hull rocks above the water
// while the wash stays level. Reuse the coast's pigment for broken foam.
const surface = new T.PlaneGeometry()
surface.boundingSphere = new T.Sphere(new T.Vector3(-2,0,0),6.1)
function wash(boat) {
  const speed = { value: 0 }
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    uniforms:{clock:U.clock,phase:U.phase,pigment:U.pigment,speed},
    vertexShader:`uniform float speed;
      varying vec2 v;
      void main(){
        v=vec2(2.9-uv.x*(5.8+4.8*speed),(uv.y-.5)*(2.5+3.9*speed));
        vec4 p=modelMatrix*vec4(v.x,0.,v.y,1.);
        p.y=.016;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`uniform float clock,phase,speed;
      uniform sampler2D pigment;
      varying vec2 v;
      void main(){
        vec2 uv=v*vec2(.17,.53)+clock*vec2(.08+.61*speed,.033);
        float pigmentA=texture2D(pigment,uv).r;
        float pigmentB=texture2D(pigment,uv*.37).r;
        float fleck=pigmentA+pigmentB-1.;
        float r=length(v*vec2(.405,1.42))+.29*fleck;
        float shadow=.49*(1.-smoothstep(.82,1.34,r));
        float edge=1.-smoothstep(.018,.15,abs(r-1.04));
        float aft=2.45-v.x;
        float z=abs(v.y)+fleck*.49;
        float lane=abs(z-.21*aft-.24);
        float width=.073+.075*aft;
        float foam=1.-smoothstep(.01,width,lane);
        foam+=.56*(1.-smoothstep(.01,width*.26,abs(lane-width-.17)));
        foam*=smoothstep(0.,1.14,aft)*(1.-smoothstep(3.6,5.2+4.7*speed,aft))*speed;
        foam*=1.-smoothstep(.95+1.95*speed,1.25+1.95*speed,abs(v.y));
        foam=clamp((foam+.34*edge)*smoothstep(-.18,.18,fleck)*1.45,0.,1.);
        vec3 white=mix(vec3(.85,1.,.96),vec3(.86,.59,.8),smoothstep(.68,1.,phase));
        gl_FragColor=vec4(mix(vec3(.013,.11,.27),white,smoothstep(.0,.62,foam)),max(foam,shadow));
      }`
  })
  boat.add(new T.Mesh(surface,material))
  boat.userData.setWake = fraction => { speed.value = T.MathUtils.clamp(fraction,0,1) }
}

let model
export function makeBoat() {
  const boat = new T.Group()
  if (!model) {
    const b = new Brush()
    hull(b)
    rig(b)
    model = b.mesh(boat).geometry
    model.computeVertexNormals()
    model.computeBoundingSphere()
    model.boundingSphere.radius+=.22
  } else boat.add(new T.Mesh(model,paint))
  wash(boat)
  return boat
}
