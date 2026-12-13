import {between,fade,flesh,lerp,mix,smooth} from './human-sculpt.js'
const {sin,cos,PI,abs,pow,exp,sqrt}=Math
const tau=2*PI, ink='291829',gold='f6b556',chalk='ffe3bd'
const bell=x=>exp(-x*x)

// The profile changes with age. Build the cheeks, orbital sockets, lips and
// bridge in one surface, then lay the lids and lashes back onto that surface.
export function portrait(g,neck,look,happy){
  const {id,skin,hair,glint,eye,cy,unit,young,beard,male}=look
  const head=g.bone('Head',neck,0,cy-unit*.58,0)
  const at=(x,y,z)=>[x*unit,cy+y*unit,z*unit+.014]
  const bone=(name,x,y,z)=>g.bone(name,head,...at(x,y,z))
  const stroke=(b,c,pts,width,n=6,steps=8,flat=1,stripe=0)=>g.sweep(b,c,pts.map(p=>at(...p)),width.map(k=>unit*k),n,steps,flat,flesh,stripe)
  const dot=(b,c,x,y,z,w,h,d,m=9)=>g.oval(b,c,at(x,y,z),w*unit,h*unit,d*unit,m,flesh)
  const chin=young?.835:id===4?.967:male?1.03:id===2?.909:id===3?1.023:.957
  const width=young?1.025:id===3?.984:id===4?1.12:id===6?.885:id===5?.996:.93
  const rows=[[-chin,.026,.684,.64],[-chin*.959,.224,.723,.46],[-chin*.86,.39,.746,.085],[-chin*.716,id===4?.804:male?.663:id===3?.619:.557,.784,-.34],[-.48,young?.772:id===4?.874:male?.812:id===2?.772:.718,.812,-.69],[-.31,.876,.855,-.91],[-.15,.932,.874,-1],[.025,.96,.881,-1.045],[.38,.998,.92,-1.092],[.663,.952,.892,-1.013],[.86,.818,.731,-.898],[1.05,.61,.54,-.69],[1.202,.094,.034,-.208],[1.218,.005,-.081,-.086]]
  function section(y){
    let i=1
    while(rows[i][0]<y&&i<rows.length-1)i++
    const a=rows[i-1],b=rows[i],v=(y-a[0])/(b[0]-a[0])
    return [lerp(a[1],b[1],v)*width,lerp(a[2],b[2],v),lerp(a[3],b[3],v)]
  }
  const eyesX=young?.409:id===4?.426:male?.369:id===3?.409:.373
  const nose=young?-.219:id===0?-.33:id===4?-.274:id===2?-.245:-.29
  const lips=young?-.463:-.558
  function zAt(x,y,row=section(y)){
    const [w,front,back]=row
    const u=abs(x),r=sqrt(Math.max(0,1-(x/w)**2))
    const base=(front+back)*.5+(front-back)*.5*pow(r,.77)
    const cheek=.059*bell((u-.537)/.264)*bell((y+.254)/.164)
    const socket=.073*bell((u-eyesX)/.252)*bell((y-.023)/.127)
    const tip=(young?.14:id===0?.309:id===4?.219:.173)*bell(x/(id===4?.177:male?.132:.086))*bell((y-nose)/.091)
    const bridge=(young?.071:male?.142:.108)*bell(x/.108)*bell((y+.075)/.295)
    const mouth=.035*bell(x/.19)*bell((y-lips)/.083)
    return base+(cheek-socket+tip+bridge+mouth)*r
  }
  const front=(x,y,depth=.014)=>[x,y,zAt(x,y)+depth]
  const blush=mix(skin,id===3?'b43831':'f25141',.64)
  const jaw=bone('Jaw',0,lips+.024,.51)
  // More sections across the nose than the back of the head.
  let row,y,bind
  g.grid(64,43,(u,v,i)=>{
    if(!i){
      y=lerp(-chin,1.218,v);row=section(y)
      bind=between(head,jaw,.86*(1-smooth(y,lips-.061,lips+.03)))
    }
    const a=(u-.5)*tau,b=a-.63*sin(a),x=sin(b)*row[0]
    const face=cos(b)>0
    const z=face?zAt(x,y,row):(row[1]+row[2])*.5+(row[1]-row[2])*.5*cos(b)
    const flush=face?.81*bell((abs(x)-.558)/.228)*bell((y+.224)/.155)+.42*bell(x/.132)*bell((y-nose)/.09):0
    const eyes=face?bell((abs(x)-eyesX)/.26)*bell((y-.075)/.125):0
    const value=(1-.24*smooth(y,.204,.88)-.16*smooth(-y,.53,chin)-.19*eyes)*(.8+.2*smooth(z,-.19,.58))
    g.point(bind,at(x,y,z),fade(mix(skin,blush,flush),value),flesh)
  })
  const lids=[],brows=[]
  const half=young?.232:beard?.176:id===3?.202:id===5?.181:.213
  const arch=young?.138:id===2?.128:id===4?.085:id===0?.071:id===5?.087:.099
  const tilt=id===3?.043:id===6?.021:id===4?.018:beard?-.029:young?-.017:.018
  const mouth=young?happy?.291:.162:id===2?.238:.189
  const smile=young?happy?.108:-.016:id===3?-.007:id===2?.077:beard?.03:.041
  for(const s of [-1,1]){
    const side=s<0?'R':'L',k=eyesX*s
    const lid=bone('Lids_'+side,k,-.022,.836)
    const brow=bone('Brow_'+side,k,.221,.87)
    lids.push(lid);brows.push(brow)
    const eyelid=(t,q)=>{
      const u=2*t-1,x=s*(eyesX+half*u),h=pow(Math.max(0,1-u*u),.74)
      const y=tilt*u+arch*h*q
      return front(x,y,.017+.064*h*(1-.52*q*q))
    }
    g.grid(16,5,(t,v)=>{
      const q=lerp(-.62,1,v),p=eyelid(t,q)
      g.point(lid,at(...p),eye,[(p[0]-k*.95)/(arch*1.01),(p[1]-.025)/(arch*1.02),2])
    },false,s<0)
    const rim=(t,q)=>{const a=eyelid(t,q);a[2]+=.009;return a}
    stroke(lid,ink,[rim(0,1),rim(.24,1),rim(.59,1),rim(.88,1),rim(1,1),front(s*(eyesX+half+.063),tilt+.053,.033)],[.004,.019,.028,.024,.001],6,15,.94)
    stroke(lid,'692c30',[rim(.38,-.63),rim(.64,-.63),rim(.96,-.63)],[.001,.009,.013],5,6)
    stroke(head,mix(skin,'742529',.48),[front(k*.64,.125),front(k,.158),front(k*1.5,.12)],[.002,.009,.002],4,7)
    const base=young?.223:id===3?.186:id===4?.191:id===5?.184:.207
    const angle=young&&!happy?-.064:id===4?.097:beard?.028:id===3?.083:.036
    const bColor=id===0?'e2bd9a':id===6?'965665':mix(hair,ink,.45)
    const path=[front(.132*s,base-angle*.36,.037),front(.241*s,base+angle*.37,.037),front(.452*s,base+angle+.038,.037),front(.64*s,base+angle*.47,.034)]
    stroke(brow,bColor,path,beard?[.017,.068,.059,.003]:id===5?[.027,.057,.044,.005]:[.011,.033,.023,.002],7,11,.64,.35)
    if(beard){
      stroke(head,mix(skin,'652422',.51),[front(.199*s,-.112),front(.411*s,-.15),front(.614*s,-.115)],[.001,.013,.002],5,7)
      stroke(brow,bColor,[path[1],path[2],front(.708*s,base+.151,.051)],[.018,.042,.002],5,8)
    }
    dot(head,mix(skin,'732636',.68),...front(.069*s,nose-.067,.009),.026,.009,.012,7)
    if(young||id===2)for(let j=0;j<4;j++){
      dot(head,mix(blush,'8c3e35',.26),...front(s*(.395+j*.069),-.205+.023*sin(j*4),.009),.012,.009,.009,5)
    }
    const e=.945*width
    dot(head,mix(skin,'d14735',.31),s*e,-.139,.023,.143,.213,.102)
    dot(head,mix(skin,'a52924',.46),s*(e+.028),-.136,.107,.078,.121,.031)
    stroke(head,skin,[[s*(e-.024),-.218,.122],[s*(e+.019),-.066,.138],[s*(e+.094),-.089,.114],[s*(e+.069),-.212,.12]],[.008,.035,.02,.003])
    if(!young){
      stroke(head,gold,[[s*e,-.29,.087],[s*(e+.02),-.424,.112],[s*(e-.016),-.536,.12]],[.029,.009,.027])
      dot(head,glint,s*(e-.016),-.537,.126,.04,.085,.039,7)
    }
  }
  const mouthPath=(lift,depth)=>Array.from({length:9},(_,i)=>{
    const x=i/4-1
    return front(mouth*x,lips+smile*x*x+lift*(1-x*x),depth)
  })
  const lower=happy?-.067:-.014
  g.grid(12,3,(u,v)=>{
    const x=u*2-1,d=1-x*x
    const p=front(mouth*x,lips+smile*x*x+d*lerp(lower,.019,v),.014)
    g.point(between(jaw,head,v),at(...p),v>.84&&happy?chalk:'5c202b',flesh)
  },false)
  stroke(head,'672233',mouthPath(.015,.025),[.005,.013,.015,.013,.005],5,12)
  stroke(jaw,mix(blush,'ad3d4c',.5),mouthPath(lower-.009,.021),[.002,.019,.002],5,12)
  stroke(jaw,mix(skin,'ffe1a9',.5),mouthPath(lower-.033,.025).slice(3,6),[.001,.009,.001],4,5)
  hairdo({g,head,at,stroke,dot,look,front,width})
  return {head,lids,brows,jaw}
}

function hairdo({g,head,at,stroke,dot,look,front,width}){
  const {id,hair,young,beard,glint}=look
  const gleam=mix(hair,id===0?'fff7cc':id===6?'ffecc9':id===2?'ff9442':'bd7862',id===0?.4:.31)
  const lock=(pts,w,c=hair,n=9)=>stroke(head,c,pts,[w*.5,w,w*.87,w*.44,.002],8,n,.67,.53)
  // A continuous hairline gives the curls a dark underpainting.
  const cap=(a,v)=>{
    const d=1-cos(a),b=lerp(.009,1.12+.68*d+.171*pow(sin(a),2),v)
    return [width*1.114*sin(a)*sin(b),.158+1.137*cos(b),1.137*cos(a)*sin(b)-.078]
  }
  g.grid(34,12,(u,v)=>{
    const a=tau*u
    g.point(head,at(...cap(a,v)),fade(hair,.81+.29*cos(7*a+v)),flesh)
  },true,true)
  for(let i=0;i<23;i++){
    const a=(i+1.4)*tau/23
    const pts=[.106,.421,.71,.925,1.06].map(v=>{
      const [x,y,z]=cap(a+.23*sin(v*2.41+i*.33)-.23*(1-v),v)
      return [x*1.043,y+.016,z*1.043]
    })
    const end=pts[4]
    end[0]+=.114*sin(i*4.2)
    end[1]-=cos(a)>.71?-.151:.041+.107*sin(i*2.43)
    if(cos(a)<-.31)end[1]-=id===6?1.13:id===2?.435:.16
    lock(pts,(cos(a)>.74?.086:.201)+.023*cos(i),i%4?hair:mix(hair,gleam,.63),11)
    const strand=pts.slice(1).map(([x,y,z])=>[x*1.09,y+.037,z*1.09])
    lock(strand,i%2?.014:.022,gleam,8)
  }
  for(const s of [-1,1]){
    const e=width*s
    lock([[s*.05,1.194,.31],[.52*e,1.072,.706],[.815*e,.673,.694],[.864*e,.114,.534],[.816*e,young?-.238:-.598,.413]],.146)
    lock([[.582*e,.721,.678],[.858*e,.272,.62],[.91*e,-.032,.499],[.772*e,-.314,.519],[.801*e,-.479,.484]],.038,mix(hair,gleam,.25))
    lock([[s*.189,1.234,.421],[s*.679,.978,.731],[e,.48,.53],[1.144*e,.253,.451],[1.119*e,-.01,.324]],.019,gleam)
    if(id===4){
      // Close-cropped chin and wide sideburns, deliberately no curling moustache.
      lock([[s*.921,-.071,.271],[s*.944,-.356,.354],[s*.761,-.662,.486],[s*.411,-.779,.739],[s*.036,-.862,.787]],.173,hair,14)
      for(let j=0;j<5;j++){
        const x=.065+j*.136
        lock([[x*s,-.675+.18*x,.777-.404*x*x],[x*s,-.821+.171*x,.778-.386*x*x],[s*x*.916,-.997+.277*x,.571-.284*x*x]],.122,j%2?mix(hair,gleam,.5):hair)
      }
      lock([[s*.019,-.472,.921],[s*.183,-.456,.911],[s*.341,-.512,.83],[s*.393,-.635,.744]],.073,hair)
      stroke(head,'dc9b66',[front(.54*s,-.268,.009),front(.663*s,-.263,.006),front(.752*s,-.192,.009)],[.001,.017,.002])
    }
    if(id===0){
      const len=1.79
      for(let j=0;j<6;j++){
        const u=j/5
        lock([[s*(.076+.761*u),-.48+.27*u,.716-.51*u*u],[s*(.139+.562*u),-.774+.193*u,.937-.44*u*u],[s*(.082+.509*u),-1+.11*u,1.131-.39*u*u],[s*(.324*u+.068),-len+u*.49,1.496-.281*u*u]],.208,j%2?hair:gleam)
      }
      lock([[s*.02,-.447,1.006],[s*.217,-.448,1.031],[s*.462,-.568,.936],[s*.637,-.525,.801],[s*.692,-.419,.715]],.122,gleam,12)
      lock([[s*.093,-.417,1.026],[s*.317,-.477,1.066],[s*.521,-.594,.962],[s*.673,-.534,.862]],.027,mix(gleam,'fff2c5',.45))
    }
  }
  // Side-parted loose fringe instead of a row of identical scallops.
  const part=id===5?.538:young?.112:id===3?.071:-.221
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const end=s*(.276+.168*i)+part*.49
      const low=(beard?.41:id===5?.349:id===6?.282:id===3?.304:.195)+.08*sin(i*2+s)
      const pts=[[part,.95,.731],[part+.104*s,.791,1.009],[end-s*.118,.476+.042*i,1.04-i*.037],[end,low+.076,.992-i*.085],[end+s*(.11+.05*sin(i)),low,.907-i*.082]]
      lock(pts,(young?.057:.096)+i*.019,i===3?mix(hair,gleam,.33):hair)
      lock(pts.map(([x,y,z])=>[x-.019,y+.012,z+.06]),.013,gleam)
    }
  }
  if(id===4){
    // Brass flip-up goggles above a bandana, reusing the dark glass of the smithy.
    const band=(p,a,v,j,c)=>{p[1]+=.006*sin(2*a)-.009*cos(a);return fade(c,.91+.071*sin(9*a+v))}
    const y=look.cy
    g.loft(head,'b3412e',[[y+.072,.217,.221],[y+.078,.224,.221,0,0,gold],[y+.083,.224,.223],[y+.112,.218,.22],[y+.145,.209,.214],[y+.157,.211,.219,0,0,'743332']],32,band,flesh)
    stroke(head,ink,[[-.511,.677,1.217],[0,.773,1.331],[.511,.677,1.217]],[.051,.087,.051])
    for(const s of [-1,1]){
      dot(head,'4e2733',s*.438,.705,1.119,.431,.419,.222,16)
      dot(head,gold,s*.438,.703,1.211,.379,.375,.197,16)
      dot(head,'2d2238',s*.438,.702,1.289,.319,.307,.159,16)
      dot(head,'32718b',s*.438,.694,1.335,.27,.268,.147,16)
      dot(head,'92e9ef',s*.438-.093,.793,1.464,.081,.048,.019)
    }
    lock([[.921,.663,0],[1.15,.374,-.134],[1.25,-.052,-.24],[1.424,-.204,-.38]],.243,'c93821')
  }
  if(id===5){
    // Wind from the high pass pushes the fringe out of his eyes.
    for(let i=0;i<6;i++){
      const dx=i*.109
      lock([[.68,.638,.774],[.31,.817+.039*i,1.005-.05*i],[-.446,1.001-dx*.35,.831],[-.898,.824-dx*.38,.51],[-1.275+.071*i,.98-dx,.281]],.147,.42*i%2<.66?gleam:hair,10)
    }
  }
  if(id===2){
    for(let i=0;i<7;i++){
      const t=i*.731
      lock([[.58,1.08,-.371],[.844+.35*cos(t),1.356,-.596+.261*sin(t)],[1.217+.39*cos(t),.958,-.676+.341*sin(t)],[1.301+.35*cos(t),.127,-.919+.251*sin(t)],[1.579+.313*cos(t),-.563+.344*cos(t),-.827]],.212,i%2?hair:gleam,13)
    }
    stroke(head,'f2ae51',[[.918,.894,.253],[1.264,1.246,.123],[1.586,1.567,.272]],[.048,.133,.008])
    stroke(head,'3fdabe',[[.862,1.128,.169],[1.198,1.518,.154],[1.141,1.782,.087]],[.046,.115,.005])
  }
  if(id===2||id===6){
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        const k=i*.108
        const len=id===2?1.096:1.991
        lock([[s*.611,.836,.692],[s*(.869+k*.51),.204,.544-k],[s*(.96+k*.36),-.41,.357-k*.6],[s*(.839+k),-.85,.684-k*.7],[s*(1.21+k+.123*sin(4*i)),-len-.23*sin(i*3),1.041-k*.92]],.118,i%2?hair:mix(hair,gleam,.73),13)
      }
    }
  }
  if(id===6)for(let i=-3;i<=3;i++){
    const u=i/3
    stroke(head,gold,[[u*.639,.556,.992-.21*u*u],[u*.794,.941,.871-.213*u*u],[u*1.226,1.81-.398*Math.abs(u),.719-.116*u*u]],[.008,.044,.002],6,9)
    dot(head,glint,u*1.043,1.492-.312*Math.abs(u),.806-.152*u*u,.046,.082,.045)
  }
  if(id===3){
    for(const s of [-1,1])for(const a of [-1,1]){
      const pts=[]
      for(let i=0;i<=20;i++){
        const v=i/20
        pts.push([s*(.937+.072*cos(22*v)*a-.178*v),-.093-1.527*v,.192+.998*smooth(v,.08,.91)+.075*sin(22*v)*a])
      }
      lock(pts,.166,a===1?hair:mix(gleam,hair,.52),24)
    }
  }
  if(id===2||id===3){
    for(const s of id===2?[1]:[-1,1]){
      const x=s*(id===2?.87:.794)
      dot(head,hair,x,.99,-.395,.471,.476,.501,14)
      for(let i=0;i<7;i++){
        const a=i*.917
        lock([[x,.669,-.442],[x+.434*cos(a),.953,-.417+.441*sin(a)],[x+.279*cos(a+.8),1.33,-.42+.267*sin(a+.8)],[x+.029,1.474,-.413]],.118,i%2?hair:gleam)
      }
      stroke(head,gold,[[x*.63,.893,.393],[x*1.31,1.064,.001],[x*1.52,1.08,-.582]],[.021,.049,.011])
    }
  }
  if(id===6){
    for(const s of [-1,1]){
      stroke(head,gold,[front(0,.385,.15),front(s*.364,.449,.169),front(s*.793,.519,.18),[width*1.082*s,.668,.451]],[.022,.024,.019,.01])
    }
    dot(head,gold,0,.434,1.136,.104,.166,.049)
    dot(head,glint,0,.434,1.18,.069,.128,.038)
  }
}
