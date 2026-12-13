// M opens the coast chart. The adventure uses an elevation chart so distant
// landmarks stay readable through sea fog. The stone tour keeps its aerial view.
import * as THREE from 'three';
import './map.css';
import { symbolMarkup } from './brand.js';
import { slot } from './hud.js';
import { shoreAt } from './land.js';

// the part of the world the picture shows: x east, z south, in metres. North (-z) is up and the sea is on the left.
const AREA = { x0: -150, x1: 335, z0: -250, z1: 350 };
const HIGH = 1600; // how high the eye hangs: far enough that the picture is all but flat
const FADE = 320; // ms the screen takes to go dark, and a little longer to come back

const ARCH_GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V11a9 9 0 0 1 18 0v10h-5v-9a4 4 0 0 0-8 0v9z" fill="currentColor"/></svg>';
const START_GLYPH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>';

const el = (tag, cls, html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.innerHTML = html;
  return e;
};
// a control the mouse can press without it ever holding the keyboard's focus
const control = (e) => { e.tabIndex = -1; e.addEventListener('mousedown', (ev) => ev.preventDefault()); return e; };

/**
 * places: [{ id, name, x, z, kind: 'product' | 'great' | 'arch' | 'start', accent, icon (markup), go: { x, z, fx, fz } }]
 * paint(camera): draws the world through that camera to the page's canvas, as a frame of the walk does.
 * canvas: the page's canvas, read straight after paint.
 * heightAt(x, z): the ground, so a marker sits where its thing stands.
 * place(go): puts him at go.x, go.z facing go.fx, go.fz.
 * onOpen(open), onTravel(id): told when the map opens or shuts and when he has been taken somewhere.
 */
export function createMap({ places, paint, canvas, heightAt, place, onOpen, onTravel, regions = [] }) {
  const campaign = regions.length > 0;
  const root = el('div', '', `
    <div class="map-card">
      <div class="map-head"><span class="map-title">${symbolMarkup('omni-mark')}<span class="map-region-name">The headland</span></span><span class="map-keys"><b>M</b> close · arrows, <b>Enter</b> to travel</span></div>
      <div class="map-frame"><canvas class="map-picture"></canvas><div class="map-pins"></div></div>
    </div>`);
  root.id = 'omni-map';
  root.classList.toggle('coast-chart', campaign);
  const close = control(el('button', 'map-close', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'));
  close.setAttribute('aria-label', 'Close the map');
  root.querySelector('.map-head').appendChild(close);
  const button = control(el('button', 'omni-corner map-open', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span>M</span>'));
  button.setAttribute('aria-label', 'Map (M)');
  const fade = el('div', '');
  fade.id = 'omni-fade';
  document.body.append(root, fade);
  slot('tr').appendChild(button);

  const frame = root.querySelector('.map-frame');
  const name = root.querySelector('.map-region-name');
  const areas = [{ id: 'overview', name: 'The headland', area: AREA }, ...regions];
  let district = areas[0];
  const tabs = regions.length ? el('div', 'map-tabs') : null;
  const areaButtons = tabs ? areas.map((region, i) => {
    const b = el('button', '', i ? region.name : 'Overview');
    b.type = 'button';
    b.setAttribute('aria-pressed', i === 0);
    b.addEventListener('click', () => chooseArea(region.id));
    tabs.appendChild(b);
    return b;
  }) : [];
  if (tabs) frame.before(tabs);
  const picture = root.querySelector('.map-picture');
  const pins = root.querySelector('.map-pins');
  const route = el('nav', 'chart-route');
  route.setAttribute('aria-label', 'Travel destinations');
  if (campaign) {
    frame.after(route);
    frame.append(el('div', 'chart-north', 'N'));
    root.querySelector('.map-keys').innerHTML = '<b>↑ ↓</b> choose · <b>Enter</b> travel · <b>M</b> close';
  }
  const stops = campaign ? places.map((p, i) => {
    const stop = el('button', '', '<span>' + (p.icon ?? (p.kind === 'arch' ? ARCH_GLYPH : START_GLYPH)) + '</span>');
    stop.type = 'button';
    stop.append(p.name);
    stop.setAttribute('aria-label', 'Travel to ' + p.name);
    stop.addEventListener('click', () => travel(p.id));
    stop.addEventListener('focus', () => select(i));
    stop.addEventListener('mouseenter', () => select(i));
    route.append(stop);
    return stop;
  }) : [];
  const markers = places.map((p, i) => {
    const m = control(el('button', `map-pin map-${p.kind}`, `<span class="pin-face" style="--accent: ${p.accent}">${p.icon ?? (p.kind === 'arch' ? ARCH_GLYPH : START_GLYPH)}</span><span class="pin-name">${p.name}</span>`));
    m.setAttribute('aria-label', p.name);
    m.addEventListener('mouseenter', () => select(i, true));
    m.addEventListener('click', () => travel(p.id));
    pins.appendChild(m);
    return m;
  });
  const me = el('div', 'map-me', '<svg class="me-arrow" viewBox="0 0 20 24" aria-hidden="true"><path d="M10 2l8 19-8-5-8 5z" fill="currentColor" stroke="#0c0c0c" stroke-width="2" stroke-linejoin="round"/></svg>');
  pins.appendChild(me);

  const camera = new THREE.PerspectiveCamera(10, 1, HIGH - 200, HIGH + 100);
  camera.up.set(0, 0, -1);
  function chooseArea(id) {
    const i = areas.findIndex((region) => region.id === id);
    if (i < 0 || areas[i] === district || areas[i].available?.() === false) return;
    district = areas[i];
    name.textContent = district.name;
    areaButtons.forEach((b, index) => b.setAttribute('aria-pressed', index === i));
    if (isOpen) { render(); select(-1); }
  }
  const v = new THREE.Vector3();
  // the share of the canvas's width and height the area takes
  const crop = { w: 1, h: 1 };

  // A fixed-scale chart from the same height field as the walk. Cache the
  // relief, then draw only the route and leaders each time the book opens.
  const relief = el('canvas', '');
  let chartKey, scale, cxWorld, czWorld, chartWidth, chartHeight, hereX, hereZ;
  function drawChart() {
    const w = frame.clientWidth, h = frame.clientHeight;
    if (!w || !h) return;
    chartWidth = w;
    chartHeight = h;
    const {x0,x1,z0,z1} = district.area;
    cxWorld = (x0 + x1) / 2;
    czWorld = (z0 + z1) / 2;
    scale = Math.min((w - 24) / (x1 - x0), (h - 24) / (z1 - z0));
    const key = district.id + '/' + w + '/' + h;
    if (key !== chartKey) {
      chartKey = key;
      const resolution = Math.min(1.5, 500 / Math.max(w, h));
      const width = relief.width = Math.round(w * resolution);
      const height = relief.height = Math.round(h * resolution);
      const g = relief.getContext('2d');
      const ink = g.createImageData(width, height);
      const sea = [35, 67, 92], shoals = [46, 137, 144], foam = [135, 207, 188];
      const beach = [246, 207, 142], meadow = [175, 165, 106], hill = [98, 121, 98];
      let seed = 91;
      for (let j = 0, k = 0; j < height; j++) {
        const z = czWorld + (j / height - 0.5) * h / scale;
        for (let i = 0; i < width; i++, k += 4) {
          const x = cxWorld + (i / width - 0.5) * w / scale;
          const y = heightAt(x, z);
          // The sea floor has abrupt steps where terrain patches meet.
          // Trace soundings by distance from dry land, as the surf does.
          const depth = y < 0.6 ? shoreAt(x, z) : -1;
          const color = depth > 34 ? sea : depth > 7 ? shoals : depth >= 0 ? foam :
            y < 4 ? beach : y < 21 ? meadow : hill;
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          const grain = (seed >>> 28) - 8;
          const tint = grain + (depth >= 0
            ? (depth < 34 ? 19 - depth * 1.1 : 60 - depth) + (depth < 50 && depth % 12 < 1 ? 15 : 0)
            : THREE.MathUtils.clamp((y - heightAt(x - 2, z - 2)) * 7, -46, 39) + (y % 5 < 0.32 ? -15 : y * 0.6));
          ink.data[k] = color[0] + tint;
          ink.data[k+1] = color[1] + tint;
          ink.data[k+2] = color[2] + tint;
          ink.data[k+3] = 255;
        }
      }
      g.putImageData(ink, 0, 0);
    }
    picture.width = w * 2;
    picture.height = h * 2;
    const ctx = picture.getContext('2d');
    ctx.scale(2, 2);
    ctx.drawImage(relief, 0, 0, w, h);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 5]);
    ctx.lineCap = 'round';
    let previous;
    const current = places.findLast(p => p.kind === 'chapter' && p.available());
    for (const p of places) {
      p.at = spot(p.x, p.z);
      if (p.kind !== 'chapter') continue;
      if (previous) {
        ctx.beginPath();
        ctx.moveTo(previous[0] * w, previous[1] * h);
        ctx.lineTo(p.at[0] * w, p.at[1] * h);
        ctx.strokeStyle = p.available() ? '#ffe6a9' : '#2b234b94';
        ctx.stroke();
      }
      previous = p.at;
    }

    // Give every target its own 44 px square. Displace crowded pins sideways
    // first so north/south order stays clear. A fine line keeps the true fix.
    const occupied = [];
    const [mx, my] = spot(hereX, hereZ);
    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ctx.fillStyle = '#ffefc5';
    places.forEach((p, i) => {
      const marker = markers[i], stop = stops[i];
      const locked = p.available?.() === false;
      const outside = p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1;
      const hidden = outside || p.kind === 'product' || (locked && p.kind !== 'chapter');
      marker.hidden = stop.hidden = hidden;
      marker.disabled = stop.disabled = locked;
      marker.classList.toggle('destination', p === current);
      stop.classList.toggle('destination', p === current);
      if (hidden) return;
      const x = p.at[0] * w, y = p.at[1] * h;
      let best = Infinity, bx, by;
      for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) {
        const a = THREE.MathUtils.clamp(x + dx * 48, 24, w - 24);
        const b = THREE.MathUtils.clamp(y + dy * 48, 24, h - 24);
        const coversPlayer = Math.abs(a - mx * w) < 30 && Math.abs(b - my * h) < 30;
        const cost = (x-a)**2 + 4.5 * (y-b)**2 + (coversPlayer ? 16000 : 0);
        if (cost >= best || occupied.some(([u,v]) => Math.abs(u-a) < 45 && Math.abs(v-b) < 45)) continue;
        best = cost; bx = a; by = b;
      }
      if (!Number.isFinite(best)) { marker.hidden = true; return; }
      occupied.push([bx, by]);
      marker.style.left = bx + 'px';
      marker.style.top = by + 'px';
      if ((x-bx)**2 + (y-by)**2 > 20 * 20) {
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      }
    });
    const currentStop = stops[places.indexOf(current)];
    if (currentStop && !currentStop.hidden) reveal(currentStop);
  }
  if (campaign) new ResizeObserver(() => { if (isOpen) drawChart(); }).observe(frame);

  /** Paints the headland from above into the map's picture, with the page's canvas as the easel. */
  function render() {
    if (district.available?.() === false) district = areas[0];
    name.textContent = district.name;
    areaButtons.forEach((button, i) => {
      button.disabled = areas[i].available?.() === false;
      button.setAttribute('aria-pressed', areas[i] === district);
      button.setAttribute('aria-label', (i ? areas[i].name : 'Overview') + (button.disabled ? ', locked' : ''));
    });
    if (campaign) return drawChart();
    const { x0, x1, z0, z1 } = district.area;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
    frame.style.setProperty('--map-w', W);
    frame.style.setProperty('--map-h', D);
    const bw = canvas.width, bh = canvas.height;
    camera.aspect = bw / bh;
    // the area fills the picture's height, or its width on a narrow screen
    const half = Math.max(D / 2, W / 2 / camera.aspect);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(half / (HIGH - 20)));
    camera.position.set(cx, HIGH, cz);
    camera.lookAt(cx, 0, cz);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    crop.h = D / 2 / half;
    crop.w = (W / 2 / half) / camera.aspect;
    const pw = Math.round(bw * crop.w), ph = Math.round(bh * crop.h);
    paint(camera);
    picture.width = pw; picture.height = ph;
    const ctx = picture.getContext('2d');
    ctx.drawImage(canvas, (bw - pw) / 2, (bh - ph) / 2, pw, ph, 0, 0, pw, ph);
    for (const region of regions) {
      if (region.available?.() !== false) continue;
      const { x0, x1, z0, z1 } = region.area;
      const a = spot(x0, z0), b = spot(x1, z1);
      ctx.fillStyle = '#25252fe8';
      ctx.fillRect(Math.min(a[0], b[0]) * pw, Math.min(a[1], b[1]) * ph, Math.abs(b[0] - a[0]) * pw, Math.abs(b[1] - a[1]) * ph);
    }
    ctx.beginPath();
    let first = true;
    for (const p of places) {
      if (p.kind !== 'chapter') continue;
      const [a, b] = spot(p.x, p.z);
      if (first) ctx.moveTo(a * pw, b * ph);
      else ctx.lineTo(a * pw, b * ph);
      first = false;
    }
    ctx.strokeStyle = 'rgba(251, 249, 247, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    places.forEach((p, i) => {
      p.at = spot(p.x, p.z);
      markers[i].hidden = p.at.some((n) => n < 0.025 || n > 0.975);
      markers[i].disabled = p.available?.() === false;
      markers[i].style.left = `${(p.at[0] * 100).toFixed(2)}%`;
      markers[i].style.top = `${(p.at[1] * 100).toFixed(2)}%`;
    });
  }
  // where a point on the ground falls in the picture, 0..1 across and down
  function spot(x, z) {
    if (campaign) return [0.5 + (x - cxWorld) * scale / chartWidth, 0.5 + (z - czWorld) * scale / chartHeight];
    v.set(x, heightAt(x, z), z).project(camera);
    return [(v.x / crop.w) * 0.5 + 0.5, 0.5 - (v.y / crop.h) * 0.5];
  }

  let isOpen = false, chosen = -1, busy = false;
  function reveal(stop) {
    if (stop.offsetTop < route.scrollTop) route.scrollTop = stop.offsetTop;
    else if (stop.offsetTop + stop.offsetHeight > route.scrollTop + route.clientHeight)
      route.scrollTop = stop.offsetTop + stop.offsetHeight - route.clientHeight;
  }
  function select(i, scroll = false) {
    chosen = i;
    markers.forEach((m, k) => m.classList.toggle('on', k === i));
    if (campaign) {
      stops.forEach((m, k) => m.classList.toggle('on', k === i));
      if (scroll && i >= 0) reveal(stops[i]);
    }
  }
  function setOpen(on, region) {
    if (on === isOpen) return;
    isOpen = on;
    if (on) {
      if (document.pointerLockElement) document.exitPointerLock?.();
      route.scrollTop = 0;
      if (campaign) {
        const { x0, x1, z0, z1 } = district.area;
        if (region) district = areas.find(a => a.id === region) ?? areas[0];
        else if (hereX < x0 || hereX > x1 || hereZ < z0 || hereZ > z1) district = areas[0];
      }
      render();
      select(-1);
    }
    root.classList.toggle('on', on);
    button.classList.toggle('on', on);
    onOpen?.(on);
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /** Takes him to place `id`: dark, put down, light again. Resolves once he is there. */
  async function travel(id) {
    const p = places.find((q) => q.id === id);
    if (!p || busy || p.available?.() === false) return false;
    busy = true;
    fade.classList.add('on');
    await wait(FADE);
    place(p.go);
    setOpen(false);
    onTravel?.(id);
    await wait(80);
    fade.classList.remove('on');
    busy = false;
    return true;
  }

  // the arrows step to the nearest marker that lies that way
  function step(dx, dy) {
    if (campaign) {
      const open = stops.flatMap((stop, i) => stop.hidden || stop.disabled ? [] : [i]);
      if (!open.length) return;
      const n = open.indexOf(chosen);
      select(open[n < 0 ? 0 : (n + (dx || dy) + open.length) % open.length], true);
      stops[chosen].focus({preventScroll:true});
      return;
    }
    if (chosen < 0) { select(markers.findIndex((m) => !m.hidden && !m.disabled)); return; }
    const [a0, b0] = places[chosen].at;
    let best = -1, bestScore = Infinity;
    places.forEach((p, i) => {
      if (i === chosen || markers[i].hidden || markers[i].disabled) return;
      const da = p.at[0] - a0, db = p.at[1] - b0;
      const along = da * dx + db * dy;
      if (along <= 0.001) return;
      const score = along + 2 * Math.abs(da * dy - db * dx);
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) select(best);
  }
  const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat) { setOpen(!isOpen); return; }
    if (!isOpen) return;
    if (ARROWS[e.code]) { e.preventDefault(); step(...ARROWS[e.code]); }
    else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && chosen >= 0 && !tabs?.contains(e.target)) { e.preventDefault(); travel(places[chosen].id); }
  });
  button.addEventListener('click', () => setOpen(!isOpen));
  close.addEventListener('click', () => setOpen(false));

  return {
    get isOpen() { return isOpen; },
    open: (region) => { if (isOpen && region) chooseArea(region); else setOpen(true, region); },
    close: () => setOpen(false),
    travel,
    /** Each frame: where he is and which way he faces, drawn only while the map is up. */
    update(x, z, yaw) {
      hereX = x;
      hereZ = z;
      if (!isOpen) return;
      const [a, b] = spot(x, z);
      me.style.left = `${(a * 100).toFixed(2)}%`;
      me.style.top = `${(b * 100).toFixed(2)}%`;
      me.style.setProperty('--turn', `${Math.PI - yaw}rad`);
    },
    places,
  };
}
