import {createGallery} from './memory-gallery.js';
import { CHAPTERS, LAUNCH_DATE } from './chapters.js';
import { createCombatHud } from './combat-hud.js';
import './journey.css';

export function createJourneyUi(journey, adventure, player) {
  const hud = document.createElement('div');
  hud.id = 'adventure-hud';
  hud.innerHTML = `
    <section class="adventure-objective" aria-label="Current objective">
      <p class="adventure-region"></p>
      <h2 class="adventure-title"></h2>
      <p class="adventure-task"></p>
      <p class="touch-feedback" role="status"></p>
      <p class="adventure-pack" aria-live="polite" aria-atomic="true"></p>
      <div class="adventure-position" hidden>
        <p data-position-text></p>
        <div class="adventure-position-track" role="meter" aria-valuemin="0" aria-valuemax="100"><i></i></div>
      </div>
      <div class="adventure-bearing"><span class="adventure-arrow" aria-hidden="true">↑</span><span class="adventure-distance"></span></div>
    </section>
    <div class="adventure-reticle" aria-hidden="true"></div>
    <p class="adventure-combat-cue"></p>
    <section class="adventure-boss" hidden aria-label="Hollow Warden">
      <p><span data-boss-name>Hollow Warden</span> <span data-phase></span></p>
      <div class="adventure-boss-bar" role="meter" aria-label="Hollow Warden health" aria-valuemin="0"><i></i></div>
      <p data-move></p>
    </section>
    <section class="adventure-memory" hidden aria-label="Recovered memory">
      <p data-memory-era></p><h2 data-memory-title></h2><p data-memory-text></p>
    </section>
    <p class="adventure-subtitle"></p>
    <p class="adventure-prompt"></p>
    <div class="adventure-impact" aria-hidden="true"></div>
    <div class="adventure-title-card" aria-hidden="true"><img alt="" src="${import.meta.env.BASE_URL}brand/pairlands-logo.svg"><p>An Omnipair adventure</p></div>
    <div class="adventure-finale" hidden><p>The beacon is lit</p><h1>Dusk V2</h1><p>${LAUNCH_DATE ? `Launch · ${LAUNCH_DATE}` : 'Launch date to be announced'}</p></div>`;
  const combatHud = createCombatHud(player);
  combatHud.footer.style.setProperty('--action-icons', `url("${import.meta.env.BASE_URL}hud/action-icons.webp")`);
  hud.appendChild(combatHud.footer);
  document.body.classList.add('adventure-mode');
  document.body.appendChild(hud);
  const find = (selector) => hud.querySelector(selector);
  const region = find('.adventure-region'), title = find('.adventure-title'), task = find('.adventure-task');
  const bearing = find('.adventure-bearing'), arrow = find('.adventure-arrow'), meters = find('.adventure-distance');
  const feedback = find('.touch-feedback');
  const subtitle = find('.adventure-subtitle'), prompt = find('.adventure-prompt');
  const pack = find('.adventure-pack'), position = find('.adventure-position'), positionText = find('[data-position-text]'), positionBar = find('.adventure-position-track');
  const memory = find('.adventure-memory'), memoryEra = find('[data-memory-era]'), memoryTitle = find('[data-memory-title]'), memoryText = find('[data-memory-text]');
  const gallery = createGallery(memory);
  const finale = find('.adventure-finale'), combatCue = find('.adventure-combat-cue');
  const boss = find('.adventure-boss'), bossBar = find('.adventure-boss-bar'), bossMove = find('[data-move]'), bossPhase = find('[data-phase]'), bossName = find('[data-boss-name]');
  // The title card shows for a few seconds once the loading screen has gone, or until a key is pressed.
  const titleCard = find('.adventure-title-card');
  const quantity = (n, item) => n + ' ' + item + (n === 1 ? '' : 's');
  let titleFrom = 0;
  const dropTitle = () => { if (titleFrom && performance.now() - titleFrom > 900) titleCard.classList.add('gone'); };
  addEventListener('keydown', dropTitle);
  addEventListener('mousedown', dropTitle);
  const text = (element, value) => { if (element.textContent !== value) element.textContent = value; };

  return {
    update(yaw, excursion) {
      const state = adventure.status();
      const count = journey.count;
      const chapter = journey.current;
      const feet = player.feet;
      if(hud.dataset.stage!==String(count))hud.dataset.stage=count;
      text(region, excursion?.region || journey.region.name + ' · ' + Math.min(count + 1, CHAPTERS.length) + ' / ' + CHAPTERS.length);
      text(title, excursion?.title ?? chapter?.name ?? 'The coast is free');
      text(task, excursion ? excursion.task : state.task);
      text(subtitle, state.subtitle);
      text(feedback, state.memory ? '' : state.subtitle);
      text(prompt, excursion ? excursion.prompt || '' : state.prompt);
      if (!titleFrom && !document.getElementById('loading')) titleFrom = performance.now();
      if (titleFrom && performance.now() - titleFrom > 5200) titleCard.classList.add('gone');
      const supply = count === 6 ? quantity(state.dawn, 'dawn shard') : quantity(state.shards, 'shard');
      const seals = count !== 6 ? ' · ◉ ' + quantity(state.seals, 'seal') : '';
      const pledge = state.collateral && count === 3 && !state.loan ? ' · ' + state.collateral + ' locked' : '';
      text(pack, count > 0 || state.shards ? '◆ ' + supply + seals + pledge : '');
      const { loan, leverage } = state;
      position.hidden = !loan && !leverage;
      if (loan) {
        // the tide clock: the bar empties as the loan runs out
        const left = 100 * loan.left / loan.total;
        text(positionText, `⌛ ${loan.clock}  ·  ${state.collateral} locked  ·  Owe ${state.debt} seals`);
        positionBar.style.setProperty('--position-health', `${left}%`);
        positionBar.setAttribute('aria-label', 'Time left to repay');
        positionBar.setAttribute('aria-valuenow', Math.round(left));
        positionBar.setAttribute('aria-valuetext', `${loan.clock} left to repay`);
        position.classList.toggle('endangered', loan.left < 30);
      } else if (leverage) {
        // the bet: the bar is how far health stands above the liquidation line
        const margin = Math.max(0, Math.min(100, 100 * (state.hp - leverage.line) / (state.maxHp - leverage.line)));
        text(positionText, `${leverage.side} ${leverage.times}× · ${leverage.stake} shards staked · liquidated below ${leverage.line} HP`);
        positionBar.style.setProperty('--position-health', `${margin}%`);
        positionBar.setAttribute('aria-label', 'Health above the liquidation line');
        positionBar.setAttribute('aria-valuenow', Math.round(margin));
        positionBar.setAttribute('aria-valuetext', `${Math.round(margin)} percent above the liquidation line`);
        position.classList.toggle('endangered', margin < 34);
      }
      gallery(count,state);
      memory.hidden = !state.memory;
      hud.classList.toggle('recalling', !!state.memory);
      if (state.memory) {
        text(memoryEra, state.memory.era + (document.body.classList.contains('shore-fingers') ? ' · Memory' : ' · L for memories'));
        text(memoryTitle, state.memory.title);
        text(memoryText, state.memory.text);
      }
      combatHud.update(state);
      text(combatCue, state.combatCue);
      boss.hidden = !state.boss;
      if (state.boss) {
        const { name, hp, maxHp, phase, move, unblockable } = state.boss;
        text(bossName, name);
        bossBar.setAttribute('aria-valuemax', maxHp);
        bossBar.setAttribute('aria-valuenow', hp);
        bossBar.style.setProperty('--boss-hp', `${100 * hp / maxHp}%`);
        text(bossPhase, ['', 'I', 'II', 'III'][phase] ?? '');
        text(bossMove, move);
        bossMove.classList.toggle('unblockable', unblockable);
      }
      hud.style.setProperty('--impact', state.hurtFlash);
      hud.classList.toggle('armed', !!state.weapon);
      finale.hidden = true;
      hud.classList.toggle('in-finale', state.finale);
      const target=excursion ? excursion.target : state.target;
      bearing.hidden = !target;
      if (!target) return;
      const x = target.x - feet.x, z = target.z - feet.z;
      const distance = Math.round(Math.hypot(x, z));
      arrow.style.transform = `rotate(${yaw - Math.atan2(x, z)}rad)`;
      text(meters, distance + ' m');
    },
  };
}
