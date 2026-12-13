// A reed pack hangs from the shoulder line. Cargo is a view of story inventory,
// so a quick second interaction or reload can never mint or consume an item.
import * as T from 'three'
import {dawnAvailable} from './story-progress.js'
import {Brush,rgb,pi,sin,cos} from './atelier.js'
import {makeGrip} from './fantasy-art.js'
import {aura,shard} from './sea-magic.js'
import {bindCloakPack} from '../figure/cloak.js'
const V=T.Vector3, {lerp,smoothstep:smooth,clamp}=T.MathUtils
const ink='392039',leather='803b32',edge='ffce77',red='ed542e',indigo='263657'
const cyan=rgb('28eaff').multiplyScalar(1.48),amber=rgb('ffad3d').multiplyScalar(1.51)

// An elliptical split-cane weave. Each horizontal course steps over and
// under alternate stays. Build all the strands into one painted mesh.
function basket(root){
  const b=new Brush()
  const pt=(i,y,d=0)=>{
    const a=i*pi/10, k=.894+.48*y+.047*cos(y*9)
    return [sin(a)*(.261*k+d),y,-cos(a)*(.17*k+d)]
  }
  function course(y,r,c,plait=0){
    const n=40,base=b.f.length
    for(let i=0;i<=n;i++){
      const a=2*pi*i/n,p=pt(i/2,y,plait*cos(pi*i/2)),tint=rgb(c)
      for(let j=0;j<6;j++){
        const u=pi*j/3,f=r*cos(u),l=.89+.1*sin(i*2.7+y*13)+.1*sin(u)
        b.p.push(p[0]+sin(a)*f,y+sin(u)*r,p[2]-cos(a)*f)
        b.n.push(sin(a)*cos(u),sin(u),-cos(a)*cos(u))
        b.c.push(tint.r*l,tint.g*l,tint.b*l);b.f.push(0)
        if(i<n){const x=base+i*6+j,w=base+i*6+(j+1)%6;b.i.push(x,w,x+6,w,w+6,x+6)}
      }
    }
  }
  for(let i=0;i<20;i++){
    for(let j=0;j<3;j++)b.line(i%2?'8b4633':'b96a37',pt(i,-.19+.13*j),pt(i,-.06+.13*j),.012,.012,5)
    b.line(i%4?leather:edge,pt(i,.16,.026),pt(i,.217,.013),.008,.01,5)
  }
  const osiers=['c0783d','ffbd64','d98745','eaa555','f3af5f']
  for(let j=0;j<15;j++){
    const y=-.171+.0242*j
    course(y,.014,j===9||j===10?indigo:j===8||j===11?'8c4337':osiers[j%5],j%2?.009:-.009)
  }
  for(const [y,c,w] of [[-.19,leather,.022],[-.164,edge,.009],[.158,leather,.018],[.181,'cb783e',.021],[.205,edge,.015]])course(y,w,c)
  b.ball(ink,0,.127,0,.25,.045,.154)
  for(const s of [-1,1]){
    const x=s*.149
    const strap=[[x,-.182,-.079],[x,.013,-.156],[x,.202,-.164],[x,.239,.085],[x+.057,.406,.29],[x+.062,.417,.411],[x+.057,.295,.507],[x+.055,.155,.478]]
    for(let i=1;i<strap.length;i++){
      b.line(i<4?leather:'6b3031',strap[i-1],strap[i],.024,.022,7)
      const seam=([x,y,z])=>[x-s*.013,y,z-.013]
      b.line(i<4?'ffa452':'d59049',seam(strap[i-1]),seam(strap[i]),.006,.005,5)
    }
    b.box('d68939',x,-.026,-.17,.065,.071,.021)
    b.box(ink,x,-.027,-.183,.041,.039,.007)
    b.petal(edge,x,-.026,-.192,.009,.029,.007)
    for(let i=0;i<3;i++){
      const a=s*(.036+i*.032)
      b.line('5de5de',[a-.016,.036,-.18],[a,.067,-.181],.006)
      b.line(edge,[a,.067,-.181],[a+.016,.036,-.18],.006)
    }
  }
  // Seafarer's knot and a small loose coral cord.
  b.ring('eda34a',-.187,.128,-.163,.031,.008)
  b.ball(red,-.189,.094,-.167,.024,.019,.021)
  b.mesh(root)
  const cord=new Brush()
  cord.line(red,[0,0,0],[-.018,-.132,-.027],.011,.008)
  cord.ball(edge,-.018,-.137,-.027,.018,.019,.018)
  for(let i=0;i<5;i++)cord.petal(i%2?'ff9564':red,-.019+.012*(i-2),-.196,-.031,.009,.064,.012,[0,0,(i-2)*.18])
  return cord.mesh(root,-.19,.098,-.167)
}

const slots=[[-.127,.035,.209,-.34],[.12,.037,.219,.37],[.002,-.052,.262,.02],[-.186,-.014,.168,-.55],[.179,-.024,.177,.51],[-.018,.093,.197,.17],[.067,-.102,.16,.32],[-.072,-.095,.158,-.25]]
function cargo(pack){
  const g=new T.OctahedronGeometry(1),facets=[]
  for(let face=0;face<8;face++){
    const shade=[.69,.45,.96,.55,.28,.19,.53,.33][face]
    for(let j=0;j<3;j++)facets.push(shade,shade,shade)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(facets,3))
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true}),slots.length*2)
  pack.add(m);m.frustumCulled=false
  const dummy=new T.Object3D(),rim=aura(pack,0,.274,-.048,cyan,.52)
  let lastN=-1,lastBlue=-1
  return (n,blue,flash)=>{
    n=clamp(n,0,slots.length)
    rim.visible=n>0;rim.material.opacity=.19+.4*flash
    rim.material.color.copy(blue?cyan:amber)
    if(lastN===n&&lastBlue===blue)return
    lastN=n;lastBlue=blue
    for(let i=0;i<n;i++){
      const [x,z,y,lean]=slots[i],cool=(blue>>i)&1
      dummy.position.set(x,y,z);dummy.rotation.set(.06*cos(i),0,-lean)
      dummy.scale.set(.058,.154-i*.005,.053);dummy.updateMatrix()
      m.setMatrixAt(i*2,dummy.matrix);m.setColorAt(i*2,cool?cyan:amber)
      dummy.position.x-=.014;dummy.position.y+=.057;dummy.position.z-=.028
      dummy.scale.set(.018,.081,.019);dummy.updateMatrix()
      m.setMatrixAt(i*2+1,dummy.matrix);m.setColorAt(i*2+1,rgb(cool?'cbffff':'fff4ae'))
    }
    m.count=n*2;m.visible=!!n;m.instanceMatrix.needsUpdate=true
    if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
}

export function makeCreel(group,actor,bones,animator,effect){
  const pack=new T.Group();pack.name='Reed pack';group.add(pack)
  const cord=basket(pack),fill=cargo(pack)
  bindCloakPack(bones,pack)
  const grip=makeGrip(bones), hand=bones.hand_r, holster=new T.Quaternion(), rotation=new T.Euler(0,0,0,'YXZ')
  const mid=new V(),x=new V(),y=new V(),z=new V(),tmp=new V(),other=new V(),basis=new T.Matrix4()
  const target=new V(),pole=new V(),origin=new V(),palm=new V(),direction=new V(),start=new V(),mouth=new V()
  const items=[shard(0),shard(1)]
  for(const item of items){item.visible=false;group.add(item)}
  let active=null,age=0,flash=0,weight=0,slot=0,approach=0,side=0,credited=0,seen=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  // Normalised beats of a single upper-body gesture. No gameplay lock.
  const span=.92,catchAt=.26,releaseAt=.56,landAt=.805
  function reset(){
    if(active)active.visible=false
    active=null;weight=flash=credited=0
    for(const t of trails)t.visible=false
  }
  function take(relic,state){
    if(active)active.visible=false
    active=items[relic.index?1:0]
    active.position.copy(relic.object.position)
    active.quaternion.copy(relic.object.quaternion)
    active.scale.setScalar(1);active.visible=true
    origin.copy(active.position);age=0;credited=1
    const q=actor.worldToLocal(tmp.copy(origin))
    side=clamp(q.x,-.45,.42)
    approach=clamp(Math.atan2(q.x,Math.max(.42,q.z)),-1.16,1.16)
    slot=clamp(state.stage===6?dawnAvailable(state)-1:state.shards-1,0,slots.length-1)
  }
  function hang(frame,time){
    bones.upperarm_l.getWorldPosition(tmp);bones.upperarm_r.getWorldPosition(other)
    mid.addVectors(tmp,other).multiplyScalar(.5)
    x.subVectors(tmp,other).normalize()
    bones.neck_01.getWorldPosition(tmp);bones.spine_02.getWorldPosition(other)
    y.subVectors(tmp,other).normalize();z.crossVectors(x,y).normalize();y.crossVectors(z,x)
    const swing=reduced?0:Math.min(frame.speed/6,1)*sin(frame.stride*pi*2)
    pack.position.copy(mid).addScaledVector(x,-.067+.011*swing).addScaledVector(y,-.354-.013*flash).addScaledVector(z,-.348)
    pack.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z))
    pack.rotateZ(.014*swing)
    cord.rotation.z=.1*swing+(reduced?0:.045*sin(time*3.8)+.29*flash)
    pack.visible=!frame.firstPerson
    pack.updateMatrixWorld(true)
  }
  function prepare(dt,frame,busy){
    flash=Math.max(0,flash-dt*3.8)
    if(!active)return
    if(busy||frame.firstPerson||!frame.grounded||origin.distanceToSquared(frame.root)>135){
      if(credited&&!frame.firstPerson&&origin.distanceToSquared(frame.root)<135){
        fly(active.position,1,false,true)
      }
      active.visible=false;active=null;credited=weight=0;flash=1;return
    }
    age+=dt
    const k=age/span
    weight=smooth(k,0,catchAt)*(1-smooth(k,releaseAt,1))
    const bend=smooth(k,0,.26)*(1-smooth(k,.28,.67))
    const turn=(approach+.19)*bend-.125*smooth(k,.28,.61)*(1-smooth(k,.66,1))
    const amount=(reduced?.32:1)*(1-.57*smooth(frame.speed,1,6))
    const right=tmp.set(1,0,0).applyQuaternion(actor.quaternion),up=other.set(0,1,0).applyQuaternion(actor.quaternion)
    for(const j of ['spine_01','spine_02','spine_03']){
      animator.rotateWorld(bones[j],right,.098*bend*amount)
      animator.rotateWorld(bones[j],up,turn*.18*amount)
    }
    animator.rotateWorld(bones.neck_01,right,(.14*bend-.09*weight)*amount)
    animator.rotateWorld(bones.neck_01,up,(turn*.3-.22*weight)*amount)
  }
  function reach(frame,k){
    // Curve the elbow around the outside of the brim. The crystal follows
    // the actual knuckles until the fingers release beside the shoulder.
    const raise=smooth(k,catchAt,.54),sweep=smooth(k,.3,.565)
    const out=sin(pi*sweep)
    target.set(lerp(-.226+side*.65,-.491,sweep)-.182*out,
      lerp(.984,1.417,raise)+.025*out,lerp(.675,-.119,sweep))
    actor.localToWorld(target)
    hand.getWorldPosition(tmp)
    target.lerp(tmp,1-weight)
    pole.set(-.42-.29*sweep,-1,.5*sweep).applyQuaternion(actor.quaternion)
    grip(target,pole)
    const curl=smooth(k,.19,.29)*(1-smooth(k,.515,.6))
    for(const f of animator.fingerPoses??[]){
      if(!f.bone.name.endsWith('_r'))continue
      f.bone.quaternion.slerp(f.flat,weight)
      f.bone.quaternion.slerp(f.fist,(f.thumb?.62:.79)*curl)
    }
    hand.updateWorldMatrix(true,true)
    bones.middle_01_r.getWorldPosition(palm)
    bones.index_02_r.getWorldPosition(tmp)
    palm.lerp(tmp,.4)
    direction.subVectors(palm,target).normalize()
    palm.addScaledVector(direction,.036)
  }
  // The only storage here is a small visual pool. Monster loot never
  // interrupts the player's swing, and a full pool cannot discard currency.
  const spark=new T.OctahedronGeometry(1)
  const trails=Array.from({length:6},()=>{
    const o=new T.Mesh(spark,new T.MeshBasicMaterial())
    o.visible=false;group.add(o);o.userData.source=new V();return o
  })
  function fly(position,count,ember=false,fromHand=false){
    for(let i=0;i<Math.min(3,count);i++){
      const t=trails.find(q=>!q.visible);if(!t)return
      t.userData.source.copy(position);t.userData.source.y+=ember||fromHand?0:1
      t.userData.age=-i*.057;t.userData.step=i;t.userData.ember=ember
      t.userData.drop=!ember&&!fromHand
      t.material.color.copy(ember?amber:i%2?amber:cyan)
      t.visible=true;t.scale.setScalar(0)
    }
  }
  function update(dt,frame,time,state,rig){
    hang(frame,time)
    const k=age/span, dusk=state.stage===6
    if(active){
      reach(frame,k)
      if(rig.visible){
        // The free hand draws away from the grip. Keep the blade low at
        // the belt during the reach, then return it on the recovery.
        tmp.set(-.34,1,.036);actor.localToWorld(tmp)
        rig.position.lerp(tmp,weight)
        rig.quaternion.slerp(holster.setFromEuler(rotation.set(-1.87,frame.yaw,.16)),weight)
      }
      const [dx,dz]=slots[slot]
      mouth.set(dx,.226,dz);pack.localToWorld(mouth)
      const pickup=smooth(k,0,catchAt)
      if(k<releaseAt){
        active.position.lerpVectors(origin,palm,pickup)
        active.position.y+=.124*sin(pi*pickup)
        actor.worldToLocal(start.copy(active.position))
      }else{
        const f=smooth(k,releaseAt,landAt)
        // Keep the throw relative to the moving body during a sprint.
        actor.localToWorld(active.position.copy(start)).lerp(mouth,f)
        active.position.y+=.123*sin(pi*f)
      }
      active.rotation.y+=dt*4
      active.scale.setScalar(1-.69*pickup)
      if(credited&&k>=landAt){
        credited=0;active.visible=false;flash=1;effect('stow')
      }
      if(k>=1){active=null;weight=0}
    }
    let incoming=0
    for(const t of trails){
      if(!t.visible)continue
      const u=t.userData,a=clamp((u.age+=dt)/.415,0,1),h=sin(pi*a)
      if(a>=1){t.visible=false;flash=.82;continue}
      if(u.drop)incoming++
      t.position.lerpVectors(u.source,pack.position,smooth(a,0,1)).addScaledVector(x,(u.step-1)*.32*h)
      t.position.y+=.21*a+(u.ember?.52:.85)*h
      t.rotation.set(a*3,2*a,.2);t.scale.set(.052*h,.116*h,.046*h)
    }
    seen=Math.max(0,state.shards-credited-incoming)
    let blue=0
    if(dusk){
      blue=(1<<Math.max(0,dawnAvailable(state)-credited))-1
    }else if(state.stage===0){
      for(let i=0;i<state.collected.length-credited;i++)if(!state.collected[i])blue|=1<<i
    }else blue=0b10110101
    fill(seen,blue,flash)
  }
  return {take,fly,reset,prepare,update,inspect:()=>({count:seen,at:pack.position.toArray(),visible:pack.visible,
    phase:!active?'idle':credited===0?'settle':age<span*catchAt?'reach':age<span*releaseAt?'carry':'drop',
    hand:palm.toArray(),item:active?.visible?active.position.toArray():null,lid:mouth.toArray()})}
}
