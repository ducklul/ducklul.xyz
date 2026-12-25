// The worlds the duck passes through. Each returns { g, pop(k), tick(t, k) }:
// k runs 0 to 1 as the world assembles itself.
import * as T from './vendor/three.min.js';
import { U, ell, cap, mix, sculpt, ink, flat, cel, poly, round, slab, brick, crowd } from './toon.js';
import { crowdDuck, INK } from './duck.js';

const G = T.Group, V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
const clamp = x => Math.min(1, Math.max(0, x));
export const back = x => { x = clamp(x); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };
const at = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const plain = (geo, c) => { const m = new T.Mesh(geo, flat(c)); m.frustumCulled = false; return m; };
const ground = (c, size = 400) => at(plain(new T.PlaneGeometry(size, size), c), 0, 0, 0, -PI / 2);
const stagger = (items, k, each = 0.5) => items.forEach((o, i) => { const s = back((k - (i / items.length) * (1 - each)) / each); o.scale.setScalar(Math.max(1e-3, s) * (o.userData.s || 1)); });
const ring = (r, w, c) => at(plain(new T.RingGeometry(r - w, r, 48), c), 0, 0, 0, -PI / 2);
const ball = new T.SphereGeometry(1, 24, 16);

/* 0. The wordmark. The gap over "uc" is the duck's seat. */
const arc = (s, x, y, r, a, b, cw) => s.absarc(x, y, r, a * PI / 180, b * PI / 180, cw);
const glyph = {
  l: () => round(0.5, 1.72, 0.07, 0.25, 0.86),
  u() { const s = new T.Shape(); s.moveTo(0, 1); s.lineTo(0, 0.5); arc(s, 0.5, 0.5, 0.5, 180, 270); s.lineTo(0.66, 0); arc(s, 0.66, 0.5, 0.5, 270, 360); s.lineTo(1.16, 1); s.lineTo(0.69, 1); s.lineTo(0.69, 0.42); arc(s, 0.58, 0.42, 0.11, 0, -180, true); s.lineTo(0.47, 1); return s; },
  c() { const s = new T.Shape(); s.moveTo(1.088, 0.39); arc(s, 0.6, 0.5, 0.5, -12.7, -90, true); s.lineTo(0.5, 0); arc(s, 0.5, 0.5, 0.5, 270, 90, true); s.lineTo(0.6, 1); arc(s, 0.6, 0.5, 0.5, 90, 12.7, true); s.lineTo(0.58, 0.61); arc(s, 0.58, 0.5, 0.11, 90, 270); return s; },
  d() { const s = new T.Shape(); s.moveTo(1.16, 0); s.lineTo(1.16, 1.72); s.lineTo(0.7, 1.72); s.lineTo(0.7, 1); s.lineTo(0.5, 1); arc(s, 0.5, 0.5, 0.5, 90, 270); s.lineTo(1.16, 0); s.holes.push(round(0.2, 0.36, 0.1, 0.56, 0.5, T.Path)); return s; },
  k: () => poly([[0, 0], [0.47, 0], [0.47, 0.34], [0.72, 0], [1.29, 0], [0.89, 0.53], [1.25, 1], [0.7, 1], [0.47, 0.68], [0.47, 1.72], [0, 1.72]]),
};
const adv = { d: 1.16, u: 1.16, c: 1.1, k: 1.29, l: 0.5 };
export const HERO_Y = 2;
export function hero() {
  const g = new G, letters = [], clouds = [];
  g.add(ground('#12abe0'));
  for (const ch of 'ducklul') {
    const geo = slab(glyph[ch](), 0.85, ch === 'k' ? 0 : 0.03, 16); geo.translate(-adv[ch] / 2, 0, 0);
    const o = new G, m = ink(geo, '#ffffff', '#bfeaff', { two: ['#ff3d7f', '#c4166b'] });
    o.add(m); o.userData = { ch, y: 0, v: 0, push: 0 }; g.add(o); letters.push(o);
  }
  const row = (list, s, y) => { const w = list.reduce((a, o) => a + adv[o.userData.ch] + 0.09, -0.09) * s; let x = -w / 2; for (const o of list) { const a = adv[o.userData.ch] * s; o.userData.home = V(x + a / 2, y, 0); o.userData.s = s; x += a + 0.09 * s; } };
  for (const [x, y, z, s] of [[-13, 7.5, -26, 2.2], [13, 9, -30, 2.8], [29, 6.5, -36, 2.2], [-31, 10, -44, 3], [3.5, 12.5, -44, 1.8]]) {
    const c = new G, m = cel('#ffffff', '#a8e6fb', { thr: -0.1 });
    for (const [a, b, r] of [[0, 0, 1], [1.15, -0.2, 0.78], [-1.15, -0.25, 0.72], [0.45, 0.6, 0.75], [2, -0.45, 0.45], [-1.95, -0.45, 0.42]]) { const b1 = new T.Mesh(ball, m); b1.position.set(a, Math.max(b, -0.45 + r * 0.6), 0); b1.scale.set(r, r, r * 0.5); c.add(b1); }
    c.position.set(x, y, z); c.scale.setScalar(s); c.userData = { x, s }; clouds.push(c); g.add(c);
  }
  return {
    g, letters,
    layout(tall) { const w = letters; if (tall) { row(w.slice(0, 4), 2, 5.4); row(w.slice(4), 2.95, 0); } else row(w, 2, 0); },
    pop() {},
    tick(t, k, dt, hover, intro) {
      letters.forEach((o, i) => {
        const u = o.userData, target = hover === i ? -0.55 : 0;
        u.v += ((target - u.y) * 260 - u.v * 15) * dt; u.y += u.v * dt;
        const e = back((intro - 0.18 - i * 0.055) / 0.36), h = u.home;
        o.position.set(h.x, h.y - (1 - e) * (h.y + 5), 0); o.scale.set(u.s, u.s * (1 + u.y * 0.35) * (1 + Math.max(0, 1 - e) * 0.4), u.s);
      });
      clouds.forEach((c, i) => c.position.x = c.userData.x + Math.sin(t * 0.12 + i) * 2.4);
    },
  };
}

/* 1. A set that shows this page, showing this page, showing this page. */
export function monitor(tex) {
  const g = new G, tv = new G, rect = { value: new T.Vector3(0.5, 0.5, 1) }, asp = { value: 1.6 };
  g.add(ground('#f62f75'), tv);
  const body = ink(brick(6.6, 5, 2.6, 0.7), '#fff4d9', '#ffb27a'); body.position.y = 2.95; tv.add(body);
  const bez = ink(slab(round(5.1, 3.9, 0.5), 0.3, 0.06), '#2a1a5e', '#1b1040'); at(bez, -0.45, 3.0, 1.4); tv.add(bez);
  const sg = new T.PlaneGeometry(4.6, 3.45), screen = new T.Mesh(sg, new T.ShaderMaterial({
    uniforms: { uF: { value: tex }, uR: rect, uA: asp },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uF; uniform vec3 uR; uniform float uA; varying vec2 vUv;
      void main(){ vec2 q=abs(vUv-.5)*vec2(4.6,3.45)-vec2(4.6,3.45)*.5+.34; if(length(max(q,0.))>.34) discard;
      vec2 s=vec2(uR.z*1.3333/uA,uR.z); vec2 p=uR.xy+(vUv-.5)*s; vec3 c=texture2D(uF,p).rgb;
      gl_FragColor=vec4(c,1.); }`,
  })); at(screen, -0.45, 3.0, 1.56); tv.add(screen);
  for (const [y, r, c] of [[4.5, 0.26, '#ff6a1f'], [3.75, 0.26, '#1cc8f0']]) { const k = ink(new T.CylinderGeometry(r, r, 0.25, 24), c, '#1b1040', { line: 0.7 }); at(k, 2.65, y, 1.4, PI / 2); tv.add(k); }
  for (let i = 0; i < 4; i++) tv.add(at(plain(new T.PlaneGeometry(0.62, 0.09), INK), 2.65, 2.3 - i * 0.26, 1.311));
  for (const s of [-1, 1]) tv.add(at(ink(brick(0.5, 0.7, 1.6, 0.12), '#2a1a5e', '#1b1040'), s * 2.2, 0.32, 0));
  for (const s of [-1, 1]) { const a = ink(new T.CylinderGeometry(0.05, 0.05, 2.6, 8), '#2a1a5e', '#1b1040', { line: 0.6 }); at(a, -2.35 + s * 0.55, 6.55, -0.6, 0, 0, -s * 0.42); tv.add(a); }
  return { g, rect, asp, screen, pop(k) { tv.scale.setScalar(Math.max(1e-3, back(k * 1.3))); }, tick() {} };
}

/* 2. Everyone in Duck United. */
export function united(count, half) {
  const g = new G, mats = [], q = new T.Quaternion, s = V(0.72, 0.72, 0.72), up = V(0, 1, 0), dots = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 0; mats.length < count && r < 60; r++) for (let c = -r - half; c <= r + half; c++) {
    const x = c * 2.35 + (r % 2) * 1.17 + (rnd() - 0.5) * 0.7, z = 5.5 - r * 2.2 + (rnd() - 0.5) * 0.6;
    if (Math.hypot(x, z) < 3.4 || (z > 0 && Math.abs(x) < 2.7) || mats.length >= count) continue;
    mats.push(new T.Matrix4().compose(V(x, 0, z), q.setFromAxisAngle(up, Math.atan2(-x, 26 - z) * 0.5 + 0.35 + (rnd() - 0.5) * 0.5), s)); dots.push([x, z]);
  }
  const duckies = crowd(crowdDuck(), mats), sh = new T.InstancedMesh(new T.CircleGeometry(0.95, 18), flat('#3512b8'), mats.length), m = new T.Matrix4;
  const lay = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2); dots.forEach(([x, z], i) => sh.setMatrixAt(i, m.compose(V(x + 0.35, 0.02, z - 0.25), lay, V(1, 0.8, 1)))); sh.frustumCulled = false;
  const pod = new G; pod.add(at(ink(new T.CylinderGeometry(2.1, 2.3, 0.7, 40), '#ffffff', '#b8a4ff'), 0, 0.35, 0), at(ink(new T.CylinderGeometry(1.6, 1.7, 0.6, 40), '#ff3d7f', '#c4166b'), 0, 1.0, 0), at(plain(new T.CircleGeometry(1.25, 40), '#c4166b'), 0.12, 1.31, -0.05, -PI / 2));
  g.add(ground('#4a1fe0'), sh, duckies, pod);
  return { g, pop(k) { const e = back(k * 1.2); duckies.position.y = (1 - e) * -4; sh.visible = k > 0.4; pod.scale.set(1, Math.max(1e-3, e), 1); }, tick() {} };
}

/* 3. Open water and a ukulele. */
export function ukulele() {
  const f = (x, y, z) => mix(ell(x, y, z, 0.62, 0.52, 0.17), ell(x, y - 0.68, z, 0.45, 0.42, 0.16), 0.16);
  const g = new G; g.add(ink(sculpt(f, [-0.8, -0.7, -0.3, 0.8, 1.25, 0.3], 0.05), '#ff4d3d', '#b8174f', { cast: false }));
  g.add(at(plain(new T.CircleGeometry(0.19, 24), INK), 0, 0.42, 0.2), at(ink(brick(0.17, 1.35, 0.12, 0.04), '#ffb27a', '#d9643a', { line: 0.7, cast: false }), 0, 1.55, 0.13), at(ink(brick(0.34, 0.42, 0.14, 0.08), '#ff4d3d', '#b8174f', { line: 0.7, cast: false }), 0, 2.35, 0.13));
  g.add(at(plain(new T.PlaneGeometry(0.34, 0.07), INK), 0, -0.18, 0.2));
  for (const x of [-0.045, -0.015, 0.015, 0.045]) g.add(at(plain(new T.PlaneGeometry(0.009, 2.35), '#fff'), x, 1.0, 0.215));
  return g;
}
export function sea() {
  const g = new G, rings = [], notes = [], waves = [], train = new G;
  g.add(ground('#00c2ab'), at(plain(new T.CircleGeometry(15, 64), '#fff27a'), 13, 8.5, -78));
  for (let i = 0; i < 4; i++) { const r = ring(1, 0.035, '#d9fff4'); r.position.y = 0.03; rings.push(r); g.add(r); }
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const z = 7 - rnd() * 62, w = plain(new T.PlaneGeometry(1, 0.09 + rnd() * 0.06), i % 3 ? '#7ff0de' : '#009a90'); at(w, (rnd() - 0.5) * (22 - z * 1.4), 0.025, z, -PI / 2); w.userData = { x: w.position.x, w: 1.2 + rnd() * 3.4, p: rnd() * 7 }; if (Math.hypot(w.position.x, z) > 2.6) { waves.push(w); g.add(w); } }
  for (let i = 0; i < 4; i++) { const c = ink(brick(5, 1.7, 1.4, 0.3), i ? '#ffffff' : '#ff3d7f', i ? '#9fdcf0' : '#c4166b', { cast: false, line: 0.5 }); c.position.set(i * 5.5, 1.7, 0); train.add(c); for (let j = 0; j < 3; j++) train.add(at(plain(new T.PlaneGeometry(0.85, 0.65), INK), i * 5.5 - 1.4 + j * 1.4, 1.95, 0.73)); }
  train.position.z = -52; g.add(train, at(plain(new T.PlaneGeometry(400, 0.35), INK), 0, 0.7, -53));
  const noteS = () => { const s = new G, mt = flat(INK); const a = new T.Mesh(new T.CircleGeometry(0.17, 20), mt); a.scale.x = 1.25; a.rotation.z = 0.4; s.add(a, at(new T.Mesh(new T.PlaneGeometry(0.06, 0.75), mt), 0.18, 0.38, 0), at(new T.Mesh(new T.PlaneGeometry(0.34, 0.14), mt), 0.33, 0.68, 0, 0, 0, -0.45)); return s; };
  for (let i = 0; i < 3; i++) { const n = noteS(); notes.push(n); g.add(n); }
  return {
    g, pop(k) { const e = back(k * 1.2); waves.forEach((w, i) => w.scale.x = w.userData.w * clamp(k * 2.4 - (i % 9) * 0.15)); train.visible = k > 0.5; g.userData.e = e; },
    tick(t) {
      rings.forEach((r, i) => { const a = (t * 0.28 + i / 4) % 1; r.scale.setScalar(1.35 + a * 3.6); r.visible = a < 0.86; });
      waves.forEach(w => w.position.x = w.userData.x + Math.sin(t * 0.7 + w.userData.p) * 0.6);
      train.position.x = 60 - (t * 5) % 150;
      notes.forEach((n, i) => { const a = (t * 0.4 + i / 3) % 1; n.position.set(1.4 + i * 0.35 + Math.sin(a * 8 + i) * 0.25, 1.7 + a * 3.1, 1.2); n.scale.setScalar(Math.sin(a * PI) * 1.2 + 1e-3); n.rotation.z = Math.sin(a * 9) * 0.3; });
    },
  };
}

/* 4. 2020. A python. */
export function python() {
  const g = new G, sn = new G, pts = [];
  for (let a = 0; a <= 26; a++) { const u = a / 26, th = -1.2 + u * PI * 4.1, r = 2.85 - u * 0.55; pts.push(V(Math.cos(th) * r, 0.5 + u * 1.5, Math.sin(th) * r)); }
  const l = pts[pts.length - 1]; pts.push(V(l.x * 1.12 + 0.2, 2.9, -2.4), V(1.75, 4.3, -2.3), V(1.75, 5.5, -1.35), V(1.35, 5.75, -0.1));
  const curve = new T.CatmullRomCurve3(pts), body = ink(new T.TubeGeometry(curve, 260, 0.5, 14), '#7b3dff', '#4a17c9', { gloss: 0.985 }); sn.add(body);
  for (let i = 1; i < 15; i++) { const a = i / 15.4, sub = new T.CatmullRomCurve3([0, 1, 2, 3].map(j => curve.getPointAt(a + j * 0.006))); sn.add(ink(new T.TubeGeometry(sub, 8, 0.515, 14), '#ff4fa3', '#c41c84', { line: 0, cast: false })); }
  sn.add(ink(sculpt((x, y, z) => cap(x, y, z, [pts[0].x, pts[0].y, pts[0].z], [pts[0].x + 0.55, 0.32, pts[0].z - 1.5], 0.5, 0.04), [pts[0].x - 0.7, -0.3, pts[0].z - 1.9, pts[0].x + 1.2, 1.2, pts[0].z + 0.7], 0.09), '#7b3dff', '#4a17c9'));
  const head = new G; head.position.set(1.2, 5.72, 0.1);
  head.add(ink(sculpt((x, y, z) => mix(ell(x, y, z - 0.35, 0.72, 0.46, 0.85), ell(x, y + 0.02, z + 0.3, 0.55, 0.5, 0.5), 0.3), [-0.9, -0.7, -0.9, 0.9, 0.7, 1.4], 0.07), '#7b3dff', '#4a17c9', { gloss: 0.985 }));
  for (const s of [-1, 1]) { const e = new T.Mesh(ball, flat('#fff')); at(e, s * 0.5, 0.3, 0.45); e.scale.set(0.2, 0.22, 0.2); const p = new T.Mesh(ball, flat(INK)); at(p, s * 0.57, 0.3, 0.56); p.scale.set(0.12, 0.17, 0.13); head.add(e, p); }
  const tongue = plain(new T.ExtrudeGeometry(poly([[-0.05, 0], [0.05, 0], [0.05, 0.6], [0.2, 0.95], [0, 0.72], [-0.2, 0.95], [-0.05, 0.6]]), { depth: 0.02, bevelEnabled: false }), '#ff2f5e'); at(tongue, 0, -0.1, 1.1, PI / 2); head.add(tongue); sn.add(head);
  g.add(ground('#22b86c'), sn);
  return { g, pop(k) { const e = back(k * 1.15); sn.scale.set(Math.max(1e-3, clamp(k * 3)), Math.max(1e-3, e), Math.max(1e-3, clamp(k * 3))); sn.rotation.y = (1 - clamp(k * 1.4)) * -2.4; }, tick(t) { head.rotation.set(0.62 + Math.sin(t * 1.4) * 0.07, -0.62 + Math.sin(t * 0.9) * 0.12, Math.sin(t * 1.1) * 0.12); tongue.scale.y = Math.sin(t * 5) > 0.3 ? 1 : 0.05; } };
}

/* 5. 2022. Java. */
export function mug() {
  const g = new G, cup = new G, puffs = [];
  const prof = [[0, 0.12], [1.75, 0.12], [2.05, 0.3], [2.25, 1.2], [2.35, 3.2], [2.15, 3.2], [2.08, 2.6], [0, 2.6]].map(p => new T.Vector2(...p));
  cup.add(ink(new T.LatheGeometry(prof, 56), '#ffffff', '#ffc2a8'), at(plain(new T.CircleGeometry(2.09, 56), '#6b1f1a'), 0, 2.62, 0, -PI / 2), at(ring(1.75, 0.06, '#a5392b'), 0, 2.63, 0, -PI / 2));
  const h = ink(new T.TorusGeometry(0.95, 0.27, 14, 40), '#ffffff', '#ffc2a8'); at(h, 2.75, 1.75, 0); h.scale.set(0.95, 1.05, 1); cup.add(h);
  const face = [[-0.42, 0], [0.42, 0]].map(([x]) => { const e = new T.Mesh(ball, flat(INK)); e.position.set(x, 1.55, 2.27); e.scale.set(0.11, 0.15, 0.04); return e; });
  const grin = plain(new T.RingGeometry(0.13, 0.2, 20, 1, PI, PI), INK); at(grin, 0, 1.42, 2.31); cup.add(...face, grin);
  cup.add(at(ink(new T.CylinderGeometry(3.4, 2.7, 0.3, 56), '#1cc8f0', '#0a78c4'), 0, 0.15, 0));
  for (let i = 0; i < 9; i++) { const p = plain(i % 3 ? new T.CircleGeometry(1, 3) : new T.CircleGeometry(1, 4), i % 2 ? '#ffffff' : '#ffd0b8'); puffs.push(p); g.add(p); }
  g.add(ground('#ff5320'), cup);
  return { g, cup, pop(k) { const e = back(k * 1.2); cup.scale.set(1, Math.max(1e-3, e), 1); }, tick(t, k) { puffs.forEach((p, i) => { const a = (t * 0.22 + i / 9) % 1, s = i % 2 ? 1 : -1; p.position.set(s * (1.5 + (i % 3) * 0.35) + Math.sin(a * 6 + i) * 0.4, 3 + a * 4.4, -1.4); p.rotation.z = a * 5 + i; p.scale.setScalar(Math.sin(a * PI) * 0.42 * clamp(k * 3 - 2) + 1e-3); }); } };
}

/* 6. 2023. HTML, CSS, JavaScript. */
export function tags() {
  const g = new G, chev = d => poly(d < 0 ? [[0.75, 0], [1.75, 0], [0.98, 1.6], [1.75, 3.2], [0.75, 3.2], [0, 1.6]] : [[0, 0], [1, 0], [1.75, 1.6], [1, 3.2], [0, 3.2], [0.77, 1.6]]);
  const mk = (sh, x, z, ry) => { const geo = slab(sh, 0.9, 0); geo.translate(-0.85, 0, 0); const o = new G; o.add(ink(geo, '#ffffff', '#b9c9ff', { two: ['#ff3d7f', '#c4166b'] })); at(o, x, 0, z, 0, ry); g.add(o); return o; };
  g.add(ground('#1740d6'));
  const list = [mk(chev(-1), -3.1, 0.2, 0.35), mk(poly([[0.1, 0], [0.85, 0], [1.65, 3.2], [0.9, 3.2]]), 2.05, 0.1, -0.2), mk(chev(1), 3.75, 0.2, -0.35)];
  return { g, pop(k) { list.forEach((o, i) => { const e = back((k - i * 0.18) / 0.55); o.scale.set(1, Math.max(1e-3, e), 1); }); }, tick(t) { list.forEach((o, i) => o.position.y = Math.max(0, Math.sin(t * 3.4 - i * 1.1)) * 0.22); } };
}

/* 7. 2025. The full stack. */
export const STACK = 7, CAKE = 0.5;
export function pancakes() {
  const g = new G, cakes = [], r = 2.35, p = [[0, 0], [r - 0.12, 0], [r, 0.1], [r, CAKE - 0.12], [r - 0.14, CAKE], [0, CAKE]].map(a => new T.Vector2(...a)), geo = new T.LatheGeometry(p, 56);
  g.add(ground('#ff7db0'), at(ink(new T.CylinderGeometry(3.5, 2.6, 0.28, 56), '#ffffff', '#c9b8ff'), 0, 0.14, 0));
  for (let i = 0; i < STACK; i++) { const c = new G; c.add(ink(geo, '#ffb84a', '#e0702a')); const top = plain(new T.CircleGeometry(r - 0.22, 56), '#d9742c'); at(top, 0, CAKE + 0.012, 0, -PI / 2); c.add(top); c.userData = { x: Math.sin(i * 2.4) * 0.2, z: Math.cos(i * 1.7) * 0.14 }; cakes.push(c); g.add(c); }
  const drips = [[0.3, 1.1], [1.1, 0.5], [1.75, 1.5], [2.7, 0.7], [3.6, 1.2], [4.5, 0.6], [5.4, 1.35]];
  const syr = ink(sculpt((x, y, z) => { let d = ell(x, y, z, 2.25, 0.16, 2.25); for (const [a, l] of drips) { const c = Math.cos(a) * 2.4, s = Math.sin(a) * 2.4; d = mix(d, cap(x, y, z, [c * 0.8, 0, s * 0.8], [c, -0.05, s], 0.2, 0.2), 0.25); d = mix(d, cap(x, y, z, [c, -0.05, s], [c, -l, s], 0.17, 0.23), 0.12); } return d; }, [-2.9, -1.9, -2.9, 2.9, 0.3, 2.9], 0.1), '#a8321f', '#6b1430', { gloss: 0.975 });
  g.add(syr);
  return {
    g, pop(k) {
      cakes.forEach((c, i) => { const e = clamp((k - i * 0.085) / 0.4), b = 1 - (1 - e) ** 3; c.position.set(c.userData.x, 0.28 + i * CAKE + (1 - b) * 9, c.userData.z); c.visible = e > 0; c.scale.y = e < 1 ? 1 : 1; });
      const e = back((k - 0.7) / 0.3); syr.position.y = 0.3 + STACK * CAKE; syr.scale.setScalar(Math.max(1e-3, e)); syr.visible = k > 0.7;
    }, tick() {},
  };
}

/* 8. 2026. Robotics. The duck is now piloting a bigger duck. */
export const SEAT = V(0, 6.35, 0.35);
export function mech() {
  const g = new G, W = ['#ffffff', '#a99bff'], P = ['#ff3d7f', '#b3126a'], D = ['#3a2a86', '#24175c'], C = ['#25e0ff', '#0a86d6'], O = ['#ff8a1f', '#e0313f'];
  const add = (p, geo, c, x, y, z, rx, ry, rz, o) => { const m = ink(geo, c[0], c[1], o); at(m, x, y, z, rx, ry, rz); p.add(m); return m; };
  const cyl = (a, b, h, n = 24) => new T.CylinderGeometry(a, b, h, n);
  const torso = new G; g.add(torso);
  add(torso, brick(2.9, 1.9, 2.5, 0.45), W, 0, 4.2, 0); add(torso, brick(2.1, 1.0, 1.9, 0.3), D, 0, 3.0, 0); add(torso, brick(1.5, 0.95, 0.4, 0.2), P, 0, 4.15, 1.3);
  add(torso, cyl(0.3, 0.3, 0.2, 28), C, 0, 4.15, 1.55, PI / 2, 0, 0, { gloss: 0.96 }); add(torso, cyl(0.75, 0.95, 0.5), D, 0, 5.3, 0);
  // head: a bowl with a bill, and a seat inside
  const prof = [[0, 0], [0.9, 0.05], [1.5, 0.45], [1.8, 1.1], [1.82, 1.55], [1.62, 1.55], [1.5, 0.9], [0, 0.8]].map(p => new T.Vector2(...p));
  add(torso, new T.LatheGeometry(prof, 44), ['#ffd60a', '#ff9f1c'], 0, 5.5, 0.2); add(torso, new T.TorusGeometry(1.74, 0.13, 10, 44), W, 0, 7.05, 0.2, PI / 2);
  add(torso, sculpt((x, y, z) => mix(ell(x, y, z - 0.3, 1.0, 0.24, 1.05), ell(x, y - 0.1, z, 0.7, 0.34, 0.7), 0.2), [-1.2, -0.5, -0.9, 1.2, 0.6, 1.5], 0.08), O, 0, 6.05, 1.95);
  for (const s of [-1, 1]) {
    add(torso, cyl(0.36, 0.36, 0.16, 28), D, s * 1.02, 6.62, 1.72, PI / 2, 0, -s * 0.0).rotation.set(PI / 2, 0, 0); torso.children.at(-1).lookAt(s * 6, 7, 9); torso.children.at(-1).rotateX(PI / 2);
    const vis = add(torso, cyl(0.2, 0.2, 0.12, 24), C, s * 1.09, 6.63, 1.83, 0, 0, 0, { line: 0.5 }); vis.lookAt(s * 6, 7, 9); vis.rotateX(PI / 2);
    add(torso, cyl(0.55, 0.7, 2.1), D, s * 0.85, 4.7, -1.75); add(torso, cyl(0.62, 0.62, 0.35), P, s * 0.85, 5.6, -1.75);
  }
  const arms = [-1, 1].map(s => {
    const a = new G; a.position.set(s * 1.95, 4.75, 0); g.add(a);
    add(a, cyl(0.62, 0.62, 0.8, 28), P, 0, 0, 0, 0, 0, PI / 2); add(a, cyl(0.3, 0.3, 0.9), C, 0, 0, 0, 0, 0, PI / 2);
    for (let i = 0; i < 3; i++) add(a, slab(poly([[0, 0.45], [0.35, 0.5], [0.55, -1.7 + i * 0.42], [0.1, -2.15 + i * 0.42], [-0.3, -1.6 + i * 0.42]]), 0.26, 0.05), i % 2 ? P : W, s * (0.42 + i * 0.05), -0.25, 0.42 - i * 0.62, 0.15 + i * 0.24, s > 0 ? PI / 2 : PI / 2, 0);
    return a;
  });
  const legs = [-1, 1].map(s => {
    const l = new G; l.position.set(s * 0.95, 2.75, 0); g.add(l);
    add(l, cyl(0.48, 0.48, 0.7, 26), D, 0, 0, 0, 0, 0, PI / 2); add(l, brick(0.85, 1.35, 1.05, 0.2), W, s * 0.12, -0.6, 0.12, -0.35); add(l, cyl(0.36, 0.36, 0.95, 24), P, s * 0.12, -1.25, 0.32, 0, 0, PI / 2); add(l, brick(0.66, 1.25, 0.72, 0.16), D, s * 0.12, -1.8, 0.1, 0.38);
    for (const a of [-0.5, 0, 0.5]) add(l, brick(0.52, 0.4, 1.5, 0.14), O, s * 0.12 + Math.sin(a) * 0.72, -2.52, 0.12 + Math.cos(a) * 0.62, 0, a, 0);
    add(l, cyl(0.42, 0.5, 0.45, 24), W, s * 0.12, -2.3, -0.12); return l;
  });
  // triangle fire, redrawn on every held frame
  const fire = [], fm = ['#ff3d7f', '#25e0ff', '#ffffff', '#ffd60a'].map(c => flat(c)), tri = new T.CircleGeometry(1, 3, PI / 2);
  const jet = (x, y, z, s) => { for (let i = 0; i < 16; i++) { const m = new T.Mesh(tri, fm[i % 4]); m.frustumCulled = false; m.userData = { x, y, z, s, i }; fire.push(m); g.add(m); } };
  jet(-0.85, 3.6, -1.75, 1); jet(0.85, 3.6, -1.75, 1); jet(-1.07, 0.1, -0.1, 0.8); jet(1.07, 0.1, -0.1, 0.8);
  return {
    g, torso, arms, legs,
    tick(t, fly, camQ, boost) {
      torso.position.y = Math.sin(t * 2.2) * 0.07 * (1 - fly);
      arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-fly * 0.5, 0, s * (0.12 + Math.sin(t * 2.2) * 0.03 + fly * 1.0)); });
      legs.forEach((l, i) => l.rotation.x = fly * (0.5 + i * 0.35));
      const inv = g.getWorldQuaternion(new T.Quaternion).invert().multiply(camQ);
      for (const m of fire) {
        const { x, y, z, s, i } = m.userData; m.visible = fly > 0.05; if (!m.visible) continue;
        const r = n => { const v = Math.sin(i * 91.7 + Math.floor(t * 12) * 47.3 + n * 13.1 + x * 7) * 43758.5; return v - Math.floor(v); }, a = i / 16, len = (3.4 + boost * 4) * s;
        m.position.set(x + (r(1) - 0.5) * (0.35 + a * 1.1), y - a * len - 0.2, z + (r(2) - 0.5) * (0.35 + a * 1.1) + (i % 4) * 0.04);
        m.quaternion.copy(inv); m.rotateZ(PI + (r(3) - 0.5) * 0.9); const k = (1.05 - a) * (0.55 + r(4) * 0.6) * s * fly * (1 + boost * 0.5); m.scale.set(k * 0.75, k * 1.25, 1);
      }
    },
  };
}
export function lab() {
  const g = new G, bars = []; g.add(ground('#24125c'));
  for (let i = 0; i < 16; i++) { const l = plain(new T.PlaneGeometry(0.07, 90), '#4a2aa8'); at(l, (i - 7.5) * 4, 0.02, -30, -PI / 2); g.add(l); }
  for (let i = 0; i < 14; i++) { const l = plain(new T.PlaneGeometry(90, 0.07), '#4a2aa8'); at(l, 0, 0.02, 10 - i * 4, -PI / 2); g.add(l); }
  for (let i = 0; i < 9; i++) { const h = 7 + Math.sin(i * 2.7) * 4 + i % 3 * 3, b = plain(new T.CircleGeometry(1, 3, PI / 2), ['#ff3d7f', '#25e0ff', '#3a1f96'][i % 3]); at(b, 2.5 + i * 3.4, h * 0.28, -20 - (i % 2) * 5); b.userData.h = h * 0.62; bars.push(b); g.add(b); }
  return { g, pop(k) { bars.forEach((b, i) => { const e = back((k - i * 0.05) / 0.5); b.scale.set(2.6, Math.max(1e-3, e * b.userData.h), 1); b.position.y = e * b.userData.h * 0.5; }); }, tick() {} };
}

/* 9. Off it goes. */
export function space() {
  const g = new G, n = 170, st = new T.InstancedMesh(new T.CircleGeometry(1, 4), flat('#9a86f0'), n), m = new T.Matrix4, q = new T.Quaternion, S = [];
  let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) S.push([(rnd() - 0.5) * 130, (rnd() - 0.5) * 90 + 6, -34 - rnd() * 26, 0.08 + rnd() ** 3 * 0.34, rnd()]);
  st.frustumCulled = false; g.add(st);
  const pl = new G, b = new T.Mesh(new T.SphereGeometry(8, 64, 40), cel('#ff5a5f', '#9c1a6e', { thr: 0.05 })); pl.add(b);
  for (const [r, w, c] of [[14.5, 1.6, '#ffd60a'], [12.4, 0.8, '#25e0ff']]) { const o = plain(new T.RingGeometry(r - w, r, 90), c); at(o, 0, 0, 0, PI / 2 - 0.12, 0.42); pl.add(o); }
  at(pl, 13, 13, -58); g.add(pl);
  return { g, pop(k) { pl.scale.setScalar(Math.max(1e-3, back(k * 1.3))); }, tick(t, k, dt, boost) { S.forEach(([x, y, z, s, r], i) => { const v = 7 + r * 12, yy = ((y - t * v + 9000) % 90) - 42, tw = Math.sin(t * 4 + i) > -0.6 ? 1 : 0.5; m.compose(V(x, yy, z), q, V(s * tw, s * (2.4 + boost * 14), 1)); st.setMatrixAt(i, m); }); st.instanceMatrix.needsUpdate = true; } };
}
