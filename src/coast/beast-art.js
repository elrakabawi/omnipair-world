// The Hollow carries the shore's lost colours on wing, mane and horn.
import { TideSkin, rig } from './tide-skin.js';
import { trunk, mothBody } from './tide-anatomy.js';
import * as T from 'three';
import { Brush, rgb, sin, cos, pi } from './atelier.js';

const ink = '120f28', midnight = '282047', plum = '532753', wine = '8c1947';
const fire = 'ed4241', coral = 'ff8955', gold = 'e9a543', brass = '985035';
const ivory = 'fff0c5', shell = 'cd9d83', teal = '157184', jade = '30cdb8';
const sides = [-1, 1];
const luminous = c => rgb(c).multiplyScalar(1.32);
const light = luminous('ffe49a'), ice = luminous('41ecff'), red = luminous('ff3f36');
const blend = T.MathUtils.smoothstep;
const eye = new T.SphereGeometry(1, 14, 8);
const dot = new T.SphereGeometry(1, 8, 5);

function sweep(b, colour, path, n = 8) {
  let c = rgb(colour);
  for (let i = 0; i < path.length; ++i) {
    const [x, y, z, w, d = w, tint] = path[i];
    if (tint) c = typeof tint === 'string' ? rgb(tint) : tint;
    const a = path[i - 1] || path[i], h = path[i + 1] || path[i];
    const dx = h[0] - a[0], dy = h[1] - a[1], dz = h[2] - a[2];
    const flat = Math.hypot(dx, dy) || .001;
    const r = Math.hypot(flat, dz), tx = dx / flat, ty = dy / flat;
    const taper = (a[3] - h[3]) / r;
    const start = b.f.length;
    for (let j = 0; j < n; j++) {
      const u = cos(2 * pi * j / n), v = sin(2 * pi * j / n);
      const q = -dz / r * v, l = flat / r * v;
      b.p.push(x + ty * w * u + tx * d * q, y - tx * w * u + ty * d * q, z + d * l);
      const radial = d / Math.max(.001, w);
      const nx = ty * radial * u + tx * q + taper * dx / r;
      const ny = -tx * radial * u + ty * q + taper * dy / r;
      const nz = l + taper * dz / r;
      const norm = Math.hypot(nx, ny, nz) || 1;
      b.n.push(nx / norm, ny / norm, nz / norm);
      b.c.push(c.r, c.g, c.b);
      b.f.push(0);
      if (j > 1 && w > .01) {
        if (!i) b.i.push(start, start+j, start+j-1);
        if (i === path.length-1) b.i.push(start, start+j-1, start+j);
      }
      if (i) {
        const k = start + j, m = start + (j + 1) % n;
        b.i.push(k - n, k, m, k - n, m, m - n);
      }
    }
  }
}

function mount(b, parent, name, x = 0, y = 0, z = 0) {
  const part = b.mesh(parent, x, y, z);
  part.name = name;
  return part;
}

function eyes(skin, tint, wisp = false) {
  // Socket, iris and pupil share the same convex lens. A single surface
  // keeps the painted iris intact when it narrows during a windup.
  const b=new Brush();
  const rings=[
    [.049,.065,.064,ink],
    [wisp?.627:.166,.789,.059,ink],
    [wisp?.661:.206,.817,.057,tint],
    [.91,.93,.035,tint],
    [1,1,.021,wisp?gold:tint],
    [1.08,1.13,.016,ink],
    [1.22,1.33,-.009,ink],
    [1.31,1.37,-.053,ink],
  ];
  for(const s of sides){
    const count=24;
    const x=s*.165,roll=s*(wisp?.189:.351);
    const w=wisp?.099:.129,h=wisp?.133:.055;
    for(let j=0;j<rings.length;j++){
      const [a,d,depth,colour]=rings[j];
      const first=b.f.length;
      for(let i=0;i<count;i++){
        const q=i*2*pi/count;
        const v=h*d*sin(q),u=w*a*cos(q);
        const dx=u*cos(roll)-v*sin(roll);
        const tint=typeof colour==='string'?rgb(colour):colour;
        b.p.push(x+dx, v*cos(roll)+u*sin(roll), depth-s*.318*dx);
        b.c.push(tint.r,tint.g,tint.b);b.f.push(0);
        const k=first+i,l=first+(i+1)%count;
        if(j)b.i.push(k-count,k,l,k-count,l,l-count);
        else if(i>1)b.i.push(first,k-1,k);
      }
    }
    b.shape(dot,light,x-.012,.014,.069,wisp?.022:.009,wisp?.028:.012,.009);
  }
  skin.detail(b,'eyes');
}

// Both wings grow out of the shoulder blades. A pliable wrist folds the
// distal fan, a second joint fans the trailing margin as the downstroke ends.
function flight(skin,b,moth){
  for(const s of sides){
    const [x,y,z]=moth?[.243,1.336,-.113]:[.344,1.909,-.303];
    const wing='wing'+s, wrist='fan'+s, hem='hem'+s;
    skin.joint(wing,'torso',s*x,y,z);
    skin.joint(wrist,wing,s*(x+(moth?.43:1.152)),y+(moth?.21:1.1),z-(moth?.03:.092));
    skin.joint(hem,wing,s*(x+(moth?.303:.486)),y-(moth?.092:.041),z-.045);
    skin.detail(b,wing,(a,h)=>{
      const base=blend(Math.hypot(a,h),.043,moth?.275:.478);
      if(base<1)return ['torso',wing,base];
      if(moth)return h<0?[wing,hem,blend(-h,0,.41)]:[wing,wrist,blend(a,.214,.769)];
      if(h<0 && a<1.23)return [wing,hem,blend(-h,0,.87)*(1-blend(a,.54,1.23))];
      return [wing,wrist,blend(a,.67,1.68)];
    },s);
  }
}
// The reserve moths share two patterns with the pool, the blue moon and the amber sun.
function moonMoth(skin) {
  const b = new Brush();
  mothBody(skin);
  for (const s of sides) {
    sweep(b, '3a215c', [[s*.08, .365, 0, .069], [s*.19, .56, -.04, .046], [s*.37, .703, -.06, .027, .027, gold],
      [s*.493, .68, -.03, .022], [s*.55, .60, .013, .01]], 6);
    b.shape(dot, light, s*.55, .6, .013, .044, .055, .044);
    sweep(b, '5d2782', [[s*.035, .255, .265, .08], [s*.24, .324, .196, .16, .102, '9664bd'],
      [s*.45, .403, .02, .091, .082], [s*.55, .493, -.14, .001, .001, ivory]]);
    sweep(b, gold, [[s*.04, .218, .368, .016], [s*.213, .272, .343, .035],
      [s*.35, .313, .239, .028, .028, ivory], [s*.52, .441, .03, .001]], 6);
    sweep(b, '743188', [[s*.418, .085, .093, .065], [s*.33, -.19, .22, .091, .073, fire],
      [s*.154, -.31, .243, .065, .065, gold], [0, -.31, .276, .006]]);
    for (let i = 0; i < 3; i++) b.petal(ice, s*(.255-i*.042), -.125-.029*i, .299+.028*i, .014, .026, .013, [0, 0, s*.4]);
  }
  b.petal(gold, 0, .278, .388, .109, .171, .044);
  b.petal(ice, 0, .283, .43, .057, .103, .025);
  b.ball(ink, 0,.016,.104,.383,.354,.299);
  for(const s of sides){
    const antenna='antenna'+s;
    skin.joint(antenna,'head',s*.128,1.829,.017);
  }
  skin.detail(b,'head',(x,h)=>['head','antenna'+(x<0?-1:1),blend(h,.347,.544)]);
  eyes(skin,light,true);
  const feet=new Brush();
  for(const s of sides){
    for(let j=0;j<3;j++){
      const h=-.183-j*.093,a=.155-j*.028;
      sweep(feet,'542972',[[s*a,h,.092,.034],[s*(a+.137),h-.141,.203,.029,.024,gold],
        [s*(a+.086),h-.225,.245,.021,.017,ivory],[s*(a+.031),h-.228,.29,.003]],5);
    }
  }
  skin.detail(feet,'torso',(_,h)=>['torso','tail',blend(-h,.28,.731)]);

  const wing = new Brush();
  // Long upper lobe and trailing ribbon of a swallowtail, with an iris and pearl flecks.
  sweep(wing, midnight, [[0, 0, 0, .044, .034], [.24, .152, -.015, .166, .048, '703396'],
    [.47, .33, -.04, .272, .073, 'a957be'], [.713, .46, -.014, .256, .058, '814dc5'],
    [.943, .564, .045, .157, .031, teal], [1.115, .729, .09, .001, .001, jade]], 12);
  sweep(wing, brass, [[.057, .04, .04, .028], [.312, .401, .004, .03, .021, gold],
    [.61, .61, .008, .027], [.878, .664, .075, .023, .019, light], [1.114, .73, .09, .001]], 6);
  for (let j = 0; j<3; j++) {
    const t = j*.124;
    sweep(wing, plum, [[.05, -.03, -.06, .036], [.3+t, -.31+t*1.2, -.068, .13, .051, '5d3996'],
      [.46+t, -.475+t*1.54, -.02, .115, .039, j ? 'a95db4' : teal],
      [.54+t, -.64+t*1.78, 0, .042, .025, j ? coral : jade],
      [.57+t, -.83+t*2.15, .018, .002, .002, ivory]]);
  }
  for (const [r, z, c] of [[.164, .04, ink], [.128, .056, gold], [.099, .072, teal], [.056, .089, ice]]) {
    wing.shape(dot, c, .626, .364, z, r, r*.89, .025, [0, 0, .53]);
  }
  for (let j = 0; j < 4; j++) wing.petal(light, .734+.067*j, .305+.088*j, .067+.016*j, .022, .048, .018, [0, 0, -.41]);
  for (let i=0;i<5;i++){
    const a=.273+i*.139;
    sweep(wing,teal,[[.12,-.024,.002,.017],[a*.84,.118*i-.245,.004,.034,.018,'bf71de'],
     [a,.145*i-.405,.018,.022,.018,i%2?ivory:jade],[a+.043,.14*i-.46,.02,.001]],5);
  }
  flight(skin,wing,true);

  const train = new Brush();
  for (const s of sides) {
    sweep(train, plum, [[s*.073, 0, 0, .096], [s*.171, -.25, -.09, .147, .12, '633698'],
      [s*.2, -.446, -.2, .117, .093, teal], [s*.185, -.58, -.32, .052, .049, jade], [s*.245, -.77, -.44, .002, .002, ice]]);
    train.petal(light, s*.174, -.32, .004, .035, .083, .024);
  }
  skin.detail(train,'tail',(_,h)=>['tail','pennon',blend(-h,.16,.5)]);
}

function crown(b, s) {
  sweep(b, brass, [[s*.245, .25, 0, .139], [s*.44, .49, -.04, .115, .111, gold],
    [s*.673, .61, -.095, .092, .091, shell], [s*.803, .831, -.161, .065, .064, ivory],
    [s*.798, 1.016, -.128, .042], [s*.72, 1.24, .027, .002, .002, light]]);
  sweep(b, gold, [[s*.475, .497, -.08, .085], [s*.454, .768, -.083, .058, .058, ivory],
    [s*.537, .99, -.032, .001]], 7);
  sweep(b, shell, [[s*.72, .69, -.114, .064], [s*1.01, .786, -.13, .046, .046, ivory],
    [s*1.19, .982, -.097, .001]], 7);
  b.petal(ice, s*.632, .858, -.09, .049, .121, .055, [0, 0, -s*.25]);
}

function ramHorn(b, s) {
  const path = [];
  for (let i = 0; i<=16; i++) {
    const t = i/16, a = 5.14*t-.85, r = .412-.25*t;
    path.push([s*(.59+r*sin(a)), .17+r*cos(a), -.1+t*.503,
      .002+.16*(1-t), .002+.16*(1-t), t>.82 ? ivory : i%4 === 1 ? brass : gold]);
  }
  sweep(b, brass, path, 10);
}


// Bristle tips lead away from each cheek, connecting the brows with the
// long shoulder locks. The darker ridge in each tuft keeps the fur legible.
function plume(b,base,tip,w,root,body,end) {
  const [x,y,z]=base;
  const [u,v,k]=tip;
  sweep(b,root,[[x,y,z,w*.56,w*.62], [x*.63+u*.37,y*.63+v*.37-w*.21,z*.63+k*.37,w,w*.78,body],
    [x*.27+u*.73,y*.27+v*.73-w*.24,z*.27+k*.73,w*.52,w*.45,body],[u,v,k,.002,.002,end]],7);
  sweep(b,root,[[x*.8+u*.2,y*.8+v*.2-w*.16,z*.8+k*.2+w*.62,w*.064],
    [x*.566+u*.434,y*.566+v*.434-w*.27,z*.566+k*.434+w*.736,w*.127,w*.069,end],
    [x*.1+u*.9,y*.1+v*.9-w*.14,z*.1+k*.9+w*.25,.001]],5);
}

function mask(skin,type) {
  const fox = type === 'stalker', bat = type === 'vampire', king = type === 'warden';
  const main = fox ? 'c33e2f' : bat ? wine : king ? '342859' : teal;
  const ram = type === 'guardian';
  const trim = fox ? coral : bat ? fire : king ? '8a79c3' : jade;
  const b = new Brush();
  const ears=new Brush(),jaw=new Brush();
  b.ball(ink, 0, -.033, .112, .371, .31, .26);
  for (const s of sides) {
    if (king) crown(b, s);
    else if (bat || fox) {
      // Tall swept ears with a second, warm inner fold.
      sweep(ears, midnight, [[s*.223, .188, -.052, .195, .142], [s*.392, .425, -.095, .176, .117, main],
        [s*.506, .628, -.141, .089, .077], [s*(bat ? .57 : .672), .827, -.044, .001, .001, ink]]);
      sweep(ears, fire, [[s*.276, .267, .04, .067, .064], [s*.398, .443, .023, .112, .042, coral],
        [s*.49, .59, -.04, .05, .036], [s*(bat ? .545 : .626), .766, -.06, .002]]);
      if (bat) ears.petal(gold, s*.477, .311, -.033, .032, .137, .038);
    } else ramHorn(b, s);

    for (let j=0;j<5;j++) {
      const a=j*.111;
      plume(b,[s*.26,.127-a*.64,.117-a*.213],[s*((king?.621:ram?.572:.76)-a*.397),.318-a*1.93,-.238],
        .121-a*.118,midnight,j%2?main:trim,j===0?ivory:j%2?gold:trim);
    }
    for(let j=0;j<3;j++){
      const r=.056*j;
      plume(b,[s*(.17+r),.206,.123-r],[s*(.3+r*1.79),.503-r*1.37,-.338],.096,main,trim,main);
    }
    // Layered cheek plates framing a negative-space mask.
    sweep(b, shell, [[s*.346, .082, .126, .088], [s*.295, -.103, .272, .095, .071, ivory],
      [s*.2, -.228, .308, .071, .063], [s*(bat ? .144 : .101), bat ? -.53 : -.342, .372, .001]]);
    sweep(b, gold, [[s*.018, .016, .333, .021], [s*.147, .097, .335, .067, .058, fox ? coral : ivory],
      [s*.312, .186, .231, .083, .065], [s*.54, .264, .153, .002, .002, trim]]);
    if (fox||bat) {
      const nose=fox?.528:.415;
      sweep(b,fox?ivory:wine,[[s*.13,-.132,.241,.094],[s*.082,-.128,nose-.092,.099,.094,fox?ivory:midnight],
        [s*.041,-.128,nose-.016,.075,.052,fox?shell:ink]]);
      sweep(jaw,ink,[[s*.113,-.114,.176,.093],[s*.073,-.227,.282,.097,.106,fox?shell:plum],
        [s*.034,-.242,nose-.019,.053,.061,fox?ivory:wine]]);
      if(fox)b.petal(ivory,s*.105,-.231,.453,.031,.102,.028);
      for(let j=0;j<3;j++)sweep(b,j===1?gold:ivory,[[s*.236,-.117-.041*j,.277,.02],[s*.381,-.103-.068*j,.225,.018],[s*(.593-.043*j),-.093-.093*j,.174,.001]],5);
    }
    if (bat) {
      sweep(b, ivory, [[s*.084, -.151, .412, .043], [s*.075, -.225, .425, .026], [s*.055, -.335, .414, .002]], 6);
      sweep(b, ink, [[s*.08, .18, .258, .074], [s*.166, .359, .134, .151, .146, midnight],
        [s*.245, .487, -.035, .107, .094, plum], [s*.333, .623, -.297, .002]]);
    }

  }
  if (fox || bat) b.shape(dot, ink, 0, -.094, fox ? .537 : .421, .084, .054, .06);
  else if (ram) {
    b.ball('89545a', 0, -.164, .342, .236, .163, .134);
    b.shape(dot, midnight, 0, -.152, .424, .157, .078, .087);
    for (const s of sides) {
      b.shape(dot, ink, s*.067, -.147, .496, .033, .022, .02);
      b.petal(ivory, s*.158, -.278, .391, .047, .139, .048, [0, 0, -s*.37]);
    }
    b.shape(new T.TorusGeometry(.087, .019, 5, 15), gold, 0, -.247, .485);
  }
  else sweep(b, ivory, [[0, .198, .264, .092], [0, -.067, .313, .088, .125], [0, -.351, .415, .042, .041], [0, -.522, .361, .001, .001, gold]]);
  if (ram) {
    for (const s of sides) {
      sweep(b, gold, [[0, .131, .34, .05], [s*.132, .245, .274, .079], [s*.25, .484, .062, .022, .022, light]]);
    }
    b.petal(jade, 0, .328, .194, .102, .168, .106);
  } else if (king) {
    for (const s of sides) {
      sweep(b, shell, [[s*.04, .184, .302, .087], [s*.164, .339, .279, .068, .051, ivory], [s*.247, .62, .059, .002, .002, light]]);
      for (let i = 0; i<3; i++) b.petal(ice, s*(.325-.032*i), -.113-.048*i, .344+.019*i, .024, .04, .018, [0, 0, -s*.42]);
    }
    b.petal(gold, 0, .331, .29, .126, .381, .095);
    b.petal(ice, 0, .338, .392, .06, .198, .036);
  } else {
    b.petal(gold, 0, .257, .29, .114, .241, .074);
    b.petal(bat ? red : light, 0, .258, .371, .062, .127, .026);
  }

  skin.detail(b,'head');
  if(fox||bat){
    for(const s of sides)skin.joint('ear'+s,'head',s*.241,fox?2.595:2.702,fox?.163:.17);
    skin.detail(ears,'head',(x,h)=>['head','ear'+(x<0?-1:1),blend(h,.22,.481)]);
    skin.detail(jaw,'head',(_,h)=>['head','jaw',blend(-h,.152,.202)]);
  }else{
    const beard=new Brush();
    for(let i=-2;i<=2;i++){
      const a=Math.abs(i);
      plume(beard,[i*.058,-.191,.212],[i*.088,-.49+.086*a,.323],.071,main,trim,ivory);
    }
    skin.detail(beard,'head',(_,h)=>['head','jaw',blend(-h,.191,.384)]);
  }
  eyes(skin,bat?red:king?ice:light);
}

// Each span is a fan of ruled, bowed strips between two fingers. The scalloped
// bottom edge, lighter where the sun passes through, is visible even edge-on.
function batWings(skin) {
  const b = new Brush();
  const fingers = [[.12, -.753, -.144], [.794, -1.302, -.29], [1.455, -.91, -.206], [2.023, -.397, -.054], [2.372, .327, .15]];
  const joint = [1.204, 1.153, -.1];
  const palette = [midnight, wine, 'c51237', 'f42b39', 'fd543c', 'ffc266', wine];
  const bands = [.006, .17, .49, .777, .89, .937, 1];
  const point = new T.Vector3(), tangent = new T.Vector3(), normal = new T.Vector3();
  for (let j = 0; j<fingers.length-1; j++) {
    const a = new T.Vector3(...fingers[j]), h = new T.Vector3(...fingers[j+1]);
    const root = new T.Vector3(...joint);
    const base = b.f.length;
    for (let i = 0; i<=8; i++) {
      const t = i/8, hem = a.clone().lerp(h, t), arch = sin(t*pi);
      hem.y += arch*.279;
      tangent.copy(h).sub(a); tangent.y += cos(t*pi)*pi*.279;
      normal.crossVectors(tangent, point.copy(root).sub(hem)).normalize();
      for (let k = 0; k<palette.length; k++) {
        const f = bands[k];
        point.copy(root).lerp(hem, f);
        point.z -= arch*(.191*sin(f*pi)+.067*f);
        b.p.push(point.x, point.y, point.z);
        b.n.push(normal.x+.31*cos(pi*t), normal.y, normal.z);
        const c = rgb(palette[k]).multiplyScalar(.84+.19*arch);
        b.c.push(c.r, c.g, c.b); b.f.push(0);
        const v = base+i*palette.length+k;
        const prev = v - bands.length;
        if (i && k) b.i.push(prev-1, v-1, v, prev-1, v, prev);
      }
    }
  }
  for (const [x, y, z] of fingers) {
    sweep(b, ink, [[...joint, .083], [(joint[0]+x)/2, (joint[1]+y)/2, (joint[2]+z)/2, .045, .048, plum],
      [x, y, z, .038, .044, brass], [x+(x-joint[0])*.095, y-.167, z+.05, .002, .002, gold]], 6);
  }
  sweep(b, ink, [[0, 0, 0, .15], [.444, .405, .05, .132, .129, midnight], [.825, .934, .035, .115],
    [1.204, 1.153, -.1, .129, .127, plum], [1.482, 1.055, -.025, .087], [2.031, .74, .056, .069, .065, ink], [2.44, .28, .16, .003]]);
  sweep(b, brass, [[1.185, 1.117, -.036, .135], [1.224, 1.307, -.08, .077, .078, gold], [1.399, 1.523, -.078, .001, .001, ivory]]);
  b.petal(red, 1.191, 1.131, .097, .096, .147, .056);
  // Painted rays follow the finger joints as the membrane stretches.
  for(let j=0;j<4;j++){
    const start=fingers[j], end=fingers[j+1];
    for(let k=1;k<=3;k++){
      const t=k*.25,v=sin(pi*t);
      const x=start[0]*(1-t)+end[0]*t,y=start[1]*(1-t)+end[1]*t+.279*v;
      const z=start[2]*(1-t)+end[2]*t;
      const path=[.24,.55,.78,.886].map((f,i)=>[joint[0]*(1-f)+x*f,joint[1]*(1-f)+y*f,joint[2]*(1-f)+z*f-v*(.191*sin(f*pi)+.067*f)+.009,
        [.002,.012,.016,.001][i],.007,[wine,'c01c46',k===2?coral:'ff4851',wine][i]]);
      sweep(b,wine,path,4);
    }
  }
  flight(skin,b,false);
}

function eclipse(torso) {
  const b = new Brush();
  for (let j = 0; j<12; j++) {
    const a = j*pi/6, radius = 1.245;
    for (let i = 0; i<=3; i++) {
      const q = a+.111*i;
      b.line(i === 1 ? light : gold, [radius*sin(q), radius*cos(q), 0],
        [radius*sin(q+.115), radius*cos(q+.115), 0], .038, .038, 5);
    }
    b.petal(j%3 ? gold : light, radius*sin(a), radius*cos(a), 0, .072, j%3 ? .132 : .282, .048, [0, 0, -a]);
    b.petal(ice, 1.088*sin(a+.165), 1.088*cos(a+.165), 0, .031, .08, .027, [0, 0, -a-.165]);
  }
  mount(b, torso, 'halo', 0, 1.364, -.637);
  const tide = new Brush();
  for (let i = 0; i<12; i++) {
    const a = pi*i/6, x = sin(a), y = cos(a);
    const h = i%3 ? .183 : .348;
    tide.petal('574591', 1.546*x, 1.546*y, 0, .103, h, .061, [0, 0, -a]);
    tide.petal(ice, 1.565*x, 1.565*y, .047, .039, h*.77, .055, [0, 0, -a]);
    tide.petal(light, (1.65+h)*x, (1.65+h)*y, 0, .034, .078, .052, [0, 0, -a]);
  }
  mount(tide, torso, 'tide', 0, 1.702, -.661).visible = false;
  const fissure = new Brush();
  for (const s of sides) {
    for (const [a, h] of [
      [[.09, .9, .49], [.23, .812, .505]], [[.23, .812, .505], [.327, .916, .48]],
      [[.327, .916, .48], [.54, .942, .37]], [[.153, .52, .473], [.36, .403, .384]],
      [[.36, .403, .384], [.312, .309, .351]], [[.312, .309, .351], [.471, .243, .264]],
    ]) fissure.line(ice, [s*a[0], a[1], a[2]], [s*h[0], h[1], h[2]], .021, .013, 5);
  }
  mount(fissure, torso, 'cracks',0,-.402,0).visible = false;
}

// Paws have splayed toes, rounded pads and recurved nails. The elbow points
// backwards, wrist forward, and the outer knuckle trails the middle claw.
function paws(skin,{fox,bat,ram,king,main,trim,coat}) {
  const foot=new Brush(), paw=new Brush(), arm=new Brush(), mane=new Brush();
  const w=fox?.843:bat?.77:ram?1.249:1;
  for(let i=-1;i<=1;i++){
    const x=.15*w*i, h=.041*i*i;
    if(ram){
      if(i!==0)sweep(foot,teal,[[i*.134,.071,.214,.081,.175],[i*.144,-.048,.287,.142,.208,midnight],
        [i*.144,-.108,.311,.141,.216,brass],[i*.144,-.138,.309,.132,.209,gold]],10);
    }else{
      foot.shape(dot,main,x,-.045,.259-h,.112*w,.11,.165,[.02,.29*i,0]);
      sweep(foot,brass,[[x,-.027,.33-h,.063],[x+i*.019,-.037,.419-h,.056,.041,ivory],
        [x+i*.033,-.078,.483-h,.032,.027],[x+i*.042,-.122,.509-h,.001]],7);
    }
    if(fox){
      paw.shape(dot,main,x,-.004,.103-h,.087,.083,.126);
      sweep(paw,brass,[[x,.012,.161-h,.053],[x,-.019,.222-h,.047,.038,ivory],
        [x,-.053,.289-h,.001]],6);
      continue;
    }
    sweep(paw,coat,[[x,-.026,.016,.084*w],[x,-.115,.055,.087*w,.082,main],
      [x,-.166,.081,.075*w,.069,brass],[x,-.224+h,.091,.06,.049,ivory],
      [x-i*.007,-.286+h,.118,.036,.031,ivory],[x-i*.013,-.34+h,bat?.265:.216,.001]],7);
    sweep(paw,main,[[x,.064,.071,.019],[x,-.021,.143,.038,.027,trim],[x,-.095,.143,.001]],6);
  }
  if(fox)paw.shape(dot,coat,0,.024,.034,.19,.104,.152);
  else sweep(paw,main,[[-.104*w,.073,0,.083],[-.233*w,.022,.061,.078,.07,coat],
    [-.242*w,-.076,.154,.054,.047,shell],[-.144*w,-.13,.239,.002,.002,ivory]]);
  // Gilded tendon line and cuffs. The rest of the limbs remain exposed.
  for(let j=0;j<2;j++){
    const h=.581+j*.22;
    sweep(arm,brass,[[.25,-h+.049,-.123+.16*j,w*.209,.203],
      [.256,-h,-.092+.159*j,w*.227,.223,gold],[.263,-h-.024,-.071+.161*j,w*.226,.216,ivory],
      [.264,-h-.044,-.059+.167*j,w*.219,.204,main]]);
  }
  for(let i=-1;i<=1;i++){
    const x=.247+w*i*.108;
    sweep(arm,coat,[[x,-.868,.232-i*i*.044,.021],[x,-.788,.227-i*i*.039,.045,.048,trim],
      [x,-.685,.198-i*i*.034,.051,.039,i?main:king?ice:gold],
      [x,-.582,.137-i*i*.041,.013,.018,ivory]]);
  }
  for(let i=0;i<3;i++){
    const a=i*.113;
    const offset=king?.119:fox?-.094:0;
    plume(mane,[.004,.033-a,.229],[.593+offset-a*.462,.284-a*1.86,.041],
      .128,coat,i===1?main:trim,i===2?main:king?ice:ivory);
    if(!ram)plume(mane,[.038,.021-a,.21],[.487+offset-a*.429,.14-a*1.83,.168],
      .081,main,i===1?trim:coat,i===1&&king?ice:gold);
  }
  if(king){
    // A line of clock ticks across each scapula.
    for(let i=0;i<4;i++)mane.petal(i===2?ice:gold,.031+i*.077,-.129+i*.024,.276-i*.009,.03,.062,.028,[0,0,-.386]);
  }
  if(ram){
    mane.shape(eye,teal,.167,-.108,.187,.33,.33,.139);
    mane.shape(new T.TorusGeometry(.256,.032,6,22),gold,.167,-.108,.267);
    mane.shape(dot,ink,.167,-.108,.299,.21,.21,.049);
    for(let i=0;i<8;i++){
      const a=i*pi/4;
      mane.petal(i%2?gold:jade,.167+.156*sin(a),-.108+.156*cos(a),.346,.031,.053,.017,[0,0,-a]);
    }
    mane.petal(light,.167,-.108,.362,.049,.099,.039);
  }
  if(fox)for(let i=0;i<arm.p.length;i+=3)arm.p[i]-=.155;
  const knee=new Brush();
  // A single bright kneecap breaks the sweep of the thigh.
  sweep(knee,coat,[[0,.185,-.074,.047,.075],[0,.079,.069,.142*w,.093,main],
     [0,.029,.105,.164*w,.107,trim],[0,-.032,.111,.157*w,.076,main],
     [0,-.171,-.054,.061,.103,coat]]);
  knee.petal(king?ice:gold,0,.021,.205,.032,.071,.018,[.22,0,0]);
  for(const s of sides){
    skin.detail(foot,'paw'+s,undefined,s);
    skin.detail(paw,'talons'+s,(_,h)=>['hand'+s,'talons'+s,blend(-h,-.055,.061)],s);
    skin.detail(knee,'knee'+s,(_,h)=>['leg'+s,'knee'+s,blend(-h,-.1,.087)],s);
    skin.detail(arm,'arm'+s,(_,h)=>['arm'+s,'elbow'+s,blend(-h,.354,.548)],s);
    skin.detail(mane,'arm'+s,(_,h)=>['torso','arm'+s,blend(-h,.002,.357)*.54+.31],s);
  }
}

function pelt(skin,{fox,king,ram,bat,main,trim,coat}) {
  const b=new Brush();
  const w=fox?.68:ram?1.203:bat?.83:1;
  for(const s of sides){
    // A short bib on the breast, lifting away from a narrower, mobile waist.
    for(let j=0;j<4;j++){
      const h=j*.095;
      plume(b,[s*(.073+h*.449),.102+h,.414+h*.134],
        [s*(.539+h*.724)*w,.061+h*1.768,.227-h*.341],.069,
        coat,j%2?main:trim,j%2?trim:ivory);
    }
    for(let j=0;j<6;j++){
      const a=j*.121;
      plume(b,[s*.16,.407,.231-a*.86],
        [s*(.628+a*.386)*w,.688+a*.776,.084-a*.962],
        .152,coat,j%2?main:trim,j%3===0?ivory:trim);
    }
    // Short chevrons over the breast, drawn against the growth of the
    // mane. Keep a clear dark field behind the amber or blue heart.
    for(let j=0;j<4;j++){
      const a=j*.083;
      sweep(b,j===1?main:coat,[[s*.113,.3+a*.65,.481-a*.151,.024],
        [s*(.248+a*.539)*w,.282+a*.782,.452-a*.229,.083,.062,j%2?trim:main],
        [s*(.441+a*.663)*w,.308+a,.377-a*.441,.075,.054,j%2?main:trim],
        [s*(.679+a*.656)*w,.401+a*1.13,.214-a*.315,.001,.001,king?ice:j%2?gold:ivory]]);
      sweep(b,trim,[[s*.144,.294+a*.772,.494-a*.173,.008],
        [s*.314*w,.286+a*.828,.491-a*.274,.016,.014,king&&j===0?ice:gold],
        [s*(.592+a*.65)*w,.388+a*.902,.305-a*.247,.001]],5);
    }
    for(let i=0;i<3;i++){
      const h=.079*i;
      sweep(b,brass,[[s*.06,.061+h,.416,.009],[s*.205*w,.044+h,.407+h*.332,.026,.019,i===1?trim:gold],
        [s*.39*w,.094+h,.311+h*.271,.016,.014,ivory],[s*.51*w,.203+h,.175,.001]],6);
    }
  }
  if(fox){
    // Fur flows from nape to the back of the ribcage, clear of the forelegs.
    for(const s of sides)for(let i=0;i<5;i++){
      const x=i*.083;
      plume(b,[s*x,.719,-.066],[s*(x+.159),.061+.045*sin(i*2.71),-.543+x*.365],.137,coat,i%2?trim:main,i<2?coral:ivory);
      plume(b,[s*(x+.053),.649,.097],[s*(x+.189),.291,.524-x*.473],.131,coat,i%2?ivory:shell,ivory);
    }
    b.petal(ink,0,.486,.472,.169,.23,.089);
    b.petal(gold,0,.486,.523,.146,.216,.071);
  } else {
    b.petal(ink,0,.257,.454,.209,.316,.122);
    b.petal(gold,0,.257,.526,.171,.257,.085);
    b.petal(midnight,0,.257,.579,.138,.214,.064);
  }
  skin.detail(b,'torso');
  const belt=new Brush();
  if(ram){
    // Thick wool above a broad split hoof.
    for(const s of sides)for(let i=0;i<6;i++){
      const x=i*.098;
      plume(belt,[s*(.178+x*.816),.311,.26-x*.548],
        [s*(.318+x),-.194+x*.169,.362-x*.746],.125,coat,i%2?main:teal,i%3?jade:ivory);
    }
  }
  if(bat){
    for(let i=-2;i<=2;i++){
      const x=i*.151,y=.009+.021*i*i,z=.351-.024*i*i;
      belt.shape(dot,gold,x,y,z,.077,.085,.032);
      belt.shape(dot,wine,x,y,z+.027,.053,.059,.016);
      belt.petal(light,x,y,z+.049,.026,.048,.013);
    }
  }
  if(king){
    for(const s of sides){
      for(let i=0;i<3;i++){
        const a=.115*i;
        sweep(belt,brass,[[s*(.077+a),.24,.28-a*.22,.042,.057],
          [s*(.092+a),.109,.343-a*.165,.106,.086,'6949a3'],
          [s*(.091+a*1.31),-.045,.384-a*.31,.084,.062,midnight],
          [s*(.093+a*1.47),-.121,.393-a*.31,.046,.037,gold],
          [s*(.109+a*1.65),-.223+i*.052,.414-a*.421,.001,.001,trim]]);
        belt.petal(i===0?ice:gold,s*(.079+a*1.225),.077,.424-a*.163,.024,.078,.023);
      }
    }
  }
  if(king||bat){
    // Split skirt behind the knees. Free the feet in every combat pose.
    for(const s of sides){
      const joint='train'+s;
      skin.joint(joint,'pelvis',s*.312,1.16,-.163);
      const train=new Brush();
      for(let i=0;i<5;i++){
        const t=.224*i;
        const x=.541-.394*t;
        plume(train,[x*.76,.146,-.229+t*.534],[x*1.65+.196,-.914+.412*t,-.933+t*1.01],.163,brass,i%2?coat:main,trim);
        plume(train,[x*.93,.04,-.193+t*.534],[x*1.38+.135,-.372+.23*t,-.5+t*.834],.089,main,trim,king?ice:gold);
      }
      skin.detail(train,'pelvis',(_,h)=>['pelvis',joint,blend(-h,-.11,.474)],s);
    }
  }
  skin.detail(belt,'pelvis');
  if(fox){
    skin.joint('tail','pelvis',0,1,-.257);
    skin.joint('brush','tail',.685,1.439,-1.025);
    skin.joint('flame','brush',1.178,1.962,-.936);
    const f=new Brush();
    sweep(f,coat,[[0,.047,0,.109],[.227,.083,-.481,.168],[.562,.318,-.71,.283,.282,main],
      [.839,.531,-.793,.342,.328,fire],[1.025,.756,-.771,.329,.324,coral],
      [1.22,1.034,-.628,.286,.281,ivory],[1.263,1.324,-.571,.158,.143],[1.229,1.569,-.423,.001]],12);
    for(let i=0;i<4;i++){
      const t=i*.192;
      plume(f,[.483+t,.302+t,-.543],[1.262+t*.664,.451+t*1.57,-.497],.153,main,i<2?fire:coral,ivory);
      plume(f,[.385+t,.359+t,-.69],[.676+t*.831,.931+t,-.588],.124,fire,i<2?coral:shell,ivory);
    }
    for(let i=0;i<6;i++){
      const a=i*.085;
      plume(f,[.556+a,.274+a,-.502],[1.077+a*.805,.613+a*1.5,-.343],.046,main,i<3?coral:shell,ivory);
    }
    skin.detail(f,'tail',(x,h)=>h<.729?['tail','brush',blend(x,.344,.819)]:['brush','flame',blend(h,.729,1.252)]);
  }
}

const templates=new Map();
export function sculpt(type){
  if(!templates.has(type)){
    const skin=new TideSkin();
    if(type==='wisp') moonMoth(skin);
    else {
      const fox=type==='stalker',bat=type==='vampire',king=type==='warden',ram=type==='guardian';
      const colours={fox,bat,king,ram,
        main:fox?'c94326':bat?'891548':king?'393474':'186371',
        coat:fox?'5d2134':bat?'401336':king?'241836':'122b46',
        trim:fox?coral:bat?'e82a3c':king?'896cc9':jade,light:fox?'ffcc90':bat?'dc2856':king?'5763ac':'46cab1'};
      trunk(skin,colours);
      mask(skin,type);
      paws(skin,colours);
      pelt(skin,colours);
      if(bat)batWings(skin);
    }
    templates.set(type,skin.bake());
  }
  const model=rig(type,templates.get(type));
  if(type==='warden')eclipse(model.getObjectByName('torso'));
  return model;
}
