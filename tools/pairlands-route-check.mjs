// Plays the Pairlands main story end to end in installed Chrome against the dev server (npm run dev): every chapter's
// rites by E, real sword strikes, both boat voyages, a liquidated loan and a liquidated bet, then the finale.
// Travel between objectives is by teleport, so each chapter is also flood-filled on foot from where he arrives to prove
// every objective can be walked to. The clock is stepped by hand with the window blurred.
//   node tools/pairlands-route-check.mjs            screenshots go to .test/shore-*.png
import {mkdirSync} from 'node:fs';
mkdirSync('.test',{recursive:true});
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const URL = process.env.GAME_URL ?? 'http://127.0.0.1:5407/?quality=low&nopad';
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', ...(process.platform==='darwin'?['--use-angle=metal']:[]), '--enable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (error) => { errors.push(error.message); console.log('PAGE ERROR', error.message); });
  await page.addInitScript(() => localStorage.setItem('omnipair-world.options.v1', '{"musicVolume":0}'));
  const ready = () => page.waitForFunction(() => window.lab?.ready, null, { timeout: 60000 });
  const state = () => page.evaluate(() => lab.adventure.state());
  const count = () => page.evaluate(() => lab.journey.state().count);
  const tick = (n, dt = 0.05) => page.evaluate(([n, dt]) => lab.step(dt, n), [n, dt]);
  const key = async (name) => { await page.keyboard.press(name); await tick(1, 0.01); };
  const near = (at, back = 0.85) => page.evaluate(({ at, back }) => lab.teleport(at[0], at[2] + back, at[0], at[2]), { at, back });
  // well out of every monster's reach and on dry ground: the island's pier, or the way 34 m south of the keeper
  const away = () => page.evaluate(() => {
    const s = lab.adventure.state(), z = s.keeper[2] + 34, pier = lab.adventure.docks().isle;
    if (lab.journey.state().region === 'isle') lab.teleport(pier.x, pier.z, pier.x + 5, pier.z);
    else lab.teleport(lab.wayX(z), z, lab.wayX(z - 5), z - 5);
  });
  const enter = async () => { await near((await state()).keeper, 1.2); await key('e'); };
  const shot = async (name) => {
    await page.evaluate(() => { const card = document.querySelector('.adventure-title-card'); if (card) { card.style.transition = 'none'; card.classList.add('gone'); } });
    await page.screenshot({ path: `.test/shore-${name}.png` });
  };
  /** Everything the chapter asks for must be reachable on foot from `from` (the keeper by default): on dry ground, clear
   *  of the stones and sealed passages, and joined to it by slopes he can climb. The rest of this check teleports, so
   *  without this a relic on a cliff face or an altar in the sea would still pass. */
  async function walkable(label, from) {
    const bad = await page.evaluate((from) => {
      const H = lab.heightAt, s = lab.adventure.state(), boxes = lab.blockers();
      const SEA = 0.6, DRY = 1.2, CELL = 0.75, CLIMB = Math.tan(46 * Math.PI / 180), NEAR = 1.4, RISE = 1.2;
      const start = from ?? s.keeper;
      const targets = [
        { what: 'keeper', at: s.keeper },
        ...(s.relics ?? []).filter((r) => !r.taken).map((r, i) => ({ what: `relic ${i}`, at: r.at })),
        ...(s.enemies ?? []).map((e, i) => ({ what: `${e.name ?? e.kind} ${i}`, at: e.at })),
        ...s.stations.map((n) => ({ what: `station ${n.actions.join('/')}${n.option ? ' ' + n.option : ''}`, at: n.at })),
        // the forges stand on the mainland: from the island they are a voyage away, not a walk
        ...(lab.journey.state().region === 'isle' ? [] : s.forges.map((f) => ({ what: `${f.kind} forge`, at: f.at }))),
      ];
      const blocked = (x, z, g) => boxes.some((b) => {
        if (b.y + b.hy < g + 0.3 || b.y - b.hy > g + 1.8) return false;
        const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), n = Math.sin(b.yaw);
        return Math.abs(dx * c - dz * n) < b.hx + 0.35 && Math.abs(dx * n + dz * c) < b.hz + 0.35;
      });
      const xs = [start[0], ...targets.map((t) => t.at[0])], zs = [start[2], ...targets.map((t) => t.at[2])];
      const x0 = Math.min(...xs) - 30, z0 = Math.min(...zs) - 30;
      const nx = Math.ceil((Math.max(...xs) + 30 - x0) / CELL), nz = Math.ceil((Math.max(...zs) + 30 - z0) / CELL);
      const h = new Float32Array(nx * nz), open = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = x0 + i * CELL, z = z0 + j * CELL, g = H(x, z), k = j * nx + i;
        // he stands only where the ground itself is gentle: walking along a cliff face is still a cliff
        const steep = Math.hypot(H(x + 0.4, z) - H(x - 0.4, z), H(x, z + 0.4) - H(x, z - 0.4)) / 0.8;
        h[k] = g; open[k] = g > SEA && steep <= CLIMB && !blocked(x, z, g);
      }
      const cellOf = (p) => [Math.round((p[0] - x0) / CELL), Math.round((p[2] - z0) / CELL)];
      const [si, sj] = cellOf(start), queue = [sj * nx + si];
      seen[queue[0]] = 1;
      while (queue.length) {
        const k = queue.pop(), i = k % nx, j = (k - i) / nx;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const a = i + di, b = j + dj, m = b * nx + a;
          if ((!di && !dj) || a < 0 || b < 0 || a >= nx || b >= nz || seen[m] || !open[m]) continue;
          if (Math.abs(h[m] - h[k]) > CLIMB * CELL * Math.hypot(di, dj) + 0.05) continue;
          seen[m] = 1; queue.push(m);
        }
      }
      return targets.flatMap(({ what, at }) => {
        const g = H(at[0], at[2]);
        if (g < DRY) return [`${what} in the sea (ground ${g.toFixed(1)})`];
        const [ci, cj] = cellOf(at), span = Math.ceil(NEAR / CELL);
        for (let b = cj - span; b <= cj + span; b++) for (let a = ci - span; a <= ci + span; a++) {
          const m = b * nx + a;
          if (seen[m] && Math.hypot(x0 + a * CELL - at[0], z0 + b * CELL - at[2]) <= NEAR && Math.abs(h[m] - g) <= RISE) return [];
        }
        return [`${what} cannot be walked to (${at.map((v) => v.toFixed(1)).join(', ')})`];
      });
    }, from ?? null);
    for (const problem of bad) { unreachable.push(`${label}: ${problem}`); console.log('UNREACHABLE', label, problem); }
  }
  const unreachable = [];
  /** Where the map sends him and where old memories wait: dry, flat enough to stand on, and clear of the stones. */
  async function standable(label) {
    const bad = await page.evaluate(() => {
      const H = lab.heightAt, boxes = lab.blockers(), CLIMB = Math.tan(46 * Math.PI / 180), s = lab.adventure.state();
      const spots = [
        ...lab.map.places().filter((p) => p.go).map((p) => ({ what: `map ${p.id}`, x: p.go.x, z: p.go.z })),
        ...s.memories.map((m) => ({ what: `memory ${m.chapter}`, x: m.at[0], z: m.at[2] })),
      ];
      return spots.flatMap(({ what, x, z }) => {
        const g = H(x, z);
        if (g < 1.2) return [`${what} in the sea (ground ${g.toFixed(1)})`];
        const steep = Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => Math.abs(H(x + dx, z + dz) - g)));
        if (steep > CLIMB) return [`${what} on a slope too steep to stand on (${x.toFixed(1)}, ${z.toFixed(1)})`];
        const inside = boxes.some((b) => {
          if (b.y + b.hy < g + 0.3 || b.y - b.hy > g + 1.8) return false;
          const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), n = Math.sin(b.yaw);
          return Math.abs(dx * c - dz * n) < b.hx + 0.35 && Math.abs(dx * n + dz * c) < b.hz + 0.35;
        });
        return inside ? [`${what} inside a stone (${x.toFixed(1)}, ${z.toFixed(1)})`] : [];
      });
    });
    for (const problem of bad) { unreachable.push(`${label}: ${problem}`); console.log('UNREACHABLE', label, problem); }
  }
  const keeperAt = async () => (await state()).keeper;
  async function collect() {
    const s = await state();
    for (const relic of s.relics ?? []) {
      if (relic.taken) continue;
      // reachable on foot: floating about 1 m over ground level with the keeper, not down a cliff
      assert.ok(Math.abs(relic.at[1] - s.keeper[1] - 1) < 2, `relic off the walkable ground: ${JSON.stringify(relic.at)}`);
      await near(relic.at, 0.4);
      await key('e');
    }
    assert.equal((await state()).relicCount, 0);
  }
  /** Walks up to the station that does `expected` (at `option`'s altar for a choice) and presses E. */
  async function action(expected, option) {
    const s = await state();
    assert.equal(s.mission.next, expected, JSON.stringify(s.mission));
    const node = s.stations.find((n) => n.actions.includes(expected) && (!option || n.option === option));
    assert.ok(node, `no station for ${expected}`);
    await near(node.at, 0.95);
    await key('e');
    const after = await state();
    assert.ok(after.mission.actions.includes(expected), `${expected} failed: ${after.subtitle} ${JSON.stringify(after.mission)}`);
  }
  /** Presses E at a station whatever the mission expects; the result carries the prompt read just before. */
  async function press(expected, option) {
    const s = await state();
    const node = s.stations.find((n) => n.actions.includes(expected) && (!option || n.option === option));
    await near(node.at, 0.95);
    await tick(1, 0.01);
    const prompt = (await state()).prompt;
    await key('e');
    return { ...(await state()), before: prompt };
  }
  /** One strike at a monster, then straight out of its reach so the check does not depend on dodging. */
  async function hit(index) {
    const before = (await state()).enemies[index];
    await near(before.at, 2.1);
    await key('r');
    await tick(7);
    assert.ok((await state()).enemies[index].hp < before.hp, 'Attack missed ' + before.kind);
    await away();
    await tick(16);
  }
  async function clear() {
    for (let i = 0; (await state()).remainingEnemies > 0; i++) {
      assert.ok(i < 40, 'Fight did not finish');
      const index = (await state()).enemies.findIndex((e) => e.hp > 0 && e.present);
      await hit(index);
    }
  }
  async function sail(to) {
    const voyage = await page.evaluate(() => lab.voyage());
    assert.ok(voyage, 'the skiff did not leave');
    await tick(30);
    await shot(`sailing-to-${to}`);
    for (let i = 0; i < 20 && (await page.evaluate(() => lab.voyage())); i++) await tick(20);
    assert.equal(await page.evaluate(() => lab.voyage()), null, 'the skiff never landed');
    const dock = (await page.evaluate(() => lab.adventure.docks()))[to];
    const feet = await page.evaluate(() => lab.player.feet.toArray());
    assert.ok(Math.hypot(feet[0] - dock.x, feet[2] - dock.z) < 1.5, `landed at ${feet} not ${to}`);
  }
  async function reload() {
    await page.reload(); await ready();
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  }

  await page.goto(URL);
  await ready();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await count(), 0);
  await page.screenshot({ path: '.test/shore-title.png' });
  await page.evaluate(() => lab.map.open());
  assert.equal(await page.evaluate(()=>lab.map.isOpen && !lab.atlas.known(262,150) && !document.querySelector('#omni-map').textContent.includes('Summer Isle')),true);
  await page.evaluate(() => lab.map.close());

  // The slide: from a sprint, C drops him low; he keeps his speed at first and dodges for a moment
  const slide = await page.evaluate(() => {
    const base = { move: { x: 0, y: 1 }, walk: false, sprint: true, strafe: false, jump: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', dodge: false, slide: false, parry: false, shield: false };
    lab.teleport(lab.wayX(290), 290, lab.wayX(280), 280);
    lab.setInput(() => base);
    lab.step(1 / 30, 60);
    const from = lab.player.feet.clone();
    let once = true, evaded = false;
    lab.setInput(() => { const v = { ...base, slide: once }; once = false; return v; });
    for (let i = 0; i < 26; i++) { lab.step(1 / 30, 1); evaded ||= lab.player.evading; }
    const result = { travelled: Math.hypot(lab.player.feet.x - from.x, lab.player.feet.z - from.z), evaded, ended: !lab.player.sliding };
    lab.setInput(null);
    return result;
  });
  assert.ok(slide.travelled > 4 && slide.evaded && slide.ended, JSON.stringify(slide));
  console.log(`Slide: ${slide.travelled.toFixed(1)} m from a sprint, with a dodge window.`);

  // Prologue: three shards of the post, unarmed
  await walkable('prologue', await page.evaluate(() => [lab.START.x, 0, lab.START.z]));
  await collect();
  assert.equal((await state()).shards, 3);
  let from = await keeperAt();
  await enter();
  await walkable('chapter 1', from);
  assert.equal(await count(), 1);
  assert.equal((await state()).memory.era, '2016');
  console.log('Prologue: the post\'s three shards, the 2016 memory, sword and shield.');

  // 1: both bowls, then the Wisps (who carry a shard each)
  await shot('first-memory');
  const firstShards=(await state()).shards;
  const hollow=await press('reserve-amber');
  assert.equal(hollow.shards,firstShards);
  assert.match(hollow.subtitle,/hollow/);
  await press('reserve-moon');
  await reload();
  assert.equal((await state()).mission.echo,1);
  await press('reserve-amber');
  await action('reserve-amber');
  await action('reserve-moon');
  await enter();
  assert.equal(await count(), 1, 'the Wisps must guard the memory');
  await clear();
  assert.equal((await state()).shards, 3);
  from = await keeperAt();
  await enter();
  assert.equal(await count(), 2);
  await walkable('chapter 2', from);
  console.log('Chapter 1: reserve bowls, monster shard drops, the 2018 memory.');

  // 2: sell at a sliding price, run dry, hunt, sell again, buy the skiff, sail
  const quotes = [];
  for (let i = 0; i < 3; i++) quotes.push((await press('sell')).before);
  let s = await state();
  assert.equal(s.seals, 5, JSON.stringify(s.mission));
  assert.equal(s.shards, 0);
  assert.match(quotes[0], /2 moon seals/);
  assert.match(quotes[2], /1 moon seal\b/);
  s = await press('sell');
  assert.match(s.subtitle, /no shards/i);
  await clear();
  assert.equal((await state()).shards, 7);
  await action('sell');
  s = await state();
  assert.equal(s.seals, 6);
  assert.deepEqual(s.mission.pool, { shards: 14, seals: 14 });
  await reload();
  assert.equal((await state()).mission.next, 'skiff');
  assert.equal((await state()).seals, 6);
  await action('skiff');
  assert.equal((await state()).seals, 0);
  await shot('shore-dock');
  await press('sail');
  assert.equal(await count(), 3);
  assert.equal((await state()).memory.era, '2020');
  await sail('isle');
  await walkable('chapter 3', await page.evaluate(() => lab.player.feet.toArray()));
  await shot('isle-arrival');
  await page.evaluate(() => lab.map.open());
  assert.equal(await page.evaluate(()=>lab.map.isOpen && lab.atlas.state().visited['dock-isle'] && lab.atlas.known(lab.adventure.docks().isle.x,150)),true);
  await page.evaluate(() => lab.map.close());
  console.log(`Chapter 2: quotes ${quotes.map((q) => q.replace('E · ', '')).join(' / ')}, ran dry, hunted, bought the skiff, sailed to Summer Isle.`);

  // 3: borrow, get liquidated by the tide, earn shards again, borrow, open the gate, slay the Vampire, repay, sail
  assert.equal((await state()).shards, 6);
  await action('pledge');
  await action('borrow');
  s = await state();
  assert.equal(s.seals, 3);
  assert.ok(s.loan && s.loan.left > 119, JSON.stringify(s.loan));
  await shot('loan-clock');
  await page.evaluate(() => lab.adventure.passTime(121));
  s = await state();
  assert.equal(s.collateral, 0);
  assert.equal(s.debt, 0);
  assert.equal(s.loan, null);
  assert.equal(s.shards, 3);
  assert.equal(s.mission.next, 'pledge');
  assert.match(s.subtitle, /Collector/);
  await tick(2);
  await shot('liquidated-loan');
  await clear();
  assert.equal((await state()).shards, 8);
  await action('pledge');
  await action('borrow');
  await action('gate');
  s = await state();
  assert.ok(s.enemies.find((e) => e.name === 'The Vampire').present, 'the Vampire did not rise');
  await clear();
  await action('repay');
  await action('withdraw');
  s = await state();
  assert.equal(s.debt, 0);
  assert.equal(s.loan, null);
  assert.equal(s.shards, 8);
  assert.equal(s.seals, 2,'unused credit returned on liquidation');
  await press('sail');
  assert.equal(await count(), 4);
  assert.equal((await state()).memory.era, 'SUMMER 2020');
  await sail('terrace');
  await walkable('chapter 4', await page.evaluate(() => lab.player.feet.toArray()));
  console.log('Chapter 3: loan, tide liquidation took the 3 locked shards only, re-borrowed, gate, Vampire, repaid in time, sailed on.');

  // 4: braziers, ambush, staff
  const supply=(await state()).shards;
  await press('lower-range');
  await enter();
  assert.equal((await state()).shards,supply);
  assert.match((await state()).subtitle,/bars/);
  await press('lower-range');
  await reload();
  assert.equal((await state()).mission.low,2);
  for (let i=0;i<4;i++) await press('upper-range');
  await enter();
  assert.equal((await state()).shards,supply-2);
  assert((await state()).mission.actions.includes('upper-range'));
  await clear();
  from = await keeperAt();
  await enter();
  assert.equal(await count(), 5);
  await walkable('chapter 5', from);
  assert.equal((await state()).staffUnlocked, true);
  console.log('Chapter 4: range braziers, ambush, the 2021 memory, Ember Staff.');

  // 5: go long, fall under the line, lose only the stake; go short, win, cash out, buy the map
  s = await state();
  const before = s.shards;
  await action('choose', 'long');
  s = await state();
  assert.equal(s.mission.choice, 'long');
  assert.equal(s.shards, before - 2);
  assert.ok(s.leverage && s.leverage.line === 40);
  assert.ok(s.enemies.filter((e) => e.present).every((e) => e.branch === 'long'));
  await shot('bet-long');
  const guardian = s.enemies.find((e) => e.branch === 'long' && e.kind === 'guardian');
  await near(guardian.at, 1.6);
  for (let i = 0; i < 40 && (await state()).mission.choice; i++) await tick(10);
  s = await state();
  assert.equal(s.mission.choice, null, 'never liquidated');
  assert.equal(s.shards, before - 2, 'liquidation took more than the stake');
  assert.equal(s.hp, 100);
  assert.match(s.subtitle, /stake is gone/);
  await shot('liquidated-bet');
  await action('choose', 'short');
  assert.ok((await state()).enemies.filter((e) => e.present).every((e) => e.branch === 'short'));
  await clear();
  s = await press('cashout', 'long');
  assert.ok(!s.mission.actions.includes('cashout'), 'cashed out at the wrong altar');
  await action('cashout', 'short');
  await action('map');
  from = await keeperAt();
  await enter();
  assert.equal(await count(), 6);
  await walkable('finale', from);
  await page.evaluate(() => lab.map.open());
  assert.equal(await page.evaluate(()=>lab.map.isOpen && !lab.atlas.state().visited['chapter-7'] && !lab.atlas.known(lab.wayX(-137),-137)),true);
  await page.evaluate(() => lab.map.close());
  console.log('Chapter 5: long bet liquidated at the line for its stake only, short bet won, cashed out, Dusk map bought.');

  // finale
  await collect();
  const beacons=async(id,x,z)=>{
    const node=(await state()).stations.find(n=>n.actions.includes(id));
    await page.evaluate(([a,x,z])=>lab.teleport(a[0]+x,a[2]+z,a[0],a[2]),[node.at,x,z]);
    await tick(1);await key('e');const next=await state();
    assert(next.mission.actions.includes(id),id+' '+next.subtitle)
  };
  const dawn=(await state()).shards;
  const wrong=await press('beacon-swap');
  assert.equal(wrong.shards,dawn);
  assert.match(wrong.subtitle,/blocks/);
  await beacons('beacon-swap',-1.1,0);
  await reload();
  assert.equal((await state()).mission.next,'beacon-loan');
  await beacons('beacon-loan',1.1,0);
  await clear();
  await beacons('beacon-dusk',0,-1.1);
  await enter();
  assert.equal(await count(), 7);
  await tick(110);
  assert.match(await page.locator('.adventure-finale').textContent(), /Launch date to be announced/);
  await shot('finale');
  await standable('after the finale');
  await reload();
  assert.equal(await count(), 7);
  assert.deepEqual(errors, []);
  assert.deepEqual(unreachable, [], 'objectives that cannot be walked to');
  console.log('Walkable: every keeper, relic, monster, station and forge reached on foot in each chapter; map points and memories on standable ground.');
  console.log('Finale: Warden, three beacons, "Launch date to be announced", ending kept after reload. No page errors.');
} finally { await browser.close(); }
