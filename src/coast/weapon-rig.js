import * as THREE from 'three';
import { makeGrip } from './fantasy-art.js';
import { swordPose } from './sword-motion.js';
import { bindCloakShield } from '../figure/cloak.js';

const { damp, lerp, smoothstep } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0);
// The hilt crosses the closed fingers toward the thumb, with its center inside the palm.
const HILT = new THREE.Vector3(-0.022, 0.105, 0.004);
const HILT_TO_WRIST = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const FLOURISH_DURATION = 0.78;

export function makeWeaponRig({ actor, bones, rig, sword, staff, shield }) {
  bindCloakShield(bones, shield);
  const grip = makeGrip(bones), offhand = makeGrip(bones, 'l');
  const rightHand = bones.hand_r, leftForearm = bones.lowerarm_l;
  const target = new THREE.Vector3(), elbowDown = new THREE.Vector3();
  const arm = new THREE.Vector3(), blade = new THREE.Vector3(), across = new THREE.Vector3();
  const aim = new THREE.Quaternion(), parent = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const basis = new THREE.Matrix4();
  const pose = new Float32Array(6);
  let guard = 0, recoil = 0, shoulder = 0, run = 0;
  let flourish = 0, untilFlourish = 1.1 + Math.random() * 1.6;

  function reset(equipped) {
    guard = recoil = shoulder = run = flourish = 0;
    rig.visible = shield.visible = equipped;
  }

  function wristOnHilt() {
    bones.lowerarm_r.getWorldPosition(arm).sub(target).normalize();
    blade.copy(UP).applyQuaternion(rig.quaternion);
    arm.addScaledVector(blade, -arm.dot(blade));
    // Turn the blade around its length so the wrist follows the forearm.
    if (arm.lengthSq() > 0.04) {
      arm.normalize();
      across.crossVectors(blade, arm).normalize();
      aim.setFromRotationMatrix(basis.makeBasis(across, blade, arm));
      rig.quaternion.slerp(aim, 0.85);
    }
    rightHand.parent.getWorldQuaternion(parent).invert();
    rightHand.quaternion.copy(parent.multiply(rig.quaternion).multiply(HILT_TO_WRIST));
    rig.position.copy(HILT);
    rightHand.localToWorld(rig.position);
  }

  function eyeSpace(out, x, y, z, root, yaw, pitch) {
    out.set(x, y - 1.66, z - 0.08).applyEuler(euler.set(pitch, yaw, 0)).add(root);
    out.y += 1.66;
    out.x += Math.sin(yaw) * 0.08;
    out.z += Math.cos(yaw) * 0.08;
  }

  function update(dt, { equipped, weapon, attack, roll, root, yaw, cameraYaw, cameraPitch, firstPerson, speed, walk, grounded, stride, raised }) {
    rig.visible = shield.visible = equipped;
    if (!equipped) return;
    const tumbling = roll !== null;
    const tuck = tumbling ? smoothstep(roll, 0, 0.18) * (1 - smoothstep(roll, 0.73, 1)) : 0;
    const viewmodel = firstPerson && !tumbling;
    const swordAttack = attack?.swing;
    const casting = attack?.weapon === 'staff' ? Math.sin(Math.min(1, attack.elapsed / 0.46) * Math.PI) : 0;
    const readySword = weapon === 'sword' && !attack && !tumbling && !raised && grounded;
    const walking = readySword && walk && speed > 0.6;
    const running = readySword && !walk && speed > 3.2;
    shoulder = damp(shoulder, Number(walking), 11, dt);
    run = damp(run, Number(running), 10, dt);
    if (running && flourish === 0) {
      untilFlourish -= dt;
      if (untilFlourish <= 0) {
        flourish = FLOURISH_DURATION;
        untilFlourish = 1.7 + Math.random() * 2.3;
      }
    }
    flourish = Math.max(0, flourish - dt * (running ? 1 : 4));
    const flourishTime = 1 - flourish / FLOURISH_DURATION;
    const sweep = flourish > 0 ? Math.sin(Math.PI * flourishTime) ** 2 * run : 0;
    const turn = sweep * Math.cos(Math.PI * flourishTime);
    const step = Math.sin(stride * Math.PI * 2);
    elbowDown.set(0, -1, 0).applyQuaternion(actor.quaternion);

    if (swordAttack) swordPose(swordAttack, attack.elapsed, pose);
    else pose.fill(0);
    const facing = attack?.yaw ?? (viewmodel ? cameraYaw : yaw);
    const x = (viewmodel ? 0.49 : 0.39) + pose[0] + 0.065 * run - 0.26 * turn + 0.1 * casting;
    const y = (viewmodel ? 1.19 : 1.10) + pose[1] + 0.28 * shoulder + 0.035 * shoulder * step - 0.11 * run + 0.19 * sweep + 0.25 * casting;
    const z = (viewmodel ? 0.84 : 0.20) + pose[2] + 0.06 * shoulder + 0.16 * step * run + 0.31 * sweep + 0.22 * casting;
    const pitch = -0.16 + pose[4] - 1.10 * shoulder - 0.59 * run + 0.36 * step * run + 0.96 * sweep;
    const tilt = 0.20 + pose[5] + 0.17 * shoulder + 0.46 * run - 1.73 * turn - 0.22 * casting;
    target.set(-lerp(x, 0.36, tuck), lerp(y, 1.18, tuck), lerp(z, 0.23, tuck));
    if (tumbling) {
      actor.localToWorld(target);
      rig.quaternion.setFromEuler(euler.set(lerp(pitch, -0.36, tuck), 0, lerp(tilt, 1.30, tuck)));
      rig.quaternion.premultiply(actor.quaternion);
    } else {
      const lookPitch = viewmodel ? cameraPitch : 0;
      if (viewmodel) eyeSpace(target, -x, y, z, root, facing, lookPitch);
      else target.applyAxisAngle(UP, facing).add(root);
      rig.quaternion.setFromEuler(euler.set(pitch + lookPitch, facing + pose[3] - 1.9 * turn + 0.12 * casting, tilt));
    }
    if (viewmodel) rig.position.copy(target);
    else {
      grip(target, elbowDown);
      wristOnHilt();
    }
    sword.visible = weapon === 'sword';
    staff.visible = weapon === 'staff';

    const bracing = !tumbling && (raised || recoil > 0.65);
    guard = damp(guard, Number(bracing), bracing ? 23 : 16, dt);
    recoil = Math.max(0, recoil - dt * 6);
    const offset = (viewmodel ? 0.43 : 0.4) - guard * (viewmodel ? 0.05 : 0.14);
    const forward = (viewmodel ? 0.77 : 0.13) + guard * (viewmodel ? 0.19 : 0.36) - recoil * 0.09;
    const height = (viewmodel ? 1.06 : 0.99) + guard * 0.29;
    const shieldTilt = -0.16 + guard * 0.13 - recoil * 0.16;
    const shieldYaw = (1 - guard) * 0.68;
    const shieldRoll = 0.16 * (1 - guard) + recoil * 0.1;
    if (viewmodel) {
      eyeSpace(shield.position, offset, height, forward, root, cameraYaw, cameraPitch);
      shield.rotation.set(cameraPitch + shieldTilt, cameraYaw + shieldYaw, shieldRoll, 'YXZ');
    } else {
      target.set(lerp(offset, 0.28, tuck), lerp(height, 1.22, tuck), lerp(forward, 0.29, tuck));
      actor.localToWorld(target);
      offhand(target, elbowDown);
      shield.position.copy(target).lerp(leftForearm.getWorldPosition(arm), 0.24);
      shield.quaternion.setFromEuler(euler.set(lerp(shieldTilt, -0.43, tuck), lerp(shieldYaw, 0.26, tuck), lerp(shieldRoll, -0.42, tuck)));
      shield.quaternion.premultiply(actor.quaternion);
    }
    shield.scale.setScalar(viewmodel ? 0.76 : 1);
  }

  return {
    reset, update,
    bumpShield(amount) { recoil = amount; },
    shieldPose: () => ({ raised: guard, visible: shield.visible, at: shield.position.toArray(), rotation: shield.quaternion.toArray(), yaw: shield.rotation.y }),
    swordPose: () => ({ visible: rig.visible && sword.visible, at: rig.position.toArray(), rotation: rig.quaternion.toArray(), shoulder, flourish }),
  };
}
