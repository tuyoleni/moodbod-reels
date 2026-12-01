// Hotel towel card — social proof (decoy-3d format).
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
const FIX = s => s.replace('Thirty five percent', '35%').replace('Forty four percent', '44%');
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
  g.fillText('GOLDSTEIN, CIALDINI & GRISKEVICIUS · JCR (2008)', SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
}


// ------------------------------------------------------------------ objects
const rnd = mulberry(9);
const sp = x => x <= 0 ? 0 : x >= 1 ? 1 : back(x, 1.6) - (x < .18 ? .06 * Math.sin(x / .18 * Math.PI) : 0);
function hangCard() { // door-hanger card, pivot at its top; ruled text lines
  const G = new THREE.Group(), I = new THREE.Group(); G.add(I);
  I.add(obj(new THREE.BoxGeometry(.85, 1.25, .04).translate(0, -.625, 0), 2.6));
  const ring = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, b = (k + 1) / 24 * Math.PI * 2; ring.push(Math.cos(a) * .09, -.16 + Math.sin(a) * .09, .025, Math.cos(b) * .09, -.16 + Math.sin(b) * .09, .025); }
  I.add(segs(ring, 1.6, .8));
  const ln = []; for (let k = 0; k < 7; k++) ln.push(-.28, -.42 - k * .1, .025, k % 3 === 2 ? .1 : .28, -.42 - k * .1, .025);
  const L = segs(ln, 1.8, .9); L.userData.base = .9; I.add(L);
  return G;
}
function towelRail() {
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(1.3, .05, .05).translate(0, 1.3, 0), 2.6));
  for (const x of [-.65, .65]) G.add(obj(new THREE.BoxGeometry(.05, .12, .12).translate(x, 1.3, -.04), 2.4));
  const T = gridBox(.95, .75, .09, .1583); T.position.set(0, .55, .06); T.userData.towel = true; G.add(T);
  G.userData.towel = T; return G;
}
const HCARDS = [hangCard(), hangCard(), hangCard()]; HCARDS.forEach(c => scene.add(c));
const RAIL = towelRail(); scene.add(RAIL);
const TOW = [gridBox(.7, 1.05, .7, .15), gridBox(.7, 1.32, .7, .1467)]; TOW.forEach(c => scene.add(c));
const CUBES = Array.from({ length: 9 }, (_, i) => { const c = gridBox(.2, .34, .2, .0567); scene.add(c); return c; });
const SHOP = new THREE.Group(); scene.add(SHOP);
SHOP.add(gridBox(2.0, .7, .6, .2));
for (const x of [-1.0, 1.0]) { const p = gridBox(.06, 1.5, .06, .25); p.position.set(x, 0, .25); SHOP.add(p); }
SHOP.add(obj(new THREE.BoxGeometry(2.3, .07, .9).translate(0, 1.55, .1), 2.6));
const BOARD = new THREE.Group(); BOARD.position.set(.5, .7, .1); SHOP.add(BOARD);
BOARD.add(obj(new THREE.BoxGeometry(1.0, .55, .05).translate(0, .275, 0), 2.6));
const STARS = Array.from({ length: 5 }, (_, i) => { const s = obj(new THREE.OctahedronGeometry(.085).scale(1, 1, .3), 2.2, 15); s.position.set(-.38 + i * .19, .28, .04); BOARD.add(s); return s; });
const PEOPLE = Array.from({ length: 3 }, (_, i) => { const c = gridBox(.16, .3, .16, .0533); c.position.set(-.55 + i * .3, .7, .38); SHOP.add(c); return c; });
const POP = obj(new THREE.BoxGeometry(.5, .16, .04).translate(0, .08, 0), 2.4); POP.position.set(-.6, .7, .15); SHOP.add(POP);

// ------------------------------------------------------------------ beats
const B = {
  card: at('Please reuse'), ignored: at('Most guests ignored'),
  res: at('Researchers'), one: at('One asked'), other: at('The other said'), same: at('Same hotel'),
  p35: at('Thirty five'), p44: at('Forty four'), people: at('We do what'),
  biz: at('Now think'), web: at('A website with no'), shopb: at('A shop with no'), anyone: at('Is anyone'), alone: at("That's guessing"),
  show: at('Show them'), real: at('Real reviews'), recent: at('Recent orders'), pop: at('Most popular'), we: at("That's what we build"),
  send: at('Send this'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [...HCARDS, RAIL, ...TOW, ...CUBES, SHOP].forEach(o => o.visible = false); }
function headline(lines, y, px, hl, t, a = 1) {
  const font = `${px}px Serif`; g.save(); g.font = font; g.textAlign = 'left'; g.globalAlpha = a;
  lines.forEach((ln, i) => {
    const w = textW(ln, font), x = (SAFE.x0 + SAFE.x1) / 2 - w / 2, yy = y + i * (px * 1.12);
    if (hl[i]) { const k = ln.indexOf(hl[i]), pre = textW(ln.slice(0, k), font), hw = textW(hl[i], font); g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x + pre - 10, yy - px * .8, hw + 20, px * 1.0, 10); g.fill(); g.fillStyle = CSS.ink; g.fillText(ln.slice(0, k), x, yy); g.fillStyle = '#111'; g.fillText(hl[i], x + pre, yy); g.fillStyle = CSS.ink; g.fillText(ln.slice(k + hl[i].length), x + pre + hw, yy); }
    else { g.fillStyle = CSS.ink; g.fillText(ln, x, yy); }
  });
  g.restore();
}
function setShop(t, o = {}) {
  SHOP.visible = true; SHOP.position.set(.22, 0, 0); look(SHOP, 1, 1, 0);
  STARS.forEach((s, i) => { const k = o.stars ? back(seg(t, o.stars + i * .22, o.stars + i * .22 + .4), 1.6) : 0; s.scale.setScalar(o.stars ? Math.max(.001, k) : 1); look(s, o.stars ? 1 : .5, o.stars ? 1.4 : 1, o.stars ? ss(k) : 0); });
  PEOPLE.forEach((p, i) => { const r = o.people ? sp(seg(t, o.people + i * .25, o.people + .5 + i * .25)) : 0; p.visible = r > .02; p.scale.set(1, Math.max(.001, r), 1); });
  POP.visible = !!o.pop; if (o.pop) look(POP, 1, 1.4, ss(seg(t, o.pop, o.pop + .4)));
}

// ------------------------------------------------------------------ render
function render(t) {
  const S = shot(t), drawTags = [];
  hideAll(); g.clearRect(0, 0, W, H);

  if (S === 0) { // hook: the plain card swings beside a towel on the rail
    const u = seg(t, 0, SC[1]);
    setCam(0, .72, 0, lerp(-14, 5, eio(u)), lerp(5, 9, u), lerp(11.4, 10.4, eio(u)), 34);
    RAIL.visible = true; RAIL.scale.setScalar(.82); RAIL.position.set(-.62, 0, 0); look(RAIL, 1, 1, 0);
    const C = HCARDS[0]; C.visible = true; C.scale.setScalar(.82); C.position.set(.72, 1.1, 0); C.rotation.z = .35 * Math.exp(-t * .9) * Math.cos(t * 5); look(C, 1, 1, 0);
    headline(['One sentence.', 'More reused towels.'], 400, 82, [null, 'More reused'], t);
  }

  if (S === 1) { // two cards, one sentence different
    const u = seg(t, SC[1], SC[2]);
    setCam(0, .6, 0, lerp(12, -8, eio(u)), lerp(7, 10, u), lerp(11.0, 10.0, eio(u)), 36);
    const A = HCARDS[1], Bc = HCARDS[2];
    const ra = sp(seg(t, B.one - .1, B.one + .5)), rb = sp(seg(t, B.other - .1, B.other + .5));
    A.visible = ra > .02; A.position.set(-.62, 1.15, 0); A.rotation.set(0, .2, 0); A.scale.set(.9, .9 * Math.max(.001, ra), .9);
    Bc.visible = rb > .02; Bc.position.set(.62, 1.15, 0); Bc.rotation.set(0, -.2, 0); Bc.scale.set(.9, .9 * Math.max(.001, rb), .9);
    look(A, 1, 1, 0); look(Bc, 1, 1 + .3 * ss(seg(t, B.other, B.other + .4)), ss(seg(t, B.other, B.other + .4)));
    const [ax, ay] = projObj(A, 0), [bx, by] = projObj(Bc, 0);
    drawTags.push(() => tag(ax, ay - 16, ['help the planet'], { a: ss(seg(t, B.one + .2, B.one + .55)), px: 40, sub: 'CARD ONE' }));
    drawTags.push(() => tag(bx, by - 16, ['most guests reuse'], { a: ss(seg(t, B.other + .2, B.other + .55)), px: 40, sub: 'CARD TWO', inv: true }));
    srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)));
  }

  if (S === 2) { // 35% vs 44%
    const u = seg(t, SC[2], SC[3]);
    setCam(0, .75, 0, lerp(-12, 10, eio(u)), lerp(3, 7, u), lerp(10.0, 9.0, eio(u)), 38);
    [[-.6, B.p35, '35%', 'CARD ONE', 1.05], [.6, B.p44, '44%', 'CARD TWO', 1.32]].forEach(([x, tb, lab, sub, h], i) => {
      const T = TOW[i]; const r = sp(seg(t, tb - .1, tb + .8));
      T.visible = r > .02; T.position.set(x, 0, 0); T.scale.set(1, Math.max(.001, r), 1);
      look(T, i ? 1 : .8, 1, i ? ss(seg(t, B.p44, B.p44 + .5)) : 0);
      const [px, py] = projObj(T, h * r + .05);
      drawTags.push(() => tag(px, py - 14, [lab], { a: ss(seg(t, tb + .3, tb + .7)), px: 60, sub, inv: i === 1 }));
    });
    srcNote(t, 1);
  }

  if (S === 3) { // we do what people like us do
    const u = seg(t, SC[3], SC[4]);
    setCam(0, .45, 0, lerp(-10, 10, eio(u)), lerp(8, 12, u), lerp(10.2, 9.4, eio(u)), 36);
    CUBES.forEach((c, i) => {
      c.visible = true; c.scale.setScalar(1.45); c.position.set(-1.2 + i * .3, 0, 0); c.rotation.y = 0;
      const on = ss(seg(t, B.people + .3 + i * .12, B.people + .6 + i * .12));
      look(c, 1, 1 + .4 * on, i === 0 ? 1 : on);
    });
    const [x, y] = projObj(CUBES[4], .45);
    drawTags.push(() => tag(x, y - 30, ['people like us'], { a: ss(seg(t, B.people + .5, B.people + .9)), px: 54, inv: true }));
    srcNote(t, 1 - ss(seg(t, SC[4] - .5, SC[4] - .1)));
  }

  if (S === 4) { // your business: no sign anyone else is here
    const u = seg(t, SC[4], SC[5]);
    setCam(0, .85, 0, lerp(-12, 8, eio(u)), lerp(6, 9, u), lerp(12.6, 11.8, eio(u)), 36);
    setShop(t, {});
    const [bx, by] = projObj(BOARD, .6);
    drawTags.push(() => tag(bx + 40, by - 40, ['no reviews'], { a: ss(seg(t, B.web + .6, B.web + .95)), px: 44 }));
    drawTags.push(() => tag((SAFE.x0 + SAFE.x1) / 2, 1330, ['guessing alone'], { a: ss(seg(t, B.alone, B.alone + .3)), px: 56, inv: true }));
  }

  if (S === 5) { // the fix: reviews, recent orders, most popular
    const u = seg(t, SC[5], SC[6]);
    setCam(0, .85, 0, lerp(8, -8, eio(u)), lerp(7, 10, u), lerp(12.4, 11.6, eio(u)), 36);
    setShop(t, { stars: B.real + .2, people: B.recent + .2, pop: B.pop + .3 });
    const [bx, by] = projObj(BOARD, .6), [px, py] = projObj(POP, .12);
    drawTags.push(() => tag(bx + 40, by - 40, ['real reviews'], { a: ss(seg(t, B.real + .9, B.real + 1.25)), px: 42, inv: true }));
    drawTags.push(() => tag(px - 10, py + 110, ['most popular'], { a: ss(seg(t, B.pop + .5, B.pop + .85)), px: 40 }));
    const wA = ss(seg(t, B.we, B.we + .35));
    drawTags.push(() => tag((SAFE.x0 + SAFE.x1) / 2, 1330, ['built by Moodbod'], { a: wA, px: 56, inv: true }));
  }

  if (S === 6) { // CTA
    const u = seg(t, SC[6], DUR);
    setCam(0, .85, 0, lerp(-8, 6, eio(u)), lerp(7, 10, u), lerp(12.6, 11.8, eio(u)), 34);
    setShop(t, { stars: 0 }); STARS.forEach(s => { s.scale.setScalar(1); look(s, 1, 1.4, 1); }); PEOPLE.forEach(p => { p.visible = true; p.scale.set(1, 1, 1); }); POP.visible = true; look(POP, 1, 1.4, 1);
    const head = 'Send this to the friend whose website has no reviews.';
    const font = '74px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 6);
    g.save(); g.textAlign = 'left'; g.font = font;
    ls.forEach((ln, li) => {
      const lw = textW(ln, font); let x = (SAFE.x0 + SAFE.x1) / 2 - lw / 2; const y = 400 + li * 86;
      for (const w of ln.split(' ')) {
        const k = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * k / head.length;
        const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = k >= head.indexOf('no reviews') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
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
