import * as THREE from 'three';

// One dynamic sheet of tapered, broken brush strokes. The origin stays at the
// point of contact in the world. Only the marks face the eye, so even a narrow
// side view can distinguish a glance, a cut and a perfect deflection.
const cream = [1.25,1.19,.91], gilt = [1.14,.68,.25], ember = [1,.39,.17];
const pearl = [1.08,1.19,1.2], foam = [.38,1.06,1.06], blue = [.33,.65,1.08];
const looks = {
  steel:   [cream, gilt,  ember, .292, 1],
  riposte: [cream, foam,  gilt,  .36, 1.16],
  block:   [pearl, blue,  gilt,  .242, .66],
  parry:   [pearl, foam,  gilt,  .374, 1.12],
  hit:     [pearl, foam,  blue,  .292, .88],
  magic:   [cream, gilt,  foam,  .386, .72],
};
const pi = Math.PI;
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export function makeCombatFx(group, motion = reduced()) {
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(256 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const tint = new THREE.BufferAttribute(new Float32Array(256 * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('tint', tint);
  const indices = [];
  for (let i = 0; i < 256; i += 4) indices.push(i,i+1,i+2,i+2,i+3,i);
  geometry.setIndex(indices);
  const paint = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `
      attribute vec4 tint;
      varying vec4 colour;
      void main(){
        colour=tint;
        vec4 p=modelViewMatrix[3];
        p.xyz+=position*clamp(-p.z/3.2,.18,1.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: 'varying vec4 colour; void main(){gl_FragColor=colour;}',
  });
  const splash = new THREE.Mesh(geometry, paint);
  splash.name = 'Shore contact';
  splash.frustumCulled = splash.visible = false;
  splash.renderOrder = 4;
  group.add(splash);

  let age = 0, kind, side = 1, count, size, alpha, seed;
  const bias = new THREE.Vector3();
  function point(x, y, z, colour, opacity) {
    position.setXYZ(count, bias.x+size*x, bias.y+size*y, bias.z+size*z);
    tint.setXYZW(count++, colour[0], colour[1], colour[2], alpha * opacity);
  }
  function stroke(x, y, angle, length, width, root, tip, opacity, z = 0) {
    const c = Math.cos(angle), s = Math.sin(angle);
    point(x, y, z, root, opacity * .28);
    point(x + .35*length*c - width*s, y + .35*length*s + width*c, z, root, opacity);
    point(x + length*c, y + length*s, z, tip, opacity * .72);
    point(x + .57*length*c + width*s*.67, y + .57*length*s - width*c*.67, z, root, opacity);
  }
  // Two unequal crescents of displaced paint instead of a solid full circle.
  function crescent(radius, start, turn, width, edge, light) {
    for (let i=0; i<9; i++) {
      const a = start + turn*i/9, b = start + turn*(i+1)/9;
      const w = width * Math.sin((i+.23)*pi/9);
      const v = width * Math.sin((i+.86)*pi/9);
      const r = radius + .012*Math.cos(i*3);
      point(Math.cos(a)*(r-w),Math.sin(a)*(r-w),0,edge,.07);
      point(Math.cos(a)*r,Math.sin(a)*r,0,light,.96);
      point(Math.cos(b)*radius,Math.sin(b)*radius,0,light,.94);
      point(Math.cos(b)*(radius-v),Math.sin(b)*(radius-v),0,edge,.18);
    }
  }
  function draw() {
    const [light, edge, shadow, duration, scale] = looks[kind];
    const quiet = !!motion?.matches;
    const u = age / (quiet ? .154 : duration);
    if (u >= 1) { splash.visible = false; return; }
    const t = quiet ? .1 : u;
    const defend = kind === 'parry' || kind === 'block';
    const accent = kind === 'parry' || kind === 'riposte';
    const magic = kind === 'magic';
    const sweep = kind === 'steel' || kind === 'riposte';
    const spread = 1 - Math.pow(1-t, 3);
    const tilt = defend ? .23 : kind === 'riposte' ? .91 : sweep ? .62*side : .94;
    count = 0;
    size = scale * (quiet ? .68 : 1);
    alpha = Math.min(1,(1-u)*1.72);
    if (defend || kind === 'hit') {
      const r = .37 + spread*.67;
      crescent(r, .62 + t*.32, 2.27, .119*(1-t), edge, light);
      if (accent) crescent(r*.96, -.46 + t*.38, -2.13, .069*(1-t), shadow, edge);
    }
    if (!magic && t < .55) {
      const s = 1 - t/.55;
      const reach = sweep ? 1.13 : .69;
      // The leading slash is already visible on the very first held frame.
      for (let i=0;i<4;i++) {
        const angle = tilt + i*pi/2;
        const length = ((i%2) ? .34 : reach) * (.75+.25*s);
        stroke(0,0,angle,length,.096*s,light,edge,s,.01);
        stroke(0,0,angle,length*.86,.032*s,light,light,s,.018);
      }
      stroke(-.12,0,.06,.26,.119*s,light,light,s,.019);
    }
    const n = quiet ? 4 : accent ? 19 : magic ? 10 : 12;
    for (let i=0; i<n; i++) {
      const a = i*2.39996 + seed;
      const drift = Math.sin(i*13.09 + seed);
      const r = (.105 + spread*(.86+.38*drift)) * (magic ? .68 : 1);
      const x = r*Math.cos(a), y = r*Math.sin(a) + (magic ? .98*t : .38*t - .75*t*t);
      const angle = magic ? pi*.5+.24*drift : a - .67*t*Math.cos(a);
      const len = (.267 + .132*drift) * (1-t*.72);
      stroke(x,y,angle,len,.029+.011*drift, i%3 ? light : edge, i%3 ? edge : shadow,.97,.16*drift);
      if (!quiet && i%3 === 1) stroke(x+.04,y-.063,angle,.47*len,.015,edge,shadow,.81);
    }
    geometry.setDrawRange(0, count*1.5);
    position.needsUpdate = tint.needsUpdate = true;
    splash.visible = true;
  }

  return {
    burst(position, type = false, height = 1.18, attacker) {
      // Preserve false for stations, true for legacy parries.
      const afterParry = splash.visible && kind === 'parry';
      if (type === true) kind = afterParry ? 'riposte' : 'parry';
      else if (type === false) kind = height === 1.18 ? 'steel' : 'magic';
      else kind = type;
      if (!Object.hasOwn(looks,kind)) kind = 'magic';
      const p = splash.position;
      p.copy(position);
      p.y += height;
      // The centre of a large beast can be buried inside its body, directly
      // behind the Wanderer's hat. Paint the near face where the blade or
      // raised off-hand meets it. The staff lands on centre from range.
      const defend = kind === 'parry' || kind === 'block';
      bias.set(0,0,0);
      if (defend) bias.set(-.76,.34,attacker ? .19 : 1.13);
      else if (kind === 'hit') bias.set(.06,.04,.28);
      else if (kind !== 'magic') bias.set(.54,.33,attacker ? .35 : .93);
      if (attacker) {
        const dx = attacker.x-position.x, dz = attacker.z-position.z;
        const d = Math.hypot(dx,dz);
        // Shield sparks belong to the guard, steel and sorcery to the target.
        const toward = defend ? Math.max(d-.76,d*.46) : Math.min(.48,d*.4);
        if (d>.001) {
          p.x += dx*toward/d;
          p.z += dz*toward/d;
          p.y += (attacker.y-position.y)*toward/d;
        }
      }
      if (kind === 'steel') side *= -1;
      seed = Math.random() * pi;
      age = 0;
      draw();
    },
    clear() { splash.visible = false; },
    update(dt) {
      if (!splash.visible) return;
      age += dt;
      draw();
    },
  };
}
