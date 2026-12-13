import * as THREE from 'three';

// Max camera-space recoil in metres, tilt in radians, lens in degrees.
// No random per-frame jitter. The first kick lands on the contact frame
// and a short damped return follows once the combat pose releases.
const impulses = {
  //        side   up    back    tilt   fov   duration
  swing:   [.005, .002,-.009, .0010,  .12, .11],
  steel:   [.024, .014, .044, .0041, -.42, .16],
  riposte: [.036, .023, .067, .0060, -.66, .20],
  hit:     [.011, .008, .018, .0016, -.16, .13],
  cast:    [.008, .007,-.014, .0018,  .16, .13],
  block:   [.010,-.011, .024, .0021, -.20, .12],
  parry:   [.031, .017, .048, .0054, -.48, .18],
  hurt:    [.041,-.023, .064, .0080, -.68, .24],
  land:    [.003,-.025, .012, .0012, -.24, .18],
  tide:    [.012,-.025, .038, .0028,  .34, .27],
};
const clamp = THREE.MathUtils.clamp;

// A single instanced puff for up to sixteen little chips of dusty paint.
// Fade each by shrinking it to a point and compact active instances in place.
function makeDust(scene) {
  const count = 16;
  const paint = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setStyle('#dbbf9e', THREE.LinearSRGBColorSpace),
    transparent: true, opacity: .28, depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1), paint, count);
  mesh.name = 'Dry path';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = mesh.visible = false;
  scene.add(mesh);
  const dust = Array.from({ length: count }, () => ({
    node:new THREE.Object3D(), drift:new THREE.Vector3(), life:0, duration:0,
  }));
  let cursor = 0;
  return {
    puff(feet, amount, strength) {
      for (let i=0; i<amount; i++) {
        const p = dust[cursor++ % count];
        const angle = (i+Math.random()) * Math.PI * 2 / amount;
        const dx = Math.cos(angle), dz = Math.sin(angle);
        p.drift.set(dx * (.54 + strength), .43 + .34*strength, dz * (.54 + strength));
        p.node.position.set(feet.x + .16*dx, feet.y + .055, feet.z + .16*dz);
        p.node.rotation.set(.14, angle, -.16);
        p.duration = p.life = .205 + Math.random()*.14;
      }
      mesh.visible = true;
    },
    update(dt) {
      if (!mesh.visible) return;
      mesh.count = 0;
      for (const p of dust) {
        if (p.life <= 0) continue;
        p.life = Math.max(0,p.life-dt);
        p.node.position.addScaledVector(p.drift,dt);
        const t = p.life / p.duration;
        const size = t * (.11 + .10*Math.sin(Math.PI*t));
        p.node.scale.set(size*.7,size*.39,size*1.3);
        p.node.updateMatrix();
        mesh.setMatrixAt(mesh.count++,p.node.matrix);
      }
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
    clear() {
      for (const p of dust) p.life = 0;
      mesh.visible = false;
    },
  };
}

export function createMotionFeedback(scene, reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')) {
  const dust = makeDust(scene);
  const active = [];
  let previousMode = '', airborne = 0, gait = 0, stride = 0, sprint = 0, rollTrail = 0, side = 1;

  function react(name, strength = 1) {
    const preset = impulses[name];
    if (!preset || reducedMotion.matches) return;
    if (active.length === 3) active.shift();
    if (name === 'swing' || name === 'hurt') side *= -1;
    active.push({ preset, age: 0, side, strength });
  }

  function reset() {
    active.length = 0;
    previousMode = '';
    airborne = gait = stride = sprint = rollTrail = 0;
    dust.clear();
  }

  function update(dt, camera, player, { paused, free, first, yaw, shake = 45 }) {
    if (reducedMotion.matches) { reset(); return; }
    if (paused) return;
    const roll = player.rollProgress, grounded = player.grounded;
    if (player.mode === 'jump' && previousMode !== 'jump') dust.puff(player.feet, 4, .55);
    previousMode = player.mode;
    if (grounded) {
      if (airborne > .12 && (player.lastFallSpeed ?? 0) > 2.25) {
        const strength = clamp((player.lastFallSpeed - 1.2) / 7, .45, 1.35);
        react('land',strength);
        dust.puff(player.feet,7,strength);
      }
      airborne = 0;
    } else airborne += dt;
    if (roll !== null && grounded) {
      rollTrail -= dt;
      if (rollTrail <= 0) { dust.puff(player.feet,3,.62); rollTrail = .075; }
    } else rollTrail = 0;
    dust.update(dt);

    const amount = clamp(shake / 100,0,1) * (first ? .4 : 1);
    if (free || !amount) {
      active.length = 0;
      sprint = stride = 0;
      return;
    }
    const moving = grounded && roll === null;
    const speed = moving ? Math.max(0,player.speed) : 0;
    sprint += (THREE.MathUtils.smoothstep(speed,5.4,7.9)-sprint) * (1-Math.exp(-dt*7));
    stride += (Math.min(1,speed/5.3)-stride) * (1-Math.exp(-dt*12));
    gait += dt * speed * 1.65;
    let x = stride * .005 * Math.sin(gait);
    let y = stride * .008 * Math.cos(2*gait);
    let z = sprint * .065;
    let tilt = 0;
    let lens = sprint * 1.65;
    if (roll !== null) {
      const arc = Math.sin(Math.PI*roll);
      y -= .054*arc;
      z += .063*arc;
      tilt += .007*Math.sin(yaw-player.yaw)*arc;
      lens += .86*arc;
    }
    for (let i=active.length-1; i>=0; i--) {
      const pulse = active[i];
      const [sideways,up,back,lean,focus,duration] = pulse.preset;
      const u = pulse.age / duration;
      if (u >= 1) { active.splice(i,1); continue; }
      const response = pulse.strength * (1-u)**2 * Math.cos(Math.PI*1.42*u);
      x += sideways * pulse.side * response;
      y += up * response;
      z += back * response;
      tilt += lean * pulse.side * response;
      lens += focus * response;
      pulse.age += dt;
    }
    camera.translateX(amount * clamp(x,-.047,.047));
    camera.translateY(amount * clamp(y,-.083,.046));
    camera.translateZ(amount * clamp(z,-.032,.15));
    camera.rotateZ(amount * clamp(tilt,-.009,.009));
    if (Math.abs(lens) > .001) {
      camera.fov += amount * clamp(lens,-.83,2.1);
      camera.updateProjectionMatrix();
    }
  }
  return { react, update, reset };
}
