// Short physical gestures. Each hit has an exciter (air, grain or cloth) and
// a few damped resonances. The two puzzle vessels share pitches with the score.
export const MOON = 57, SUN = 62;
const hz = n => 440 * 2 ** ((n - 69) / 12);
const around = range => 1 + range * (Math.random() * 2 - 1);

export function foley(ctx, out) {
  const grit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = grit.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const times = new Map();
  let shard = 0, ringUntil = 0, edge = 0, lastSwing = -2;

  function shape(bus, t, peak, duration, attack, decay) {
    const env = ctx.createGain(), gain = env.gain;
    gain.setValueAtTime(0, t);
    gain.linearRampToValueAtTime(peak, t + attack);
    gain.exponentialRampToValueAtTime(peak * decay, t + duration * .52);
    gain.exponentialRampToValueAtTime(peak * .003, t + duration);
    gain.linearRampToValueAtTime(0, t + duration + .006);
    env.connect(bus);
    return env;
  }

  // Ringing modes decay independently. A falling transient gives the strike weight.
  function mode(bus, t, freq, peak, duration, ratio = 1) {
    const src = ctx.createOscillator();
    src.frequency.setValueAtTime(freq * ratio, t);
    if (ratio !== 1) src.frequency.exponentialRampToValueAtTime(freq, t + Math.min(.064, duration * .4));
    src.connect(shape(bus, t, peak, duration, .003, .16));
    src.start(t);
    src.stop(t + duration + .006);
  }

  function brush(bus, t, from, to, peak, duration, attack = .007) {
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter();
    src.buffer = grit;
    band.type = 'bandpass';
    band.Q.value = .87;
    band.frequency.setValueAtTime(from, t);
    band.frequency.exponentialRampToValueAtTime(to, t + duration * .72);
    src.connect(band).connect(shape(bus, t, peak, duration, attack, .23));
    src.start(t, Math.random() * .19, duration + .007);
  }

  return function play(name) {
    const t = ctx.currentTime + .009;
    if (t - (times.get(name) ?? -1) < .052) return;
    times.set(name, t);
    const pan = ctx.createStereoPanner();
    // Keep a simultaneous wisp hit audible, but below the vessel's attack.
    if (name.startsWith('bowl-')) ringUntil = t + 1.12;
    const collision = t < ringUntil && (name === 'hurt' || name === 'hit');
    const light = around(.105) * (collision ? .54 : 1), scale = around(.076);
    pan.pan.value = (Math.random() - .5) * .24;
    pan.connect(out);
    const tap = (f, amplitude, seconds, bend = 1, delay = 0) =>
      mode(pan, t + delay, f, amplitude * light, seconds, bend);
    const air = (from, to, amplitude, seconds, attack, delay = 0) =>
      brush(pan, t + delay, from * scale, to, amplitude * light, seconds, attack);
    // One dry, close contact and a much quieter reflected tick. The second
    // strike across the head stays off-centre without downmix cancellation.
    function glint(f, volume, duration, side) {
      const reflection = ctx.createStereoPanner();
      reflection.pan.value = side;
      reflection.connect(out);
      mode(reflection,t+.024,f*2.412,volume*.46*light,duration*.61);
      mode(reflection,t+.035,f*3.218,volume*.23*light,duration*.39);
      mode(reflection,t+.059,f*.998,volume*.24*light,duration*.84);
    }
    switch (name) {
      case 'bowl-moon':
      case 'bowl-sun': {
        const moon = name === 'bowl-moon', f = hz(moon ? MOON : SUN);
        pan.pan.value = moon ? .24 : -.24;
        air(2250, 640, .105, .093);
        tap(f, .104, .98, 1.009);
        tap(f * 1.008, .037, 1.16);
        tap(f * 2.01, .045, .49);
        tap(f * (moon ? 2.69 : 2.77), .03, .32);
        tap(f * 4.18, .014, .19);
        break;
      }
      case 'bowl-miss':
      case 'puzzle-miss':
        // A hand over the rim. No pitched clue or buzzer on a wrong guess.
        air(1250, 400, .122, .125);
        tap(166 * scale, .095, .153, 1.38);
        tap(364 * scale, .041, .09, .89, .031);
        break;
      case 'stow':
        // Willow brushes the lining, then a light, dry tap on the rim.
        air(1900,620,.062,.134,.022);
        tap(193*scale,.064,.093,1.149,.021);
        tap(664*scale,.021,.143,.978,.049);
        break;
      case 'rune': {
        const f = hz([69, 66, 62][shard++ % 3]);
        air(1200, 3900, .052, .163, .028);
        tap(f, .051, .47, .987);
        tap(f * 2.05, .02, .23);
        tap(f * 2.81, .013, .34, 1, .03);
        break;
      }
      case 'beacon-swap':
      case 'beacon-loan':
      case 'beacon-dusk': {
        // Three differently shaped stone resonators. Their short, pitched
        // attacks come from opposite banks and meet at the centre of the dial.
        const end = name === 'beacon-dusk', left = name === 'beacon-swap';
        const f = hz(end ? 50 : left ? MOON : SUN);
        pan.pan.value = end ? 0 : left ? -.38 : .38;
        air(394,2240,.123,.49,.037);
        tap(f,.088,end ? .74 : .5,1.115);
        tap(f*2.005,.039,.43,.996,.012);
        tap(f*2.71,.018,.25,.984,.027);
        if (end) air(1890,270,.075,.55,.06,.091);
        break;
      }
      case 'magic':
      case 'complete':
        air(530, 2690, .086, .45, .085);
        tap(148 * scale, .055, .33, 1.42);
        tap(440, .026, .55, .974, .06);
        break;
      case 'finale':
        // The straw brim straightens, then flicks down with the picture.
        air(850, 3000, .106, .295, .07);
        air(1750, 890, .054, .18, .026, .143);
        air(2240, 620, .104, .17, .012, .99);
        tap(263,.048,.117,1.36,1.025);
        break;
      case 'roll':
        pan.pan.setValueAtTime(-.18, t);
        pan.pan.linearRampToValueAtTime(.21, t + .24);
        air(980, 260, .184, .26, .067);
        air(370, 130, .16, .21, .041);
        break;
      case 'swing': {
        // The game emits swing ~80 ms before a possible contact. Let the air
        // peak first, then clear room at the instant of contact. A miss ends here.
        edge = t - lastSwing > .94 ? 0 : (edge + 1) % 3;
        lastSwing = t;
        const side = [.28,-.28,.06][edge];
        pan.pan.setValueAtTime(side, t);
        pan.pan.linearRampToValueAtTime(-side, t+.112);
        air([2140,2610,1660][edge],375,.15,.143,.042);
        air(edge===2 ? 346 : 526,139,.197,.18,.049);
        break;
      }
      case 'guard':
        air(2040,700,.084,.092);
        tap(219*scale,.048,.119,1.063);
        tap(655*scale,.022,.081,.984,.021);
        break;
      case 'block':
        air(1870,298,.242,.118,.004);
        tap(116*scale,.128,.176,1.49);
        tap(249*scale,.093,.208,.972);
        tap(587*scale,.044,.124,1.013,.023);
        air(1940,727,.079,.139,.012,.033);
        break;
      case 'steel':
      case 'riposte': {
        const counter = name === 'riposte', heavy = counter || edge === 2;
        const f = (counter ? 440 : [362,419,298][edge]) * around(.023);
        pan.pan.value = counter ? .03 : [-.12,.12,0][edge];
        // A short splitting transient, a low drum of weight, then the blade.
        // Keep a mode at 180–230 Hz so the mass survives phone speakers.
        air(3820,670,.249,.072,.002);
        air(1260,212,.175,.174,.018,.015);
        air(3980,1090,.066,.149,.016,.034);
        tap((heavy ? 76 : 92)*scale, heavy ? .181 : .143, heavy ? .26 : .19,1.72);
        tap((heavy ? 174 : 226)*scale,.069,.131,1.26,.009);
        tap(f,.067,counter ? .51 : .219,1.018,.005);
        glint(f,counter ? .089 : .052,counter ? .63 : .31,edge===1 ? -.41 : .38);
        if (counter) {
          air(1940,419,.149,.221,.016,.057);
          tap(hz(74),.056,.479,.986,.098);
        }
        break;
      }
      case 'parry': {
        // A rising fourth rings on the shield. The riposte can cut in at once.
        const f = hz(69);
        air(3670,786,.241,.088,.002);
        tap(131,.129,.151,1.65);
        tap(f,.083,.407,1.008);
        tap(hz(74),.074,.672,.995,.058);
        // A pair of close, inharmonic overtones at the rim. Their slow
        // interference still reads as a metal catch above the sea on mono.
        glint(f,.079,.53,-.49);
        tap(hz(74)*2.007,.031,.528,.999,.058);
        tap(hz(74)*2.029,.017,.426,1.003,.059);
        tap(hz(74)*3.37,.021,.249,.998,.009);
        air(4170,1930,.068,.213,.018,.027);
        break;
      }
      case 'temper':
        air(3580,480,.165,.146);
        tap(97*scale,.139,.185,1.84);
        tap(560*scale,.058,.66,1.017);
        glint(560*scale,.066,.69,.32);
        break;
      case 'hit':
        air(2410,403,.19,.13,.003);
        tap(104*scale,.122,.182,1.53);
        tap(330*scale,.054,.226,1.44);
        air(850,2670,.105,.199,.024,.023);
        tap(880*scale,.031,.31,.81,.028);
        break;
      case 'hurt':
        tap(76*scale,.164,.26,2.38);
        tap(145*scale,.075,.186,1.45);
        air(1800,350,.193,.22);
        air(560,220,.23,.39,.064);
        break;
      case 'victory':
        // The shell fractures after the killing blow. A few pieces tick past
        // the player as the creature folds. Keep the blade transient intact.
        air(439,1540,.128,.55,.082,.086);
        air(1670,236,.148,.55,.068,.264);
        tap(86,.104,.47,1.62,.228);
        for (let i=0; i<5; i++) {
          const delay = .19 + i*.079 + Math.random()*.033;
          tap((i%2 ? 713 : 417)*around(.14),.039-.005*i,.16,1.015,delay);
          air(2460,765,.054,.09,.007,delay);
        }
        break;
      case 'ember':
      case 'cast':
        air(660, 2500, .129, .39, .064);
        tap(293.66, .05, .368, .88);
        tap(883, .02, .25, .921, .059);
        break;
      case 'rift':
      case 'windup':
      case 'tide':
        air(250, 1250, .245, .62, .178);
        tap(63, .14, .58, 1.94);
        tap(129, .062, .388, 1.35, .092);
        break;
    }
  };
}
