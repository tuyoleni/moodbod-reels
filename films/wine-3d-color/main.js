// Wine Label: Plassmann, O'Doherty, Shiv & Rangel (Caltech/Stanford, PNAS Jan 2008): the same wine shown at $90 and at $10 was liked more at $90, mOFC more active; blind, the cheapest wine was preferred -> your website is the label -> Moodbod builds websites that look as good as what you make.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, mulberry, hash } from '/core/lib.js';

const W = 1080, H = 1920, BG = 0xF2EEE6, INKC = 0x1E1E1C, LIMEC = 0x8FB31D; // colour version: light paper background, dark outlines
const CSS = { bg: '#F2EEE6', ink: '#1E1E1C', lime: '#D6F25A' };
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
// lift the whole picture 150 px so subjects sit above Instagram's caption/username block (bottom 420 px)
const LIFT = 150; camera.setViewOffset(W, H, 0, LIFT, W, H);
const ov = document.getElementById('ov'), G2 = ov.getContext('2d'); let g = G2; let WHIP = 0;

const grid = new THREE.GridHelper(80, 160, 0xc9c2b4, 0xdcd6ca); scene.add(grid); // the Moodbod grid-floor background stays

const mat = (w = 2.6, o = 1) => { const m = new LineMaterial({ color: INKC, linewidth: w, transparent: true, opacity: o, fog: true }); m.resolution.set(W, H); return m; };
const COLOR = true; // true = coloured fills (Minecraft palette, shaded faces), same outlines
const fillMat = () => COLOR ? new THREE.MeshLambertMaterial({ color: 0x9a9a9a, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }) : new THREE.MeshBasicMaterial({ color: BG, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
if (COLOR) { scene.add(new THREE.HemisphereLight(0xffffff, 0x3a4250, 2.2)); const dl = new THREE.DirectionalLight(0xffffff, 2.0); dl.position.set(4, 7, 5); scene.add(dl); }
const paint = (G, hex) => { if (COLOR) G.traverse(c => { if (c.isMesh && c.material.isMeshLambertMaterial) c.material.color.set(hex); }); return G; };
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
  right.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(-WHIP * 3.4); // whip-pan between shots
  camera.position.add(right); tgt.add(right); camera.lookAt(tgt); camera.updateMatrixWorld();
  scene.fog.near = d * .85; scene.fog.far = d * 2.4;
}
const P3 = new THREE.Vector3();
function proj(x, y, z) { P3.set(x, y, z).project(camera); return [(P3.x * .5 + .5) * W, (-P3.y * .5 + .5) * H]; }
function projObj(o, y = 0) { o.updateWorldMatrix(true, false); P3.set(0, y, 0).applyMatrix4(o.matrixWorld).project(camera); return [(P3.x * .5 + .5) * W, (-P3.y * .5 + .5) * H]; }

// ------------------------------------------------------------------ overlay helpers
function textW(s, font, track = 0) { g.font = font; g.letterSpacing = track + 'px'; const w = g.measureText(s).width; g.letterSpacing = '0px'; return w; }
// black box, thin white border, white serif — the label tag. inv = white box, black text.
function tag(x, y, lines, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return;
  const px = o.px || 40, font = `${px}px Serif`, sub = o.sub;
  const padX = px * .45, lh = px * 1.08;
  let w = Math.max(...lines.map(s => textW(s, font))) + padX * 2; if (sub) w = Math.max(w, textW(sub, `600 ${px * .5}px Jost`, 3) + padX * 2);
  if (w > SAFE.x1 - SAFE.x0 && !o.fit) return tag(x, y, lines, { ...o, px: Math.floor(px * (SAFE.x1 - SAFE.x0) / w), fit: 1 }); // safe area: shrink to fit, never spill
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
const FIX = s => s;
const CHUNKS = [];
for (const l of LINES) {
  let parts = l.text.split(/(?<=[.?])\s+/);
  parts = parts.flatMap(p => p.length > 48 ? p.split(/(?<=,)\s+/) : [p]);
  let c = 0; const N = l.text.length;
  for (const p of parts) { const k = l.text.indexOf(p, c); CHUNKS.push({ who: l.who, sc: l.sc, text: FIX(p), t0: l.start + l.dur * k / N, t1: l.start + l.dur * (k + p.length) / N }); c = k + p.length; }
}
const WHO = { barista: 'BARISTA', customer: 'CUSTOMER' };
const KEY = w => /[$%0-9]/.test(w) && !/^(1|2|5)$/.test(w);
function subtitles(t) {
  let cur = null; for (const c of CHUNKS) if (t >= c.t0 - .04 && t < c.t1 + .3 && c.sc > 0 && c.sc < 5) cur = c;
  if (!cur) return;
  const u = eo(seg(t, cur.t0 - .04, cur.t0 + .14));
  const font = '500 46px Jost', ls = wrap(cur.text, font, 700), lh = 62;
  const cx = (SAFE.x0 + SAFE.x1) / 2, y1 = 1400, y0 = y1 - ls.length * lh;
  g.save(); g.globalAlpha = u; g.font = font; g.textAlign = 'left';
  { const pw = Math.max(...ls.map(l => textW(l, font))) + 56; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.roundRect(cx - pw / 2, y0 - 6, pw, ls.length * lh + 22, 14); g.fill(); } // plate so words never sit on props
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
function srcNote(t, a, txt) {
  if (a <= 0) return; g.save(); g.globalAlpha = a * .6; g.fillStyle = CSS.ink; g.font = '500 26px Jost'; g.letterSpacing = '2px'; g.textAlign = 'left';
  g.fillText(txt, SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
}


// ------------------------------------------------------------------ helpers: rings, glow dot, pawn
const sp = x => x <= 0 ? 0 : x >= 1 ? 1 : back(x, 1.6) - (x < .18 ? .06 * Math.sin(x / .18 * Math.PI) : 0);
function ringSegs(r, n = 72, y = 0) { const p = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2; p.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); } return p; }
const RINGS = new THREE.Group(); scene.add(RINGS);
[[1.5, .5], [2.2, .3], [3.0, .18]].forEach(([r, o]) => { const l = segs(ringSegs(r), 1.4, o); l.userData.base = o; RINGS.add(l); });
const DOT = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); scene.add(DOT);
function halo(x, y, r, a = 1, lime = false) {
  if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a;
  const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = lime ? '214,242,90' : '255,255,255';
  gr.addColorStop(0, `rgba(${c},.85)`); gr.addColorStop(.25, `rgba(${c},.25)`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.restore();
}
const HEADS = [];
// A person in Minecraft proportions (32 px tall: legs 12, body 12, head 8; body 8 wide x 4 deep; arms 4x12x4), in metres for a 1.75 m person.
// Cube head with two eye squares and a mouth line on the face, so it always reads as a head and shows which way they face.
const PX = 1.75 / 32;
function pawn(s = 1) {
  const G = new THREE.Group(), I = new THREE.Group(); G.add(I);
  const box = (w, h, d, x, y, z, lw = 2.2) => { const o = obj(new THREE.BoxGeometry(w * PX, h * PX, d * PX).translate(x * PX, y * PX, z * PX), lw); return o; };
  I.add(box(8, 12, 4, 0, 18, 0));
  const head = new THREE.Group(); head.position.y = 24 * PX; I.add(head);
  head.add(box(8, 8, 8, 0, 4, 0, 2.4));
  const f = [], z = 4 * PX + .003, sq = (x0, y0, w, h) => f.push(x0, y0, z, x0 + w, y0, z, x0 + w, y0, z, x0 + w, y0 + h, z, x0 + w, y0 + h, z, x0, y0 + h, z, x0, y0 + h, z, x0, y0, z);
  sq(-3 * PX, 3.6 * PX, 2 * PX, 1.4 * PX); sq(1 * PX, 3.6 * PX, 2 * PX, 1.4 * PX); f.push(-1.5 * PX, 1.8 * PX, z, 1.5 * PX, 1.8 * PX, z);
  const F = segs(f, 2.2, 1); F.userData.base = 1; head.add(F);
  const limb = (x, y, w) => { const P = new THREE.Group(); P.position.set(x * PX, y * PX, 0); P.add(obj(new THREE.BoxGeometry(w * PX, 12 * PX, 4 * PX).translate(0, -6 * PX, 0), 2)); I.add(P); return P; };
  G.userData.L = limb(-2, 12, 4); G.userData.R = limb(2, 12, 4);
  G.userData.AL = limb(-6, 24, 4); G.userData.AR = limb(6, 24, 4);
  G.userData.head = head; G.scale.setScalar(s); G.userData.I = I; return G;
}
const PK = 1;
function faceCam() {}
function walkPose(p, ph, amt) { const a = Math.sin(ph) * .6 * amt; p.userData.L.rotation.x = a; p.userData.R.rotation.x = -a; p.userData.AL.rotation.x = -a * .8; p.userData.AR.rotation.x = a * .8; }




// ------------------------------------------------------------------ objects (metres; Minecraft people, Roblox props)
const R90 = Math.PI / 2; const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function ringXY(r, n = 28, cx = 0, cy = 0, z = 0, a0 = 0, a1 = Math.PI * 2) { const p = []; for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z, cx + Math.cos(b) * r, cy + Math.sin(b) * r, z); } return p; }
function L(p, w = 1.6, o = .9) { const l = segs(p, w, o); l.userData.base = o; return l; }
function handPos(P, side = 'AR') { P.updateWorldMatrix(true, true); return P.userData[side].localToWorld(new THREE.Vector3(0, -11 * PX, 0)); }
function phoneR() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.075, .155, .009), 2.2)); const p = []; const w = .03, h = .065, z = .006; p.push(-w, -h, z, w, -h, z, w, -h, z, w, h, z, w, h, z, -w, h, z, -w, h, z, -w, -h, z); G.add(L(p, 1.4, .8)); return G; }

// ------------------------------------------------------------------ objects for this film (metres)
const box = (w, h, d, x = 0, y = 0, z = 0, lw = 2.2) => obj(new THREE.BoxGeometry(w, h, d).translate(x, y, z), lw);
const cyl = (rt, rb, h, x = 0, y = 0, z = 0, n = 8, lw = 1.6) => obj(new THREE.CylinderGeometry(rt, rb, h, n).translate(x, y + h / 2, z), lw, 30);
const WINE = 0x8e1b3a;
function glassy(G, o = .2) { G.traverse(c => { if (c.isMesh) { c.material.transparent = true; c.material.opacity = o; c.material.depthWrite = false; } }); return G; }
function wineGlass() { // 0.21 m: foot, stem, 8-sided bowl; red wine inside fills by scale.y
  const G = new THREE.Group();
  const foot = glassy(cyl(.036, .036, .006, 0, 0, 0, 12, 1.4)), stem = glassy(cyl(.005, .005, .08, 0, .006, 0, 6, 1.4));
  const bowl = glassy(cyl(.045, .022, .125, 0, .086, 0, 8, 1.6));
  const wine = cyl(.036, .023, .06, 0, 0, 0, 8, 1.2); wine.position.y = .089;
  G.add(foot, stem, bowl, wine); G.userData = { wine, bowl }; return G;
}
function bottle() { // 0.33 m wine bottle with a label on the front (+z)
  const G = new THREE.Group();
  const body = cyl(.037, .037, .2, 0, 0, 0, 8, 1.8), sh = cyl(.015, .037, .05, 0, .2, 0, 8, 1.6), neck = cyl(.014, .014, .08, 0, .25, 0, 8, 1.6);
  const label = box(.05, .075, .012, 0, .095, .036, 1.4);
  G.add(body, sh, neck, label); G.userData = { body, sh, neck, label }; return G;
}
function tent() { return box(.1, .065, .01, 0, .0325, 0, 1.4); } // price card standing on the table, faces +z
function barCounter() { // bar 2.4 m long, 1.1 m high, back shelf of bottles behind (bar faces +z)
  const G = new THREE.Group();
  const front = box(2.4, 1.05, .5, 0, .525, 0, 2.4), top = box(2.5, .05, .62, 0, 1.075, 0, 2.2); G.add(front, top);
  const shelf = new THREE.Group(); shelf.position.z = -1.15; G.add(shelf);
  const back = box(2.5, 1.2, .05, 0, 1.6, -.15, 1.6); shelf.add(back);
  const boards = [1.3, 1.72].map(y => { const b = box(2.4, .04, .28, 0, y, 0, 1.6); shelf.add(b); return b; });
  const bots = []; [1.32, 1.74].forEach((y, r) => { for (let i = 0; i < 9; i++) { const b = bottle(); b.position.set(-1.05 + i * .26, y, 0); b.scale.setScalar(.95); shelf.add(b); bots.push(b); } });
  const cab = box(2.4, .9, .5, 0, .45, 0, 1.8); shelf.add(cab);
  G.userData = { front, top, back, boards, bots, cab }; return G;
}
function stool(h = .75) { const G = new THREE.Group(); G.add(cyl(.18, .18, .05, 0, h - .05, 0, 12, 1.8), cyl(.025, .025, h - .05, 0, 0, 0, 6, 1.4), cyl(.2, .2, .03, 0, 0, 0, 12, 1.4)); return G; }
function labTable() { // white table 2.0 x 0.75 x 0.7 (front +z)
  const G = new THREE.Group(); const top = box(2.0, .04, .7, 0, .73, 0, 2.4); G.add(top);
  [[-.95, -.3], [.95, -.3], [-.95, .3], [.95, .3]].forEach(([x, z]) => G.add(box(.05, .71, .05, x, .355, z, 1.6)));
  G.userData = { top }; return G;
}
function column() { return box(.1, 1, .1, 0, .5, 0, 1.8); } // rating bar, scale.y = height
function bigHead() { // a 1 m Minecraft head on a plinth; lime patch just above the eyes = the pleasure area (medial orbitofrontal cortex)
  const G = new THREE.Group(); const plinth = box(.8, .9, .8, 0, .45, 0, 2); G.add(plinth);
  const head = box(1, 1, 1, 0, 1.4, 0, 2.8); G.add(head);
  const z = .503, f = [], sq = (x0, y0, w, h) => f.push(x0, y0, z, x0 + w, y0, z, x0 + w, y0, z, x0 + w, y0 + h, z, x0 + w, y0 + h, z, x0, y0 + h, z, x0, y0 + h, z, x0, y0, z);
  sq(-.375, 1.35, .25, .17); sq(.125, 1.35, .25, .17); f.push(-.19, 1.12, z, .19, 1.12, z);
  G.add(L(f, 2.6, 1));
  const patch = box(.36, .1, .01, 0, 1.6, .505, 1.6); G.add(patch);
  G.userData = { plinth, head, patch }; return G;
}
function bakery() { // counter with a glass cake case, back shelves of bread, a sign board (front +z)
  const G = new THREE.Group();
  const counter = box(2.0, .95, .6, 0, .475, 0, 2.4); G.add(counter);
  const cse = glassy(box(1.6, .45, .5, 0, .95 + .225, 0, 2), .18); G.add(cse);
  const cakes = [-.5, 0, .5].map((x, i) => { const C = new THREE.Group(); C.position.set(x, .97, 0); C.add(cyl(.12, .12, .11, 0, 0, 0, 12, 1.6), cyl(.12, .12, .025, 0, .11, 0, 12, 1.2)); C.userData.c = [0xd94f70, 0xf2c14e, 0x8d5a3b][i]; G.add(C); return C; });
  const wall = new THREE.Group(); wall.position.z = -1.35; G.add(wall);
  const back = box(2.6, 2.4, .05, 0, 1.2, -.12, 1.6); wall.add(back);
  const boards = [1.15, 1.55].map(y => { const b = box(2.2, .04, .3, 0, y, 0, 1.6); wall.add(b); return b; });
  const loaves = []; [1.17, 1.57].forEach(y => { for (let i = 0; i < 6; i++) { const l = box(.26, .12, .16, -.85 + i * .34, y + .06, 0, 1.4); wall.add(l); loaves.push(l); } });
  const sign = box(1.3, .32, .04, 0, 2.05, -.08, 2.2); wall.add(sign);
  G.userData = { counter, cse, cakes, back, boards, loaves, sign }; return G;
}
function bigPhone() { // a 1.95 m phone standing on a foot (faces +z): the bakery's website, old -> new
  const G = new THREE.Group(); const body = box(.95, 1.95, .08, 0, 1.12, 0, 2.8); G.add(body); G.add(box(.4, .14, .4, 0, .07, -.05, 2));
  const sc = box(.84, 1.7, .01, 0, 1.12, .045, 1.6); G.add(sc);
  const site = new THREE.Group(); G.add(site);
  const hdr = box(.84, .16, .012, 0, 1.89, .056, 1.6); site.add(hdr);
  const cards = [1.6, 1.2, .8].map(y => {
    const C = new THREE.Group(); C.position.set(0, y, .056); site.add(C);
    const fr = box(.74, .34, .012, 0, 0, 0, 1.4); const ph = box(.32, .28, .014, -.17, 0, .002, 1.2);
    const cross = L([-.33, -.14, .012, -.01, .14, .012, -.33, .14, .012, -.01, -.14, .012], 1.6, .7);
    const mini = new THREE.Group(); mini.position.set(-.17, -.07, .02); // a little cake drawn in the photo
    const m1 = box(.18, .09, .02, 0, .045, 0, 1.4), m2 = box(.18, .025, .022, 0, .1, 0, 1.2); mini.add(m1, m2); mini.userData = { m1, m2 };
    const ln1 = box(.3, .03, .014, .18, .08, .002, 1.2), price = box(.26, .08, .016, .15, -.07, .004, 1.4);
    C.add(fr, ph, cross, mini, ln1, price); C.userData = { fr, ph, cross, mini, ln1, price }; return C;
  });
  const btn = box(.6, .13, .016, 0, .47, .058, 2); site.add(btn);
  G.userData = { body, sc, site, hdr, cards, btn }; return G;
}

const BAR = barCounter(); scene.add(BAR);
const STOOL = [stool(), stool()]; STOOL.forEach(o => scene.add(o));
const BOT = Array.from({ length: 3 }, () => { const o = bottle(); scene.add(o); return o; });
const GL = Array.from({ length: 6 }, () => { const o = wineGlass(); scene.add(o); return o; });
const TENT = Array.from({ length: 5 }, () => { const o = tent(); scene.add(o); return o; });
const LAB = labTable(); scene.add(LAB);
const COL = Array.from({ length: 3 }, () => { const o = column(); scene.add(o); return o; });
const HEAD = bigHead(); scene.add(HEAD);
const HERO = new THREE.Group(); scene.add(HERO); // scene 2: the same bottle + two glasses at 3x (Roblox hero scale), on a plinth
const HPL = box(.75, .3, .5, 0, -.15, 0, 2.2); HERO.add(HPL);
const HB = bottle(), HG = [wineGlass(), wineGlass()], HT = [tent(), tent()], HC = [column(), column()];
HERO.add(HB, ...HG, ...HT, ...HC); HERO.scale.setScalar(3);
const SHOP = bakery(); scene.add(SHOP);
const BPH = bigPhone(); scene.add(BPH);
const PHS = Array.from({ length: 2 }, () => { const o = phoneR(); scene.add(o); return o; });
const CLIP = box(.22, .3, .02, 0, 0, 0, 1.6); scene.add(CLIP);
const STREAM = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, 1, 6).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: WINE })); scene.add(STREAM);
const PEOPLE = Array.from({ length: 7 }, () => { const p = pawn(1); scene.add(p); return p; });
const HAT = box(7 * PX, 4 * PX, 7 * PX, 0, 10 * PX, 0, 1.8); PEOPLE[5].userData.head.add(HAT); // baker's hat
const COAT = box(9 * PX, 12.4 * PX, 4.6 * PX, 0, 18 * PX, 0, 1.6); // lab coat for the researcher
PEOPLE[4].userData.I.add(COAT);
// shirt, pants, skin
const PAL = [[0x2b2b33, 0x2b2b33, 0xc68e64], [0xd94f70, 0x3b4f9a, 0xe0b48a], [0x3fa7a0, 0x3a3a46, 0x8d5a3b], [0xe8743b, 0x2f3a5a, 0xd8a57c], [0xfaf7f0, 0x3a3a46, 0x8d5a3b], [0xfaf7f0, 0x3a3a46, 0xc68e64], [0x6a8fd0, 0x2f3a5a, 0x8d5a3b]];
if (COLOR) {
  PEOPLE.forEach((P, i) => { const [shirt, pants, skin] = PAL[i]; paint(P.userData.I.children[0], shirt); paint(P.userData.head, skin); paint(P.userData.L, pants); paint(P.userData.R, pants); paint(P.userData.AL, shirt); paint(P.userData.AR, shirt); });
  paint(HAT, 0xffffff); paint(COAT, 0xffffff); paint(CLIP, 0xc8945a);
  const U = BAR.userData; paint(U.front, 0x7a4a2a); paint(U.top, 0x4a2c1a); paint(U.back, 0xe6d8bf); U.boards.forEach(b => paint(b, 0xa8703f)); paint(U.cab, 0xa8703f);
  U.bots.forEach((b, i) => { paint(b, [0x2f5a3a, 0x5a2a2a, 0x3a4a2a, 0x2b2b33][i % 4]); paint(b.userData.label, [0xfaf7f0, 0xf2c14e, 0xe6d8bf][i % 3]); });
  STOOL.forEach(s => paint(s, 0x3a3a46));
  [...BOT, HB].forEach(b => { paint(b, 0x2f5a3a); paint(b.userData.label, 0xfaf7f0); });
  [...GL, ...HG].forEach(G => paint(G.userData.wine, WINE));
  [...TENT, ...HT].forEach(c => paint(c, 0xffffff));
  paint(LAB, 0xf5f5f2); paint(HPL, 0xc8945a);
  [...COL, ...HC].forEach(c => paint(c, 0xb9c0c8));
  paint(HEAD.userData.plinth, 0xc9ced4); paint(HEAD.userData.head, 0xe0b48a); paint(HEAD.userData.patch, 0xe8a0a0);
  const S = SHOP.userData; paint(S.counter, 0xf2c14e); paint(S.cse, 0xdfeff2); S.cakes.forEach(C => { paint(C.children[0], C.userData.c); paint(C.children[1], 0xfaf7f0); });
  paint(S.back, 0xf7e3e8); S.boards.forEach(b => paint(b, 0xc8945a)); S.loaves.forEach(l => paint(l, 0xd8a050)); paint(S.sign, 0xd94f70);
  paint(BPH, 0x2b2b2b); paint(BPH.userData.sc, 0xffffff);
  PHS.forEach(p => paint(p, 0x2b2b2b));
}
// glass materials keep their transparency after paint (paint only sets colour)
const setCol = (G, hex) => { if (COLOR) paint(G, hex); };
function siteState(neu) { // old site (garish header, crossed grey photos, CALL US) or new (pink brand header, cake photos, lime prices, ORDER)
  const U = BPH.userData; setCol(U.hdr, neu ? 0xd94f70 : 0x3355ff);
  U.cards.forEach((C, i) => { const c = C.userData; setCol(c.fr, neu ? 0xf2eee6 : 0xe8e8e8); setCol(c.ph, neu ? 0xf7e3e8 : 0xc4c4c4); c.cross.visible = !neu; c.mini.visible = !!neu; setCol(c.mini.userData.m1, [0xd94f70, 0xf2c14e, 0x8d5a3b][i]); setCol(c.mini.userData.m2, 0xfaf7f0); setCol(c.ln1, 0xb9c0c8); c.price.visible = !!neu; setCol(c.price, 0xd6f25a); });
  setCol(U.btn, neu ? 0xd6f25a : 0xb9c0c8);
}
function headline(lines, y, px, hl, alphas) {
  const font = `${px}px Serif`; g.save(); g.font = font; g.textAlign = 'left';
  lines.forEach((ln, i) => {
    g.globalAlpha = alphas ? alphas[i] : 1; if (g.globalAlpha <= 0) return;
    const w = textW(ln, font), x = (SAFE.x0 + SAFE.x1) / 2 - w / 2, yy = y + i * (px * 1.12);
    { g.save(); g.globalAlpha *= .82; g.fillStyle = CSS.bg; g.beginPath(); g.roundRect(x - 18, yy - px * .86, w + 36, px * 1.12, 10); g.fill(); g.restore(); }
    if (hl[i]) { const k = ln.indexOf(hl[i]), pre = textW(ln.slice(0, k), font), hw = textW(hl[i], font); g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x + pre - 10, yy - px * .8, hw + 20, px * 1.0, 10); g.fill(); g.fillStyle = CSS.ink; g.fillText(ln.slice(0, k), x, yy); g.fillStyle = '#111'; g.fillText(hl[i], x + pre, yy); g.fillStyle = CSS.ink; g.fillText(ln.slice(k + hl[i].length), x + pre + hw, yy); }
    else { g.fillStyle = CSS.ink; g.fillText(ln, x, yy); }
  });
  g.restore();
}
const place = (o, x, y, z, ry = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); };
const CX = (SAFE.x0 + SAFE.x1) / 2;
function oneHandPhone(P, ph, k = 0) { P.userData.AR.rotation.x = -1.25; P.userData.AR.rotation.z = -.25; const a = handPos(P); place(ph, a.x, a.y + .14, a.z + .03, P.rotation.y); ph.scale.setScalar(2.6); ph.rotation.x = -.35; look(ph, 1, 1.2, k); }
function phoneToEar(P, ph) { P.userData.AR.rotation.x = -2.75; P.userData.AR.rotation.z = -.32; const a = handPos(P); place(ph, a.x, a.y + .05, a.z, P.rotation.y); ph.scale.setScalar(1.6); ph.rotation.z = .3; }
function printAt(o, v, txt, px, a = 1, hi = 0, font = 'Serif', col = '#111') {
  o.updateWorldMatrix(true, true); const w = v.clone().applyMatrix4(o.matrixWorld).project(camera); const x = (w.x * .5 + .5) * W, y = (-w.y * .5 + .5) * H;
  return () => { if (a <= 0) return; g.save(); g.globalAlpha = a; const f = font === 'Serif' ? `${px}px Serif` : `600 ${px}px Jost`; g.font = f; const tw = textW(txt, f);
    if (hi > 0) { g.globalAlpha = a * hi; g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x - tw / 2 - 10, y - px * .82, tw + 20, px * 1.05, 8); g.fill(); g.globalAlpha = a; }
    g.fillStyle = col; g.textAlign = 'center'; g.fillText(txt, x, y); g.restore(); };
}

// ------------------------------------------------------------------ beats
const B = {
  exp: at('expensive wine'), tasted: at('tasted better'), might: at('It might'), cheap: at('cheap one'),
  sci: at('Scientists'), stan: at('Stanford'), vol: at('gave volunteers'), price: at('a price on'), every: at('every glass'),
  one: at('One wine'), p90: at('shown at $90'), p10: at('again at $10'),
  at90: at('At $90'), loved: at('loved it'), at10: at('At $10'), notso: at('not so much'),
  scans: at('Brain scans'), plea: at('The pleasure'), lit: at('lit up'), pricey: at('pricey glass'),
  nop: at('With no prices'), cheapest: at('the cheapest'), best: at('wine best'),
  label: at('We taste the label'), before: at('before the wine'),
  ask: at('Your website'), old: at('so old'), open: at('still open'), ofc: at('Of course'), cakes: at('Our cakes'), onl: at('Online, your'), isl: at('is the label'), first: at('taste it first'),
  mb: at('Moodbod builds'), good: at('look as good'), make: at('what you make'), send: at('Send this'), picks: at('picks wine'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() {
  [BAR, ...STOOL, ...BOT, ...GL, ...TENT, LAB, ...COL, HEAD, HERO, SHOP, BPH, ...PHS, CLIP, STREAM, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); o.rotation.set(0, 0, 0); });
  HERO.scale.setScalar(3);
  PEOPLE.forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); });
  [...GL, ...HG].forEach(G => { G.userData.wine.scale.set(1, 1, 1); G.userData.wine.visible = true; });
  [...COL, ...HC].forEach(c => { c.visible = true; c.scale.set(1, .001, 1); setCol(c, 0xb9c0c8); });
  TENT.forEach(c => c.visible = false);
}
const fill = (G, k) => { const w = G.userData.wine; w.visible = k > .02; w.scale.set(1, Math.max(.001, k), 1); };
const rating = (c, h, k, lime) => { c.visible = k > .001; c.scale.set(1, Math.max(.001, h * k), 1); setCol(c, lime ? 0xb5d335 : 0xb9c0c8); };

function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a wine bar: the bartender pours from the "$90" bottle, the customer reaches for the glass; the tag flips to $10
    const u = seg(t, 0, SC[1]);
    place(BAR, 0, 0, 0); look(BAR, 1, 1, 0);
    const P = PEOPLE[0]; place(P, .45, 0, -.62, 0); look(P, 1, 1, 0);
    P.userData.AR.rotation.x = -2.3; P.userData.AR.rotation.z = .15; P.userData.AL.rotation.x = -.3;
    const HS = 1.6, hp = handPos(P), tilt = lerp(1.45, 1.75, ss(seg(t, 0, .35))) - .55 * ss(seg(t, 2.0, 2.5));
    const b = BOT[0]; place(b, hp.x, hp.y - .02, hp.z + .02); b.rotation.z = tilt; b.scale.setScalar(HS); look(b, 1, 1, 0);
    const ax = -Math.sin(tilt), ay = Math.cos(tilt), mx = hp.x + .33 * HS * ax, my = hp.y - .02 + .33 * HS * ay;
    const G0 = GL[0]; place(G0, hp.x - .33 * HS * Math.sin(1.75), 1.1, hp.z + .02); G0.scale.setScalar(HS); look(G0, 1, 1, 0);
    const fk = ss(seg(t, .1, 2.0)) * .85 + .05; fill(G0, fk);
    const pouring = t < 2.1; STREAM.visible = pouring; if (pouring) { STREAM.position.set(mx, my, hp.z + .02); STREAM.scale.set(HS, Math.max(.01, my - (1.1 + HS * (.089 + .06 * fk))), HS); }
    const C = PEOPLE[1]; place(C, G0.position.x - .75, 0, .42, Math.PI / 2 + .35); look(C, 1, 1, 0);
    C.userData.AR.rotation.x = -1.3 * ss(seg(t, B.tasted - .3, B.tasted + .3)); C.userData.head.rotation.y = -.3;
    place(PEOPLE[2], -1.9, 0, .4, Math.PI + .5); look(PEOPLE[2], 1, 1, 0); oneHandPhone(PEOPLE[2], PHS[0], 0);
    place(STOOL[0], -.25, 0, .55); place(STOOL[1], -1.35, 0, .55);
    setCam(G0.position.x - .05, 1.2, 0, lerp(-6, 6, eio(u)), lerp(8, 5, u), lerp(5.2, 4.6, eio(u)), 40);
    const [bx, by] = projObj(b, .12), flip = ss(seg(t, B.cheap - .1, B.cheap + .15));
    drawTags.push(() => tag(bx - 80, by + 420, [flip > .5 ? '$10' : '$90'], { a: ss(seg(t, .1, .4)), px: 64, inv: flip > .5, sub: 'PRICE TAG', anchor: [bx, by] }));
    drawTags.push(() => burst(bx, by, t, B.cheap + .05));
    drawTags.push(() => headline(['That expensive wine', 'tasted better?', 'It might have been', 'the cheap one.'], 340, 62, ['expensive wine', null, null, 'the cheap one.'], [1, ss(seg(t, B.tasted - .2, B.tasted + .1)), ss(seg(t, B.might - .2, B.might + .1)), ss(seg(t, B.cheap - .2, B.cheap + .1))]));
  }

  if (S === 1) { // the tasting lab: five glasses, five price cards pop in; a volunteer tastes, a researcher in a lab coat takes notes
    const u = seg(t, SC[1], SC[2]);
    place(LAB, 0, 0, 0); look(LAB, 1, 1, 0);
    const prices = ['$5', '$10', '$35', '$45', '$90'];
    for (let i = 0; i < 5; i++) {
      const G = GL[i], k = sp(seg(t, B.vol + i * .12, B.vol + .4 + i * .12)); place(G, -.72 + i * .36, .75, -.05); G.scale.setScalar(Math.max(.001, k) * 1.7); look(G, 1, 1, 0); fill(G, .5);
      const c = TENT[i], kc = sp(seg(t, B.price - .1 + i * .14, B.price + .3 + i * .14)); place(c, -.72 + i * .36, .75, .2); c.rotation.x = -.25; c.scale.setScalar(Math.max(.001, kc) * 1.7); look(c, 1, 1, 0);
      drawTags.push(printAt(c, V3(0, .033, .01), prices[i], 34, ss(seg(t, B.price + .1 + i * .14, B.price + .3 + i * .14)), i === 4 ? 1 : 0, 'Jost'));
    }
    const V = PEOPLE[3]; place(V, .3 * Math.round(lerp(-2, 1, ss(seg(t, B.every, B.every + 1.2)))) * 0 + lerp(-.6, .3, eio(seg(t, B.price, B.every + 1.2))), 0, -.62, 0); look(V, 1, 1, 0);
    V.userData.AR.rotation.x = -.9 * ss(seg(t, B.every, B.every + .4)); V.userData.head.rotation.x = .25;
    const R = PEOPLE[4]; place(R, -1.6, 0, -.25, .7); look(R, 1, 1, 0); R.userData.AL.rotation.x = -.95; R.userData.AL.rotation.z = -.1;
    const hp = handPos(R, 'AL'); place(CLIP, hp.x, hp.y + .1, hp.z, .7); CLIP.rotation.x = -.5; look(CLIP, 1, 1, 0);
    R.userData.AR.rotation.x = -1.0 + .15 * Math.sin(t * 9) * ss(seg(t, B.every, B.every + .3));
    setCam(-.15, 1.0, 0, lerp(-10, 6, eio(u)), lerp(20, 15, u), lerp(5.4, 4.9, eio(u)), 40);
    drawTags.push(() => srcNote(t, ss(seg(t, B.sci, B.sci + .4)), 'CALTECH + STANFORD · PNAS, 2008'));
    drawTags.push(() => tag(CX, 560, ['A PRICE ON', 'EVERY GLASS'], { a: ss(seg(t, B.every - .2, B.every + .15)), px: 64, inv: true }));
  }

  if (S === 2) { // hero: one bottle, two glasses of the same wine; $90 and $10 cards; ratings rise: tall at $90, short at $10
    const u = seg(t, SC[2], SC[3]);
    place(HERO, 0, .3, 0); HERO.scale.setScalar(3); look(HERO, 1, 1, 0);
    HB.position.set(0, 0, -.1); HB.rotation.set(0, 0, 0);
    HG[0].position.set(-.17, 0, .05); HG[1].position.set(.17, 0, .05); fill(HG[0], .55); fill(HG[1], .55);
    const k0 = sp(seg(t, B.p90 - .1, B.p90 + .35)), k1 = sp(seg(t, B.p10 - .1, B.p10 + .35));
    HT[0].position.set(-.17, 0, .17); HT[0].rotation.set(-.25, 0, 0); HT[0].scale.setScalar(Math.max(.001, k0));
    HT[1].position.set(.17, 0, .17); HT[1].rotation.set(-.25, 0, 0); HT[1].scale.setScalar(Math.max(.001, k1));
    HC[0].position.set(-.3, 0, -.12); HC[1].position.set(.3, 0, -.12);
    rating(HC[0], .42, sp(seg(t, B.loved - .3, B.loved + .3)), true); rating(HC[1], .1, sp(seg(t, B.notso - .3, B.notso + .3)), false);
    drawTags.push(printAt(HT[0], V3(0, .033, .01), '$90', 54, ss(seg(t, B.p90, B.p90 + .3)), 1, 'Jost'));
    drawTags.push(printAt(HT[1], V3(0, .033, .01), '$10', 54, ss(seg(t, B.p10, B.p10 + .3)), 0, 'Jost'));
    setCam(0, 1.05, 0, lerp(-7, 2, eio(u)), lerp(14, 10, u), lerp(6.4, 5.8, eio(u)), 40);
    const [g0x, g0y] = projObj(HG[0], .2), [g1x, g1y] = projObj(HG[1], .2);
    const sa = ss(seg(t, B.one - .1, B.one + .3)) * (1 - ss(seg(t, B.at90 - .3, B.at90)));
    drawTags.push(() => { if (sa <= 0) return; g.save(); g.globalAlpha = sa; g.strokeStyle = CSS.ink; g.lineWidth = 3; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(CX, 600); g.lineTo(g0x, g0y - 20); g.moveTo(CX, 600); g.lineTo(g1x, g1y - 20); g.stroke(); g.restore(); });
    drawTags.push(() => tag(CX, 600, ['SAME WINE'], { a: sa, px: 64, inv: true }));
    const [c0x, c0y] = projObj(HC[0], .42), [c1x, c1y] = projObj(HC[1], .1);
    drawTags.push(() => burst(c0x, c0y, t, B.loved + .1));
    glows.push(() => halo(c0x, c0y, 150, .5 * ss(seg(t, B.loved, B.loved + .3)), true));
    drawTags.push(() => tag(Math.max(c0x, 300), c0y - 30, ['LOVED IT'], { a: ss(seg(t, B.loved - .1, B.loved + .2)), px: 48, inv: true }));
    drawTags.push(() => tag(Math.min(c1x, 700), c1y - 60, ['NOT SO MUCH'], { a: ss(seg(t, B.notso - .1, B.notso + .2)), px: 40 }));
  }

  if (S === 3) { // head with the pleasure area -> table of three glasses, cards fall, cheapest wins -> close on the bottle's label
    const u = seg(t, SC[3], SC[4]);
    place(HEAD, -3.2, 0, 0, .25); look(HEAD, 1, 1, 0);
    const litK = ss(seg(t, B.lit - .1, B.lit + .4)), pk = ss(seg(t, B.pricey - .1, B.pricey + .3));
    setCol(HEAD.userData.patch, litK > .3 ? 0xb5d335 : 0xe8a0a0);
    HEAD.userData.patch.scale.setScalar(1 + .25 * pk * (1 + .15 * Math.sin(t * 10)));
    place(LAB, 0, 0, 0); look(LAB, 1, 1, 0);
    const pr = ['$5', '$35', '$90'], hh = [.32, .2, .14];
    for (let i = 0; i < 3; i++) {
      const G = GL[i]; place(G, -.5 + i * .5, .75, -.05); look(G, 1, 1, 0); fill(G, .5);
      const c = TENT[i], fall = sp(seg(t, B.nop - .1 + i * .12, B.nop + .35 + i * .12)); place(c, -.5 + i * .5, .75, .2); c.rotation.x = -.25 - (Math.PI / 2 - .25) * Math.min(fall, 1); look(c, 1, 1, 0);
      drawTags.push(printAt(c, V3(0, .033, .01), pr[i], 28, ss(seg(t, B.nop - .5, B.nop - .2)) * (1 - ss(seg(t, B.nop - .1 + i * .12, B.nop + .1 + i * .12))), 0, 'Jost'));
      const cc = COL[i]; place(cc, -.5 + i * .5 - .17, .75, -.05); rating(cc, hh[i], sp(seg(t, B.cheapest - .3 + i * .1, B.cheapest + .2 + i * .1)) * (1 - ss(seg(t, B.label - .4, B.label))), i === 0);
    }
    const b = BOT[1]; place(b, -.34, .75, -.3); look(b, 1, 1, 0);
    const labK = ss(seg(t, B.label - .2, B.label + .2)); setCol(b.userData.label, labK > .5 ? 0xd6f25a : 0xfaf7f0);
    const toTable = eio(seg(t, B.nop - .45, B.nop + .1)), toLabel = eio(seg(t, B.label - .35, B.label + .3));
    const tx = lerp(lerp(-3.2, 0, toTable), -.34, toLabel), ty = lerp(lerp(1.35, .95, toTable), .9, toLabel), tz = lerp(lerp(0, 0, toTable), -.3, toLabel);
    const d = lerp(lerp(4.4, 3.2, toTable), 1.15, toLabel);
    setCam(tx, ty, tz, lerp(-6, 6, eio(u)) * (1 - toLabel) + 4 * toLabel, lerp(lerp(8, 20, toTable), 8, toLabel), d, 40);
    const ha = 1 - toTable;
    const [hx, hy] = projObj(HEAD.userData.patch, 0); HEAD.userData.patch.updateWorldMatrix(true, false);
    const pp = proj(HEAD.position.x + Math.sin(.25) * .5, 1.65, HEAD.position.z + Math.cos(.25) * .5);
    glows.push(() => halo(pp[0], pp[1], 90 + 160 * pk, (.2 + .7 * litK) * ha, true));
    drawTags.push(() => burst(pp[0], pp[1], t, B.lit + .05));
    drawTags.push(() => srcNote(t, ss(seg(t, B.scans, B.scans + .3)) * ha, 'BRAIN SCANS · fMRI'));
    drawTags.push(() => tag(CX, 520, ['PLEASURE AREA'], { a: ss(seg(t, B.plea - .1, B.plea + .2)) * ha, px: 52, inv: litK > .5, anchor: [pp[0], pp[1] - 20] }));
    drawTags.push(() => tag(CX, 1250, ['$90 GLASS: BRIGHTER'], { a: pk * ha, px: 44 }));
    const tb = toTable * (1 - toLabel);
    drawTags.push(() => tag(CX, 470, ['NO PRICES'], { a: ss(seg(t, B.nop, B.nop + .3)) * tb, px: 56 }));
    const [cx0, cy0] = projObj(COL[0], hh[0]);
    drawTags.push(() => burst(cx0, cy0, t, B.best));
    drawTags.push(() => tag(Math.max(cx0, 320), cy0 - 70, ['CHEAPEST WINS'], { a: ss(seg(t, B.best - .2, B.best + .1)) * tb, px: 44, inv: true }));
    drawTags.push(() => tag(CX, 470, ['WE TASTE THE LABEL', 'BEFORE THE WINE.'], { a: ss(seg(t, B.label - .1, B.label + .2)), px: 60, inv: true }));
  }

  if (S === 4) { // the bakery: she calls about the old-looking website shown on the giant phone; the baker swears the cakes are great
    const u = seg(t, SC[4], SC[5]);
    place(SHOP, .55, 0, -.9); look(SHOP, 1, 1, 0);
    const O = PEOPLE[5]; place(O, .75, 0, -1.55, -.2); look(O, 1, 1, 0); oneHandPhone(O, PHS[1], 0);
    const gest = ss(seg(t, B.cakes - .1, B.cakes + .3)) * (1 - ss(seg(t, B.onl, B.onl + .4))); O.userData.AL.rotation.x = -1.1 * gest; O.userData.AL.rotation.z = .3 * gest;
    const C = PEOPLE[6]; place(C, -.05, 0, .65, -.9 + .5 * ss(seg(t, B.ofc, B.ofc + .4))); look(C, 1, 1, 0); oneHandPhone(C, PHS[0], 0);
    place(BPH, -1.5, 0, -.3, .5); look(BPH, 1, 1, 0); siteState(false);
    setCam(-.35, 1.15, -.3, lerp(10, -2, eio(u)), lerp(10, 7, u), lerp(7.0, 6.4, eio(u)), 40);
    const [px2, py2] = projObj(BPH, 1.95);
    drawTags.push(() => tag(px2 + 40, py2 - 40, ['OLD SITE'], { a: ss(seg(t, B.old - .2, B.old + .15)) * (1 - ss(seg(t, B.onl - .2, B.onl))), px: 40, sub: 'EST. 2009' }));
    drawTags.push(printAt(BPH, V3(0, .445, .07), 'CALL US', 24, 1, 0, 'Jost'));
    drawTags.push(printAt(SHOP.userData.sign, V3(0, 2.05, -.05), 'CAKES', 40, 1, 0, 'Serif', '#fff'));
    const [lx, ly] = projObj(BPH, 1.12);
    drawTags.push(() => tag(CX, 470, ['YOUR WEBSITE', 'IS THE LABEL'], { a: ss(seg(t, B.onl - .1, B.onl + .2)), px: 60, inv: true, anchor: [lx, ly - 120] }));
  }

  if (S === 5) { // the giant phone: the same bakery site, rebuilt: cake photos, prices, ORDER; she taps, his phone lights
    const u = seg(t, SC[5], DUR);
    setCam(-.3, 1.7, -.6, lerp(-8, 4, eio(u)), lerp(5, 8, u), lerp(8.2, 7.6, eio(u)), 40);
    place(BPH, -.45, 0, -.9, .15); look(BPH, 1, 1, 0); siteState(true); const U = BPH.userData;
    const rb = eo(seg(t, SC[5], SC[5] + .6));
    U.cards.forEach((c, i) => { const kk = sp(seg(t, B.good - .2 + i * .14, B.good + .25 + i * .14)); c.userData.mini.scale.setScalar(Math.max(.001, kk)); c.userData.price.scale.setScalar(Math.max(.001, sp(seg(t, B.make - .1 + i * .1, B.make + .3 + i * .1)))); });
    const bk = sp(seg(t, B.make, B.make + .4)); U.btn.scale.set(Math.max(.001, bk), 1, 1);
    const tapT = B.send - .5, tapK = ss(seg(t, tapT - .3, tapT)) * (1 - ss(seg(t, tapT + .1, tapT + .4)));
    const C = PEOPLE[6]; place(C, .45, 0, -.15, -2.0); look(C, 1, 1, 0); C.userData.AR.rotation.x = -1.15 * Math.max(tapK, .3);
    const O = PEOPLE[5]; place(O, -1.4, 0, -.6, .6); look(O, 1, 1, 0); oneHandPhone(O, PHS[1], ss(seg(t, tapT + .1, tapT + .4)));
    const [px, py] = projObj(PHS[1], 0); glows.push(() => halo(px, py, 130, .7 * ss(seg(t, tapT + .1, tapT + .4)), true));
    drawTags.push(printAt(BPH, V3(0, .445, .07), 'ORDER A CAKE', 22, ss(seg(t, B.make + .1, B.make + .4)), 0, 'Jost'));
    U.cards.forEach((c, i) => drawTags.push(printAt(c, V3(.15, -.088, .03), ['N$450', 'N$380', 'N$520'][i], 19, ss(seg(t, B.make + .1 + i * .1, B.make + .4 + i * .1)), 0, 'Jost')));
    const [bx, by] = projObj(U.btn, .47); drawTags.push(() => burst(bx, by, t, tapT));
    drawTags.push(() => burst(CX, 900, t, SC[5] + .05));
    const sw = ss(seg(t, B.send - .25, B.send)), A1 = 1 - sw;
    drawTags.push(() => { g.save(); g.globalAlpha = ss(seg(t, B.mb - .1, B.mb + .2)) * A1; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 30px Jost'; g.letterSpacing = '5px'; g.fillText('MOODBOD BUILDS', CX, 340); g.restore(); });
    drawTags.push(() => headline(['websites that look', 'as good as', 'what you make.'], 410, 60, [null, null, 'what you make.'], [ss(seg(t, B.mb + .2, B.mb + .5)) * A1, ss(seg(t, B.good, B.good + .3)) * A1, ss(seg(t, B.make - .1, B.make + .2)) * A1]));
    drawTags.push(() => headline(['Send this to the friend', 'who picks wine', 'by the label.'], 360, 58, [null, null, 'by the label.'], [sw, sw, ss(seg(t, B.picks + .3, B.picks + .6))]));
    const tl = LINES.filter(l => l.sc === 5).at(-1), t0 = tl.start + tl.dur, hA = ss(seg(t, t0 + .05, t0 + .45));
    drawTags.push(() => {
      const font = '46px Serif', h = '@moodbod.agency', w = textW(h, font);
      g.save(); g.globalAlpha = Math.max(hA, 0); g.textAlign = 'center'; g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(CX - w / 2 - 16, 600, w + 32, 58, 12); g.fill();
      g.font = font; g.fillStyle = '#111'; g.fillText(h, CX, 643); g.restore();
    });
  }

  faceCam(); renderer.render(scene, camera);
  return () => {
    glows.forEach(f => f());
    drawTags.forEach(f => f());
    subtitles(t);
  };
}
// light burst: radial glow + rays at a key reveal (reference punctuation)
function burst(cx, cy, t, t0) {
  const u = seg(t, t0, t0 + 1.1); if (u <= 0 || u >= 1) return;
  const e = eo(u), a = 1 - u; halo(cx, cy, 80 + 330 * e, a * .9, true);
  g.save(); g.strokeStyle = `rgba(30,30,28,${a * .55})`; g.lineWidth = 3; g.lineCap = 'round';
  for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2 + .2, r0 = 30 + 90 * e, r1 = 60 + 360 * e * (k % 2 ? .8 : 1); g.beginPath(); g.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); g.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); g.stroke(); }
  g.restore();
}

// ------------------------------------------------------------------ temporal motion blur + whip-pan transitions
const ACC = document.createElement('canvas'); ACC.width = W; ACC.height = H; const accG = ACC.getContext('2d');
const DUMMY = document.createElement('canvas').getContext('2d');
function whipAt(t) {
  let w = 0;
  for (const c of SC.slice(1)) { if (t < c) w -= ss(seg(t, c - .2, c)) ** 1.5; else w += 1 - eo(seg(t, c, c + .34)); }
  return w;
}
function render(t) {
  const near = Math.min(...SC.slice(1).map(c => Math.abs(t - c))), N = 6;
  const sh = .05 + .22 * (1 - clamp(near / .34)); let post = null;
  for (let k = 0; k < N; k++) {
    const tk = Math.max(0, t - sh * k / (N - 1)); WHIP = whipAt(tk); g = k === 0 ? G2 : DUMMY;
    const p = renderOne(tk, k === 0); if (k === 0) post = p;
    accG.globalAlpha = 1 / (k + 1); if (k === 0) accG.clearRect(0, 0, W, H); accG.drawImage(renderer.domElement, 0, 0);
  }
  g = G2; G2.globalAlpha = 1; G2.clearRect(0, 0, W, H); G2.drawImage(ACC, 0, 0); post();
}
window.render = t => render(t);
window.B = B; window.READY = true;
