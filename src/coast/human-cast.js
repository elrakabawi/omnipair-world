import * as T from 'three'
import {Sculpt,between,fade,flesh,lerp,mix,smooth} from './human-sculpt.js'
import {portrait} from './human-portrait.js'
import {U} from './atelier.js'
const {sin,cos,PI,pow}=Math
const clothGold='f3b456',ivory='ffe3bd',ink='311f33',red='cd372e'
const roles=[
  ['ShoreEnchanter','283262','b6353d','ffbd65','e2c698','ed9e68','6c4230'],
  ['SisterDock','db3a30','f45837','ffe0b5','29192a','ffac7c','78402d'],
  ['ExchangeAngel','115d78','fa6646','41f1da','963025','ffb980','12897e'],
  ['AnchorAngel','232650','318987','97e8eb','2b162b','b86843','a55a29'],
  ['EmberEnchanter','492744','b74332','ffb14d','6a3330','d57c4e','773614'],
  ['LeverageAngel','202b50','4773c7','ffb74b','29213b','e89d69','336f92'],
  ['DuskAngel','31204a','843c74','ffad77','d397ad','fdb097','925175']
]
function cast(id,happy){
  const [name,base,trim,glint,hair,skin,eye]=roles[id]
  const young=id===1,beard=id===0||id===4,male=beard||id===5
  const cy=young?1.23:id===0?1.692:id===4?1.777:id===2?1.795:1.862
  const shoulder=cy-(young?.266:male?.321:.291)
  const span=young?.161:id===4?.294:id===0?.239:id===5?.245:id===3?.242:id===2?.196:.206
  const waist=young?.712:shoulder-(id===4?.428:id===2?.36:id===6?.327:.399)
  const unit=young?.202:id===0?.177:id===4?.18:id===6?.163:.172
  return {name:happy?'SisterHome':name,id,young,beard,male,base,trim,glint,hair,skin,eye,cy,shoulder,span,waist,unit}
}

function plait(g,spine,head,look,s){
  const {hair}=look,side=s<0?'R':'L'
  const twist=g.bone('Braid_'+side,spine,s*.169,1.074,.048)
  const bow=g.bone('Ribbon_'+side,twist,s*.138,.883,.165)
  // Two interleaved strands, fixed at the nape and free below the shoulder.
  for(let i=0;i<2;i++){
    const pts=[]
    for(let j=0;j<=15;j++){
      const u=j/15,a=u*PI*4.75+i*PI
      pts.push([s*(.134+.033*sin(PI*u)+.016*cos(a)),1.139-.262*u,-.065+.229*smooth(u,.05,.817)+.015*sin(a)])
    }
    g.sweep(u=>between(head,twist,smooth(u,.04,.64)),i?hair:mix(hair,'995539',.21),pts,[.044,.039,.033,.026],8,26,1,flesh,.56)
  }
  const x=s*.139
  for(let j=0;j<4;j++){
    const off=(j-1.5)*.014
    g.sweep(bow,j===1?'5a3032':hair,[[x,.885,.16],[x+off,.821,.163],[x+.018*s+off,.764,.152],[x+off*1.7,.724+.023*sin(j*4),.149]],[.014,.024,.017,.001],6,7,1,flesh,.4)
  }
  for(const k of [-1,1]){
    const dx=k*.079
    g.sweep(bow,ivory,[[x,.884,.18],[x+.69*dx,.918,.188],[x+dx,.892,.181],[x+.71*dx,.878,.185],[x,.882,.193]],[.01,.023,.021,.014,.009],7,10,.57,flesh,.32)
    g.sweep(bow,ivory,[[x,.89,.187],[x+dx*.42,.854,.201],[x+dx*.63,.805,.208],[x+dx*.87,.777+.013*s*k,.198]],[.009,.019,.023,.019],6,8,.25,flesh,.46)
  }
  g.oval(bow,ivory,[x,.886,.202],.024,.021,.019,8,flesh)
  return {twist,bow}
}

function shoes(g,hips,look,s){
  const {young,skin,base,waist,id}=look
  const x=s*(young?.084:.116),side=s<0?'R':'L'
  const kneeY=young?.321:.481,heel=young?.098:.118
  const thigh=g.bone('Thigh_'+side,hips,x,waist-.071,0)
  const leg=g.bone('Shin_'+side,thigh,x,kneeY,0)
  const shoe=g.bone('Foot_'+side,leg,x,heel,0)
  const joint=between(leg,thigh,.5)
  if(young){
    g.loft(leg,skin,[[.085,.034,.033,0,x],[.153,.037,.036,-.005,x],[.222,.049,.046,-.01,x],[.272,.044,.048,-.004,x],[.31,.049,.055,.009,x,'ea8855',joint],[.342,.052,.056,.003,x,skin,thigh],[.451,.069,.068,0,x,skin,thigh],[.624,.072,.078,0,x,skin,thigh]],13,null,flesh)
  }else g.loft(leg,base,[[.085,.056,.067,0,x],[.229,.069,.066,0,x],[.47,.097,.103,.023,x,base,joint],[waist,.125,.122,0,x,base,thigh]],10)
  if([2,4,5].includes(id)){
    const top=id===2?.343:id===4?.412:.378
    g.loft(leg,ink,[[.134,.064,.078,0,x],[.265,.085,.09,0,x],[top-.031,.084,.088,0,x,'61303a'],[top-.021,.087,.092,0,x,clothGold],[top,.094,.1,0,x,'643c37'],[top+.023,.096,.103,0,x]],14)
    for(let j=0;j<3;j++)g.sweep(leg,'b37342',[[x-.055,top-.037*j-.056,.066],[x,top-.037*j-.06,.092],[x+.056,top-.037*j-.066,.067]],.006,5,7)
  }
  const w=young?.066:.078
  g.loft(shoe,ink,[[.008,.8*w,1.52*w,.04,x],[.021,w,1.68*w,.04,x,'743c34'],[.048,w,1.72*w,.043,x],[.077,.96*w,1.6*w,.039,x],[.097,.85*w,1.19*w,.016,x],[.118,.81*w,.87*w,0,x],[young?.17:.257,.83*w,.91*w,0,x],[young?.177:.269,.854*w,.898*w,0,x,young?'8c4635':clothGold]],13)
  for(let j=0;j<2;j++)g.sweep(shoe,young?'aa5e42':clothGold,[[x-w*.79,.114+j*.022,.04],[x,.1+j*.022,.066],[x+w*.81,.11+j*.022,.04]],.006,5,5)
  return {thigh,leg,shoe}
}

function clothes(g,hips,spine,neck,look){
  const {young,beard,base,trim,glint,skin,span,waist:y,shoulder:h,cy,id}=look
  const w=young?.131:id===4?.261:id===0?.213:id===5?.187:id===3?.173:.153
  const y0=young?.344:id===4?.511:id===2?.589:id===5?.571:id===6?.071:.149
  const r=young?.319:id===4?.288:id===2?.349:id===5?.247:id===6?.447:.341
  const edge=young?'b82834':mix(trim,base,.42)
  function fold(pt,a,v,j,c,x,z){
    const t=a*(young?12:14)+.31*sin(4*a+.74)+v
    const f=1+.059*sin(t)+.031*sin(2*t+.7)+.02*sin(5*a+v)
    pt[0]=x+(pt[0]-x)*f
    pt[2]=z+(pt[2]-z)*f
    pt[1]+=(1-v)*(.022*sin(a*5+.152)+.017*cos(a*3-.88))
    return fade(c,.901+.102*sin(t)+.089*sin(2*t+.36)+.04*sin(7*t))
  }
  const k=g.bone('Hem',hips,0,y-.083,0)
  const dress=(pt,a,v,j,c,x,z)=>{
    if(id===5)pt[1]-=.328*(1-v)*(1-cos(a))
    if(id===6)pt[2]-=.244*(1-v)**2
    if(id===2)pt[1]+=.077*sin(a)*(1-v)
    return fold(pt,a,v,j,c,x,z)
  }
  const fabric=[]
  const steps=[0,.025,.049,.068,.118,.266,.501,.712,.891,1]
  for(const [i,u] of steps.entries()){
    const l=lerp(r,w,pow(u,beard?.87:1.19))
    const c=i===0?edge:i===2?young?'fe8d57':clothGold:i===4?edge:base
    fabric.push([lerp(y0,y,u),l,l*.864,0,0,c,between(k,hips,smooth(u,.24,.947))])
  }
  g.loft(hips,base,fabric,68,dress)
  if(young)g.loft(k,ivory,[[.307,.261,.235],[.337,.272,.238],[.401,.226,.215]],51,fold)
  // Knife strokes in the fall of the cloth. Each follows one pleat.
  for(let i=0;i<15;i++){
    const a=i*2*PI/15+.231
    const path=[]
    for(let j=0;j<6;j++){
      const u=.15+.109*j+.081*sin(3*i)
      const l=lerp(r,w,pow(u,beard?.87:1.19))+.007
      const b=a+.035*u
      const p=[l*sin(b),lerp(y0,y,u),l*.864*cos(b)]
      dress(p,b,u,j,base,0,0)
      path.push(p)
    }
    g.sweep(t=>between(k,hips,smooth(t,.28,1)),i%3?mix(base,trim,.42):fade(base,1.24),path,[.001,.008+.005*sin(i),.007,.001],5,6,.55)
  }
  const t=between(hips,spine,.48)
  const fit=young?1:id===4?.82:id===3?.86:.93
  g.loft(spine,base,[[y-.058,w*1.03,w*.834,0,0,base,hips],[y,w,w*.813,0,0,base,hips],[y+.065,w*1.052,w*.83,0,0,base,t],[(h+y)*.5,w*1.19*fit,w*.891*fit,.007],[h-.057,span*1.071*fit,span*.691*fit,.009],[h,span,span*.61*fit],[h+.04,span*.733,span*.501*fit],[h+.067,span*.39,span*.389]],32,fold)
  g.loft(neck,skin,[[h,.096,.083,0,0,fade(skin,.61),spine],[h+.099,.073,.073,0,0,fade(skin,.83)],[cy-.121,.079,.084,0,0,fade(skin,.69)],[cy-.07,.089,.092]],16,null,flesh)
  g.loft(hips,trim,[[y-.042,w*1.17,w*.977,0,0,young?'842538':clothGold],[y-.027,w*1.175,w*.974,0,0,young?'912331':trim],[y+.021,w*1.16,w*.968],[y+.038,w*1.15,w*.969,0,0,young?'ff6339':clothGold]],28)
  if(young){
    g.loft(spine,'d93832',[[h-.006,.169,.129],[h+.028,.144,.111],[h+.066,.091,.092],[h+.073,.088,.086,0,0,'fa7343']],24,fold)
    for(let i=0;i<3;i++)g.oval(spine,i===0?'fdd290':'ed8147',[0,h+.035-i*.055,.13],.008,.009,.007,7)
  }else if(id!==0){
    livery(g,look,hips,spine,k)
  }else{
    // Layered mantle, piping, pearl chain and hammered settings.
    const shawl=(p,a,v,j,c,x,z)=>{
      p[1]+=(.105+.032*cos(a))*pow(Math.abs(sin(a)),1.72)*(1-v)-.026*cos(a)
      const dye=fold(p,a,v,j,c,x,z);p[2]+=cos(a)*.033;return dye
    }
    const width=span+.113
    g.loft(spine,trim,[[h-.224,width,.245,0,0,clothGold],[h-.212,width+.002,.246,0,0,clothGold],[h-.207,width+.007,.248,0,0,trim],[h-.154,width-.01,.227],[h-.064,width-.027,.198],[h+.043,width-.098,.168,0,0,mix(base,trim,.53)],[h+.112,.119,.119,0,0,trim],[h+.118,.124,.122,0,0,clothGold],[h+.118,.077,.075,0,0,clothGold]],46,shawl)
    // Crossed embroidered collar. Shadow underneath the turned edge.
    g.loft(spine,base,[[h+.033,.119,.114],[h+.121,.104,.104],[h+.136,.103,.096,0,0,clothGold],[h+.138,.087,.083,0,0,base]],28,(pt,a,v,j,c)=>{
      pt[1]+=(.031*sin(a)-.049*cos(a))*(1-v*.64);return fade(c,.92+.12*sin(a*3+v))
    },flesh)
    for(const s of [-1,1]){
      const path=[[s*(width-.052),h-.064,.161],[s*.212,h-.167,.244],[s*.127,h-.211,.291],[0,h-.225,.303]]
      g.sweep(spine,clothGold,path,[.008,.007,.006,.012],6,14,.88,flesh)
      g.sweep(spine,mix(trim,ivory,.69),[[s*.17,h-.021,.225],[s*.131,h-.073,.266],[s*.074,h-.112,.292],[0,h-.115,.304]],[.006,.005,.004,.008],6,11,.91,flesh)
      for(let j=0;j<4;j++){
        const a=.061+.04*j
        g.oval(spine,j%2?glint:clothGold,[s*a,h-.225+.049*j/3,.309-.039*(j/3)**1.6],.009,.021,.009,7,flesh)
      }
      const sash=[[s*.057,h-.207,.243],[s*.079,y+.099,.217],[s*.113,y-.003,.187],[s*.172,y-.276,.213],[s*.219,y-.475,.259]]
      g.sweep(spine,mix(trim,base,.65),sash,[.031,.053,.056,.052,.006],8,13,.24,flesh,.35)
      g.sweep(spine,clothGold,sash.map(([x,y,z])=>[x,y,z+.014]),[.004,.008,.006,.002],5,13,.57,flesh)
    }
    g.oval(spine,clothGold,[0,h-.218,.306],.061,.078,.024,13,flesh)
    g.oval(spine,mix(glint,ink,.39),[0,h-.218,.329],.049,.066,.019,11,flesh)
    g.oval(spine,glint,[0,h-.211,.34],.04,.054,.019,11,flesh)
    g.oval(spine,ivory,[-.012,h-.187,.356],.009,.012,.006,6,flesh)
    g.oval(spine,clothGold,[0,h-.306,.308],.014,.038,.011,8,flesh)
  }
  return k
}

function arm(g,spine,look,s){
  const {shoulder:h,span,young,beard,skin,base,trim}=look
  const x=span*s,side=s>0?'L':'R',upper=young?.205:.294,fore=young?.193:.273
  const e=h-upper,w=e-fore
  const arm=g.bone('Shoulder_'+side,spine,x,h,0)
  const elbow=g.bone('Elbow_'+side,arm,x,e,0)
  const wrist=g.bone('Wrist_'+side,elbow,x,w,0)
  const fingers=g.bone('Knuckles_'+side,wrist,x,w-(young?.069:.089),0)
  const tips=g.bone('Fingertips_'+side,fingers,x,w-(young?.097:.131),-.006)
  const join=between(elbow,arm,.49)
  const cuff=young?.058:look.id===4?.094:look.id===6?.069:.079
  const sleeves=[
    [e-.038,.059,.064,0,x,young?red:trim,elbow],[e,.066,.072,0,x,young?trim:base,join],
    [e+.047,.098,.103,0,x,base,arm],[e+.118,.104,.111,0,x,mix(base,trim,.37),arm],
    [h-.02,.097,.099,0,x,base,arm],[h+.037,.081,.085,0,x,base,between(arm,spine,.27)],
    [h+.067,.043,.048,0,x,trim,between(arm,spine,.53)],[h+.075,.006,.006,0,x,base,between(arm,spine,.62)]
  ]
  g.loft(arm,base,sleeves,24,(pt,a,v,j,c)=>{
    const fold=sin(8*a+v*1.22)+.53*cos(5*a+2*v)
    pt[0]=x+(pt[0]-x)*(1+.124*fold);pt[2]*=1+.131*fold
    return fade(c,.9+.173*fold)
  })
  if(young)g.loft(elbow,skin,[[w-.016,.031,.028,0,x,skin,between(wrist,elbow,.5)],[w+.032,.035,.036,0,x],[w+.084,.043,.042,0,x],[e-.056,cuff*.871,cuff*.82,0,x],[e-.014,cuff*.88,cuff*.849,0,x,fade(skin,.77),join],[e+.03,cuff*.96,cuff*.93,0,x,skin,arm]],13,null,flesh)
  else{
    g.loft(elbow,skin,[[w-.015,.034,.029,0,x,skin,between(wrist,elbow,.53)],[w+.034,.039,.036,0,x],[w+.074,.044,.048,0,x,base]],12,null,flesh)
    g.oval(elbow,base,[x,e-.006,0],.082,.085,.086,12)
  }
  const start=young?e-.056:look.id===6?w-.041:w+.019
  g.loft(elbow,trim,[[start,cuff*1.033,cuff*1.024,0,x,young?'a22c34':clothGold],[start+.014,cuff*1.11,cuff*1.121,0,x,young?trim:clothGold],[start+.03,cuff*1.09,cuff*1.14,0,x,young?base:trim],[e+.006,cuff*1.211,cuff*1.21,0,x,young?'ad2c39':base,join]],17)
  if(look.id===3||look.id===4){
    const edge=look.id===3?ivory:clothGold
    g.loft(arm,edge,[[h-.116,.122,.126,0,x],[h-.101,.138,.138,0,x],[h-.087,.141,.136,0,x,trim],[h-.068,.145,.142,0,x,base],[h+.034,.113,.114,0,x,base],[h+.055,.095,.093,0,x],[h+.076,.039,.041,0,x,trim]],22)
    for(let j=0;j<8;j++){
      const a=.4*j
      g.sweep(arm,edge,[[x+s*.133*sin(a),h-.116,.14*cos(a)],[x+s*.129*sin(a),h-.179,.146*cos(a)],[x+s*.137*sin(a),h-.204-.022*cos(a),.148*cos(a)]],[.011,.009,.003],5,5,.84,flesh)
    }
  }
  const k=young?.82:beard?1.06:1
  const palm=(u,y,z)=>[x+k*u*s,w+k*y,k*z]
  g.loft(wrist,skin,[[-.102,.026,.014],[-.086,.048,.019],[-.061,.051,.025],[-.03,.043,.022],[.011,.033,.027]].map(([a,r,z])=>[w+a*k,r*k,z*k,0,x]),13,null,flesh)
  for(let i=0;i<4;i++){
    const u=(i-1.5)*.024
    const end=[.17,.181,.17,.151][i]
    const r=(i===3?.01:.0124)*k
    g.sweep(t=>t<.44?between(wrist,fingers,smooth(t,0,.36)):between(fingers,tips,smooth(t,.45,.74)),skin,[palm(u,-.077,0),palm(1.11*u,-.113,-.003),palm(1.35*u,-end+.016,-.012),palm(u*1.44,-end,-.019),palm(1.44*u,-end-.006,-.021)],[r*1.11,r,r*.91,r*.78,.001],7,8,1,flesh)
  }
  g.sweep(wrist,skin,[palm(-.021,-.032,-.004),palm(-.047,-.055,-.014),palm(-.069,-.072,-.027),palm(-.083,-.094,-.041),palm(-.084,-.098,-.042)],[.024*k,.019*k,.014*k,.011*k,.001],8,9,1,flesh)
  return {arm,elbow,wrist,fingers,tips,s}
}

function hat(g,head,look){
  const {cy,base,trim,glint,id}=look,y=cy+.139
  const fabric=(pt,a,v,j,c)=>{
    pt[1]+=(.039*sin(2*a+.66)-.027*cos(a))*pow(1-v,3)
    return fade(c,.922+.072*sin(11*a+.89*v)+.061*cos(4*a))
  }
  const c=id===0?.99:.86
  g.loft(head,base,[[y-.032,.171,.19,0,0,ink],[y-.027,.421,.377,0,0,ink],[y-.013,.429,.379,0,0,clothGold],[y+.003,.427,.38,0,0,base],[y+.03,.249,.254],[y+.065,.231,.238,0,0,trim],[y+.121,.217,.219,-.012,-.009,trim],[y+.139,.218,.219,-.018,-.016,clothGold],[y+.143,.209,.205,-.021,-.016,base],[y+.267*c,.163,.169,-.045,-.044],[y+.367*c,.121,.126,-.073,-.087],[y+.464*c,.073,.083,-.098,-.172],[y+.481*c,.042,.048,-.115,-.254],[y+.433*c,.008,.013,-.122,-.339]],44,fabric)
  g.oval(head,clothGold,[.104,y+.092,.209],.045,.063,.027)
  g.oval(head,glint,[.103,y+.092,.232],.028,.044,.02)
  for(let i=0;i<3;i++)g.sweep(head,i===1?'ffbc49':id===0?'26bdba':'ee5733',[[.105,y+.113,.223],[.23,y+.211,.16],[.349+i*.028,y+.359-i*.042,.107],[.31+i*.071,y+.519-i*.055,.056]],[.009,.052,.047,.002],8,11,.33,undefined,.5)
}

// Match the forge's animated pivot even on the frame the hammer strikes.
// Work entirely in chest space. A small shoulder shrug keeps the hands on
// the handle at full lift without lengthening the arm.
function hammerConstraint(right,spine){
  const {arm,elbow,wrist,fingers}=right
  const axis=new T.Vector3(0,-1,0),along=new T.Vector3(),pole=new T.Vector3(),joint=new T.Vector3()
  const rest=arm.position.clone(),inverse=new T.Quaternion(),hand=new T.Quaternion()
  const upper=elbow.position.length(),lower=wrist.position.length()+.089
  return tool=>{
    arm.position.copy(rest)
    if(!tool)return
    const a=tool.rotation.x
    arm.position.y+=.079*smooth(-a,1.46,2.42)
    inverse.copy(spine.quaternion).invert()
    along.set(0,-.394,0).applyQuaternion(tool.quaternion).add(tool.position)
    along.sub(spine.position).sub(spine.parent.position).applyQuaternion(inverse).sub(arm.position)
    const length=along.length()
    along.normalize()
    pole.set(-.77,-.71,-.52)
    pole.addScaledVector(along,-along.dot(pole)).normalize()
    const x=Math.min(upper,(upper*upper+length*length-lower*lower)/(2*length))
    joint.copy(along).multiplyScalar(x).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-x*x)))
    hand.setFromUnitVectors(axis,along.multiplyScalar(length).sub(joint).normalize())
    arm.quaternion.setFromUnitVectors(axis,joint.normalize())
    elbow.quaternion.copy(arm.quaternion).invert().multiply(hand)
    wrist.rotation.set(0,-1.43,0)
    fingers.rotation.x=1.36
    right.tips.rotation.x=1.26
  }
}

const q=new T.Quaternion(),euler=new T.Euler()
function gesture(limb,look,wave,envelope,t,wind,tool){
  const {arm,elbow,wrist,fingers,s}=limb
  const {young,beard,id}=look
  const greet=young&&s===1?wave:0
  const offer=!young&&(s===-1||id===5)?envelope:0
  const grip=s===1&&beard&&!tool
  const sway=sin(6.7*t)*wind
  let armX=-.15-.57*greet-.33*offer+.03*sin(1.5*t+s)*wind
  let armZ=s*(.308+.473*greet+.216*offer)
  let foreX=-.34-.08*wind*sin(t*2+s)-2.543*greet-1.58*offer
  let foreZ=s*(.124+.132*offer-.238*greet-.116*greet*sway)
  let roll=s*(1.16-1.16*greet+.391*offer)
  if(id===3&&s===1){armZ=.629;foreX=-1.11;foreZ=-.53;roll=1.35}
  if(id===6){armZ=s*(.572+.21*wave);foreZ=s*.413;foreX=-.833-.57*wave;roll=-.19*s}
  if(id===2&&s===1){armX=.237;foreX=-.83;foreZ=-.274;armZ=.536}
  if(id===5&&s===1){foreX-=.464;foreZ+=.389}
  if(grip){armX=-.168;armZ=.432;foreX=-1.64;foreZ=0;roll=1.57}

  arm.rotation.set(armX,0,armZ,'XYZ')
  // Choose forearm direction in torso space, then express it relative to
  // the shoulder. This keeps the palm readable at the top of the wave.
  q.setFromEuler(euler.set(foreX,0,foreZ,'ZXY'))
  elbow.quaternion.copy(arm.quaternion).invert().multiply(q)
  wrist.rotation.set(grip?.035:.094*sin(t*2)*wind,.95*roll,-greet*.274*sway+.09*offer*s,'ZYX')
  fingers.rotation.x=grip?1.32:greet?.064+.08*sway:.375-.248*offer
  limb.tips.rotation.x=grip?1.29:greet?.042:.154
}

export function human(root,id,veil={value:1},happy=false){
  const look=cast(id,happy),{young,beard,waist,shoulder}=look
  root.name=look.name
  const g=new Sculpt()
  const hips=g.bone('Hips',null,0,waist-.075,0)
  const spine=g.bone('Spine',hips,0,waist,0)
  const neck=g.bone('Neck',spine,0,shoulder+.063,0)
  const {head,lids,brows,jaw}=portrait(g,neck,look,happy)
  if(id===0)hat(g,head,look)
  const hem=clothes(g,hips,spine,neck,look)
  const arms=[],legs=[],braids=[]
  for(const s of [-1,1]){
    legs.push(shoes(g,hips,look,s))
    arms.push(arm(g,spine,look,s))
    if(young)braids.push(plait(g,spine,head,look,s))
  }
  const mesh=g.create(root,veil)
  const phase=id*.743
  const forge=beard?hammerConstraint(arms[0],spine):null
  const pose=(time,wave=0,tool=null)=>{
    const wind=U.breeze.value,t=time*wind+phase
    const breath=sin(t*2.443),gaze=sin(t*.96),swing=sin(t*1.473)
    const offer=wave*(.63+.37*sin(t*2.31))
    const nod=wave*Math.max(0,sin(t*1.63))**4
    spine.rotation.set((beard?.027:.005)+.012*breath+.048*nod,.055*gaze-.065*offer,.021*swing)
    neck.rotation.set(.031*breath,.036*swing,-.027*gaze)
    head.rotation.set((young?happy?-.147:.067-.129*wave:.063)+.094*nod-.046*gaze,.065*sin(1.72*t)-.027*wave,.048*swing+(young?.088*wave:0))
    const blink=1-smooth(Math.abs(((t+.329)%4.26)-2.76),.012,.129)
    for(let i=0;i<2;i++){
      const s=i?1:-1
      lids[i].scale.y=Math.max(.025,1-blink*.969)
      brows[i].position.y=brows[i].userData.rest[1]-head.userData.rest[1]+.005*breath+.007*nod+.003*s*offer
      brows[i].rotation.z=.062*offer*s
      gesture(arms[i],look,wave,offer,t,wind,tool)
      legs[i].thigh.rotation.x=young?s*.056:s*.024
      legs[i].leg.rotation.x=.06
      legs[i].shoe.rotation.set(-.06-legs[i].thigh.rotation.x,s*.153,0)
      if(young){
        braids[i].twist.rotation.z=.056*sin(2*t+s)-s*.073
        braids[i].bow.rotation.set(.081*sin(t*3-s),.076*s,.105*sin(3*t+s))
      }
    }
    forge?.(tool)
    jaw.rotation.x=young?(happy?.09+.078*breath:.015):.007+.062*offer*pow(sin(8*t),2)
    hem.rotation.set(.012*swing,.021*gaze,.019*breath)
  }
  pose(0)
  return {mesh,pose,grip:arms[1].wrist,head,forge}
}
// The trade pilot's short summer jacket, captain's tunic, leather smock,
// asymmetric traveller's cowl and Dusk's high petal collar.
function livery(g,look,hips,spine,hem){
  const {id,base,trim,waist:y,shoulder:h,span,glint}=look
  const line=(c,points,width,depth=.5)=>g.sweep(spine,c,points,width,8,12,depth,flesh,.26)
  const stud=(pos,c,r)=>g.oval(spine,c,pos,r,r,.56*r,9,flesh)
  const clasp=(x,h,z,r)=>{
    stud([x,h,z],clothGold,r)
    stud([x,h,z+.32*r],ink,.813*r)
    stud([x,h,z+.576*r],glint,.681*r)
    stud([x-.19*r,h+.197*r,z+.918*r],ivory,r*.121)
  }
  const piping=(p,a,v,j,c)=>fade(c,.934+.118*sin(a*9+v*1.37))
  if(id===4){
    const hide='72332c',edge='d48a45'
    g.loft(spine,hide,[[y-.217,.289,.247],[y-.146,.293,.249],[y+.021,.294,.253],[h-.132,.308,.251],[h-.102,.275,.249,0,0,edge]],32,piping)
    for(const s of [-1,1]){
      const strap=[[.186*s,h+.043,-.141],[.207*s,h+.071,.052],[.193*s,h-.042,.19],[.184*s,h-.206,.231]]
      line(hide,strap,[.047,.048,.048,.043],.41)
      line(edge,strap.map(([x,y,z])=>[x+s*.039,y,z+.013]),.005)
      stud([s*.183,h-.157,.229],clothGold,.023)
      line(edge,[[s*.189,h-.184,.236],[s*.215,h-.187,.221],[s*.238,h-.185,.201]],.004)
    }
    g.loft(hips,ink,[[y-.079,.307,.263],[y-.063,.31,.263,0,0,edge],[y-.051,.31,.266],[y+.012,.309,.261],[y+.026,.307,.261,0,0,edge]],36)
    clasp(-.022,y-.036,.274,.055)
    for(let j=0;j<3;j++){
      const x=.136+.053*j,z=.244-.029*j
      g.sweep(hips,j===1?'926044':clothGold,[[x,y+.042,z],[x,y-.146,z],[x+.024,y-.226,z]],[.017,.023,.012],7,7)
      g.oval(hips,ink,[x,y-.034,z],.026,.048,.029)
    }
    g.loft(spine,trim,[[h-.066,.219,.221],[h-.014,.188,.211],[h+.087,.148,.169],[h+.118,.119,.131,0,0,edge]],26,piping)
    return
  }
  if(id===5){
    g.loft(spine,trim,[[h-.169,.321,.224],[h-.156,.321,.227,0,0,clothGold],[h-.14,.318,.224],[h-.055,.293,.214],[h+.063,.195,.15],[h+.082,.098,.107]],34,(p,a,v,j,c)=>{
      p[1]+=.151*sin(a)*(1-v)+.026*sin(4*a+v)
      return piping(p,a,v,j,c)
    })
    const band=[[.213,h+.019,.112],[.116,h-.129,.241],[-.109,h-.251,.196],[-.21,y-.04,.141]]
    line(ink,band,[.038,.054,.044,.027])
    line(clothGold,band.map(([x,y,z])=>[x,y-.02,z+.02]),.006)
    clasp(.096,h-.153,.259,.052)
    for(const s of [-1,1]){
      line(s<0?'e59233':'6dbbc5',[[s*.134,y,.186],[s*.12,y-.258,.198],[s*.2,y-.427,.237],[s*.279,y-.67,.101]],[.061,.079,.068,.001],.35)
    }
    return
  }
  if(id===6){
    for(const s of [-1,1]){
      for(let j=0;j<6;j++){
        const k=j/5
        line(j%2?ivory:'d393bb',[[.006*s,h-.244,.243],[s*(.151+.101*k),h-.066-.034*k,.191-.078*k],[s*(.16+.191*k),h+.018,.046-.157*k],[s*(.206+.202*k),h+.164-.135*k,-.045-.12*k]],[.023,.085,.058,.002],.422)
      }
      line(clothGold,[[s*.369,h+.134,-.062],[s*.251,h-.107,.114],[s*.119,h-.222,.234],[0,h-.283,.254]],[.011,.018,.009,.004])
      line(trim,[[s*.047,h-.237,.198],[s*.119,y-.144,.228],[s*.241,y-.46,.226],[s*.337,y-.91,.218]],[.043,.126,.099,.019],.247)
    }
    clasp(0,h-.22,.269,.054)
    return
  }
  if(id===3){
    g.loft(spine,trim,[[h-.267,.243,.204],[h-.245,.246,.217,0,0,clothGold],[h-.212,.249,.226],[h-.116,.264,.192],[h+.019,.194,.171],[h+.09,.123,.114],[h+.104,.115,.108,0,0,ivory]],30,piping)
    for(const s of [-1,1]){
      line(ivory,[[s*.172,h+.047,-.098],[s*.168,h+.071,.112],[s*.102,h-.116,.228],[s*.032,h-.236,.226]],[.039,.051,.039,.016])
      for(let j=0;j<4;j++)stud([s*(.071+.025*j),h-.322+j*.054,.209-.039*(j===0)],clothGold,.014)
    }
    clasp(0,h-.224,.256,.053)
    g.loft(hips,ivory,[[y-.113,.219,.18],[y-.096,.22,.182,0,0,clothGold],[y-.072,.221,.182],[y+.052,.208,.171],[y+.065,.207,.173,0,0,clothGold]],27,piping)
    return
  }
  // Exchange wears a tied, windswept scarf and work boots.
  g.loft(spine,trim,[[h-.106,.183,.192],[h-.084,.194,.179],[h-.043,.184,.185],[h+.006,.184,.149],[h+.043,.168,.136],[h+.057,.096,.114,0,0,'ff9650']],34,(p,a,v,j,c)=>{
    p[1]+=.038*sin(a+v)-.04*cos(a)*pow(1-v,2)
    return piping(p,a,v,j,c)
  })
  for(const s of [-1,1]){
    line(ivory,[[s*.181,h-.077,.093],[s*.116,h-.169,.141],[s*.081,y,.155]],[.012,.008,.015])
    for(let j=0;j<3;j++)stud([s*.049,h-.181-j*.054,.149],clothGold,.012)
    line(trim,[[.164,h-.013,.126],[.259,h+.011,.049],[.419,h-.096+.116*s,-.023],[.567,h-.178+.164*s,-.137]],[.031,.064,.037,.006],.26)
  }
  clasp(.145,h-.041,.139,.041)
  g.loft(hips,ink,[[y-.054,.201,.171],[y-.043,.201,.171,0,0,clothGold],[y+.013,.186,.147],[y+.026,.178,.144,0,0,clothGold]],27)
  clasp(-.039,y-.014,.179,.038)
}
