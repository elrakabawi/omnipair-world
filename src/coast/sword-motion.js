// Each keyframe offsets the grip and blade from the ready pose: time, x, y, z, yaw, pitch, roll.
const READY = [0, 0, 0, 0, 0, 0, 0];

export const SWORD_SWINGS = [
  {
    name: 'Forehand', side: 1, contact: 0.19, recovery: 0.58, drive: 4.1,
    poses: [
      READY,
      [0.11, 0.21, 0.16, -0.23, -0.72, -0.29, 0.91],
      [0.19, -0.04, 0.06, 0.39, 0.15, 0.64, -0.88],
      [0.34, -0.49, -0.09, 0.19, 1.01, 0.60, -1.54],
      [0.58, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    name: 'Backhand', side: -1, contact: 0.20, recovery: 0.58, drive: 3.8,
    poses: [
      READY,
      [0.12, -0.43, 0.18, 0.13, 0.96, -0.20, -0.98],
      [0.20, 0.07, -0.03, 0.38, 0.20, 0.86, 0.70],
      [0.36, 0.20, 0.19, 0.01, -1.16, -0.04, 1.04],
      [0.58, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    name: 'Overhead', side: 0, contact: 0.24, recovery: 0.65, drive: 4.4,
    poses: [
      READY,
      [0.15, -0.09, 0.59, 0.07, 0, -1.22, -0.14],
      [0.24, -0.15, 0.25, 0.43, 0, 1.13, -0.17],
      [0.36, -0.13, -0.24, 0.48, 0, 2.09, -0.24],
      [0.65, 0, 0, 0, 0, 0, 0],
    ],
  },
];

export function swordPose(swing, elapsed, out) {
  const { poses } = swing;
  let index = 0;
  while (index < poses.length - 2 && elapsed > poses[index + 1][0]) index++;
  const from = poses[index], to = poses[index + 1];
  const t = Math.max(0, Math.min(1, (elapsed - from[0]) / (to[0] - from[0])));
  const eased = index === 1 ? t * t : t * t * (3 - 2 * t);
  for (let i = 0; i < out.length; i++) out[i] = from[i + 1] + (to[i + 1] - from[i + 1]) * eased;
}
