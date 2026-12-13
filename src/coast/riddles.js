import { dawnAvailable, litBeacons } from './story-progress.js';

export const voiceHintEvent = 'pairlands:voice-hint';
export function requestVoiceHint(id) {
  if ((id === 'lower' || id === 'swap') && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(voiceHintEvent, {detail:id}));
  }
}

// Charges and progression still go through the ordinary ledger. The free inputs
// (chimes, dial positions, and where the player stands) never consume materials.
export const song = ['reserve-moon','reserve-amber','reserve-amber','reserve-moon'];
export const notches = [2,4];
export const openings = {'beacon-swap':[-1,0], 'beacon-loan':[1,0], 'beacon-dusk':[0,-1]};
export const riddles = {
  pool: {
    task: 'Play the four signs above the pool using its two bowls.',
    hint: 'Read left to right. A sign can sing twice.',
  },
  range: {
    task: 'Set the flames to the edges of the lit band. Seal them at the centre.',
    hint: 'Count bars from the bottom. Each fire takes one shard when you seal.',
  },
  beacon: {
    task: 'Bring dawn to the three flames.',
    hint: 'Stand in the break between two posts. Follow the current from the pool.',
  },
};

export function puzzleState(story) {
  const kind = story.next()?.kind;
  if (!riddles[kind]) return null;
  const state = story.state;
  const beat = story.done('reserve-amber') ? 3 : state.echo || 0;
  const low = story.done('lower-range') ? notches[0] : state.low || 0;
  const high = state.high || 0;
  const detail = kind === 'pool' ? '  '+beat+' / 4' : kind === 'range' ? '  Low '+low+' · High '+high : '';
  const dawn = dawnAvailable(state), lit = litBeacons(state);
  const progress = kind === 'beacon' ? '  '+lit+' / 3' : detail;
  return {kind,beat,low,high,dawn,lit,task:riddles[kind].task+progress,hint:riddles[kind].hint};
}

export function puzzlePrompt(story,station,centre) {
  const puzzle=puzzleState(story);
  if (!puzzle) return '';
  if (!station) {
    if (!centre) return '';
    if (puzzle.kind==='range' && (puzzle.low || puzzle.high)) return 'E · Seal the bounds · '+(story.done('lower-range')?'1 shard':'2 shards');
    return 'E · Ask for a hint';
  }
  const id=station.steps[0].id;
  if (puzzle.kind==='pool') return 'E · Ring the '+(id==='reserve-amber'?'sun':'moon')+' bowl';
  if (puzzle.kind==='range') return 'E · Raise '+(id==='lower-range'?'low':'high')+' flame';
  if (story.done(id)) return '';
  if (!puzzle.dawn) return 'Dawn shard needed';
  if(id!==story.next()?.id)return 'Waiting for the current';
  return 'E · Touch '+station.steps[0].label.toLowerCase();
}

// Return null to let an ordinary action run. All other results consume this
// interaction, including an invalid answer, leaving movement responsive.
export function attempt(story,station,feet,centre) {
  const p=puzzleState(story);
  if (!p || (!station && !centre)) return null;
  const no = text => ({ok:false,text});
  const yes = text => ({ok:true,text});
  const id=station?.steps[0].id;
  if (!station) {
    if (p.kind !== 'range' || !(p.low||p.high)) {
      // Only the explicit centre interaction asks the cast for a clue.
      // Keyboard, controller and touch all use this path.
      if (p.kind === 'range') requestVoiceHint('lower');
      if (p.kind === 'beacon' && !p.lit) requestVoiceHint('swap');
      return {text:p.hint};
    }
    if (p.low!==notches[0] || p.high!==notches[1]) return no('Count the bars from the bottom.');
    const cost=story.done('lower-range')?1:2;
    if(story.state.shards<cost) return no('Keep these settings. Collect '+cost+' shards to bind both fires.');
    for(let i=0;i<cost;i++) story.apply(story.next(),true);
    return yes('Two flames linked. The current is gathering.');
  }
  if (p.kind==='pool') {
    if(id!==song[p.beat]) return no(p.beat ? 'A hollow note. Earlier notes still hold.' : 'A hollow note. Try the other bowl.');
    if(p.beat<2) {
      story.tune({echo:p.beat+1});
      return yes('Note '+(p.beat+1)+' of 4');
    }
    // The last two notes are also the original deposits. An old mid-song
    // save with the first deposit already made starts at the final note.
    return null;
  }
  if (p.kind==='range') {
    const low=id==='lower-range';
    if(low&&story.done(id)) return no('The low flame is already bound.');
    const height=(low?p.low:p.high)%5+1;
    story.tune(low?{low:height}:{high:height});
    return {text:(low?'Low':'High')+' flame · '+height+' of 5'};
  }
  const step=story.next();
  if (story.done(id)) return {text:'This flame is already lit.'};
  if (!p.dawn) return no('This flame needs a dawn shard.');
  if (id!==step.id) return no('This ring is still asleep. Follow the unlit channel back.');
  const [dx,dz]=openings[id], at=station.root.position;
  const x=feet.x-at.x, z=feet.z-at.z;
  if (x*dx+z*dz < Math.max(.28,Math.hypot(x,z)*.59)) return no('The ring blocks the light. Try another angle.');
  return null;
}
