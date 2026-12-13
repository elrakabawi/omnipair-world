import {chronicle} from './chronicle.js';
// Pairlands: The Road to Dusk. The main story, chapter by chapter: where each one happens, who keeps it, what guards
// it, the mission's steps and the memory it gives back. Plan and script: docs/pairlands-plan.md.
//
// Positions: a chapter on the headland sits on the way at `z`; one with `site: 'isle'` sits on Summer Isle. Relic,
// enemy and station offsets are [east, north-is-negative] from the chapter's keeper (on the headland the east offset
// is measured from the way at that z, so spawns follow the path).
//
// Step kinds the adventure understands: pool, exchange (with `repeat` it sells one shard per press at the pool's
// price until `until` is reached), buy, sail (travels and ends the chapter), collateral, loan (`timer` starts the tide
// clock), gate, range, choice (one of `options`, each its own altar), cashout (at the chosen altar), beacon.
import { ISLE, wayX } from './land.js';

export const REGIONS = [
  { id: 'shore', name: 'First Light Shore', unlock: 0, area: { x0: -64, x1: 190, z0: 145, z1: 333 } },
  { id: 'isle', name: 'Summer Isle', unlock: 3, area: { x0: 196, x1: 330, z0: 95, z1: 205 } },
  { id: 'terraces', name: 'Liquidity Terraces', unlock: 4, area: { x0: -85, x1: 180, z0: -70, z1: 150 } },
  { id: 'point', name: 'Dusk Point', unlock: 6, area: { x0: -125, x1: 58, z0: -225, z1: -68 } },
];

export const LAUNCH_DATE = null;
/** Health below this, with a leveraged position open, closes the position: the stake is lost. */
export const LIQUIDATION_HP = 40;
/** The chapter whose completion hands over the Ember Staff. */
export const STAFF_CHAPTER = 4;
const SITES = { isle: { x: ISLE.x - 16, z: ISLE.z + 2 } };

/** Where a chapter's keeper stands. */
export function anchorOf(chapter) {
  const site = SITES[chapter.site];
  return site ? { x: site.x, z: site.z } : { x: wayX(chapter.z + 1) + (chapter === CHAPTERS[0] ? 1.74 : 0), z: chapter.z + 1 };
}
/** A spot `east` and `north` (negative is north) from a chapter's keeper; on the headland, east of the way there. */
export function spotOf(chapter, east, north) {
  const site = SITES[chapter.site];
  if (site) return { x: site.x + east, z: site.z + north };
  const z = chapter.z + north;
  return { x: wayX(z) + east, z };
}

export const CHAPTERS = [
  {
    name: 'The forgotten post', z: 282, region: 0, style: 0, keeper: 'enchanter', keeperName: 'The shore enchanter',
    task: 'The Hollow took your sister’s memories. Find the post’s three shards along the path.',
    relics: ['Shard of the post', 'Shard of the post', 'Shard of the post'],
    story: chronicle[0],
    finish: 'Take the sword and shield, wanderer. Monsters carry the rest of our history as shards. Win it back, and follow the light to Dusk.',
  },
  {
    name: 'Wake the first pool', z: 244, region: 0, style: 0, keeper: 'altar', keeperName: 'The reserve altar',
    task: 'The pool remembers a four-note song. Read the carvings and ring the bowls.',
    enemies: [{ kind: 'wisp', drops: { shards: 1 } }, { kind: 'wisp', drops: { shards: 1 } }],
    steps: [
      { id: 'reserve-amber', kind: 'pool', x: -3.2, z: -2.3, label: 'Amber reserve', verb: 'Place a shard in the amber bowl', cost: { shards: 1 }, task: 'Read the four signs above the pool. Ring the bowls in their order.', message: 'One side wakes. A pool needs two.' },
      { id: 'reserve-moon', kind: 'pool', x: 3.2, z: -2.3, label: 'Moon reserve', verb: 'Place a shard in the moon bowl', cost: { shards: 1 }, task: 'Finish the tune to fill the reserves.', message: 'Two bowls, one formula. Take from one side, pay into the other.' },
    ],
    story: chronicle[1],
    finish: 'The pool is alive. The angel of exchange keeps a boat on the east beach. It is not free.',
  },
  {
    name: 'The shipwright’s price', z: 174, region: 0, style: 0, keeper: 'angel', keeperName: 'The angel of exchange',
    task: 'The skiff on the east beach costs 6 moon seals. Hunt for shards and sell them at the shard exchange.',
    enemies: [{ kind: 'stalker', drops: { shards: 3 } }, { kind: 'wisp', drops: { shards: 2 } }, { kind: 'wisp', drops: { shards: 2 } }],
    steps: [
      { id: 'sell', kind: 'exchange', x: -3.8, z: -2.7, label: 'Shard exchange', repeat: true, pool: true, cost: { shards: 1 }, reserves: { shards: 10, seals: 20 }, until: { seals: 6 }, verb: 'Sell 1 shard', task: 'Sell shards at the exchange until you hold 6 moon seals. Each sale pays a little less.', message: 'Six seals. The pool now holds more shards and fewer seals, so shards are cheaper here than when you started.' },
      { id: 'skiff', kind: 'buy', dock: 'shore', label: 'Shipwright’s skiff', verb: 'Buy the skiff for 6 moon seals', cost: { seals: 6 }, task: 'Walk down to the east beach and buy the skiff.', message: 'The skiff is yours. Summer Isle lies across the water.' },
      { id: 'sail', kind: 'sail', dock: 'shore', to: 'isle', label: 'Shipwright’s skiff', verb: 'Sail to Summer Isle', clear: true, task: 'Board the skiff and sail to Summer Isle.', message: 'Every shard you sold made the next one cheaper. The pool remembers.' },
    ],
    story: chronicle[2],
    finish: 'The angel waves from the cliff. Mind the tide on the island.',
  },
  {
    name: 'The Vampire’s farm', z: ISLE.z, site: 'isle', region: 1, style: 0, keeper: 'angel', keeperName: 'The angel of the anchor',
    task: 'The Vampire drains the island’s farms from behind a tide gate. The gate costs 3 moon seals, and you have none.',
    enemies: [
      { kind: 'wisp', at: [-4, 12], drops: { shards: 2 }, farm: true },
      { kind: 'stalker', at: [9, 11], drops: { shards: 3 }, farm: true },
      { kind: 'guardian', name: 'The Vampire', at: [30, -8], after: 'gate', hp: 10, boss: true, drops: { seals: 5 } },
    ],
    steps: [
      { id: 'pledge', kind: 'collateral', x: -3.6, z: -3, label: 'Anchor vault', verb: 'Lock 3 shards as collateral', cost: { shards: 3 }, collateral: 3, task: 'Leave 3 shards in the anchor vault. You can reclaim them after repayment.', message: 'The vault holds your 3 shards. Borrow at the font when you’re ready.' },
      { id: 'borrow', kind: 'loan', x: 3.6, z: -3, label: 'Lending font', verb: 'Borrow 3 moon seals', gain: { seals: 3 }, debt: 3, timer: 120, task: 'Take 3 seals at the font. The two-minute tide starts when you borrow.', message: 'Three seals borrowed. The tide clock is running: repay before it runs out, or the Collector takes your shards.' },
      { id: 'gate', kind: 'gate', x: 22, z: -6, label: 'Tide gate', verb: 'Open the tide gate for 3 seals', cost: { seals: 3 }, task: 'Follow the trail east. Spend 3 borrowed seals to lift the gate.', message: 'The gate grinds open. The Vampire rises, fat with stolen seals.' },
      { id: 'repay', kind: 'loan', x: 3.6, z: -3, label: 'Lending font', verb: 'Repay 3 moon seals', cost: { seals: 3 }, debt: -3, task: 'Defeat the Vampire for 5 seals. Return 3 to the lending font before the tide turns.', message: 'Repaid in time. The tide clock stops.' },
      { id: 'withdraw', kind: 'collateral', x: -3.6, z: -3, label: 'Anchor vault', verb: 'Take back your 3 shards', gain: { shards: 3 }, collateral: -3, task: 'Debt cleared. Collect your 3 shards from the anchor vault.', message: 'Your shards return. Borrowing bought you time, not forever.' },
      { id: 'sail', kind: 'sail', dock: 'isle', to: 'terrace', label: 'The skiff', verb: 'Sail to Terrace Landing', clear: true, task: 'Sail the skiff north to Terrace Landing.', message: 'The island’s farms flow again behind you.' },
    ],
    story: chronicle[3],
    finish: 'The terraces are open. A narrower path carries a deeper current.',
  },
  {
    name: 'The narrow range', z: 115, region: 2, style: 1, keeper: 'enchanter', keeperName: 'The ember enchanter',
    task: 'Set both flames to the edges of the glowing band.',
    enemies: [{ kind: 'wisp', at:[-6.62,-6.75], drops: { shards: 2 } }, { kind: 'stalker', at:[6.88,-7.5], drops: { shards: 2 } }, { kind: 'wisp', at:[6.81,3.8], drops: { shards: 1 } }],
    steps: [
      { id: 'lower-range', kind: 'range', x: -3.5, z: -3.2, label: 'Lower range flame', verb: 'Set a shard in the lower brazier', cost: { shards: 1 }, task: 'Set the flames to the edges of the band on the carved stone.', message: 'The lower boundary is set. Focus the current between two flames.' },
      { id: 'upper-range', kind: 'range', x: 3.5, z: -3.2, label: 'Upper range flame', verb: 'Set a shard in the upper brazier', cost: { shards: 1 }, task: 'Light the upper brazier to concentrate the current.', message: 'The current gathers between your flames. The Ember Staff is waking.' },
    ],
    story: chronicle[4],
    finish: 'Take the Ember Staff: 2 to cast, 1 for the sword. The angel of leverage waits at the fork ahead.',
  },
  {
    name: 'The fork: long or short', z: 18, region: 2, style: 1, keeper: 'angel', keeperName: 'The angel of leverage',
    task: 'The angel offers a bet. Stake 2 shards at 3× on the Sun altar (long) or the Moon altar (short).',
    enemies: [
      { kind: 'guardian', branch: 'long', at: [-1, -19], drops: { shards: 2 } },
      { kind: 'stalker', branch: 'long', at: [3, -23], drops: { shards: 1 } },
      { kind: 'wisp', branch: 'short', at: [15, -3], drops: { shards: 1 } },
      { kind: 'wisp', branch: 'short', at: [19, 1], drops: { shards: 1 } },
      { kind: 'wisp', branch: 'short', at: [13, -8], drops: { shards: 1 } },
      { kind: 'wisp', branch: 'short', at: [20, -7], drops: { shards: 1 } },
    ],
    steps: [
      { id: 'choose', kind: 'choice', cost: { shards: 2 }, collateral: 2, task: 'Stake 2 shards. Sun faces two heavy foes. Moon faces four swift wisps.',
        options: [
          { id: 'long', x: -3.8, z: -3, label: 'Sun altar · Long', side: 'Long', verb: 'Go long: stake 2 shards at 3×', message: 'Long, 3×. The Sun Steps open to the north. Your blows hit harder, and so do theirs. Stay above the line.' },
          { id: 'short', x: 3.8, z: -3, label: 'Moon altar · Short', side: 'Short', verb: 'Go short: stake 2 shards at 3×', message: 'Short, 3×. The Moon Hollow wakes to the east. Your blows hit harder, and so do theirs. Stay above the line.' },
        ] },
      { id: 'cashout', kind: 'cashout', verb: 'Close the position: 6 moon seals and your stake', gain: { seals: 6, shards: 2 }, collateral: -2, clear: true, task: 'Win the trial, then close your position at your altar.', message: 'Closed at 3×: 6 moon seals, and your 2 shards back.' },
      { id: 'map', kind: 'gate', x: 0, z: -7, label: 'Dusk waystone', verb: 'Buy the Dusk Point map for 5 seals', cost: { seals: 5 }, task: 'Buy the Dusk Point map at the waystone.', message: 'The map unfolds toward Dusk Point.' },
    ],
    story: chronicle[5],
    finish: 'Dusk Point is open. The Hollow Warden guards the last memory.',
  },
  {
    name: 'The story of Dusk', z: -137, region: 3, style: 2, keeper: 'angel', keeperName: 'The angel of Dusk',
    task: 'Recover the dawn shards. Defeat the Hollow Warden and light the three beacon flames.',
    relics: ['Dawn shard', 'Dawn shard', 'Dawn shard'], enemies: [{ kind: 'warden', at: [1.6,-13.4] }, { kind: 'wisp', drops: { shards: 1 } }],
    steps: [
      { id: 'beacon-swap', kind: 'beacon', x: -4.2, z: -3, label: 'Flame of exchange', verb: 'Light the exchange flame', cost: { shards: 1 }, task: 'Find the broken ring at the exchange flame. Carry a dawn shard.', message: 'Exchange. The first question still burns.' },
      { id: 'beacon-loan', kind: 'beacon', x: 4.2, z: -3, label: 'Flame of lending', verb: 'Light the lending flame', cost: { shards: 1 }, task: 'Find the opening at the lending flame. Carry a dawn shard.', message: 'Lending. Shared reserves give the coast another way forward.' },
      { id: 'beacon-dusk', kind: 'beacon', x: 0, z: -7, label: 'Flame of Dusk', verb: 'Light the Dusk beacon', cost: { shards: 1 }, clear: true, task: 'Defeat the Hollow Warden and set the final dawn shard in the beacon.', message: 'Three flames become one. The Hollow releases its hold.' },
    ],
    story: chronicle[6],
    finish: 'The beacon is lit. Dusk V2. Launch date to be announced.',
  },
];
