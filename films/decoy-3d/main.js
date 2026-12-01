// Decoy option — monochrome wireframe void (HyperSkalers-like composition).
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

// a takeaway cup: lathe body + lid, 16 facets so the edges read as a wireframe
function cup(s) {
  const prof = [[0, 0], [.27, 0], [.37, .92], [.37, .92]].map(([x, y]) => new THREE.Vector2(x, y));
  const G = new THREE.Group();
  const body = obj(new THREE.LatheGeometry(prof.slice(0, 3), 16), 2.6, 15);
  const lid = obj(new THREE.CylinderGeometry(.385, .4, .07, 16).translate(0, .955, 0), 2.6, 15);
  const top = obj(new THREE.CylinderGeometry(.3, .37, .07, 16).translate(0, 1.025, 0), 2.6, 15);
  const sleeve = new THREE.Group();
  const ring = (y, r) => { const p = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, b = (i + 1) / 48 * Math.PI * 2; p.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); } return p; };
  const r = y => .27 + .1 * y / .92 + .006;
  const sl = segs([...ring(.34, r(.34)), ...ring(.62, r(.62))], 2.0, .9); sl.userData.base = .9; sleeve.add(sl);
  G.add(body, lid, top, sleeve); G.scale.setScalar(s); return G;
}

const rnd = mulberry(7);
// ------------------------------------------------------------------ S1 / S7 cups
const CUPS = [.62, .8, 1.0].map((s, i) => { const c = cup(s); c.position.x = (i - 1) * .95; scene.add(c); return c; });

// ------------------------------------------------------------------ S2 plan cards
const CARDS = [0, 1, 2].map(i => { const c = gridBox(.7, 1.4, .06, .1167); c.position.x = (i - 1) * .88; scene.add(c); return c; });
const PLANS = [['Web only', '$59'], ['Print only', '$125'], ['Print & web', '$125']];

// ------------------------------------------------------------------ S3/S4 hundred students
const CUBE = .085, PITCH = .1;
const cubeGeo = new THREE.BoxGeometry(CUBE, CUBE, CUBE).translate(0, CUBE / 2, 0);
const cubeLine = mat(1.8), cubeFill = fillMat();
const cubeEdges = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(cubeGeo));
const CUBES = [];
for (let i = 0; i < 100; i++) {
  const G = new THREE.Group(); G.add(new THREE.Mesh(cubeGeo, cubeFill)); G.add(new LineSegments2(cubeEdges, cubeLine));
  scene.add(G); CUBES.push(G);
}
// shuffle who chose what: 16 web, 84 print & web; then 52 of the 84 switch to web
const order = [...Array(100).keys()].sort(() => rnd() - .5);
const choice1 = new Array(100), choice2 = new Array(100), k1 = [0, 0, 0], k2 = [0, 0, 0], slot1 = [], slot2 = [];
order.forEach((ci, n) => { choice1[ci] = n < 16 ? 0 : 2; choice2[ci] = n < 68 ? 0 : 2; });
for (let i = 0; i < 100; i++) { slot1[i] = k1[choice1[i]]++; }
// keep the 16 original web choosers at the bottom of the web stack
const ordWeb = [...Array(100).keys()].filter(i => choice2[i] === 0).sort((a, b) => (choice1[a] - choice1[b]) || (a - b));
ordWeb.forEach((ci, n) => slot2[ci] = n);
[...Array(100).keys()].filter(i => choice2[i] === 2).forEach((ci, n) => slot2[ci] = n);
const gridPos = i => [((i % 10) - 4.5) * .13, 0, (Math.floor(i / 10) - 4.5) * .13];
const stackPos = (cx, k) => { const l = Math.floor(k / 9), q = k % 9; return [cx + ((q % 3) - 1) * PITCH, l * PITCH, ((Math.floor(q / 3)) - 1) * PITCH]; };
const COLX1 = [-.75, 0, .75], COLX2 = [-.45, 0, .45];
// floor plates under each column
const PLATES = [0, 1, 2].map(i => { const p = obj(new THREE.BoxGeometry(.42, .02, .42).translate(0, .01, 0), 2.2); scene.add(p); return p; });

// ------------------------------------------------------------------ S5 balance
const SCALE = new THREE.Group(); scene.add(SCALE);
SCALE.add(obj(new THREE.BoxGeometry(.9, .08, .5).translate(0, .04, 0)));
SCALE.add(gridBox(.08, 1.5, .08, .25));
const BEAM = new THREE.Group(); BEAM.position.y = 1.55; SCALE.add(BEAM);
BEAM.add(obj(new THREE.BoxGeometry(1.6, .06, .06)));
BEAM.add(obj(new THREE.OctahedronGeometry(.07)));
function pan() {
  const P = new THREE.Group();
  P.add(obj(new THREE.CylinderGeometry(.36, .26, .07, 16).translate(0, -.7, 0), 2.4, 15));
  const p = []; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5; p.push(0, 0, 0, Math.cos(a) * .34, -.665, Math.sin(a) * .34); }
  const s = segs(p, 1.6, .85); s.userData.base = .85; P.add(s);
  SCALE.add(P); return P;
}
const PANS = [pan(), pan()];
const WEIGHTS = [0, 1, 2].map(() => { const w = gridBox(.26, .26, .26, .087); SCALE.add(w); return w; });

// ------------------------------------------------------------------ S6 pricing towers
const TOWERS = [[1.0, 'Basic', '$9'], [1.75, 'Plus', '$25'], [2.0, 'Pro', '$29']].map(([h, n, p], i) => {
  const T = gridBox(.62, h, .62, .124); T.position.set((i - 1) * .9, 0, i === 1 ? .0 : -.05); T.userData = { ...T.userData, h, n, p }; scene.add(T); return T;
});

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
const FIX = s => s.replace('fifty nine dollars', '$59').replaceAll('a hundred and twenty five', '$125').replace('Eighty four percent', '84%')
  .replace('sixty eight percent', '68%').replace('A hundred students', '100 students');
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
  g.fillText('DAN ARIELY · PREDICTABLY IRRATIONAL (2008)', SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
}

// ------------------------------------------------------------------ beats
const B = {
  sml: [0.05, at('medium'), at('large')], large: at('Large, I'), notYou: at("You didn't"), decoy: at('A useless option did'),
  plans: [at('Web only'), at('Print only'), at('Print and web')], same: at('also a hundred'),
  chose: at('A hundred students'), p84: at('Eighty four'), nobody: at('Nobody took'),
  removed: at('Then the option'), p68: at('Now sixty'),
  worth: at("We don't know"), compare: at('We compare'), steal: at('The useless option made'), stealW: at('look like a steal'),
  menus: at('Menus'), send: at('Send this'), middle: at('the middle one'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };

function hideAll() {
  [...CUPS, ...CARDS, ...CUBES, ...PLATES, ...TOWERS, SCALE].forEach(o => o.visible = false);
}

// ------------------------------------------------------------------ render
const DEC = ['you', 'the friend']; void DEC;
function render(t) {
  const S = shot(t), drawTags = [];
  hideAll(); g.clearRect(0, 0, W, H);

  if (S === 0) { // café counter: small / medium / large
    const u = seg(t, 0, SC[1]);
    setCam(0, .62, 0, lerp(-14, 6, eio(u)), lerp(5, 9, u), lerp(12.2, 10.8, eio(u)), 34);
    CUPS.forEach((c, i) => {
      c.visible = true; const r = back(seg(t, B.sml[i] - .05, B.sml[i] + .45), 1.4);
      c.scale.setScalar([.62, .8, 1][i] * Math.max(.001, r)); c.visible = r > .02; c.position.set((i - 1) * .95, 0, 0);
      c.rotation.y = t * .25 + i;
      const pick = ss(seg(t, B.large, B.large + .4));
      let o = i === 2 ? 1 : lerp(1, .35, pick), wk = i === 2 ? lerp(1, 1.5, pick) : 1;
      if (i === 2) c.position.y = .1 * pick;
      if (i === 1) { const d = ss(seg(t, B.decoy, B.decoy + .3)); o = lerp(o, 1, d); wk = lerp(wk, 1.3, d); }
      look(c, o, wk, i === 2 ? ss(seg(t, B.large, B.large + .4)) : 0);
    });
    const prices = [['Small', '$3.50'], ['Medium', '$4.80'], ['Large', '$5']];
    CUPS.forEach((c, i) => {
      const [x, y] = projObj(c, 1.12); const a = ss(seg(t, B.sml[i] + .15, B.sml[i] + .45));
      const dim = i === 2 ? 1 : lerp(1, .45, ss(seg(t, B.large, B.large + .4)));
      drawTags.push(() => tag(x, y - 26 - (i === 1 ? 0 : 0), [prices[i][1]], { a: a * dim, px: 44, sub: prices[i][0].toUpperCase() }));
    });
    const dA = ss(seg(t, B.decoy, B.decoy + .3));
    if (dA > 0) { const [x, y] = projObj(CUPS[1], .4); drawTags.push(() => tag(x, y + 210, ['the decoy'], { a: dA, px: 46, inv: true, anchor: [x, y + 20] })); }
  }

  if (S === 1) { // three plans
    const u = seg(t, SC[1], SC[2]);
    setCam(0, .8, 0, lerp(16, -8, eio(u)), lerp(4, 8, u), lerp(11.6, 10.6, eio(u)), 36);
    CARDS.forEach((c, i) => {
      c.visible = true; const r = eo(seg(t, B.plans[i] - .1, B.plans[i] + .5));
      c.scale.set(1, Math.max(.001, r), 1); c.visible = r > .02; c.rotation.y = (1 - i) * .18;
      const hl = i === 2 ? ss(seg(t, B.same, B.same + .4)) : 0;
      look(c, i === 1 ? lerp(1, .55, ss(seg(t, B.same, B.same + .4))) : 1, 1 + hl * .5, hl);
      const [x, y] = projObj(c, 1.3);
      drawTags.push(() => tag(x, y - 16, [PLANS[i][1]], { a: ss(seg(t, B.plans[i] + .15, B.plans[i] + .5)), px: 50, sub: PLANS[i][0].toUpperCase() }));
    });
    const sA = ss(seg(t, B.same, B.same + .35));
    if (sA > 0) {
      const [x1, y1] = projObj(CARDS[1], .3), [x2] = projObj(CARDS[2], .3);
      drawTags.push(() => {
        g.save(); g.globalAlpha = sA; g.strokeStyle = '#fff'; g.lineWidth = 2.5;
        const yb = y1 + 150; g.beginPath(); g.moveTo(x1, yb - 26); g.lineTo(x1, yb); g.lineTo(x2, yb); g.lineTo(x2, yb - 26); g.stroke(); g.restore();
        tag((x1 + x2) / 2, yb + 86, ['same price'], { a: sA, px: 42, inv: true });
      });
    }
    srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)));
  }

  if (S === 2 || S === 3) { // a hundred students -> columns -> the decoy removed
    const u = seg(t, SC[2], SC[4]);
    setCam(0, .55, 0, lerp(-18, 14, eio(u)), lerp(20, 13, eio(u)), lerp(9.2, 8.2, eio(u)), 34);
    const fly1 = i => { const d = (order.indexOf(i)) / 100 * .9; return eio(seg(t, B.p84 - .3 + d, B.p84 + .45 + d)); };
    const fly2 = i => { const d = (i % 23) / 23 * .7; return eio(seg(t, B.p68 - .2 + d, B.p68 + .6 + d)); };
    const regroup = eio(seg(t, B.p68 - .5, B.p68 + .3));
    CUBES.forEach((c, i) => {
      c.visible = true;
      const pop = back(seg(t, SC[2] + (order.indexOf(i) % 25) * .02, SC[2] + .35 + (order.indexOf(i) % 25) * .02), 1.4);
      const A = gridPos(i), Bp = stackPos(COLX1[choice1[i]], slot1[i]);
      const cx2 = [lerp(COLX1[0], COLX2[0], regroup), 0, lerp(COLX1[2], COLX2[2], regroup)];
      const Bq = stackPos(cx2[choice1[i]], slot1[i]), C = stackPos(COLX2[choice2[i]], slot2[i]);
      const k1v = fly1(i), k2v = fly2(i);
      let p = [lerp(A[0], Bq[0], k1v), lerp(A[1], Bq[1], k1v) + Math.sin(k1v * Math.PI) * .35, lerp(A[2], Bq[2], k1v)];
      if (k2v > 0) p = [lerp(Bq[0], C[0], k2v), lerp(Bq[1], C[1], k2v) + (choice1[i] !== choice2[i] ? Math.sin(k2v * Math.PI) * .45 : 0), lerp(Bq[2], C[2], k2v)];
      void Bp;
      c.position.set(...p); c.scale.setScalar(Math.max(.001, pop)); c.visible = pop > .02;
    });
    const pA = ss(seg(t, B.p84 - .4, B.p84));
    const gone = eio(seg(t, B.removed + .3, B.removed + 1.4));
    PLATES.forEach((pl, i) => {
      pl.visible = pA > 0; const x = i === 1 ? 0 : lerp(COLX1[i], COLX2[i], regroup);
      pl.position.set(x, i === 1 ? -gone * 1.2 : 0, 0); pl.scale.setScalar(Math.max(.001, pA) * (i === 1 ? 1 - gone : 1));
      look(pl, i === 1 ? 1 - gone : 1);
    });
    // percentages over each column
    const pct1 = ['16%', '0%', '84%'], pct2 = ['68%', '', '32%'], nm = ['WEB ONLY', 'PRINT ONLY', 'PRINT & WEB'];
    for (let i = 0; i < 3; i++) {
      const x3 = i === 1 ? 0 : lerp(COLX1[i], COLX2[i], regroup);
      const n1 = [16, 0, 84][i], n2 = [68, 0, 32][i];
      const hgt = lerp(Math.ceil(n1 / 9), Math.ceil(n2 / 9), fly2(i === 0 ? 5 : 50) > 0 ? eio(seg(t, B.p68, B.p68 + 1.2)) : 0) * PITCH;
      const [x, y] = proj(x3, hgt + .08, 0);
      let a = ss(seg(t, B.p84 + .2 + i * .15, B.p84 + .6 + i * .15));
      if (i === 1) a = Math.max(ss(seg(t, B.nobody, B.nobody + .3)), a) * (1 - gone);
      const swap = ss(seg(t, B.p68 + .2, B.p68 + .6));
      const label = swap > .5 && i !== 1 ? pct2[i] : pct1[i];
      const sc = i === 1 ? 1 + .12 * Math.sin(clamp((t - B.nobody) / .6) * Math.PI) : 1;
      drawTags.push(() => tag(x, y - 20 - (i === 1 ? gone * 60 : 0), [label], { a: a * (swap > .4 && swap < .6 ? .3 : 1), px: 58 * sc, sub: nm[i] }));
    }
    srcNote(t, 1 - ss(seg(t, SC[4] - .6, SC[4] - .1)));
  }

  if (S === 4) { // we compare: the balance
    const u = seg(t, SC[4], SC[5]);
    setCam(0, 1.05, 0, lerp(-12, 10, eio(u)), lerp(3, 7, u), lerp(10.4, 9.4, eio(u)), 38);
    SCALE.visible = true; SCALE.position.set(0, 0, 0);
    const tilt = -.2 * (back(seg(t, B.stealW - .5, B.stealW + .4), 1.6)) + .03 * Math.sin(t * 2.2) * (1 - seg(t, B.steal, B.steal + .2));
    BEAM.rotation.z = tilt;
    const ends = [-1, 1].map(s => [s * .8 * Math.cos(tilt), 1.55 + s * .8 * Math.sin(tilt)]);
    PANS.forEach((p, i) => p.position.set(ends[i][0], ends[i][1], 0));
    // weights: left = print only, right = print & web, then the bonus lands on the right
    const W1 = [[0, B.worth + .4], [1, B.worth + .7], [1, B.steal]];
    WEIGHTS.forEach((w, k) => {
      const [side, t0] = W1[k], d = eo(seg(t, t0, t0 + .5)), base = PANS[side].position;
      const stackY = k === 2 ? .26 : 0;
      w.visible = d > 0; w.position.set(base.x + (k === 2 ? .0 : 0), base.y - .665 + stackY + (1 - d) * 1.4, 0);
      w.rotation.y = k * .7; look(w, 1, 1, k === 2 ? ss(seg(t, B.steal, B.steal + .4)) : 0);
    });
    const tA = ss(seg(t, B.compare, B.compare + .4));
    const [lx, ly] = proj(PANS[0].position.x, PANS[0].position.y - .9, 0), [rx, ry] = proj(PANS[1].position.x, PANS[1].position.y - .9, 0);
    drawTags.push(() => tag(lx, ly + 150, ['$125'], { a: tA, px: 44, sub: 'PRINT ONLY', anchor: [lx, ly + 10] }));
    drawTags.push(() => tag(rx, ry + 150, ['$125'], { a: tA, px: 44, sub: 'PRINT & WEB', anchor: [rx, ry + 10] }));
    const sA = ss(seg(t, B.stealW, B.stealW + .3));
    const [wx, wy] = projObj(WEIGHTS[2], .3);
    drawTags.push(() => tag(wx, wy - 60, ['a steal'], { a: sA, px: 50, inv: true, anchor: [wx, wy] }));
    const fA = ss(seg(t, B.steal, B.steal + .3));
    drawTags.push(() => tag(wx + 40, wy - 175, ['+ web, free'], { a: fA * (1 - sA), px: 38 }));
  }

  if (S === 5) { // menus and pricing pages
    const u = seg(t, SC[5], SC[6]);
    setCam(0, 1.25, 0, lerp(-10, 8, eio(u)), lerp(-3, 2, u), lerp(10.2, 9.4, eio(u)), 40);
    TOWERS.forEach((T, i) => {
      T.visible = true; const r = eo(seg(t, SC[5] + i * .18, SC[5] + .9 + i * .18));
      T.scale.set(1, Math.max(.001, r), 1); T.visible = r > .02; look(T, 1, 1, i === 2 ? ss(seg(t, SC[5] + 1.5, SC[5] + 1.9)) : 0);
      const [x, y] = projObj(T, T.userData.h * r + .05);
      const a = ss(seg(t, SC[5] + .5 + i * .18, SC[5] + .9 + i * .18));
      drawTags.push(() => tag(x, y - 14, [T.userData.p], { a, px: 48, sub: T.userData.n.toUpperCase() }));
    });
    const mp = ss(seg(t, SC[5] + 1.5, SC[5] + 1.9));
    const [x, y] = projObj(TOWERS[2], 1.2);
    drawTags.push(() => tag(x + 40, y + 170, ['most popular'], { a: mp, px: 40, inv: true, anchor: [x, y] }));
  }

  if (S === 6) { // CTA: send this to the friend who always picks the middle one
    const u = seg(t, SC[6], DUR);
    setCam(0, 1.15, 0, lerp(-8, 6, eio(u)), lerp(7, 10, u), lerp(11.6, 10.8, eio(u)), 34);
    const mid = ss(seg(t, B.middle - .1, B.middle + .3));
    CUPS.forEach((c, i) => {
      c.visible = true; c.scale.setScalar([.62, .8, 1][i]); c.position.set((i - 1) * .95, i === 1 ? .08 * mid : 0, 0); c.rotation.y = t * .25 + i;
      look(c, i === 1 ? 1 : lerp(1, .3, mid), i === 1 ? lerp(1, 1.6, mid) : 1, i === 1 ? mid : 0);
    });
    // headline, word by word
    const head = 'Send this to the friend who always picks the middle one.';
    const font = '86px Serif', ls = wrap(head, font, 700), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 6);
    g.save(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = font;
    ls.forEach((ln, li) => {
      const lw = textW(ln, font); let x = (SAFE.x0 + SAFE.x1) / 2 - lw / 2; const y = 400 + li * 96;
      for (const w of ln.split(' ')) {
        const k = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * k / head.length;
        const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = k >= head.indexOf('middle') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
        x += textW(w + ' ', font); wi++;
      }
    });
    g.restore();
    const [x, y] = projObj(CUPS[1], 1.15 + .08 * mid);
    drawTags.push(() => tag(x, y - 20, ['your friend'], { a: mid, px: 42, inv: true }));
    const hA = ss(seg(t, tl.start + tl.dur + .1, tl.start + tl.dur + .5));
    drawTags.push(() => tag((SAFE.x0 + SAFE.x1) / 2, 1440, ['@moodbod.agency'], { a: hA, px: 50, sub: 'FOLLOW FOR MORE' }));
  }

  renderer.render(scene, camera);
  drawTags.forEach(f => f());
  subtitles(t);
  // quick dip at each hard cut (not between S3 and S4, they are one shot)
  for (const k of [1, 2, 4, 5, 6]) { const d = 1 - ss(seg(t, SC[k] - .02, SC[k] + .16)); if (t >= SC[k] - .02 && d > 0) { g.fillStyle = `rgba(20,20,20,${d})`; g.fillRect(0, 0, W, H); } }
  if (new URLSearchParams(location.search).has('safe')) {
    g.save(); g.strokeStyle = 'rgba(255,0,0,.8)'; g.lineWidth = 3; g.strokeRect(SAFE.x0, SAFE.y0, SAFE.x1 - SAFE.x0, SAFE.y1 - SAFE.y0); g.restore();
  }
}
window.render = t => render(t);
window.READY = true;
