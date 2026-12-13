import {pilotage,bridgeSolids} from './pilotage.js';
import {ports,track} from './archipelago.js';
import {islandArt} from './atoll-art.js';
import {portArt} from './port-art.js';
import {plantDrive} from './plant.js';
import {handheld,fitPhone,enterShore} from './mobile-entry.js';
import {painting,mountStory,hatMark} from './homeward.js';
import {playControls} from './play-controls.js';
let controls;
import {createVoices} from './voices.js';
let voices;
import {setupTouch} from './touch.js';
import {startRun} from './speedrun.js';
import {parting} from './parting.js';
import {contact} from './grounding.js';
import {shore,shoreSolids} from './tidelight.js';
// The wanderer on a headland at sunset: he walks north along the clifftop with the sea and the low sun on his left.
// Painted with the same painter as the other two scenes (src/oilpaint); only the world is new.
//   ?capture       no clock: window.lab.step(dt, n) advances it (for stills and films)
//   ?quality=high|medium|low, ?dither=0, ?dmatrix=16, ?dsize=, ?impasto=, ?sens=, ?invert=1, ?fov=
//                  the options menu's settings (options.js) for this visit, not saved
//   ?canvas=0      part of the finish, for comparing
//   ?patch-test=1  Patch's test: an autopilot walks him, opens a stone and lights the great mark, logging pass/fail
import * as THREE from 'three';
import RAPIER from '../figure/rapier/rapier.mjs';
import { createShared, WIND } from '../oilpaint/common.js';
import { createBrushSheet, KNIFE } from '../oilpaint/brush.js';
import { createShade } from '../oilpaint/shade.js';
import { createFrame } from '../oilpaint/finish.js';
import { noise } from '../world/noise.js';
import { createFigure } from '../figure/figure.js';
import { Animator } from '../figure/animator.js';
import { Player } from '../figure/player.js';
import { Input } from '../figure/input.js';
import { Follow } from '../figure/camera.js';
import { prepareLand, createLand, heightAt, wayX, edgeX, docks, START, POINT, ARCH, SUN, EXTENT } from './land.js';
import { createGround } from './ground.js';
import { createSky } from './sky.js';
import { createSea } from './sea.js';
import { createArch } from './arch.js';
import { createOmni } from './omni.js';
import { createHud } from './hud.js';
import { createBrowse } from './boards.js';
import {seaChart} from './chart.js';
import { createMap } from './map.js';
import { createGoals, createGoalsUi, twoStep } from './achievements.js';
import { loadSettings, createOptionsUi } from './options.js';
import { createMusic } from './music.js';
import { createJourney } from './journey.js';
import { createJourneyUi } from './journey-ui.js';
import { createAdventure } from './adventure.js';
import { makeBoat } from './story-world.js';
import { createMotionFeedback } from './motion-feedback.js';
import { CHAPTERS, REGIONS } from './chapters.js';
import { CREAM, iconMarkup, symbolMarkup } from './brand.js';

const q = new URLSearchParams(location.search);
const capture = q.has('capture');
const patchTest = q.get('patch-test') === '1';
const campaign = !capture && !patchTest && !q.has('clean');

// Patch's game rules: pause while the page is hidden or the window has lost focus (Patch lets go of held keys then).
// The test window is driven by its autopilot and may never be focused, so there only hiding pauses it.
let hidden = document.hidden, blurred = false;
let loaded = false, timedRun;
addEventListener('visibilitychange', () => { hidden = document.hidden; if (loaded) run(); });
addEventListener('blur', () => { blurred = !patchTest; if (loaded) run(); });
addEventListener('focus', () => { blurred = false; if (loaded) run(); });
const loading = document.querySelector('#loading .label');
const progress = (value, label) => { if (loading) loading.textContent = label; document.getElementById('loading')?.style.setProperty('--done', value.toFixed(3)); };
progress(0.03, 'Laying the ground');
const timings = {};
let mark = performance.now();
const lap = (name) => { const now = performance.now(); timings[name] = Math.round(now - mark); mark = now; };

const phone = campaign && handheld();
const askEntry = phone && !q.has('test') && !q.has('nopad');
if (phone) fitPhone();
const compactDevice = phone || matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(capture || phone ? 1 : Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.autoClear = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
document.getElementById('view').appendChild(renderer.domElement);

// sunset: the sun low over the sea, peach air toward it and lilac blue away, thin enough to see the far headlands
const shared = createShared();
shared.uJourneyPhase = { value: -1 };
shared.tBrush.value = createBrushSheet();
shared.uSunDir.value.copy(SUN);
shared.uHaze.value.setRGB(0.55, 0.58, 0.82);
shared.uHazeSun.value.setRGB(0.98, 0.7, 0.5);
shared.uHazeGlow.value.setRGB(0.12, 0.08, 0.02);
shared.uHazeDensity.value = 0.0003;
shared.uShadeBias.value = 0.0006;
shared.uBounce.value.setRGB(0.09, 0.05, 0.03);
shared.uGlazeMul.value.setRGB(0.42, 0.42, 0.72); // his shadow on the turf is blue violet
shared.uGlazeAdd.value.setRGB(0.02, 0.02, 0.07);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.3, 16000);
lap('start');

let told = 0;
const say = (value, label) => { told = Math.max(told, value); progress(told, label); };
const figureComing = createFigure(shared, (done) => say(0.05 + 0.55 * done, 'Fetching the wanderer'), {}, { cells: [KNIFE, 4] });

const turn = () => new Promise((resolve) => setTimeout(resolve, 0));
await prepareLand((done) => { say(0.03 + 0.09 * done, 'Laying the ground'); return turn(); }, { campaign });
const land = createLand(shared);
lap('land');
say(0.12, 'Laying the turf');
await turn();
const ground = campaign ? {follow(){},counts:{}} : createGround(shared);
lap('ground');
const sky = campaign ? {} : createSky(shared);
const sea = campaign ? {} : createSea(shared);
const arch = createArch(shared);
const journey = campaign ? createJourney({ remember: true, phase: shared.uJourneyPhase }) : null;
if(journey && !journey.count) document.querySelector('#loading .label')?.before(painting());
const journeyComplete = () => journey?.count === CHAPTERS.length;
const omni = createOmni(shared, { remember: !capture && !patchTest, beaconUnlocked: journeyComplete });
land.shade.add(arch.caster, omni.caster);
// The sun sees the whole headland from just over the sea: its picture of the shade is long and shallow, the
// cliffs' shadows lying far across the shelf and the stacks'.
const shade = createShade(renderer, shared, land.shade, { sun: SUN, size: [4096, 2048], box: [760, 190], centre: [40, 20, 40], back: 1400, near: 300, far: 2500 });
lap('shade');
say(0.25, 'Fetching the wanderer');
await turn();
const shoreUpdate=campaign ? shore(scene,renderer) : null;
if(!campaign)scene.add(sky.group, sea.group, land.mesh, ground.group, arch.group, omni.group);
if (journey) {scene.add(...journey.passages.map(p=>p.root));journey.solid.splice(0,journey.solid.length,...shoreSolids,...bridgeSolids());omni.solid.length=0;}

await RAPIER.init();
const physics = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
{
  const f = land.heightField();
  physics.createCollider(RAPIER.ColliderDesc.heightfield(f.cells, f.cells, f.heights, { x: 2 * f.half, y: 1, z: 2 * f.half }));
  for (const s of [...omni.solid, ...(journey?.solid ?? [])]) {
    physics.createCollider(RAPIER.ColliderDesc.cuboid(s.hx, s.hy, s.hz).setTranslation(s.x, s.y, s.z).setRotation({ x: 0, y: Math.sin(s.yaw / 2), z: 0, w: Math.cos(s.yaw / 2) }));
  }
}
const passageColliders = (journey?.passages ?? []).map(passage => ({
  passage,
  collider: physics.createCollider(RAPIER.ColliderDesc.cuboid(passage.hx, passage.hy, passage.hz)
    .setTranslation(passage.x, passage.y + passage.hy, passage.z)),
}));
lap('physics');

const figure = await figureComing;
const { man } = figure;
scene.add(man.object,figure.cloakMesh,figure.dabs);
const animator = new Animator(man);
const spawn = new THREE.Vector3(START.x, heightAt(START.x, START.z), START.z);
const player = new Player({ RAPIER, world: physics, man, animator, spawn, yaw: Math.PI, sprintStamina: true, responsive: campaign });
const follow = new Follow(camera);
follow.yaw = Math.PI+(campaign ? .19 : 0);
// the eye sits low and looks a little up past him: the picture is half sky
follow.pitch = campaign ? .175 : -.04;
follow.lift = campaign ? .895 : 1.2;if(campaign){follow.want=follow.distance=5.44;follow.side=1.04;}
follow.sink = 0.7;
// the coast is a picture to look over: the eye may climb almost straight above him and step far back
follow.pitchRange = [-0.9, 1.5];
follow.reach = [2.8, 90];
const input = new Input(renderer.domElement, { pads: !capture && !q.has('nopad'), shield: campaign });
physics.step();
lap('figure');

const frame = createFrame(renderer, shared,{samples:compactDevice ? 0 : 4});
frame.uniforms.uCanvas.value = q.has('canvas') ? +q.get('canvas') : 1;
frame.uniforms.uShafts.value = 0; // the air over the headland is open: no sun standing between trunks

// The options (options.js): ?quality and the rest win for this visit, then what was chosen before, then Patch's
// performance mode. What each one does to the picture, the eye and the mouse:
const settings = loadSettings({ remember: !capture && !patchTest, auto: (key) => (key === 'quality' ? window.patch?.quality ?? (compactDevice ? 'medium' : 'high') : undefined) });
const music = capture || patchTest || q.has('clean') ? null : createMusic();
const updateMusic = () => {
  const count = journey?.count ?? 0;
  music?.setProgress(journey ? count : omni.found.filter(Boolean).length);
};
updateMusic();
omni.on('read', updateMusic);
// pixels per CSS pixel at each quality: Medium draws at the screen's own pixels, Low at three quarters of them
const RATIO = { high: () => Math.min(devicePixelRatio, 1.5), medium: () => Math.min(devicePixelRatio, 1), low: () => 0.75 * Math.min(devicePixelRatio, 1) };
let fov = 46, shake = 45;
const APPLY = {
  quality(v) {
    renderer.setPixelRatio(capture ? 1 : (RATIO[v] ?? RATIO.high)());
    renderer.setSize(innerWidth, innerHeight);
    frame.resize();
  },
  dither(v) { frame.uniforms.uDither.value = v ? 1 : 0; },
  pattern(v) { frame.uniforms.uDitherMatrix.value = v > 8 ? 16 : 8; },
  ditherSize(v) { frame.uniforms.uDitherSize.value = v; },
  relief(v) { shared.uImpasto.value = v; }, // Normal, 0.5: the knife's paint stands low, a thin lip and no slabs
  captureMouse(v) { input.capture = !!v; if (!v) input.releaseLook(); },
  sensitivity(v) { input.sensitivity = 0.0022 * v; },
  invertY(v) { input.invertY = !!v; },
  shake(v) { shake = THREE.MathUtils.clamp(v,0,100); },
  fov(v) { fov = v; },
  voice(v) { voices?.enable(v); },
  ambience(v) { music?.setAmbience(v); },
  effects(v) { music?.setEffects(v); },
  musicVolume(v) { music?.setVolume(v); controls?.refresh(); },
  infiniteStamina(v) { player.setInfiniteStamina(!!v); },
};
for (const [key, v] of Object.entries(settings.values)) APPLY[key](v);
/** Makes a setting so now; saved unless save is false. */
function setOption(key, value, save = true) {
  if (!settings.set(key, value, save)) return false;
  APPLY[key](value);
  options?.show(key);
  return true;
}
window.patch?.addEventListener?.('qualitychange', () => setOption('quality', window.patch.quality ?? 'high', false));

const wind = { x: WIND.x, z: WIND.y };
let time = 0;
function air(x, y, z, out) {
  const along = x * wind.x + z * wind.z, across = -x * wind.z + z * wind.x;
  const gust = THREE.MathUtils.clamp(0.5 + 0.8 * noise((along - time * 4) / 40, across / 90) + 0.3 * noise((along - time * 6.5) / 11, across / 17), 0, 1);
  const speed = 0.6 + 3.6 * gust * gust;
  return out.set(wind.x * speed, 0.25 * Math.sin(time * 2.3 + x) * gust, wind.z * speed);
}

function place(x, z, yaw) {
  const y = heightAt(x, z), half = player.halfHeight();
  player.body.setTranslation({ x, y: y + player.t.radius + half + 0.05, z }, true);
  physics.propagateModifiedBodyPositionsToColliders();
  player.feet.set(x, y, z); player.prevFeet.copy(player.feet); player.visualY = y;
  player.vel.set(0, 0, 0); player.speed = 0; player.mode = 'move'; player.grounded = true;
  player.cancelRoll();
  motionFeedback?.reset();
  player.yaw = player.lastYaw = yaw;
  animator.lock = null; animator.lockOff = null;
  animator.enter(animator.locoState({ strafe: false }), 0.05);
}

// Omnipair's stones: E by one browses its board (boards.js; reading the last slide marks it found), E again leaves.
// By the great mark E opens its panel; E again, or walking off, closes it.
const hud = capture || q.has('clean') ? null : createHud();
const quest = { near: -1, open: -1 };
const motionFeedback = journey ? createMotionFeedback(scene) : null;
const adventure = journey ? createAdventure({
  journey,
  feet: () => player.feet,
  actor: man.object,
  bones: man.bones, animator,
  canRoll: () => player.canRoll && !player.sliding,
  evading: () => player.evading,
  rolling: () => player.rollProgress !== null || player.sliding,
  spendStamina: (amount) => player.spendStamina(amount),
  onComplete() { updateMusic(); timedRun?.advance(); },
  onDefeat: placeAt,
  onSail: (route) => setSail(route),
  effect(name) { music?.effect(name); motionFeedback?.react(name); },
}) : null;
const stepThrough = plantDrive(animator,player);
const journeyUi = adventure ? createJourneyUi(journey, adventure, player) : null;
if (adventure) {
  mountStory(journey,player);
  scene.add(adventure.group);
  if (journey.count) placeAt(journey.mapPlaces[Math.min(journey.count, CHAPTERS.length - 1)].go);
  try {
    const arrival=localStorage.getItem('pairlands.arrival');
    if(arrival && arrival===({3:'isle',4:'terrace'})[journey.count]){
      const p=docks()[arrival];
      placeAt({x:p.x,z:p.z,fx:2*p.x-p.water.x,fz:2*p.z-p.water.z});
    }
    if(arrival)localStorage.removeItem('pairlands.arrival');
  }catch{}
}
// The skiff between docks: boarding it hands the wanderer to the water for a few seconds, the camera trailing, and
// sets him down at the next dock's landing facing inland.
const dockside=campaign ? parting(scene) : null;
const voyageBoat = adventure ? makeBoat() : null;
if (voyageBoat) { voyageBoat.visible = false; scene.add(voyageBoat); }
let voyage = null;
const gardens=adventure ? islandArt(scene) : null;
const crossings=adventure ? portArt(scene) : null;
const pilot=adventure ? pilotage({scene,journey,sail:setSail,openMap:()=>map.open(),effect:key=>music?.effect(key),
  modal(on){
    if(on){input.releaseLook();input.release()}
    input.lockable=!on&&!menuOpen();
    document.body.classList.toggle('berthing',on)
  }
}):null;
if(pilot?.chart.checkpoint())placeAt(pilot.chart.checkpoint());
function chartFrame(at,yaw){
  gardens?.(time,at);crossings?.(time,at)
  return pilot?.frame(time,at,camera.position,yaw,voyage)
}
const deck = new THREE.Vector3();
function setSail({ from, to, path, key }) {
  // Leave the bent-over sprint recovery on the jetty. Only the cosmetic
  // idle blend is reset. Boarding grants no stamina or other resources.
  animator.tired=false;animator.tiredMix=0
  animator.enter(animator.locoState({strafe:false}),.12)
  const piers=path?ports():docks()
  const a = piers[from], b = piers[to];
  const length = Math.hypot(b.water.x - a.water.x, b.water.z - a.water.z);
  voyage = { from, to, a, b, t: 0, duration: THREE.MathUtils.clamp(length / 11, 6, 14), yaw: Math.atan2(b.water.x - a.water.x, b.water.z - a.water.z) };
  voyage.course=path||track([a.water,b.water])
  voyage.sounded=0
  if(path){
    voyage.path=key
    voyage.duration=THREE.MathUtils.clamp(path.length/18,3.5,17)
    voyage.yaw=path.sample(0).yaw
    pilot.chart.save()
  }else{
    adventure.boatAway(from, true);
    adventure.boatAway(to, true);
  }
  document.body.classList.add('crossing');
  if(from==='shore')document.body.classList.add('farewell');
  try {if(!path)localStorage.setItem('pairlands.arrival',to);}catch{}
  voyageBoat.visible = true;
  const {pitch,want,lift,side} = follow;
  voyage.prior={pitch,want,lift,side};
  follow.yaw = voyage.yaw + .55;
  follow.pitch=.2;follow.want=8.5;follow.lift=.38;follow.side=-.25;
}
function sailTick(dt, inp) {
  voyage.t = Math.min(1, voyage.t + dt / voyage.duration);
  if(voyage.t>.245)document.body.classList.remove('farewell');
  const { a, b } = voyage, k = voyage.t * voyage.t * (3 - 2 * voyage.t);
  const {x,z,yaw}=voyage.course.sample(k)
  if(voyage.path){
    const turn=Math.atan2(Math.sin(yaw-voyage.yaw),Math.cos(yaw-voyage.yaw))*(1-Math.exp(-7*dt))
    voyage.yaw+=turn;follow.yaw+=turn
  }
  // Land-now still follows the entire curved channel. Revealing only two
  // endpoints or cutting across an intervening headland would leak geography.
  const ds=3/voyage.course.length
  while(voyage.sounded<k){
    const p=voyage.course.sample(voyage.sounded)
    pilot.chart.observe(p.x,p.z,true)
    voyage.sounded+=ds
  }
  const bob = 0.08 * Math.sin(time * 1.7);
  voyageBoat.position.set(x, 0.12 + bob, z);
  voyageBoat.userData.setWake?.(4*voyage.t*(1-voyage.t));
  voyageBoat.rotation.set(0.03 * Math.sin(time * 1.3), voyage.yaw - Math.PI / 2, 0.04 * Math.sin(time * 0.9));
  deck.set(x, .517 + bob, z);
  man.object.position.copy(deck);
  // He braces across the roll, the deck moves under him while his gaze stays level.
  man.object.rotation.set(.029*Math.sin(time*.9),voyage.yaw-.24,.023*Math.sin(time*1.3),'YXZ');
  man.object.updateMatrixWorld(true);
  animator.update(dt, { speed: 0, moveAngle: 0, grounded: true });
  animator.relaxHands(0, 1, true);
  man.object.updateMatrixWorld(true);
  const onshore = new THREE.Vector3(Math.sin(voyage.yaw),0,Math.cos(voyage.yaw));
  const beam = new THREE.Vector3(-onshore.z,0,onshore.x);
  const part=voyage.from==='shore'?Math.sin(Math.PI*Math.min(1,voyage.t/.215))**2:0;
  const dip=.11+.025*Math.sin(time*1.7)+.052*part;
  dockside?.(time,deck,journey.count,voyage);
  for(const side of ['l','r']){
    animator.rotateWorld(man.bones['thigh_'+side],beam,(side==='l'?1.65:.45)*dip);
    animator.rotateWorld(man.bones['calf_'+side],beam,-dip*2.08);
    animator.rotateWorld(man.bones['foot_'+side],beam,side==='l'?.45*dip:1.6*dip);
  }
  animator.rotateWorld(man.bones.spine_02,beam,-.13-.29*part);
  animator.rotateWorld(man.bones.spine_03,onshore,.137*part-.05*Math.sin(time*1.3));
  animator.rotateWorld(man.bones.neck_01,new THREE.Vector3(0,1,0),.28+.61*part+.118*Math.sin(.89*time));
  man.object.updateMatrixWorld(true);
  journey.update(dt,deck);
  follow.update(dt, deck, inp.look, inp.zoom, () => null, (px, pz) => Math.max(0.8, heightAt(px, pz) + 0.55));
  setLens();
  adventure.update(dt, { root: deck, eye:camera.position, yaw: voyage.yaw, cameraYaw: follow.yaw, cameraPitch: follow.pitch, firstPerson: false, paused: false, roll: null, speed: 0, grounded: true, walk: false, stride: animator.phase });
  music?.setCombat(0);
  music?.setCoast(0);
  map?.update(x,z,voyage.yaw);
  journeyUi.update(follow.yaw,chartFrame(deck,voyage.yaw));
  const skip=document.querySelector('.adventure-prompt');
  if(skip && skip.textContent!=='E · Land now')skip.textContent='E · Land now';
  shoreUpdate?.(time,deck,shared,journey?.count,adventure?.stake(),adventure?.lights()); figure.updateCloak(dt, air, heightAt);
  man.object.visible = figure.cloakMesh.visible = figure.dabs.visible = true;
  shared.uTime.value = time;
  shared.uFocus.value.copy(deck);
  shade.update(scene, deck);
  if (voyage.t >= 1) {
    const { from, to, b: land } = voyage;
    Object.assign(follow,voyage.prior);
    // Orientation and zoom changes made at sea are already in prior.
    pilot.chart.arrived(to,voyage.path||to);
    if(!voyage.path){adventure.boatAway(from,false);adventure.boatAway(to,false)}
    voyage = null;
    voyageBoat.visible = false;
    document.body.classList.remove('crossing','farewell');
    try{localStorage.removeItem('pairlands.arrival');}catch{}
    placeAt({ x: land.x, z: land.z, fx: 2 * land.x - land.water.x, fz: 2 * land.z - land.water.z });
  }
  draw();
}
const browse = createBrowse({ omni, dom: !!hud && !adventure, travel: (i) => placeAt(omni.stand(i)) });
function press() {
  if (voyage) { voyage.t=1; return; }
  if (adventure) { if(!menuOpen()&&!pilot.use(player.feet))adventure.interact();return; }
  if (browse.at >= 0) browse.close();
  else if (quest.open >= 0) quest.open = -1;
  else if (quest.near === omni.stones.length) quest.open = quest.near;
  else if (quest.near >= 0) browse.open(quest.near);
}
addEventListener('keydown', (e) => { if (e.code === 'KeyE' && !e.repeat && !menuOpen() && (!adventure || loaded)) press(); });

// Goals (achievements.js) and the map (map.js). While either is up he stands still and the mouse is free.
const goals = createGoals({ remember: !capture && !patchTest, onEarn: (g) => goalsUi?.earned(g) });
const goalsUi = hud ? createGoalsUi({
  goals,
  onReset() {
    omni.found.fill(false);
    pilot?.reset();
    journey?.reset();
    adventure?.reset();
    if (adventure) {placeAt(WOKE);voices?.reset();timedRun?.clear();}
    updateMusic();
    try { localStorage.removeItem('omnipair-world.found.v2'); } catch { /* storage off */ }
  },
  onOpen(on) { if (on) { map.close(); options?.close(); quest.open = -1; if (browse.at >= 0) browse.close(); } input.lockable = !menuOpen(); },
}) : null;
function placeAt({ x, z, fx, fz }) {
  place(x, z, Math.atan2(fx - x, fz - z));
  follow.yaw = player.yaw; follow.pivot.set(0, 0, 0);
}
// a few metres short of each thing, facing it
const before = (b, back) => ({ x: b.x + back * Math.sin(b.yaw), z: b.z + back * Math.cos(b.yaw), fx: b.x, fz: b.z });
// the arch stands in the sea: the nearest he can come is the clifftop opposite it. Beside it is that and a little more.
const archEdge = (() => {
  let best = { d: Infinity };
  for (let z = ARCH.z - 60; z <= ARCH.z + 60; z += 1) {
    for (let x = edgeX(z) - 25; x <= edgeX(z) + 10; x += 0.5) {
      const d = Math.hypot(x - ARCH.x, z - ARCH.z);
      if (heightAt(x, z) > 20 && d < best.d) best = { x, z, d };
    }
  }
  return best;
})();
const ARCH_NEAR = archEdge.d + 5;
const archLook = { x: archEdge.x + 10 * (archEdge.x - ARCH.x) / archEdge.d, z: archEdge.z + 10 * (archEdge.z - ARCH.z) / archEdge.d, fx: ARCH.x, fz: ARCH.z };
const map = hud ? (journey?seaChart:createMap)({
  chart:pilot?.chart,journey,afloat:()=>!!voyage,
  busy:()=>!loaded || !!(pilot?.active || document.querySelector('#shore-gate,dialog[open]')),
  regions: journey ? REGIONS.map(region => ({ ...region, available: () => journey.count >= region.unlock })) : [],
  places: [
    ...(journey?.mapPlaces ?? []),
    ...omni.stones.map((s) => ({ available: () => !journey || journey.available(s.z), id: s.key, name: s.name, kind: 'product', x: s.x, z: s.z, accent: s.ramp[2], icon: iconMarkup(s, 'pin-icon'), go: before(s, 6) })),
    { available: () => !journey || journeyComplete(), id: 'great', name: 'The great mark', kind: 'great', x: omni.great.x, z: omni.great.z, accent: CREAM, icon: symbolMarkup('omni-mark'), go: before(omni.great, 14) },
    { available: () => !journey || journeyComplete(), id: 'arch', name: 'The sea arch', kind: 'arch', x: ARCH.x, z: ARCH.z, accent: CREAM, go: archLook },
    { id: 'start', name: 'Where you woke', kind: 'start', x: START.x, z: START.z, accent: CREAM, go: { x: START.x, z: START.z, fx: START.x - 1.93, fz: START.z - 10 } },
  ],
  canvas: renderer.domElement,
  heightAt,
  paint(cam) {
    renderer.getDrawingBufferSize(size);
    shared.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / size.y;
    ground.follow(cam.position.x, cam.position.z);
    frame.render(scene, cam);
  },
  place: placeAt,
  onOpen(on) { if (on) { input.releaseLook();input.suspend();goalsUi.close(); options?.close(); goals.note('map'); quest.open = -1; if (browse.at >= 0) browse.close(); } input.lockable = !menuOpen(); },
  onTravel: () => goals.note('travel'),
}) : null;
const WOKE = { x: START.x, z: START.z, fx: START.x - 1.93, fz: START.z - 10 };
// Options (options.js). While it is up the walk and its clock stand still; the picture is still drawn, so each change
// shows behind the glass.
const lockMouse = () => input.startLook();
const options = hud ? createOptionsUi({
  settings,
  apply: (key, v) => APPLY[key](v),
  twoStep,
  actions: {
    resume: lockMouse,
    respawn() { adventure?.retry(); placeAt(journey?.mapPlaces[journey.count]?.go ?? WOKE); options.close(); lockMouse(); },
    map: () => map.open(),
    goals: () => goalsUi.open(),
    reset() {
      goalsUi.reset();

    },
  },
  onOpen(on) {
    if (on) { map.close(); goalsUi.close(); quest.open = -1; if (browse.at >= 0) browse.close(); input.suspend(); }
    input.paused = on;
    input.lockable = !menuOpen();
  },
}) : null;
function menuOpen() { return !!(pilot?.active || document.getElementById('shore-gate') || document.getElementById('run-board')?.open || document.getElementById('memory-gallery')?.open || map?.isOpen || goalsUi?.isOpen || options?.isOpen); }
input.allowLook = () => loaded && input.lockable && !menuOpen() && browse.at < 0 && quest.open < 0;
input.onAttack = () => adventure?.strike(follow.yaw);
input.canPlay = () => loaded && !input.paused && !menuOpen() && browse.at < 0 && quest.open < 0;
const modalObserver = new MutationObserver(() => {
  if (menuOpen() || document.body.dataset.ui !== 'walk') {
    input.releaseLook();
    input.suspend();
  }
});
modalObserver.observe(document.body, { attributes:true, attributeFilter:['data-ui'] });
// Esc on the open web: it shuts what is open (a board, the map, goals, the great mark's panel), and with nothing open
// it opens or shuts the options. Inside Patch's player Esc is Patch's and never arrives; O and the gear do it there.
function escape() {
  if(pilot?.active)pilot.close();
  else if (browse.at >= 0) browse.close();
  else if (map?.isOpen) map.close();
  else if (goalsUi?.isOpen) goalsUi.close();
  else if (quest.open >= 0) quest.open = -1;
  else options?.toggle();
}
// Escape first releases the camera. A second press opens the menu.
function lockLost() { input.releaseLook(); }
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyO') options?.toggle();
  else if (e.code === 'Escape' && !window.patch) {
    if (input.lookMode !== 'ready') input.releaseLook();
    else escape();
  }
  else if (adventure && loaded && !menuOpen()) {
    if (e.code === 'KeyR') adventure.strike(follow.yaw);
    else if (e.code === 'Digit1') adventure.selectWeapon(1);
    else if (e.code === 'Digit2') adventure.selectWeapon(2);
  }
});
const IDLE = { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' };
let lastMode = player.mode, goalsClock = 0;

const size = new THREE.Vector2();
// Through his own eyes with V. `first` is how far the eye has gone over to it, 0..1.
let first = 0, firstKey = false;
const outlook = new THREE.Vector3(), eyeAt = new THREE.Vector3(), gaze = new THREE.Vector3();
addEventListener('keydown', (e) => { if (e.code === 'KeyV') firstKey = !firstKey; });
let fp = 0;
function tick(dt) {
  dt = Math.min(dt, 1 / 20);
  if (options?.isOpen) {
    music?.setCombat(0);
    hud.render({ near: quest.near, open: -1, found: omni.found, ui: 'options' });
    draw();
    return;
  }
  const paused = menuOpen();
  if (!paused && adventure?.holdFrame(dt)) { draw(); return; }
  time += dt;
  const inp = (menuOpen() || browse.at >= 0) && !input.override ? (input.read(dt), IDLE) : input.read(dt);
  if (voyage) { if(!paused)sailTick(dt, inp);else draw(); return; }
  first += ((firstKey ? 1 : 0) - first) * (1 - Math.exp(-6 * dt));
  fp = first * first * (3 - 2 * first);
  if (loaded && !paused && adventure) {
    // C from a run is a slide; standing, the same key still raises the shield and parries
    let slid = false;
    if (inp.slide && player.canSlide) adventure.dodge(() => (slid = player.startSlide(inp, follow.yaw)));
    adventure.holdShield(inp.shield && !player.sliding, follow.yaw);
    if (inp.dodge) adventure.dodge(() => player.startRoll(inp, follow.yaw));
    if (inp.parry && !slid && !player.sliding) adventure.parry(follow.yaw);
  } else if (loaded && !paused && inp.slide) player.startSlide(inp, follow.yaw);
  for (const { passage, collider } of passageColliders) collider.setEnabled(journey.count < passage.unlock);
  player.update(dt, adventure && !paused ? adventure.footwork(inp) : inp, follow.yaw);
  if (!adventure) hud?.renderStamina(player.stamina);
  // into the sea, or off the map: he starts again
  if (player.feet.y < 0.3 || Math.max(Math.abs(player.feet.x), Math.abs(player.feet.z)) > EXTENT - 30) {
    if (player.feet.y < 0.3) goals.note('sea');
    const checkpoint = pilot?.chart.checkpoint() ?? journey?.mapPlaces[journey.count]?.go;
    if (checkpoint) { if(!pilot?.chart.checkpoint())adventure.retry(); placeAt(checkpoint); }
    else place(spawn.x, spawn.z, Math.PI);
  }
  const root = player.visualRoot(dt);
  man.object.position.copy(root);
  const roll = player.rollProgress;
  const flip = roll === null ? 0 : 2 * Math.PI * roll * roll * (3 - 2 * roll);
  if (roll !== null) {
    // Rotate around the tucked torso so the shield and shoulders clear the ground.
    const pivot = 0.99;
    man.object.position.addScaledVector(player.facing(), -pivot * Math.sin(flip));
    man.object.position.y += pivot * (1 - Math.cos(flip)) - 0.095 * Math.sin(Math.PI * roll);
  }
  // the slide: down low, leaning back from the hips, feet out ahead
  const slide = player.slideProgress;
  const low = slide === null ? 0 : THREE.MathUtils.smoothstep(slide, 0, 0.14) * (1 - THREE.MathUtils.smoothstep(slide, 0.78, 1));
  const lean = -0.5 * low;
  if (low > 0) man.object.position.y -= 0.16 * low;
  man.object.rotation.set(flip + lean, player.yaw, 0, 'YXZ');
  man.object.updateMatrixWorld(true);
  const local = player.vel.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -player.yaw);
  animator.update(dt, { speed: player.mode === 'move' ? player.speed : Math.hypot(local.x, local.z), moveAngle: player.moveAngle, grounded: player.grounded });
  animator.relaxHands(player.speed, 1, journey?.count > 0);
  animator.uprightTrunk(dt, player.speed, player.grounded && player.mode !== 'jump' && player.mode !== 'air' ? 1 : 0.3);
  const lookW = player.mode === 'move' || player.mode === 'idleExtra' ? THREE.MathUtils.clamp(1 - (player.speed - 1.5) / 2, 0, 1) : 0;
  animator.lookToward(dt, camera.getWorldDirection(new THREE.Vector3()), lookW);
  animator.armClearance(dt);
  if (player.mode === 'move' && !player.strafe) animator.leanInto(dt, player.turnRate, player.speed, player.accelF);
  else animator.leanInto(dt, 0, 0, 0);
  const onGround = player.grounded && player.mode !== 'jump' && player.mode !== 'air';
  animator.placeFeet(dt, (x, z, from) => player.ground(x, z, from, 1.4), root.y, onGround && roll === null && slide === null ? 1 : 0);
  if (adventure) stepThrough(adventure.currentStrike(),onGround && roll === null && slide === null);
  man.object.updateMatrixWorld(true);
  omni.update(dt);
  journey?.update(dt,player.feet);
  quest.near = adventure ? -1 : omni.nearest(player.feet);
  if (quest.open >= 0 && omni.distance(quest.open, player.feet) > omni.away(quest.open)) quest.open = -1;
  hud?.render({
    near: quest.near, open: browse.at >= 0 ? browse.at : quest.open, found: omni.found, journeyComplete: journeyComplete(),
    ui: map?.isOpen ? 'map' : goalsUi?.isOpen ? 'goals' : browse.at >= 0 ? 'board' : quest.open >= 0 ? 'panel' : 'walk',
  });
  if (player.mode === 'jump' && lastMode !== 'jump') goals.note('jump');
  lastMode = player.mode;
  const feet = player.feet;
  goals.update({
    dt, x: feet.x, y: feet.y, z: feet.z,
    moving: player.speed > 0.1 || !player.grounded || menuOpen(),
    found: omni.found.filter(Boolean).length, lit: omni.lit(), greatOpen: quest.open === omni.stones.length,
    fromStart: Math.hypot(feet.x - spawn.x, feet.z - spawn.z), toPoint: Math.hypot(feet.x - POINT.x, feet.z - POINT.z),
    toArch: Math.hypot(feet.x - ARCH.x, feet.z - ARCH.z), archNear: ARCH_NEAR,
    pitch: follow.pitch, reach: follow.want, first: firstKey && first > 0.9,
  });
  map?.update(feet.x, feet.z, player.yaw);
  if ((goalsClock += dt) > 0.5) { goalsClock = 0; goalsUi?.refresh(); }

  // a rock between the eye and him brings the eye in; over the ground it rises instead
  // Borrow a little camera distance for a large attacker, without changing
  // the user's zoom target or adding camera shake.
  const bossRoom = follow.bossRoom = THREE.MathUtils.damp(follow.bossRoom || 0,
    adventure && fp<.1 && follow.want>=4 ? adventure.bossFraming() : 0, 5, dt);
  const room=Math.min(bossRoom,Math.max(0,follow.reach[1]-follow.want));
  follow.want+=room;
  follow.lift+=room*.21;
  follow.update(dt, root, inp.look, inp.zoom, (o, d, max) => {
    const hit = player.castRay(o, d, max);
    return hit != null && o.y + d.y * hit - heightAt(o.x + d.x * hit, o.z + d.z * hit) < 0.5 ? null : hit;
  }, (x, z) => heightAt(x, z) + 0.55);
  follow.want=Math.max(follow.reach[0],follow.want-room);follow.lift-=room*.21;
  if (fp > 0.002) {
    // the eye comes forward into his head and looks where the mouse has it look
    const cp = Math.cos(follow.pitch), sp = Math.sin(follow.pitch);
    gaze.set(Math.sin(follow.yaw) * cp, -sp, Math.cos(follow.yaw) * cp);
    eyeAt.set(root.x + Math.sin(follow.yaw) * 0.08, root.y + 1.66, root.z + Math.cos(follow.yaw) * 0.08);
    camera.getWorldDirection(outlook).multiplyScalar(6).add(camera.position);
    camera.position.lerp(eyeAt, fp);
    camera.lookAt(outlook.lerp(eyeAt.addScaledVector(gaze, 6), fp));
  }
  setLens();
  browse.update(dt, camera);
  adventure?.update(dt, {
    root, eye:camera.position, yaw: player.yaw, cameraYaw: follow.yaw, cameraPitch: follow.pitch, firstPerson: fp > 0.5, paused, roll,
    speed: player.speed, grounded: player.grounded, walk: inp.walk, stride: animator.phase,
  });
  music?.setCoast(Math.min(Math.abs(player.feet.x - edgeX(player.feet.z)), Math.max(0, player.feet.y * 1.2)));
  music?.setCombat(paused ? 0 : adventure?.threat() ?? 0);
  motionFeedback?.update(dt, camera, player, { paused, free: !!follow.free, first: fp > 0.5, yaw: follow.yaw, shake });
  journeyUi?.update(follow.yaw,chartFrame(player.feet,follow.yaw));
  dockside?.(time,player.feet,journey?.count);
  if(campaign)contact(player,man,adventure?.keeperPosition());
  shoreUpdate?.(time,player.feet,shared,journey?.count,adventure?.stake(),adventure?.lights()); figure.updateCloak(dt, air, heightAt);
  man.object.visible = figure.cloakMesh.visible = figure.dabs.visible = fp < 0.5;
  shared.uTime.value = time;
  shared.uFocus.value.copy(root);
  shade.update(scene, root);
  draw();
}
function setLens() {
  camera.fov = fov + 18 * fp + (follow.tall || 0) * 5 * (1-fp);
  camera.near = 0.3 - 0.2 * fp;
  camera.updateProjectionMatrix();
}
/** Paints the frame as the camera has it now. */
function draw() {
  if (options?.isOpen) setLens();
  camera.updateMatrixWorld(true);
  renderer.getDrawingBufferSize(size);
  shared.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / size.y;
  ground.follow(camera.position.x, camera.position.z);
  frame.render(scene, camera);
}

window.lab = {
  THREE, player, follow, camera, input, animator, figure, shared, frame, renderer, timings, counts: { ...ground.counts, ...arch.counts, ...omni.counts }, heightAt, wayX, edgeX, START, POINT, ARCH, sky,
  step(dt = 1 / 60, n = 1) { timedRun?.invalidate(); for (let i = 0; i < n; i++) tick(dt); },
  setInput(fn) { if(fn)timedRun?.invalidate(); input.override = fn; },
  /** Puts him at (x, z) on the ground, facing (fx, fz), with the eye behind him. */
  teleport(x, z, fx, fz) {
    timedRun?.invalidate();
    place(x, z, Math.atan2(fx - x, fz - z));
    follow.yaw = player.yaw; follow.pivot.set(0, 0, 0);
    tick(1 / 60);
  },
  /** A fixed view for stills: eye and what it looks at. Call with nothing to go back to following him. */
  view(eye, target) { follow.free = eye ? { position: new THREE.Vector3(...eye), target: new THREE.Vector3(...target) } : null; },
  /** Moves the clock on without moving him, to see the sea at another moment. */
  wait(seconds) { time += seconds; },
  /** Through his eyes (true) or from behind him (false), as V does. */
  first(on) { firstKey = on; },
  arch,
  map: map && {
    open: () => map.open(),
    close: () => map.close(),
    get isOpen() { return map.isOpen; },
    /** Travels to a place by its id, as a click on its marker does: leverage, lending, trade, great, arch, start. */
    travel: (id) => map.travel(id),
    places: () => map.places.map((p) => ({ id: p.id, name: p.name, x: p.x, z: p.z, at: p.at, go: p.go })),
  },
  options: {
    open: () => options?.open(),
    close: () => options?.close(),
    /** Sets an option as its control does, and saves it. */
    set: (key, value) => setOption(key, value),
    /** The values, and what they did: the dither's uniforms, the pixel ratio, the lens, the mouse. */
    state: () => ({
      open: !!options?.isOpen, ui: document.body.dataset.ui, values: { ...settings.values },
      dither: frame.uniforms.uDither.value, matrix: frame.uniforms.uDitherMatrix.value, size: frame.uniforms.uDitherSize.value,
      impasto: shared.uImpasto.value, pixelRatio: renderer.getPixelRatio(), fov: camera.fov, sensitivity: input.sensitivity, invertY: input.invertY,
    }),
    /** The lock-loss handler, for a check that cannot really be granted the lock: true when it acted. */
    lockLost,
  },
  /** What a walker bumps into besides the ground: the stones, the ruins, and the passages still sealed. */
  blockers: () => [
    ...omni.solid, ...(journey?.solid ?? []),
    ...passageColliders.filter(({ collider }) => collider.isEnabled()).map(({ passage: p }) => ({ x: p.x, y: p.y + p.hy, z: p.z, hx: p.hx, hy: p.hy, hz: p.hz, yaw: 0 })),
  ],
  adventure: adventure && { state: adventure.inspect, docks: () => docks(), passTime: (seconds) => { timedRun?.invalidate(); adventure.passTime(seconds); } },
  atlas: pilot?.debug,
  voyage: () => voyage && { from: voyage.from, to: voyage.to, t: voyage.t, at: voyageBoat.position.toArray() },
  journey: journey && {
    state: () => ({ count: journey.count, region: journey.region.id, light: shared.uJourneyPhase.value }),
  },
  achievements: {
    state: () => ({ progress: { ...goals.progress }, earned: goals.earned() }),
    open: () => goalsUi?.open(),
    close: () => goalsUi?.close(),
  },
  omni: {
    /** Puts him in front of beacon i (0..2 the stones' boards, 3 the great mark) and presses E there, as a player would. */
    visit(i) {
      const s = omni.stand(i);
      browse.close();
      window.lab.teleport(s.x, s.z, s.fx, s.fz);
      quest.open = -1;
      press();
      return this.state();
    },
    /** Browses stone i's board, as E by it does. */
    browse(i) { return this.visit(i); },
    /** Shows slide n (from 0) of the board being browsed; the last one marks it found. */
    slide(n) { browse.go(n); return this.state(); },
    /** A browse key, exactly as pressed: ArrowLeft / ArrowRight / ArrowUp / ArrowDown or A D W S. */
    key: (code) => browse.key(code),
    /** E, exactly as the key does it. */
    press,
    /** on('browse', key) when a board opens; on('read', key) when a product's last slide is first read. */
    on: (name, fn) => omni.on(name, fn),
    state: () => ({ found: [...omni.found], count: omni.found.filter(Boolean).length, near: quest.near, open: browse.at >= 0 ? browse.at : quest.open, browse: browse.at, slide: browse.at >= 0 ? browse.state.slide : -1, lit: +omni.lit().toFixed(3) }),
    solid: omni.solid,
    stones: omni.stones,
    great: omni.great,
  },
};

// The picture follows the size of its own box, not only the window's resize event: a browser's side panel sliding
// away can change the box without that event arriving at its final size, and the canvas is then stretched by CSS.
const viewBox = document.getElementById('view');
let fitW = 0, fitH = 0;
function fit() {
  const w = viewBox.clientWidth || innerWidth, h = viewBox.clientHeight || innerHeight;
  if (w === fitW && h === fitH) return;
  fitW = w; fitH = h;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  if(campaign) {
    const narrow=1-THREE.MathUtils.smoothstep(camera.aspect,.48,1.36);
    // Leave the portrait thumbs below the player's back. Preserve user zoom
    // across either landscape orientation, even during a skiff crossing.
    const tall=phone ? 1-THREE.MathUtils.smoothstep(camera.aspect,.57,1.08) : 0;
    const orbit=voyage?.prior ?? follow;
    orbit.side=1.04-.80*narrow+.42*tall;
    orbit.lift=.895-1.13*tall;
    const pull=narrow*.82+1.68*tall;
    const change=pull-(follow.resizePull||0);
    orbit.want=THREE.MathUtils.clamp(orbit.want+change,...follow.reach);
    if(phone && !voyage)follow.distance=THREE.MathUtils.clamp(follow.distance+change,.8,follow.reach[1]);
    follow.tall=tall;
    follow.resizePull=pull;
    setLens();
  }
  camera.updateProjectionMatrix();
  frame.resize();
  if (!loaded && window.lab?.ready) draw();
}
addEventListener('resize', fit);
if (phone) {
  addEventListener('pageshow', () => {
    hidden = document.hidden; blurred = false; input.release(); fit();
    if (loaded) run();
  });
  addEventListener('pagehide', () => { hidden = true; input.release(); if (loaded) run(); });
  addEventListener('visibilitychange', () => {
    input.release();
    if(!document.hidden && document.hasFocus()){ blurred=false; if(loaded)run(); }
  });
  document.addEventListener('fullscreenchange',fit);
  window.visualViewport?.addEventListener('resize',fit);
}
new ResizeObserver(fit).observe(viewBox);
say(0.68, 'Mixing paint');
function gpuDone() {
  const gl = renderer.getContext();
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return new Promise((resolve) => {
    const poll = () => {
      if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) return void setTimeout(poll, 4);
      gl.deleteSync(sync);
      resolve();
    };
    poll();
  });
}
if (!capture) {
  renderer.debug.checkShaderErrors = true;
  await renderer.compileAsync(scene, camera);
  lap('shaders');
  say(0.86, 'Mixing paint');
}
for (let i = 0; i < (capture ? 1 : 5); i++) {
  tick(1 / 60);
  if (capture) break;
  await gpuDone();
  say(0.88 + 0.025 * i, 'First strokes');
  await turn();
}
lap('first frame');

let running = false;
let last = 0;
function run() {
  const want = !hidden && !blurred && !capture;
  if (want === running) return;
  running = want;
  music?.setActive(want);
  last = performance.now();
  renderer.setAnimationLoop(want ? () => { const now = performance.now(); tick((now - last) / 1000); last = now; } : null);
}
if (!capture) {
  const hint = document.getElementById('hint');
  addEventListener('keydown', (e) => { if (e.code === 'KeyH') hint.classList.toggle('off'); });
  setTimeout(() => hint.classList.add('faded'), 9000);
}
// Give control and record the start together, after GPU warmup and the
// phone's entry choice. A resumed server run keeps its original start.
function takeControl() {
  if (loaded) return;
  input.release();
  if (phone) {
    document.querySelector('.adventure-title-card')?.classList.add('gone');
    fit();
  }
  loaded = true;
  run();
  document.getElementById('loading')?.remove();
  if (q.has('clean') || capture) document.getElementById('hint')?.remove();
  if (adventure) {
    voices=createVoices(adventure,music,menuOpen);
    voices.enable(settings.values.voice);
  }
  if(journey)document.querySelector('.map-title')?.after(hatMark());
  timedRun = startRun({ journey, keepsake:painting, reset: () => { pilot?.reset(); voices?.reset(); journey?.reset(); adventure?.reset(); } });
  setupTouch({phone,input,adventure,follow,map,options,journey,player,interact:press});
  if (adventure) {
    controls = playControls(input, settings, setOption, menuOpen);
    modalObserver.observe(document.getElementById('memory-gallery'), { attributes:true, attributeFilter:['open'] });
    modalObserver.observe(document.getElementById('run-board'), { attributes:true, attributeFilter:['open'] });
  }
  if (phone) music?.unlock?.();
  window.lab.controlsReady = true;
}
if (askEntry) enterShore(journey, takeControl, () => {
  // Preserve transient audio activation across an asynchronous orientation change.
  music?.setActive(!hidden);
  music?.unlock();
});
else takeControl();
window.lab.ready = true;

// Patch's test (?patch-test=1): it reads "pass <name>" and "fail <name>: why" from the console. Timed by the clock,
// since the test's window draws only a few frames a second.
async function autopilot() {
  const L = window.lab;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (ok, ms) => { const t = performance.now(); while (!ok() && performance.now() - t < ms) await sleep(100); return ok(); };
  console.log('pass world-loads');
  const from = player.feet.clone();
  const walked = () => Math.hypot(player.feet.x - from.x, player.feet.z - from.z);
  input.override = () => ({ move: { x: 0, y: 1 }, walk: false, sprint: false, strafe: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard' });
  const moved = await until(() => walked() >= 3, 20000);
  input.override = null;
  console.log(moved ? 'pass he-walks' : `fail he-walks: moved ${walked().toFixed(2)} m in 20 s`);
  const first = L.omni.visit(0);
  console.log(first.browse === 0 && first.slide === 0 ? 'pass stone-opens' : `fail stone-opens: ${JSON.stringify(first)}`);
  // page through every board's slides with the keys a player uses, travelling board to board with Down
  const key = (code) => dispatchEvent(new KeyboardEvent('keydown', { code }));
  for (let i = 0; i < omni.stones.length; i++) {
    await until(() => L.omni.state().browse === i && !browse.state.travel, 5000);
    for (let n = 1; n < omni.stones[i].slides.length; n++) { key('ArrowRight'); await sleep(150); }
    if (i < omni.stones.length - 1) key('ArrowDown');
  }
  key('KeyE');
  const lit = await until(() => omni.lit() > 0.9, 15000);
  const st = L.omni.state();
  console.log(lit && st.count === omni.stones.length ? 'pass beacon-lights' : `fail beacon-lights: ${JSON.stringify(st)}`);
  L.omni.visit(omni.stones.length);
}
if (patchTest) autopilot().catch((e) => console.log(`fail world-loads: ${e.message}`));
