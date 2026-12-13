import { MOON, SUN } from './shore-foley.js';

// Continuous non-musical coastline. Independent swell periods keep the two sides
// of the beach from breathing in sync. No main-thread clock or audio files.
export function coastline(ctx, output, effects) {
  const wind = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = wind.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  // Align a brief breaking crest with a slower, foamy retreat. The headland
  // retains its broad swells and the two breakers never align for long.
  const crest = ctx.createPeriodicWave(Float32Array.of(0,0,-.29,0), Float32Array.of(0,1,.21,-.12));
  function motion(param, period, depth, breaker = false) {
    const wave = ctx.createOscillator(), amount = ctx.createGain();
    if (breaker) wave.setPeriodicWave(crest);
    wave.frequency.value = 1 / period;
    amount.gain.value = depth;
    wave.connect(amount).connect(param);
    wave.start();
  }
  const shore = ctx.createGain();
  shore.connect(output);
  function current(bus, pan, rate, floor, ceiling, level, period) {
    const source = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
    const gain = ctx.createGain(), position = ctx.createStereoPanner();
    source.buffer = wind;
    source.loop = true;
    source.playbackRate.value = rate;
    hp.type = 'highpass';
    hp.frequency.value = floor;
    hp.Q.value = 0.45;
    lp.type = 'lowpass';
    lp.frequency.value = ceiling;
    lp.Q.value = 0.35;
    position.pan.value = pan;
    gain.gain.value = level;
    motion(gain.gain, period, level * 0.61, bus === shore);
    motion(gain.gain, period * 1.73, level * 0.25);
    motion(lp.frequency, period, ceiling * 0.44, bus === shore);
    source.connect(hp).connect(lp).connect(gain).connect(position).connect(bus);
    source.start(0, Math.random() * 3);
  }
  current(output, 0.14, 0.83, 95, 510, 0.081, 17.3); // headland wind
  current(output, 0.69, 1.11, 610, 1720, 0.013, 11.8); // rustling leaves
  current(shore, -0.61, 0.71, 76, 830, 0.102, 8.9); // slow breakers
  current(shore, -0.26, 0.94, 380, 1780, 0.034, 6.7); // retreating foam
  let last = -1;
  function setDistance(distance) {
    const level = 0.16 + 0.84 / (1 + Math.max(0, distance) / 20);
    if (Math.abs(last - level) < 0.035) return;
    last = level;
    shore.gain.setTargetAtTime(level, ctx.currentTime, 1.7);
  }

  // Reuse the sea's noise for brief physical accents on the effects bus.
  // Each has a shaped attack and moving resonance, including the hull wake.
  function wash(delay, span, attack, level, freq, end, q, from, to = from) {
    const t = ctx.currentTime + delay + .007;
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter();
    const env = ctx.createGain(), pos = ctx.createStereoPanner();
    band.type = 'bandpass';
    band.Q.value = q;
    band.frequency.setValueAtTime(freq, t);
    band.frequency.exponentialRampToValueAtTime(end, t + span);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + attack);
    env.gain.exponentialRampToValueAtTime(level * .017, t + span);
    env.gain.linearRampToValueAtTime(0, t + span + .01);
    pos.pan.setValueAtTime(from, t);
    pos.pan.linearRampToValueAtTime(to, t + span);
    src.buffer = wind;
    src.connect(band).connect(env).connect(pos).connect(effects);
    src.start(t, Math.random(), span + .01);
  }
  function touch(name, stage) {
    if (name === 'complete' && (stage === 3 || stage === 4)) {
      // Canvas takes the wind, then water slips back down both sides.
      wash(0, .49, .08, .22, 740, 255, .95, -.08, .38);
      wash(.26, 2.46, .35, .107, 320, 1830, .6, -.1, -.81);
      wash(.47, 2.16, .41, .074, 475, 1940, .59, .1, .84);
    } else if (name === 'skiff') {
      wash(0, .16, .005, .34, 574, 367, 3.7, -.17);
      wash(.066, .22, .008, .5, 307, 137, 2.1, .11);
    } else if (name === 'gate') {
      wash(0, 1.45, .153, .48, 193, 95, 1.1, -.08);
      wash(.05, .86, .32, .098, 560, 1430, .91, -.32, .26);
      wash(.71, .4, .008, .42, 367, 93, 1.5, .17);
    } else if (name === 'map') {
      wash(0, .21, .034, .102, 1140, 3940, 1.02, -.32, .2);
      wash(.15, .4, .074, .147, 1940, 530, .89, .21, -.21);
    } else if (name === 'windup') {
      // Iron Sweep draws in from the side. The scrape stops before contact.
      wash(0, .62, .074, .47, 362, 141, 1.4, -.29, .1);
      wash(.05, .67, .31, .215, 692, 2010, 1.65, -.52, .14);
    } else if (name === 'rift') {
      // The armour splits in two short cracks, distinct from a long sweep.
      wash(0, .28, .012, .36, 814, 173, 1.12, -.19);
      wash(.115, .32, .011, .23, 1490, 264, .98, .16);
      wash(.07, .76, .12, .46, 208, 93, .78, 0);
    } else if (name === 'tide') {
      // The ordinary impact still lands at the start of the actual wave.
      wash(.03, 1.32, .41, .121, 420, 1840, .58, -.23, -.72);
      wash(.14, 1.07, .38, .11, 610, 1350, .67, .19, .77);
      return false;
    } else return false;
    return true;
  }
  return { setDistance, touch };
}

// "Under the brim". The Wanderer straightens the hat in two motions (A–D).
// The player supplies the repeat and the return to A at the pool. Later the
// same gesture passes between the shell on deck and the little pipe ashore.
function memory({ bow, pluck, call }, t, count) {
  switch (count) {
    case 1: // A question left hanging over the first hand-in.
      bow(50, t, 2.06, .056, -.19);
      pluck(64, t + .12, .063, .24);
      bow(57, t + .35, 1.47, .039, .19);
      break;
    case 2: // Leave the final player-struck note clear of a quick hand-in.
      bow(43, t + .15, 1.87, .056, -.2);
      call(59, t + .47, 1.52, .052, .24);
      break;
    case 3: // The first sail. A lookout calls from a distance across the bay.
      pluck(50, t + .22, .065, -.29, 2.1);
      bow(45, t + .15, 3.55, .048, -.18);
      call(45, t + .52, .81, .079, .22);
      call(50, t + 1.29, 1.88, .099, .27);
      bow(54, t + 1.6, 2.14, .032, -.32);
      pluck(64, t + 2.76, .043, -.35, 2.2);
      break;
    case 4: // Homeward turn. Her smaller answer is carried on a different wind.
      bow(43, t, 2.95, .058, -.22);
      pluck(59, t + .39, .067, .15);
      call(74, t + .94, .8, .044, -.28);
      call(74, t + 1.81, .32, .035, -.21);
      call(69, t + 2.13, 1.36, .049, -.13);
      bow(50, t + 1.34, 2.27, .039, .27);
      break;
    case 5: // The terrace flames ring on opposite sides, closing into a third.
      pluck(54, t + .06, .071, -.39, 2.01);
      pluck(69, t + .24, .069, .39);
      bow(62, t + .18, 1.69, .041, -.09);
      pluck(66, t + .78, .055, .15);
      break;
    case 6: // Fork. The warm fourth turns down, towards the Warden.
      bow(47, t, 2.26, .061, -.3);
      bow(54, t + .25, 1.85, .04, .28);
      pluck(62, t + .24, .076, .16);
      call(57, t + .85, 1.47, .068, -.2);
      break;
  }
}

function warden({ bow, strike, call }, t, name) {
  // Leave the telegraph itself to the effects bus. The shell's fourth is
  // turned down and the second stroke falls behind the impact.
  if (name === 'windup') {
    bow(38, t, 2.61, .075, -.21);
    call(50, t + .12, .78, .082, .19);
    strike(38, t + .87, .099, -.08);
    call(45, t + .94, 1.38, .091, .14);
  } else if (name === 'rift') {
    strike(43, t + .28, .102, -.31);
    strike(38, t + .59, .078, .18);
    bow(46, t, 2.1, .072, -.3);
    bow(53, t + .32, 1.54, .057, .17);
  } else {
    bow(38, t, 2.73, .09, .1);
    bow(45, t + .21, 2.27, .064, -.29);
    call(53, t + .36, .73, .072, .31);
    call(50, t + 1.08, 1.48, .087, .19);
    strike(33, t + 1.18, .078, -.16);
  }
}

function reunion({ pluck, bow, call }, t) {
  // She straightens the brim. The second panel appears at .73–1.28 s.
  pluck(MOON, t + .08, .083, -.17);
  pluck(SUN, t + .43, .093, .17, 1.32);
  bow(47, t, .85, .046, -.21);
  bow(54, t + .11, .76, .04, .3);

  // The tug completes the pool tune. A D major chord opens up behind them.
  pluck(SUN, t + 1.00, .115, .18);
  pluck(MOON, t + 1.23, .103, -.16, 2.35);
  pluck(50, t + 1.26, .068, -.29, 2.3);
  bow(38, t + .96, 3.05, .084, -.15);
  bow(57, t + 1.08, 2.41, .062, .32);
  bow(66, t + 1.14, 2.08, .052, -.32);

  // The little pipe from the second crossing skips away to his right.
  call(69, t + 1.65, .44, .063, -.24);
  call(74, t + 2.04, .77, .076, -.08);
  call(71, t + 2.81, .26, .062, .12);
  call(69, t + 3.06, .86, .059, .25);
  pluck(66, t + 3.64, .061, .37);
  pluck(62, t + 4.72, .045, .46, 2.07);
}

export function eventScore(ctx, band) {
  let last = -Infinity, lastBattle = -Infinity, quietUntil = 0, ended = false;
  const heard = new Set();
  function cue(name, progress, combat, speaking) {
    const now = ctx.currentTime, t = now + .035;
    if (ended) return;
    if (name === 'finale') {
      // Never drop the ending, including when the last beacon was just lit.
      ended = true;
      band.begin();
      reunion(band, t);
    } else if (name.startsWith('bowl-')) {
      if (now >= quietUntil) band.release();
      quietUntil = now + 2.1;
      return;
    } else if (name === 'complete') {
      // Only chapter changes emit complete. Quick skiff purchases cannot
      // suppress the departure and a short crossing can be interrupted.
      band.begin();
      memory(band, t, progress);
    } else if (name === 'beacon-dusk') {
      // No new melody here. Let the final flame extinguish the battle cue.
      band.release();
      return;
    } else if (now < quietUntil) return;
    else if (name === 'rune' && progress === 0 && !heard.has(name)) {
      heard.add(name);
      band.begin();
      band.pluck(MOON, t + .04, .064, -.2);
      band.pluck(SUN, t + .51, .058, .21);
    } else if (name === 'gate') {
      band.begin();
      band.bow(41, t, 1.83, .071, -.2);
      band.strike(36, t + .71, .098, .2);
    } else if (name === 'windup' || name === 'rift' || name === 'tide') {
      // These names belong to the Warden alone. No wisp can spend his cue.
      // A fast clear can skip intermediate phrases. Never queue them up.
      if (speaking || heard.has(name) || now - last < 2.15) return;
      heard.add(name);
      band.begin();
      warden(band, t, name);
    } else if (combat === 1 && progress !== 6 && !speaking &&
        ['hurt','parry','steel','hit','riposte'].includes(name) && now-lastBattle > 36 && now-last > 7) {
      lastBattle = now;
      band.begin();
      band.bow(45, t, 2.24, .056, -.24);
      band.bow(52, t + .79, 1.82, .042, .2);
      band.strike(38, t + .15, .102, 0);
    } else return;
    last = now;
  }
  cue.reset = () => {
    band.release();
    heard.clear();
    last = lastBattle = -Infinity;
    quietUntil = 0;
    ended = false;
  };
  return cue;
}
