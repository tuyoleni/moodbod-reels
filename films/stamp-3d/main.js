// Two free stamps — endowed progress, car wash (decoy-3d format).
// render(t) is a pure function of t. Three.js scene + 2D overlay for serif tags and subtitles.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { clamp, lerp, seg, ss, eio, eo, back, mulberry } from '/core/lib.js';

const W = 1080, H = 1920, BG = 0x141414, INKC = 0xF4F1EA, LIMEC = 0xD6F25A;
const CSS = { bg: '#141414', ink: '#F4F1EA', lime: '#D6F25A' };
const _ci = new THREE.Color(INKC), _cl = new THREE.Color(LIMEC);
const SAFE = { x0: 132, x1: 862, y0: 250, y1: 1500 };
await Promise.all(['60px Serif', '500 40px Jost', '600 40px Jost'].map(f => document.fonts.load(f)));
const LN = await (await fetch('lines.json')).json();
const SC = LN.scenes.map(s => s.start);
const LINES = LN.scenes.flatMap((s, i) => s.lines.map(l => ({ ...l, sc: i })));
const DUR = +(LN.total + 2.2).toFixed(2); window.DUR = DUR;

// beat time = when a phrase starts inside a line (char-proportional)
function at(sub) {
  for (const l of LINES) { const k = l.text.indexOf(sub); if (k >= 0) return l.start + l.dur * k / l.text.length; }
  throw new Error('no beat ' + sub);
}

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.setClearColor(BG, 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(BG, 6, 16);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 100);
const ov = document.getElementById('ov'), g = ov.getContext('2d');

const grid = new THREE.GridHelper(80, 160, 0x45453f, 0x2e2e2a); scene.add(grid);

const mat = (w = 2.6, o = 1) => { const m = new LineMaterial({ color: INKC, linewidth: w, transparent: true, opacity: o, fog: true }); m.resolution.set(W, H); return m; };
const fillMat = () => new THREE.MeshBasicMaterial({ color: BG, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
function edges(geo, w = 2.6, th = 20) { const lg = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, th)); return new LineSegments2(lg, mat(w)); }
function segs(arr, w = 1.3, o = .55) { const lg = new LineSegmentsGeometry(); lg.setPositions(arr); return new LineSegments2(lg, mat(w, o)); }
function obj(geo, w = 2.6, th = 20) {
  const G = new THREE.Group(); const m = new THREE.Mesh(geo, fillMat()); const l = edges(geo, w, th);
  G.add(m, l); G.userData.lines = [l]; G.userData.w = [w]; return G;
}
// set brightness/width multipliers on every line in a group
function look(G, o = 1, wk = 1, acc = 0) { G.traverse(c => { if (c.isLineSegments2) { c.material.color.copy(_ci).lerp(_cl, acc); c.material.opacity = o * (c.userData.base ?? 1); c.material.linewidth = (c.userData.lw ?? (c.userData.lw = c.material.linewidth)) * wk; } }); }

// box with a fine grid on its faces (the "grid tower" look)
function gridBox(w, h, d, step = .1) {
  const G = obj(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), 2.6);
  const p = [], nx = Math.max(1, Math.round(w / step)), ny = Math.max(1, Math.round(h / step)), nz = Math.max(1, Math.round(d / step));
  const e = .002;
  for (const s of [-1, 1]) {
    const z = s * (d / 2 + e), x = s * (w / 2 + e);
    for (let i = 1; i < nx; i++) { const xx = -w / 2 + w * i / nx; p.push(xx, 0, z, xx, h, z); }
    for (let j = 1; j < ny; j++) { const yy = h * j / ny; p.push(-w / 2, yy, z, w / 2, yy, z); p.push(x, yy, -d / 2, x, yy, d / 2); }
    for (let k = 1; k < nz; k++) { const zz = -d / 2 + d * k / nz; p.push(x, 0, zz, x, h, zz); }
  }
  for (let i = 1; i < nx; i++) { const xx = -w / 2 + w * i / nx; p.push(xx, h + e, -d / 2, xx, h + e, d / 2); }
  for (let k = 1; k < nz; k++) { const zz = -d / 2 + d * k / nz; p.push(-w / 2, h + e, zz, w / 2, h + e, zz); }
  const L = segs(p, 1.2, .5); L.userData.base = .5; G.add(L); return G;
}


// ------------------------------------------------------------------ camera
const tgt = new THREE.Vector3(), right = new THREE.Vector3();
function setCam(tx, ty, tz, az, el, d, fov = 40) {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  camera.fov = fov; camera.updateProjectionMatrix();
  tgt.set(tx, ty, tz);
  camera.position.set(tx + d * Math.sin(a) * Math.cos(e), ty + d * Math.sin(e), tz + d * Math.cos(a) * Math.cos(e));
  camera.lookAt(tgt); camera.updateMatrixWorld();
  // centre the subject on the safe column (x 497 rather than 540)
  const visW = 2 * d * Math.tan(THREE.MathUtils.degToRad(fov) / 2) * (W / H);
  right.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(visW * (540 - (SAFE.x0 + SAFE.x1) / 2) / W);
  camera.position.add(right); tgt.add(right); camera.lookAt(tgt); camera.updateMatrixWorld();
  scene.fog.near = d * .85; scene.fog.far = d * 2.4;
}
const P3 = new THREE.Vector3();
function proj(x, y, z) { P3.set(x, y, z).project(camera); return [(P3.x * .5 + .5) * W, (-P3.y * .5 + .5) * H]; }
function projObj(o, y = 0) { o.updateMatrixWorld(); P3.set(0, y, 0).applyMatrix4(o.matrixWorld).project(camera); return [(P3.x * .5 + .5) * W, (-P3.y * .5 + .5) * H]; }

// ------------------------------------------------------------------ overlay helpers
function textW(s, font, track = 0) { g.font = font; g.letterSpacing = track + 'px'; const w = g.measureText(s).width; g.letterSpacing = '0px'; return w; }
// black box, thin white border, white serif — the label tag. inv = white box, black text.
function tag(x, y, lines, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return;
  const px = o.px || 40, font = `${px}px Serif`, sub = o.sub;
  const padX = px * .45, lh = px * 1.08;
  let w = Math.max(...lines.map(s => textW(s, font))) + padX * 2; if (sub) w = Math.max(w, textW(sub, `600 ${px * .5}px Jost`, 3) + padX * 2);
  const h = lines.length * lh + px * .38 + (sub ? px * .7 : 0);
  let bx = x - w / 2, by = y - h;
  bx = clamp(bx, SAFE.x0, SAFE.x1 - w); by = Math.max(by, SAFE.y0);
  g.save(); g.globalAlpha = a;
  if (o.anchor) { // leader line + dot
    const [ax, ay] = o.anchor;
    g.strokeStyle = o.inv ? CSS.lime : 'rgba(244,241,234,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + w / 2, by + h); g.lineTo(ax, ay); g.stroke();
    g.fillStyle = o.inv ? CSS.lime : CSS.ink; g.beginPath(); g.arc(ax, ay, 5, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = o.inv ? CSS.lime : CSS.bg; g.fillRect(bx, by, w, h);
  g.strokeStyle = o.inv ? CSS.lime : CSS.ink; g.lineWidth = 2; g.strokeRect(bx + 1, by + 1, w - 2, h - 2);
  g.fillStyle = o.inv ? '#111' : CSS.ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let yy = by + px * .19;
  if (sub) { g.font = `600 ${px * .5}px Jost`; g.letterSpacing = '3px'; g.globalAlpha = a * .75; g.fillText(sub, bx + w / 2 + 1.5, yy + px * .55); g.letterSpacing = '0px'; g.globalAlpha = a; yy += px * .7; }
  g.font = font; lines.forEach((s, i) => g.fillText(s, bx + w / 2, yy + (i + 1) * lh - px * .2));
  g.restore();
}
function wrap(s, font, maxW) {
  const ws = s.split(' '), out = []; let cur = '';
  for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (textW(t, font) > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}

// ------------------------------------------------------------------ subtitles
const FIX = s => s.replace('Nineteen percent', '19%').replace('Thirty four percent', '34%');
const CHUNKS = [];
for (const l of LINES) {
  let parts = l.text.split(/(?<=[.?])\s+/);
  parts = parts.flatMap(p => p.length > 48 ? p.split(/(?<=,)\s+/) : [p]);
  let c = 0; const N = l.text.length;
  for (const p of parts) { const k = l.text.indexOf(p, c); CHUNKS.push({ who: l.who, sc: l.sc, text: FIX(p), t0: l.start + l.dur * k / N, t1: l.start + l.dur * (k + p.length) / N }); c = k + p.length; }
}
const WHO = { barista: 'BARISTA', customer: 'CUSTOMER' };
const KEY = w => /[$%0-9]/.test(w);
function subtitles(t) {
  let cur = null; for (const c of CHUNKS) if (t >= c.t0 - .04 && t < c.t1 + .3 && c.sc < 6) cur = c;
  if (!cur) return;
  const u = eo(seg(t, cur.t0 - .04, cur.t0 + .14));
  const font = '500 46px Jost', ls = wrap(cur.text, font, 700), lh = 62;
  const cx = (SAFE.x0 + SAFE.x1) / 2, y1 = 1478, y0 = y1 - ls.length * lh;
  g.save(); g.globalAlpha = u; g.font = font; g.textAlign = 'left';
  ls.forEach((ln, i) => {
    const sp = textW(' ', font), y = y0 + (i + 1) * lh - 14 + (1 - u) * 10; let x = cx - textW(ln, font) / 2;
    for (const w of ln.split(' ')) {
      const ww = textW(w, font);
      if (KEY(w)) { const core = w.replace(/[.,?]$/, ''), cw = textW(core, font); g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x - 8, y - 40, cw + 16, 54, 8); g.fill(); g.fillStyle = '#111'; g.fillText(core, x, y); if (core !== w) { g.fillStyle = CSS.ink; g.fillText(w.slice(core.length), x + cw, y); } }
      else { g.fillStyle = CSS.ink; g.fillText(w, x, y); }
      x += ww + sp;
    }
  });
  g.restore();
}
function srcNote(t, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a * .6; g.fillStyle = CSS.ink; g.font = '500 26px Jost'; g.letterSpacing = '2px'; g.textAlign = 'left';
  g.fillText('NUNES & DRÈZE · J. CONSUMER RESEARCH (2006)', SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
}


// ------------------------------------------------------------------ objects
const rnd = mulberry(5);
function car(s = 1) {
  const G = new THREE.Group(), I = new THREE.Group(); G.add(I);
  I.add(obj(new THREE.BoxGeometry(1.6, .3, .7).translate(0, .2, 0), 2.6));
  I.add(obj(new THREE.BoxGeometry(.85, .28, .62).translate(-.1, .49, 0), 2.6));
  for (const x of [-.5, .5]) for (const z of [-.37, .37]) {
    const w = obj(new THREE.CylinderGeometry(.14, .14, .1, 14).rotateX(Math.PI / 2), 2.4, 15); w.position.set(x, .14, z); I.add(w);
  }
  // grille / window lines
  I.add(segs([-.52, .49, .32, -.52, .49, -.32, .32, .49, .32, .32, .49, -.32], 1.2, .5));
  G.scale.setScalar(s); return G;
}
function stampsOf(n) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    const S = obj(new THREE.CylinderGeometry(.1, .1, .035, 16).rotateX(Math.PI / 2), 2.2, 15);
    S.position.set(-.54 + (i % 5) * .27, (n > 5 ? .66 - Math.floor(i / 5) * .34 : .5), .045); arr.push(S);
  }
  return arr;
}
function card(n) {
  const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(1.5, .95, .05).translate(0, .475, 0), 2.6));
  G.userData.st = stampsOf(n); G.userData.st.forEach(s => G.add(s)); return G;
}
function setStamps(C, got, tPop, o = 1, hiRest = 0) { // got stamped (lime, raised), the rest plain/dim; hiRest lights the unstamped lime
  C.userData.st.forEach((s, i) => {
    const pk = tPop[i] === undefined ? 0 : back(seg(t_, tPop[i], tPop[i] + .4), 1.6);
    const on = i < got ? 1 : 0;
    const vis = on ? Math.max(.001, pk) : 1;
    s.scale.set(1, 1, on ? 1 + 1.2 * Math.min(1, pk) : 1); s.position.z = .045 + (on ? .02 * Math.min(1, pk) : 0);
    look(s, o, on ? 1.5 : 1, on ? ss(pk) : hiRest * .9); void vis;
  });
}
let t_ = 0;
const CARDS = [card(8), card(10), card(10), card(8)]; CARDS.forEach(c => scene.add(c));
const CAR = [car(1), car(1)]; CAR.forEach(c => scene.add(c));
const TOW = [gridBox(.7, .95, .7, .1583), gridBox(.7, 1.7, .7, .1417)]; TOW.forEach(c => scene.add(c));
// finish track
const PLATES = Array.from({ length: 10 }, (_, i) => { const p = obj(new THREE.BoxGeometry(.22, .03, .5).translate(0, .015, 0), 2.2); scene.add(p); return p; });
const ARCH = new THREE.Group(); scene.add(ARCH);
for (const x of [-.32, .32]) { const p = gridBox(.07, 1.1, .07, .1); p.position.x = x; ARCH.add(p); }
ARCH.add(Object.assign(obj(new THREE.BoxGeometry(.8, .12, .07).translate(0, 1.16, 0), 2.6), {}));
// shop
const SHOP = new THREE.Group(); scene.add(SHOP);
SHOP.add(gridBox(2.0, .7, .6, .2));
for (const x of [-1.0, 1.0]) { const p = gridBox(.06, 1.5, .06, .25); p.position.set(x, 0, .25); SHOP.add(p); }
const AWN = obj(new THREE.BoxGeometry(2.3, .07, .9).translate(0, 1.55, .1), 2.6); SHOP.add(AWN);
const SHCARD = card(10); SHCARD.scale.setScalar(.55); SHCARD.position.set(.45, .7, .1); SHOP.add(SHCARD);
const BTN = obj(new THREE.CylinderGeometry(.16, .18, .06, 20).translate(0, .03, 0), 2.4, 15); BTN.position.set(-.55, .7, .15); SHOP.add(BTN);
// clipboard with ruled lines
const CLIP = new THREE.Group(); scene.add(CLIP);
CLIP.add(obj(new THREE.BoxGeometry(.7, .95, .035).translate(0, .475, 0), 2.6));
const lp = []; for (let i = 0; i < 6; i++) lp.push(-.25, .78 - i * .12, .03, .25, .78 - i * .12, .03);
const CLINES = segs(lp, 1.8, .9); CLINES.userData.base = .9; CLIP.add(CLINES);

// ------------------------------------------------------------------ beats
const B = {
  two: at('Two stamps'), nice: at('Nice.'), almost: at('Almost twice'),
  res: at('Researchers'), eight: at('One card needed'), ten: at('The other needed'), already: at('two were already'), same: at('Same eight'),
  p19: at('Nineteen'), p34: at('Thirty four'), closer: at('A head start makes'), feel: at('feel closer'),
  biz: at('Now think'), form: at('A long booking'), empty: at('An empty loyalty'), another: at('Another form'), zero: at("That's starting"),
  give: at('Give them'), stamp: at('A stamp on'), saved: at('Details saved'), tap: at('Booking in one'), we: at("That's what we build"),
  send: at('Send this'), shop: at('owns a shop'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [...CARDS, ...CAR, ...TOW, ...PLATES, ARCH, SHOP, CLIP].forEach(o => o.visible = false); }
function headline(lines, y, px, hl, t, a = 1) {
  const font = `${px}px Serif`; g.save(); g.font = font; g.textAlign = 'left'; g.globalAlpha = a;
  lines.forEach((ln, i) => {
    const w = textW(ln, font), x = (SAFE.x0 + SAFE.x1) / 2 - w / 2, yy = y + i * (px * 1.12);
    if (hl[i]) { const k = ln.indexOf(hl[i]), pre = textW(ln.slice(0, k), font), hw = textW(hl[i], font); g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x + pre - 10, yy - px * .8, hw + 20, px * 1.0, 10); g.fill(); g.fillStyle = CSS.ink; g.fillText(ln.slice(0, k), x, yy); g.fillStyle = '#111'; g.fillText(hl[i], x + pre, yy); g.fillStyle = CSS.ink; g.fillText(ln.slice(k + hl[i].length), x + pre + hw, yy); }
    else { g.fillStyle = CSS.ink; g.fillText(ln, x, yy); }
  });
  g.restore();
}

// ------------------------------------------------------------------ render
function render(t) {
  t_ = t; const S = shot(t), drawTags = [];
  hideAll(); g.clearRect(0, 0, W, H);

  if (S === 0) { // hook: a card with two free stamps handed over at the car wash
    const u = seg(t, 0, SC[1]);
    setCam(0, .72, 0, lerp(-14, 4, eio(u)), lerp(5, 9, u), lerp(11.6, 10.6, eio(u)), 34);
    const cx = lerp(-3.4, -.74, eo(seg(t, 0, 1.3)));
    CAR[0].scale.setScalar(.85); CAR[0].visible = true; CAR[0].position.set(cx, 0, 0); CAR[0].rotation.y = 0; look(CAR[0], 1, 1, 0);
    const C = CARDS[1]; C.visible = true; C.position.set(.78, 0, 0); C.rotation.y = -.25; C.scale.setScalar(.78);
    setStamps(C, 2, [B.two + .25, B.two + .75], 1, 0);
    headline(['Two free stamps.', 'Almost twice', 'the comebacks.'], 390, 84, [null, 'Almost twice', null], t);
  }

  if (S === 1) { // two cards: 8 stamps vs 10 with two done
    const u = seg(t, SC[1], SC[2]);
    setCam(0, .5, 0, lerp(12, -8, eio(u)), lerp(7, 11, u), lerp(11.4, 10.4, eio(u)), 36);
    const A = CARDS[0], Bc = CARDS[2];
    const ra = eo(seg(t, B.eight - .1, B.eight + .5)), rb = eo(seg(t, B.ten - .1, B.ten + .5));
    A.visible = ra > .02; A.position.set(-.76, 0, 0); A.rotation.y = .22; A.scale.set(.8, .8 * Math.max(.001, ra), .8);
    Bc.visible = rb > .02; Bc.position.set(.76, 0, 0); Bc.rotation.y = -.22; Bc.scale.set(.8, .8 * Math.max(.001, rb), .8);
    const hi = ss(seg(t, B.same, B.same + .4));
    setStamps(A, 0, [], 1, hi); setStamps(Bc, 2, [B.already + .2, B.already + .6], 1, hi);
    look(A, 1, 1, 0); // card slab colour stays ink
    const [ax, ay] = projObj(A, 1.2), [bx, by] = projObj(Bc, 1.2);
    drawTags.push(() => tag(ax, ay - 16, ['8 stamps'], { a: ss(seg(t, B.eight + .15, B.eight + .5)), px: 50, sub: 'CARD ONE' }));
    drawTags.push(() => tag(bx, by - 16, ['10 stamps'], { a: ss(seg(t, B.ten + .15, B.ten + .5)), px: 50, sub: 'CARD TWO' }));
    const dA = ss(seg(t, B.already + .6, B.already + .9));
    drawTags.push(() => tag(bx, by + 250, ['2 done'], { a: dA * (1 - hi), px: 40, inv: true }));
    drawTags.push(() => tag((ax + bx) / 2, Math.max(ay, by) + 330, ['8 washes to go'], { a: hi, px: 54, inv: true }));
    srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)));
  }

  if (S === 2) { // 19% vs 34%
    const u = seg(t, SC[2], SC[3]);
    setCam(0, .85, 0, lerp(-12, 10, eio(u)), lerp(3, 7, u), lerp(10.2, 9.2, eio(u)), 38);
    [[-.6, B.p19, '19%', 'CARD ONE'], [.6, B.p34, '34%', 'CARD TWO']].forEach(([x, tb, lab, sub], i) => {
      const T = TOW[i]; const r = eo(seg(t, tb - .1, tb + .8));
      T.visible = r > .02; T.position.set(x, 0, 0); T.scale.set(1, Math.max(.001, r), 1);
      look(T, i ? 1 : .8, 1, i ? ss(seg(t, B.p34, B.p34 + .5)) : 0);
      const [px, py] = projObj(T, [.95, 1.7][i] * r + .05);
      drawTags.push(() => tag(px, py - 14, [lab], { a: ss(seg(t, tb + .3, tb + .7)), px: 60, sub, inv: i === 1 }));
    });
    srcNote(t, 1);
  }

  if (S === 3) { // finish line feels closer
    const u = seg(t, SC[3], SC[4]);
    setCam(0, .6, 0, lerp(-10, 10, eio(u)), lerp(7, 12, u), lerp(12.4, 11.6, eio(u)), 36);
    const hs = eio(seg(t, B.feel - .6, B.feel + .3));
    PLATES.forEach((p, i) => { p.visible = true; p.position.set(-1.0 + i * .23, 0, 0); look(p, 1, 1, i < 2 ? hs : 0); });
    ARCH.visible = true; ARCH.position.set(1.25, 0, 0); look(ARCH, 1, 1, ss(seg(t, B.feel, B.feel + .5)));
    const C = CAR[1]; C.visible = true; C.scale.setScalar(.45); C.position.set(lerp(-1.0, -.55, hs), .03, 0); look(C, 1, 1, 0);
    const [fx, fy] = projObj(ARCH, 1.4); const [sx, sy] = projObj(C, .5);
    drawTags.push(() => tag(fx - 20, fy - 14, ['the finish line'], { a: ss(seg(t, B.feel, B.feel + .4)), px: 46, inv: true }));
    drawTags.push(() => tag(sx, sy + 150, ['head start'], { a: hs, px: 42 }));
    srcNote(t, 1 - ss(seg(t, SC[4] - .5, SC[4] - .1)));
  }

  if (S === 4) { // your business: starting from zero
    const u = seg(t, SC[4], SC[5]);
    setCam(0, .85, 0, lerp(-12, 8, eio(u)), lerp(6, 9, u), lerp(12.6, 11.8, eio(u)), 36);
    SHOP.visible = true; SHOP.position.set(.22, 0, 0); look(SHOP, 1, 1, 0);
    SHCARD.visible = true; setStamps(SHCARD, 0, [], 1, 0);
    BTN.visible = false;
    CLIP.visible = true; CLIP.position.set(-1.05, 0, .5); CLIP.rotation.y = .3; look(CLIP, 1, 1, 0);
    const cr = eo(seg(t, B.form, B.form + .5)); CLIP.scale.set(1, Math.max(.001, cr), 1); CLIP.visible = cr > .02;
    const [cx, cy] = projObj(CLIP, 1.0), [kx, ky] = projObj(SHCARD, .55);
    drawTags.push(() => tag(cx, cy - 16, ['long form'], { a: ss(seg(t, B.form + .3, B.form + .7)), px: 44 }));
    drawTags.push(() => tag(kx + 70, ky - 80, ['empty card'], { a: ss(seg(t, B.empty, B.empty + .35)), px: 44 }));
    const zA = ss(seg(t, B.zero, B.zero + .3));
    drawTags.push(() => tag((SAFE.x0 + SAFE.x1) / 2, 1330, ['starting from zero'], { a: zA, px: 56, inv: true }));
  }

  if (S === 5) { // the fix, and what Moodbod builds
    const u = seg(t, SC[5], SC[6]);
    setCam(0, .85, 0, lerp(8, -8, eio(u)), lerp(7, 10, u), lerp(12.4, 11.6, eio(u)), 36);
    SHOP.visible = true; SHOP.position.set(.22, 0, 0); look(SHOP, 1, 1, 0);
    SHCARD.visible = true; setStamps(SHCARD, 2, [B.stamp + .3, B.stamp + .8], 1, 0);
    BTN.visible = true; const press = Math.sin(clamp(seg(t, B.tap + .6, B.tap + 1.1)) * Math.PI);
    BTN.position.y = .7 - .03 * press; look(BTN, 1, 1 + .4 * press, ss(seg(t, B.tap, B.tap + .4)));
    CLIP.visible = true; CLIP.position.set(-1.05, 0, .5); CLIP.rotation.y = .3; CLIP.scale.set(1, 1, 1);
    look(CLIP, 1, 1, ss(seg(t, B.saved, B.saved + .5)));
    const [kx, ky] = projObj(SHCARD, .55), [cx, cy] = projObj(CLIP, 1.0), [bx, by] = projObj(BTN, .1);
    drawTags.push(() => tag(kx + 70, ky - 80, ['first stamp free'], { a: ss(seg(t, B.stamp + .6, B.stamp + .9)), px: 42, inv: true }));
    drawTags.push(() => tag(cx, cy - 16, ['details saved'], { a: ss(seg(t, B.saved + .2, B.saved + .55)), px: 42 }));
    drawTags.push(() => tag(bx, by + 120, ['1 tap'], { a: ss(seg(t, B.tap + .3, B.tap + .6)), px: 42 }));
    const wA = ss(seg(t, B.we, B.we + .35));
    drawTags.push(() => tag((SAFE.x0 + SAFE.x1) / 2, 1330, ['built by Moodbod'], { a: wA, px: 56, inv: true }));
  }

  if (S === 6) { // CTA
    const u = seg(t, SC[6], DUR);
    setCam(0, .72, 0, lerp(-8, 6, eio(u)), lerp(7, 10, u), lerp(13.2, 12.4, eio(u)), 34);
    CAR[0].scale.setScalar(.85); CAR[0].visible = true; CAR[0].position.set(-.74, 0, 0); CAR[0].rotation.y = 0; look(CAR[0], 1, 1, 0);
    const C = CARDS[1]; C.visible = true; C.position.set(.78, 0, 0); C.rotation.y = -.25; C.scale.setScalar(.78); setStamps(C, 2, [], 1, 0);
    const head = 'Send this to the friend who owns a shop.';
    const font = '74px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 6);
    g.save(); g.textAlign = 'left'; g.font = font;
    ls.forEach((ln, li) => {
      const lw = textW(ln, font); let x = (SAFE.x0 + SAFE.x1) / 2 - lw / 2; const y = 400 + li * 86;
      for (const w of ln.split(' ')) {
        const k = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * k / head.length;
        const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = k >= head.indexOf('owns') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
        x += textW(w + ' ', font); wi++;
      }
    });
    g.restore();
    const hA = ss(seg(t, tl.start + tl.dur + .1, tl.start + tl.dur + .5));
    drawTags.push(() => {
      const cx = (SAFE.x0 + SAFE.x1) / 2, font = '64px Serif', h = '@moodbod.agency', w = textW(h, font), u = eo(seg(t, tl.start + tl.dur + .25, tl.start + tl.dur + .85));
      g.save(); g.globalAlpha = hA; g.textAlign = 'center';
      g.font = '600 26px Jost'; g.letterSpacing = '6px'; g.fillStyle = 'rgba(244,241,234,.7)'; g.fillText('FOLLOW FOR MORE', cx + 3, 1392); g.letterSpacing = '0px';
      g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(cx - w / 2 - 18, 1410, (w + 36) * u, 78, 12); g.fill();
      g.font = font; g.fillStyle = '#111'; g.fillText(h, cx, 1466 + (1 - hA) * 8);
      g.restore();
    });
  }

  renderer.render(scene, camera);
  drawTags.forEach(f => f());
  subtitles(t);
  for (const k of [1, 2, 3, 4, 5, 6]) { const d = 1 - ss(seg(t, SC[k] - .02, SC[k] + .16)); if (t >= SC[k] - .02 && d > 0) { g.fillStyle = `rgba(20,20,20,${d})`; g.fillRect(0, 0, W, H); } }
  if (new URLSearchParams(location.search).has('safe')) {
    g.save(); g.strokeStyle = 'rgba(255,0,0,.8)'; g.lineWidth = 3; g.strokeRect(SAFE.x0, SAFE.y0, SAFE.x1 - SAFE.x0, SAFE.y1 - SAFE.y0); g.restore();
  }
}
window.render = t => render(t);
window.READY = true;
