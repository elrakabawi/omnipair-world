// The mission economy, saved: what the wanderer carries (sunshards and moon seals), what is locked or owed, the pool's
// reserves, the tide clock of an open loan, the side of an open bet, and which rites, relics and monsters are done.
// Game numbers for teaching, not Dusk's formulas.
import { CHAPTERS } from './chapters.js';

const KEY = 'omnipair-world.story.v1';
const natural = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const DEFAULT_POOL = { shards: 10, seals: 20 };

const island = CHAPTERS[3];
const vampire = island.enemies.findIndex(enemy => enemy.after === 'gate' && enemy.boss);
const passage = island.steps.find(step => step.id === 'gate').cost.seals;
const beacons = CHAPTERS[6].steps.filter(step => step.kind === 'beacon');

export function canRepayLoan(state) {
  return state.stage === 3 && state.debt > 0 && state.loan > 0 && state.actions.includes('gate')
    && state.defeated.includes(vampire) && state.seals >= state.debt;
}

// A legacy save can already have more lit flames than pickups. Keep the lit
// flames and credit the missing pickups to those first. Any pickup order works.
export function litBeacons(state) {
  if (state.stage !== 6) return 0;
  let lit = 0;
  for (const step of beacons) if (state.actions.includes(step.id)) lit++;
  return lit;
}
export function dawnAvailable(state) {
  return state.stage === 6 ? Math.max(0, state.collected.length - litBeacons(state)) : 0;
}

function reservesOf(stage) {
  const sell = CHAPTERS[stage]?.steps?.find(step => step.reserves);
  return { ...(sell?.reserves ?? DEFAULT_POOL) };
}

export function createStoryProgress() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage off */ }
  let state = saved && Number.isInteger(saved.stage) && saved.stage >= 0 ? saved : null;
  let savedAt = 0;

  // Keep the furthest earned light within a chapter, even if a failed trial resets its puzzle.
  function save() {
    const chapter = CHAPTERS[state.stage];
    if (chapter) {
      const possible = (chapter.steps?.length ?? 0) + (chapter.relics?.length ?? 0) + 1;
      const solved = state.actions.length + state.collected.length;
      const high = Number.isFinite(state.sunrise) ? state.sunrise : 0;
      state.sunrise = Math.min(.95, Math.max(high, solved / possible));
    }
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage off */ }
  }

  function sync(stage) {
    if (!state || state.stage !== stage) {
      const carry = state && state.stage < stage ? state : {};
      state = { stage, shards: natural(carry.shards), seals: natural(carry.seals), collateral: 0, debt: 0, loan: 0, loanTotal: 0, choice: null, actions: [], collected: [], defeated: [], pool: reservesOf(stage) };
    }
    for (const key of ['shards', 'seals', 'collateral', 'debt']) state[key] = natural(state[key]);
    for (const key of ['actions', 'collected', 'defeated']) if (!Array.isArray(state[key])) state[key] = [];
    for (const [key,limit] of [['echo',2],['low',5],['high',5]]) state[key]=Math.min(limit,natural(state[key]));
    if (!state.pool || !Number.isFinite(state.pool.shards) || !Number.isFinite(state.pool.seals)) state.pool = reservesOf(stage);
    if (!Number.isFinite(state.loan) || state.loan < 0 || !state.debt) state.loan = 0;
    if (!Number.isFinite(state.loanTotal)) state.loanTotal = state.loan;
    if (stage === 3) {
      // The skiff uses the entire fare. Older saves could retain multiples
      // of three after a timeout. Reconcile only that identifiable surplus.
      const credit = state.debt && !done('gate') ? passage : 0;
      if (state.gateCredit == null && (state.sunrise > 0 || state.actions.length)) {
        const loot = state.defeated.includes(vampire) ? island.enemies[vampire].drops.seals : 0;
        const expected = credit + Math.max(0, loot - (done('repay') ? passage : 0));
        if (state.seals > expected && (state.seals - expected) % passage === 0) state.seals = expected;
      }
      state.gateCredit = credit;
      state.seals = Math.max(state.seals, credit);
    }
    if (stage === 6) state.shards = Math.max(state.shards, dawnAvailable(state));
    if (state.choice !== 'long' && state.choice !== 'short') state.choice = null;
    save();
  }

  const done = id => state.actions.includes(id);
  const next = () => CHAPTERS[state.stage]?.steps?.find(step => !done(step.id));
  /** Moon seals one more shard fetches at the pool now: the constant product, rounded. */
  const quote = () => Math.round(state.pool.seals / (state.pool.shards + 1));
  /** The open bet, if any: its side and stake. */
  const position = () => state.choice && state.collateral > 0 && !done('cashout') ? { side: state.choice, stake: state.collateral } : null;

  function undo(ids) { state.actions = state.actions.filter(id => !ids.includes(id)); }

  return {
    sync, next, done, quote, position,
    dawnAvailable: () => dawnAvailable(state),
    canRepay: () => canRepayLoan(state),
    tune(change) { Object.assign(state, change); save(); },
    get state() { return state; },
    collected: index => state.collected.includes(index),
    defeated: index => state.defeated.includes(index),
    collect(index) {
      if (state.collected.includes(index)) return false;
      state.collected.push(index);
      state.shards++;
      save();
      return true;
    },
    /** A monster falls: it is remembered, and what it carried goes into the pack. Returns what was gained. */
    defeat(index, drops = {}) {
      if (state.defeated.includes(index)) return {};
      state.defeated.push(index);
      for (const [item, amount] of Object.entries(drops)) state[item] += amount;
      save();
      return drops;
    },
    /** Tries a step (with `option` for a choice). Returns an error to show, or null when it happened. */
    apply(step, clear, option) {
      if (step !== next()) return 'Follow the lit marker to your next task.';
      if (step.kind === 'beacon' && !dawnAvailable(state)) return 'This flame needs a dawn shard.';
      if (step.id === 'repay' && !canRepayLoan(state)) return 'Recover the stolen seals from the Vampire first.';
      if (step.clear && !clear) return 'Defeat the monsters guarding this first.';
      if (step.kind === 'choice' && !option) return 'Pick a side at one of the two altars.';
      if (step.repeat && !state.shards) return 'You have no shards to sell. Defeat monsters to collect more.';
      for (const [item, amount] of Object.entries(step.cost ?? {})) {
        if (state[item] < amount) return `You need ${amount} ${item === 'seals' ? 'moon seals' : 'shards'}. You have ${state[item]}.`;
      }
      if (state.collateral + (step.collateral ?? 0) < 0 || state.debt + (step.debt ?? 0) < 0) return 'Settle the position first.';
      if (step.repeat) {
        const proceeds = quote();
        state.shards -= 1;
        state.seals += proceeds;
        state.pool.shards += 1;
        state.pool.seals -= proceeds;
        if (Object.entries(step.until).every(([item, amount]) => state[item] >= amount)) state.actions.push(step.id);
        save();
        return null;
      }
      for (const [item, amount] of Object.entries(step.cost ?? {})) state[item] -= amount;
      // Renewing the same passage after a timeout reopens the debt only.
      // The gate has already received its seals and stays open.
      if (step.id === 'borrow') {
        state.gateCredit = done('gate') ? 0 : step.gain.seals;
        state.seals += state.gateCredit;
      } else {
        for (const [item, amount] of Object.entries(step.gain ?? {})) state[item] += amount;
      }
      if (step.id === 'gate') state.gateCredit = 0;
      state.collateral += step.collateral ?? 0;
      state.debt += step.debt ?? 0;
      if (step.timer) state.loan = state.loanTotal = step.timer;
      if (!state.debt) state.loan = 0;
      if (option) state.choice = option.id;
      state.actions.push(step.id);
      save();
      return null;
    },
    /** Runs the tide clock of an open loan. True when it has just run out. */
    tick(dt) {
      if (!state.debt) return false;
      // Older builds saved once at zero and again after liquidation. A save
      // between the two must still resolve the expired pledge on the next tick.
      if (!state.loan) return true;
      state.loan = Math.max(0, state.loan - dt);
      if ((savedAt += dt) > 1 && state.loan) { savedAt = 0; save(); }
      return state.loan === 0;
    },
    /** The clock ran out: the Collector takes the collateral, the debt is gone, and the farm's monsters come back so
     *  shards can be earned again. Rites already done that do not hang on the loan (the gate) stay done. */
    liquidateLoan(farm) {
      const lost = state.collateral;
      state.seals = Math.max(0, state.seals - state.gateCredit);
      state.gateCredit = 0;
      state.collateral = state.debt = state.loan = 0;
      undo(['pledge', 'borrow', 'repay', 'withdraw']);
      state.defeated = state.defeated.filter(index => !farm.includes(index));
      save();
      return lost;
    },
    /** Health fell under the line with a bet open: the stake is gone and the side can be chosen again. The trial's
     *  monsters come back. Never leaves the wanderer unable to stake again. */
    liquidatePosition(trial, minimum) {
      const lost = state.collateral;
      state.collateral = 0;
      state.choice = null;
      undo(['choose']);
      state.defeated = state.defeated.filter(index => !trial.includes(index));
      const gift = Math.max(0, minimum - state.shards);
      state.shards += gift;
      save();
      return { lost, gift };
    },
    reset(stage) { state = null; sync(stage); },
  };
}
