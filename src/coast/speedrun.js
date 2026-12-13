import { CHAPTERS } from './chapters.js';
import './speedrun.css';

const key = 'pairlands.run.v1';
const last = CHAPTERS.length;
const format = ms => {
  const pad = n => String(Math.floor(n)).padStart(2, '0');
  return pad(ms / 60000) + ':' + pad(ms / 1000 % 60) + '.' + Math.floor(ms / 100 % 10);
};

async function api(body) {
  const res = await fetch('/api/speedrun', {
    signal: AbortSignal.timeout(8000),
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }),
  });
  if (!res.ok) throw Error('Server rejected request');
  return res.json();
}

export function startRun({ journey, reset, keepsake }) {
  if (!journey) return { advance() {}, invalidate() {}, clear() {} };
  const phonePractice = document.documentElement.hasAttribute('data-phone-practice');
  const clock = document.createElement('button');
  clock.id = 'run-clock';
  clock.title = 'Run times and replay (T)';
  clock.setAttribute('aria-label', clock.title);
  const value = document.createElement('span');
  const practice = document.createElement('small');
  practice.textContent = 'Practice';
  practice.hidden = true;
  clock.append(value, practice);
  const board = document.createElement('dialog');
  board.id = 'run-board';
  board.setAttribute('aria-labelledby','run-heading');
  board.innerHTML = `
    <h2 id="run-heading">Road to Dusk</h2>
    <output></output>
    <p role="status"></p>
    <form hidden><input maxlength="20" placeholder="Anonymous" aria-label="Nickname"><button>Save name</button></form>
    <p data-source></p><ol></ol>
    <footer><button data-replay>New timed run</button><button data-close>Continue</button></footer>`;
  document.body.append(clock, board);
  const find = s => board.querySelector(s);
  const status = find('[role=status]');
  const form = find('form');
  let count = journey.count, token, score, issue = '', pending = false;
  let baseline = performance.now(), frozen = null, invalid = false;
  const finished = () => count === last;
  function draw() {
    const time = format(Math.max(0, frozen ?? performance.now() - baseline));
    value.textContent = issue && !invalid ? 'Offline' : pending && !invalid ? 'Saving…' : time;
    practice.hidden = !invalid;
    if (invalid && frozen === 0) value.textContent = '—';
    find('output').textContent = issue && !invalid ? '' : (invalid ? 'Practice  ' : finished() ? 'Final time  ' : 'Elapsed  ') + time;
    if (invalid && frozen === 0) find('output').textContent = 'No recorded time';
    status.textContent = issue || (pending ? 'Awaiting server confirmation…' : score ? 'The beacon is lit. Your time is saved.' : 'The clock keeps running through menus and reloads.');
    form.hidden = !score;
  }
  function remember(state) { localStorage.setItem(key, JSON.stringify(state)); }
  function invalidate() {
    if (score || invalid) return;
    invalid = true;
    issue = phonePractice ? 'Phone practice. This time stays off the leaderboard.' : 'Unranked session. Start a new timed run to compete.';
    try { remember({ invalid: true }); } catch {}
    if (token) api({ action: 'invalidate', token }).catch(() => {});
    draw();
  }
  function offline() {
    if (invalid) return;
    issue = 'Time unconfirmed. Check the server and reload to reconnect.';
    draw();
  }
  function accept(data) {
    if (invalid) return;
    baseline = performance.now() - data.elapsed;
    if (data.score) {
      score = data.score;
      frozen = score.elapsed;
      find('input').value = score.name === 'Anonymous' ? '' : score.name;
    }
    pending = false;
    draw();
  }
  async function send(chapter) {
    if (invalid || issue) return;
    const data = await api({ action: 'advance', token, chapter });
    if (!invalid && chapter === count) {
      remember({ token });
      accept(data);
    }
  }
  async function init() {
    const query = new URLSearchParams(location.search);
    if (phonePractice || navigator.webdriver || ['debug','test','capture','clean','patch-test','teleport'].some(k=>query.has(k))) return invalidate();
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    const story = JSON.parse(localStorage.getItem('omnipair-world.story.v1') || 'null');
    if (saved?.invalid) return invalidate();
    if (!saved?.token) {
      if (count || story?.collected?.length || story?.actions?.length || story?.defeated?.length) return invalidate();
      const data = await api({ action: 'start' });
      token = data.token;
      if (invalid) { await api({ action: 'invalidate', token }); return; }
      remember({ token });
      accept(data);
    } else {
      token = saved.token;
      const expected = count;
      const data = await api({ action: 'status', token });
      if (data.chapter === expected) accept(data);
      else if (data.chapter === expected - 1 && saved.pending === expected) await send(expected);
      else invalidate();
    }
  }
  async function refresh() {
    const list = find('ol'), source = find('[data-source]');
    list.replaceChildren();
    if (phonePractice) { source.textContent = 'Practice results are temporary.'; return; }
    source.textContent = 'Loading leaderboard…';
    try {
      const { storage, scores } = await api();
      source.textContent = storage + ' · ' + (scores.length ? 'Fastest runs' : 'No finishes yet');
      for (const row of scores) {
        const li = document.createElement('li'), time = document.createElement('time');
        time.textContent = format(row.elapsed);
        li.append(time, row.name);
        if (row.id === score?.id) li.dataset.current = '';
        list.append(li);
      }
    } catch { source.textContent = 'Leaderboard unavailable. Reopen to retry.'; }
  }
  function open() {
    if(document.querySelector('dialog[open]:not(#run-board)'))return;
    if (finished() && !board.classList.contains('reunion')) {
      board.classList.add('reunion');
      // The paintings have their own space. Only the list enters second,
      // while the frozen time, replay and dismiss are immediately available.
      if(keepsake)board.classList.add('story-first');
      find('h2').textContent='Welcome home';
      const story=document.createElement('section');
      story.className='epilogue';
      if(keepsake)story.append(keepsake(true));
      const launch=document.createElement('p');
      launch.textContent='Dusk V2 · Launch date to be announced.';
      story.append(launch);
      const result=document.createElement('section');
      result.className='home-score';
      result.append(...board.children);
      board.append(story,result);
    }
    if (board.open) return;
    if (document.pointerLockElement) {
      // The game normally interprets lock loss as a request to open Options.
      document.addEventListener('pointerlockchange', e => e.stopImmediatePropagation(), { capture:true, once:true });
      document.exitPointerLock();
    }
    board.showModal();
    find('[data-close]').focus();
    refresh();
  }
  clock.onclick = open;
  window.addEventListener('keydown', e => {
    if (board.open) {
      if (e.code === 'KeyT' && !e.repeat && e.target.tagName !== 'INPUT' && !e.metaKey && !e.ctrlKey) board.close();
      e.stopImmediatePropagation();
      return;
    }
    if (e.code === 'KeyT' && !e.repeat && !e.metaKey && !e.ctrlKey && document.body.dataset.ui === 'walk') open();
  }, true);
  find('[data-close]').onclick = () => board.close();
  function clear() {
    try { localStorage.removeItem(key); } catch {}
    location.reload();
  }
  const replay = find('[data-replay]');
  function disarm() {
    delete replay.dataset.armed;
    replay.textContent = phonePractice ? 'New practice run' : 'New timed run';
    find('[data-close]').textContent = 'Continue';
  }
  if (phonePractice) disarm();
  board.onclose = disarm;
  replay.onclick = () => {
    if (!replay.dataset.armed) {
      replay.dataset.armed = 'yes';
      replay.textContent = 'Reset story, gear and chart?';
      find('[data-close]').textContent = 'Cancel';
      return;
    }
    try {
      reset();
      clear();
    } catch { status.textContent = 'Unable to reset the save. Check browser storage.'; }
  };
  form.onsubmit = async e => {
    e.preventDefault();
    try {
      accept(await api({ action: 'name', token, name: find('input').value }));
      refresh();
    } catch { status.textContent = 'Nickname not saved. Try again.'; }
  };
  let queue = init().catch(offline);
  draw();
  const ticker = setInterval(() => { if (!finished()) draw(); }, 100);
  if (finished()) { frozen = 0; queue.then(open); }
  return {
    advance() {
      if (journey.count !== count + 1) return invalidate();
      count++;
      if (!invalid && !issue) {
        pending = true;
        try { if (token) remember({ token, pending: count }); } catch { invalidate(); }
        const chapter = count;
        queue = queue.then(() => send(chapter)).catch(offline);
      }
      if (finished()) {
        clearInterval(ticker);
        frozen = performance.now() - baseline;
        // The server request is already queued. The result view never delays the next run.
        open();
        queue.then(()=>{ if(board.open)refresh(); });
      }
      draw();
    },
    invalidate, clear,
  };
}
