import {Brush,paint,U} from './atelier.js';
export { makeCreature } from './beasts.js';
import {firstPool} from './sea-magic.js';
import {buildKeeper} from './keeper-art.js';
import * as THREE from 'three';

const color = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
const stone = new THREE.DodecahedronGeometry(1);
const jewel = new THREE.OctahedronGeometry(1);
const box = new THREE.BoxGeometry(1, 1, 1);
const horn = new THREE.ConeGeometry(1, 1, 5);
const robe = new THREE.CylinderGeometry(0.45, 0.85, 2, 7);
const ring = new THREE.TorusGeometry(1, 0.06, 5, 22);
const shaft = new THREE.CylinderGeometry(1, 1, 1, 6);

export const paintMaterial = (hex, options) => new THREE.MeshBasicMaterial({ color: color(hex), ...options });

function mesh(parent, geometry, material, x, y, z, sx, sy, sz) {
  const piece = new THREE.Mesh(geometry, material);
  piece.position.set(x, y, z);
  piece.scale.set(sx, sy, sz);
  parent.add(piece);
  return piece;
}

export function makeKeeper(kind, index) {
  const model = new THREE.Group();
  const wings = [];
  if (kind === 'altar') {
    firstPool(model);
    return { model, wings };
  }
  if (kind === 'angel') {
    buildKeeper(model, index, null, wings);
    return { model, wings };
  }
  const staff = new THREE.Group();
  const hammerArm = new THREE.Group();
  hammerArm.name = 'ForgeHammer';
  hammerArm.position.set(-.30, 1.63, .09);
  const tool = new Brush();
  tool.post('754032', 0,-.755,0,.034,.043,.705);
  tool.post('d9964c', 0,-.44,0,.046,.051,.052);
  tool.post('ecc075', 0,-.986,0,.054,.064,.074);
  tool.box('4d4660', 0,-1.11,0,.34,.20,.22);
  for (const side of [-1,1]) {
    tool.box('c1a198', .163*side,-1.11,0,.04,.22,.235);
    tool.petal('ffd282',0,-1.11,side*.115,.054,.079,.013);
  }
  tool.mesh(hammerArm);
  const hammerHead = new THREE.Object3D();
  hammerHead.position.y = -1.11;
  hammerArm.add(hammerHead);
  hammerArm.visible = false;
  model.add(hammerArm);
  buildKeeper(model, index, staff, wings);
  return { model, wings, staff, hammerArm, hammerHead };
}

// The Wanderer's equipment catches the same violet skylight and sun as the shore.
function enamel(hex) {
  const tint=color(hex);
  const mat=new THREE.ShaderMaterial({
    uniforms:{...U,tint:{value:tint}},
    vertexShader:'uniform vec3 tint;\n'+paint.vertexShader.replace('c=color;','c=tint;'),
    fragmentShader:paint.fragmentShader.replace('gl_FragColor=vec4(col,1.);',
      'float sheen=pow(max(0.,dot(normalize(sun+eye/max(d,.001)),N)),17.);gl_FragColor=vec4(col+vec3(.33,.19,.13)*sheen,1.);'),
  });
  mat.color=tint;
  return mat;
}

export function makeSword() {
  const sword = new THREE.Group();
  const metal = enamel('#eee3cc'), shade = enamel('#a7adbf'), grip = enamel('#593c3c');
  const brass = enamel('#c58a54');
  mesh(sword, shaft, grip, 0, 0.02, 0, 0.046, 0.31, 0.046);
  mesh(sword, box, brass, 0, 0.18, 0, 0.41, 0.075, 0.12);
  mesh(sword, box, metal, 0, 0.63, 0, 0.16, 0.83, 0.07);
  mesh(sword, box, shade, 0.01, 0.61, 0.039, 0.034, 0.76, 0.014);
  mesh(sword, horn, metal, 0, 1.09, 0, 0.085, 0.22, 0.045);
  const tempered = new THREE.Group(), masterwork = new THREE.Group();
  const gold = enamel('#dfa969'), bright = enamel('#fff0c2');
  for (const side of [-1, 1]) {
    mesh(tempered, box, gold, 0, 0.61, side * 0.043, 0.061, 0.71, 0.022);
    mesh(tempered, jewel, gold, side * 0.22, 0.19, 0, 0.09, 0.072, 0.077);
    mesh(masterwork, box, bright, side * 0.082, 0.67, 0, 0.043, 0.76, 0.085);
    mesh(masterwork, jewel, bright, 0, 0.23, side * 0.067, 0.083, 0.1, 0.031);
  }
  mesh(masterwork, jewel, gold, 0, -0.16, 0, 0.083, 0.09, 0.083);
  const inlay=new Brush();
  for(const s of [-1,1]){
    inlay.petal('2b4f69',s*.056,.626,s*.039,.017,.382,.009);
    inlay.petal('49ddcf',0,.237,s*.052,.051,.103,.027);
    inlay.petal('d3924c',s*.164,.228,0,.09,.032,.05,[0,0,.39*s]);
  }
  inlay.mesh(sword);
  sword.add(tempered, masterwork);
  sword.userData.temper = { trim: shade, colors: ['#a7adbf', '#e4ae71', '#ffdc99'], parts: [tempered, masterwork] };
  setGearRank(sword, 0);
  return sword;
}

export function makeWeapons() {
  const sword = makeSword(), staff = new THREE.Group();
  const grip = enamel('#593c3c'), flame = enamel('#ffba70'), brass = enamel('#c58a54');
  mesh(staff, shaft, grip, 0, 0.35, 0, 0.052, 1.65, 0.05);
  mesh(staff, ring, brass, 0, 1.19, 0, 0.23, 0.23, 0.23);
  mesh(staff, jewel, flame, 0, 1.2, 0, 0.14, 0.25, 0.14);
  const rig = new THREE.Group();
  rig.add(sword, staff);
  return { rig, sword, staff };
}

export function makeShield() {
  const shield = new THREE.Group();
  const disc = new THREE.CylinderGeometry(0.48, 0.48, 0.075, 32);
  const rim = new THREE.TorusGeometry(0.455, 0.043, 8, 32);
  const wood = enamel('#82583c'), iron = enamel('#af9b7e'), bronze = enamel('#d4a165');
  mesh(shield, disc, wood, 0, 0.03, 0.09, 1, 1, 1).rotation.x = Math.PI / 2;
  mesh(shield, rim, iron, 0, 0.03, 0.132, 1, 1, 1);
  mesh(shield, box, enamel('#674533'), 0, 0.035, 0.138, 0.062, 0.76, 0.02);
  mesh(shield, stone, bronze, 0, 0.03, 0.17, 0.14, 0.14, 0.076);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    mesh(shield, jewel, bronze, Math.cos(angle) * 0.352, 0.03 + Math.sin(angle) * 0.352, 0.146, 0.046, 0.046, 0.034);
  }
  const straps = enamel('#53382e');
  for (const side of [-1, 1]) {
    mesh(shield, box, straps, side * 0.13, 0.03, 0.035, 0.072, 0.55, 0.053).rotation.z = -0.24;
  }
  const tempered = new THREE.Group(), masterwork = new THREE.Group();
  const gold = enamel('#dfa969'), bright = enamel('#ffe6a2');
  for (const z of [0.045, 0.143]) {
    for (const side of [-1, 1]) {
      mesh(tempered, box, gold, 0, 0.03 + side * 0.22, z, 0.82, 0.061, 0.043);
    }
    mesh(masterwork, rim, gold, 0, 0.03, z, 1.095, 1.095, 0.88);
  }
  mesh(masterwork, jewel, bright, 0, 0.03, 0.222, 0.17, 0.21, 0.085);
  for (const side of [-1, 1]) {
    mesh(masterwork, jewel, bright, side * 0.49, 0.03, 0.094, 0.105, 0.14, 0.115);
  }
  const relief=new Brush();
  for (const side of [-1,1]) {
    const z=side>0?.134:.042;
    relief.ring('c89865',0,.03,z,.381,.011);
    relief.ring('422a37',0,.03,z,.341,.008);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12, x=Math.cos(a), y=Math.sin(a);
      relief.petal(i%3?'e7b571':'55b3ac',x*.415,.03+y*.415,z,.024,.011,.01,[0,0,a]);
      if(i%3===0)relief.petal('cf8c52',x*.232,.03+y*.232,z,.082,.019,.013,[0,0,a]);
    }
    for(let j=-3;j<=3;j++){
      const x=j*.098, h=Math.sqrt(.369**2-x**2);
      relief.line('472231',[x,.03-h,z],[x,.03+h,z],.004);
    }
  }
  relief.mesh(shield);
  shield.add(tempered, masterwork);
  shield.userData.temper = { trim: iron, colors: ['#af9b7e', '#cf9b65', '#ffe0a0'], parts: [tempered, masterwork] };
  setGearRank(shield, 0);
  return shield;
}

export function setGearRank(item, rank) {
  const { trim, colors, parts } = item.userData.temper;
  trim.color.setStyle(colors[rank], THREE.LinearSRGBColorSpace);
  parts.forEach((part, index) => { part.visible = rank > index; });
}

const down = new THREE.Vector3(0, -1, 0);

export function makeGrip(bones, side = 'r') {
  const upper = bones[`upperarm_${side}`], forearm = bones[`lowerarm_${side}`], hand = bones[`hand_${side}`];
  if (!upper || !forearm || !hand) return () => {};
  const shoulder = new THREE.Vector3(), elbow = new THREE.Vector3(), wrist = new THREE.Vector3();
  const direction = new THREE.Vector3(), bend = new THREE.Vector3(), joint = new THREE.Vector3();
  const origin = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3();
  const parent = new THREE.Quaternion(), world = new THREE.Quaternion(), turn = new THREE.Quaternion();

  function pointBone(bone, child, target) {
    bone.getWorldPosition(origin);
    child.getWorldPosition(from).sub(origin).normalize();
    to.subVectors(target, origin).normalize();
    turn.setFromUnitVectors(from, to);
    bone.getWorldQuaternion(world);
    bone.parent.getWorldQuaternion(parent).invert();
    bone.quaternion.copy(parent.multiply(turn).multiply(world));
    bone.updateWorldMatrix(false, true);
  }

  return (grip, elbowDown = down) => {
    upper.getWorldPosition(shoulder);
    forearm.getWorldPosition(elbow);
    hand.getWorldPosition(wrist);
    const a = shoulder.distanceTo(elbow), b = elbow.distanceTo(wrist);
    direction.subVectors(grip, shoulder);
    const reach = THREE.MathUtils.clamp(direction.length(), Math.abs(a - b) + 0.003, a + b - 0.003);
    direction.normalize();
    const along = (reach * reach + a * a - b * b) / (2 * reach);
    bend.copy(elbowDown).addScaledVector(direction, -elbowDown.dot(direction));
    if (bend.lengthSq() < 0.01) {
      const outward = side === 'l' ? 1 : -1;
      bend.set(outward, 0, 0).addScaledVector(direction, -outward * direction.x);
    }
    bend.normalize();
    joint.copy(shoulder).addScaledVector(direction, along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
    wrist.copy(shoulder).addScaledVector(direction, reach);
    pointBone(upper, forearm, joint);
    pointBone(forearm, hand, wrist);
    hand.getWorldPosition(grip);
  };
}
