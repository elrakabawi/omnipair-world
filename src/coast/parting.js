// Her old trick is missing. No interaction target, camera cut or story clock.
import * as T from 'three'
import {Brush,rgb,sin,cos,U,paint} from './atelier.js'
import {docks,heightAt} from './land.js'
import {human} from './human-cast.js'
const ink='2e1d37', crimson='c43432', wheat='ffd38c'
function theGirl(parent,evening=false){
 const root=new T.Group()
 const {pose,mesh}=human(root,1,undefined,evening)
 root.userData.pose=pose
 root.userData.detail=mesh.detail
 parent.add(root)
 return root
}

export function parting(scene){
 const {x,z,water}=docks().shore,deck=new Brush(),set=new T.Group()
 const edge=water.x-2.47,planks=Math.ceil((edge-x)/.31)
 const start=heightAt(x,z),level=t=>start*(1-t)+.61*t
 for(let i=0;i<planks;i++){
  const at=(i+.5)/planks,u=x+(edge-x)*at,h=level(at)
  deck.box(i%3?'95533b':'b06340',u,h,z+.19,.296,.19,2.08+.079*sin(i))
  for(const s of [-1,1]){
   deck.post('4d3440',u,h+.1,z+.92*s+.19,.019,.026,.033,6)
   if(i%7)continue
   deck.post('593149',u,h*.5,z+1.14*s+.19,.106,.144,h+1.32,8)
   deck.post(wheat,u,h+.39,z+1.14*s+.19,.147,.146,.129,8)
  }
 }
 // Moor the two northern landings by their last dry step. The painted
 // footboards show the crossing from water to shore without a timed wait.
 const quays=new Brush()
 for(const dock of [docks().isle,docks().terrace]){
   const {x,z,water}=dock,dir=Math.sign(water.x-x)
   const span=Math.abs(water.x-x)-2.47, n=Math.ceil(span/.318)
   for(let i=0;i<n;i++){
     const u=(i+.5)/n,px=x+u*dir*span
     const y=Math.max(heightAt(px,z)+.023,.53+.15*(1-u))
     quays.box(i%3?'97513b':'b76e41',px,y,z,span/n-.019,.177,2.15+.066*sin(i*4))
     for(const side of [-1,1]){
       const zz=z+1.03*side
       if(i!==n-1&&i%7)continue
       quays.post('51304a',px,y*.5,zz,.112,.163,y+1.57,7)
       quays.post('cd8246',px,y+.71,zz,.162,.143,.169,7)
       quays.post(wheat,px,y+.612,zz,.156,.163,.057,7)
       if(i===n-1){
         quays.post(ink,px,y+1.17,zz,.047,.069,.85,7)
         quays.petal('ffbb4c',px,y+1.526,zz,.148,.245,.141)
         quays.petal(crimson,px-dir*.343,y+1.2,zz,.38,.109,.055,[0,.12,dir*.119],.156)
       }
     }
   }
 }
 for(let i=0;i<24;i++){
   const x=160.9+sin(2.39*i)*2.45,z=106+(i%2?1:-1)*(2.7+i*.32)
   const r=.34+.62*(.5+.5*cos(1.143*i)),y=heightAt(x,z)
   quays.rock(i%2?'62556a':'956556',x,y-.08,z,r,r*.58,r*.87,[.2,i,.4])
   if(Math.abs(y)<.36){
     quays.petal('f2ebc7',x+.42*r,.095,z,.77*r,.062,1.34*r,[.027,.45,.08])
     quays.petal('8adecf',x+.94*r,.087,z-.84*r,.49*r,.045,1.05*r,[.015,.38,.052])
   }
 }
 quays.mesh(scene)
 const boards=deck.mesh(set)
 const root=theGirl(set)
 const footY=level(1-1.5/planks)+.086
 root.position.set(edge-.43,footY,z-.345)
 // Contact and the short projected shadow land on the actual timber, even
 // in the gaps between the steps. No floating decal or extra draw call.
 const contact={value:new T.Vector2(root.position.x,root.position.z)}
 const visible={value:0}
 boards.material=new T.ShaderMaterial({
   uniforms:{...U,contact,visible},side:T.DoubleSide,vertexColors:true,vertexShader:paint.vertexShader,
   fragmentShader:'uniform vec2 contact;uniform float visible;\n'+paint.fragmentShader.replace('gl_FragColor=vec4(col,1.);',`
     vec2 delta=p.xz-contact;
     vec2 shadow=delta+sun.xz*.21;
     float foot=1.-smoothstep(.005,.094,dot(delta,delta));
     float fall=1.-smoothstep(.037,.193,dot(shadow,shadow));
     col*=mix(vec3(1.),vec3(.38,.27,.57),visible*(.64*foot+.36*fall));
     gl_FragColor=vec4(col,1.);`)
 })
 root.scale.set(-1.09,1.09,1.09)
 scene.add(set)
 const home=theGirl(scene,true)
 const hx=-15.66,hz=-134.86
 home.position.set(hx,heightAt(hx,hz),hz)
 home.scale.setScalar(1.07)
 return (t,feet,chapter,boat)=>{
  // The painted ending can be closed immediately. She is still here afterwards.
  home.visible=chapter===7 && Math.hypot(feet.x-hx,feet.z-hz)<42
  if(home.visible){
    const a=U.breeze.value*Math.sin(4.5*t)
    home.rotation.y=Math.atan2(feet.x-hx,feet.z-hz)
    home.rotation.z=.036*a
    home.userData.detail(Math.hypot(feet.x-hx,feet.z-hz))
    home.userData.pose(t,.84+.16*a)
  }
  const distance=Math.hypot(feet.x-water.x,feet.z-z)
  set.visible=distance<116
  root.visible=set.visible&&chapter>=2&&chapter<4
  visible.value=root.visible?1:0
  if(!root.visible)return
  const p=boat?.from==='shore'?boat.t:0
  const byPier=1-T.MathUtils.smoothstep(Math.hypot(feet.x-x,feet.z-z),2,5)
  const wave=(boat?1-T.MathUtils.smoothstep(p,.17,.4):byPier)
  const at=boat?boat.t*2:0
  const dx=boat?3.39+at:feet.x-root.position.x,dz=boat?1.34:feet.z-root.position.z
  root.rotation.y=Math.atan2(dx,dz)
  root.rotation.x=.023*wave
  root.userData.detail(distance)
  root.userData.pose(t,wave)
 }
}

// A hand-sized scratch drawing comes back on the inside of the vault, once the
// three sockets are empty again. Its coral thread matches the ribbon in her braid.
export function etching(parent){
 const b=new Brush(),chalk=rgb('ffcb7b').multiplyScalar(1.36),red=rgb('ff6846').multiplyScalar(1.43)
 const line=(c,...points)=>{for(let i=1;i<points.length;i++)b.line(c,[...points[i-1],.071],[...points[i],.071],.021,.022,5)}
 const backdrop=new Brush().ball('33223d',0,0,0,.881,.881,.076).mesh(parent,0,0,.483)
 const sketch=new Brush()
 sketch.ring('ca8a4b',0,0,.068,.844,.019)
 const pic=b
 line(chalk,[-.74,.2],[-.58,.243],[-.402,.27],[-.331,.488],[-.19,.567],[.024,.532],[.139,.29],[.31,.256],[.427,.206],[.298,.158],[-.211,.139],[-.54,.15],[-.74,.2])
 line(chalk,[-.37,.13],[-.34,.029],[-.25,-.026],[-.08,-.018],[.006,.115])
 line(chalk,[-.17,-.02],[-.184,-.352],[-.321,-.543])
 line(chalk,[-.184,-.352],[-.006,-.526])
 line(chalk,[-.446,-.12],[-.16,-.166],[.036,-.076])
 pic.ring(red,.394,-.062,.081,.123,.023)
 line(red,[.308,-.145],[.196,-.22],[.048,.065],[.12,.129])
 line(red,[.335,-.19],[.225,-.429],[.54,-.403],[.414,-.178],[.567,-.245],[.615,-.117])
 line(red,[.29,-.423],[.224,-.515])
 line(red,[.421,-.423],[.474,-.486])
 line(red,[.268,-.026],[.19,-.101])
 line(red,[.506,-.038],[.581,-.117])
 const group=new T.Group();parent.add(group);group.position.z=.48;group.add(backdrop);backdrop.position.z=0
 sketch.mesh(group);pic.mesh(group,0,0,.032)
 return group
}
