const hz = n => 440 * 2 ** ((n - 69) / 12);
const random = () => Math.random() * 2 - 1;

export function hall(ctx) {
  // Fade the last -45 dB of the diffuse tail into silence. A shorter
  // impulse saves work at tap-to-enter and in the mobile convolution.
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.74), ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = impulse.getChannelData(side);
    let soft = 0, power = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate - 0.038;
      if (t < 0) continue;
      soft += (random() - soft) * (0.52 / (1 + t * 3));
      data[i] = soft * Math.min(t * 26, 1, Math.max(0, (2.70-t)*9)) * Math.exp(-1.92 * t);
      power += data[i] * data[i];
    }
    for (const delay of [0.023,0.043,0.069,0.101]) {
      const i = Math.floor((delay + 0.007 * random()) * ctx.sampleRate);
      power -= data[i] * data[i];
      data[i] += 3 * random();
      power += data[i] * data[i];
    }
    const scale = 0.33 / Math.sqrt(power);
    for (let i = 0; i < data.length; i++) data[i] *= scale;
  }
  const convolver = ctx.createConvolver();
  convolver.normalize = false;
  convolver.buffer = impulse;
  return convolver;
}

// The orchestra only plays on events. Each phrase has its own fader so a new
// scene can interrupt even the notes that haven't started yet.
export function orchestra(ctx, score) {
  const wave = partials => ctx.createPeriodicWave(new Float32Array(partials.length + 1),
    Float32Array.from([0, ...partials]));
  const felt = wave([1, .54, .23, .08, .12, .032, .03, .018, .024, .008]);
  const cello = wave([.83, 1, .5, .36, .13, .23, .08, .07, .11, .06, .043, .023, .019]);
  const silk = wave([1, .47, .35, .25, .27, .12, .09, .15, .046, .076, .03, .028, .01]);
  const bass = wave([1, .53, .27, .18, .09, .052]);
  const horn = wave([.69, 1, .79, .38, .28, .13, .17, .08, .05, .034, .018]);
  const pipe = wave([1, .16, .33, .06, .095, .015, .04, .015]);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = random();
  let group;

  function release() {
    if (!group) return;
    const t = ctx.currentTime;
    group.gain.setTargetAtTime(0, t, .047);
    group.gain.setValueAtTime(0, t + .35);
    group = null;
  }
  function begin() {
    release();
    group = ctx.createGain();
    group.connect(score);
  }
  function channel(time, pan, points) {
    const env = ctx.createGain(), pos = ctx.createStereoPanner();
    pos.pan.value = pan;
    env.connect(pos).connect(group);
    env.gain.setValueAtTime(0, time);
    for (const [t, value] of points) env.gain.linearRampToValueAtTime(value, time + t);
    return env;
  }
  function color(out, freq, time, endFreq, span) {
    const f = ctx.createBiquadFilter();
    f.Q.value = .49;
    f.frequency.setValueAtTime(freq, time);
    f.frequency.exponentialRampToValueAtTime(endFreq, time + span);
    f.connect(out);
    return f;
  }
  function tone(out, voice, frequency, time, span, cents = 0, expression = 0, scoop = 0) {
    const osc = ctx.createOscillator();
    if (voice) osc.setPeriodicWave(voice);
    osc.frequency.value = frequency;
    if (expression) {
      const curve = new Float32Array(Math.ceil(span * 90) + 1);
      const speed = 4.68 + Math.random() * .58;
      for (let i = 0; i < curve.length; i++) {
        const t = span * i / (curve.length - 1);
        const depth = expression * Math.min(1, t * 2.2) * (.84 + .16 * Math.sin(3.9 * t));
        curve[i] = cents - scoop * Math.exp(-23 * t) + depth * Math.sin(6.283 * speed * t + .38 * Math.sin(7*t));
      }
      osc.detune.setValueCurveAtTime(curve, time, span);
    } else {
      osc.detune.setValueAtTime(cents + scoop, time);
      osc.detune.setTargetAtTime(cents, time, .033);
    }
    osc.connect(out);
    osc.start(time);
    osc.stop(time + span);
  }
  function grain(time, pan, duration, level, freq) {
    const env = channel(time, pan, [[.006,level],[duration * .21,level * .34],[duration,0]]);
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = color(env, freq, time, freq * .61, duration);
    filter.type = 'bandpass';
    filter.Q.value = 1.1;
    source.connect(filter);
    source.start(time, Math.random() * .3, duration);
  }

  // Two near-unisons and a stretched partial. Felt contact is short and
  // directional while the soundboard continues ringing in the hall.
  function pluck(pitch, time, level, pan, duration = 1.64) {
    const f = hz(pitch), d = duration;
    const env = channel(time, pan, [[.008,level],[.053,level*.74],[d*.18,level*.36],
      [d*.4,level*.13],[d*.72,level*.034],[d,0]]);
    const body = color(env, 4300, time, Math.max(f * 1.53, 460), d * .39);
    tone(body, felt, f, time, d, -1.9, 0, 6);
    tone(body, felt, f, time + .0013, d, 2.7, 0, 4);
    const ring = channel(time, pan, [[.004,level*.27],[.09,level*.066],[d*.47,0]]);
    tone(ring, null, f * 3.011, time, d * .47);
    grain(time, pan, .078, level * .48, 1600 + random() * 150);
  }

  function bow(pitch, time, span, level, pan) {
    // Slightly offset players with different attacks, intonation and bow noise.
    for (const side of [-1,1]) {
      const start = time + .049 * Math.random(), attack = span * (.23 + random() * .05);
      const env = channel(start, pan + side * .23, [[attack,level*.46],
        [span*.59,level*.71],[span*.84,level*.54],[span,level*.34],[span+.47,0]]);
      const body = color(env, 620, start, 1930 + random() * 340, span * .49);
      body.frequency.exponentialRampToValueAtTime(620, start + span + .32);
      tone(body, pitch < 51 ? cello : silk, hz(pitch), start, span + .47, side*(4+random()*2), 8, 13);
      grain(start + attack*.67, pan, .45, level*.078, 2200);
    }
  }

  // A low shell call and its reply on a small wooden pipe. A breath slightly
  // overblows the attack, settles, then loses pitch as the air runs out.
  function call(pitch, time, span, level, pan) {
    const high = pitch >= 60, f = hz(pitch);
    const attack = Math.min(high ? .105 : .26, span * .31);
    const env = channel(time, pan, [[attack * .38, level * .21], [attack, level * .85],
      [span * .44, level], [span * .72, level * .69], [span, 0]]);
    const tube = color(env, 490, time, high ? 2130 : 1470, attack * 1.31);
    tube.frequency.exponentialRampToValueAtTime(high ? 970 : 390, time + span);
    const body = ctx.createOscillator();
    body.setPeriodicWave(high ? pipe : horn);
    body.frequency.value = f;
    const curve = new Float32Array(Math.ceil(span * 90));
    for (let i = 0; i < curve.length; i++) {
      const u = i / (curve.length - 1), t = u * span;
      curve[i] = -(high ? 31 : 58) * Math.exp(-6 * t / attack) +
        8 * Math.sin(4.9*t) * Math.exp(-3*t) + Math.sin(30*t + .42*Math.sin(8*t)) *
        Math.min(1, t*2.4) * (high ? 7 : 4) - 25 * u**8;
    }
    body.detune.setValueCurveAtTime(curve, time, span);
    body.connect(tube);
    body.start(time);
    body.stop(time + span);
    const air = ctx.createBufferSource(), opening = color(env, f * 3.5, time, f * 1.64, span);
    opening.type = 'bandpass';
    opening.Q.value = 3.8;
    air.buffer = noise;
    air.loop = true;
    air.connect(opening);
    air.start(time, Math.random());
    air.stop(time + span);
    grain(time, pan, attack * 1.4, level * .49, high ? 2640 : 1110);
  }

  function strike(pitch, time, level, pan) {
    const env = channel(time, pan, [[.012,level],[.124,level*.61],[.36,level*.21],[.97,0]]);
    tone(color(env, 1400, time, 280, .27), bass, hz(pitch), time, .97, 0, 0, 305);
    grain(time, pan, .165, level*.32, 870);
  }
  // A string choir brushed across a wooden bridge. The upper courses settle
  // first. There is a single, slightly sharp attack and a long, darker bloom.
  function wire(pitch, time, level, pan, duration = 2.05) {
    const f = hz(pitch);
    const env = channel(time,pan,[[.006,level],[.038,level*.72],[duration*.2,level*.32],
      [duration*.48,level*.14],[duration*.81,level*.03],[duration,0]]);
    const soundboard = color(env,3160,time,Math.max(560,f*1.58),duration*.24);
    tone(soundboard,silk,f,time,duration,-2,1.9,-8);
    tone(soundboard,felt,f,time+.006,duration,3,2.3,-3);
    const chime = channel(time,pan*.67,[[.004,level*.32],[.082,level*.17],[duration*.65,0]]);
    tone(chime,null,f*2.007,time,duration*.65);
    tone(chime,null,f*3.029,time+.002,duration*.42);
    grain(time,pan,.074,level*.56,2480);
  }

  // Played skin with a moving centre and the short, inharmonic response of
  // the rim. The second mode carries this to small speakers at low levels.
  function skin(pitch, time, level, pan, duration = .72) {
    const f = hz(pitch);
    const env = channel(time,pan,[[.006,level],[.044,level*.68],[duration*.34,level*.17],[duration,0]]);
    tone(color(env,1120,time,196,.115),bass,f,time,duration,0,0,479);
    const rim = channel(time,pan,[[.004,level*.27],[.061,level*.12],[duration*.54,0]]);
    tone(rim,null,f*2.23,time,duration*.54,0,0,149);
    tone(rim,null,f*3.47,time,duration*.38,0,0,68);
    grain(time,pan,.15,level*.73,1430);
  }

  // A short cello phrase on one bow. Neighbouring pitches meet on a slide
  // lasting a fraction of the beat. The player releases pressure between
  // notes, rather than restarting the oscillator at every change.
  function cantabile(time, notes, level, pan) {
    const span = notes.at(-1)[0];
    const env = channel(time,pan,[[.052,level*.28],[.174,level*.79]]);
    const body = color(env,650,time,1750,.33);
    const bow = ctx.createOscillator();
    bow.setPeriodicWave(cello);
    bow.frequency.setValueAtTime(hz(notes[0][1]),time);
    const curve = new Float32Array(Math.ceil(span*90)+1);
    for (let i=0; i<curve.length; i++) {
      const t = span*i/(curve.length-1);
      curve[i] = (-21*Math.exp(-32*t) + 10*Math.sin(30.6*t+.36*Math.sin(5.7*t))
        *Math.min(1,t*2.4) - 7*(t/span)**6);
    }
    bow.detune.setValueCurveAtTime(curve,time,span);
    for (let i=1; i<notes.length-1; i++) {
      const [at, pitch, dynamic] = notes[i];
      bow.frequency.setValueAtTime(hz(notes[i-1][1]),time+at-.043);
      bow.frequency.exponentialRampToValueAtTime(hz(pitch),time+at+.012);
      env.gain.linearRampToValueAtTime(level*.43,time+at-.035);
      env.gain.linearRampToValueAtTime(level*dynamic,time+at+.13);
      body.frequency.linearRampToValueAtTime(850,time+at-.08);
      body.frequency.linearRampToValueAtTime(890+1220*dynamic,time+at+.17);
    }
    body.frequency.linearRampToValueAtTime(520,time+span);
    env.gain.linearRampToValueAtTime(level*.41,time+span-.35);
    env.gain.linearRampToValueAtTime(0,time+span);
    grain(time,pan,.37,level*.19,1890);
    bow.connect(body);
    bow.start(time);
    bow.stop(time+span);
  }
  return { begin, release, bow, pluck, strike, call, wire, skin, cantabile };
}
