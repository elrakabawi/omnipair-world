import './mobile-entry.css';

// Touch capability alone includes laptops with a digitizer. A small desktop
// window is still a desktop. Mouse-equipped hybrids switch inputs in touch.js.
export function handheld() {
  if (!navigator.maxTouchPoints) return false;
  const ua = navigator.userAgent;
  const applePad = /MacIntel/.test(navigator.platform) && navigator.maxTouchPoints > 1;
  const mobile = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  if (mobile || applePad) return true;
  if (/Windows NT|CrOS/.test(ua) || matchMedia('(any-pointer:fine), (any-hover:hover)').matches) return false;
  return matchMedia('(pointer:coarse) and (hover:none)').matches && Math.min(screen.width, screen.height) <= 1024;
}

export function fitPhone() {
  const viewport = document.querySelector('meta[name="viewport"]');
  if (viewport && !viewport.content.includes('viewport-fit')) viewport.content += ', viewport-fit=cover';
  document.documentElement.classList.add('shore-device');
}

// Fullscreen and rotation are optional. A browser that leaves a promise
// pending must never trap the player behind the entry screen.
async function wideView(stillWaiting) {
  const root=document.documentElement;
  try {
    if(!document.fullscreenElement && root.requestFullscreen && document.fullscreenEnabled!==false) {
      await root.requestFullscreen({navigationUI:'hide'});
    }
  } catch {}
  if(!stillWaiting())return;
  try { await screen.orientation?.lock?.('landscape'); } catch {}
}

export function enterShore(journey, begin, unlock) {
  const gate = document.createElement('dialog');
  gate.id = 'shore-gate';
  gate.setAttribute('aria-label','Enter Pairlands');
  gate.innerHTML = `
    <section>
      <img src="brand/pairlands-logo.svg" alt="Pairlands · The Road to Dusk">
      <p class="wide-guide">Move on the left · Look on the right</p>
      <p class="turn-guide"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 13A12 12 0 0 1 16 3l-3 3m3-3-3-2M28 19a12 12 0 0 1-12 10l3-3m-3 3 3 2"/><rect x="5" y="10" width="22" height="12" rx="2" transform="rotate(-36 16 16)"/><path d="M23 10l1 2"/></svg>Turn your phone for a wider view</p>
      <button type="button" id="shore-enter"><i></i><span></span><i></i></button>
      <button type="button" id="shore-browser"><span class="wide-guide">Stay in browser</span><span class="turn-guide">Play upright</span></button>
    </section>`;
  gate.querySelector('#shore-enter span').textContent = journey.count === 7 ? 'View the ending' : journey.count ? 'Continue the journey' : 'Enter Pairlands';
  document.body.append(gate);
  let waiting=false;
  const start = async wide => {
    if (!gate.open || wide&&waiting) return;
    unlock();
    if(wide){
      waiting=true;
      gate.querySelector('#shore-enter').disabled=true;
      // Continue in browser stays available while either API is pending.
      let fallback;
      await Promise.race([wideView(()=>gate.open),new Promise(done=>{fallback=setTimeout(done,1500);})]);
      clearTimeout(fallback);
      // Let the resized viewport reach the renderer before starting the clock.
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      if(!gate.open)return;
    }
    gate.close();
    gate.remove();
    window.removeEventListener('keydown', blockKeys, true);
    begin();
  };
  function blockKeys(e) {
    // The map and attack shortcuts must not fire before the clock starts.
    if (e.code === 'Escape') { e.preventDefault(); start(false); }
    if (e.code !== 'Tab') e.stopImmediatePropagation();
  }
  addEventListener('keydown', blockKeys, true);
  gate.querySelector('#shore-enter').onclick = () => start(true);
  gate.querySelector('#shore-browser').onclick = () => start(false);
  gate.oncancel = e => { e.preventDefault(); start(false); };
  gate.showModal();
}
