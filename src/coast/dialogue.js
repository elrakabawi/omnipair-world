import { canRepayLoan, dawnAvailable } from './story-progress.js'

// Each id also serves as the recording's file stem. The six recorded lines
// must match their existing clips verbatim, including the two optional hints.
const shore = 'Shore Enchanter'
const trade = 'Exchange Angel'
const anchor = 'Anchor Angel'
const ember = 'Ember Enchanter'
const fork = 'Leverage Angel'
const dusk = 'Dusk Angel'

export const lines = [
  ['post', shore, 'I kept Vitalik’s post from 2016. The Hollow tore it in three. Find the pieces by the cliff.'],
  ['formula', shore, 'There’s the last piece! Could a formula run a market?'],

  ['amber', shore, 'The pool remembers a tune. I’m missing a few notes.'],
  ['moon', shore, 'One more. I’ll hum along.'],
  ['pool', shore, 'Hear that? Both bowls are singing!'],

  ['fare', trade, 'My skiff costs six seals. Sell me shards from the creatures here.'],
  ['price', trade, 'One seal a shard now. You’re cleaning me out!'],
  ['skiff', trade, 'Six! Race you to the skiff.'],
  ['isle', trade, 'All aboard! Mind the paint. It’s still wet.'],

  ['pledge', anchor, 'The Vampire took our seals. Leave three shards at the anchor and I’ll lend you mine.'],
  ['borrow', anchor, 'Two minutes from the moment you borrow. Ready?'],
  ['gate', anchor, 'East gate. Hear him counting my seals?'],
  ['vampire', anchor, 'There he is! Get my crew’s wages back.'],
  ['repay', anchor, 'That’s the lot! Three to the font, quick.'],
  ['withdraw', anchor, 'My crew gets paid. You get your shards back at the anchor.'],
  ['north', anchor, 'Farm’s safe. Take the skiff north. I’ll mind the tide.'],
  ['tide', anchor, 'The tide took your pledge. Let’s try again.'],

  ['lower', ember, 'Let’s give that current some depth. Feed a shard to the lower brazier.'],
  ['upper', ember, 'A narrow channel makes a fierce current.'],
  ['range', ember, 'There! Enough heat to forge your staff.'],

  ['fork', fork, 'Stake two shards. Sun goes long on a rise. Moon goes short on a fall.'],
  ['long', fork, 'North, up the steps. Big fellow. Bigger swing.'],
  ['short', fork, 'East, into the hollow. Try counting them now!'],
  ['close', fork, 'You win! Collect at your altar.'],
  ['loss', fork, 'There goes your stake. The rest of your pack’s safe.'],
  ['map', fork, 'Five seals for the map. I’ll let you keep the change.'],
  ['return', fork, 'Bring the map back to me. I know the last turn.'],

  ['swap', dusk, 'Remember those two bowls? Gather the dawn shards. Light the exchange flame first.'],
  ['lend', dusk, 'See that light flowing in? Follow it out the other side.'],
  ['warden', dusk, 'Mind the Warden’s waves!'],
  ['beacon', dusk, 'The road is clear. One last spark.'],
  ['memory', dusk, 'Come stand beside me, Wanderer.'],
  ['dusk', dusk, 'One pool for trade and borrowing. You’ve brought the coast together.'],
].map(([id, speaker, text]) => ({ id, speaker, text }))

const recordings = new Map(lines.map(line => [line.id, line]))
const steps = new Map(Object.entries({
  'reserve-amber': 'amber', 'reserve-moon': 'moon',
  skiff: 'skiff', gate: 'gate', withdraw: 'withdraw', map: 'map',
  'beacon-loan': 'lend',
}))

// Both clips explain an old first step. Only play on an explicit request
// while that step is still relevant. Stop as soon as the player acts.
export function hintCue(state, id) {
  const m = state?.mission
  if (id === 'lower' && m?.next === 'lower-range' && !m.low && !m.high) return recordings.get(id)
  if (id === 'swap' && m?.next === 'beacon-swap') return recordings.get(id)
  return null
}

function select({ mission: m, remainingEnemies, relicCount }) {
  if (m.stage === 7) return 'dusk'
  if (!m.next) {
    if (m.stage === 0) return relicCount ? 'post' : 'formula'
    if (m.stage === 6 && relicCount) return null // grandfathered flames, pickups still out
    return ({ 1: 'pool', 4: 'range', 5: 'return', 6: 'memory' })[m.stage]
  }
  switch (m.next) {
    case 'sell':
      if (!m.seals) return 'fare'
      // The first two quotes round to the same amount.
      return m.shards && Math.round(m.pool.seals / (m.pool.shards + 1)) === 1 ? 'price' : null
    case 'sail': return remainingEnemies ? null : m.stage === 2 ? 'isle' : 'north'
    case 'pledge': return m.sunrise > 0 ? 'tide' : 'pledge'
    case 'borrow': return m.actions.includes('gate') ? null : 'borrow'
    case 'repay': return canRepayLoan(m) ? 'repay' : 'vampire'
    case 'lower-range':
    case 'upper-range': return m.low || m.high || m.next === 'upper-range' ? 'upper' : null
    case 'choose': return m.sunrise > 0 ? 'loss' : 'fork'
    case 'cashout': return remainingEnemies ? m.choice : 'close'
    case 'beacon-dusk': return remainingEnemies ? 'warden' : dawnAvailable(m) ? 'beacon' : null
    default: return steps.get(m.next)
  }
}

export function cue(state) {
  return state?.mission ? recordings.get(select(state)) ?? null : null
}
