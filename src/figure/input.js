// Keyboard, mouse and gamepad, read once a frame into one plain state.
//   move: {x, y} (x right, y forward, length 0..1), walk, sprint, strafe (held),
//   dash and jump (pressed this frame), look: {x, y} (radians this frame), zoom (wheel steps this frame),
//   slide (C pressed this frame: a slide when running, otherwise the same press parries)
const direction = code => /^(Key[WASD]|Arrow(Up|Down|Right|Left))$/.test(code);
const shift = code => code === 'ShiftLeft' || code === 'ShiftRight';
const TAP_MS = 180;

export class Input {
  constructor(el, { pads = true, shield = false } = {}) {
    this.el = el;
    this.shield = shield;
    this.pads = pads; // off in headless checks: this PC's real gamepad shows up in headless browsers too
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, wheel: 0, right: false, drag: false };
    this.walkToggle = false;
    this.pad = { a: false, b: false, lb: false, l3: false, rb: false, sprint: false };
    this.sensitivity = 0.0022;
    this.override = null; // scripted input for captures
    this.lockable = true;
    this.invertY = false;
    this.paused = false; // a menu has the keys: none are read, and Tab, the arrows and Space keep their usual jobs
    this.shiftAt = null;
    this.canPlay = () => !this.paused;
    const typing = () => document.activeElement?.tagName === 'INPUT';
    const down = (e) => {
      if (typing() || this.paused || !this.canPlay()) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'Tab', 'AltLeft', 'AltRight'].includes(e.code)) e.preventDefault();
      if (e.repeat || this.keys.has(e.code)) return;
      // Holding Shift from rest arms a sprint. A moving press bursts now,
      // while a stationary tap bursts on release. One edge per chord.
      if (shift(e.code) && !this.sprinting) {
        if (this.moving) this.pressed.add('Dash');
        else this.shiftAt = performance.now();
      } else if (direction(e.code) && this.shiftAt != null) {
        if (performance.now() - this.shiftAt <= TAP_MS) this.pressed.add('Dash');
        this.shiftAt = null;
      }
      this.pressed.add(e.code);
      this.keys.add(e.code);
      if (e.code === 'CapsLock') this.walkToggle = !this.walkToggle;
    };
    const up = (e) => {
      this.keys.delete(e.code);
      if (shift(e.code) && !this.sprinting && this.shiftAt != null) {
        if (performance.now() - this.shiftAt <= TAP_MS && this.canPlay() && !typing()) this.pressed.add('Dash');
        this.shiftAt = null;
      }
    };
    addEventListener('keydown', down);
    // Still observe physical releases while a menu owns keyboard input.
    addEventListener('keyup', up, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.release(); });
    addEventListener('pagehide', () => this.release());
    document.addEventListener('freeze', () => this.release());
    addEventListener('blur', () => this.release());
    this.capture = true;
    this.lookMode = 'ready';
    this.allowLook = () => this.lockable && !this.paused;
    let request = 0;
    const mode = value => {
      this.lookMode = value;
      this.mouse.x = this.mouse.y = 0;
      this.onLook?.(value);
    };
    this.releaseLook = () => {
      ++request;
      this.mouse.right = false;
      if (this.lookMode !== 'ready') mode('ready');
      if (document.pointerLockElement === el) document.exitPointerLock?.();
    };
    const denied = () => {
      if (this.lookMode === 'pending' && this.allowLook()) mode('denied');
    };
    this.startLook = () => {
      if (!this.allowLook() || document.body.classList.contains('shore-fingers')) return;
      if (!this.capture) { mode('free'); return; }
      const id = ++request;
      mode('pending');
      if (!el.requestPointerLock) { denied(); return; }
      try {
        el.requestPointerLock()?.catch?.(() => { if (id === request) denied(); });
        // Some embedded browsers ignore the request and never send an error.
        setTimeout(() => { if (id === request) denied(); }, 950);
      } catch { denied(); }
    };
    document.addEventListener('pointerlockerror', denied);
    window.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === el) {
        if (this.allowLook() && this.capture && this.lookMode !== 'ready') mode('locked');
        else this.releaseLook();
      } else if (this.lookMode === 'locked') {
        this.suspend();
        mode('ready');
      }
    }, true);
    addEventListener('blur', this.releaseLook);
    el.addEventListener('mousedown', (e) => {
      if (!this.allowLook() || e.sourceCapabilities?.firesTouchEvents || document.body.classList.contains('shore-fingers')) return;
      if (e.button === 2) {
        if (this.shield && !this.mouse.right) this.pressed.add('MouseRight');
        this.mouse.right = true;
      } else if (e.button === 0) {
        // Decide on entry, before requesting capture. Even synchronous implementations
        // must never send the capture click through to the combat handler.
        if (this.lookMode === 'ready') this.startLook();
        else if (this.lookMode === 'free' || this.lookMode === 'denied' || document.pointerLockElement === el) this.onAttack?.();
      }
    });
    addEventListener('mouseup', (e) => { if (e.button === 2) this.mouse.right = false; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      const hover = (this.lookMode === 'free' || this.lookMode === 'denied') && e.target === el;
      if (this.allowLook() && (document.pointerLockElement === el || hover || this.mouse.right)) {
        this.mouse.x += e.movementX;
        this.mouse.y += e.movementY;
      }
    });
    el.addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }

  read(dt) {
    if (this.override) return this.override(dt);
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    let len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    const s = {
      move: { x, y },
      walk: this.walkToggle !== (k.has('AltLeft') || k.has('AltRight')),
      dash: this.pressed.has('Dash'),
      sprint: this.sprinting,
      strafe: (!this.shield && this.mouse.right && document.pointerLockElement === this.el) || k.has('KeyF'),
      jump: this.pressed.has('Space'),
      dodge: this.pressed.has('KeyQ'),
      slide: this.pressed.has('KeyC'),
      parry: this.pressed.has('KeyC') || this.pressed.has('MouseRight'),
      shield: (this.shield && this.mouse.right) || k.has('KeyC'),
      look: { x: this.mouse.x * this.sensitivity, y: this.mouse.y * this.sensitivity },
      zoom: this.mouse.wheel,
      device: 'keyboard',
    };
    this.mouse.x = this.mouse.y = this.mouse.wheel = 0;
    this.pressed.clear();

    // gamepad: left stick moves (its tilt sets the speed), right stick looks, L3 sprints,
    // A jumps, LT strafes, d-pad up/down zooms
    const pad = this.pads ? [...(navigator.getGamepads?.() ?? [])].find((p) => p && p.connected) : null;
    if (pad) {
      const dz = (v) => (Math.abs(v) < 0.15 ? 0 : Math.sign(v) * (Math.abs(v) - 0.15) / 0.85);
      let px = dz(pad.axes[0] ?? 0), py = -dz(pad.axes[1] ?? 0);
      const pl = Math.hypot(px, py);
      if (pl > 1) { px /= pl; py /= pl; }
      const btn = (i) => !!pad.buttons[i]?.pressed;
      if (pl > 0.01) { s.move = { x: px, y: py }; s.device = 'pad'; s.walk = false; }
      const rx = dz(pad.axes[2] ?? 0), ry = dz(pad.axes[3] ?? 0);
      s.look.x += rx * Math.abs(rx) * 3.2 * dt;
      s.look.y += ry * Math.abs(ry) * 2.2 * dt;
      if (btn(10) && !this.pad.l3) this.pad.sprint = !this.pad.sprint;
      if (pl < 0.2) this.pad.sprint = false;
      if ((this.pad.sprint && btn(10) && !this.pad.l3) || (btn(5) && !this.pad.rb)) s.dash = true;
      this.pad.rb = btn(5);
      if (this.pad.sprint || btn(5)) s.sprint = true;
      if (btn(0) && !this.pad.a) s.jump = true;
      if (btn(1) && !this.pad.b) s.dodge = true;
      if (btn(4) && !this.pad.lb) s.parry = true;
      if (btn(4)) s.shield = true;
      if ((pad.buttons[6]?.value ?? 0) > 0.4) s.strafe = true;
      if (btn(12)) s.zoom -= 4 * dt;
      if (btn(13)) s.zoom += 4 * dt;
      this.pad.a = btn(0); this.pad.b = btn(1); this.pad.lb = btn(4); this.pad.l3 = btn(10);
      if (rx || ry || pl > 0.01 || btn(0)) s.device = 'pad';
    }
    if (this.invertY) s.look.y = -s.look.y;
    return s;
  }

  get sprinting() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'); }
  get moving() {
    for (const code of this.keys) if (direction(code)) return true;
    return false;
  }

  // An in-page menu neutralizes play but preserves keys that are still
  // physically held. Actual blur or tab changes forget every key.
  release() {
    this.keys.clear();
    this.suspend();
  }

  suspend() {
    for (const code of this.keys) if (!direction(code) && !shift(code)) this.keys.delete(code);
    this.shiftAt = null;
    this.pressed.clear();
    this.mouse.right = false;
    this.mouse.x = this.mouse.y = this.mouse.wheel = 0;
  }
}
