const SAVE_KEY = 'omnipair-world.gear.v1';
const COSTS = [2, 4];
const KINDS = ['sword', 'shield'];

export function createGearProgress(storage = () => localStorage) {
  let saved;
  try { saved = JSON.parse(storage().getItem(SAVE_KEY)); } catch { /* storage off */ }
  const natural = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const ranks = Object.fromEntries(KINDS.map((kind) => [kind, Math.min(COSTS.length, natural(saved?.ranks?.[kind]))]));
  const claimed = new Set(Array.isArray(saved?.claimed) ? saved.claimed.filter((id) => typeof id === 'string') : []);
  let embers = natural(saved?.embers);

  function save() {
    try { storage().setItem(SAVE_KEY, JSON.stringify({ embers, ranks, claimed: [...claimed] })); } catch { /* storage off */ }
  }

  return {
    get embers() { return embers; },
    rank: (kind) => ranks[kind],
    cost: (kind) => COSTS[ranks[kind]],
    hasClaimed: (id) => claimed.has(id),
    claim(id, amount) {
      if (claimed.has(id)) return 0;
      claimed.add(id);
      embers += amount;
      save();
      return amount;
    },
    upgrade(kind) {
      const cost = COSTS[ranks[kind]];
      if (!cost || embers < cost) return false;
      embers -= cost;
      ranks[kind]++;
      save();
      return true;
    },
    reset() {
      ranks.sword = ranks.shield = embers = 0;
      claimed.clear();
      save();
    },
  };
}
