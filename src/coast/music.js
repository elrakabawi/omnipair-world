import { coastline } from './coastal-audio.js';
import { shoreScore } from './shore-score.js';
import { hall, orchestra } from './shore-instruments.js';
import { foley } from './shore-foley.js';

// Shared with the isolated OfflineAudioContext review. No other device,
// recording permissions, or network access is required for this graph.
export function shoreMix(context, ducked = false) {
  const bus = (level = 1) => {
    const gain = context.createGain();
    gain.gain.value = level;
    return gain;
  };
  const master = bus(0);
  master.connect(context.destination);
  const effects = bus(0);
  effects.connect(master);
  const contact = foley(context, effects);
  const ambience = bus(0);
  ambience.connect(master);
  const surf = coastline(context, ambience, effects);
  const score = bus(ducked ? 0.35 : 1.18);
  const musicLevel = bus(0);
  const soft = context.createBiquadFilter();
  soft.frequency.value = 3250;
  soft.Q.value = 0.49;
  score.connect(soft).connect(musicLevel).connect(master);
  soft.connect(hall(context)).connect(musicLevel);
  const cue = shoreScore(context, orchestra(context, score));
  return { master, effects, ambience, score, musicLevel, cue, contact, surf };
}

export function createMusic() {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return null;

  // Open the output device while the world loads. No node is connected,
  // started or audible until a user gesture. A browser requiring creation
  // inside that gesture falls through to the ordinary unlock path.
  let prepared;
  try { prepared=new Audio(); if(prepared.state==='running')prepared.suspend().catch(()=>{}); } catch {}
  let context, master, effects, ambience, score, musicLevel, cue, contact, surf, suspendTimer;
  let ducked = false, active = false, progress = 0, combat = 0;
  let volume = 0.35, environment = 0.45, fx = 0.60, distance = 9;
  const fraction = v => Number.isFinite(v) ? Math.min(1, Math.max(0, v / 100)) : 0;

  function sync() {
    if (!context) return;
    clearTimeout(suspendTimer);
    const now = context.currentTime;
    master.gain.setTargetAtTime(active ? 1 : 0, now, active ? 0.16 : 0.035);
    if (active) {
      if (context.state !== 'running') context.resume().catch(() => {});
    } else {
      suspendTimer = setTimeout(() => {
        context.suspend().then(() => { if (active) sync(); }).catch(() => {});
      }, 235);
    }
  }

  function levels() {
    if (!context) return;
    const t = context.currentTime;
    musicLevel.gain.setTargetAtTime(volume, t, 0.025);
    effects.gain.setTargetAtTime(fx ** 1.4, t, 0.025);
    // Opt-in hints can start over full surf. Make room for the first word.
    ambience.gain.setTargetAtTime(environment * (ducked ? 0.4 : 1), t, ducked ? 0.075 : 0.32);
  }

  function unlock() {
    if (!active) return;
    if (!context) {
      context=prepared || new Audio();prepared=null;
      ({ master, effects, ambience, score, musicLevel, cue, contact, surf } = shoreMix(context, ducked));
      surf.setDistance(distance);
      levels();
      sync();
    } else if (context.state !== 'running') sync();
  }
  addEventListener('pointerdown', unlock, true);
  addEventListener('click', unlock, true);
  addEventListener('keydown', unlock, true);

  return {
    unlock,
    effect(name) {
      if (!active || context?.state !== 'running') return;
      if (volume > 0) cue(name, progress, combat, ducked);
      if (fx && !surf.touch(name, progress)) contact(name);
    },
    duck(on) {
      ducked = on;
      if (context) score.gain.setTargetAtTime(on ? 0.35 : 1.18, context.currentTime, on ? 0.06 : 0.3);
      levels();
    },
    setCombat(level) { combat = level; },
    setActive(on) { active = on; sync(); },
    setVolume(value) {
      volume = fraction(value);
      if (!volume) cue?.silence();
      levels();
    },
    setAmbience(value) { environment = fraction(value); levels(); },
    setEffects(value) { fx = fraction(value); levels(); },
    setProgress(found) {
      if (found < progress) cue?.reset();
      progress = found;
    },
    setCoast(metres) { distance = metres; surf?.setDistance(distance); },
  };
}
