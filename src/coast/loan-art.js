// The anchor holds amber crystals. The font and the gate take the same silver crescents.
// Nothing here advances the quest or keeps time for a loan.
import {etching} from './parting.js';
import * as T from 'three';
import { Brush, U, V, rgb, pi, sin, cos } from './atelier.js';
import { aura } from './sea-magic.js';
import { heightAt } from './land.js';

const ink = '221c3b', slate = '413760', teal = '076170', jade = '2f998c';
const bronze = '874049', brass = 'ce7836', gold = 'ffca62', ivory = 'fff1c0';
const amber = rgb('ff9219').multiplyScalar(1.39), ice = rgb('37e4fa').multiplyScalar(1.24);
const glint = rgb('fff4c2').multiplyScalar(1.18), coral = rgb('ff3935').multiplyScalar(1.21);
const flat = [pi / 2, 0, 0];
const smooth = T.MathUtils.smoothstep;
const sides = [-1, 1];

function stand(parent, vault) {
  const b = new Brush();
  // Footings sunk into the slope, cut stone, a belt of enamel and a fluted lip.
  b.post(ink, 0, -.16, 0, 1.13, 1.28, .54, 10)
    .post(slate, 0, .12, 0, 1.02, 1.17, .18, 10)
    .post(brass, 0, .215, 0, .93, 1.02, .052)
    .post(ink, 0, .37, 0, .7, .9, .29)
    .post(vault ? bronze : teal, 0, .625, 0, .98, .68, .42, 20)
    .post(gold, 0, .83, 0, 1.03, .99, .064, 20)
    .post(ink, 0, .903, 0, .98, 1.04, .098, 20)
    .post(vault ? '9b3c27' : '0f99b2', 0, .96, 0, .92, .92, .034, 20)
    .ring(vault ? amber : ice, 0, .988, 0, .74, .021, flat);
  for (let i = 0; i < 20; i++) {
    const a = i * pi / 10, x = sin(a), z = cos(a);
    b.line(i % 2 ? gold : brass, [.72*x,.45,.72*z], [x,.83,z], .029, .058, 4);
    b.petal(i % 2 ? ivory : gold, .838*x,.627,.838*z, .075,.115,.07, [0,a,0]);
    if (!(i % 2)) b.petal(vault ? amber : ice, .868*x,.345,.868*z, .083,.094,.054, [0,a,0]);
  }
  return b.mesh(parent);
}

// Suspended instruments turn like a compass. The two ornamented rings flank the same three sockets.
function instrument(parent, vault) {
  const base = stand(parent, vault);
  const wheel = new T.Group();
  parent.add(wheel);
  const b = new Brush(), accent = vault ? amber : ice;
  b.ring(ink, 0,0,0, 1.176,.123).ring(brass, 0,0,0, 1.293,.047)
    .ring(gold, 0,0,0, 1.08,.032).ring(vault ? bronze : teal, 0,0,0, .978,.02);
  for (let i = 0; i < 36; i++) {
    const a = i * pi / 18, major = i % 9 === 0;
    b.petal(i % 3 ? brass : gold, 1.33*sin(a),1.33*cos(a),0,
      major ? .136 : .05, major ? .31 : i % 3 ? .082 : .145,.069, [0,0,-a]);
    if (major) b.petal(accent, 1.4*sin(a),1.4*cos(a),.044, .087,.17,.061, [0,0,-a]);
  }
  for (const s of sides) {
    // Swept brass fins and silk knots below the earpieces.
    for (let j = 0; j < 5; j++) {
      const a = .39 + j * .19;
      b.petal(j % 2 ? gold : vault ? 'd04327' : jade, s*1.35*cos(a),1.35*sin(a),0,
        .097,.437-.044*j,.078, [0,0,-s*(1.05-.1*j)]);
    }
    b.line(brass,[s*1.42,0,0],[s*1.42,-.63,0],.014);
    b.petal(gold, s*1.42,-.57,0, .081,.12,.079);
    b.petal('d72832', s*1.42,-.785,0, .076,.2,.077, [0,0,.05],.044);
    if (vault) {
      // Flukes of an anchor cast into the lower half.
      b.line(gold,[0,-.72,0],[s*.53,-.55,0],.06,.034);
      b.petal(gold, s*.54,-.526,0,.135,.135,.053,[0,0,.31*s]);
    }
  }
  if (vault) {
    b.line(brass,[0,-.74,0],[0,.68,0],.053)
      .line(gold,[-.32,.58,0],[.32,.58,0],.044)
      .ring(gold,0,.789,0,.129,.039);
  } else {
    // A little hourglass below the sockets.
    for (const s of sides) {
      b.line(gold,[-.22,-.609+.217*s,0],[.22,-.609+.217*s,0],.035);
      b.petal(ice,0,-.609+.104*s,0,.151,.121,.064);
      b.line(brass,[s*.187,-.39,0],[-s*.187,-.83,0],.023);
    }
  }
  b.mesh(wheel);
  return {wheel,base};
}

function clasp(wheel) {
  const b = new Brush();
  // Sliding bars visibly enclose the pledged gems while leaving all three countable.
  for (const s of sides) {
    for (const x of [.319,.946]) {
      const h = Math.sqrt(1.17**2 - x*x);
      b.line(brass, [s*x,-h,.303], [s*x,h,.303], .033)
        .petal(gold, s*x,0,.303,.061,.18,.057);
    }
    b.line(gold,[0,-.58,.30],[s*.95,-.49,.30],.042,.024);
    b.line(gold,[0,.58,.30],[s*.95,.48,.30],.042,.024);
  }
  b.ring(ink,0,-.528,.352,.153,.065).ring(gold,0,-.528,.39,.153,.04)
    .box(ink,0,-.72,.36,.53,.413,.126).box(gold,0,-.72,.442,.453,.338,.052)
    .petal(ink,0,-.69,.481,.077,.083,.03).box(ink,0,-.772,.488,.057,.108,.023);
  return b.mesh(wheel);
}

function clockFace(wheel) {
  // Draw only the remaining sector, using the mission's saved tide, even after a reload.
  const segments = 120;
  const ring = new T.Mesh(new T.RingGeometry(1.132,1.225,segments,1,pi/2),
    new T.MeshBasicMaterial({ color: ice, side: T.DoubleSide }));
  ring.position.z = .127;
  wheel.add(ring);
  const hand = new Brush().petal(glint,0,1.175,.166,.082,.18,.058).mesh(wheel);
  return (remaining, total) => {
    ring.visible = hand.visible = remaining > 0 && total > 0;
    if (!ring.visible) return;
    const fraction = Math.min(1, remaining / total);
    ring.geometry.setDrawRange(0, 6*Math.ceil(segments*fraction));
    ring.material.color.copy(fraction <= .25 ? coral : ice);
    hand.rotation.z = 2*pi*fraction;
  };
}

function tideGate(parent) {
  // The approach bends south of the windmill. Keep the space between the piers clear for the fight.
  parent.rotation.y = -1.01;
  const b = new Brush();
  const arch = (color, radius, thickness, z) =>
    b.shape(new T.TorusGeometry(radius,thickness,8,36,pi), color, 0,2.14,z);
  arch(ink,2.068,.234,0);
  arch(teal,2.093,.152,.148);
  arch(gold,1.875,.051,.156);
  arch(brass,2.296,.065,0);
  for (let i = -12; i <= 12; i++) {
    const a = i*pi/25;
    b.petal(i % 3 ? gold : ice, 2.098*sin(a),2.14+2.098*cos(a),.296,
      .078,i % 3 ? .103 : .216,.043,[0,0,-a]);
    b.petal(i % 3 ? brass : gold, 2.32*sin(a),2.14+2.32*cos(a),0,
      .093,i % 3 ? .174 : .37,.11,[0,0,-a]);
  }
  for (const s of sides) {
    const x = s*2.08;
    b.post(ink,x,.02,0,.549,.728,1.17,8)
      .post(brass,x,.61,0,.474,.569,.113,8)
      .post(teal,x,1.47,0,.309,.437,1.69,8)
      .post(ink,x,2.217,0,.483,.359,.381,8)
      .post(gold,x,2.419,0,.479,.5,.088,8)
      .line(gold,[x,.66,.433],[x,2.2,.341],.041)
      .petal(ink,x,1.412,.39,.237,.551,.095)
      .petal(ice,x,1.412,.463,.135,.357,.075);
    for (let j = 0; j < 6; j++) {
      b.petal([brass,gold,jade][j%3], s*(2.14+j*.07),2.46+j*.18,0,
        .147,.33+.088*j,.144,[0,0,s*(j*.116-1.02)]);
    }
    b.line(bronze,[x,2.68,0],[s*3.13,2.97,0],.08,.045)
      .line(brass,[s*3,2.89,0],[s*3,2.115,0],.021)
      .post(ink,s*3,2.139,0,.093,.289,.151,8)
      .post(brass,s*3,2.034,0,.275,.203,.065,8)
      .post('f46928',s*3,1.925,0,.179,.226,.181,8)
      .post(amber,s*3,1.79,0,.226,.211,.12,8)
      .post('f68237',s*3,1.658,0,.211,.14,.153,8)
      .post(ink,s*3,1.531,0,.222,.094,.123,8)
      .post(gold,s*3,1.48,0,.112,.085,.061,8)
      .petal('db283a',s*3,1.275,0,.087,.255,.073,[0,0,.1],.062);
    for (let j=0; j<8; j++) {
      const a = pi*j/4, point = (y,r) => [s*3+r*sin(a), y, r*cos(a)];
      b.line(bronze,point(2.023,.204),point(1.85,.236),.022,.016,4)
        .line(ink,point(1.85,.236),point(1.56,.185),.016,.022,4);
    }
  }
  b.mesh(parent);
  const tines = new Brush();
  for (let i = -4; i <= 4; i++) {
    const x = i*.39;
    tines.line(i % 2 ? bronze : brass,[x,0,0],[x,-1.59,0],.035,.023)
      .petal(coral,x,-1.62,0,.073,.222,.057);
  }
  const grille = tines.mesh(parent);
  const rack = new Brush()
    .box(ink,0,0,-.043,3.74,.197,.15).box(brass,0,0,.04,3.67,.054,.046);
  for (const s of sides) {
    rack.petal(gold,s*1.264,0,0,.165,.323,.117)
      .line(ink,[s*1.37,0,0],[s*1.84,.39,0],.107,.033);
  }
  const beam = rack.mesh(parent);
  // Test both piers and the raised lintel against the shoulder camera's sightline.
  // Hide the whole foreground arch together, including the lanterns and the seal rack.
  const centres = [-2.08,0,2.08].map(x => new V(x,0,0)
    .applyQuaternion(parent.quaternion).add(parent.position));
  function obstructs(eye, feet) {
    if (!eye) return false;
    const dx = eye.x-feet.x, dz = eye.z-feet.z, length = Math.hypot(dx,dz);
    for (const p of centres) {
      const x = p.x-feet.x, z = p.z-feet.z;
      if (length < .25) return false;
      const along = (dx*x+dz*z)/length;
      if (along < .12 || along > length+.85) continue;
      const side = Math.abs(dx*z-dz*x)/length;
      if (side < 1.88 && feet.y+1.4+(eye.y-feet.y-1.4)*along/length < p.y+5.2) return true;
    }
    return false;
  }
  return { beam, grille, obstructs };
}

const gemTray = [-1,0,1].map(s => new V(.64*s,s ? -.049 : .138,.138));
const gateTray = [-1,0,1].map(s => new V(.79*s,0,.137));

function tokens(parent, crystals, tray) {
  const mount = new Brush(), token = new Brush();
  for (const {x,y} of tray) {
    if (crystals) {
      mount.petal(ink,x,y,0,.291,.445,.103);
      for (const s of sides) for (const t of sides)
        mount.line(gold,[x+s*.257,y,.056],[x,y+t*.41,.056],.026);
    } else {
      mount.line(ink,[x,y,.081],[x,y,-.079],.338,.338,18)
        .ring(gold,x,y,.067,.329,.028)
        .ring('46709a',x,y,.081,.243,.018);
    }
  }
  mount.mesh(parent);
  if (crystals) {
    token.petal('ed4c0b',0,0,0,.217,.365,.161)
      .petal(amber,0,.022,.043,.192,.322,.16)
      .petal(glint,-.047,.051,.128,.066,.228,.079,[0,0,-.155]);
  } else {
    const moon = new T.Shape();
    moon.moveTo(.091,.191);
    moon.bezierCurveTo(-.28,.319,-.322,-.27,.085,-.198);
    moon.quadraticCurveTo(.182,-.172,.206,-.081);
    moon.bezierCurveTo(-.015,-.166,-.139,.106,.091,.191);
    token.line(teal,[0,0,.071],[0,0,-.066],.283,.283,24)
      .ring(ice,0,0,.071,.254,.027)
      .ring(brass,0,0,0,.286,.024)
      .shape(new T.ShapeGeometry(moon,9),glint,0,0,.082)
      .petal(ice,.107,.071,.084,.042,.079,.017)
      .petal(glint,.107,.071,.084,.072,.024,.017);
  }
  const first = token.mesh(parent);
  return tray.map((slot,i) => {
    const piece = i ? first.clone() : first;
    if (i) parent.add(piece);
    return { piece, slot };
  });
}

// Coins and crystals travel in opposite directions on repayment and recovery.
// Capture the point of departure for deposits. Outgoing payments follow a running player.
function transfer(items, held, age, player, lost = false) {
  for (let i = 0; i < items.length; i++) {
    const { piece, slot } = items[i];
    const progress = smooth(age, i*.14, i*.14 + .73);
    const inSocket = held ? progress : 1-progress;
    piece.visible = inSocket > 0;
    if (!piece.visible) continue;
    piece.position.copy(slot);
    const arc = sin(inSocket*pi);
    if (lost) {
      piece.position.y -= .87*progress;
      piece.position.x *= 1-progress;
    } else if (inSocket < 1) {
      piece.position.lerp(player,1-inSocket);
      piece.position.y += (.73+.08*i)*arc;
      piece.position.x += (i-1)*.78*arc;
      piece.position.z += .33*arc;
    }
    piece.rotation.y = arc*(i-1)*.64;
    piece.scale.setScalar(smooth(inSocket,0,.24)*(1+.34*arc));
  }
}

function bank(b, x, y, z, seed) {
  // Clumps of coral sea thrift around the stones. No calls into the landscape RNG.
  for (let j = 0; j < 14; j++) {
    const a = j*2.4+seed, h = .29+.175*sin(11*a);
    b.petal(['145059','1d785a','65a538'][j%3], x+.26*sin(a),y+h*.44,z+.26*cos(a),
      .104,h,.068,[.53,a,.29*sin(a)],.044);
    if (j % 3) continue;
    const dx = x+.29*sin(a), dz = z+.29*cos(a), top = y+.33+h;
    b.line('246253',[x,y,z],[dx,top,dz],.019,.012,4);
    for (let i = 0; i < 5; i++) {
      const t = a+2*pi*i/5;
      b.petal(j % 2 ? 'fe3944' : 'ff7436',dx+.085*sin(t),top,dz+.085*cos(t),
        .081,.073,.132,[.38,t,.31]);
    }
    b.rock(gold,dx,top+.052,dz,.067,.043,.067);
  }
}

// Keep the stream of lights on the walkable south side of the island tower.
function causeway({pledge, borrow, gate}, watchCamera) {
  const b = new Brush(), origin = pledge.position;
  const ground = (x,z) => heightAt(x+origin.x,z+origin.z)-origin.y;
  const from = borrow.position.clone().sub(origin), to = gate.position.clone().sub(origin);
  const west = new T.LineCurve3(new V(),from);
  const east = new T.CatmullRomCurve3([from, new V(from.x+4,0,1.34),
    new V(to.x-7,0,2.24), new V(to.x-3,0,.99), to]);
  const p = new V(), tangent = new V();
  for (const route of [west,east]) {
    const count = route === west ? 8 : 24;
    for (let i = 1; i < count; i++) {
      route.getPointAt(i/count,p);
      const x = p.x, z = p.z;
      b.rock(i%3 ? 'cd996a' : 'b68165',x,ground(x,z)-.082,z,
        .595,.147,.47+.23*sin(i*3.6),[0,.23*sin(i*8),0]);
      for (const s of sides) {
        const u = x+.36*sin(i*4), v = z+s*(.91+.235*cos(i*1.7));
        b.rock(i%2 ? '726075' : 'ad7771',u,ground(u,v)-.045,v,.35,.143,.282,[0,i,0]);
        if (!(i % 5) || (s === -1 && i % 4 === 2)) bank(b,u,ground(u,v),v,i);
      }
    }
  }
  for (const {x,z} of [new V(),from,to]) {
    const r = x === to.x ? 2.47 : 1.28;
    for (let i = 0; i < 12; i++) {
      const a = i*pi/6, u = x+r*sin(a), v = z+r*cos(a);
      b.rock(i%2 ? '554563' : '80627a',u,ground(u,v)-.058,v,.54,.197,.382,[0,a,0]);
      if (i % 3 !== 0) bank(b,u,ground(u,v),v,a);
    }
  }
  b.mesh(pledge).onBeforeRender = watchCamera;
  const arrow = new Brush();
  for (const s of sides)
    arrow.petal(teal,s*.134,-.038,0,.114,.087,.279,[0,-s*.706,0])
      .petal(ice,s*.134,.029,0,.079,.067,.233,[0,-s*.706,0]);
  arrow.petal(glint,0,0,.194,.073,.082,.124);
  const first = arrow.mesh(pledge);
  const lights = [first];
  for (let i=1; i<9; i++) {
    const light = first.clone();
    lights.push(light);
    pledge.add(light);
  }
  return (time, next, ready) => {
    const route = next === 'borrow' || next === 'withdraw' ? west :
      next === 'gate' || (next === 'repay' && ready) ? east : null;
    const reverse = next === 'withdraw' || next === 'repay';
    const count = !route ? 0 : route === west ? 3 : 9;
    for (let i = 0; i < lights.length; i++) {
      const light = lights[i];
      light.visible = i < count;
      if (!light.visible) continue;
      const t = (i + (time*.89)%1)/count;
      const u = reverse ? 1-t : t;
      route.getPointAt(u,p);
      route.getPointAt(Math.min(1,u+.004),tangent).sub(p);
      light.position.set(p.x,ground(p.x,p.z)+.46+.046*sin(i+time*4),p.z);
      light.rotation.y = Math.atan2(tangent.x,tangent.z) + (reverse ? pi : 0);
      light.scale.setScalar(smooth(Math.min(t,1-t),0,1.05/count));
    }
  };
}

export function createLoanArt(sites) {
  const { pledge, borrow, gate } = sites;
  const { wheel: vault, base: altar } = instrument(pledge,true);
  const { wheel: dial, base: font } = instrument(borrow,false);
  const drawing=etching(vault);drawing.visible=false;
  const lock = clasp(vault), clock = clockFace(dial);
  const { beam, grille, obstructs } = tideGate(gate);
  const gems = tokens(vault,true,gemTray), seals = tokens(dial,false,gemTray);
  const fare = tokens(beam,false,gateTray);
  // Keep a reference to the gameplay eye, ignoring the orthographic shadow pass.
  let eye;
  const route = causeway(sites, (_renderer,_scene,camera) => {
    if (camera.isPerspectiveCamera) eye = camera.position;
  });
  const vaultGlow = aura(vault,0,0,.32,amber,3.83);
  const fontGlow = aura(dial,0,0,.32,ice,3.83);
  const gateGlow = aura(beam,0,0,.32,ice,4.12);
  const pack = new V(), start = new V();
  const small = matchMedia('(max-height: 500px), (max-width: 600px)');
  let story, past, previous, event, since;

  function face(wheel, base, feet, t) {
    const p = wheel.parent.position;
    const view = eye ?? feet;
    const x = view.x-p.x, z = view.z-p.z;
    wheel.rotation.y = Math.atan2(x,z);
    // Fold the dial into its basin as the camera crosses behind it. No new collision or camera rules.
    const dx = view.x-feet.x, dz = view.z-feet.z, length = Math.hypot(dx,dz);
    const behind = length - (dx*x + dz*z)/(length || 1);
    const lateral = Math.abs(x*dz-z*dx)/(length || 1);
    const fold = smooth(length, .1,1) * smooth(behind, -.14,.82) *
      (1-smooth(lateral,1.41,2.24)) * (1-smooth(behind-length,1,2.4));
    const scale = (small.matches ? .86 : 1)*(1-fold);
    wheel.visible = fold < .99;
    wheel.scale.setScalar(Math.max(.01,scale));
    wheel.position.y = .941+scale*(1.299+.048*sin(t*1.76));
    base.position.y = -.8*fold;
  }

  return {
    sync(mission, completed) {
      story = mission;
      past = completed;
      previous = past ? null : mission.next()?.id;
      event = null;
    },
    update(time, feet) {
      const dx = feet.x-borrow.position.x, dz = feet.z-borrow.position.z;
      const near = dx*dx+dz*dz < 90**2;
      pledge.visible = borrow.visible = gate.visible = near;
      const step = past ? null : story.next();
      const next = step?.id;
      if (!near) {
        previous = next;
        event = null;
        return;
      }
      if (next !== previous) {
        event = next === 'pledge' ? 'lost' : previous;
        previous = next;
        since = time;
        start.copy(feet);
      }
      const { loan, loanTotal, seals: carried } = story.state;
      const open = past || story.done('gate');
      if (open && obstructs(eye,feet)) gate.visible = false;
      const held = !past && story.state.collateral > 0;
      const repaid = past || story.done('repay');
      const issued = !past && story.done('borrow') && !repaid;
      const t = time*U.breeze.value;
      const age = event && U.breeze.value ? time-since : Infinity;
      face(vault,altar,feet,t);
      face(dial,font,feet,t);
      drawing.visible=repaid&&!held;
      if(drawing.visible)drawing.scale.setScalar(event==='withdraw'?.28+.72*smooth(age,.12,.71):1);
      const lift = open ? event === 'gate' ? smooth(age,.77,1.39) : 1 : 0;
      beam.position.y = 2.02 + lift*1.56;
      grille.position.y = beam.position.y;
      grille.visible = lift < 1;
      grille.scale.y = Math.max(.001,1-lift);

      const lost = event === 'lost';
      const gemTime = lost || event === 'pledge' || event === 'withdraw' ? age : Infinity;
      const sealTime = event === 'borrow' || event === 'repay' ? age : Infinity;
      const gateTime = event === 'gate' ? age : Infinity;
      if (gemTime < 1.02 || sealTime < 1.02 || gateTime < 1.02) {
        const entering = event === 'pledge' || event === 'repay' || event === 'gate';
        pack.copy(entering ? start : feet);
        pack.y += 1.48;
        const destination = gateTime < 1.02 ? beam : gemTime < 1.02 ? vault : dial;
        destination.worldToLocal(pack);
      }
      transfer(gems,held,gemTime,pack,lost);
      transfer(seals,!issued,sealTime,pack);
      transfer(fare,open,gateTime,pack);

      const close = held && !repaid ? smooth(gemTime,.66,1.12) :
        event === 'repay' ? 1-smooth(age,.62,1.16) : 0;
      lock.visible = close > 0;
      lock.scale.y = Math.max(.001,close);
      clock(issued ? loan : 0,loanTotal);
      const pulse = .29+.079*sin(t*3);
      const funded = carried >= (step?.cost?.seals ?? 0);
      vaultGlow.material.color.copy(lost && age < 1 ? coral : amber);
      vaultGlow.material.opacity = next === 'pledge' || next === 'withdraw' ? pulse : held ? .131 : .028;
      fontGlow.material.color.copy(issued && loan < loanTotal*.25 ? coral : ice);
      fontGlow.material.opacity = next === 'borrow' || (next === 'repay' && funded) ? pulse : .066;
      gateGlow.material.opacity = next === 'gate' ? pulse : .074;
      route(t,next,funded);
    },
  };
}
