import {makeCreel} from './creel.js';
import { lastLight } from './last-light.js';
import {attempt,puzzleState,puzzlePrompt} from './riddles.js';
import {vaultMemory} from './chronicle.js';
import {shard} from './sea-magic.js';
import * as THREE from 'three';
import { CHAPTERS, LIQUIDATION_HP, STAFF_CHAPTER, anchorOf, spotOf } from './chapters.js';
import { heightAt } from './land.js';
import { makeCreature, makeKeeper, makeShield, makeWeapons, paintMaterial, setGearRank } from './fantasy-art.js';
import { makeCombatFx } from './combat-fx.js';
import { createFieldGear } from './field-gear.js';
import { createStoryProgress, canRepayLoan, dawnAvailable, litBeacons } from './story-progress.js';
import { createStoryWorld } from './story-world.js';
import { SWORD_SWINGS } from './sword-motion.js';
import { makeWeaponRig } from './weapon-rig.js';
import { WARDEN_HP, wardenMove, wardenPhase } from './warden.js';

export const MAX_HP = 100;
const PARRY_WINDOW = 0.22;
const PARRY_RECOVERY = 0.58;

const BEASTS = {
  wisp: { hp: 2, pace: 2.9, move: { name: 'Wisp Bolt', kind: 'targeted', reach: 5.3, radius: 1.8, windup: 0.7, rest: 0.9, damage: 9 } },
  stalker: { hp: 4, pace: 3.35, move: { name: 'Claw Strike', kind: 'melee', reach: 2.55, radius: 2.65, windup: 0.62, rest: 0.9, damage: 15 } },
  guardian: { hp: 7, pace: 3.1, move: { name: 'Guardian Swing', kind: 'melee', reach: 3, radius: 3.1, windup: 0.72, rest: 0.9, damage: 19 } },
  warden: { hp: WARDEN_HP, pace: 3.4 },
};
const ENEMY_SPAWNS = [[0, -9], [7, -7], [11, 2]];
// on the flat by the keeper in every chapter that has relics: west of the way north of the first keeper is the cliff lip
const RELIC_SPAWNS = [[-4.5, 6], [8, -2.8], [4, -7]];
const relicGeometry = new THREE.OctahedronGeometry(0.4);
const targetGeometry = new THREE.RingGeometry(0.88, 1, 40);
const ringPoints = targetGeometry.getAttribute('position');

// The windup closes twelve ivory dashes on the existing terrain-following mesh.
// Use the original planar UVs so slopes never distort the countdown.
function markWindup(material) {
  const charge = material.userData.charge = {value:0};
  material.onBeforeCompile = shader => {
    shader.uniforms.charge = charge;
    shader.vertexShader = 'varying vec2 ringUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n ringUv = uv * 2.0 - 1.0;');
    shader.fragmentShader = 'varying vec2 ringUv; uniform float charge;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        if(length(ringUv) < .936){
          float segment = fract(atan(ringUv.y, ringUv.x) * 1.9098593);
          if(segment > .43 + .57 * charge) discard;
          outgoingLight = vec3(1., .96, .79);
          diffuseColor.a = 1.;
        }
        #include <opaque_fragment>`);
  };
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const angleTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const grounded = (position, x, z) => position.set(x, heightAt(x, z), z);

const STAFF_AT = STAFF_CHAPTER + 1;
const LEVERAGE = 3, EXPOSED = 1.5, BORROWED_POWER = 2;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const itemName = (item, n) => item === 'seals' ? plural(n, 'moon seal') : plural(n, 'shard');
const lootText = (drops) => Object.entries(drops).filter(([, n]) => n > 0).map(([item, n]) => `+${itemName(item, n)}`).join(' · ');
const clock = (seconds) => { const t = Math.ceil(seconds); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

function makeEncounter(chapter, index) {
  const root = new THREE.Group();
  const keeper = makeKeeper(chapter.keeper, index);
  const anchor = anchorOf(chapter);
  grounded(keeper.model.position, anchor.x, anchor.z);
  root.add(keeper.model);

  const relics = (chapter.relics ?? []).map((name, i) => {
    const [east, north] = RELIC_SPAWNS[i], { x, z } = spotOf(chapter, east, north);
    const object = shard(i);
    grounded(object.position, x, z);
    root.add(object);
    return { name, object, index: i, taken: false };
  });
  const enemies = (chapter.enemies ?? []).map((spec, i) => {
    const { kind } = spec;
    const [east, north] = spec.at ?? ENEMY_SPAWNS[i], { x, z } = spotOf(chapter, east, north);
    const { model, arms, legs, ember } = makeCreature(kind, spec.boss);
    const target = new THREE.Mesh(targetGeometry.clone(), paintMaterial('#ff804f', { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    target.geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
    target.frustumCulled = false;
    markWindup(target.material);
    root.add(model, target);
    return {
      kind, index: i, name: spec.name, drops: spec.drops ?? {}, branch: spec.branch, after: spec.after, boss: !!spec.boss || kind === 'warden',
      farm: !!spec.farm, maxHp: spec.hp ?? BEASTS[kind].hp,
      model, arms, legs, ember, baseEmber: ember.color.clone(), target, home: { x, z }, push: new THREE.Vector2(),
    };
  });
  return { root, keeper, relics, enemies };
}

export function createAdventure({ journey, feet, actor, bones, animator, evading, rolling, canRoll, spendStamina, onComplete, onDefeat, onSail, effect = () => {} }) {
  const group = new THREE.Group();
  const endings = lastLight(group);
  const encounters = CHAPTERS.map(makeEncounter);
  encounters.forEach(({ root }) => group.add(root));
  const fieldGear = createFieldGear(group, encounters);
  const gear = fieldGear.progress;
  const story = createStoryProgress();
  const storyWorld = createStoryWorld(group, encounters);

  // After time is locked the angel makes room for the pair on the path.
  // Keep the actual hand-in position unchanged during every timed run.
  const angel = encounters.at(-1).keeper.model;
  const perch = angel.position.clone();
  let farewell;

  const { rig, sword, staff } = makeWeapons();
  const shield = makeShield();
  const weapons = makeWeaponRig({ actor, bones, rig, sword, staff, shield });
  const creel=makeCreel(group,actor,bones,animator,effect);
  const fx = makeCombatFx(group);
  const impactEmber = new THREE.Color(1, 0.91, 0.64);
  const slash = new THREE.Mesh(
    new THREE.RingGeometry(1.82, 2.44, 28, 1, Math.PI * 0.12, Math.PI * 0.76),
    paintMaterial('#fff0c0', { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
  );
  const bolt = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 0), paintMaterial('#ffe19d'));
  bolt.visible = false;
  group.add(rig, shield, slash, bolt);
  const boltStart = new THREE.Vector3(), boltEnd = new THREE.Vector3();
  const parryWindow = () => PARRY_WINDOW + gear.rank('shield') * 0.025;

  function showTemper() {
    setGearRank(sword, gear.rank('sword'));
    setGearRank(shield, gear.rank('shield'));
  }
  showTemper();

  let chapter, encounter, battle, shaken, shockClock, guard, hp, hpTrail, immunity, attack, weapon, hurtFlash;
  let time = 0, message = '', messageUntil = 0, finaleUntil = 0, boltClock = 0;
  let trailDelay, hitStop, nextSwing = 0, queuedStrike = null;
  let activeParry, nextParry, riposte, cue = '', cueUntil = 0;
  let shieldHeld, shieldYaw, shieldBrokenUntil;
  let welcomeUntil=0, welcomeAt=null;
  let memory = null, memoryUntil = 0, listeningUntil = 0;

  function signal(text, duration = 0.85) {
    cue = text;
    cueUntil = time + duration;
  }

  function say(text, duration = 5) {
    message = text;
    messageUntil = time + duration;
  }

  function refresh() {
    welcomeAt=null;listeningUntil=welcomeUntil=0;
    chapter = journey.current;
    encounter = encounters[journey.count];
    story.sync(journey.count);
    journey.daylight(story.state.sunrise);
    storyWorld.sync(journey.count, story);
    battle = true;
    shaken = false;
    shockClock = guard = immunity = hurtFlash = 0;
    hp = hpTrail = MAX_HP;
    trailDelay = hitStop = nextParry = cueUntil = 0;
    attack = activeParry = riposte = queuedStrike = null;
    shieldHeld = false;
    shieldYaw = shieldBrokenUntil = nextSwing = 0;
    endings.clear();
    creel.reset();
    fx.clear();
    boltClock = 0;
    bolt.visible = false;
    slash.visible = false;
    if (journey.count < STAFF_AT || !weapon) weapon = 'sword';
    weapons.reset(journey.count > 0);
    encounters.forEach(({ root, relics, enemies }, i) => {
      const active = i === journey.count;
      root.visible = active || (i===6 && journey.count===7) || (i < journey.count && CHAPTERS[i].keeper === 'enchanter');
      if (active) return;
      for (const relic of relics) relic.object.visible = false;
      for (const enemy of enemies) enemy.model.visible = enemy.target.visible = false;
    });
    fieldGear.sync(journey.count);
    farewell = null;
    angel.position.copy(perch);
    if (!encounter) return;
    for (const relic of encounter.relics) { relic.taken = story.collected(relic.index); relic.object.visible = !relic.taken; }
    encounter.enemies.forEach((enemy) => {
      resetEnemy(enemy);
      if (enemy.hp === 0) fieldGear.drop(enemy);
    });
    showEnemies();
  }

  /** A monster back at its post, at full health unless it has been beaten in this chapter. */
  function resetEnemy(enemy) {
    endings.cancel(enemy);
    enemy.hp = story.defeated(enemy.index) ? 0 : enemy.maxHp;
    enemy.swing = enemy.rest = enemy.stagger = enemy.flash = enemy.moveIndex = 0;
    enemy.phase = 1;
    enemy.move = enemy.wave = null;
    enemy.push.set(0, 0);
    enemy.ember.color.copy(enemy.baseEmber);
    enemy.model.rotation.set(0, 0, 0);
    enemy.target.visible = false;
    grounded(enemy.model.position, enemy.home.x, enemy.home.z);
  }
  /** A monster is in play when its side of the fork was chosen and the rite that frees it is done. */
  const present = (enemy) => (!enemy.branch || story.state.choice === enemy.branch) && (!enemy.after || story.done(enemy.after));
  function showEnemies() {
    for (const enemy of encounter?.enemies ?? []) {
      enemy.model.visible = battle && enemy.hp > 0 && present(enemy);
      if (!enemy.model.visible) enemy.target.visible = false;
    }
  }

  refresh();
  if (!chapter) finaleUntil = 9;

  const remaining = () => encounter?.enemies.filter((enemy) => enemy.hp > 0 && present(enemy)) ?? [];
  const missing = () => encounter?.relics.filter((relic) => !relic.taken) ?? [];
  const nearbyRelic = () => missing().find(({ object }) => distance(object.position, feet()) < 2.7);
  const byKeeper = () => encounter && distance(encounter.keeper.model.position, feet()) < 4.6;

  function forgeStrike(kind, contact) {
    showTemper();
    signal(`${kind === 'sword' ? 'Shoreblade' : 'Shield'} +${gear.rank(kind)}`, 1.4);
    fx.burst(contact, false, 0);
    effect('temper');
  }

  function revealMemory(index, length = 10) {
    memory = CHAPTERS[index].story;
    memoryUntil = time + length;
    messageUntil = cueUntil = 0;
  }
  /** A memory card gives way to the next thing the wanderer does, so it never sits over a fight or a prompt. */
  function dismissMemory() { memoryUntil = Math.min(memoryUntil, time); }

  function interact() {
    listeningUntil=welcomeUntil=0;
    const player = feet();
    const book = storyWorld.memoryAt(player);
    if (book) { revealMemory(book.chapter); effect('rune'); return; }
    const relic = nearbyRelic();
    if (relic) {
      if (story.collect(relic.index)) {
        dismissMemory();
        creel.take(relic,story.state);
        relic.taken = true;
        relic.object.visible = false;
        // Let the moving shard and the inventory line carry the feedback.
        messageUntil = time;
        effect('rune');
      }
      return;
    }
    // A spent station cannot intercept the keeper's visible hand-in.
    const station = byKeeper() && !story.next() ? null : storyWorld.nearby(player);
    const centre = byKeeper() && distance(player,encounter.keeper.model.position) < 2.65 && !fieldGear.nearby(player);
    const result = attempt(story,station,player,centre);
    if (result) {
      if(centre && !station && result.text===puzzleState(story)?.hint) listeningUntil=time+7.4;
      dismissMemory();
      const label = result.ok===false ? '×  ' : result.ok ? '✓  ' : '';
      if(result.ok && !station && journey.count===4)messageUntil=0;
      else say(label+result.text, result.ok===false || !station ? 4 : 1.6);
      const bowl = station?.steps[0].kind==='pool';
      if (bowl) effect(result.ok ? (station.steps[0].id==='reserve-moon'?'bowl-moon':'bowl-sun') : 'bowl-miss');
      if (result.ok) {
        fx.burst(station?.root.position ?? encounter.keeper.model.position,false,.86);
        if (!bowl) effect('magic');
      }
      return;
    }
    if (station) {
      dismissMemory();
      const step = story.next();
      if (!step || !station.steps.includes(step)) { say(step?.task ?? 'This is done. Return to the keeper.', 3); return; }
      if (step.kind === 'cashout' && station.option !== story.state.choice) { say('Close your position at the altar you chose.', 3); return; }
      const option = step.kind === 'choice' ? step.options.find((o) => o.id === station.option) : null;
      const quote = step.repeat ? story.quote() : 0;
      const error = story.apply(step, remaining().length === 0, option);
      if (error) { say(error, 3); return; }
      if (step.id === 'pledge') { memory = vaultMemory; memoryUntil = time + 5.5; }
      fx.burst(station.root.position, false, 0.95);
      if (step.repeat) {
        signal(`−1 shard · +${itemName('seals', quote)}`, 1.4);
        effect('magic');
        const { seals } = story.state, need = step.until.seals;
        say(story.done(step.id) ? step.message : `${seals} / ${need} moon seals. The next shard fetches ${itemName('seals', story.quote())}.`, story.done(step.id) ? 7 : 4);
        return;
      }
      showEnemies();
      if (step.kind === 'sail') { setSail(step); return; }
      if (option) {
        hp = hpTrail = MAX_HP;
        // The position bar owns the stake and the Angel owns the reaction.
        messageUntil = cueUntil = 0;
        effect('magic');
        return;
      }
      if (journey.count===3 || step.kind==='pool' || step.kind==='beacon') messageUntil = 0;
      else say(step.message, step.timer ? 7 : 5);
      signal(step.kind==='beacon' ? ({'beacon-swap':'Exchange flows in','beacon-loan':'Lending flows out','beacon-dusk':'One shared pool'})[step.id] : step.kind==='pool' ? (step.id==='reserve-amber'?'✓  Note 3 of 4':'✓  The pool sings') : step.timer ? `Loan open · repay within ${clock(story.state.loan)}` : step.kind === 'cashout' ? lootText(step.gain) : ({pledge:'3 shards secured',gate:'Gate opened',repay:'Debt cleared',withdraw:'+3 shards'}[step.id] || 'Done'), 1.6);
      effect(step.kind==='pool' ? (step.id==='reserve-moon'?'bowl-moon':'bowl-sun') : ['gate', 'buy', 'beacon'].includes(step.kind) ? step.id : 'magic');
      return;
    }
    const forge = fieldGear.nearby(player);
    if (forge) {
      dismissMemory();
      if (fieldGear.forging) return;
      const { kind } = forge;
      const cost = gear.cost(kind);
      if (!cost) { say(`Your ${kind} is fully tempered.`, 2.4); return; }
      if (gear.embers < cost) { say(`The ${kind} stone needs ${cost} embers. You have ${gear.embers}.`, 2.8); return; }
      fieldGear.startForge(forge);
      return;
    }
    if (fieldGear.nearEnchanter(player) && !byKeeper()) {
      if (fieldGear.forging) return;
      say('Spend monster embers at the sword or shield stone beside me.', 3.2);
      return;
    }
    if (!encounter) {
      const point = journey.mapPlaces.at(-1);
      if (distance(point, player) < 13) { revealMemory(CHAPTERS.length - 1); finaleUntil = time + 14; }
      return;
    }
    if (!byKeeper()) return;
    const next = story.next();
    if (next) { dismissMemory(); say(next.task, 5); return; }
    if (remaining().length) { say('Defeat the monsters guarding this memory.', 3); return; }
    if (missing().length) { say('Recover the remaining shards before leaving this memory.', 3); return; }
    completeChapter();
  }

  /** The chapter's memory comes back and the next chapter begins. */
  function completeChapter() {
    const index = journey.count;
    if (!journey.complete(index)) return false;
    refresh();
    if (chapter) revealMemory(index, 5.5);
    else memoryUntil=messageUntil=finaleUntil=0;
    onComplete?.();
    effect(chapter?'complete':'finale');
    return true;
  }

  /** Boarding the skiff ends the chapter: the memory is read on the water and the wanderer lands at the next dock. */
  function setSail(step) {
    if (!completeChapter()) return;
    onSail?.({ from: step.dock, to: step.to });
  }

  /** The tide clock ran out on Summer Isle's loan. */
  function liquidateLoan() {
    const farm = encounter.enemies.filter((enemy) => enemy.farm).map((enemy) => enemy.index);
    const lost = story.liquidateLoan(farm);
    for (const enemy of encounter.enemies) if (enemy.farm) resetEnemy(enemy);
    showEnemies();
    hurtFlash = 0.8;
    signal('−'+itemName('shards',lost),1.4);
    say('The Collector took your pledge.',2);
    effect('hurt');
  }

  /** Health fell under the line with a bet open: the position closes and only its stake is lost. */
  function liquidatePosition() {
    const trial = encounter.enemies.filter((enemy) => enemy.branch).map((enemy) => enemy.index);
    const stake = chapter.steps.find((step) => step.kind === 'choice').cost.shards;
    const { lost, gift } = story.liquidatePosition(trial, stake);
    for (const enemy of encounter.enemies) if (enemy.branch) resetEnemy(enemy);
    showEnemies();
    hp = hpTrail = MAX_HP;
    immunity = 1.2;
    hurtFlash = 0.8;
    signal('Liquidated', 2.4);
    say(`Below the line. The position closes and your ${lost}-shard stake is gone, nothing more. ${gift ? `The angel slips you ${itemName('shards', gift)}. ` : ''}Choose a side again.`, 9);
    effect('hurt');
  }

  function retry() {
    refresh();
    say('You return to the last cairn.', 3);
  }

  function hurt(amount, guardBroken = false) {
    if (immunity > 0) return false;
    immunity = 0.7;
    if (story.position()) amount = Math.round(amount * EXPOSED);
    const absorbed = Math.min(guard, amount);
    guard -= absorbed;
    const damage = amount - absorbed;
    hp = Math.max(0, hp - damage);
    if (damage) trailDelay = time + 0.27;
    const loss = damage ? `−${damage} HP` : `−${absorbed} ward`;
    signal(guardBroken ? `Shield broken · ${loss}` : loss);
    hurtFlash = damage ? 1 : 0.43;
    effect('hurt');
    if (hp > 0 && hp < LIQUIDATION_HP && story.position()) { liquidatePosition(); return false; }
    if (hp > 0) return false;
    const checkpoint = journey.mapPlaces[journey.count].go;
    retry();
    onDefeat?.(checkpoint);
    return true;
  }

  const canDodge = () => !activeParry && (!attack || attack.hit) && (time >= nextParry - 0.18 || !!riposte);
  const canGuard = () => journey.count > 0 && !rolling() && !attack && time >= shieldBrokenUntil;
  const shieldUp = () => shieldHeld && canGuard();
  const canAttemptParry = () => canGuard() && time >= nextParry;

  function holdShield(held, yaw) {
    shieldHeld = held;
    shieldYaw = yaw;
  }

  function dodge(start) {
    if (!canDodge() || !start()) return;
    attack = queuedStrike = null;
    effect('roll');
  }

  function parry(yaw) {
    if (!canAttemptParry()) return;
    activeParry = { yaw, until: time + parryWindow() };
    nextParry = time + PARRY_RECOVERY;
    effect('guard');
  }

  function enemyHit(enemy, move) {
    if (evading()) { signal('Evaded'); return false; }
    const player = feet();
    if (player.y - heightAt(player.x, player.z) > 0.55) return false;
    if (move.kind === 'melee' && (activeParry || shieldUp())) {
      const toward = angleTo(player, enemy.model.position);
      const facing = Math.cos(toward - (activeParry?.yaw ?? shieldYaw)) > 0.28;
      if (facing || distance(player, enemy.model.position) < 0.6) {
        if (!activeParry) {
          const cost = (0.08 + move.damage * 0.006) * (1 - 0.16 * gear.rank('shield'));
          if (!spendStamina(cost)) {
            shieldBrokenUntil = time + 0.64;
            return hurt(move.damage, true);
          }
          enemy.rest += 0.15;
          weapons.bumpShield(1);
          hitStop = 0.036;
          signal('Blocked');
          fx.burst(enemy.model.position, 'block', 1.18, player);
          effect('block');
          return false;
        }
        activeParry = null;
        weapons.bumpShield(0.8);
        enemy.stagger = 1.02;
        enemy.rest = 1.14;
        enemy.flash = 0.26;
        riposte = { enemy, until: time + 1.08 };
        hitStop = 0.072;
        signal(weapon === 'sword' ? 'Parried · R to riposte' : 'Parried · 1 for sword riposte', 1.08);
        fx.burst(enemy.model.position, 'parry', 1.18, player);
        effect('parry');
        return false;
      }
    }
    return hurt(move.damage);
  }

  function blocked(x, z, fromY) {
    const y = heightAt(x, z);
    if (y < 4 || Math.abs(y - fromY) > 0.45) return true;
    return journey.solid.some((stone) => Math.abs(x - stone.x) < stone.hx + 0.22 && Math.abs(z - stone.z) < stone.hz + 0.22);
  }

  function moveEnemy(enemy, yaw, dt, pace) {
    const pos = enemy.model.position, step = pace * dt;
    for (const turn of [0, 0.95, -0.95]) {
      const x = pos.x + Math.sin(yaw + turn) * step, z = pos.z + Math.cos(yaw + turn) * step;
      if (distance(enemy.home, { x, z }) < 16 && !blocked(x, z, heightAt(pos.x, pos.z))) {
        grounded(pos, x, z);
        return;
      }
    }
  }

  function traceGround(target, radius) {
    const points = target.geometry.getAttribute('position'), center = target.position;
    for (let i = 0; i < points.count; i++) {
      const x = ringPoints.getX(i) * radius, z = ringPoints.getY(i) * radius;
      const y = heightAt(center.x + x, center.z + z) - center.y + 0.18;
      points.setXYZ(i, x, y, z);
    }
    points.needsUpdate = true;
  }

  function advanceWave(enemy, dt) {
    const { target, move, wave } = enemy;
    wave.age += dt;
    const radius = Math.min(move.radius, 0.8 + wave.age * 12.5);
    traceGround(target, radius);
    target.material.opacity = 0.87;
    const gap = distance(target.position, feet());
    const crossed = gap >= wave.radius - 0.7 && gap <= radius + 0.7;
    wave.radius = radius;
    if (crossed && !wave.touched) {
      wave.touched = true;
      if (enemyHit(enemy, move)) return true;
    }
    if (radius >= move.radius) {
      target.visible = false;
      enemy.wave = null;
      enemy.move = null;
    }
    return false;
  }

  function startWindup(enemy, move, player) {
    const { model, target } = enemy;
    enemy.move = move;
    enemy.moveIndex++;
    enemy.swing = move.windup;
    const center = move.kind === 'targeted' ? player : model.position;
    grounded(target.position, center.x, center.z).y += 0.16;
    const radius = move.kind === 'wave' ? 2.0 : move.radius;
    traceGround(target, radius);
    target.material.color.setStyle(move.kind === 'melee' ? '#ffbf79' : '#fb665b', THREE.LinearSRGBColorSpace);
    target.visible = true;
    target.material.userData.charge.value = 0;
    target.material.opacity = 0.51;
    if (enemy.kind === 'warden') effect(move.kind === 'melee' ? 'windup' : 'rift');
  }

  function advanceEnemy(enemy, dt) {
    const { kind, model, target } = enemy;
    if (enemy.hp <= 0 || !model.visible) return false;
    const beast = BEASTS[kind], pos = model.position, player = feet();
    const gap = distance(pos, player);
    enemy.stagger = Math.max(0, enemy.stagger - dt);
    enemy.rest = Math.max(0, enemy.rest - dt);
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.ember.color.copy(enemy.baseEmber).lerp(impactEmber, Math.min(1, enemy.flash * 7));
    const yaw = angleTo(pos, player);
    model.rotation.y = yaw;
    const queued = kind === 'warden' ? wardenMove(enemy.hp, enemy.moveIndex) : beast.move;
    const onApproach=journey.count===1 && player.z>249.5 && enemy.hp===enemy.maxHp;
    const engaged = !onApproach && gap < 20 && distance(enemy.home, player) < 25;
    const walk = !enemy.move && enemy.stagger === 0 && engaged && gap > queued.reach;
    if (enemy.push.lengthSq() > 0.18) {
      const x = pos.x + enemy.push.x * dt, z = pos.z + enemy.push.y * dt;
      if (!blocked(x, z, heightAt(pos.x, pos.z))) grounded(pos, x, z);
      enemy.push.multiplyScalar(Math.exp(-dt * 16));
    } else if (walk) moveEnemy(enemy, yaw, dt, beast.pace);

    pos.y = heightAt(pos.x, pos.z) + (kind === 'wisp' ? 0.36 + 0.21 * Math.sin(time * 4.1) : 0);
    if (enemy.wave) {
      if (advanceWave(enemy, dt)) return true;
    } else if (enemy.swing > 0) {
      const move = enemy.move;
      enemy.swing = Math.max(0, enemy.swing - dt);
      const aboutToLand = enemy.swing < parryWindow();
      target.material.userData.charge.value = 1 - enemy.swing / move.windup;
      target.material.opacity = aboutToLand ? 0.99 : 0.51 + 0.36 * target.material.userData.charge.value;
      if (move.kind === 'melee' && aboutToLand) target.material.color.setStyle('#fff1b9', THREE.LinearSRGBColorSpace);
      if (enemy.swing === 0) {
        enemy.rest = move.rest;
        if (move.kind === 'wave') {
          enemy.wave = { age: 0, radius: 0, touched: false };
          effect('tide');
        } else {
          enemy.move = null;
          target.visible = false;
          if (distance(target.position, player) < move.radius && enemyHit(enemy, move)) return true;
        }
      }
    } else if (enemy.rest === 0 && enemy.stagger === 0 && engaged && gap <= queued.reach) {
      startWindup(enemy, queued, player);
    }
    const drawBack = enemy.swing > 0 ? 1 - enemy.swing / enemy.move.windup : 0;
    model.userData.pose(enemy, time, dt, walk);
    return false;
  }

  function selectWeapon(index) {
    if (journey.count < 1 || (index === 2 && journey.count < STAFF_AT)) return;
    weapon = index === 2 ? 'staff' : 'sword';
    queuedStrike = null;
  }

  function strike(yaw) {
    welcomeUntil=0;
    listeningUntil=0;
    if (attack) {
      if (attack.weapon === 'sword' && attack.hit) queuedStrike = { yaw };
      return;
    }
    if (journey.count < 1 || activeParry || (shieldUp() && !riposte) || rolling() || (time < nextParry - 0.18 && !riposte)) return;
    const swing = weapon === 'sword' ? SWORD_SWINGS[nextSwing] : null;
    dismissMemory();
    attack = { weapon, yaw, elapsed: 0, hit: false, released: false, swing };
    if (swing) nextSwing = (nextSwing + 1) % SWORD_SWINGS.length;
    else effect('cast');
  }

  function footwork(input) {
    if (attack?.weapon === 'sword') {
      const { elapsed, yaw, swing } = attack;
      const release = THREE.MathUtils.clamp((elapsed - swing.contact + 0.09) / 0.17, 0, 1);
      const drive = swing.drive * Math.sin(Math.PI * release);
      return {
        ...input, pace: elapsed < 0.33 ? 0.68 : 0.9,
        surgeX: Math.sin(yaw) * drive, surgeZ: Math.cos(yaw) * drive,
      };
    }
    if (activeParry || shieldUp()) {
      return { ...input, pace: 0.74, strafe: true, braceYaw: activeParry?.yaw ?? shieldYaw };
    }
    return input;
  }

  function resolveAttack(current, position) {
    const ranged = current.weapon === 'staff';
    const range = ranged ? 12 : 3.25;
    const dx = Math.sin(current.yaw), dz = Math.cos(current.yaw);
    const targets = battle && shockClock === 0 ? remaining().map((enemy) => {
      const p = enemy.model.position, dist = distance(p, position);
      const dot = (dx * (p.x - position.x) + dz * (p.z - position.z)) / Math.max(0.001, dist);
      return { enemy, dist, dot };
    }).filter(({ dist, dot }) => dist < range && (dist < 1.1 || dot > (ranged ? 0.74 : 0.05))) : [];
    targets.sort((a, b) => a.dist - b.dist);
    if (ranged) {
      boltStart.set(position.x + dx * 0.8, position.y + 1.45, position.z + dz * 0.8);
      const target = targets[0]?.enemy.model.position;
      if (target) boltEnd.set(target.x, target.y + 1.4, target.z);
      else boltEnd.set(position.x + dx * range, position.y + 1.45, position.z + dz * range);
      boltClock = 0.32;
    }
    const borrowed = story.position() ? BORROWED_POWER : 0;
    const damage = (ranged ? 1 : 2 + gear.rank('sword')) + borrowed;
    let countered = false;
    for (const { enemy } of (ranged ? targets.slice(0, 1) : targets)) {
      const counter = !ranged && riposte?.enemy === enemy && time <= riposte.until;
      if (counter) { riposte = null; countered = true; signal('Riposte', 0.75); }
      enemy.hp -= damage + (counter ? 2 : 0);
      enemy.flash = ranged ? 0.13 : 0.25;
      enemy.stagger = Math.max(enemy.stagger, ranged ? 0.17 : 0.34);
      if (enemy.hp <= 0) {
        enemy.target.visible = false;
        enemy.move = enemy.wave = null;
        enemy.swing = 0;
        endings.begin(enemy);
        if (enemy.boss) effect('victory');
        fieldGear.drop(enemy);
        const loot = lootText(story.defeat(enemy.index, enemy.drops));
        if(loot && enemy.drops.shards)creel.fly(enemy.model.position,enemy.drops.shards);
        if (loot) signal(loot, 1.8);
        if (enemy.boss && enemy.kind !== 'warden') say(`${enemy.name} bursts. Its stolen seals spill into your pack.${story.state.loan ? ' Run: the tide clock is still ticking.' : ''}`, 6);
      } else if (!ranged && !enemy.boss) {
        enemy.push.set(dx, dz).multiplyScalar(counter ? 10 : 6.5);
        enemy.swing = 0;
        enemy.rest = 0.37;
        enemy.move = null;
        enemy.target.visible = false;
      } else if (enemy.kind === 'warden') {
        const phase = wardenPhase(enemy.hp);
        if (phase !== enemy.phase) {
          enemy.phase = phase;
          enemy.moveIndex = 0;
          say(phase === 2 ? 'The Warden cracks. Dodge the red marks.' : 'The Warden calls the tide. Roll through the wave.', 4);
          effect('rift');
        }
      }
    }
    if (targets.length) {
      const contact = targets[0].enemy.model.position;
      if (!ranged) hitStop = countered ? 0.082 : 0.057;
      const impact = ranged ? 'hit' : countered ? 'riposte' : 'steel';
      fx.burst(contact, impact, ranged ? 1.4 : 1.18, position);
      effect(impact);
    }
    if (story.next()?.id === 'repay' && story.state.seals >= 3) say('You have the seals. Hurry back to the lending font.', 3);
    else if (targets.length && !remaining().length) say(story.next()?.task ?? 'The memory is free. Return to ' + chapter.keeperName.toLowerCase() + '.', 5);
  }

  function update(dt, frame) {
    if (!encounter && frame.eye && journey.count === CHAPTERS.length) {
      const pos=feet();
      if (!farewell) {
        const dx=frame.eye.x-pos.x, dz=frame.eye.z-pos.z, d=Math.hypot(dx,dz)||1;
        const side=((perch.x-pos.x)*dz-(perch.z-pos.z)*dx)/d;
        const offset=Math.max(0,1.67-Math.abs(side))*(side<-.36?-1:1);
        farewell={x:perch.x+offset*dz/d,z:perch.z-offset*dx/d,start:time};
      }
      const t=THREE.MathUtils.smoothstep(time-farewell.start,0,.52);
      grounded(angel.position,THREE.MathUtils.lerp(perch.x,farewell.x,t),THREE.MathUtils.lerp(perch.z,farewell.z,t));
      angel.rotation.y=angleTo(angel.position,pos);
    }
    storyWorld.clearView(feet(),frame.eye);
    if(frame.eye) for(const {root,keeper} of encounters) {
      if(root.visible)keeper.model.userData.clearGlow?.(feet(),frame.eye);
      if(root.visible)keeper.model.userData.pose?.(time,frame.root,frame.eye);
    }
    if (frame.paused) return;
    time += dt;
    immunity = Math.max(0, immunity - dt);
    hurtFlash = Math.max(0, hurtFlash - dt * 3);
    if (activeParry && time >= activeParry.until) activeParry = null;
    if (riposte && time >= riposte.until) riposte = null;
    if (time >= trailDelay) hpTrail = Math.max(hp, hpTrail - dt * 73);
    fx.update(dt);
    endings.tick(dt);
    const gained = fieldGear.update(dt, time, feet(), forgeStrike, creel.fly);
    if (gained) {
      signal(`+${gained} ${gained === 1 ? 'ember' : 'embers'}`, 1.15);
      effect('ember');
    }
    journey.daylight(story.state.sunrise);
    storyWorld.update(time, feet(), frame.eye);
    if (encounter && story.tick(dt)) liquidateLoan();
    if (encounter) {
      const { keeper, relics, enemies } = encounter;
      keeper.model.userData.wake?.(time,story.done('reserve-amber'),story.done('reserve-moon'));
      keeper.model.rotation.y = angleTo(keeper.model.position, feet());

      relics.forEach(({ object }, i) => {
        object.position.y = heightAt(object.position.x, object.position.z) + 1 + 0.26 * Math.sin(time * 2.4 + i);
        object.rotation.set(0.13, time * 1.5 + i, 0.2);
      });
      // A keeper can finish a clue. No clock pause, sanctuary ends on moving away or striking.
      if (listeningUntil && distance(keeper.model.position,feet())>2.65) listeningUntil=0;
      // One short press unlocks audio and carries the player about two
      // metres. Keep the welcome audible if they stop to listen there.
      if(welcomeUntil && distance(feet(),welcomeAt)>3.35)welcomeUntil=0;
      if (battle && shockClock === 0 && time>=listeningUntil && time>=welcomeUntil) {
        for (const enemy of enemies) {
          if (advanceEnemy(enemy, dt)) break;
        }
      }
    }
    if (attack) {
      attack.elapsed += dt;
      const contact = attack.swing?.contact ?? 0.13;
      if (attack.swing && !attack.released && attack.elapsed >= contact - 0.08) {
        attack.released = true;
        effect('swing');
      }
      if (!attack.hit && attack.elapsed >= contact) {
        attack.hit = true;
        resolveAttack(attack, feet());
      }
      if (attack.elapsed >= (attack.swing?.recovery ?? 0.73)) {
        attack = null;
        const buffered = queuedStrike;
        queuedStrike = null;
        if (buffered) strike(buffered.yaw);
      }
    }
    creel.prepare(dt,frame,attack || activeParry || shieldUp() || rolling());
    weapons.update(dt, { ...frame, equipped: journey.count > 0, weapon: attack?.weapon ?? weapon, attack, raised: !!activeParry || shieldUp() });
    creel.update(dt,frame,time,story.state,rig);
    const swing = attack?.swing;
    slash.visible = !!swing && attack.elapsed >= swing.contact - 0.045 && attack.elapsed <= swing.contact + 0.17;
    if (slash.visible) {
      const followThrough = Math.max(0, attack.elapsed - swing.contact);
      slash.position.copy(frame.root);
      if (swing.side) {
        slash.position.y += 1.12;
        slash.scale.set(1, 1, 1);
        slash.rotation.set(-Math.PI / 2, 0, attack.yaw - Math.PI + (followThrough * 5.5 - 0.28) * swing.side, 'XYZ');
      } else {
        slash.position.y += 1.32;
        slash.position.x += Math.sin(attack.yaw) * 0.36;
        slash.position.z += Math.cos(attack.yaw) * 0.36;
        slash.scale.set(0.64, 0.68, 1);
        slash.rotation.set(0, attack.yaw + Math.PI / 2, 1.1 + followThrough * 5, 'YXZ');
      }
      slash.material.opacity = Math.max(0, 0.72 - followThrough * 4.2);
    }
    boltClock = Math.max(0, boltClock - dt);
    bolt.visible = boltClock > 0;
    if (bolt.visible) bolt.position.lerpVectors(boltStart, boltEnd, 1 - boltClock / 0.32);
  }

  function threat() {
    if (!encounter || !battle || shockClock > 0) return 0;
    const player = feet();
    let level = 0;
    for (const enemy of encounter.enemies) {
      if (enemy.hp <= 0 || distance(enemy.model.position, player) > 17 || distance(enemy.home, player) > 25) continue;
      if (enemy.kind === 'warden') return enemy.phase === 1 ? 2 : 3;
      level = 1;
    }
    return level;
  }

  function status() {
    const player = feet();
    const relic = nearbyRelic();
    const forge = fieldGear.nearby(player);
    const pendingRelics = missing();
    const next = story.next();
    const node = storyWorld.nextNode();
    // A spent station cannot intercept the keeper's visible hand-in.
    const station = byKeeper() && !story.next() ? null : storyWorld.nearby(player);
    const book = storyWorld.memoryAt(player);
    const needsShards = next?.kind==='beacon' ? !dawnAvailable(story.state) : next?.cost?.shards > story.state.shards;
    const needsSeals = next?.id==='repay' ? !canRepayLoan(story.state) : next?.cost?.seals > story.state.seals;
    const living = remaining();
    const nearest = living.length ? living.reduce((a, b) => distance(a.model.position, player) < distance(b.model.position, player) ? a : b) : null;
    const puzzle = puzzleState(story);
    const atCentre = byKeeper() && distance(player,encounter.keeper.model.position) < 2.65 && !forge;
    const puzzleVerb = puzzlePrompt(story,station,atCentre);
    const target = next?.id==='repay' && needsSeals ? living.find(e=>e.boss)?.model.position
      : next?.kind==='choice' && !needsShards ? encounter.keeper.model.position
      : puzzle && !(needsShards&&pendingRelics.length) ? (distance(encounter.keeper.model.position,player)>13 ? encounter.keeper.model.position : null)
      : needsShards && pendingRelics.length ? pendingRelics[0].object.position
      : (needsShards || needsSeals || next?.clear) && nearest ? nearest.model.position
      : node?.root.position ?? (living.length ? living[0].model.position : pendingRelics[0]?.object.position ?? encounter?.keeper.model.position);
    const remainingEnemies = living.length;
    let prompt = '';
    if (book) prompt = 'E · Recall ' + CHAPTERS[book.chapter].story.title;
    else if (relic) prompt = 'E · Take ' + relic.name;
    else if (puzzleVerb) prompt = puzzleVerb;
    else if (station && puzzle && story.done(station.steps[0].id)) prompt = '';
    else if (station && next?.id==='repay' && needsSeals) prompt = 'Recover the seals first';
    else if (station && next && station.steps.includes(next)) {
      if (next.repeat) prompt = story.state.shards ? `E · Sell 1 shard → ${itemName('seals', story.quote())}` : 'No shards to sell';
      else if (next.kind === 'choice') prompt = 'E · ' + next.options.find((o) => o.id === station.option).verb;
      else if (next.kind === 'cashout' && living.length) prompt = '';
      else if (next.kind === 'cashout' && station.option !== story.state.choice) prompt = 'Your position is at the other altar';
      else if (next.clear && living.length) prompt = `${next.verb} · defeat the monsters first`;
      else prompt = 'E · ' + next.verb;
    }
    else if (forge) {
      const cost = gear.cost(forge.kind);
      if (fieldGear.forging) prompt = `Tempering ${fieldGear.forging}…`;
      else prompt = cost ? `E · Temper ${forge.kind} · ${cost} embers` : `${forge.kind === 'sword' ? 'Sword' : 'Shield'} fully tempered`;
    } else if (fieldGear.nearEnchanter(player) && !byKeeper() && !fieldGear.forging) prompt = 'E · Speak with the enchanter';
    else if (byKeeper() && !puzzle) prompt = next || remainingEnemies || pendingRelics.length ? 'E · Speak with the keeper' : 'E · Recover the memory';
    let task = next?.task ?? chapter?.task ?? 'The beacon is lit.';
    if (puzzle) {
      task = puzzle.task;
      if (needsShards) task = pendingRelics.length ? 'Recover a dawn shard by the flames.' : 'Hunt for shards. '+task;
      if (puzzle.kind==='beacon' && next.clear && living.length) task='Defeat the Warden and its wisp. '+puzzle.lit+' / 3';
      if (puzzle.kind==='beacon' && next.clear && !living.length && !needsShards) task='Carry the last spark to Dusk.';
    }
    else if(next?.kind==='sail' && living.length) task='Clear the shore before sailing. '+living.length+' left.';
    else if(next?.id==='borrow' && story.done('gate')) task='Renew your pledge at the font. Passage is already paid.';
    else if(next?.repeat) task = story.state.shards
      ? `Sell shards for the skiff. ${story.state.seals} / ${next.until.seals} seals. Next shard pays ${itemName('seals',story.quote())}.`
      : `Out of shards at ${story.state.seals} / ${next.until.seals} moon seals. Defeat monsters for more, then keep selling.`;
    else if (needsShards) task = `Collect shards (${story.state.shards} / ${next.cost.shards}) from monsters, then ${(next.kind === 'choice' ? 'stake them' : next.verb).toLowerCase()}.`;
    else if (next?.id === 'repay') task = needsSeals ? 'Defeat the Vampire beyond the gate. It carries 5 seals.' : 'Return to the lending font. Repay 3 seals before the tide turns.';
    else if (needsSeals && living.length) task = `${next.task}`;
    else if (!next && living.length) task = 'Defeat the monsters to free this memory.';
    else if (!next && pendingRelics.length) task = chapter.steps ? 'Recover the remaining shards.' : `${chapter.task} (${chapter.relics.length - pendingRelics.length} / ${chapter.relics.length})`;
    else if (chapter && !next && journey.count > 0) task = 'Return to ' + chapter.keeperName.toLowerCase() + ' to recover the memory.';
    if (time < memoryUntil && !station && !relic && !puzzleVerb) prompt = '';
    const warden = encounter?.enemies.find((enemy) => enemy.boss && enemy.hp > 0 && present(enemy) && distance(enemy.model.position, player) < 23);
    const position = story.position();
    const imminent = encounter?.enemies.find((enemy) =>
      enemy.move && enemy.target.visible && (enemy.wave || distance(enemy.target.position, player) < enemy.move.radius + 0.25));
    let combatCue = time < cueUntil ? cue : '';
    if (!combatCue && imminent) {
      const move = imminent.move;
      const available = canDodge() && canRoll() && !rolling();
      const inTime = imminent.wave || (imminent.swing >= .065 && imminent.swing <= .36);
      if (move.kind === 'melee' && imminent.swing <= parryWindow() && canAttemptParry() && !shieldUp() && !activeParry) combatCue = 'RMB · Parry';
      else if (available && inTime && (move.kind !== 'melee' || !shieldUp())) combatCue = 'Q · Dodge';
    }
    return {
      task, prompt, target, dawn:dawnAvailable(story.state),hp, maxHp: MAX_HP, hpTrail, guard, shaken, hurtFlash, remainingEnemies, relicCount: pendingRelics.length,
      combatCue: time < memoryUntil ? '' : combatCue, parrying: !!activeParry, rolling: rolling(),
      canDodge: canDodge(), canParry: canAttemptParry(), shieldUp: shieldUp(),
      parryCooldown: Math.max(0, nextParry - time) / PARRY_RECOVERY,
      weaponId: journey.count > 0 ? weapon : '', staffUnlocked: journey.count >= STAFF_AT,
      boss: warden ? { name: warden.name ?? 'Hollow Warden', hp: Math.max(0, warden.hp), maxHp: warden.maxHp, phase: warden.kind === 'warden' ? warden.phase : 0, move: warden.move?.name ?? '', unblockable: !!warden.move && warden.move.kind !== 'melee' } : null,
      weapon: journey.count > 0 ? (weapon === 'staff' ? 'Ember Staff' : 'Shoreblade') : '',
      shards: story.state.shards, seals: story.state.seals, collateral: story.state.collateral, debt: story.state.debt,
      loan: story.state.loan > 0 ? { left: story.state.loan, total: story.state.loanTotal, clock: clock(story.state.loan) } : null,
      leverage: position ? { side: position.side === 'long' ? 'Long' : 'Short', stake: position.stake, times: LEVERAGE, line: LIQUIDATION_HP } : null,
      vaultSeen: story.done('pledge') || story.state.sunrise > 0,
      memory: time < memoryUntil ? memory : null,
      embers: gear.embers, swordRank: gear.rank('sword'), shieldRank: gear.rank('shield'),
      subtitle: time < messageUntil ? message : '',
      finale: journey.count === CHAPTERS.length && time < finaleUntil,
    };
  }

  return {
    currentStrike: () => attack,
    group, interact, strike, dodge, parry, holdShield, selectWeapon, footwork, update, status, threat,
    boatAway: (id, away) => storyWorld.boatAway(id, away),
    /** Moves the tide clock on by `seconds` (for checks that cannot wait two minutes). */
    passTime(seconds) { if (encounter && story.tick(seconds)) liquidateLoan(); },
    holdFrame(dt) {
      if (hitStop <= 0) return false;
      hitStop = Math.max(0, hitStop - dt);
      return true;
    },
    retry,
    reset() { finaleUntil = memoryUntil = messageUntil = 0; story.reset(journey.count); gear.reset(); showTemper(); refresh(); },
    lights:()=>litBeacons(story.state),
    bossFraming:()=>{
      const boss=encounter?.enemies.find(e=>e.boss&&e.hp>0&&present(e));
      if(!boss)return 0;
      return (boss.kind==='warden'?1.96:1.37)*(1-THREE.MathUtils.smoothstep(distance(feet(),boss.model.position),6,13));
    },
    stake:()=>story.state.choice,
    welcome(id){
      // Only an untouched, out-of-combat arrival. The first attack, step
      // away or interaction cancels it, and the run clock never pauses.
      if(!['fare','pledge'].includes(id)||!encounter||attack||story.state.debt)return;
      if(encounter.enemies.some(e=>e.hp!==e.maxHp || e.move || e.swing || e.wave))return;
      welcomeAt=feet().clone();welcomeUntil=time+(id==='fare'?4.9:6.1);
    },
    keeperPosition:()=>encounter?.keeper.model.position ?? angel.position,
    dialogueState: () => ({recalling:time<memoryUntil,mission:{...story.state,next:story.next()?.id},remainingEnemies:remaining().length,relicCount:missing().length}),
    inspect: () => ({
      ...status(),
      keeper: encounter?.keeper.model.position.toArray(),
      mission: { ...story.state, next: story.next()?.id }, stations: storyWorld.inspect(), memories: storyWorld.memories(),
      drops: fieldGear.visibleDrops(), forges: fieldGear.visibleForges(), forging: fieldGear.forging,
      basket:creel.inspect(), shieldPose: weapons.shieldPose(), swordPose: weapons.swordPose(),
      attack: attack && { weapon: attack.weapon, elapsed: attack.elapsed, side: attack.swing?.side, swing: attack.swing?.name },
      relics: encounter?.relics.map(({ object, taken }) => ({ at: object.position.toArray(), taken })),
      enemies: encounter?.enemies.map((enemy) => ({
        kind: enemy.kind, visible:enemy.model.visible, name: enemy.name, hp: Math.max(0, enemy.hp), swing: enemy.swing, phase: enemy.phase, move: enemy.move?.name,
        wave: enemy.wave?.radius, at: enemy.model.position.toArray(), present: present(enemy), branch: enemy.branch ?? null,
      })),
    }),
  };
}
