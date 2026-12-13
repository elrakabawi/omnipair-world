// The Warden winds the clock backwards before each blow. The dial is cut in
// twelve sections, just like the warning painted around the player.
import { DynamicDrawUsage, MathUtils } from 'three';
import { sin } from './atelier.js';
const { smoothstep: ease, damp } = MathUtils;

function hours(halo) {
  // Each repeated motif (arc, hour spike and inset stone) is one contiguous
  // section in the single existing eclipse mesh. Don't recolour the template.
  const base = halo.geometry.attributes.color;
  const colour = base.clone().setUsage(DynamicDrawUsage);
  halo.geometry = halo.geometry.clone().setAttribute('color', colour);
  const span = colour.count / 12;
  let old = 0;
  return ticks => {
    if (old === ticks) return;
    const start = Math.min(old, ticks)*span, end = Math.max(old, ticks)*span;
    for (let i = start; i < end; i++) {
      if (ticks < old) colour.copyAt(i, base, i);
      else if (base.getZ(i) < 1) colour.setXYZ(i, 1.18, .86, .48);
      else colour.setXYZ(i, .43, 1.18, 1.32);
    }
    old = ticks;
    colour.needsUpdate = true;
  };
}

export function clockwork(model, torso, head, arms) {
  const halo = model.getObjectByName('halo');
  const tide = model.getObjectByName('tide');
  const cracks = model.getObjectByName('cracks');
  const bend = arms.map(arm=>arm.children.find(b=>b.name.startsWith("elbow"))), illuminate = hours(halo);
  // Leave the hour disc behind his back when his chest twists across it.
  model.add(halo, tide);
  let fracture = 0;
  return (enemy, dt, t, breath, step, pace, draw, hit, age, move, recoil, parried) => {
    const active = enemy.swing > 0;
    const wave = move === 'wave', slam = move === 'targeted', sweep = !wave && !slam;
    const progress = active ? 1 - enemy.swing / enemy.move.windup : 0;
    // A single strong accent, then the wrists carry past the chest before
    // the mask lifts. The outgoing tide holds the arms apart until it passes.
    const carry = ease(age, 0, .113) * (1 - ease(age, .113, .36));
    const spread = wave && enemy.wave ? 1 - ease(enemy.wave.age, .22, .78) : 0;
    const strike = Math.max(hit, spread) * (1 - parried);
    const settle = ease(age, .105, .29) * (1 - ease(age, .29, .73));
    const weight = ease(progress, 0, .23) * (1 - ease(progress, .23, .53));
    const twist = sweep ? .63*draw - .32*strike - .36*carry : 0;
    const brace = .6*step + (sweep ? .93*draw - .82*strike : .2*draw);
    // Hold his gaze on the Wanderer, even through a shoulder turn. He buckles
    // over his broken clock when parried and looks up before standing again.
    torso.position.set(.087*brace - .141*parried,
      1 + .028*breath + .043*Math.abs(step) - .09*weight - .093*parried
        + (slam ? .067 : wave ? -.1 : -.046)*draw - (slam ? .091 : .047)*strike,
      -.065*draw + .169*strike - .064*recoil);
    torso.rotation.set(.076 + .091*pace + .22*weight + .18*parried - .17*recoil
        + (wave ? .22 : slam ? -.19 : .026)*draw + (slam ? .408 : wave ? -.13 : .189)*strike + .095*settle,
      twist + .117*step - .21*parried, -.092*brace + .125*recoil + .21*parried, 'YXZ');
    head.rotation.set(.225 - .047*breath - .6*torso.rotation.x + .1*draw + .16*settle
        + .454*parried - .226*recoil,
      -.89*torso.rotation.y, .045*sin(t*1.41) + .092*brace - .33*recoil - .17*parried, 'YXZ');

    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      let pitch = -.103 + s*.36*step + .26*recoil + .13*parried;
      let yaw = -.165*s, open = .178 + .034*breath + .19*recoil;
      let flex = .304 + .049*breath + .094*s*step - .23*parried;
      if (slam) {
        // High twin hammers, a synchronized downbeat, then two slack wrists.
        pitch -= 2.11*draw + .29*strike - .14*carry;
        open += .403*draw + .122*strike;
        yaw += s*(.19*draw - .22*strike);
        flex += .139*draw - .175*strike - .076*settle;
      } else if (wave) {
        // Both hands frame the heart before the wave breaks out to the sides.
        pitch -= .42*draw + .26*strike;
        yaw += s*(-.445*draw + .197*strike);
        open += -.138*draw + 1.108*strike + .092*carry;
        flex += .613*draw - .197*strike;
      } else if (i) {
        // The long hand sweeps across the player. The short hand counterbalances.
        pitch -= .63*draw + .81*strike;
        yaw -= .22*draw + .19*strike + .43*carry;
        open += .777*draw - .125*strike;
        flex += .211*draw - .206*strike + .26*settle;
      } else {
        pitch -= .342*draw - .58*strike;
        open += .172*draw + .313*strike;
        flex += .327*draw - .089*strike;
      }
      arms[i].rotation.set(pitch, yaw, s*open, 'YXZ');
      bend[i].rotation.x = -Math.max(0, flex);
    }

    fracture = damp(fracture, enemy.phase - 1, 8, dt);
    cracks.visible = enemy.phase >= 2;
    tide.visible = enemy.phase === 3;
    const wind = .52*draw - .142*strike - .115*carry;
    halo.position.set(.057*brace, 2.29 + .103*fracture + .08*breath - .17*parried, -.966);
    halo.rotation.set(-.122 - .113*draw, .138*twist, .058*t + wind + .21*parried);
    tide.position.copy(halo.position);
    tide.position.z -= .125;
    tide.rotation.set(halo.rotation.x, halo.rotation.y, -.165*t - .91*wind);
    illuminate(active ? 1 + Math.floor(11*ease(progress, 0, .94)) : Math.round(12*(1-ease(age, 0, .2))));
  };
}
