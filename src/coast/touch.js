import './touch.css';

const icons = {
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17 M15 5v17',
  options: 'M3 6h5m4 0h9M3 18h10m4 0h4M8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  sprint: 'M4 5l7 7-7 7 M13 5l7 7-7 7',
  jump: 'M5 11l7-8 7 8M12 3v14M6 21q6-3 12 0',
  dodge: 'M2 10h5m-4 4h3m7-5a4 4 0 1 1-3 7C5 8 18 2 21 12q2 10-11 9M15 3l5 1-2 4',
  shield: 'M12 2L3 6q0 12 9 16 9-4 9-16zM12 7l2 4-2 5-2-5z',
  attack: 'M8 13L17 3l5-1-1 5-10 9M5 11l8 8M3 21l6-6M2 19l3 3',
  staff: 'M3 21L15 9M11 4l5 1 4-3-1 5 3 4-5-1-4 3 1-5Z',
  swap: 'M2 10a10 10 0 0 1 16-6l1 1M19 1v4h-4 M22 14a10 10 0 0 1-16 6l-1-1M5 23v-4h4',
  move: 'M10 3.6l2-2 2 2 M10 5.3l2-2 2 2 M10 20.4l2 2 2-2 M4 10l-2 2 2 2M20 10l2 2-2 2',
  use: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
  look: 'M2 12q10-14 20 0-10 14-20 0 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
const button = (name, label, extra = '') =>
  `<button type="button" data-act="${name}" aria-label="${label}">${icon(name)}${extra}</button>`;

// Preserve prices and stakes even in the narrow portrait column. The
// complete prompt remains available to screen readers.
function actionLabel(title) {
  if (title.endsWith(' · defeat the monsters first')) return 'Defeat the monsters first';
  if (title.startsWith('Recall ') && title.length > 26) return 'Recall memory';
  return title.replace('Close the position: 6 moon seals and your stake', 'Close · 6 seals + stake')
    .replace('Buy the Dusk Point map for 5 seals', 'Buy map · 5 seals')
    .replace('Buy the skiff for 6 moon seals', 'Buy skiff · 6 seals')
    .replace('Open the tide gate for 3 seals', 'Open gate · 3 seals')
    .replace('Lock 3 shards as collateral', 'Pledge 3 shards')
    .replace('Go long: stake 2 shards at 3×', 'Long 3× · 2 shards')
    .replace('Go short: stake 2 shards at 3×', 'Short 3× · 2 shards');
}

// Keep a small field guide in Options, away from the action.
function addGuide() {
  const sheet = document.querySelector('#omni-options .opt-controls');
  if (!sheet) return;
  const guide = document.createElement('section');
  guide.className = 'opt-group finger-guide';
  guide.innerHTML = '<h3>Touch controls</h3>' + [
    ['move', 'Tilt to walk or run. Push to the rim to sprint.'],
    ['look', 'Drag the view to turn. Aim with the centre dot.'],
    ['use', 'Tap the named action to pick up, talk or solve.'],
    ['sprint', 'Tap to dash. Swipe up while running to slide.'],
    ['jump', 'Jump. Keep steering in the air.'],
    ['dodge', 'Roll with the stick or backstep at rest.'],
    ['attack', 'Tap to attack. Chain hits with timed taps.'],
    ['shield', 'Hold to guard. Tap just before a hit to parry.'],
    ['swap', 'Switch between the blade and staff once earned.'],
  ].map(([id, text]) => '<div>' + icon(id) + text + '</div>').join('');
  sheet.before(guide);
}

export function setupTouch({ input, adventure, follow, map, options, journey, player, interact, phone }) {
  if (!adventure || !journey || !navigator.maxTouchPoints || document.getElementById('shore-touch')) return;
  const canvas = input.el;
  const hud = document.createElement('div');
  hud.id = 'shore-touch';
  hud.innerHTML = `<div class="shore-tools">${button('map','Map')}${button('options','Options')}</div>
    ${button('move','Move. Push to the rim to sprint','<i></i><small></small>')}
    ${button('use','Interact','<span></span>')}
    <div class="shore-actions">${button('sprint','Dash. Swipe up to slide')}${button('dodge','Dodge roll')}
    ${button('jump','Jump')}${button('shield','Parry or hold to guard')}${button('attack','Attack',icon('staff'))}
    ${button('swap','Switch weapon',icon('staff') + icon('attack'))}</div>
    <div class="shore-warning" role="status"></div>
    <div class="look-cue" aria-hidden="true">${icon('look')} Drag to look</div>`;
  document.body.append(hud);
  addGuide();
  const get = name => hud.querySelector('[data-act="' + name + '"]');
  const stick = get('move'), thumb = stick.querySelector('i'), gait = stick.querySelector('small');
  const use = get('use'), label = use.querySelector('span'), lookCue = hud.querySelector('.look-cue');
  const prompt = document.querySelector('.adventure-prompt');
  const cue = document.querySelector('.adventure-combat-cue');
  const warning = hud.querySelector('.shore-warning');
  const attack = get('attack'), swap = get('swap');
  function showCue() {
    // The cue comes from the actual remaining combat window. Keep the
    // text alongside a matching ring so it also works without colour.
    const value = cue.textContent;
    warning.textContent = value.replace(/^(Q|RMB) · /, '').replace('Loan open · repay within ', 'Repay within ')
      .replace('R to riposte', 'Tap attack to riposte').replace('1 for sword', 'Switch for sword');
    get('dodge').classList.toggle('ready-now', value === 'Q · Dodge');
    get('shield').classList.toggle('ready-now', value === 'RMB · Parry');
    attack.classList.toggle('ready-now', value.includes('R to riposte'));
    swap.classList.toggle('ready-now', value.includes('1 for sword'));
  }
  new MutationObserver(showCue).observe(cue, { childList: true });
  showCue();
  lookCue.hidden = journey.count > 0;
  if (!lookCue.hidden) setTimeout(() => { lookCue.hidden = true; }, 6500);

  // Mirror the existing HUD's cooldowns. No new gameplay timers or world queries.
  for (const [action, slot] of [['dodge','dodge'], ['shield','parry']]) {
    const source = document.querySelector('[data-slot="' + slot + '"]');
    const control = get(action);
    const update = () => {
      control.style.setProperty('--cooldown', source.style.getPropertyValue('--cooldown'));
      control.classList.toggle('recovering', source.classList.contains('unavailable'));
    };
    new MutationObserver(update).observe(source, { attributeFilter:['style','class'] });
    update();
  }
  const staff = document.querySelector('[data-slot="staff"]');
  const board = document.getElementById('run-board'), gallery = document.getElementById('memory-gallery');
  const body = document.body;
  // Measured on caption changes only, so reflowed dialogue pushes the
  // bearing and any active loan gauge down by exactly its drawn height.
  const spoken = document.getElementById('spoken');
  const objective = document.querySelector('.adventure-objective');
  if (spoken) new ResizeObserver(() => {
    objective.style.setProperty('--caption-height', spoken.offsetHeight + 'px');
  }).observe(spoken);
  const held = new Map(), pressed = new Set();
  let x = 0, y = 0, dx = 0, dy = 0, sprint = false;
  function showGait() {
    const speed = Math.hypot(x, y);
    const fast = (sprint || held.has('sprint')) && speed >= .6 && !player.stamina.exhausted;
    const name = fast ? 'Sprint' : speed > .6 ? 'Run' : speed >= .05 ? 'Walk' : '';
    if (gait.textContent !== name) gait.textContent = name;
    stick.classList.toggle('fast', fast);
  }
  // Even a perfectly still thumb can run out of stamina.
  new MutationObserver(showGait).observe(document.querySelector('.adventure-stamina'), { attributeFilter:['class'] });
  const blocked = () => input.paused || !input.lockable || options?.isOpen || map.isOpen ||
    board?.open || gallery?.open || document.hidden ||
    (body.dataset.ui !== 'walk' && !body.classList.contains('crossing'));
  function lift(action, cancel = false) {
    const point = held.get(action);
    if (!point) return;
    held.delete(action);
    if (cancel) {
      pressed.delete(action);
      if (action === 'sprint') pressed.delete('slide');
      if (action === 'look') dx = dy = 0;
      if (point.el.hasPointerCapture(point.id)) point.el.releasePointerCapture(point.id);
    }
    if (point.el !== canvas) point.el.classList.remove('down');
    if (action === 'move') {
      x = y = 0;
      sprint = false;
      thumb.style.transform = '';
    }
    if (action === 'move' || action === 'sprint') showGait();
  }
  function clear() {
    for (const action of held.keys()) lift(action, true);
    pressed.clear();
    dx = dy = 0;
  }
  let lastPrompt, lastWeapon;
  function sync() {
    const hidden = blocked();
    if (hud.hidden !== hidden) hud.hidden = hidden;
    if (hidden) clear();
    if (body.classList.contains('crossing')) {
      for (const action of held.keys()) if (action !== 'look' && action !== 'use') lift(action, true);
      pressed.clear();
    }
    const text = prompt.textContent;
    if (text !== lastPrompt) {
      lastPrompt = text;
      use.hidden = !text;
      use.disabled = !text.startsWith('E · ');
      const title = text.replace(/^E · /, '');
      label.textContent = actionLabel(title);
      use.setAttribute('aria-label', title || 'Interact');
    }
    hud.classList.toggle('armed', journey.count > 0);
    const magic = staff.classList.contains('equipped');
    const locked = staff.classList.contains('locked');
    if (swap.hidden !== locked) swap.hidden = locked;
    if (lastWeapon !== magic) {
      lastWeapon = magic;
      swap.setAttribute('aria-label', magic ? 'Switch to sword' : 'Switch to staff');
      attack.setAttribute('aria-label', magic ? 'Cast' : 'Attack');
      hud.classList.toggle('magic', magic);
    }
  }
  const observer = new MutationObserver(sync);
  observer.observe(body, { attributeFilter:['data-ui','class'] });
  for (const dialog of [board, gallery]) if (dialog) observer.observe(dialog, { attributeFilter:['open'] });
  // Opening a menu during a crossing pauses the sailing update loop.
  // Observe the actual menu as well as the normal walking HUD state.
  for (const menu of document.querySelectorAll('#omni-options,#omni-map,#omni-goals')) {
    observer.observe(menu, { attributeFilter:['class'] });
  }
  observer.observe(prompt, { childList:true });
  observer.observe(staff, { attributeFilter:['class'] });
  observer.observe(document.getElementById('adventure-hud'), { attributeFilter:['class','data-stage'] });
  sync();

  // On hybrids only a real finger enables the overlay. A real mouse restores
  // the existing desktop buttons and pointer lock before the next mousedown.
  function mode(on) {
    if (body.classList.contains('shore-fingers') === on) return;
    if (on) input.releaseLook();
    else clear();
    body.classList.toggle('shore-fingers', on);
  }
  mode(!!phone);
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') mode(true);
    else if (e.pointerType === 'mouse' && !held.size && !hud.contains(e.target)) mode(false);
  }, true);

  function drag(point, e) {
    const a = e.clientX - point.x, b = e.clientY - point.y;
    if (point.el === canvas) {
      const gain = 2.65 * input.sensitivity;
      dx += a * gain;
      dy += b * gain * (input.invertY ? -1 : 1);
      point.x = e.clientX; point.y = e.clientY;
      if (!lookCue.hidden && dx*dx + dy*dy > .00025) lookCue.hidden = true;
    } else if (point.el === stick) {
      const length = Math.hypot(a, b), tilt = length / point.width;
      // Map the whole thumb arc to the player's pad curve. Pad .6 is the
      // walk/run crossover. The outer detent is deliberately separate from dash.
      const speed = tilt < .23 ? Math.max(0, (tilt - .06) * .6 / .17) :
        Math.min(1, .6 + (tilt - .23) * .4 / .12);
      const scale = speed / (length || 1);
      x = a * scale; y = -b * scale;
      sprint = tilt >= (sprint ? .38 : .44);
      showGait();
      const shift = Math.min(.36 * point.width, length) / (length || 1);
      thumb.style.transform = `translate(${a * shift}px,${b * shift}px)`;
    } else if (point.el.dataset.act === 'sprint' && b < -26 && player.canSlide && !point.slid) {
      point.slid = true;
      pressed.delete('sprint');
      pressed.add('slide');
    }
  }
  function start(e) {
    if (e.pointerType !== 'touch' || blocked()) return;
    const el = e.target === canvas ? canvas : e.target.closest('button');
    if (!el || el.disabled) return;
    e.preventDefault();
    const action = el.dataset.act || 'look';
    if (held.has(action)) return;
    if (action === 'map' || action === 'options') {
      clear();
      (action === 'map' ? map : options).open();
      return;
    }
    if (body.classList.contains('crossing') && action !== 'look' && action !== 'use') return;
    const point = { el, id:e.pointerId, x:e.clientX, y:e.clientY };
    // Bind this pointer to the original hit for its entire life. Dragging
    // across buttons never changes action or steals another finger's capture.
    el.setPointerCapture(e.pointerId);
    held.set(action, point);
    if (el !== canvas) el.classList.add('down');
    if (el === stick) {
      const r = stick.getBoundingClientRect();
      point.x = r.left + r.width / 2; point.y = r.top + r.height / 2;
      point.width = r.width;
      drag(point, e);
    } else if (action === 'attack') adventure.strike(follow.yaw);
    else if (action === 'use') interact();
    else if (action === 'swap') adventure.selectWeapon(staff.classList.contains('equipped') ? 1 : 2);
    else if (action !== 'look') {
      pressed.add(action);
      if (action === 'sprint') showGait();
    }
  }
  for (const el of [hud, canvas]) el.addEventListener('pointerdown', start);
  addEventListener('pointermove', e => {
    if (!held.size) return;
    for (const point of held.values()) if (point.id === e.pointerId) drag(point, e);
  }, true);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) addEventListener(type, e => {
    if (!held.size) return;
    for (const [action, point] of held) if (point.id === e.pointerId) lift(action, type !== 'pointerup');
  }, true);
  for (const type of ['blur','resize','orientationchange','pagehide','pageshow']) addEventListener(type, clear);
  document.addEventListener('visibilitychange', sync);
  addEventListener('pageshow', sync);
  document.addEventListener('fullscreenchange', clear);
  window.visualViewport?.addEventListener('resize', clear);
  screen.orientation?.addEventListener?.('change', clear);

  // Preserve keyboard, mouse, gamepad and scripted reads. Use the same
  // stamina, recovery, combat and camera code as every other input device.
  const read = input.read.bind(input);
  input.read = dt => {
    const state = read(dt);
    if (!held.size && !pressed.size && !dx && !dy) return state;
    if (blocked() || input.override) { clear(); return state; }
    if (x || y) {
      state.move = {x,y};
      state.walk = false;
      state.device = 'pad';
    }
    state.look.x += dx; state.look.y += dy;
    state.dash ||= pressed.has('sprint');
    state.sprint ||= sprint || held.has('sprint') || pressed.has('sprint');
    state.slide ||= pressed.has('slide');
    state.jump ||= pressed.has('jump');
    state.dodge ||= pressed.has('dodge');
    state.parry ||= pressed.has('shield');
    state.shield ||= held.has('shield');
    dx = dy = 0;
    pressed.clear();
    return state;
  };
}
