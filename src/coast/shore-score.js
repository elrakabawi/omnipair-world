import { eventScore } from './coastal-audio.js';

// A Thread of Sunlight • 6/8. Each line is a pair of measures.
// Voicings from bass through harp. Melody pairs are eighth-note offset and MIDI pitch.
// A negative pitch releases the soloist for a breath.
const harmony = {
  d: [38,45,53,60,64,69], b: [34,41,50,57,65,69],
  g: [31,43,53,58,62,69], c: [36,43,52,55,62,67],
  f: [29,41,48,57,64,69], a: [33,45,52,55,62,69],
  F: [33,41,48,57,60,67], C: [40,48,55,60,62,67],
  B: [38,46,53,57,62,70], G: [31,43,50,59,64,67],
  D: [41,45,50,57,64,69], A: [33,45,52,55,61,69],
  e: [40,47,55,59,62,67], s: [36,43,53,58,62,67],
};
const lines = [
  // The blue cloak. Rising fourth, sighing second, a leap into the sixth.
  ['db', 1,69, 2,72, 3,74, 5,76, 6,77, 9,76, 10,74],
  ['Fc', 0,72, 3,69, 5,67, 6,67, 9,-1, 11,65],
  ['gb', 0,69, 2,70, 3,74, 5,77, 6,81, 9,79, 10,77],
  ['ad', 0,76, 3,72, 5,76, 6,74, 10,-1],
  // Answer over a descending bass.
  ['fC', 0,81, 2,79, 3,77, 4,76, 5,77, 6,79, 9,72],
  ['dF', 0,74, 3,69, 5,72, 6,72, 10,-1],
  ['bg', 0,65, 1,69, 2,72, 3,74, 6,70, 8,69, 9,67],
  ['sa', 0,62, 3,65, 5,67, 6,69, 9,-1],
  // The ferry. A lower solo string takes up the theme.
  ['dG', 0,62, 3,69, 4.5,67, 5,65, 6,64, 9,59, 11,62],
  ['Ce', 0,60, 3,67, 6,66, 8,67, 9,71],
  ['DB', 0,69, 3,65, 5,64, 6,62, 9,60],
  ['ga', 0,58, 2,60, 3,62, 6,64, 9,-1],
  ['bg', 1,62, 2,65, 3,69, 5,72, 6,70, 9,69, 11,67],
  ['Dc', 0,69, 3,72, 6,76, 9,74, 10,72],
  ['ga', 0,70, 3,67, 5,70, 6,69, 9,64],
  ['AA', 0,61, 3,64, 6,69, 8,-1, 10,69, 11,72],
  // The sun breaks through. High strings and a moving inner horn line.
  ['db', 0,74, 2,76, 3,77, 5,81, 6,84, 9,81, 11,79],
  ['fc', 0,77, 3,76, 4,77, 5,79, 6,79, 10,72, 11,76],
  ['bg', 0,77, 2,79, 3,81, 6,82, 8,81, 9,79, 10,77],
  ['da', 0,76, 3,74, 6,69, 9,-1],
  // Sunlit shallows, thinning to harmonics.
  ['bF', 0,74, 3,69, 5,70, 6,72, 9,65],
  ['gc', 0,67, 2,69, 3,70, 6,67, 9,64, 11,65],
  ['bd', 0,62, 4,-1, 7,69, 8,72, 9,74],
  ['ga', 0,69, 3,67, 6,64, 9,-1],
];

const parts = lines.flatMap(([keys, ...phrase]) => [...keys].map((key, half) => {
  const notes = [];
  for (let i = 0; i < phrase.length; i += 2) {
    const start = phrase[i] - half * 6;
    if (start >= 0 && start < 6 && phrase[i+1] > 0) {
      notes.push([start, phrase[i+1], (phrase[i+2] ?? 12) - phrase[i]]);
    }
  }
  return { chord: harmony[key], notes };
}));
const harp = [[0,2,3,5,4], [1,3,4,5], [0,2,4,3,5,4], [1,2,3,4], [0,3,4,5,3], [2,3,5,4]];
const swells = [0.8,0.95,0.68,0.83,1.06,0.59];
const tempos = [58,62,55,60,65,54];
const answer = [53,57,60,55,62,58,57,52];

// Called on the audio clock. Threat layers can enter and leave on any eighth.
export function conduct(band, bar, step, time, stage, danger) {
  const index = bar % parts.length;
  const variation = Math.floor(bar / parts.length) % 3;
  const section = index >> 3;
  const { chord, notes } = parts[index];
  const eighth = 20 / tempos[section] * (index % 8 === 7 && step >= 3 ? 1.09 : 1);
  const level = swells[section] * (1 - danger * 0.09);
  const [bass, low, middle, alto, high] = chord;
  const { bow, pluck, sing, strike, drum } = band;
  if (!step) {
    const span = 6 * eighth;
    bow(bass + 12, time, span, level * 0.064, -0.08);
    if (section !== 5 || index < 46) {
      bow(middle, time + 0.045, span, level * 0.041, 0.44);
      bow(alto, time + 0.09, span, level * 0.04, -0.5);
    }
    if (stage === 3 || section === 4 || variation === 2) {
      bow(high, time + 0.14, span, level * 0.032, 0.21);
    }
    if (section === 4) sing('horn', answer[index % 8], time, span, 0.061, 0.36);
    if (section === 4 || stage === 2 || danger) strike(bass, time, 0.102, 0);
    if (index % 8 === 0 || (stage === 3 && index % 2 === 0)) {
      pluck(high + 12, time + 0.015, 0.04, 0.58, true);
    }
  }
  for (const [at, pitch, length] of notes) {
    if (Math.floor(at) !== step) continue;
    const solo = section === 2 || variation === 1 && section === 0 ? 'cello'
      : section === 4 || section === 3 && variation === 2 ? 'violin' : 'flute';
    const onset = time + (at - step) * eighth + Math.random() * 0.021;
    const intensity = (length >= 2 ? 0.113 : 0.084) * (0.52 + level * 0.55);
    sing(solo, pitch, onset, length * eighth, intensity, -0.14);
    if (section === 4 || stage === 3 && length > 2) {
      sing('flute', pitch - 12, onset + 0.036, length * eighth, intensity * 0.43, 0.33);
    }
    if (section === 5 || variation === 1 && length >= 3) pluck(pitch, onset, 0.045, 0.38, true);
  }
  const pattern = harp[(index + variation * 2) % harp.length];
  const string = pattern[step];
  if (string !== undefined && (section !== 5 || step % 2 === 0)) {
    pluck(chord[string] + (string < 2 ? 12 : 0), time + Math.random() * 0.016,
      level * (step % 3 ? 0.063 : 0.093), -0.45 + string * 0.17);
  }
  if (stage === 1 && step === 4) pluck(high + 12, time, 0.03, 0.54, true);
  if (danger || stage === 2 || section === 4) {
    const accent = step % 3 === 0;
    if (accent || danger >= 2 || step === 5) {
      drum(time, accent ? 0.16 : 0.073, step === 0, danger);
      if (danger) strike([bass,low,middle,bass,low,alto][step], time + 0.019, accent ? 0.15 : 0.09, -0.25, true);
      if (danger === 3 && !accent) drum(time + eighth * 0.5, 0.055, false, danger);
    }
  }
  return eighth;
}

// The active game plays finite cues, never a running sequencer. Keep the bar
// score above for the standalone conductor. Reuse the story's sparse first
// statements in coastal-audio.js and answer them only on a real scene change.
export function shoreScore(ctx, band) {
  let entered = false, ended = false, won = -Infinity;
  const story = eventScore(ctx, { ...band, begin() { entered = true; band.begin(); } });
  const { wire, skin, bow, cantabile } = band;

  // The fourth from the first bowls rises into the sixth at the stern.
  // On the way home she turns the phrase around. Never queue a late reply on
  // another scene: these voices share the original cue's release envelope.
  function voyage(t, outward) {
    if (outward) {
      wire(57,t+.72,.039,-.41);
      wire(62,t+1.31,.048,.19);
      cantabile(t+2.29, [[0,57],[.52,62,.9],[1.12,64,.76],[1.45,66,1],[2.27,64,.72],[3.24]], .068,-.21);
      bow(47,t+3.23,1.81,.048,.19);
      wire(69,t+3.78,.057,.37);
      wire(62,t+4.72,.041,-.36);
    } else {
      wire(50,t+.16,.052,-.34);
      wire(62,t+1.87,.041,.28);
      cantabile(t+2.47, [[0,54],[.46,57,.81],[.92,59,1],[1.77,57,.73],[2.13,50,.86],[3.06]], .066,.18);
      bow(38,t+3.41,1.54,.045,-.26);
      wire(66,t+3.47,.047,-.32);
      wire(64,t+4.52,.038,.24);
      wire(62,t+4.98,.032,.12);
    }
  }

  function cue(name, progress, combat, speaking) {
    if (ended) return;
    const now = ctx.currentTime;
    const t = now+.035;
    if (name === 'victory') {
      if (now-won < 2) return;
      won = now;
      band.begin();
      if (speaking) return;
      // Do not drown the contact. The shell comes apart first. The final
      // question remains open at the island, and resolves behind the Warden.
      const dusk = progress === 6;
      skin(dusk ? 38 : 43,t+.205,.106,-.09);
      bow(dusk ? 38 : 43,t+.22,1.89,.073,-.23);
      wire(dusk ? 57 : 55,t+.41,.086,-.3);
      wire(dusk ? 62 : 59,t+.53,.071,.05);
      wire(dusk ? 69 : 62,t+.83,.084,.36);
      if (dusk) {
        cantabile(t+.57,[[0,50],[.53,57,.84],[1.01,54,.72],[2.19]],.073,.1);
        wire(66,t+1.62,.045,-.34);
      }
      return;
    }
    // A lone wisp or the final strike can send a contact in the same tick.
    if (now-won < 2.3 && ['steel','hit','parry','riposte','hurt'].includes(name)) return;
    entered = false;
    story(name,progress,combat,speaking);
    if (name === 'finale') ended = true;
    if (!entered || speaking) return;
    if (name === 'complete') {
      if (progress === 3 || progress === 4) voyage(t,progress===3);
      if (progress === 5) {
        wire(62,t+1.23,.047,-.37);
        wire(74,t+1.71,.037,.34);
      }
      if (progress === 6) {
        wire(66,t+.63,.042,-.27);
        wire(64,t+1.47,.051,.27);
        wire(59,t+1.95,.039,-.18);
      }
    } else if (name === 'windup') {
      skin(45,t+.084,.089,.13);
      skin(50,t+.456,.051,-.17,.42);
    } else if (name === 'rift') {
      skin(38,t+.118,.097,-.16);
      skin(45,t+.424,.066,.14,.51);
      skin(50,t+.721,.043,.23,.43);
    } else if (name === 'tide') {
      skin(38,t+.17,.079,-.18,.84);
      wire(57,t+.91,.052,.32);
      wire(53,t+1.48,.036,-.28);
    } else if (name === 'finale') {
      // Let the brim fall first. As the pipe runs off, the second line
      // remembers the crossing, with the final E coming home to D.
      wire(69,t+1.24,.039,.37);
      cantabile(t+2.97,[[0,54],[.57,57,.95],[1.24,52,.78],[1.75,50,.88],[3.28]],.078,-.15);
      bow(45,t+3.65,1.75,.036,-.21);
      wire(69,t+4.18,.045,.34);
      wire(62,t+5.44,.042,-.41);
    }
  }
  // Muting during a crossing or fight should not make a repeated action
  // restart the phrase. Only a new run resets the story's memory.
  cue.silence = () => band.release();
  cue.reset = () => { story.reset(); ended = false; won = -Infinity; };
  return cue;
}
