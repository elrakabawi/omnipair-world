import {crossesCamera} from './sightline.js';
import {Brush} from './atelier.js';
import {trialAltar} from './equinox.js';
import {makeBoat} from './skiff.js';
export {makeBoat};
import {createRiddleArt} from './riddle-art.js';
import {riddles} from './riddles.js';
import {basin} from './sea-magic.js';
import * as THREE from 'three';
import { CHAPTERS } from './chapters.js';
import { docks, heightAt } from './land.js';
import { paintMaterial } from './fantasy-art.js';
import { createLoanArt } from './loan-art.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function lettering(lines, { width = 768, height = 168, size = 36, page = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = page ? '#e5d5b3' : '#27242c';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = page ? '#997148' : '#a18357';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.fillStyle = page ? '#382b2b' : '#f5e0b8';
  ctx.textAlign = page ? 'left' : 'center';
  let y = page ? 65 : 65;
  for (const line of lines) {
    ctx.font = `${line.bold ? 'bold ' : ''}${line.size ?? size}px Georgia`;
    const words = line.text.split(' ');
    let row = '';
    for (const word of words) {
      if (ctx.measureText(row + word).width > width - 90 && row) {
        ctx.fillText(row.trim(), page ? 44 : width / 2, y);
        y += (line.size ?? size) * 1.34;
        row = '';
      }
      row += word + ' ';
    }
    ctx.fillText(row.trim(), page ? 44 : width / 2, y);
    y += (line.size ?? size) * 1.6;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return paintMaterial('#ffffff', { map: texture, side: THREE.DoubleSide });
}

export function createStoryWorld(group, encounters) {
  const stone = paintMaterial('#716974'), brass = paintMaterial('#be9462');
  const pale = paintMaterial('#ffdda1'), blue = paintMaterial('#9ee2e2');
  const sun = paintMaterial('#ffb35c'), moon = paintMaterial('#a9c8ff');
  const crystal = new THREE.OctahedronGeometry(0.25);
  const nodes = [], books = [];
  const isle = CHAPTERS.findIndex(chapter => chapter.site === 'isle');
  const loanSites = {};
  let loanArt;
  const bead = new THREE.SphereGeometry(0.1, 5, 4);

  function add(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  /** Where each of a chapter's rites is done: one place per position; a choice has an altar per option and its
   *  cashout is done at the same altars; a dock rite is at that dock's landing. */
  function placements(chapter, center) {
    const places = [];
    const at = (x, z) => places.find(place => Math.abs(place.x - x) < 0.01 && Math.abs(place.z - z) < 0.01);
    for (const step of chapter.steps ?? []) {
      if (step.kind === 'choice') {
        for (const option of step.options) places.push({ x: center.x + option.x, z: center.z + option.z, steps: [step], option: option.id, label: option.label });
        continue;
      }
      if (step.kind === 'cashout') { places.filter(place => place.option).forEach(place => place.steps.push(step)); continue; }
      const dock = step.dock && docks()[step.dock];
      const x = dock ? dock.x : center.x + step.x, z = dock ? dock.z : center.z + step.z;
      const place = at(x, z);
      if (place) place.steps.push(step);
      else places.push({ x, z, steps: [step], label: step.label, dock: step.dock });
    }
    return places;
  }

  CHAPTERS.forEach((chapter, index) => {
    const center = encounters[index].keeper.model.position;
    for (const place of placements(chapter, center)) {
      const [step] = place.steps;
      const root = new THREE.Group();
      root.position.set(place.x, heightAt(place.x, place.z), place.z);
      // Keep the same interactive roots and reach. The island's three instruments share one visual state.
      if (index === isle && ['pledge', 'borrow', 'gate'].includes(step.id)) {
        loanSites[step.id] = root;
        group.add(root);
        nodes.push({ chapter: index, root, steps: place.steps, reach: 1.85, instrument: true });
        continue;
      }
      if(step.kind==='choice'){
        group.add(root);
        nodes.push({chapter:index,root,steps:place.steps,option:place.option,reach:1.85,trial:trialAltar(root,place.option)});
        continue;
      }
      if(step.kind==='pool')basin(root,step.id==='reserve-moon');else if(step.kind!=='beacon') {
      add(root, new THREE.CylinderGeometry(0.63, 0.8, 0.6, 7), stone, 0, 0.3, 0);
      add(root, new THREE.TorusGeometry(0.62, 0.09, 5, 16), brass, 0, 0.64, 0).rotation.x = Math.PI / 2;
      }
      const light = add(root, crystal, (place.option === 'long' ? sun : place.option === 'short' ? moon : pale).clone(), 0, 1.04, 0);
      const contents = new THREE.Group();
      const coins = step.kind === 'exchange' || step.kind === 'loan' || step.kind === 'buy' || step.kind === 'cashout';
      for (let i = 0; i < 8; i++) {
        const piece = add(contents, coins ? bead : crystal, i % 2 ? pale : blue,
          Math.cos(i * 2.4) * 0.34, 0.72 + 0.06 * (i % 3), Math.sin(i * 2.4) * 0.34);
        piece.scale.setScalar(coins ? 1 : 0.5);
      }
      root.add(contents);
      if (step.kind === 'gate') add(root, new THREE.TorusGeometry(0.84, 0.12, 5, 18, Math.PI), brass, 0, 0.72, 0);
      if (step.kind === 'range' || step.kind === 'beacon' || step.kind === 'choice') light.scale.set(1.1, 2.2, 1.1);
      const label = add(root, new THREE.PlaneGeometry(2.7, 0.59), lettering([{ text: place.label, bold: true }, { text: '✦', size: 25 }]), 0, 1.94, 0);
      group.add(root);
      nodes.push({ chapter: index, root, light, label, contents, steps: place.steps, option: place.option, dock: place.dock, reach: place.dock ? 3.2 : 1.85 });
    }

    // The keeper stands to one side of the central battle and its three braziers.
    const centreX = center.x;
    if(index===6){ center.x-=5.5;center.z+=1.7;center.y=heightAt(center.x,center.z); }
    const root = new THREE.Group();
    const x = centreX + 6.4, z = center.z + 3.8;
    root.position.set(x, heightAt(x, z), z);
    const mount=new Brush(),gold='edaf59',iron='312541',wood='68413d';
    for(const side of [-1,1]){
      const u=.91*side;
      mount.post(iron,u,.12,0,.19,.278,.69,8)
        .post(gold,u,.412,0,.221,.198,.077,8)
        .post(wood,u,1.47,-.142,.086,.136,2.18,7)
        .post(gold,u,2.607,-.142,.157,.195,.076,8)
        .petal(gold,u,2.745,-.142,.085,.224,.085);
      mount.line(wood,[u,.257,-.431],[u,.63,.078],.083);
      mount.box(gold,0,1.648+side*.996,-.08,2.14,.065,.185);
      mount.box(iron,u*1.099,1.65,-.035,.111,2.02,.22);
      mount.box(gold,u*1.067,1.65,.076,.032,1.954,.044);
      for(const sign of [-1,1])mount.petal(gold,u*sign,1.65+side*.923,.086,.074,.105,.046);
    }
    mount.box(wood,0,1.65,-.135,2.05,2.027,.163);
    mount.ring(gold,0,2.61,-.168,.467,.035);
    mount.ring(iron,0,2.61,-.169,.386,.071);
    mount.mesh(root);
    const page = add(root,new THREE.PlaneGeometry(1.887,1.887),brass,0,1.65,.019);
    root.rotation.y = -0.5;
    const memory = add(root, crystal, blue, 0, 2.805, -.16);
    memory.scale.set(.4, .65, .4);
    group.add(root);
    books.push({ root, page, memory, chapter: index });
  });

  // The skiff at each dock it sails from or lands at: shown from the chapter that first uses that dock.
  const boats = Object.keys(docks()).map(id => {
    const first = CHAPTERS.findIndex(chapter => chapter.steps?.some(step => step.dock === id));
    const landing = CHAPTERS.findIndex(chapter => chapter.steps?.some(step => step.to === id));
    const from = [first, landing + 1].filter(i => i > 0 || (i === 0 && first === 0));
    const boat = makeBoat();
    const { water, x, z } = docks()[id];
    boat.position.set(water.x, 0.12, water.z);
    boat.rotation.y = Math.atan2(x - water.x, z - water.z) + Math.PI / 2 - .95;
    group.add(boat);
    return { id, boat, from: from.length ? Math.min(...from) : Infinity, away: false };
  });

  let stage = 0, mission;
  const art = new Map();
  const albums = new Map();
  const chosen = node => !node.option || mission.next()?.kind !== 'cashout' || node.option === mission.state.choice;
  return {
    sync(index, progress) {
      stage = index;
      mission = progress;
      const site=Math.min(index,CHAPTERS.length-1);
      const kind=CHAPTERS[site]?.steps?.[0]?.kind;
      if (riddles[kind] && !art.has(site)) {
        art.set(site,createRiddleArt(group,encounters[site].keeper.model.position,nodes.filter(n=>n.chapter===site),kind));
      }
      if(site>4 && !art.has(4)){
        art.set(4,createRiddleArt(group,encounters[4].keeper.model.position,nodes.filter(n=>n.chapter===4),'range'));
      }
      for(const [i,a] of art){
        a.root.visible=i===site || i===4&&site>4;
        if(i===4 && site>4)a.update({next:()=>null,done:()=>true,state:{}},encounters[4].keeper.model.position,0);
      }
      for (const node of nodes) node.root.visible = node.chapter <= stage && (node.chapter === stage || !node.option);
      if (stage >= isle) {
        loanArt ??= createLoanArt(loanSites);
        loanArt.sync(mission, stage > isle);
      }
      for (const book of books) {
        book.root.visible = book.chapter < stage;
        if(book.root.visible && book.page.material===brass) {
          const art = CHAPTERS[book.chapter].story.art;
          const i = Number(art.slice(-1));
          const file = art.slice(0,-1);
          if (!albums.has(file)) {
            const pages=[];
            const image=new Image();
            image.onload=()=>{for(const page of pages)page.needsUpdate=true;};
            image.src=import.meta.env.BASE_URL+'murals/'+file+'.webp';
            albums.set(file,{image,pages});
          }
          const {image,pages}=albums.get(file);
          const texture = new THREE.Texture(image);
          pages.push(texture);
          if(image.complete)texture.needsUpdate=true;
          texture.repeat.set(.493,.493);
          texture.offset.set((i%2)*.5+.003, (i>1?0:.5)+.003);
          texture.colorSpace = THREE.SRGBColorSpace;
          book.page.material=paintMaterial('#ffffff',{map:texture});
        }
      }
      for (const entry of boats) entry.boat.visible = !entry.away && stage >= entry.from;
    },
    /** Hides the skiff at a dock while it is out sailing, and shows it again. */
    boatAway(id, away) {
      const entry = boats.find(b => b.id === id);
      if (!entry) return;
      entry.away = away;
      entry.boat.visible = !away && stage >= entry.from;
    },
    nextNode() {
      const step = mission.next();
      if (!step) return null;
      const options = nodes.filter(node => node.chapter === stage && node.steps.includes(step) && chosen(node));
      return options[0] ?? null;
    },
    nearby(feet) {
      return nodes.find(node => node.chapter === stage && distance(node.root.position, feet) < node.reach);
    },
    clearView(feet,eye) {
      for (const book of books) book.root.visible = book.chapter < stage && !crossesCamera(book.root.position, feet, eye, 1.67);
    },
    memoryAt(feet) { return books.find(book => book.chapter < stage && distance(book.root.position, feet) < 2.6); },
    update(time, feet, eye) {
      const next = mission.next();
      art.get(Math.min(stage,CHAPTERS.length-1))?.update(mission,feet,time,eye);
      if (stage >= isle) loanArt.update(time, feet);
      if(stage>4)art.get(4).root.visible=Math.abs(feet.z-115)<72;
      for (const node of nodes) {
        if (!node.root.visible || node.instrument) continue;
        if(node.trial){node.trial(time,feet,mission.state.choice===node.option);continue}
        const kind=node.steps[0].kind;
        const puzzle=!!riddles[kind];
        node.light.visible=node.contents.visible=!puzzle;
        if(puzzle){node.label.visible=false;continue;}
        const current = !puzzle && node.chapter === stage && node.steps.includes(next) && chosen(node);
        const done = node.chapter < stage || node.steps.every(step => mission.done(step.id));
        node.light.material.color.setStyle(current ? '#fff1b2' : done ? '#99e5d0' : '#655b74', THREE.LinearSRGBColorSpace);
        node.light.position.y = 1.04 + (current ? Math.sin(time * 3) * 0.12 : 0);
        node.light.rotation.y = time * (current ? 1.8 : 0.35);
        node.contents.children.forEach((piece, i) => {
          const step = node.steps[0];
          const traded = step.pool && mission.done(step.id) && node.chapter === stage;
          piece.visible = done || current;
          if (traded) piece.position.y = 0.73 + (i < 6 ? 0.12 : 0);
        });
        node.label.visible = !node.dock && !crossesCamera(node.root.position, feet, eye, 1.5) && (node.chapter!==5 || current) && node.chapter === stage && distance(node.root.position, feet) < (node.steps[0].kind==="pool" ? 3.2 : 11);
        if (node.label.visible) node.label.rotation.y = Math.atan2((eye??feet).x - node.root.position.x, (eye??feet).z - node.root.position.z);
      }
      for (const { memory } of books) memory.rotation.y = time * 0.55;
      for (const { boat } of boats) if (boat.visible) boat.position.y = 0.12 + 0.06 * Math.sin(time * 1.3 + boat.position.x);
    },
    inspect: () => nodes.filter(node => node.chapter === stage).map(node => ({ at: node.root.position.toArray(), actions: node.steps.map(step => step.id), name: node.steps[0].label, option: node.option ?? null, dock: node.dock ?? null })),
    memories: () => books.filter(book => book.chapter < stage).map(book => ({ chapter: book.chapter, at: book.root.position.toArray() })),
  };
}
