// The duck. +z is forward, y = 0 is where it sits.
import * as T from './vendor/three.min.js';
import { ell, cap, mix, cut, sculpt, ink, weld, flat } from './toon.js';

export const Y = '#ffd60a', YS = '#ff9f1c', O = '#ff6a1f', OS = '#e0313f', INK = '#1b1040';
const G = T.Group, V = (x, y, z) => new T.Vector3(x, y, z);

const bodyF = (x, y, z) => {
  let d = mix(ell(x, y - 0.78, z + 0.05, 0.98, 0.8, 1.2), ell(x, y - 0.86, z - 0.5, 0.82, 0.78, 0.72), 0.3);
  d = mix(d, cap(x * 0.8, y, z, [0, 1.0, -0.85], [0, 1.72, -1.72], 0.42, 0.05), 0.4);
  d = mix(d, ell(x, y - 2.16, z - 0.62, 0.84, 0.8, 0.82), 0.42);
  return cut(d, -y, 0.25);
};
const wingF = (x, y, z) => {
  const X = x * 2.1;
  let d = ell(X, y + 0.1, z + 0.35, 0.34, 0.42, 0.5);
  d = mix(d, cap(X, y, z, [0, 0.0, -0.4], [0, 0.2, -1.2], 0.26, 0.13), 0.12);
  d = mix(d, cap(X, y, z, [0, -0.15, -0.4], [0, -0.1, -1.08], 0.24, 0.12), 0.1);
  d = mix(d, cap(X, y, z, [0, -0.3, -0.3], [0, -0.36, -0.86], 0.22, 0.12), 0.1);
  return d * 0.6;
};
const beakF = (x, y, z) => { const lift = y - 0.05 * z * z * 1.6; return mix(ell(x, lift, z - 0.16, 0.36, 0.13, 0.4), ell(x, y - 0.06, z - 0.02, 0.24, 0.16, 0.26), 0.12); };
const jawF = (x, y, z) => ell(x, y, z - 0.14, 0.27, 0.07, 0.3);
const footF = (x, y, z) => {
  let d = cap(x, y, z, [0, 0.5, 0], [0, 0.06, 0], 0.085, 0.09);
  for (const a of [-0.55, 0, 0.55]) d = mix(d, cap(x, y * 1.5, z, [0, 0.08, 0], [Math.sin(a) * 0.46, 0.06, Math.cos(a) * 0.5], 0.08, 0.1), 0.2);
  return d * 0.8;
};
const HB = [-1.2, -0.1, -2, 1.2, 3.2, 1.7];
export const HC = V(0, 2.16, 0.62);
const eyeAt = s => V(s * 0.5, 0.13, 0.76).normalize().multiplyScalar(0.815).add(HC);

let geos;
const shapes = () => geos ||= {
  body: sculpt(bodyF, HB, 0.055), wing: sculpt(wingF, [-0.3, -0.7, -1.5, 0.3, 0.5, 0.4], 0.035),
  beak: sculpt(beakF, [-0.5, -0.3, -0.4, 0.5, 0.45, 0.75], 0.03), jaw: sculpt(jawF, [-0.4, -0.2, -0.3, 0.4, 0.2, 0.6], 0.03),
  foot: sculpt(footF, [-0.5, -0.1, -0.25, 0.5, 0.65, 0.75], 0.03), ball: new T.SphereGeometry(1, 24, 16),
};

export function makeDuck() {
  const g = shapes(), root = new G, sq = new G, head = new G, uHead = { value: new T.Matrix4 };
  root.add(sq); head.matrixAutoUpdate = false;
  sq.add(ink(g.body, Y, YS, { neck: uHead }), head);

  const eyes = [-1, 1].map(s => {
    const e = new G, p = eyeAt(s); e.position.copy(p); e.lookAt(p.clone().multiplyScalar(2).sub(HC));
    const b = new T.Mesh(g.ball, flat(INK)); b.scale.set(0.17, 0.22, 0.05);
    const hi = new T.Mesh(g.ball, flat('#fff')); hi.scale.set(0.055, 0.07, 0.03); hi.position.set(-0.045, 0.075, 0.045);
    const lo = new T.Mesh(g.ball, flat('#fff')); lo.scale.set(0.025, 0.03, 0.02); lo.position.set(0.055, -0.08, 0.045);
    e.add(b, hi, lo); head.add(e); return e;
  });
  for (const s of [-1, 1]) {
    const c = new T.Mesh(g.ball, flat('#ff7a59')), p = V(s * 0.72, -0.17, 0.62).normalize().multiplyScalar(0.825).add(HC);
    c.position.copy(p); c.lookAt(p.clone().multiplyScalar(2).sub(HC)); c.scale.set(0.14, 0.085, 0.045); head.add(c);
  }
  const beak = ink(g.beak, O, OS, { line: 0.8 }), jaw = ink(g.jaw, '#e0313f', '#a3123f', { line: 0.8 });
  beak.position.set(0, HC.y - 0.1, HC.z + 0.74); jaw.position.set(0, HC.y - 0.21, HC.z + 0.7); head.add(beak, jaw);

  const wings = [-1, 1].map(s => { const w = new G, m = ink(g.wing, '#ffc400', '#f58a1f', { line: 0.8 }); w.position.set(s * 0.92, 1.12, 0.3); w.add(m); w.scale.x = s; sq.add(w); return w; });
  const feet = [-1, 1].map(s => { const f = new G; f.add(ink(g.foot, O, OS, { line: 0.8 })); f.position.set(s * 0.42, -0.45, 0.1); sq.add(f); return f; });

  const piv = new T.Matrix4().makeTranslation(0, 1.45, 0.45), back = new T.Matrix4().makeTranslation(0, -1.45, -0.45), rot = new T.Matrix4, eu = new T.Euler;
  // Pose: every number has a resting value, so scenes only name what they change.
  return {
    root, head, sq,
    pose({ yaw = 0, pitch = 0, roll = 0, blink = 0, quack = 0, wl = 0, wr = 0, flap = 0, squash = 0, legs = 0, step = 0, lean = 0, tilt = 0 } = {}) {
      uHead.value.copy(piv).multiply(rot.makeRotationFromEuler(eu.set(pitch, yaw, roll, 'YXZ'))).multiply(back);
      head.matrix.copy(uHead.value);
      eyes.forEach(e => e.scale.y = 1 - blink * 0.92);
      jaw.rotation.x = 0.1 + quack * 0.75; beak.rotation.x = -quack * 0.28;
      wings[0].rotation.set(wl * 0.3, 0, -(wl + flap) * 1.5); wings[1].rotation.set(wr * 0.3, 0, (wr + flap) * 1.5);
      feet.forEach((f, i) => { f.visible = legs > 0.05; const a = Math.sin(step + i * Math.PI); f.rotation.x = a * 0.7; f.position.y = -0.45 + Math.max(0, Math.cos(step + i * Math.PI)) * 0.14 * Math.abs(Math.sign(step)); });
      sq.position.y = legs * 0.45; sq.rotation.set(lean, 0, tilt);
      sq.scale.set(1 + squash * 0.28, 1 - squash * 0.3, 1 + squash * 0.28);
    },
  };
}

// Light, welded copy for the crowd.
export function crowdDuck() {
  const g = shapes(), M = (p, s, r) => { const m = new T.Matrix4, q = new T.Quaternion; if (r) q.setFromUnitVectors(V(0, 0, 1), r); return m.compose(p, q, s); };
  const low = sculpt(bodyF, HB, 0.23), wing = sculpt(wingF, [-0.3, -0.7, -1.5, 0.3, 0.5, 0.4], 0.13), beak = sculpt(beakF, [-0.5, -0.3, -0.4, 0.5, 0.45, 0.75], 0.13), dot = new T.SphereGeometry(1, 8, 6), one = V(1, 1, 1);
  const parts = [[low, new T.Matrix4, Y, YS], [beak, M(V(0, HC.y - 0.1, HC.z + 0.74), one), O, OS]];
  for (const s of [-1, 1]) {
    const p = eyeAt(s); parts.push([dot, M(p, V(0.17, 0.21, 0.07), p.clone().sub(HC).normalize()), INK, INK, 0]);
    parts.push([dot, M(p.clone().add(V(-0.05, 0.08, 0.05)), V(0.06, 0.07, 0.05)), '#fff', '#fff', 0]);
    parts.push([wing, M(V(s * 0.92, 1.12, 0.3), V(1, 1, 1)), '#ffc400', '#f58a1f']);
  }
  return weld(parts);
}
