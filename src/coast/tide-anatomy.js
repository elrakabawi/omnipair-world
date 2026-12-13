// Continuous head, throat, shoulder girdle, chest, pelvis, arms, hocks and
// feet. Cross-sections pass through each joint instead of stacking spheres.
import { rgb } from './atelier.js';
const ink='130e28', ash='261936', dark='382140';

export function trunk(skin, {fox,bat,ram,king,main,trim,coat,light}) {
  const width=fox?.68:bat?.83:ram?1.21:1;
  const hip=fox?.296:bat?.237:ram?.398:.295;
  const shoulder=.686*width, armY=fox?1.81:ram?1.847:bat?1.995:1.92;
  const neckY=fox?2.354:ram?2.234:bat?2.461:2.37, neckZ=fox?.203:ram?.307:.209;
  const joint=(...args)=>skin.joint(...args);
  joint('pelvis',null,0,1,0);
  joint('spine','pelvis',0,1.143,0);
  joint('torso','spine',0,1.402,0);
  joint('head','torso',0,neckY,neckZ);
  joint('eyes','head',0,neckY-.015,neckZ+.332);
  joint('jaw','head',0,neckY-.139,neckZ+.145);
  const H=['head'], T=['torso'], P=['pelvis'];
  const torso=[];
  // Body paint lifts from the dark flanks across the breastbone and mane.
  const belly=(col,under=light)=>(u,v)=>rgb(col).lerp(rgb(under),Math.max(0,v)**4*.68);
  const rows=[
    [.94,-.045,hip*1.7,fox||ram?.342:.288,ash,P],
    [1.045,-.05,hip*1.76,fox||ram?.427:.338,coat,P],
    [1.16,-.041,fox?.474:ram?.644:width*.414,fox||ram?.413:.322,belly(coat),['pelvis','spine',.6]],
    [1.263,-.011,fox?.434:ram?.603:width*(bat?.337:.411),fox?.357:ram?.384:.285,belly(dark),['spine']],
    [1.39,.011,fox?.416:ram?.624:width*.486,fox?.348:ram?.416:.348,belly(coat),['spine','torso',.42]],
    [1.513,.031,fox?.417:ram?.703:width*.572,fox?.361:ram?.475:.391,belly(main),['spine','torso',.85]],
    [armY-.286,.021,width*.618,.408,belly(main),T],
    [armY-.165,.015,width*.684,.45,belly(main),T],
    [armY-.058,0,width*.731,.467,belly(trim),T],
    [armY+.061,-.021,width*.674,.415,belly(main),T],
    [armY+.161,-.044,width*.565,.353,belly(coat),T],
    [armY+.22,.033,fox?.403:ram?.562:width*.388,fox?.384:ram?.373:.316,coat,T],
    [neckY-.166,neckZ*.65,fox?.408:ram?.452:.306,fox||ram?.351:.251,coat,['torso','head',.46]],
    [neckY-.09,neckZ,.392,.314,ink,H],
    [neckY+.024,neckZ+.012,.436,.354,belly(main,ink),H],
    [neckY+.145,neckZ-.003,.421,.345,main,H],
    [neckY+.259,neckZ-.042,.36,.309,main,H],
    [neckY+.362,neckZ-.091,.247,.23,trim,H],
    [neckY+.412,neckZ-.095,.082,.082,main,H],
  ];
  const shoulderOpening=i=>i>3&&i<7||i>13&&i<17;
  for(let k=0;k<rows.length;k++){
    const row=skin.row(20,0,...rows[k],0,1,k>6&&k<10?shoulderOpening:null);
    if(k)skin.stitch(torso[k-1],row,false,k>6&&k<=10?i=>i>=3&&i<7||i>=13&&i<17:null);
    torso.push(row);
  }
  skin.cap(torso.at(-1));
  const bridge=[];
  for(let i=1;i<=5;i++){
    const r=i/6;
    bridge.push(skin.vertex(0,.935-.139*Math.sin(r*Math.PI),-.045+(r*2-1)*(fox||ram?.342:.288),ink,P));
  }
  for(const s of [-1,1]){
    const thigh='leg'+s,knee='knee'+s,paw='paw'+s;
    joint(thigh,'pelvis',s*hip,1,0);
    joint(knee,thigh,s*(hip+.055),.596,.206);
    joint(paw,knee,s*(hip+.063),.152,.048);
    // Each half of the pelvic ring plus the same five underside vertices
    // forms one loop around a thigh. Leave an opening between the knees.
    const leg=Array.from({length:11},(_,j)=>torso[0][(20+s*j)%20]).concat(bridge);
    let top=leg;
    const w=fox?.843:bat?.77:ram?1.249:1;
    const stride=[
      [.882,.013,.034,.252,.249,coat,['pelvis',thigh,.57]],
      [.785,.038,.103,.236,.243,main,[thigh]],
      [.685,.052,.162,.204,.199,main,[thigh,knee,.17]],
      [.595,.055,.206,.173,.178,trim,[thigh,knee,.54]],
      [.512,.059,.133,.167,.19,coat,[thigh,knee,.9]],
      [.413,.062,.025,.175,.175,dark,[knee]],
      [.34,.064,-.042,.147,.148,ink,[knee]],
      [.276,.066,-.052,.139,.144,ash,[knee,paw,.13]],
      [.207,.063,.003,.151,.169,ash,[knee,paw,.32]],
      [.146,.063,.093,.217,.224,dark,[knee,paw,.75]],
      [.085,.065,.14,.254,.251,coat,[paw]],
      [.027,.061,.144,.251,.257,ink,[paw]],
      [.013,.061,.153,.216,.227,ink,[paw]],
    ];
    for(const [y,dx,z,r,d,c,wt] of stride){
      const row=skin.row(16,s*(hip+dx),y,z,r*w*(fox&&y>.61?1.237:1),d*(ram?1.175:fox&&y>.61?1.213:1),c,wt,-1,s);
      skin.stitch(top,row,s>0);
      top=row;
    }
    skin.cap(top,s>0);

    const upper='arm'+s,elbow='elbow'+s,hand='hand'+s,grip='talons'+s;
    joint(upper,'torso',s*shoulder,armY,-.024);
    const inset=fox?.155:0;
    joint(elbow,upper,s*(shoulder+.231-inset),armY-.484,-.143);
    joint(hand,elbow,s*(shoulder+.282-inset),armY-.931,.113);
    joint(grip,hand,s*(shoulder+.288-inset),armY-1.05,.207);
    // Follow the perimeter of a 4x4 cutout in the ribcage. The shoulder
    // runs outwards from this opening, then turns down the upper arm.
    const socket=[];
    for(let i=0;i<4;i++) socket.push(torso[6][(20+s*(3+i))%20]);
    for(let i=0;i<4;i++) socket.push(torso[6+i][(20+s*7)%20]);
    for(let i=0;i<4;i++) socket.push(torso[10][(20+s*(7-i))%20]);
    for(let i=0;i<4;i++) socket.push(torso[10-i][(20+s*3)%20]);
    top=socket;
    const span=[
      [.06,.055,-.017,.219,.282,trim,['torso',upper,.53],.74],
      [.143,.152,-.034,.25,.254,main,['torso',upper,.88],.43],
      [.174,.263,-.073,.235,.213,coat,[upper],.21],
      [.206,.385,-.121,.186,.183,coat,[upper,elbow,.15],.13],
      [.231,.484,-.143,.174,.184,ash,[upper,elbow,.47],0],
      [.243,.572,-.097,.21,.208,dark,[upper,elbow,.89],0],
      [.26,.679,-.029,.244,.224,main,[elbow],0],
      [.274,.787,.05,.197,.192,coat,[elbow],0],
      [.28,.886,.105,.15,.138,ash,[elbow,hand,.23],0],
      [.282,.954,.155,.194,.174,dark,[elbow,hand,.68],0],
      [.288,1.026,.198,.226,.187,ink,[hand,grip,.16],0],
      [.29,1.102,.214,.195,.136,dark,[hand,grip,.74],0],
      [.29,1.135,.238,.127,.127,ink,[grip],0],
    ];
    for(const [dx,h,z,r,d,c,wt,bend] of span){
      const spread=dx-inset*Math.min(h/.46,1);
      const row=skin.row(16,s*(shoulder+spread),armY-h,z,w*r,d,c,wt,2,-s);
      if(bend)for(const id of row){
        const x=skin.brush.p[id*3]*s-shoulder-spread;
        skin.brush.p[id*3+1]+=x*bend;
      }
      skin.stitch(top,row,s<0);
      top=row;
    }
    skin.cap(top,s<0);
  }

}

// A moth has a very different topology. A single taper flows from the
// segmented abdomen, through the wing roots, to a heart-shaped head.
export function mothBody(skin) {
  skin.joint('torso',null,0,1.36,0);
  skin.joint('head','torso',0,1.404,.035);
  skin.joint('eyes','head',0,1.44,.4);
  skin.joint('tail','torso',0,1.014,-.02);
  skin.joint('pennon','tail',0,.693,-.173);
  const H=['head'],T=['torso'];
  let last;
  for(const [h,z,w,d,c,wt] of [
    [-1.04,-.403,.018,.016,'69f1ce',['pennon']],
    [-.865,-.28,.109,.094,'267687',['pennon']],
    [-.731,-.217,.141,.102,'584297',['tail','pennon',.69]],
    [-.63,-.152,.143,.131,'b571bd',['tail','pennon',.32]],
    [-.534,-.091,.188,.181,'583482',['tail']],
    [-.413,-.061,.202,.231,'ab72ca',['torso','tail',.6]],
    [-.341,-.023,.225,.237,'271440',T],
    [-.224,-.015,.341,.294,'6f4094',T],
    [-.136,.023,.4,.329,'472363',['torso','head',.56]],
    [.021,.026,.441,.383,'24103c',H],
    [.14,.014,.421,.364,'492463',H],
    [.25,-.018,.395,.328,'7d4aa6',H],
    [.351,-.032,.292,.247,'a171c1',H],
    [.398,-.052,.186,.13,'7c499b',H],
    [.421,-.056,.052,.055,'5a378b',H]
  ]){
    const row=skin.row(20,0,1.36+h,z,w,d,c,wt);
    if(last)skin.stitch(last,row);
    else skin.cap(row,true);
    last=row;
  }
  skin.cap(last);
}
