// Attack selection is committed at wind-up, so a health threshold never changes an attack in flight.
export const WARDEN_HP = 12;
const SWEEP = { name: 'Iron Sweep', kind: 'melee', reach: 3.65, radius: 3.85, windup: 0.84, rest: 1.18, damage: 25 };
const SLAM = { name: 'Rift Slam', kind: 'targeted', reach: 9.4, radius: 3.05, windup: 0.91, rest: 1.12, damage: 29 };
const WAVE = { name: 'Hollow Tide', kind: 'wave', reach: 9.5, radius: 10.6, windup: 1.05, rest: 1.55, damage: 34 };
const PATTERNS = [[SWEEP], [SLAM, SWEEP], [WAVE, SWEEP, SLAM]];

export function wardenPhase(hp) {
  return hp <= WARDEN_HP / 3 ? 3 : hp <= WARDEN_HP * 2 / 3 ? 2 : 1;
}

export function wardenMove(hp, index) {
  const pattern = PATTERNS[wardenPhase(hp) - 1];
  return pattern[index % pattern.length];
}
