import * as T from 'three';
import { foregroundPaint, paint, Brush, U, rgb, sin, cos, pi } from './atelier.js';
import { heightAt } from './land.js';
import { aura } from './sea-magic.js';
import { sculpt } from './beast-art.js';
import { clockwork } from './foe-warden.js';

const heart = new T.OctahedronGeometry(1);
// Tint the facets in local space so the hot glint travels as each core turns.
const facets = [], { normal: face, position: point } = heart.attributes;
for (let i = 0; i < face.count; i++) {
  const glint = .89 + .23 * face.getY(i) - .17 * face.getX(i) + .14 * point.getY(i);
  facets.push(glint, glint * glint, glint * 1.1);
}
heart.setAttribute('color', new T.Float32BufferAttribute(facets, 3));

const shadow = new T.CircleGeometry(1, 14).rotateX(-pi / 2);
const tones = new Float32Array(4 * shadow.attributes.position.count);
for (let i = 0; i < tones.length; i += 4) tones.set([.061, .03, .118, i ? 0 : .73], i);
shadow.setAttribute('color', new T.BufferAttribute(tones, 4));
const shade = new T.MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false });
const up = new T.Vector3(0, 1, 0);
const invert = new T.Quaternion(), normal = new T.Vector3();
const sizes = { wisp: 1, stalker: .89, guardian: 1.22, vampire: 1.4, warden: 1.55 };
const colours = { wisp: 'ff9b37', stalker: 'ff872e', vampire: 'ff3155', guardian: 'ffb64e', warden: '4defff' };
const smooth = T.MathUtils.smoothstep;

// A soft contact patch follows the local tangent of the terrain, including on the island.
function contact(model, patch, flying) {
  const { x, y, z } = model.position;
  const ground = flying ? heightAt(x, z) : y;
  patch.position.y = (ground - y + .054) / model.scale.y;
  normal.set(heightAt(x-.4, z) - heightAt(x+.4, z), .8, heightAt(x, z-.4) - heightAt(x, z+.4));
  patch.quaternion.setFromUnitVectors(up, normal.normalize().applyQuaternion(invert));
}

let sparkMesh;
function spell(model, torso, core) {
  if (!sparkMesh) {
    const b = new Brush();
    b.petal(rgb('ffbb4d').multiplyScalar(1.48), 0, 0, 0, .117, .319, .121);
    for (let i = 0; i<5; i++) {
      const a = i*2*pi/5;
      b.petal('ff7056', sin(a)*.095, .195, cos(a)*.095, .046, .201, .044, [.16, a, 0]);
    }
    sparkMesh = b.mesh(new T.Group());
  }
  const bolt = sparkMesh.clone();
  bolt.visible = false;
  model.add(bolt);
  // Use the committed ground mark. This never creates a second hit or alters its timing.
  const start = new T.Vector3(), end = new T.Vector3(), direction = new T.Vector3();
  return (enemy, charge) => {
    const launch = !bolt.visible;
    bolt.visible = enemy.move?.kind === 'targeted' && charge > .64;
    if (!bolt.visible) return;
    const f = (charge - .64) / .36;
    end.copy(enemy.target.position).sub(model.position).applyQuaternion(invert).divide(model.scale);
    if (enemy.kind === 'warden') start.copy(end).addScaledVector(up, 5);
    else if (launch) start.copy(core.position).applyQuaternion(torso.quaternion).add(torso.position);
    bolt.position.lerpVectors(start, end, f);
    bolt.position.y += 3.2*f*(1-f);
    direction.subVectors(start, end); direction.y -= 3.2*(1-2*f);
    bolt.quaternion.setFromUnitVectors(up, direction.normalize());
    bolt.scale.setScalar(enemy.kind === 'warden' ? 2.3 : 1);
  };
}

export function makeCreature(kind, boss = false) {
  const type = boss && kind === 'guardian' ? 'vampire' : kind;
  const fox = type === 'stalker', ram = type === 'guardian';
  const moth = type === 'wisp', bat = type === 'vampire', king = type === 'warden';
  const model = sculpt(type);
  model.traverse(node=>{if(node.material===paint)node.material=foregroundPaint});
  model.scale.setScalar(sizes[type]);
  const part = name => model.getObjectByName(name);
  const chest = part('torso'), pelvis = part('pelvis'), spine = part('spine');
  const skin = part(model.name+'Skin'), hit = skin.material.uniforms.impact;
  // Pose controls describe an artist's line of action at the hip.
  // Split that gesture over the spine, leaving the feet free to plant.
  const torso = moth ? chest : new T.Object3D();
  const head = part('head'), eyes = part('eyes'), tail = part('tail');
  const pair = name => [part(name + '-1'), part(name + '1')];
  const arms = moth ? [] : pair('arm'), legs = moth ? [] : pair('leg');
  const wings = bat || moth ? pair('wing') : [];
  const fans = pair('fan'), hems = pair('hem'), ears = pair('ear'), antenna = pair('antenna');
  const knees = pair('knee'), paws = pair('paw'), elbows = pair('elbow');
  const hands = pair('hand'), talons = pair('talons'), train = pair('train');
  const jaw=part('jaw'), brush=part('brush'), flame=part('flame'), pennon=part('pennon');
  const ember = new T.MeshBasicMaterial({ color: rgb(colours[type]), vertexColors: true });
  const core = new T.Mesh(heart, ember);
  core.position.set(0, moth ? -.35 : fox ? .486 : .257, moth ? .32 : fox ? .584 : .651);
  core.scale.set(.115, fox ? .162 : .197, .104);
  chest.add(core);
  const glow = aura(chest, 0, core.position.y, core.position.z+.095, ember.color, 1.14);
  const patch = new T.Mesh(shadow, shade);
  patch.scale.set(moth ? .835 : 1.012, 1, moth ? .62 : .782);
  model.add(patch);
  const cast = moth || king ? spell(model, chest, core) : null;
  const warden = king ? clockwork(model, torso, head, arms) : null;
  const strideLength = fox ? .39 : bat ? .397 : king ? .445 : .365;
  let facingX=0, facingZ=1;
  const shoulder = new T.Vector3();
  const blade = new T.Quaternion(), groundPitch = new T.Quaternion(), axisX = new T.Vector3(1,0,0);
  // Sample below the foot itself. The tangent under the hip can be off
  // by a whole pad on the sloping ground above the exchange.
  function climb(x,z) {
    const size=model.scale.y,p=model.position;
    const y=heightAt(p.x+size*(x*facingZ+z*facingX),p.z+size*(z*facingZ-x*facingX));
    return T.MathUtils.clamp((y-p.y)/size,-.34,.34);
  }
  // A fox trots on diagonals. Solve the elbow backwards, the hock
  // forwards. At windup the front pair leaves the ground for a pounce.
  function forepaw(i, strideZ, support) {
    const s=i?1:-1;
    const arm=arms[i],elbow=elbows[i],hand=hands[i],claw=talons[i];
    const lift=Math.max(0,-s*cos(stride))*pace;
    shoulder.copy(arm.position).applyQuaternion(chest.quaternion).add(chest.position)
      .applyQuaternion(spine.quaternion).add(spine.position).add(pelvis.position);
    const footZ=.513-strideLength*pace*(lift>0?s*sin(stride):strideZ);
    // Clear the toe while the forelegs fold under the recovering chest.
    const down=shoulder.y-.227-climb(shoulder.x+s*.125,footZ)-.171*lift-.246*support*(1-support);
    const front=footZ-shoulder.z;
    const a=.499, b=.515, d=T.MathUtils.clamp(Math.hypot(front,down),.414,a+b-.001);
    const upper=-.241-Math.atan2(front,down)+Math.acos((a*a+d*d-b*b)/(2*a*d));
    const fold=.761-Math.acos((d*d-a*a-b*b)/(2*a*b));
    const contact=(x,y)=>x+(y-x)*support;
    blade.copy(spine.quaternion).multiply(chest.quaternion).invert();
    blade.multiply(groundPitch.setFromAxisAngle(axisX,upper));
    arm.quaternion.slerp(blade,support);
    elbow.rotation.x=contact(elbow.rotation.x,fold);
    hand.rotation.set(contact(hand.rotation.x,-upper-fold+normal.z+.284*lift),
      contact(hand.rotation.y,s*.126),contact(hand.rotation.z,s*.121-normal.x));
    claw.rotation.x=contact(claw.rotation.x,0);
  }
  let stride = 0, pace = 0, lastX, lastZ, lastMove;
  let age = Infinity, draw = 0, recoil = 0, parried = 0, broken = false;

  // Ease out of the real last pose. Death never participates in targeting.
  const joints=skin.skeleton.bones;
  const rest=joints.map(j=>j.rotation.clone());
  model.userData.release = enemy => {
    cast?.(enemy,0);
    joints.forEach((j,i)=>rest[i].copy(j.rotation));
  };
  model.userData.revive = () => {
    model.scale.setScalar(sizes[type]);patch.visible=true;hit.value=0;broken=false;stride=0;
    joints.forEach((j,i)=>j.rotation.copy(rest[i]));
    pace=draw=recoil=parried=0; lastX=lastZ=lastMove=undefined; age=Infinity;
    eyes.scale.y=1; glow.material.opacity=.24;
  };
  model.userData.bow = t => {
    const bow=smooth(t,.087,.55),fall=smooth(t,.37,.84);
    joints.forEach((j,i)=>j.rotation.copy(rest[i]));
    hit.value=.84*(1-smooth(t,.02,.31));
    chest.rotation.x+=bow*.54-.25*sin(pi*smooth(t,0,.255));
    if(head) head.rotation.x+=.56*bow;
    for(let i=0;i<arms.length;i++){
      const arm=arms[i],s=i?1:-1;
      arm.rotation.x*=1-bow*.88;
      arm.rotation.z+=(s*(king?.91:.59)-arm.rotation.z)*bow;
      arm.rotation.y+=s*bow*.28;
      elbows[i].rotation.x*=1-.68*bow;
      hands[i].rotation.x+=.498*bow;
      talons[i].rotation.x+=.416*bow;
    }
    wings.forEach((w,i)=>{
      const s=i?1:-1;
      w.rotation.z-=s*.547*bow;
      fans[i].rotation.y+=s*.521*bow;
    });
    eyes.scale.y=1-.99*bow;
    glow.material.opacity=.45*(1-fall);
    model.scale.setScalar(sizes[type]*Math.max(.001,1-fall));
    patch.visible=t<.57;
    model.visible=t<.84;
  };

  model.userData.pose = (enemy, time, dt, walk) => {
    const { swing, move, flash } = enemy;
    const charge = swing > 0 ? 1 - swing / move.windup : 0;
    // Read the actual swing clock. A cancelled claw has only the shorter
    // stagger rest, and must never play the forward blow. Reset on retry.
    if (swing > 0) {
      lastMove = move;
      age = Infinity;
    } else if (!enemy.rest) {
      lastMove = null;
      age = Infinity;
    } else if (lastMove && age === Infinity) {
      if (enemy.rest >= lastMove.rest - .12) age = 0;
      else lastMove = null;
    } else age += dt;
    // Hold the silhouette for a beat before the fast stroke. The moth casts
    // as the projectile leaves its body. Melee contact peaks on the hit frame.
    const release = moth ? smooth(charge, .48, .66) : smooth(charge, .75, 1);
    draw = lastMove ? smooth(charge, 0, moth ? .38 : .54)*(1-release) : Math.max(0, draw - dt*8);
    const strike = moth ? release*(1-smooth(charge, .73, 1)) :
      release + 1 - smooth(age, .052, fox ? .34 : king ? .53 : .435);
    const carry = smooth(age, .02, .125)*(1-smooth(age, .125, .323));
    const t = time*U.breeze.value + enemy.index*2.31, breath = sin(t*2.55);
    const braced = swing > 0 || enemy.wave;
    const impact = smooth(flash, 0, .166)*(braced ? .36 : 1);
    recoil = T.MathUtils.damp(recoil, impact, 34, dt);
    // Only the long parry stagger breaks guard. An ordinary sword hit can
    // land during the Warden's swing without cancelling his attack.
    if (enemy.stagger > .4) broken = true;
    if (!enemy.stagger) broken = false;
    parried = T.MathUtils.damp(parried, broken ? smooth(enemy.stagger, 0, .32) : 0, 13, dt);
    // Drive steps by actual displacement, including turns around obstacles.
    const moved = walk && lastX !== undefined ? Math.hypot(model.position.x-lastX, model.position.z-lastZ) : 0;
    lastX = model.position.x;
    lastZ = model.position.z;
    pace = T.MathUtils.damp(pace, moved > .0001 ? 1 : 0, 19, dt);
    stride += Math.min(.3, moved/model.scale.y) * pi/(2*strideLength);
    const step = sin(stride)*pace;

    invert.copy(model.quaternion).invert();
    contact(model, patch, moth);
    hit.value=.95*smooth(flash,.029,.23);
    // Keep the core inside its inlaid mount. It heats up without growing.
    eyes.scale.y = (1 - .92*smooth(sin(t*1.93), .992, 1)*(braced ? 0 : 1))
      *(1 - .31*draw + .13*strike - .42*parried);
    core.rotation.y = t*1.62 + .97*draw;
    glow.material.color.copy(ember.color);
    glow.material.opacity = .24 + .051*breath + .47*draw + .34*strike + .265*impact;
    if (warden) {
      warden(enemy, dt, t, breath, step, pace, draw, strike, age, lastMove?.kind, recoil, parried);
    } else if (moth) {
      // Wings stall in a high V, then clap back as the bolt leaves.
      const hover = sin(t*4.1)*(1-draw);
      torso.position.set(.101*sin(t*3.17)*(1-draw), 1.36 + .11*hover + .208*draw - .14*strike, -.168*draw + .18*strike);
      torso.rotation.set(.16*pace + .32*strike - .233*draw - .42*recoil,
        .126*sin(t*2.12)*(1-draw), .137*sin(t*3.51) + .28*recoil);
      head.rotation.set(-.107*hover+.23*strike,.132*sin(t*2.25),.093*sin(t*1.95));
      pennon.rotation.set(.226*sin(t*4.1-.93)+.322*pace,.307*sin(t*3.38-.71),-.274*hover);
      tail.rotation.set(.26 + .29*hover + .69*pace - .45*draw, .46*sin(t*3.38), .21*sin(t*2.37));
    } else {
      // Fox winds its brush tail opposite the leading claw. The ram dips a
      // horn and leads with one shield, the Vampire folds for a two-hand dive.
      const turn = fox ? .52*draw - .37*strike - .21*carry : ram ? -.36*draw + .416*strike : 0;
      const hunch = fox ? 1.088 - .741*draw - .374*strike - .114*recoil
        : ram ? .246 + .183*draw + .325*strike : -.126*draw + .386*strike;
      torso.position.set(.061*step + .141*turn, 1 + .024*breath + .057*Math.abs(step)
          + (bat ? .082 : fox ? -.207 : -.119)*draw - .097*strike - .097*parried,
        -.136*draw + .179*strike - .113*recoil);
      torso.rotation.set(hunch + (fox?.041:.105)*pace - .273*recoil + .26*parried,
        .12*step + turn, .072*step - .215*turn + .171*recoil, 'YXZ');
      head.rotation.set((fox?-.066-1.044*hunch:.1-.86*hunch) - .066*breath + (ram ? .317 : .064)*draw - .26*recoil + .442*parried,
        -.74*torso.rotation.y, .095*sin(t*1.49) - .217*recoil, 'YXZ');
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        const lead = bat || (fox ? i === 1 : i === 0);
        const lift = lead ? (bat ? .743 : fox ? .762 : 1.22)*draw : .24*draw;
        const reach = lead ? (fox ? .971 : 1.245)*strike : -.34*strike;
        arms[i].rotation.set((fox ? -.513 : -.093) + .39*s*step - lift - reach + .4*recoil,
          -s*(.11 + (lead ? (bat ? .303 : .476)*strike : 0)), s*(.184 + .031*breath + .226*recoil
            + (lead ? .719 : .088)*draw - .117*strike), 'YXZ');
      }
      if (tail) tail.rotation.set(.133*sin(t*3.5) + .36*strike, -.18 + .286*sin(t*2.72) - .81*turn, .22*sin(t*2.3) + .32*draw);
    }

    if (!moth) {
      facingX=sin(model.rotation.y); facingZ=cos(model.rotation.y);
      const {x,y,z}=torso.rotation;
      const lean=torso.position;
      const supported=1-smooth(draw+strike*.715+parried*.417+recoil*.52,0,.411);
      // Ease the long-legged Vampire down through the widest stance.
      const sink=fox ? .143+.161*supported-.107*draw+.036*pace
        : ram ? .146+.054*pace : .052+.075*pace+(bat ? .032*step*step : 0);
      const hipX=lean.x*.52-.067*cos(stride)*pace;
      pelvis.position.set(hipX,Math.min(.971,lean.y-sink),lean.z*.39-(fox?.243:0));
      spine.rotation.set(.43*x,.4*y,.45*z,'YXZ');
      chest.rotation.set(.57*x,.6*y,.55*z,'YXZ');
      chest.position.x=lean.x-hipX-.044*step;
      chest.position.y=.259-(fox?.129*supported:0);
      chest.position.z=lean.z*.61+(fox?.162+(.108-.946*climb(0,.514))*supported-.051*draw:-.143*x);
      jaw.rotation.x=.05+.054*breath+.167*draw+.452*strike+.276*recoil;
      for(let i=0;i<2;i++){
        const s=i?1:-1,lead=bat||(fox?i===1:i===0);
        const grip=smooth(charge,.07,.477)*(1-strike);
        if(!king)elbows[i].rotation.x=-(.223+.062*breath+.079*s*step+
          (lead?.564:.193)*draw-.206*strike+.245*recoil);
        hands[i].rotation.set(.388+.126*breath+.645*draw+.202*strike+.169*carry,
          s*(.074+.277*draw-.345*strike),s*(.235*recoil-.186*draw+.282*strike));
        talons[i].rotation.x=.249+.082*breath-.12*grip-.343*strike+.21*parried;
        if(ears[i])ears[i].rotation.set(-.131*(1+sin(2.644*t+s))-.432*draw+.273*strike,
          s*(.19*cos(t*3.7+s)-.31*recoil),s*(.077*breath-.297*recoil));
        if(train[i])train[i].rotation.set(.084*s*step+.189*pace+.089*breath+.184*strike,
          s*(.219*pace+.318*draw),s*.098*step);
        // A foot travels backwards at the ground speed for its planted half
        // and comes round high to clear the grass for the other half.
        const lift=Math.max(0,s*cos(stride))*pace;
        const strideZ=2/pi*Math.asin(s*sin(stride));
        if(fox)forepaw(i,strideZ,supported);
        const reach=s*(fox?.082:.061)+strideLength*pace*(lift>0?s*sin(stride):strideZ);
        const footZ=.048+reach-(fox?.393:0),footX=legs[i].position.x+.063*s;
        const rise=climb(footX,footZ);
        const down=pelvis.position.y-(king?.158:.164)-.184*lift-rise;
        const front=footZ-pelvis.position.z;
        const a=.45349,b=.4712;
        const d=T.MathUtils.clamp(Math.hypot(down,front),.266,a+b-.0005);
        const thigh=.47156-Math.atan2(front,down)-Math.acos((a*a+d*d-b*b)/(2*a*d));
        const knee=Math.acos((d*d-a*a-b*b)/(2*a*b))-.8133;
        legs[i].rotation.set(thigh,s*.079,-hipX*.9,'YXZ');
        knees[i].rotation.x=knee;
        paws[i].rotation.set(-thigh-knee+normal.z+.161*lift,
          s*.067,-normal.x+hipX*.9);
      }
      if(fox){
        brush.rotation.set(.117*breath,.352*sin(t*3.46-.64)-.193*y,.22*step-.18*draw);
        flame.rotation.set(.164*step,.312*sin(t*3.46-1.36),.217*cos(t*2.84-.853)+.137*strike);
      }
    }
    if (cast) cast(enemy, charge);
    if (wings.length) {
      const flap = sin(t*(moth ? 12.2 : 3.92)) * (1 - .87*draw);
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        const lag=sin(t*(moth?12.2:3.92)-.85)*(1-.87*draw);
        fans[i].rotation.set(-.087*lag,
          s*((moth?.087:.292)+(moth?.219:.209)*lag+(moth?-.133:.452)*draw-.246*strike+.315*parried),
          s*(-.121+.127*lag-.252*draw+.183*strike));
        hems[i].rotation.set(.132*lag+.375*draw,s*(.124+.347*lag+.314*strike),s*.133*flap);
        if(moth)antenna[i].rotation.set(.297*lag-.42*pace,.237*breath,s*.128*lag);
        wings[i].rotation.y = s*((moth ? .19 + .541*flap + .158*pace - .158*draw + .48*strike :
          .227 + .187*flap + .115*pace + .478*draw - .26*strike + .2*carry) + .26*recoil);
        wings[i].rotation.z = s*(.132*flap + (moth ? .39 : -.246)*draw + (moth ? -.27 : .271)*strike - .15*recoil);
      }
    }
  };
  return { model, arms, legs, ember };
}
