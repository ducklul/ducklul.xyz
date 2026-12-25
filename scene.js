// Films the page. Every [data-shot] section is one shot; its .stage box says
// where on screen the action goes, and shards of the next shot follow the scroll.
import * as T from './vendor/three.min.js';
import { U, flat, shadows } from './toon.js';
import { makeDuck, INK } from './duck.js';
import * as sets from './sets.js';

const { min, max, sin, cos, abs, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const easeOut = x => 1 - (1 - clamp(x)) ** 4, whip = x => { x = clamp(x); return x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2; };
const V = (x, y, z) => new T.Vector3(x, y, z);

const root = document.documentElement, canvas = document.querySelector('.film');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 800px)');

const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
gl.outputColorSpace = T.LinearSRGBColorSpace;
gl.autoClear = false;
const cam = new T.PerspectiveCamera(26, 1, 0.3, 400), TAN = Math.tan(13 * PI / 180);

let vw = 1, vh = 1, dpr = min(devicePixelRatio, 2), nextTex, tvTex;
function resize() {
  if (canvas.clientWidth === vw && canvas.clientHeight === vh && gl.getPixelRatio() === dpr) return;
  vw = canvas.clientWidth; vh = canvas.clientHeight;
  gl.setPixelRatio(dpr); gl.setSize(vw, vh, false);
  U.res.value.set(vw * dpr, vh * dpr); U.line.value = clamp(min(vw, vh * 1.2) / 260, 2.4, 4.6) * dpr;
  const tex = () => { const t = new T.FramebufferTexture(canvas.width, canvas.height); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; return t; };
  nextTex?.dispose(); tvTex?.dispose(); nextTex = tex(); tvTex = tex();
  shardMat.uniforms.uTex.value = nextTex; if (shots.tv.set) shots.tv.set.screen.material.uniforms.uF.value = tvTex;
  cutShards();
}

/* ---------- the duck, shared by every shot ---------- */
const duck = makeDuck(), burst = new T.Group;
for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.CircleGeometry(0.2, 3), flat(i % 2 ? '#ffffff' : '#ff3d7f')); m.frustumCulled = false; burst.add(m); }
duck.root.add(burst);
const poke = { x: 0, v: 0, at: -9 };
const ptr = { x: 0, y: 0, tx: 0, ty: 0, px: -1, py: -1 };

/* ---------- shots ---------- */
const mech = () => mech.it ||= sets.mech();
const step = (t, f) => sin(t * f);
const SEATS = 1.35;
// fit: world width/height that must fit the stage. see: point the camera aims at.
const shots = {
  hero: {
    sky: '#1cc8f0', shadow: '#0b8fc6', build: () => sets.hero(),
    play(c, set) {
      set.layout(c.tall);
      const L = set.letters, seat = (L[1].userData.home.x + L[2].userData.home.x) / 2, top = L[1].userData.home.y + 2;
      const fall = clamp((c.intro - 0.3) / 0.22), sink = (L[1].userData.y + L[2].userData.y) * 0.5 * 1.1;
      if (fall === 1 && !set.landed) { set.landed = true; if (c.intro < 0.9) { L[1].userData.v = L[2].userData.v = -9; L[0].userData.v = L[3].userData.v = -4; poke.v = 9; } }
      return {
        see: V(0, c.tall ? 5.75 : 3.05, 0), fit: c.tall ? [10.9, 12.4] : [16.4, 7.3], az: ptr.x * 0.1, el: 0.09 - ptr.y * 0.04,
        at: [seat, top + sink - 0.02 + (1 - fall ** 2) * 2.8, 0], s: SEATS, ry: -0.42 * easeOut((c.intro - 0.26) * 2.5),
        pose: { yaw: ptr.x * 0.75 + (c.intro < 0.3 ? 0 : 0.28), pitch: ptr.y * 0.34 - (c.intro < 0.3 ? 0 : 0.04), roll: ptr.x * -0.12, wl: (1 - fall) * 0.9, wr: (1 - fall) * 0.9, flap: fall < 1 ? step(c.t, 40) * 0.4 : 0 },
      };
    },
  },
  tv: {
    sky: '#ff3d7f', shadow: '#b3126a', build: () => sets.monitor(tvTex),
    play: (c, set) => ({
      see: V(0, 4.3, 0), fit: [8.2, 9.4], az: 0.42 - c.s * 0.75 + ptr.x * 0.08, el: 0.16,
      at: [0.15, 5.42 - (1 - c.pop) * 6, 0.1], s: 0.98, ry: -0.35 + step(c.t, 1.1) * 0.05,
      pose: { yaw: -0.15 + ptr.x * 0.5, pitch: 0.42 + step(c.t, 2.2) * 0.05, roll: 0.14, wl: 0.12, wr: 0.12 + max(0, step(c.t, 5)) * 0.2 },
      after() { set.rect.value.set(c.box.x / vw, 1 - c.box.y / vh, clamp(c.box.h / vh * 0.94)); set.asp.value = vw / vh; },
    }),
  },
  united: {
    sky: '#5b2bff', build: () => phone.matches ? sets.united(84, 2) : sets.united(230, 9),
    play: c => ({
      see: V(0, 2.3, 0), fit: [phone.matches ? 9.5 : 15, 7.2], az: -0.2 + c.s * 0.4 + ptr.x * 0.05, el: phone.matches ? 0.25 : 0.17, noShadow: true,
      at: [0, 1.31 + abs(step(c.t, 3.2)) * (0.35 + U.cheer.value * 1.2), 0], s: 1.25, ry: -0.3,
      pose: { yaw: ptr.x * 0.5 + 0.2, pitch: -0.12, wl: 1, wr: 1, flap: step(c.t, 12) * 0.22, quack: max(0, step(c.t, 3.2)) * 0.8 },
    }),
  },
  sea: {
    sky: '#b9f5e4', shadow: '#00988c', build() { const s = sets.sea(); s.uke = sets.ukulele(); s.g.add(s.uke); return s; },
    play(c, set) {
      const y = -0.42 + step(c.t, 1.5) * 0.09, tilt = step(c.t, 1.2) * 0.06, strum = step(c.t, 9), ry = -0.5;
      set.uke.position.set(sin(ry) * 1.24 - 0.05, 1.12 + y + 0.42, cos(ry) * 1.24 + 0.2); set.uke.rotation.set(-0.12, ry, 1.12 + tilt, 'YXZ'); set.uke.scale.setScalar(0.92);
      return {
        see: V(0, 1.75, 0), fit: [5.6, 6.2], az: -0.1 + c.s * 0.3 + ptr.x * 0.06, el: 0.13,
        at: [0, y, 0], s: 1.1, ry, floor: 0, noShadow: true,
        pose: { yaw: -0.1 + ptr.x * 0.4, pitch: -0.1 + ptr.y * 0.15, roll: step(c.t, 2.4) * 0.14, wl: 0.45, wr: 0.42 + strum * 0.16, tilt, quack: max(0, step(c.t, 3)) * 0.5 },
      };
    },
  },
  python: {
    sky: '#34d683', shadow: '#148a53', build: () => sets.python(),
    play: c => ({
      see: V(0.1, 3.1, 0), fit: [8.4, 8], az: -0.28 + c.s * 0.5 + ptr.x * 0.06, el: 0.24,
      at: [-0.1, 0.55, 0.15], s: 1.08, ry: -0.1, pose: { yaw: 0.35 + ptr.x * 0.25, pitch: -0.42 + step(c.t, 2) * 0.03, roll: -0.12, wl: 0.3, wr: 0.3, quack: step(c.t, 1.3) > 0.6 ? 0.5 : 0 },
    }),
  },
  java: {
    sky: '#ff6f2c', shadow: '#c22a10', build: () => sets.mug(),
    play(c, set) {
      const wob = step(c.t, 1.6) * 0.035; set.cup.rotation.z = wob;
      return { see: V(0.35, 3.1, 0), fit: [8.4, 7.2], az: -0.25 + c.s * 0.5 + ptr.x * 0.06, el: 0.24, at: [-wob * 2, 1.95 + step(c.t, 2.1) * 0.08, 0], s: 1.12, ry: -0.25, pose: { yaw: ptr.x * 0.5, pitch: 0.02 + ptr.y * 0.2, roll: 0.1 + wob, blink: 1, wl: 0.62, wr: 0.62, quack: 0.15 } };
    },
  },
  web: {
    sky: '#2a5bff', shadow: '#0f2a9c', build: () => sets.tags(),
    play(c) {
      const j = abs(step(c.t, 3.4)), air = j * 1.3;
      return { see: V(0.3, 2.2, 0), fit: [9.6, 6.6], az: -0.2 + c.s * 0.4 + ptr.x * 0.06, el: 0.14, at: [-0.5, air, 0.2], s: 1.12, ry: -0.35 + step(c.t, 1.7) * 0.5, pose: { legs: 1, squash: j < 0.2 ? 0.5 : -0.25, wl: j * 0.95, wr: j * 0.95, yaw: ptr.x * 0.4, pitch: -0.1, quack: j * 0.6 } };
    },
  },
  stack: {
    sky: '#ffa3c9', shadow: '#d94c86', build: () => sets.pancakes(),
    play(c) {
      const top = 0.3 + sets.STACK * sets.CAKE + 0.1, b = step(c.t, 2.4), land = clamp((c.k - 0.75) / 0.25);
      return { see: V(0, 3.45, 0), fit: [7.4, 8.2], az: -0.3 + c.s * 0.55 + ptr.x * 0.06, el: 0.2, at: [0, top + (1 - land) * 6, 0], s: 1.05, ry: -0.35, pose: { yaw: ptr.x * 0.45 + 0.1, pitch: ptr.y * 0.25, roll: b * 0.1, wl: 0.5 + b * 0.35, wr: 0.5 - b * 0.35, squash: land > 0.98 ? 0.12 : 0 } };
    },
  },
  mech: {
    sky: '#3a1d8f', shadow: '#130838', build: () => { mech(); return sets.lab(); },
    play(c, set) {
      const m = mech(), up = easeOut(c.k * 1.1); set.g.add(m.g); m.g.position.set(0, 0.05 - (1 - up) * 10, 0); m.g.rotation.set(0, 0, 0); m.g.updateMatrixWorld();
      return { see: V(0, 4.5, 0), fit: [9.2, 10.4], az: -0.42 + c.s * 0.8 + ptr.x * 0.06, el: 0.05, seat: m, s: 0.98, ry: 0, pose: { yaw: ptr.x * 0.6, pitch: ptr.y * 0.25 - 0.05, wl: 0.3, wr: 0.75, flap: 0, quack: 0 }, before: q => m.tick(c.t, 0, q, 0) };
    },
  },
  space: {
    sky: '#160a45', build: () => { mech(); return sets.space(); },
    play(c, set) {
      const m = mech(), up = easeOut(c.k); set.g.add(m.g);
      m.g.position.set(step(c.t, 0.8) * 0.25, (1 - up) * -16 + step(c.t, 1.5) * 0.2 + c.boost * 0.9, 0); m.g.rotation.set(0.12, -0.35 + ptr.x * 0.12, step(c.t, 0.9) * 0.05 - 0.1); m.g.updateMatrixWorld();
      return { see: V(0, 3.1, 0), fit: [10.4, 13.6], az: 0, el: -0.04, seat: m, s: 0.98, ry: 0, noShadow: true, pose: { yaw: ptr.x * 0.6 + 0.2, pitch: ptr.y * 0.25 - 0.12, wl: 1, wr: 1, flap: step(c.t, 14) * 0.2, quack: 0.7 }, before: q => m.tick(c.t, 1, q, c.boost) };
    },
  },
};
const list = [...document.querySelectorAll('[data-shot]')].map(el => Object.assign(shots[el.dataset.shot], { el, stage: el.querySelector('.stage'), pop: 0 }));

function ensure(s) {
  if (s.set) return s.set;
  s.scene = new T.Scene; s.set = s.build(); s.scene.add(s.set.g);
  return s.set;
}

/* ---------- transition: the next shot arrives in shards ---------- */
const overlay = new T.PerspectiveCamera, shardScene = new T.Scene, BAND = 0.2, JIT = 0.7, LEAD = 0.42, REACH = BAND * (0.5 + JIT / 2 + LEAD * 2);
const shardUni = { uB: { value: 1 }, uAsp: { value: 1 }, uW: { value: BAND } };
const shard = (lead, color) => new T.ShaderMaterial({
  depthTest: false, depthWrite: false, side: T.DoubleSide,
  uniforms: { ...shardUni, uLead: { value: lead }, uTex: { value: null }, uC: { value: new T.Color(color || '#fff') } },
  vertexShader: `attribute vec3 c; uniform float uB, uAsp, uW, uLead; varying vec2 vUv;
void main() {
  float e = clamp((c.y - uB) / uW + .5 + (c.z - .5) * ${JIT} + uLead, 0., 1.); e = 1. - pow(1. - e, 2.);
  float a = (1. - e) * (c.z - .5) * 3.; vec2 d = (position.xy - c.xy) * vec2(uAsp, 1.);
  d = mat2(cos(a), sin(a), -sin(a), cos(a)) * d * e * 1.02 / vec2(uAsp, 1.);
  vec2 p = vec2(c.x + d.x, 1. - c.y - d.y); vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.);
}`,
  fragmentShader: color ? 'uniform vec3 uC; void main() { gl_FragColor = vec4(uC, 1.); }' : 'uniform sampler2D uTex; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uTex, vUv).rgb, 1.); }',
});
const shardMat = shard(0), shardMesh = [shard(LEAD * 2, INK), shard(LEAD, '#ffffff'), shardMat].map((m, i) => { const o = new T.Mesh(new T.BufferGeometry, m); o.frustumCulled = false; o.renderOrder = i; shardScene.add(o); return o; });
function cutShards() {
  const rows = 9, cols = max(3, Math.round(rows * vw / vh * 0.8)), P = [], C = [], pt = {};
  const rnd = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const at = (i, j) => pt[[i, j]] ||= [(i + (i > 0 && i < cols ? (rnd(i, j) - 0.5) * 0.7 : 0)) / cols, (j + (j > 0 && j < rows ? (rnd(j, i + 9) - 0.5) * 0.7 : 0)) / rows];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    for (const t of (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
      const x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3, r = rnd(x * 9, y * 7);
      for (const p of t) { P.push(p[0], p[1], 0); C.push(x, y, r); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('c', new T.BufferAttribute(new Float32Array(C), 3));
  shardMesh[0].geometry.dispose(); shardMesh.forEach(m => m.geometry = g); shardUni.uAsp.value = vw / vh;
}

/* ---------- speed lines for the opening pull-back ---------- */
const lines = new T.Mesh(new T.BufferGeometry, new T.ShaderMaterial({
  depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { uT: U.t, uA: { value: 0 }, uAsp: shardUni.uAsp },
  vertexShader: `uniform float uT, uA, uAsp; void main() { float i = position.z, f = floor(uT * 24.); float r = fract(sin(i * 91.7 + f * 17.3) * 43758.5), r2 = fract(sin(i * 33.1 + f * 7.7) * 43758.5);
  float a = (i + r) / 64. * 6.28318, w = (.006 + r2 * .03) * position.y; float R = position.x > .5 ? 3. : mix(2.4, .42 + r2 * .5, uA);
  vec2 p = vec2(cos(a + w), sin(a + w)) * R; gl_Position = vec4(p / vec2(uAsp > 1. ? 1.5 : 1., 1.), 0., 1.); }`,
  fragmentShader: 'void main() { gl_FragColor = vec4(1.); }',
})), lineScene = new T.Scene;
{ const p = []; for (let i = 0; i < 64; i++) p.push(0, 0, i, 1, -1, i, 1, 1, i); lines.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); lines.frustumCulled = false; lineScene.add(lines); }

/* ---------- shooting ---------- */
let now = 0, held = 0, intro = 1, introAt = -1, boost = 0, boostTo = 0, vel = 0, lastY = scrollY, live = null;
const q = new T.Quaternion, v3 = V(0, 0, 0), sky = new T.Color;
const close = { p: V(0, 0, 0), l: V(0, 0, 0) }, wide = { p: V(0, 0, 0), l: V(0, 0, 0) };

function shoot(s, dt) {
  const set = ensure(s), r = s.stage.getBoundingClientRect(), sec = s.el.getBoundingClientRect(), box = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  const arrive = s === list[0] ? 1 : clamp((vh * 0.92 - sec.top) / (vh * 0.8));
  s.pop = calm.matches ? 1 : s.pop + (arrive - s.pop) * (1 - Math.exp(-dt * 9));
  const c = { t: calm.matches ? 0.35 : held, k: s.pop, pop: sets.back(s.pop * 1.3), s: clamp((vh * 0.5 - sec.top) / sec.height), box, tall: vw / vh < 0.95, intro, boost };
  const f = s.play(c, set), pose = f.pose, d = max(f.fit[1] * vh / box.h, f.fit[0] * vh / box.w) / (2 * TAN);
  set.pop?.(s.pop);

  // camera
  wide.l.copy(f.see); wide.p.set(sin(f.az) * cos(f.el), sin(f.el), cos(f.az) * cos(f.el)).multiplyScalar(d).add(f.see);
  let ox = vw / 2 - box.x, oy = vh / 2 - box.y;
  if (s === list[0] && intro < 0.62) {
    const e = whip((intro - 0.26) / 0.34), h = f.s, near = vw < vh ? 6 : 2.7;
    close.l.set(f.at[0], f.at[1] + 2.05 * h, f.at[2]); close.p.set(f.at[0], f.at[1] + 2.05 * h, f.at[2] + 1.4 * h + near);
    wide.p.lerpVectors(close.p, wide.p, e); wide.l.lerpVectors(close.l, wide.l, e); ox *= e; oy *= e;
    if (intro < 0.26) { pose.blink = intro < 0.09 || (intro > 0.17 && intro < 0.2) ? 1 : 0; pose.yaw = pose.pitch = pose.roll = 0; pose.quack = intro > 0.215 ? 0.8 : 0; }
  }
  cam.aspect = vw / vh; cam.setViewOffset(vw, vh, ox, oy, vw, vh); cam.position.copy(wide.p); cam.lookAt(wide.l); cam.updateMatrixWorld();
  s.unit = vh / (2 * d * TAN);

  // duck
  if (f.seat) { v3.copy(sets.SEAT).applyMatrix4(f.seat.g.matrixWorld); duck.root.position.copy(v3); duck.root.quaternion.setFromRotationMatrix(f.seat.g.matrixWorld); } else { duck.root.position.set(...f.at); duck.root.rotation.set(0, f.ry, 0); }
  duck.root.scale.setScalar(f.s);
  const since = now - poke.at;
  pose.squash = (pose.squash || 0) + poke.x; pose.flap = (pose.flap || 0) + clamp(abs(vel) * 1.4) * sin(now * 38) * 0.5 + (since < 0.7 ? abs(sin(since * 18)) * 0.9 * (1 - since / 0.7) : 0);
  if (since < 0.5) pose.quack = 1; pose.blink ||= !calm.matches && intro > 0.3 && now % 3.9 < 0.13 ? 1 : 0;
  duck.pose(pose);
  burst.visible = since < 0.42; if (burst.visible) { const e = easeOut(since / 0.42); burst.children.forEach((m, i) => { const a = (i / 7) * PI * 2 + 0.3; m.position.set(cos(a) * (1.1 + e * 1.3), 2.1 + sin(a) * (1.1 + e * 1.2), 0.9); m.rotation.z = a + e * 2; m.scale.setScalar((1 - e) * 1.9 + 0.01); }); }
  s.scene.add(duck.root);
  v3.copy(duck.root.position); v3.y += 1.6 * f.s; v3.project(cam); s.duckAt = [(v3.x + 1) / 2 * vw, (1 - v3.y) / 2 * vh, 1.55 * f.s * s.unit];

  // pointer on the floor, for whoever is standing there
  if (s === shots.united && ptr.px >= 0) { v3.set(ptr.px / vw * 2 - 1, 1 - ptr.py / vh * 2, 0.5).unproject(cam).sub(cam.position); const h = -(cam.position.y - 1.2) / v3.y; if (h > 0) U.ptr.value.copy(cam.position).addScaledVector(v3, h); else U.ptr.value.set(99, 0, 99); }

  U.t.value = c.t; U.floor.value = f.floor || 0; if (s.shadow) U.shadow.value.set(s.shadow);
  shadows.forEach(m => m.visible = !f.noShadow);
  f.before?.(cam.quaternion);
  set.tick(c.t, s.pop, dt, s === shots.space ? boost : s.hover ?? -1, intro < 1 ? clamp((intro - 0.26) / 0.74) : 2);
  gl.setClearColor(sky.set(s.sky)); gl.clear(); f.after?.(); gl.render(s.scene, cam);
  if (s === shots.tv) gl.copyFramebufferToTexture(tvTex);
}

function pick() { let i = 0; list.forEach((s, n) => { if (s.el.getBoundingClientRect().top < vh * (1 + REACH)) i = n; }); return i; }

let slow = 0, frames = 0;
function frame(ms) {
  const raw = min(0.1, ms / 1000 - now || 0), dt = min(0.034, raw); now = ms / 1000; held = Math.floor(now * 12) / 12;
  resize();
  if (introAt >= 0) { intro = clamp((now - introAt) / 2.5); if (intro === 1) introAt = -1; }
  const f = 1 - Math.exp(-dt * 10); ptr.x += (ptr.tx - ptr.x) * f; ptr.y += (ptr.ty - ptr.y) * f;
  vel += ((scrollY - lastY) / vh / max(dt, 0.008) * 0.12 - vel) * 0.18; lastY = scrollY;
  boost += (boostTo - boost) * f * 0.6; U.cheer.value *= Math.exp(-dt * 1.6);
  poke.v += (-poke.x * 420 - poke.v * 15) * dt; poke.x += poke.v * dt;

  // the wave runs a little faster than the scroll, so a shot is whole by the time its top reaches the top
  const i = pick(), top = 1 - (1 - list[i].el.getBoundingClientRect().top / vh) * 1.36;
  if (i && top > -REACH) {
    shoot(list[i], dt); gl.copyFramebufferToTexture(nextTex); shoot(list[i - 1], dt);
    shardUni.uB.value = top; gl.render(shardScene, overlay); live = list[top < 0.5 ? i : i - 1];
  } else shoot(live = list[i], dt);
  if (intro > 0.27 && intro < 0.56) { lines.material.uniforms.uA.value = sin((intro - 0.27) / 0.29 * PI); gl.render(lineScene, overlay); }

  // drop resolution on machines that cannot keep up
  if (++frames > 40 && intro === 1 && raw < 0.1) { slow = slow * 0.95 + raw * 0.05; if (slow > 0.026 && dpr > 0.8) { dpr = max(0.8, dpr * 0.8); frames = 0; slow = 0; } }
}

/* ---------- running ---------- */
const still = () => calm.matches && !document.hidden && requestAnimationFrame(frame);
const run = () => gl.setAnimationLoop(calm.matches || document.hidden ? null : frame) || still();
addEventListener('scroll', still, { passive: true }); addEventListener('resize', still);
calm.addEventListener('change', run); document.addEventListener('visibilitychange', run);

const busy = e => e.target.closest?.('a, button, input, textarea, label');
const over = (e, s = live) => s?.duckAt && Math.hypot(e.clientX - s.duckAt[0], e.clientY - s.duckAt[1]) < s.duckAt[2];
addEventListener('pointermove', e => {
  ptr.px = e.clientX; ptr.py = e.clientY; ptr.tx = clamp(e.clientX / vw * 2 - 1, -1, 1); ptr.ty = clamp(e.clientY / vh * 2 - 1, -1, 1);
  const hit = !busy(e) && over(e); root.classList.toggle('poke', !!hit);
  if (live === list[0]) { const u = live.unit; live.hover = hit || busy(e) ? -1 : live.set.letters.findIndex(o => { v3.copy(o.position).project(cam); const x = (v3.x + 1) / 2 * vw, y = (1 - v3.y) / 2 * vh; return abs(e.clientX - x) < u * 1.15 && e.clientY < y && e.clientY > y - u * 3.4; }); }
}, { passive: true });
document.addEventListener('pointerleave', () => { ptr.tx = ptr.ty = 0; ptr.px = -1; U.ptr.value.set(99, 0, 99); });
addEventListener('click', e => {
  if (calm.matches || busy(e)) return;
  if (over(e)) { poke.v = 11; poke.at = now; }
  if (live === shots.united) U.cheer.value = 1;
});
const send = document.querySelector('.contact-form button');
for (const [on, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) send.addEventListener(on, () => boostTo = v);

canvas.addEventListener('webglcontextlost', () => { gl.setAnimationLoop(null); root.classList.remove('gl'); }); // back to the plain page

resize();
const open = !calm.matches && !location.hash && scrollY < 40;
if (open) intro = 0;
ensure(list[pick()]);
requestAnimationFrame(ms => {
  if (open) introAt = ms / 1000 + 0.05;
  now = ms / 1000; frame(ms + 1); root.classList.add('rolling'); run();
  // build the other sets while nobody is waiting for them
  const rest = list.filter(s => !s.set), idle = window.requestIdleCallback || (f => setTimeout(f, 60));
  const next = () => { const s = rest.shift(); if (!s) return; ensure(s); s.scene.add(duck.root); gl.compile(s.scene, cam); idle(next); };
  setTimeout(() => idle(next), open ? 2700 : 200);
});
