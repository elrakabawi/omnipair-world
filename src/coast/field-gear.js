import * as THREE from 'three';
import { CHAPTERS } from './chapters.js';
import { heightAt } from './land.js';
import { makeShield, makeSword, paintMaterial, setGearRank } from './fantasy-art.js';
import { createGearProgress } from './gear.js';

const STRIKE = 0.62;
const RETURN = 1.28;
const { lerp, smoothstep } = THREE.MathUtils;
const REWARDS = { wisp: 1, stalker: 2, guardian: 3, warden: 4 };
const DISTANCE = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const grounded = (at, x, z) => at.set(x, heightAt(x, z), z);

export function createFieldGear(group, encounters) {
  const progress = createGearProgress();
  const amber = paintMaterial('#ffd287');
  const pale = paintMaterial('#fff0b5');
  const stone = paintMaterial('#716054');
  const brass = paintMaterial('#d1a573');
  const shard = new THREE.OctahedronGeometry(0.26);
  const dropByEnemy = new Map();
  const forges = [];
  const contact = new THREE.Vector3();
  let work = null;

  encounters.forEach(({ keeper, enemies }, chapter) => {
    enemies.forEach((enemy, i) => {
      const object = new THREE.Group();
      object.visible = false;
      const crystal = new THREE.Mesh(shard, amber);
      crystal.scale.set(0.82, 1.35, 0.82);
      const spark = new THREE.Mesh(shard, pale);
      spark.position.set(0.19, 0.13, 0.04);
      spark.scale.setScalar(0.35);
      object.add(crystal, spark);
      group.add(object);
      dropByEnemy.set(enemy, { enemy, object, chapter, id: `${chapter}:${i}`, amount: REWARDS[enemy.kind], age: 0, floor: 0 });
    });
    if (CHAPTERS[chapter].keeper !== 'enchanter') return;
    const center = keeper.model.position.clone();
    for (const [kind, side] of [['sword', -1], ['shield', 1]]) {
      const station = new THREE.Group();
      grounded(station.position, center.x + side * 2.6, center.z + 1.4);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 0.56, 6), stone);
      base.position.y = 0.28;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.085, 6), brass);
      top.position.y = 0.58;
      const item = kind === 'sword' ? makeSword() : makeShield();
      item.scale.setScalar(0.62);
      const restY = kind === 'sword' ? 0.85 : 1.17;
      const restTilt = kind === 'sword' ? -0.33 : 0.1;
      item.position.y = restY;
      item.rotation.set(0, 0, restTilt, 'YXZ');
      station.add(base, top, item);
      group.add(station);
      const yaw = Math.atan2(station.position.x - center.x, station.position.z - center.z);
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      const stance = new THREE.Vector3();
      grounded(stance, station.position.x - dx * 0.69 + dz * 0.3, station.position.z - dz * 0.69 - dx * 0.3);
      forges.push({ chapter, kind, station, item, center, keeper, yaw, stance, restY, restTilt });
    }
  });

  function reveal(drop, position) {
    if (progress.hasClaimed(drop.id)) return;
    grounded(drop.object.position, position.x, position.z);
    drop.floor = drop.object.position.y;
    drop.age = 0;
    drop.object.visible = true;
  }

  function stopForge() {
    if (!work) return;
    const { forge, restYaw } = work;
    const { keeper, center, item, restY, restTilt } = forge;
    keeper.model.position.copy(center);
    keeper.model.rotation.set(0, restYaw, 0);
    keeper.hammerArm.visible = false;
    keeper.staff.visible = true;
    item.position.set(0, restY, 0);
    item.rotation.set(0, item.rotation.y, restTilt, 'YXZ');
    work = null;
  }

  function updateForge(dt, time, onStrike) {
    const { forge, restYaw } = work;
    const { kind, keeper, center, stance, item, yaw, restY, restTilt } = forge;
    const { model, hammerArm, hammerHead } = keeper;
    const previous = work.elapsed;
    const elapsed = work.elapsed = Math.min(RETURN, previous + dt);
    const approach = smoothstep(elapsed, 0, 0.34);
    const depart = smoothstep(elapsed, 0.89, RETURN);
    const travel = approach * (1 - depart);
    model.position.lerpVectors(center, stance, travel);
    const stride = elapsed < 0.34 ? elapsed / 0.34 : elapsed > 0.89 ? (elapsed - 0.89) / (RETURN - 0.89) : 0;
    model.position.y = heightAt(model.position.x, model.position.z) + 0.075 * Math.abs(Math.sin(stride * Math.PI * 2));
    const turn = Math.atan2(Math.sin(yaw - restYaw), Math.cos(yaw - restYaw));
    model.rotation.set(0.12 * smoothstep(elapsed, 0.5, STRIKE) * (1 - smoothstep(elapsed, 0.66, 0.86)),
      restYaw + turn * smoothstep(elapsed, 0, 0.19) * (1 - depart), 0.06 * Math.sin(stride * Math.PI * 2));

    const lift = smoothstep(elapsed, 0.24, 0.49);
    const swing = Math.pow(THREE.MathUtils.clamp((elapsed - 0.49) / (STRIKE - 0.49), 0, 1), 1.65);
    const followThrough = smoothstep(elapsed, STRIKE, 0.69) - smoothstep(elapsed, 0.69, 0.86);
    const recovery = smoothstep(elapsed, 0.72, 0.92);
    const yDiff = stance.y - forge.station.position.y;
    const strikePitch = -Math.acos(THREE.MathUtils.clamp((1.63 + yDiff - 0.75) / 1.11, 0.63, 0.96));
    hammerArm.rotation.x = lerp(lerp(lerp(-0.48, -2.42, lift), strikePitch, swing) - 0.18 * followThrough, -0.48, recovery);

    const laid = smoothstep(elapsed, 0.02, 0.33) * (1 - smoothstep(elapsed, 0.79, 1.18));
    const sword = kind === 'sword';
    const laidYaw = yaw + (sword ? Math.PI / 2 : 0);
    const itemShift = sword ? -0.33 * laid : 0;
    item.position.set(Math.sin(laidYaw) * itemShift, lerp(restY, sword ? 0.66 : 0.58, laid), Math.cos(laidYaw) * itemShift);
    const idleYaw = time * 1.15 + forge.chapter;
    const turnToItem = laidYaw - work.itemYaw;
    const flatYaw = work.itemYaw + Math.atan2(Math.sin(turnToItem), Math.cos(turnToItem));
    item.rotation.set((sword ? 1 : -1) * Math.PI / 2 * laid, lerp(idleYaw, flatYaw, laid), restTilt * (1 - laid), 'YXZ');

    if (previous < STRIKE && elapsed >= STRIKE && progress.upgrade(kind)) {
      for (const matching of forges) {
        if (matching.kind === kind) setGearRank(matching.item, progress.rank(kind));
      }
      hammerHead.getWorldPosition(contact);
      onStrike(kind, contact);
    }
    if (elapsed >= RETURN) stopForge();
  }

  return {
    progress,
    get forging() { return work?.forge.kind; },
    startForge(forge) {
      if (work) return;
      const { keeper } = forge;
      work = { forge, restYaw: keeper.model.rotation.y, itemYaw: forge.item.rotation.y, elapsed: 0 };
      keeper.hammerArm.rotation.x = -0.48;
      keeper.hammerArm.visible = true;
      keeper.staff.visible = false;
    },
    drop(enemy) { reveal(dropByEnemy.get(enemy), enemy.model.position); },
    sync(activeChapter) {
      stopForge();
      for (const forge of forges) {
        forge.station.visible = forge.chapter < activeChapter;
        setGearRank(forge.item, progress.rank(forge.kind));
      }
      for (const drop of dropByEnemy.values()) {
        if (drop.chapter >= activeChapter || progress.hasClaimed(drop.id)) drop.object.visible = false;
        else if (!drop.object.visible) reveal(drop, drop.enemy.home);
      }
    },
    update(dt, time, feet, onStrike, onCollect) {
      let gained = 0;
      for (const drop of dropByEnemy.values()) {
        if (!drop.object.visible) continue;
        drop.age += dt;
        const bounce = drop.age < 0.42 ? 0.57 * Math.sin(Math.PI * drop.age / 0.42) : 0;
        drop.object.position.y = drop.floor + 0.39 + bounce + 0.12 * Math.sin(time * 3.7 + drop.chapter);
        drop.object.rotation.set(0.16, time * 2.25, -0.12);
        if (drop.age < 0.22 || DISTANCE(drop.object.position, feet) > 1.22 || Math.abs(feet.y - drop.floor) > 1.2) continue;
        const claimed=progress.claim(drop.id, drop.amount);
        gained += claimed;
        if(claimed)onCollect?.(drop.object.position,1,true);
        drop.object.visible = false;
      }
      if (work) updateForge(dt, time, onStrike);
      for (const forge of forges) {
        if (forge.station.visible && forge !== work?.forge) forge.item.rotation.y = time * 1.15 + forge.chapter;
      }
      return gained;
    },
    nearby(feet) {
      return forges.find(({ station }) => station.visible && DISTANCE(station.position, feet) < 1.64);
    },
    nearEnchanter(feet) {
      return forges.some(({ station, center }) => station.visible && DISTANCE(center, feet) < 3.6);
    },
    visibleDrops: () => [...dropByEnemy.values()].filter(({ object }) => object.visible).map(({ object, amount }) => ({ at: object.position.toArray(), amount })),
    visibleForges: () => forges.filter(({ station }) => station.visible).map(({ station, kind }) => ({ at: station.position.toArray(), kind })),
  };
}
