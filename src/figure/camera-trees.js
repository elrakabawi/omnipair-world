// These are the exact same axis-aligned boxes placed into the physics world.
// The camera alone can look through their paint. Keep body, foot, and combat
// queries intact, and ask for the next solid if something lies past a trunk.
const trunks = []
export function cameraTrunk(box) {
  trunks.push(box)
  return box
}

export function cameraHit(cast, origin, dir, limit, resume) {
  let hit = cast(origin, dir, limit)
  if (hit == null) return null
  const eps = .002
  // Almost every frame misses. Only search the handful of trees on a hit.
  // Also cover an origin inside a trunk (Rapier reports distance zero).
  for (let i = 0; i < trunks.length; i++) {
    const x = origin.x + dir.x * hit, y = origin.y + dir.y * hit, z = origin.z + dir.z * hit
    let advance = 0
    for (const b of trunks) {
      if (Math.abs(x - b.x) > b.hx + eps || Math.abs(z - b.z) > b.hz + eps || Math.abs(y - b.y) > b.hy + eps) continue
      const exit = Math.min(
        dir.x ? (b.x - x + Math.sign(dir.x) * b.hx) / dir.x : Infinity,
        dir.y ? (b.y - y + Math.sign(dir.y) * b.hy) / dir.y : Infinity,
        dir.z ? (b.z - z + Math.sign(dir.z) * b.hz) / dir.z : Infinity
      )
      advance = Math.max(advance, exit + eps)
    }
    if (advance <= 0) return hit
    const start = hit + advance
    if (start >= limit) return null
    resume.copy(origin).addScaledVector(dir, start)
    const next = cast(resume, dir, limit - start)
    if (next == null) return null
    hit = start + next
  }
  return hit
}
