import {makePassage} from './passage.js';
import * as THREE from 'three';
import { rng } from '../world/noise.js';
import { heightAt, wayX } from './land.js';
import { CREAM } from './brand.js';
import { CHAPTERS, REGIONS, anchorOf } from './chapters.js';

const KEY = 'omnipair-world.adventure.v1';
const PHASES = [0, 0.13, 0.27, 0.44, 0.60, 0.74, 0.92, 1];
export function createJourney({ remember, phase }) {
  let count = 0;
  if (remember) {
    try {
      const saved = Number(localStorage.getItem(KEY));
      if (Number.isInteger(saved)) count = THREE.MathUtils.clamp(saved, 0, CHAPTERS.length);
    } catch { /* storage off */ }
  }
  let previous = PHASES[count], target = previous, blend = 1, firstLight = true;
  phase.value = previous;
  function daylight(fraction) {
    const to = THREE.MathUtils.lerp(PHASES[count], PHASES[count+1] ?? 1, fraction || 0);
    if (firstLight) {
      phase.value = target = previous = to;
      firstLight = false;
    } else if (target !== to) {
      previous = phase.value;
      target = to;
      blend = 0;
    }
  }

  const group = new THREE.Group();
  const solid = [];
  const rand = rng(3318);
  const geometry = new THREE.DodecahedronGeometry(1, 0);
  const normals = geometry.getAttribute('normal');
  const shades = new Float32Array(normals.count * 3);
  for (let i = 0; i < normals.count; i++) {
    const light = THREE.MathUtils.clamp(-0.42 * normals.getX(i) + 0.7 * normals.getY(i) + 0.4 * normals.getZ(i), -1, 1);
    shades.fill(0.73 + 0.27 * light, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  const paint = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  const stoneColors = ['#ab9679', '#897761', '#52576b'];
  const stoneMaterials = stoneColors.map((color) => new THREE.MeshBasicMaterial({ color: paint(color), vertexColors: true }));
  const terraces = ['#aa9d89', '#807365', '#63687c'].map((color) => new THREE.MeshBasicMaterial({ color: paint(color), vertexColors: true }));

  function rock(region, x, z, width, height, depth, lift = 0) {
    const y = heightAt(x, z) + lift;
    const mesh = new THREE.Mesh(geometry, rand() < 0.42 ? terraces[region] : stoneMaterials[region]);
    mesh.position.set(x, y + height * 0.39, z);
    mesh.scale.set(width, height, depth);
    mesh.rotation.y = rand() * Math.PI;
    group.add(mesh);
    if (height > 1.1) solid.push({ x, y: mesh.position.y, z, hx: width * 0.65, hy: height * 0.65, hz: depth * 0.65, yaw: mesh.rotation.y });
  }

  const markerMaterial = new THREE.MeshBasicMaterial({ color: paint('#ffe8a9') });
  const sites = CHAPTERS.map((chapter) => {
    const region = chapter.style;
    const anchor = anchorOf(chapter);
    const z = anchor.z - 1, x = anchor.x + 4.4;
    const y = heightAt(x, z);
    const pillar = [1.2, 2.3, 4][region];
    rock(region, x, z, 1.2, pillar, 0.9);
    for (let j = 0; j < 5 + region * 2; j++) {
      const angle = j * 2.39996;
      const radius = 2.1 + rand() * (2 + region);
      const height = 0.28 + rand() * (0.6 + region * 0.6);
      rock(region, x + Math.cos(angle) * radius, z + Math.sin(angle) * radius, 0.7 + rand() * 0.7, height, 0.6);
    }
    if (region > 0) {
      rock(region, x + 4, z - 3.5, 1.1, pillar * 1.4, 1);
      rock(region, x + 4.3, z + 3.5, 1.2, pillar * 1.2, 1);
    }
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.37), markerMaterial);
    marker.position.set(x, y + pillar * 1.3 + 0.8, z);
    group.add(marker);
    return { x, y, z, marker };
  });

  const shore = sites[0];
  const bowlMaterial = new THREE.MeshBasicMaterial({ color: paint('#c5b29a') });
  for (const dx of [-1.8, 1.8]) {
    const bowl = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.15, 5, 13), bowlMaterial);
    bowl.position.set(shore.x + dx, heightAt(shore.x + dx, shore.z + 1.8) + 0.36, shore.z + 1.8);
    bowl.rotation.x = -Math.PI / 2;
    group.add(bowl);
  }

  const gate = sites[4];
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 8), new THREE.MeshBasicMaterial({ color: paint('#8e7c6b') }));
  lintel.position.set(gate.x + 4.2, heightAt(gate.x + 4.2, gate.z) + 3.2, gate.z);
  lintel.rotation.x = 0.03;
  group.add(lintel);

  const last = sites.at(-1);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.14, 5, 18), new THREE.MeshBasicMaterial({ color: paint('#a09793') }));
  crown.position.set(last.x, last.y + 5, last.z);
  crown.rotation.x = Math.PI * 0.14;
  group.add(crown);
  const unlit = paint('#a09793'), lit = paint('#f9e6c7');

  const murals = ['origins.webp', 'shore.webp', null, null, 'terraces.webp', null, 'dusk-v2.webp'];
  const textures = new THREE.TextureLoader();
  murals.forEach((file, i) => {
    if (!file) return;
    const { x, z } = sites[i], east = x + 7.5;
    const painting = new THREE.Group();
    painting.position.set(east, heightAt(east, z) + 1.85, z);
    painting.rotation.y = -0.85;
    const backing = new THREE.Mesh(new THREE.BoxGeometry(3.14, 1.99, 0.1), new THREE.MeshBasicMaterial({ color: paint('#5b453a') }));
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.85), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    surface.visible = false;
    surface.position.z = 0.055;
    painting.add(backing, surface);
    group.add(painting);
    textures.load(`${import.meta.env.BASE_URL}journey/${file}`, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      surface.material.map = texture;
      surface.material.needsUpdate = true;
      surface.visible = true;
    });
  });

  const passages = [
    { z: 148, unlock: 4, name: 'Liquidity Terraces' },
    { z: -76, unlock: 6, name: 'Dusk Point' },
  ].map(passage => {
    const root = new THREE.Group();
    const x = wayX(passage.z), y = heightAt(x, passage.z);
    root.position.set(x, y, passage.z);
    const {seal,rune} = makePassage(root,x,passage.z,y,passage.unlock===6);
    group.add(root);
    return { ...passage, root, seal, rune, x, y, hx: 3.85, hy: 2.3, hz: 0.23 };
  });

  const mapPlaces = sites.map(({ x, z }, index) => {
    const chapter = CHAPTERS[index];
    // on the island the wanderer comes back to the keeper from the west; on the headland, from the way just south
    const go = chapter.site ? { x: x - 10, z: z + 3, fx: x, fz: z } : { x: wayX(z + 4.2), z: z + 4.2, fx: x, fz: z };
    if(index>=4){
      const centre=anchorOf(chapter);
      go.z=centre.z+(index===6?11:8.6);go.x=wayX(go.z);
      go.fx=wayX(centre.z-2);go.fz=centre.z-2;
    }
    if(index===1){go.z=z+9.5;go.x=wayX(go.z);go.fx=anchorOf(chapter).x;go.fz=z;}
    return {
      id: `chapter-${index + 1}`, kind: 'chapter', name: chapter.name, x, z, accent: CREAM,
      icon: `<span class="chapter-pin">${index + 1}</span>`,
      available: () => index <= count,
      go,
    };
  });
  function save() {
    if (remember) try { localStorage.setItem(KEY, count); } catch { /* storage off */ }
  }
  function refresh() {
    sites.forEach(({ marker }, i) => { marker.visible = i === count; });
    for (const passage of passages) {
      passage.root.visible = passage.seal.visible = passage.rune.visible = count < passage.unlock;
    }
  }
  refresh();

  return {
    group, solid, mapPlaces, passages, daylight,
    available(z) { return passages.every(passage => count >= passage.unlock || z >= passage.z); },
    get count() { return count; },
    get current() { return CHAPTERS[count]; },
    get region() { return REGIONS[(CHAPTERS[count] ?? CHAPTERS.at(-1)).region]; },
    complete(index) {
      if (index !== count || count >= CHAPTERS.length) return false;
      count++;
      save();
      refresh();
      return true;
    },
    reset() {
      count = 0; firstLight = true;
      save();
      refresh();
    },
    update(dt, feet) {
      for (const passage of passages) {
        const d = feet ? Math.hypot(feet.x-passage.x,feet.z-passage.z) : 0;
        passage.root.visible = count < passage.unlock && d < 96;
        if (!passage.root.visible) continue;
        passage.root.scale.y = 1 - THREE.MathUtils.smoothstep(d, 80, 96);
        passage.rune.rotation.z += dt * 0.25;
      }
      const marker = sites[count]?.marker;
      if (marker) marker.rotation.y += dt * 1.4;
      if (blend < 1) {
        blend = Math.min(1, blend + dt / 3.25);
        phase.value = THREE.MathUtils.lerp(previous, target, blend * blend * (3 - 2 * blend));
      }
      crown.material.color.copy(unlit).lerp(lit, THREE.MathUtils.smoothstep(phase.value, 0.88, 0.99));
    },
  };
}
