import { MAX_HP } from './adventure.js';
import './combat-hud.css';

const ACTIONS = [
  { id: 'sword', key: '1', name: 'Shoreblade' },
  { id: 'staff', key: '2', name: 'Ember Staff' },
  { id: 'dodge', key: 'Q', name: 'Dodge roll' },
  { id: 'parry', key: 'RMB', name: 'Shield' },
];

const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
const setAttr = (node, attr, value) => { if (node.getAttribute(attr) !== String(value)) node.setAttribute(attr, value); };
const setStyle = (node, property, value) => { if (node.style.getPropertyValue(property) !== value) node.style.setProperty(property, value); };

export function createCombatHud(player) {
  const footer = document.createElement('footer');
  footer.className = 'adventure-bottom';
  footer.setAttribute('aria-label', 'Combat HUD');
  const slots = ACTIONS.map(({ id, key }) => `
    <li class="adventure-slot" data-slot="${id}">
      <span class="adventure-slot-icon" aria-hidden="true"></span>
      <span class="adventure-slot-cooldown" aria-hidden="true"></span>
      <kbd>${key}</kbd>
      <span class="adventure-rank" hidden></span>
    </li>`).join('');
  footer.innerHTML = `
    <div class="adventure-command-bar">
      <section class="adventure-vital adventure-vital-hp" aria-label="Character health">
        <div class="adventure-ward" hidden>Ward <span data-ward-value></span></div>
        <div class="adventure-vital-label"><span data-health-label>Health</span><span data-health-value>${MAX_HP} / ${MAX_HP}</span></div>
        <div class="adventure-track adventure-health" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="${MAX_HP}" aria-valuenow="${MAX_HP}"><b></b><i></i></div>
      </section>
      <section class="adventure-equipment" aria-label="Equipment and abilities">
        <div class="adventure-equipment-label">
          <p class="adventure-weapon">Unarmed</p>
          <span class="adventure-embers" hidden><i aria-hidden="true"></i><span data-embers></span></span>
        </div>
        <ul class="adventure-slots">${slots}</ul>
      </section>
      <section class="adventure-vital adventure-vital-stamina" aria-label="Character stamina">
        <div class="adventure-vital-label"><span data-stamina-label>Stamina</span><span data-stamina-value>100 / 100</span></div>
        <div class="adventure-track adventure-stamina" role="meter" aria-label="Stamina" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i></i></div>
      </section>
    </div>
    <p class="adventure-keys"></p>`;
  const find = (selector) => footer.querySelector(selector);
  const health = find('.adventure-health'), healthValue = find('[data-health-value]'), healthLabel = find('[data-health-label]');
  const ward = find('.adventure-ward'), wardValue = find('[data-ward-value]');
  const stamina = find('.adventure-stamina'), staminaValue = find('[data-stamina-value]');
  const staminaLabel = find('[data-stamina-label]'), weapon = find('.adventure-weapon'), keys = find('.adventure-keys');
  const embers = find('.adventure-embers'), emberValue = find('[data-embers]');
  const slotNodes = Object.fromEntries(ACTIONS.map(({ id, name, key }) => {
    const node = find(`[data-slot="${id}"]`);
    return [id, { name, key, node, rankLabel: node.querySelector('.adventure-rank') }];
  }));

  function showSlot(id, { locked = false, selected = false, active = false, available = true, cooldown = 0, rank = 0 }) {
    const { node, name, key, rankLabel } = slotNodes[id];
    node.classList.toggle('locked', locked);
    node.classList.toggle('equipped', selected);
    node.classList.toggle('active', active);
    node.classList.toggle('unavailable', !available);
    setStyle(node, '--cooldown', `${Math.round(100 * cooldown)}%`);
    const status = locked ? 'locked' : selected ? 'equipped' : active ? 'active' : cooldown > 0 ? 'recovering' : available ? 'ready' : 'unavailable';
    rankLabel.hidden = rank === 0;
    if (rank) setText(rankLabel, `+${rank}`);
    setAttr(node, 'aria-label', `${key}, ${name}${rank ? ` +${rank}` : ''}, ${status}`);
  }

  return {
    footer,
    update(state) {
      const { hp, maxHp, hpTrail, guard, shaken } = state;
      setAttr(health, 'aria-valuenow', hp);
      setStyle(health, '--resource', `${100 * hp / maxHp}%`);
      setStyle(health, '--health-trail', `${Math.round(100 * hpTrail / maxHp)}%`);
      setText(healthValue, `${hp} / ${maxHp}`);
      const critical = hp <= maxHp * 0.3;
      health.classList.toggle('warning', hp <= maxHp * 0.6 && !critical);
      health.classList.toggle('low', critical);
      setText(healthLabel, critical ? 'Critical HP' : 'Health');
      setAttr(health, 'aria-valuetext', `${hp} of ${maxHp}${critical ? ', critical' : ''}`);
      setStyle(footer, '--low-health', critical ? String(0.32 + 0.68 * (1 - hp / (maxHp * 0.3))) : '0');
      ward.hidden = guard === 0 && !shaken;
      setText(wardValue, String(guard));

      const { level, infinite, exhausted } = player.stamina;
      const points = Math.round(level * 100);
      setAttr(stamina, 'aria-valuenow', points);
      setAttr(stamina, 'aria-valuetext', infinite ? 'Infinite stamina' : `${points} of 100${exhausted ? ', recovering' : ''}`);
      setStyle(stamina, '--resource', `${points}%`);
      stamina.classList.toggle('exhausted', exhausted);
      setText(staminaLabel, exhausted ? 'Recovering' : 'Stamina');
      setText(staminaValue, infinite ? '∞' : `${points} / 100`);

      const weaponName = state.weapon || 'Unarmed';
      setText(weapon, state.weaponId === 'sword' && state.swordRank ? `${weaponName} +${state.swordRank}` : weaponName);
      embers.hidden = !state.weapon || state.embers === 0;
      setText(emberValue, `${state.embers} ${state.embers === 1 ? 'ember' : 'embers'}`);
      const action = state.weapon ? 'R / click attack' : 'WASD move';
      setText(keys, `${action} · Shift dash / hold to sprint · C slide · E interact · M map`);
      showSlot('sword', { locked: !state.weapon, selected: state.weaponId === 'sword', rank: state.swordRank });
      showSlot('staff', { locked: !state.staffUnlocked, selected: state.weaponId === 'staff' });
      showSlot('dodge', { active: state.rolling, available: player.canRoll && state.canDodge, cooldown: player.rollCooldown });
      showSlot('parry', { locked: !state.weapon, active: state.parrying || state.shieldUp, available: state.canParry, cooldown: state.parryCooldown, rank: state.shieldRank });
    },
  };
}
