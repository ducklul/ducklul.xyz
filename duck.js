// The whole site is one duck face. Scrolling moves it from pose to pose, and
// each section is something it holds. Units inside the face: 1000 wide at rest.
(() => {
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const { min, max, sin, cos, abs, PI, asin, hypot, floor, random } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const back = x => { x = clamp(x); return 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement, bar = $('.bar'), bill = $('.bill');
  const YELLOW = [255, 216, 77], NAVY = [22, 50, 79], SKY = [155, 224, 243], STEEL = [201, 215, 228];
  root.classList.add('live'); // without this class the page is a plain still version
  for (const d of $$('.duck')) d.removeAttribute('viewBox');

  /* ---------- parts ---------- */
  const R = 620, cams = $$('.cam'), beaks = $$('.beak'), eyes = $$('.eye'), cheeks = $$('.cheek'), brows = $$('.brow'), tears = $$('.tear'), lens = $$('.lens');
  const part = Object.fromEntries(['far', 'wing', 'puff', 'tuft', 'ears', 'head', 'shade', 'seams', 'frames', 'sweat', 'vein', 'noise', 'snot', 'zzz', 'moth', 'mouth', 'tongue', 'jaw', 'upper', 'bulb'].map(k => [k, $('.' + k)]));
  const gape = $('#gape path'), noses = $$('.nose'), letters = $$('h1 span').map(el => ({ el, y: 0, v: 0 }));
  const show = (el, on) => el.classList.toggle('on', !!on), T = (el, t) => el.setAttribute('transform', t), D = (el, d) => el.setAttribute('d', d);

  /* ---------- poses ---------- */
  let vw = 0, vh = 0, tall = false, S0 = 1, beats = [];
  // m: measured prop. top is where it rests, H its height.
  const over = (top, k, s) => ({ x: vw / 2, y: top - k * s, s });
  const POSES = {
    home: () => ({ x: vw / 2, y: (tall ? 0.2 : 0.15) * vh + 230 * S0, s: S0 }),
    toast(m) {
      const s = S0 * 1.18, h = $('h2', m.prop).offsetHeight, y = m.top + min(h, 90) * 0.42 - 32 * s;
      return { x: vw / 2, y, s, w: (tall ? 0.64 * vw : m.prop.offsetWidth / 2 + 80) / (155 * s), open: (vh + 8 + m.over - y) / s - 166, ly: 0.7, blush: 1, turn: 0.18, nod: 0 };
    },
    talk: m => tall ? { x: vw * 0.5, y: m.top - 0.115 * vw - 34, s: 0.62 * vw / 1280, bg: SKY, grow: 1, ly: 0.3 }
      : { x: vw * 0.235, y: vh * 0.5, s: min(0.56 * vh / 900, 0.37 * vw / 1280), bg: SKY, grow: 1, lx: 0.5 },
    egg(m) { const rim = m.top - 50, s = min(S0 * 1.12, (rim - m.cap.offsetHeight + 46) / 262); return { ...over(rim, 92, s), ly: -0.35, blush: 1 }; },
    mug: m => ({ ...over(m.top, 58, min(S0 * 1.22, (m.top - 74) / 232)), eyes: 'wide' }),
    code: m => ({ ...over(m.top, 101, min(S0 * 1.22, (m.top - 74) / 276)), eyes: 'tag', still: 1 }),
    nerd: m => ({ ...over(m.top, 101, min(S0 * (tall ? 1.02 : 1.2), (m.top - 74) / 292)), glasses: 1, ly: 0.6 }),
    robot: m => { const s = (m.top - (tall ? 64 : 16)) / 1050; return { ...over(m.top, 350, s), bg: NAVY, skin: STEEL, eyes: 'led', grow: 1, bot: 1 }; },
    mail: m => ({ ...over(m.top, 66, min(S0 * 1.05, (m.top - 74) / 244)), open: 34, ly: 0.5, turn: 0.45, nod: 0 }),
  };
  // grow: 1 is the real head, 6 is a head so big it fills the screen
  const NUM = { x: 0, y: 0, s: 1, w: 1, open: 0, lx: 0, ly: 0, turn: 1, nod: 1, grow: 6 };
  // how much of the screen a prop may cover, its bottom margin, and how long it is held (in screens)
  const HOLD = { home: [0, 0, 1], toast: [0, 34, 1.6], talk: [0, 0, 1.6], egg: [0.42, 0, 1.5], mug: [0.42, 0, 1.5], code: [0.42, 0, 1.5], nerd: [0.4, 0, 1.5], robot: [0.46, 0, 1.5], mail: [0.3, 0, 0.5] };
  const IN = 0.42, OUT = 0.36;

  function measure() {
    vw = root.clientWidth; vh = innerHeight; tall = vw <= 800;
    S0 = (tall ? 1.02 * vw : min(0.74 * vw, 1.2 * vh)) / 1000;
    let y = 0;
    beats = $$('.beat').map((el, i, all) => {
      const name = el.dataset.face, prop = $('.prop', el), [lo, gap, hold] = HOLD[name], m = { el, name, prop, pin: $('.pin', el), cap: $('.cap', el), i };
      if (prop) {
        if (name === 'talk') { prop.style.left = tall ? 0 : '44%'; prop.style.right = tall ? 0 : '5vw'; }
        m.H = prop.offsetHeight;
        // room the face needs above the prop, so short screens scroll the prop instead of squashing the duck
        const face = { toast: 70 + 170 * S0, talk: tall ? 0.33 * vh : 76, egg: m.cap?.offsetHeight + 236 * S0, mail: 74 + 244 * min(S0, 0.5) }[name] || 74 + 200 * min(S0, 0.5);
        const least = max(lo * vh, face);
        m.top = name === 'talk' && !tall ? max(least, (vh - m.H) / 2) : max(least, vh - m.H - gap);
        m.over = max(0, m.top + m.H + (gap || (name === 'talk' ? 40 : 0)) - vh);
      } else m.over = 0;
      m.at = y; m.len = hold * vh + m.over; y += m.len;
      el.style.height = m.len + vh + 'px'; el.style.marginTop = i ? -vh + 'px' : 0;
      (el.id ? el : i && all[i].parentElement.id === 'experience' && name === 'egg' ? el.parentElement : el).style.scrollMarginTop = i ? -(IN + 0.06) * vh + 'px' : 0;
      return m;
    });
    beats.forEach(m => { const { bg = YELLOW, skin = YELLOW, ...p } = POSES[m.name](m); m.pose = { ...NUM, ...p, bg, skin, eyes: p.eyes || 'round' }; m.grip = (m.top - m.pose.y) / m.pose.s; });
  }

  // pose at a scroll position: held in the middle of a beat, morphing across its edges
  const slid = (m, y) => clamp(y - m.at - IN * vh, 0, m.over);
  function poseAt(y) {
    const i = max(0, beats.findLastIndex(m => y >= m.at)), m = beats[i], n = beats[i + 1], span = (IN + OUT) * vh;
    let a = m, b = m, u = 0;
    if (n && n.at - y < OUT * vh) { a = m; b = n; u = (OUT * vh - (n.at - y)) / span; }
    else if (i && y - m.at < IN * vh) { a = beats[i - 1]; b = m; u = (OUT * vh + y - m.at) / span; }
    if (calm) u = u < 0.5 ? 0 : 1;
    const e = smooth(u), p = { near: e < 0.5 ? a : b, lift: lerp(slid(a, y), slid(b, y), e) };
    for (const k in NUM) p[k] = k === 's' || k === 'grow' ? a.pose[k] ** (1 - e) * b.pose[k] ** e : lerp(a.pose[k], b.pose[k], e);
    p.skin = a.pose.skin.map((c, j) => lerp(c, b.pose.skin[j], smooth((e - 0.42) / 0.16)));
    p.head = [a, b].find(m => m.pose.grow === 1)?.pose; p.bg = (p.head || b.pose).bg;
    return p;
  }

  function moveProps(y) {
    for (const m of beats) {
      const p = (y - m.at) / vh, rest = (m.at + m.len - y) / vh, last = m.i === beats.length - 1;
      if (p < -0.2 || (rest < -0.2 && !last)) { if (m.away !== (p < 0)) { m.away = p < 0; m.pin.style.translate = ''; place(m, m.away ? 0 : 1, m.away ? 0 : 1); } continue; }
      // the page scrolls ahead of the duck on a fast flick: keep the section on screen until the duck is done with it
      m.away = null; m.pin.style.translate = `0 ${scrollY - clamp(scrollY, m.at, m.at + m.len)}px`;
      place(m, m.i ? clamp(p / IN) : 1, last ? 0 : clamp((OUT - rest) / OUT), slid(m, y));
    }
  }
  function place(m, inn, out, scroll = 0) {
    if (calm) { inn = inn > 0.45 ? 1 : 0; out = out > 0.5 ? 1 : 0; }
    if (m.name === 'home') { title.style.transform = `translateY(${out ** 2 * vh * 0.6}px)`; for (const c of corners) { c.style.opacity = clamp(1 - out * 2.5) * now.intro; c.style.pointerEvents = out > 0.3 ? 'none' : ''; } return; }
    const e = 1 - (1 - inn) ** 3, drop = vh - m.top + 240, rest = m.top - scroll + (1 - e) * drop;
    // a held thing never rises past where the face is holding it, even while the face is still catching up
    const top = m.name === 'talk' ? rest : max(rest, now.y - now.lift + m.grip * now.s);
    let t = `translateY(${top + out ** 2 * (drop + scroll)}px)`;
    if (m.name === 'toast' && out) { // eaten
      const k = out ** 1.6, cx = now.x - vw / 2, cy = now.beakY + (100 + now.open * 0.45) * now.s - (top + m.H / 2);
      t = `translate(${cx * k}px,${top + cy * k}px) scale(${1 - k * 0.97})`;
    }
    if (m.name === 'talk') t = `translateY(${top}px) scale(${max(0, back(clamp(inn * 2 - 1)) * (1 - out ** 2))})`;
    if (m.name === 'nerd') {
      t = `translateY(${top + out ** 2 * drop}px)`;
      [$('p', m.prop), $('.what', m.prop), $('.yr', m.prop)].forEach((b, j) => b.style.transform = `translateX(${(j % 2 ? -1 : 1) * (1 - back(inn * 1.9 - j * 0.42)) * vw + [0, -10, 14][j]}px) rotate(${[0, 0.4, -0.7][j]}deg)`);
    }
    if (m.name === 'mail') { t += ` rotate(${(1 - e) * -5}deg)`; bill.style.zIndex = inn > 0 ? 2 : 0; } // the beak bites over the paper
    if (m.name === 'mug') t += ` rotate(${(1 - e) * 7}deg)`;
    m.prop.style.transform = t; const on = inn > 0 && out < 1; m.prop.style.opacity = +on; m.prop.style.pointerEvents = on ? '' : 'none';
    if (m.cap) m.cap.style.transform = `translateY(${(-(1 - e) - out ** 2) * m.cap.offsetHeight * 1.05}px)`;
  }
  const title = $('#home .title'), corners = [$('.socials'), $('.where')];

  /* ---------- springs ---------- */
  const spring = (x, k = 150, c = 19) => ({ x, v: 0, k, c });
  const pull = (s, to, dt) => { s.v += ((to - s.x) * s.k - s.v * s.c) * dt; s.x += s.v * dt; return s.x; };
  const sp = {}, now = { x: 0, y: 0, s: 1, open: 0 };
  for (const k in NUM) sp[k] = spring(0, 190, 24);
  Object.assign(sp, { yaw: spring(0, 90, 15), pitch: spring(0, 90, 15), qk: spring(0, 520, 20), hop: spring(0, 260, 15), puff: spring(0, 160, 16), moon: spring(0, 90, 11) });
  const looks = eyes.map(() => [spring(0, 260, 26), spring(0, 260, 26)]);

  /* ---------- voice ---------- */
  // Generated, not a recording: a buzzy throat pushed through two resonances, tuned to match real duck calls.
  const RATE = 22050;
  function voice() {
    const out = new Float32Array(RATE * 0.21), tubes = [[1150, 1650, 150, 1, 0, 0], [1800, 1900, 120, 0.28, 0, 0]];
    let phase = 0, x1 = 0, x2 = 0, top = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / out.length, open = sin(PI * t ** 0.8);
      phase += (200 + 40 * open) * (0.97 + 0.06 * random()) / RATE;
      const saw = 1 - phase % 1, x = saw ** 5 + 0.3 * saw * (random() - 0.5), buzz = x - x2;
      x2 = x1; x1 = x;
      for (const m of tubes) {
        const [shut, wide, width, gain, y1, y2] = m, k = Math.exp(-PI * width / RATE);
        m[4] = buzz * (1 - k) + 2 * k * cos(2 * PI * lerp(shut, wide, open) / RATE) * y1 - k * k * y2; m[5] = y1;
        out[i] += m[4] * gain;
      }
      out[i] *= min(1, t / 0.02) * min(1, 0.35 + t * 1.8) * min(1, (1 - t) / 0.2);
      top = max(top, abs(out[i]));
    }
    return out.map(v => v / top);
  }
  let audio, honk;
  function say(pitch = 1) {
    if (!window.AudioContext) return;
    audio ||= new AudioContext(); audio.resume();
    if (!honk) { honk = audio.createBuffer(1, RATE * 0.21, RATE); honk.copyToChannel(voice(), 0); }
    const src = new AudioBufferSourceNode(audio, { buffer: honk, playbackRate: pitch * (0.93 + random() * 0.14) });
    src.connect(new GainNode(audio, { gain: 0.35 })).connect(audio.destination); src.start();
  }
  // phones only unlock sound once the finger lifts
  addEventListener('touchend', () => audio?.resume(), { passive: true });

  /* ---------- moods ---------- */
  let time = 0, mood = null, active = 0, pokes = [], chewAt = -9, lookEl = null, typed = 0, ptr = null, lastNear = null, asleep = false, blinkAt = 1.8, shown = ['round', 'round'], swapAt = [-9, -9], born = calm || location.hash || scrollY > 40 ? 99 : 0;
  const feel = (m, secs = 1.2) => { mood = { ...m, until: time + secs }; };
  const wake = () => { if (asleep) { asleep = false; feel({ eyes: 'wide' }, 0.55); sp.hop.v = -900; } active = time; };
  const quack = () => { sp.qk.v = 34; letters.forEach((l, i) => l.v = -(260 + 60 * sin(i * 2))); };

  function poke(x, y) {
    const s = now.s, bx = now.beakX, by = now.beakY;
    pokes = [...pokes.filter(t => time - t < 3), time];
    if (abs(x - bx) < 200 * s * now.w && y > by - 60 * s && y < by + (180 + now.open) * s) {
      quack(); say(pokes.length > 9 ? 0.75 : pokes.length > 5 ? 1.3 : 1);
      if (pokes.length > 9) feel({ eyes: 'dizzy', spin: 1 }, 3);
      else if (pokes.length > 5) feel({ brow: 20, vein: 1, eyes: 'round' }, 2.2);
      return true;
    }
    for (let i = 0; i < 2; i++) if (hypot(x - now.eye[i][0], y - now.eye[i][1]) < 100 * s) { feel({ eyes: 'tag' }, 0.7); sp.hop.v = 500; return true; }
    for (let i = 0; i < 2; i++) if (hypot(x - now.cheek[i][0], (y - now.cheek[i][1]) * 1.6) < 90 * s) { feel({ eyes: 'happy', blush: 1 }, 1.6); return true; }
  }

  const moon = $('.moon'); let taps = 0, moonUntil = -1;

  /* ---------- drawing ---------- */
  let sy = scrollY, prev = 0, W = {};
  const spot = (x, y, d, yaw, pitch) => { const a = asin(clamp(x / R, -0.99, 0.99)), b = asin(clamp(y / R, -0.99, 0.99)); return [R * d * sin(a + yaw), y + R * d * (sin(b + pitch) - sin(b)), cos(a + yaw) / cos(a), cos(b + pitch) / cos(b)]; };

  function draw(dt) {
    const p = poseAt(sy), near = p.near.pose, name = p.near.name, idle = time - active;
    if (mood && time > mood.until) mood = null;
    if (lastNear && lastNear !== name) { if (lastNear === 'toast' && name === 'talk') chewAt = time; mood = null; lastNear = name; }
    lastNear ||= name;
    const chew = time - chewAt, chewing = !calm && name === 'talk' && chew > 0.25 && chew < 2, talking = !calm && name === 'talk' && chew > 2.3 && chew < 5.5;
    const home = name === 'home' && born > 3 && !calm, m = mood || {};
    if (home && idle > 18 && !asleep) asleep = true;
    if (!home) asleep = false;

    // body of the pose
    for (const k in NUM) now[k] = calm ? p[k] : pull(sp[k], p[k], dt);
    const s = now.s, breathe = calm ? 0 : sin(time * (asleep ? 1.6 : 2)) * (asleep ? 14 : 5), hop = pull(sp.hop, 0, dt), qk = pull(sp.qk, 0, dt);
    if (chewing) sp.puff.x = 0.8 + 0.2 * sin(time * 24);
    const puff = pull(sp.puff, 0, dt);

    // butterfly, for when nobody is touching anything
    let bug = null;
    if (home && !asleep && idle > 4.5 && idle < 13) {
      const f = idle - 4.5, a = smooth(f / 3), b = smooth((f - 5.6) / 2.2), sit = [now.beakLX || 0, (now.beakLY || 30) - 62];
      bug = [lerp(lerp(900, sit[0], a), -1000, b), lerp(lerp(-330, sit[1], a), -520, b)];
      const wob = (1 - a) + b; bug[0] += sin(f * 5) * 60 * wob; bug[1] += sin(f * 7.3) * 70 * wob;
      const flap = wob < 0.05 ? 0.55 + 0.45 * sin(f * 3) : abs(sin(f * 26));
      T(part.moth, `translate(${bug}) rotate(${sin(f * 3) * 12 * wob})`); T($('.l', part.moth), `scale(${0.25 + flap * 0.75} 1)`); T($('.r', part.moth), `scale(${0.25 + flap * 0.75} 1)`);
      if (f > 5.5 && !W.sneezed) { W.sneezed = true; quack(); }
    } else W.sneezed = false;
    show(part.moth, bug);

    // where it looks, in screen pixels
    let look = null;
    if (lookEl) { const r = lookEl.getBoundingClientRect(); look = [r.left + min(r.width - 12, 16 + typed * 8.5), r.top + r.height * 0.4]; }
    else if (bug) look = [now.x + bug[0] * s, now.y + bug[1] * s];
    else if (ptr && idle < 9) look = ptr;
    if (calm || near.still || asleep) look = null;
    let yaw = 0, pitch = 0;
    if (look) { yaw = clamp((look[0] - now.x) / vw * 0.62, -0.27, 0.27) * p.turn; pitch = clamp((look[1] - now.y) / vh * 0.34, -0.12, 0.06) * p.turn; }
    else if (!calm && !near.still && !asleep) { const g = sin(floor(time / 2.6) * 12.9); yaw = g * 0.09 * p.turn; pitch = p.ly * 0.06; }
    if (born < 1.3) yaw = born > 0.95 ? 0.2 : born > 0.62 ? -0.2 : 0;
    if (near.bot) { yaw = Math.round(yaw * 14) / 14; }
    yaw = pull(sp.yaw, yaw, dt); pitch = pull(sp.pitch, pitch, dt);

    // camera
    const spin = m.spin ? sin(time * 7) * 5 : 0, tilt = spin + (chewing ? sin(time * 12) * 1.6 : 0) + (asleep ? 4 : 0) + (calm ? 0 : sin(time * 0.9) * 0.6 * !near.still);
    now.lift = p.lift; const Y = now.y - p.lift + (breathe + hop * 0.12) * s;
    for (const c of cams) T(c, `translate(${now.x.toFixed(2)} ${Y.toFixed(2)}) rotate(${tilt.toFixed(3)}) scale(${s.toFixed(5)})`);
    document.body.style.backgroundColor = `rgb(${p.bg.map(Math.round)})`; root.style.setProperty('--skin', `rgb(${p.skin.map(Math.round)})`);

    // whole head, only when the camera is far enough back to see it
    const g = now.grow, bird = p.head && !p.head.bot, bot = p.head?.bot, far = 520 * (g - 1);
    show(part.head, 1); for (const k of ['far', 'shade', 'tuft']) show(part[k], bird);
    show(part.ears, bot); show(part.seams, bot); show(part.puff, puff > 0.02 && bird);
    T(part.head, `scale(${g})`);
    if (puff > 0.02) T(part.puff, `scale(${0.8 + puff * 0.28} 1)`);
    if (bird) { T(part.far, `translate(0 ${far})`); T(part.tuft, `translate(${yaw * 260} ${-pitch * 120 - far}) skewX(${-yaw * 30 + (calm ? 0 : sin(time * 2.4) * 3)})`); T(part.wing, `translate(-440 720) rotate(${name === 'talk' && !calm && chew > 1.8 && chew < 5 ? 78 + sin(time * 13) * 16 : 4 + breathe}) scale(0.85)`); T(part.shade, `translate(${-yaw * 90} 0) scale(${g})`); }
    if (bot) { T(part.ears, `scale(${g})`); T(part.seams, `translate(${yaw * 420} ${pitch * 300}) scale(${g})`); part.bulb.style.fill = calm || time % 1.2 < 0.6 ? '#ff7f6b' : '#ffd84d'; }

    // eyes
    let type = m.eyes || (asleep ? 'shut' : near.eyes);
    if (chewing && !m.eyes) type = 'happy';
    if (time > blinkAt + 0.17) blinkAt = time + (random() < 0.2 ? 0.12 : 2 + random() * 3);
    const blinking = !calm && time > blinkAt && 'round wide led star'.includes(type) ? sin((time - blinkAt) / 0.17 * PI) : 0;
    now.eye = []; now.cheek = [];
    const pos = [];
    eyes.forEach((el, i) => {
      const side = i ? 1 : -1, [x, y, kx, ky] = spot(side * 310, -90, 1, yaw, pitch), px = now.x + x * s, py = Y + y * s; pos[i] = [x, y, kx];
      now.eye[i] = [px, py];
      if (shown[i] !== type && time - swapAt[i] > 0.16) { swapAt[i] = time; }
      const sw = time - swapAt[i], shut = calm ? 0 : sw < 0.16 ? sin(sw / 0.16 * PI) : 0;
      if (shown[i] !== type && (sw > 0.08 || calm)) { shown[i] = type; }
      el.setAttribute('class', 'eye ' + shown[i]);
      let lx = p.lx, ly = p.ly;
      if (look) { const dx = look[0] - px, dy = look[1] - py, d = hypot(dx, dy) || 1, k = min(1, d / (vw * 0.22)); lx = dx / d * k; ly = dy / d * k; }
      if (born < 1.3) lx = yaw * 4;
      lx = pull(looks[i][0], lx, dt); ly = pull(looks[i][1], ly, dt);
      const jit = type === 'wide' && !calm ? sin(floor(time * 14) * 7.7 + i) * 4 : 0, open = clamp((born - 0.3) / 0.14) * (1 - max(blinking, shut) * 0.93);
      T(el, `translate(${(x + lx * 13).toFixed(2)} ${(y + ly * 11).toFixed(2)}) scale(${kx.toFixed(4)} ${(ky * open).toFixed(4)})` + (shown[i] === 'dizzy' ? ` rotate(${time * 420 * side})` : ''));
      T($('.shine', el), `translate(${(lx * 20).toFixed(2)} ${(ly * 18).toFixed(2)})`);
      T($('.dot', el), `translate(${lx * 32 + jit} ${ly * 30})`); T($('.core', el), `translate(${lx * 20} ${ly * 20})`);
      show(lens[i], near.glasses); T(lens[i], `translate(${x} ${y}) scale(${kx} 1)`);
      // brows, tears
      const brow = m.brow ?? (m.sad ? -16 : 0); show(brows[i], brow);
      if (brow) T(brows[i], `translate(${x} ${y - 122 + (brow > 0 ? 22 : 0)}) rotate(${-brow * side}) scale(${kx} 1)`);
      show(tears[i], m.tears); if (m.tears) { const f = calm ? 0.4 : (time * 0.8 + i * 0.5) % 1; T(tears[i], `translate(${x + side * 30} ${y + 96 + f * 170}) scale(${sin(f * PI) * 1.1})`); }
      // cheeks
      const [qx, qy, cx] = spot(side * 410, 40, 1, yaw, pitch), pop = back((born - 1) / 0.3); now.cheek[i] = [now.x + qx * s, Y + qy * s];
      T(cheeks[i], `translate(${qx + side * puff * 60} ${qy + puff * 20}) scale(${max(0.12, cx) * pop * (1 + puff * 0.35)} ${pop * (1 + puff * 0.5)})`);
      show($('.hatch', cheeks[i]), (m.blush || near.blush) && !near.bot); show($('.plus', cheeks[i]), near.bot); $('ellipse', cheeks[i]).style.display = near.bot ? 'none' : '';
    });
    show(part.frames, near.glasses);
    if (near.glasses) { const c = ([x, y, k]) => { const r = 116 * k; return `M${x - r} ${y}a${r} 116 0 1 0 ${2 * r} 0a${r} 116 0 1 0 ${-2 * r} 0`; }, [a, b] = pos; D(part.frames, `${c(a)}${c(b)}M${a[0] + 116 * a[2]} ${a[1] - 14}Q${(a[0] + b[0]) / 2} ${a[1] - 70} ${b[0] - 116 * b[2]} ${b[1] - 14}`); }
    show(part.sweat, m.sweat); if (m.sweat) T(part.sweat, `translate(${440 + yaw * 300} ${-190 + (time % 1) * 26})`);
    show(part.vein, m.vein); if (m.vein) T(part.vein, `translate(${430 + yaw * 300} -232) scale(${1 + 0.12 * sin(time * 16)})`);

    // beak
    let open = now.open + max(0, qk) * 95 + (chewing ? 14 + 13 * sin(time * 24) : 0) + (talking ? abs(sin(time * 8.5)) * 34 * (0.5 + 0.5 * sin(time * 2.3)) : 0) + (m.vein ? -30 : 0) + (asleep ? 6 + breathe * 0.6 : 0);
    open = max(-46, open);
    const w = now.w * (1 + max(0, qk) * 0.05 - (m.vein ? 0.12 : 0)), bx = R * 1.26 * sin(yaw), by = 30 + R * 1.2 * sin(pitch) * now.nod, pop = back((born - 1.25) / 0.3), q = n => (n * w).toFixed(1);
    const bt = `translate(${bx.toFixed(2)} ${by.toFixed(2)}) scale(${pop} ${pop}) translate(0 -30) skewX(${(-yaw * 7).toFixed(2)})`;
    beaks.forEach(b => T(b, bt)); now.beakX = now.x + bx * s; now.beakY = Y + (by - 30) * s; now.beakLX = bx; now.beakLY = by;
    const B = 166 + open, th = min(80 + open * 0.05, 118), Bi = B - th, h = B - 62, hi = max(24, Bi - 62), up = -max(0, qk) * 8;
    const inner = `C${q(-140)} ${62 + hi * 0.72} ${q(-88)} ${62 + hi} 0 ${62 + hi}S${q(140)} ${62 + hi * 0.72} ${q(155)} 62`, outer = `M${q(-155)} 62C${q(-152)} ${62 + h * 0.72} ${q(-92)} ${B} 0 ${B}S${q(152)} ${62 + h * 0.72} ${q(155)} 62`;
    const mouth = outer + `Q0 ${110 + up} ${q(-155)} 62Z`;
    D(part.mouth, mouth); D(gape, mouth);
    D(part.jaw, open < 9 ? mouth : `M${q(-155)} 62${inner}C${q(152)} ${62 + h * 0.72} ${q(92)} ${B} 0 ${B}S${q(-152)} ${62 + h * 0.72} ${q(-155)} 62Z`);
    const tg = part.tongue; tg.setAttribute('cx', 0); tg.setAttribute('cy', 62 + hi + min(40, open * 0.1)); tg.setAttribute('rx', 104 * w); tg.setAttribute('ry', max(0, min(150, open * 0.5)));
    D(part.upper, `M${q(-170)} ${32 + up}Q${q(-100)} ${-60 + up} 0 ${-40 + up}Q${q(100)} ${-60 + up} ${q(170)} ${32 + up}Q${q(190)} 70 ${q(140)} 82Q0 ${120 + up} ${q(-140)} 82Q${q(-190)} 70 ${q(-170)} ${32 + up}Z`);
    noses.forEach((n, i) => { n.setAttribute('cx', (i ? 38 : -38) * w + yaw * 70); n.setAttribute('cy', 2 + up + pitch * 40); n.style.display = name === 'toast' ? 'none' : ''; });
    show(part.noise, qk > 0.45); if (qk > 0.45) T(part.noise, `translate(${bx} ${by - 30}) scale(${0.8 + qk * 0.25})`);

    // a speck in the night sky, unless someone wakes it
    const night = near.bot && g < 1.2, rise = pull(sp.moon, night && time < moonUntil ? 1 : 0, calm ? 0.1 : dt), size = clamp(min(vw / 1400, vh / 850), 0.55, 1);
    show(moon, night);
    if (night) {
      const [x0, y0, x1, y1] = tall ? [vw * 0.08, 84, vw * 0.21, 142] : [vw * 0.955, vh * 0.36, vw - max(105 * size, vw * 0.13), max(vh * 0.32, 56 + 162 * size)];
      T(moon, `translate(${lerp(x0, x1, rise)} ${lerp(y0, y1, rise)}) rotate(${lerp(-38, calm ? 0 : sin(time * 1.7) * 7, clamp(rise))}) scale(${max(0.07, lerp(0.07, size, rise))})`);
      $('.crescent', moon).style.opacity = max(0.16 + 0.12 * taps, clamp(rise * 3)); $('.nilo', moon).style.opacity = clamp(rise * 4 - 1);
      T($('.peep', moon), `translate(0 ${-48 * (1 - (blinking ? 0.1 : 1))}) scale(1 ${blinking ? 0.1 : 1})`);
    } else taps = 0;

    // asleep
    show(part.snot, asleep); show(part.zzz, asleep);
    if (asleep) { const g = 0.75 + 0.6 * sin(time * 1.6); T(part.snot, `translate(${bx + 34} ${by - 26}) scale(${max(0.15, g)})`); $$('path', part.zzz).forEach((z, i) => { const f = (time * 0.28 + i / 3) % 1; T(z, `translate(${360 + f * 110 + sin(f * 9) * 14} ${-190 - f * 120}) scale(${(0.5 + f) * sin(f * PI)}) rotate(${-8 + f * 16})`); }); }

    // wordmark
    letters.forEach((l, i) => { l.v += (-l.y * 420 - l.v * 13) * dt; l.y += l.v * dt; const e = back((born - 1.35 - i * 0.05) / 0.32); l.el.style.transform = `translateY(${l.y.toFixed(2)}px) scale(${e.toFixed(3)}, ${(e * (1 - clamp(l.y / 90, -0.3, 0.3))).toFixed(3)})`; });
    now.intro = clamp((born - 1.75) / 0.3); $('.btn', title).style.opacity = now.intro;
    if (born < 3) { if (born > 1.3 && !W.hello) { W.hello = true; quack(); } }
  }

  /* ---------- running ---------- */
  function frame(ms) {
    const t = ms / 1000, dt = clamp(t - prev, 0.001, 0.033); prev = t; time = t; if (born < 3) born += dt;
    const y = clamp(scrollY, 0, 1e9); if (abs(y - W.y) > 1) wake(); if (y > 40) born = 99; W.y = y;
    sy = calm ? y : sy + (y - sy) * (1 - Math.exp(-dt * 13)); if (abs(y - sy) < 0.2) sy = y;
    bar.classList.toggle('on', y > 30);
    draw(dt); moveProps(sy);
    if (!calm && !document.hidden) requestAnimationFrame(frame);
  }
  const kick = () => requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !calm) kick(); });
  if (calm) for (const e of ['scroll', 'focusin', 'focusout', 'click', 'pointerover']) addEventListener(e, kick, { passive: true });

  function settle() { measure(); for (const m of beats) m.away = undefined; const p = poseAt(sy); for (const k in NUM) { sp[k].x = p[k]; sp[k].v = 0; } if (calm) kick(); }
  let size = '';
  // phone address bars resize the window while scrolling: ignore small height changes
  addEventListener('resize', () => { if (innerWidth !== size[0] || abs(innerHeight - size[1]) > 130) { size = [innerWidth, innerHeight]; const i = beats.findLastIndex(m => sy >= m.at), k = (sy - beats[i].at) / beats[i].len; settle(); scrollTo({ top: sy = beats[i].at + k * beats[i].len, behavior: 'instant' }); } });

  addEventListener('pointermove', e => { ptr = [e.clientX, e.clientY]; if (e.pointerType === 'mouse') wake(); root.style.cursor = !e.target.closest('a,button,input,textarea,label,.prop') && now.eye && hypot(e.clientX - now.beakX, e.clientY - now.beakY - 60 * now.s) < 190 * now.s ? 'pointer' : ''; }, { passive: true });
  addEventListener('pointerdown', e => { ptr = [e.clientX, e.clientY]; wake(); }, { passive: true });
  addEventListener('pointerup', e => { if (!calm && !e.target.closest('a,button,input,textarea,label,.prop')) poke(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener('pointerleave', () => ptr = null);
  addEventListener('keydown', wake);

  // reactions to what the visitor points at
  const reacts = [['.toasts article', { eyes: 'star' }], ['#home .btn', { eyes: 'star' }], ['.social', { eyes: 'happy', blush: 1 }], ['.control-btn.close', { sad: 1, tears: 1 }], ['.contact-form .btn', { eyes: 'star' }]];
  for (const [q, m] of reacts) for (const el of $$(q)) {
    el.addEventListener('pointerenter', e => e.pointerType === 'mouse' && feel(m, 1e9));
    el.addEventListener('pointerleave', () => { mood = null; });
  }
  // still here after a click means the browser refused to close the tab
  $('.control-btn.close').addEventListener('click', () => { quack(); say(0.75); if (!mood?.tears) feel({ sad: 1, tears: 1 }, 4); });

  moon.addEventListener('click', () => {
    if (time < moonUntil) return say(1.7);
    if (++taps < 3) return;
    taps = 0; moonUntil = time + 7; say(1.7); feel({ eyes: 'wide' }, 1);
    if (calm) { sp.moon.x = 1; sp.moon.v = 0; setTimeout(() => { sp.moon.x = 0; kick(); }, 7100); }
  });

  // it reads along while you type
  const form = $('.contact-form');
  form.addEventListener('focusin', e => { if (e.target.matches('input,textarea')) { lookEl = e.target; typed = e.target.value.split('\n').pop().length; } });
  form.addEventListener('focusout', () => lookEl = null);
  form.addEventListener('input', e => { typed = e.target.value.split('\n').pop().length; if (e.target.matches('textarea')) typed %= max(12, floor(e.target.clientWidth / 8.5)); sp.hop.v += 60; });
  form.addEventListener('invalid', () => feel({ sad: 1, sweat: 1 }, 2.4), true);

  // keyboard: bring the section that holds the focused thing on stage
  addEventListener('focusin', e => {
    const m = beats.find(b => b.el.contains(e.target)); if (!m || !e.target.matches(':focus-visible') || e.target.matches('.prop input, .prop textarea') && m.at + IN * vh <= scrollY) return;
    const r = e.target.getBoundingClientRect(), a = m.i ? m.at + (IN + 0.06) * vh : 0, b = m.i === beats.length - 1 ? m.at + m.len : max(a, m.at + m.len - (OUT + 0.06) * vh);
    if (scrollY < a || scrollY > b || r.bottom > vh || r.top < 0) scrollTo({ top: clamp(a + max(0, r.bottom - vh + 40) * (scrollY >= a && scrollY <= b), a, b), behavior: calm ? 'auto' : 'smooth' });
  });

  size = [innerWidth, innerHeight];
  settle();
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  sy = scrollY; settle();
  document.fonts?.ready.then(settle);
  kick();
})();
