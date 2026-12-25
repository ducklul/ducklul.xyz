// Drawing kit for scene.js: sculpts smooth shapes from distance functions and
// shades them like anime cels (two flat tones, ink outline, hard shadow).
import * as T from './vendor/three.min.js';

T.ColorManagement.enabled = false; // colours below are the exact hex on screen

export const U = {
  res: { value: new T.Vector2(1, 1) },
  t: { value: 0 },              // time held at 12 drawings a second
  light: { value: new T.Vector3(-0.45, 0.8, 0.55).normalize() },
  line: { value: 5 },           // outline width in device pixels
  ink: { value: new T.Color('#1b1040') },
  floor: { value: 0 },
  shadow: { value: new T.Color('#000000') },
  ptr: { value: new T.Vector3(99, 0, 99) },
  cheer: { value: 0 },
};

/* ---------- distance functions ---------- */
const { hypot, min, max, abs } = Math;
export const ell = (x, y, z, a, b, c) => {
  const k = hypot(x / a, y / b, z / c), m = hypot(x / (a * a), y / (b * b), z / (c * c));
  return m < 1e-6 ? -min(a, b, c) : k * (k - 1) / m;
};
export const cap = (x, y, z, a, b, r1, r2) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const h = min(1, max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return hypot(x - a[0] - dx * h, y - a[1] - dy * h, z - a[2] - dz * h) - r1 - (r2 - r1) * h;
};
export const mix = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const cut = (a, b, k) => -mix(-a, -b, k);

// Surface nets: turn a distance function into a smooth mesh.
export function sculpt(f, [x0, y0, z0, x1, y1, z1], h) {
  const nx = Math.ceil((x1 - x0) / h) + 2, ny = Math.ceil((y1 - y0) / h) + 2, nz = Math.ceil((z1 - z0) / h) + 2;
  const g = new Float32Array(nx * ny * nz), B = 6, skip = B * h * 0.95;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(x0 + (i + B / 2) * h, y0 + (j + B / 2) * h, z0 + (k + B / 2) * h), far = abs(c) > skip * 2.4;
    for (let c2 = k; c2 < min(k + B, nz); c2++) for (let b = j; b < min(j + B, ny); b++) for (let a = i; a < min(i + B, nx); a++)
      g[a + nx * (b + ny * c2)] = far ? c : f(x0 + a * h, y0 + b * h, z0 + c2 * h);
  }
  const id = new Int32Array(g.length).fill(-1), pos = [], idx = [], E = [];
  for (let c = 0; c < 8; c++) for (const a of [1, 2, 4]) if (!(c & a)) E.push([c, c | a]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k), v = []; let m = 0;
    for (let c = 0; c < 8; c++) { v[c] = g[o + (c & 1) + nx * ((c >> 1 & 1) + ny * (c >> 2))]; if (v[c] < 0) m |= 1 << c; }
    if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
      const s = v[a] / (v[a] - v[b]);
      x += (a & 1) + s * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + s * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + s * ((b >> 2) - (a >> 2)); n++;
    }
    id[o] = pos.length / 3; pos.push(x0 + (i + x / n) * h, y0 + (j + y / n) * h, z0 + (k + z / n) * h);
  }
  const S = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k), a = g[o] < 0;
    for (let d = 0; d < 3; d++) if (a !== (g[o + S[d]] < 0)) {
      const u = S[(d + 1) % 3], w = S[(d + 2) % 3], q = [id[o], id[o - u], id[o - u - w], id[o - w]];
      a ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  const P = new Float32Array(pos), N = new Float32Array(pos.length), e = h * 0.25;
  for (let i = 0; i < P.length; i += 3) for (let r = 0; r < 3; r++) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e);
    const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    if (r < 2) { const d = f(x, y, z); P[i] -= a * d; P[i + 1] -= b * d; P[i + 2] -= c * d; }
    N[i] = a; N[i + 1] = b; N[i + 2] = c;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(P, 3));
  geo.setAttribute('normal', new T.BufferAttribute(N, 3));
  geo.setAttribute('sn', geo.attributes.normal);
  geo.setIndex(idx);
  return geo;
}

// Averaged normals, so outlines of hard-edged shapes do not split at corners.
export function soft(geo) {
  if (geo.attributes.sn) return geo;
  if (geo.index) geo = geo.toNonIndexed();
  const p = geo.attributes.position, n = geo.attributes.normal, m = new Map(), key = i => [0, 1, 2].map(a => Math.round(p.array[i * 3 + a] * 500)).join();
  for (let i = 0; i < p.count; i++) {
    const k = key(i), v = m.get(k) || m.set(k, []).get(k), q = [n.getX(i), n.getY(i), n.getZ(i)];
    if (!v.some(o => o[0] * q[0] + o[1] * q[1] + o[2] * q[2] > 0.98)) v.push(q);
  }
  const s = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), a = [0, 1, 2].map(c => v.reduce((t, o) => t + o[c], 0)), l = hypot(...a) || 1; a.forEach((q, c) => s[i * 3 + c] = q / l); }
  geo.setAttribute('sn', new T.BufferAttribute(s, 3));
  return geo;
}

/* ---------- cel materials ---------- */
const HEAD = `
uniform vec2 uRes; uniform float uT, uLine, uFloor, uCheer; uniform vec3 uL, uPtr;
attribute vec3 sn;
#ifdef NECK
uniform mat4 uHead;
#endif
#ifdef VC
attribute vec3 cb, cs; varying vec3 vB, vS;
#endif
#ifdef TWO
attribute float two; varying float vTwo;
#endif
vec4 place(vec3 p, inout vec3 n) {
  #ifdef NECK
    float w = smoothstep(1.15, 1.95, p.y + p.z * .25);
    p = mix(p, (uHead * vec4(p, 1.)).xyz, w); n = normalize(mix(n, mat3(uHead) * n, w));
  #endif
  #ifdef USE_INSTANCING
    vec3 o = instanceMatrix[3].xyz;
    float ph = o.x * .55 + o.z * .4 + fract(sin(dot(o.xz, vec2(12.9, 78.2))) * 43758.5) * 1.6;
    float near = 1. - smoothstep(1., 5.5, distance(o.xz, uPtr.xz));
    float hop = pow(abs(sin(uT * 3.2 + ph)), 1.6) * (.22 + near * 1.5 + uCheer * 1.7);
    p.y *= 1. + hop * .10; p.xz *= 1. - hop * .05;
    vec4 q = instanceMatrix * vec4(p, 1.); q.y += hop; n = mat3(instanceMatrix) * n;
    return modelMatrix * q;
  #else
    return modelMatrix * vec4(p, 1.);
  #endif
}`;
const uni = o => Object.assign({ uRes: U.res, uT: U.t, uLine: U.line, uFloor: U.floor, uCheer: U.cheer, uL: U.light, uPtr: U.ptr }, o);
const col = c => ({ value: new T.Color(c) });

export function cel(base, shade, { neck, vc, two, thr = 0.12, gloss = 0 } = {}) {
  const defines = {};
  if (neck) defines.NECK = 1; if (vc) defines.VC = 1; if (two) defines.TWO = 1;
  return new T.ShaderMaterial({
    defines,
    uniforms: uni({ uB: col(base || '#fff'), uS: col(shade || '#fff'), uB2: col(two ? two[0] : '#fff'), uS2: col(two ? two[1] : '#fff'), uThr: { value: thr }, uG: { value: gloss }, uHead: neck || { value: null } }),
    vertexShader: HEAD + `
varying vec3 vN, vV;
void main() {
  vec3 n = normal; vec4 w = place(position, n);
  #ifdef VC
  vB = cb; vS = cs;
  #endif
  #ifdef TWO
  vTwo = two;
  #endif
  vN = mat3(modelMatrix) * n; vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
uniform vec3 uB, uS, uB2, uS2, uL; uniform float uThr, uG; varying vec3 vN, vV;
#ifdef VC
varying vec3 vB, vS;
#endif
#ifdef TWO
varying float vTwo;
#endif
void main() {
  vec3 n = normalize(vN), b = uB, s = uS;
  #ifdef VC
  b = vB; s = vS;
  #endif
  #ifdef TWO
  b = mix(uB, uB2, step(.5, vTwo)); s = mix(uS, uS2, step(.5, vTwo));
  #endif
  float d = dot(n, uL), a = fwidth(d) * .8 + 1e-4;
  vec3 c = mix(s, b, smoothstep(uThr - a, uThr + a, d));
  if (uG > 0.) { float h = dot(n, normalize(uL + normalize(vV))), e = fwidth(h) * .8 + 1e-4; c = mix(c, vec3(1.), smoothstep(uG - e, uG + e, h)); }
  gl_FragColor = vec4(c, 1.);
}`,
  });
}
const hullMat = (neck, scale) => new T.ShaderMaterial({
  defines: neck ? { NECK: 1 } : {}, side: T.BackSide,
  uniforms: uni({ uInk: U.ink, uW: { value: scale }, uHead: neck || { value: null } }),
  vertexShader: HEAD + `
uniform float uW;
void main() {
  vec3 n = sn; vec4 c = projectionMatrix * viewMatrix * place(position, n);
  vec2 d = (projectionMatrix * viewMatrix * vec4(mat3(modelMatrix) * n, 0.)).xy; 
  // no offset where the surface faces the camera, or dips there fold over and leave specks
  float on = step(.01, dot(sn, sn)) * clamp(length((viewMatrix * vec4(mat3(modelMatrix) * n, 0.)).xy) * 2., 0., 1.);
  d = normalize(d * uRes + 1e-5);
  c.xy += on * d * uLine * uW * clamp(16. / c.w, .22, 1.25) * 2. / uRes * c.w;
  gl_Position = c;
}`,
  fragmentShader: `uniform vec3 uInk; void main() { gl_FragColor = vec4(uInk, 1.); }`,
});
const shadowMat = neck => new T.ShaderMaterial({
  defines: neck ? { NECK: 1 } : {}, side: T.DoubleSide,
  uniforms: uni({ uShadow: U.shadow, uHead: neck || { value: null } }),
  vertexShader: HEAD + `
void main() {
  vec3 n = sn; vec4 w = place(position, n);
  w.xz -= uL.xz / uL.y * max(0., w.y - uFloor); w.y = uFloor + .02;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  fragmentShader: `uniform vec3 uShadow; void main() { gl_FragColor = vec4(uShadow, 1.); }`,
});
export const flat = (c, o) => new T.ShaderMaterial({
  uniforms: { uB: col(c) }, side: T.DoubleSide, ...o,
  vertexShader: `void main() { vec4 p = vec4(position, 1.);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * p; }`,
  fragmentShader: `uniform vec3 uB; void main() { gl_FragColor = vec4(uB, 1.); }`,
});

export const shadows = [];
const hulls = {};
// A shape as the camera should see it: fill + outline + cast shadow.
export function ink(geo, base, shade, o = {}) {
  geo = soft(geo);
  if (o.two) { const n = geo.attributes.normal, a = new Float32Array(n.count); for (let i = 0; i < a.length; i++) a[i] = abs(n.getZ(i)) < 0.6 ? 1 : 0; geo.setAttribute('two', new T.BufferAttribute(a, 1)); }
  const m = new T.Mesh(geo, o.mat || cel(base, shade, o)); m.frustumCulled = false;
  if (o.line !== 0) { const w = o.line || 1, h = new T.Mesh(geo, o.neck ? hullMat(o.neck, w) : hulls[w] ||= hullMat(null, w)); h.frustumCulled = false; m.add(h); }
  if (o.cast !== false) { const s = new T.Mesh(geo, o.neck ? shadowMat(o.neck) : hulls.s ||= shadowMat()); s.frustumCulled = false; m.add(s); shadows.push(s); }
  return m;
}

// One mesh, many coloured parts: used for the crowd.
export function weld(parts) {
  const P = [], N = [], L = [], B = [], S = [], I = [];
  for (const [g, m, b, s, line = 1] of parts) {
    const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3, nm = new T.Matrix4().copy(m).invert().transpose(), cb = new T.Color(b), cs = new T.Color(s);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).transformDirection(nm); N.push(v.x, v.y, v.z); L.push(v.x * line, v.y * line, v.z * line);
      B.push(cb.r, cb.g, cb.b); S.push(cs.r, cs.g, cs.b);
    }
    if (g.index) for (const i of g.index.array) I.push(i + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
  }
  const g = new T.BufferGeometry(), at = (k, a) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3));
  at('position', P); at('normal', N); at('sn', L); at('cb', B); at('cs', S); g.setIndex(I);
  return g;
}

export function crowd(geo, mats) {
  const add = mat => { const m = new T.InstancedMesh(geo, mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; return m; };
  const g = new T.Group; g.add(add(cel(null, null, { vc: true })), add(hullMat(null, 1)));
  return g;
}

/* ---------- hard-edged shapes ---------- */
export const poly = (pts, holes = []) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); holes.forEach(h => s.holes.push(new T.Path(h.map(p => new T.Vector2(...p))))); return s; };
export function round(w, h, r, x = 0, y = 0, S = T.Shape) {
  const s = new S, a = x - w / 2, b = y - h / 2, c = x + w / 2, d = y + h / 2; r = min(r, w / 2, h / 2);
  s.moveTo(a + r, b); s.lineTo(c - r, b); s.absarc(c - r, b + r, r, -Math.PI / 2, 0); s.lineTo(c, d - r); s.absarc(c - r, d - r, r, 0, Math.PI / 2);
  s.lineTo(a + r, d); s.absarc(a + r, d - r, r, Math.PI / 2, Math.PI); s.lineTo(a, b + r); s.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5); return s;
}
export const slab = (shape, depth, bevel = 0.04, seg = 10) => { const g = new T.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: seg }); g.translate(0, 0, -depth / 2 + bevel); return g; };
export const brick = (w, h, d, r = 0.12) => slab(round(w, h, r), d, min(0.08, r), 4);
