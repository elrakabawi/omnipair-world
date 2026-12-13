import './play-controls.css';

export function playControls(input, settings, setOption, inMenu) {
  const control = document.createElement('button');
  control.type = 'button';
  control.id = 'music-switch';
  control.setAttribute('aria-keyshortcuts','N');
  control.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true"><path d="M8 17V6l12-3v12M8 10l12-3"/><ellipse cx="5" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5"/><path class="cross" d="M2 2l20 20" /></svg><span></span><kbd>N</kbd>';
  const hint = document.createElement('div');
  hint.id = 'look-instruction';
  hint.setAttribute('role', 'status');
  document.body.append(control, hint);

  const key = 'pairlands.lastMusicVolume';
  let last = 35;
  try { last = Math.min(100, Math.max(1, Number(localStorage.getItem(key)) || last)); } catch {}
  function refresh() {
    const value = settings.values.musicVolume;
    if (value > 0 && value !== last) {
      last = value;
      try { localStorage.setItem(key, String(last)); } catch {}
    }
    control.dataset.muted = String(!value);
    control.title = (value ? 'Mute music' : 'Unmute music') + ' (N)';
    control.setAttribute('aria-label', control.title);
    control.querySelector('span').textContent = value ? 'Music' : 'Music off';
  }
  const toggle = () => setOption('musicVolume', settings.values.musicVolume ? 0 : last);
  control.addEventListener('mousedown', e => e.preventDefault());
  control.onclick = () => { if (!inMenu()) toggle(); };
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyN' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !inMenu() &&
        !e.target.closest?.('input,textarea,[contenteditable]')) toggle();
  });
  refresh();

  let timer;
  input.onLook = state => {
    clearTimeout(timer);
    const message = {
      ready: 'Click the world to look around  ·  Esc releases',
      locked: 'Mouse captured  ·  Esc releases',
      free: 'Cursor look  ·  Move over the scene  ·  Esc releases',
      denied: 'Mouse capture unavailable  ·  Move over the scene to look  ·  Esc then click to retry',
    }[state];
    hint.textContent = message || '';
    hint.hidden = !message;
    timer = setTimeout(() => { hint.hidden = true; }, state === 'denied' ? 6600 : 3400);
  };
  input.onLook('ready');
  return { refresh };
}
