// Slow Music: Milliman (Journal of Marketing 1982) supermarket tempo study: slow music -> shoppers walked slower, sales ~38% higher than fast days; few recalled the music -> pop-up websites rush people -> Moodbod builds calm, clear websites.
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
  let cur = null; for (const c of CHUNKS) if (t >= c.t0 - .04 && t < c.t1 + .3 && c.sc > 0 && c.sc < 6) cur = c;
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
const PROD = [0xd94f70, 0xf2c14e, 0x3fa7a0, 0xe8743b, 0x6a8fd0, 0x5f8a00, 0xfaf7f0, 0x8d5a3b];
function shelfUnit(len = 2.4, seed = 1) { // gondola shelf 1.8 m tall, 0.45 m deep, 4 shelves of products (front faces +z)
  const G = new THREE.Group(), r = mulberry(seed);
  const frame = new THREE.Group(); G.add(frame);
  frame.add(box(len, 1.8, .04, 0, .9, -.21, 2.4));
  frame.add(box(.04, 1.8, .45, -len / 2, .9, 0, 2.2), box(.04, 1.8, .45, len / 2, .9, 0, 2.2));
  [.08, .5, .92, 1.34].forEach(y => frame.add(box(len, .03, .45, 0, y, 0, 1.8)));
  frame.add(box(len, .12, .46, 0, .04, 0, 2)); // kick plate
  const prods = [];
  [.095, .515, .935, 1.355].forEach((y, si) => {
    let x = -len / 2 + .08;
    while (x < len / 2 - .2) {
      const w = .12 + r() * .1, h = .16 + r() * .18, c = PROD[Math.floor(r() * PROD.length)];
      const p = box(w, h, .26, x + w / 2, y + h / 2 + .015, .02, 1.4); p.userData.col = c; G.add(p); prods.push(p); x += w + .025;
    }
  });
  G.userData = { frame, prods }; return G;
}
function trolley() { // wire shopping trolley: basket 0.55 x 0.85 x 0.4 at 0.55-0.95 m, handle at the back (-z), wheels
  const G = new THREE.Group(), p = [];
  const x0 = -.275, x1 = .275, z0 = -.42, z1 = .42, y0 = .55, y1 = .95;
  const rect = (a, b) => { for (let i = 0; i < 4; i++) p.push(...a[i], ...a[(i + 1) % 4]); };
  rect([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]); rect([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
  [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z]) => p.push(x, y0, z, x, y1, z));
  for (let k = 1; k < 8; k++) { const z = z0 + (z1 - z0) * k / 8; p.push(x0, y0, z, x0, y1, z, x1, y0, z, x1, y1, z); }
  for (let k = 1; k < 5; k++) { const x = x0 + (x1 - x0) * k / 5; p.push(x, y0, z1, x, y1, z1, x, y0, z0, x, y1, z0); }
  for (let k = 1; k < 3; k++) { const y = y0 + (y1 - y0) * k / 3; p.push(x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z1, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z0); }
  [[x0 + .03, z0 + .05], [x1 - .03, z0 + .05], [x0 + .03, z1 - .05], [x1 - .03, z1 - .05]].forEach(([x, z]) => p.push(x, y0, z, x, .08, z));
  p.push(x0, .2, z0, x0, .2, z1, x1, .2, z0, x1, .2, z1); // lower rack
  p.push(x0, y1, z0, x0, 1.02, z0 - .1, x1, y1, z0, x1, 1.02, z0 - .1); // handle arms
  const W = L(p, 1.8, 1); G.add(W);
  const floor = box(.53, .015, .83, 0, y0, 0, 1.2); G.add(floor);
  const handle = obj(new THREE.CylinderGeometry(.022, .022, .62, 10).rotateZ(R90).translate(0, 1.02, z0 - .1), 2, 30); G.add(handle);
  const wheels = [[x0 + .03, z0 + .05], [x1 - .03, z0 + .05], [x0 + .03, z1 - .05], [x1 - .03, z1 - .05]].map(([x, z]) => { const w = obj(new THREE.CylinderGeometry(.06, .06, .03, 14).rotateZ(R90).translate(x, .06, z), 1.4, 30); G.add(w); return w; });
  const items = [], slots = [[-.13, -.25], [.13, -.25], [-.13, 0], [.13, 0], [-.13, .25], [.13, .25], [0, -.12], [0, .14], [-.1, .3]];
  slots.forEach(([x, z], i) => { const top = i >= 6, h = .16 + (i % 3) * .05; const it = box(.22, h, .22, 0, h / 2, 0, 1.6); it.userData.home = new THREE.Vector3(x, top ? y0 + .2 : y0 + .01, z); it.userData.col = PROD[(i * 3 + 1) % PROD.length]; G.add(it); items.push(it); });
  G.userData = { floor, handle, wheels, items, W };
  G.userData.fill = (n, t0, t, dt = .22) => items.forEach((it, i) => { const k = i < n ? sp(seg(t, t0 + i * dt, t0 + i * dt + .45)) : 0; it.visible = k > 0.001; it.position.copy(it.userData.home); it.position.y += (1 - Math.min(1, k)) * .6; it.scale.setScalar(Math.max(.001, Math.min(k, 1.15))); });
  return G;
}
function speakerBox() { // floor speaker 1.1 m: cabinet with two round cones on the front (+z)
  const G = new THREE.Group(); const cab = box(.5, 1.1, .4, 0, .55, 0, 2.6); G.add(cab);
  const cones = [.82, .36].map((y, i) => { const r = i ? .17 : .1; const c = obj(new THREE.CylinderGeometry(r, r * .6, .05, 24).rotateX(R90).translate(0, y, .215), 2, 30); G.add(c); const dc = obj(new THREE.CylinderGeometry(r * .3, r * .3, .03, 14).rotateX(R90).translate(0, y, .245), 1.4, 30); G.add(dc); return c; });
  G.userData = { cab, cones }; return G;
}
function ceilSpeaker() { // ceiling speaker hanging on a rod, cone facing down-forward
  const G = new THREE.Group(); G.add(L([0, 0, 0, 0, .6, 0], 1.6, .9)); const b = box(.34, .26, .22, 0, -.13, 0, 2.2); G.add(b);
  const c = obj(new THREE.CylinderGeometry(.09, .06, .03, 20).rotateX(R90).translate(0, -.13, .12), 1.6, 30); G.add(c); G.userData = { b, c }; return G;
}
function console3() { // the store's music panel on a stand: front panel with a big knob (+z)
  const G = new THREE.Group(); G.add(box(.12, 1.0, .12, 0, .5, 0, 2)); G.add(box(.5, .04, .4, 0, .02, 0, 2));
  const panel = box(1.1, .7, .16, 0, 1.33, 0, 2.6); G.add(panel);
  const knob = new THREE.Group(); knob.position.set(0, 1.26, .09); G.add(knob);
  knob.add(obj(new THREE.CylinderGeometry(.17, .18, .08, 28).rotateX(R90).translate(0, 0, .04), 2.4, 30));
  const ptr = box(.035, .13, .03, 0, .08, .095, 1.8); knob.add(ptr);
  G.userData = { panel, knob, ptr }; return G;
}
function checkout() { // checkout lane: 2.6 m belt counter (x axis), till on a post, bagging end
  const G = new THREE.Group(); const body = box(2.6, .86, .6, 0, .43, 0, 2.6); G.add(body);
  const belt = box(1.7, .02, .44, -.35, .87, 0, 1.6); G.add(belt);
  const post = box(.05, .4, .05, .75, 1.06, -.15, 1.6); G.add(post);
  const till = box(.36, .26, .06, .75, 1.32, -.15, 2.2); till.rotation.y = 0; G.add(till);
  const scr = box(.3, .2, .01, .75, 1.32, -.115, 1.2); G.add(scr);
  G.userData = { body, belt, till, scr }; return G;
}
function rail() { // clothes rail 1.5 m: two posts, bar, six shirts on hangers (front faces +z)
  const G = new THREE.Group(); G.add(box(.04, 1.5, .04, -.8, .75, 0, 2), box(.04, 1.5, .04, .8, .75, 0, 2), box(1.64, .03, .03, 0, 1.5, 0, 2));
  G.add(box(.4, .03, .4, -.8, .015, 0, 1.6), box(.4, .03, .4, .8, .015, 0, 1.6));
  const shirts = []; for (let i = 0; i < 6; i++) { const S = new THREE.Group(); S.position.set(-.62 + i * .25, 1.46, 0); const b = box(.08, .55, .38, 0, -.33, 0, 1.6); const sl = box(.08, .16, .58, 0, -.12, 0, 1.4); S.add(b, sl); S.rotation.y = R90; S.userData.col = PROD[(i * 5 + 2) % PROD.length]; G.add(S); shirts.push(S); }
  G.userData = { shirts }; return G;
}
function bigPhone() { // a 1.9 m phone standing on a small foot (faces +z): pop-up mess / calm shop site
  const G = new THREE.Group(); const body = box(.95, 1.95, .08, 0, 1.12, 0, 2.8); G.add(body); G.add(box(.4, .14, .4, 0, .07, -.05, 2));
  const sc = box(.84, 1.7, .01, 0, 1.12, .045, 1.6); G.add(sc);
  const site = new THREE.Group(); G.add(site);
  const hdr = box(.84, .16, .012, 0, 1.89, .056, 1.6); site.add(hdr);
  const cards = []; for (let i = 0; i < 6; i++) { const C = new THREE.Group(); const y = 1.6 - i * .34; C.userData.y = y; const fr = box(.74, .28, .012, 0, 0, 0, 1.4); const im = box(.22, .2, .014, -.22, 0, .002, 1.2); const ad = box(.18, .08, .016, .24, -.07, .004, 1.2); C.add(fr, im, ad); C.userData.parts = { fr, im, ad }; C.position.set(0, y, .056); site.add(C); cards.push(C); }
  const pops = [[.05, 1.35, .3], [-.06, 1.05, .2], [.07, .78, .1]].map(([x, y, z], i) => { const P = new THREE.Group(); P.position.set(x, y, .09 + i * .03); const b = box(.7, .42, .02, 0, 0, 0, 2.4); const bar = box(.5, .08, .024, 0, -.1, .002, 1.4); P.add(b, bar); P.add(L([.25, .18, .02, .31, .12, .02, .25, .12, .02, .31, .18, .02], 2.2, 1)); P.userData = { b, bar }; G.add(P); return P; });
  G.userData = { body, sc, site, hdr, cards, pops }; return G;
}

const SHELF = Array.from({ length: 6 }, (_, i) => { const o = shelfUnit(2.4, i + 3); scene.add(o); return o; });
const TROL = Array.from({ length: 3 }, () => { const o = trolley(); scene.add(o); return o; });
const SPK = speakerBox(); scene.add(SPK);
const CSPK = ceilSpeaker(); scene.add(CSPK);
const CON = console3(); scene.add(CON);
const CHK = checkout(); scene.add(CHK);
const RAIL = rail(); scene.add(RAIL);
const BPH = bigPhone(); scene.add(BPH);
const PHS = Array.from({ length: 2 }, () => { const o = phoneR(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 10 }, () => { const p = pawn(1); scene.add(p); return p; });
const PAL = [[0x3fa7a0, 0x3b4f9a, 0xe0b48a], [0x2b2b33, 0x2b2b33, 0x8d5a3b], [0xd94f70, 0x3a3a46, 0xc68e64], [0xe8743b, 0x2f3a5a, 0xd8a57c], [0x6a8fd0, 0x3a3a46, 0x8d5a3b], [0xf2c14e, 0x3b4f9a, 0xe0b48a]];
if (COLOR) {
  PEOPLE.forEach((P, i) => { const [shirt, pants, skin] = PAL[i % PAL.length]; paint(P.userData.I.children[0], shirt); paint(P.userData.head, skin); paint(P.userData.L, pants); paint(P.userData.R, pants); paint(P.userData.AL, shirt); paint(P.userData.AR, shirt); });
  SHELF.forEach(S => { paint(S.userData.frame, 0xe6e1d6); S.userData.prods.forEach(p => paint(p, p.userData.col)); });
  TROL.forEach(T => { paint(T, 0xb9c0c8); paint(T.userData.handle, 0xd94f70); T.userData.wheels.forEach(w => paint(w, 0x2b2b2b)); T.userData.items.forEach(it => paint(it, it.userData.col)); });
  paint(SPK, 0x2b2b33); SPK.userData.cones.forEach(c => paint(c, 0x55555f));
  paint(CSPK, 0xfaf7f0);
  paint(CON, 0x3a3a46); paint(CON.userData.panel, 0x2b2b33); paint(CON.userData.knob, 0xb9c0c8); paint(CON.userData.ptr, 0xd94f70);
  paint(CHK, 0xb07a4a); paint(CHK.userData.belt, 0x2b2b2b); paint(CHK.userData.till, 0x3a3a46); paint(CHK.userData.scr, 0x8fd0c8);
  paint(RAIL, 0x8d8d95); RAIL.userData.shirts.forEach(s => paint(s, s.userData.col));
  const U = BPH.userData; paint(BPH, 0x2b2b2b); paint(U.sc, 0xffffff); paint(U.hdr, 0x3fa7a0);
  U.cards.forEach((c, i) => { paint(c.userData.parts.fr, 0xf2eee6); paint(c.userData.parts.im, PROD[(i * 3) % 6]); paint(c.userData.parts.ad, 0xb9c0c8); });
  U.pops.forEach((p, i) => { paint(p.userData.b, [0xf2c14e, 0xd94f70, 0x6a8fd0][i]); paint(p.userData.bar, 0xffffff); });
  PHS.forEach(p => paint(p, 0x2b2b2b));
}
const setCol = (G, hex) => { if (COLOR) paint(G, hex); };

// music notes drawn on the overlay, rising from a point: rate = notes per second, a = alpha
function notes(x, y, t, rate, a = 1, spd = 1, hgt = 300) {
  if (a <= 0 || rate <= 0) return; g.save();
  const life = 2.2 / spd, n = Math.ceil(rate * life);
  for (let i = 0; i < n; i++) {
    const t0 = Math.floor(t * rate) / rate - i / rate, u = (t - t0) / life; if (u < 0 || u > 1) continue;
    const id = Math.round(t0 * rate), dx = Math.sin(id * 2.3) * 90 * u + Math.sin(u * 6 + id) * 18, xx = x + dx, yy = y - u * hgt;
    g.globalAlpha = a * Math.min(1, u * 6) * (1 - u); g.fillStyle = CSS.ink; g.strokeStyle = CSS.ink; g.lineWidth = 5;
    const s = .9 + (id % 3) * .15; g.beginPath(); g.ellipse(xx, yy, 14 * s, 10 * s, -.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(xx + 12 * s, yy - 3); g.lineTo(xx + 12 * s, yy - 50 * s); g.stroke();
    if (id % 2) { g.beginPath(); g.moveTo(xx + 12 * s, yy - 50 * s); g.quadraticCurveTo(xx + 34 * s, yy - 38 * s, xx + 28 * s, yy - 18 * s); g.stroke(); }
  }
  g.restore();
}

// ------------------------------------------------------------------ beats
const B = {
  slow: at('slow music'), purpose: at('on purpose'),
  y1982: at('In 1982'), prof: at('marketing professor'), one: at('one supermarket'), weeks: at('9 weeks'),
  fast: at('was fast'), sl: at('was slow'), none: at('there was none'),
  walked: at('shoppers walked'), sales: at('And sales'), p38: at('38%'), fastd: at('than on fast'),
  strange: at('strange part'), few: at('Few shoppers'), hear: at('hearing the music'),
  pop: at('Your website kept'), sorry: at("Sorry, I didn't"), onl: at('Online, your website'), pace: at('sets the pace'), rush: at('Rush people'), leave: at('they leave'),
  mb: at('Moodbod builds'), calm: at('calm, clear'), find: at('find more'), send: at('Send this'), forever: at('takes forever'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() {
  CSPK.children[0].visible = true;
  [...SHELF, ...TROL, SPK, CSPK, CON, CHK, RAIL, BPH, ...PHS, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); o.rotation.set(0, 0, 0); });
  PEOPLE.forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); });
  TROL.forEach(T => T.userData.items.forEach(it => { it.visible = false; }));
  BPH.userData.pops.forEach(p => { p.visible = true; p.scale.setScalar(1); });
  BPH.userData.cards.forEach(c => { c.visible = true; setCol(c.userData.parts.ad, 0xb9c0c8); });
}
function headline(lines, y, px, hl, alphas) {
  const font = `${px}px Serif`; g.save(); g.font = font; g.textAlign = 'left';
  lines.forEach((ln, i) => {
    g.globalAlpha = alphas ? alphas[i] : 1; if (g.globalAlpha <= 0) return;
    const w = textW(ln, font), x = (SAFE.x0 + SAFE.x1) / 2 - w / 2, yy = y + i * (px * 1.12);
    if (hl[i]) { const k = ln.indexOf(hl[i]), pre = textW(ln.slice(0, k), font), hw = textW(hl[i], font); g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x + pre - 10, yy - px * .8, hw + 20, px * 1.0, 10); g.fill(); g.fillStyle = CSS.ink; g.fillText(ln.slice(0, k), x, yy); g.fillStyle = '#111'; g.fillText(hl[i], x + pre, yy); g.fillStyle = CSS.ink; g.fillText(ln.slice(k + hl[i].length), x + pre + hw, yy); }
    else { g.fillStyle = CSS.ink; g.fillText(ln, x, yy); }
  });
  g.restore();
}
const place = (o, x, y, z, ry = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); };
const CX = (SAFE.x0 + SAFE.x1) / 2;
function oneHandPhone(P, ph, k = 0) { P.userData.AR.rotation.x = -1.25; P.userData.AR.rotation.z = -.25; const a = handPos(P); place(ph, a.x, a.y + .14, a.z + .03, P.rotation.y); ph.scale.setScalar(2.6); ph.rotation.x = -.35; look(ph, 1, 1.2, k); }
function printAt(o, v, txt, px, a = 1, hi = 0, font = 'Serif') {
  o.updateWorldMatrix(true, true); const w = v.clone().applyMatrix4(o.matrixWorld).project(camera); const x = (w.x * .5 + .5) * W, y = (-w.y * .5 + .5) * H;
  return () => { if (a <= 0) return; g.save(); g.globalAlpha = a; const f = font === 'Serif' ? `${px}px Serif` : `600 ${px}px Jost`; g.font = f; const tw = textW(txt, f);
    if (hi > 0) { g.globalAlpha = a * hi; g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x - tw / 2 - 10, y - px * .82, tw + 20, px * 1.05, 8); g.fill(); g.globalAlpha = a; }
    g.fillStyle = '#111'; g.textAlign = 'center'; g.fillText(txt, x, y); g.restore(); };
}
// a shopper pushing a trolley: person at (x,z) facing +z (or ry), trolley ahead; walk phase ph
function pusher(P, T, x, z, ry, ph, amt) {
  place(P, x, 0, z, ry); look(P, 1, 1, 0); walkPose(P, ph, amt);
  P.userData.AL.rotation.x = -1.05; P.userData.AR.rotation.x = -1.05; P.userData.AL.rotation.z = .12; P.userData.AR.rotation.z = -.12;
  place(T, x + Math.sin(ry) * .78, 0, z + Math.cos(ry) * .78, ry); look(T, 1, 1, 0);
  T.userData.wheels.forEach(w => { w.rotation.x = 0; });
}
// an aisle running along z: shelves at x = cx +- half, fronts facing the aisle
function aisle(i0, cx, cz, half = 1.0) { place(SHELF[i0], cx - half, 0, cz, R90); place(SHELF[i0 + 1], cx + half, 0, cz, -R90); }

function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // down a supermarket aisle: a shopper strolls toward us pushing a trolley; a ceiling speaker plays slow notes
    const u = seg(t, 0, SC[1]);
    aisle(0, 0, -1.9); aisle(2, 0, -4.4);
    const P = PEOPLE[0], z = lerp(-1.9, -1.1, u); pusher(P, TROL[0], 0, z, 0, t * 3.2, .55);
    TROL[0].userData.fill(4, -1, t);
    P.userData.head.rotation.y = -.35 * ss(seg(t, B.slow, B.slow + .4)); P.userData.head.rotation.x = -.12 * ss(seg(t, B.slow, B.slow + .4));
    place(CSPK, .95, 2.07, -1.3, -.6); CSPK.children[0].visible = false;
    setCam(0, 1.05, -1.3, lerp(9, 2, eio(u)), lerp(9, 6, u), lerp(6.8, 6.1, eio(u)), 40);
    const [sx, sy] = projObj(CSPK, -.13);
    drawTags.push(() => notes(sx, sy + 20, t, 1.4, ss(seg(t, 0, .3)), .7, 150));
    glows.push(() => halo(sx, sy, 150, .35 * ss(seg(t, B.slow, B.slow + .3)), true));
    drawTags.push(() => headline(['That slow music', 'in the supermarket?', "It's on purpose."], 330, 64, ['slow music', null, 'on purpose.'], [1, 1, ss(seg(t, B.purpose - .25, B.purpose + .1))]));
  }

  if (S === 1) { // high wide: the whole store, four aisles; shoppers pop in; nine week tiles tick on
    const u = seg(t, SC[1], SC[2]);
    [-2.1, -.7, .7, 2.1].forEach((x, i) => { place(SHELF[i], x, 0, -.4, R90); const k = sp(seg(t, SC[1] + .1 + i * .12, SC[1] + .6 + i * .12)); SHELF[i].scale.set(1, Math.max(.001, k), 1); });
    [[-1.4, .4, .1], [0, -1.2, 3.1], [1.4, .7, 3.0], [-1.4, -1.3, 3.1], [1.4, -1.0, .1]].forEach(([x, z, ry], i) => {
      const P = PEOPLE[i + 1]; const k = sp(seg(t, B.one + i * .15, B.one + .5 + i * .15)); place(P, x, 0, z + Math.cos(ry) * .25 * u, ry); P.scale.setScalar(Math.max(.001, k)); walkPose(P, t * 4 + i, .5);
    });
    pusher(PEOPLE[0], TROL[0], 0, .3, 0, t * 4, .5); PEOPLE[0].scale.setScalar(Math.max(.001, sp(seg(t, B.one, B.one + .5)))); TROL[0].scale.setScalar(PEOPLE[0].scale.x); TROL[0].userData.fill(3, -1, t);
    setCam(0, .3, -.6, lerp(10, 2, eio(u)), lerp(38, 44, u), lerp(10.6, 9.8, eio(u)), 40);
    drawTags.push(() => tag(CX, 560, ['1982'], { a: ss(seg(t, B.y1982 - .2, B.y1982 + .15)), px: 110, inv: true, sub: 'ONE SUPERMARKET' }));
    drawTags.push(() => { // nine week tiles
      const n = 9, tw = 68, gap = 10, x0 = CX - (n * tw + (n - 1) * gap) / 2, y = 590;
      for (let i = 0; i < n; i++) { const k = ss(seg(t, B.weeks - .3 + i * .07, B.weeks - .1 + i * .07)); if (k <= 0) continue; g.save(); g.globalAlpha = k; g.fillStyle = CSS.bg; g.strokeStyle = CSS.ink; g.lineWidth = 2; g.fillRect(x0 + i * (tw + gap), y + (1 - k) * 14, tw, tw); g.strokeRect(x0 + i * (tw + gap) + 1, y + (1 - k) * 14 + 1, tw - 2, tw - 2); g.fillStyle = CSS.ink; g.font = '600 22px Jost'; g.textAlign = 'center'; g.fillText('WK', x0 + i * (tw + gap) + tw / 2, y + 28 + (1 - k) * 14); g.font = '30px Serif'; g.fillText(String(i + 1), x0 + i * (tw + gap) + tw / 2, y + 58 + (1 - k) * 14); g.restore(); }
    });
    drawTags.push(() => srcNote(t, ss(seg(t, B.prof, B.prof + .4)), 'MILLIMAN · JOURNAL OF MARKETING'));
  }

  if (S === 2) { // the store's music panel: the knob turns FAST -> SLOW -> OFF; the speaker plays fast, slow, nothing
    const u = seg(t, SC[2], SC[3]);
    place(CON, -.4, 0, 0, .12); look(CON, 1, 1, 0); place(SPK, .8, 0, -.15, -.25); look(SPK, 1, 1, 0);
    const A = [-.95, 0, .95]; const k1 = sp(seg(t, B.sl - .1, B.sl + .35)), k2 = sp(seg(t, B.none - .1, B.none + .35));
    const ang = t < B.sl - .1 ? A[0] : t < B.none - .1 ? lerp(A[0], A[1], k1) : lerp(A[1], A[2], k2);
    CON.userData.knob.rotation.z = -ang;
    setCam(.15, 1.0, 0, lerp(-10, 6, eio(u)), lerp(8, 12, u), lerp(6.0, 5.5, eio(u)), 40);
    const LB = ['FAST', 'SLOW', 'OFF'];
    LB.forEach((s, i) => { const a = A[i], v = new THREE.Vector3(Math.sin(a) * .3, 1.26 + Math.cos(a) * .3 - .02, .1); const act = i === 0 ? 1 - ss(seg(t, B.sl - .1, B.sl + .1)) : i === 1 ? ss(seg(t, B.sl - .1, B.sl + .1)) * (1 - ss(seg(t, B.none - .1, B.none + .1))) : ss(seg(t, B.none - .1, B.none + .1)); drawTags.push(printAt(CON, v, s, 26, 1, act, 'Jost')); });
    const fastA = 1 - ss(seg(t, B.sl - .1, B.sl + .2)), slowA = ss(seg(t, B.sl - .1, B.sl + .2)) * (1 - ss(seg(t, B.none - .1, B.none + .1)));
    const pulse = fastA * Math.abs(Math.sin(t * 9)) + slowA * Math.abs(Math.sin(t * 3.2));
    SPK.userData.cones.forEach(c => { c.scale.set(1 + .06 * pulse, 1 + .06 * pulse, 1); });
    const [sx, sy] = projObj(SPK, 1.15);
    drawTags.push(() => notes(sx, sy, t, 5, fastA, 2.4)); drawTags.push(() => notes(sx, sy, t, 1.1, slowA, .7));
    drawTags.push(() => tag(CX, 470, ['FAST'], { a: ss(seg(t, B.fast - .1, B.fast + .2)) * (1 - ss(seg(t, B.sl - .2, B.sl))), px: 72, inv: true, sub: 'SOME DAYS' }));
    drawTags.push(() => tag(CX, 470, ['SLOW'], { a: ss(seg(t, B.sl - .1, B.sl + .2)) * (1 - ss(seg(t, B.none - .2, B.none))), px: 72, inv: true, sub: 'SOME DAYS' }));
    drawTags.push(() => tag(CX, 470, ['NO MUSIC'], { a: ss(seg(t, B.none - .1, B.none + .2)), px: 72, inv: true, sub: 'SOME DAYS' }));
  }

  if (S === 3) { // two aisles side by side: fast day shopper rushes, slow day shopper strolls; then the trolleys fill
    const u = seg(t, SC[3], SC[4]);
    aisle(0, -1.05, -1.2, .82); aisle(2, 1.05, -1.2, .82);
    const tw = Math.min(t, B.sales);
    const zf = lerp(-2.6, -.2, eio(seg(tw, SC[3], B.sales))), zs = lerp(-2.6, -1.5, eio(seg(tw, SC[3], B.sales)));
    const walking = 1 - ss(seg(t, B.sales - .2, B.sales + .2));
    pusher(PEOPLE[3], TROL[0], -1.05, zf, 0, t * 9, .7 * walking); pusher(PEOPLE[0], TROL[1], 1.05, zs, 0, t * 3, .45 * walking);
    TROL[0].userData.fill(5, B.sales + .1, t, .18); TROL[1].userData.fill(7, B.sales + .1, t, .18);
    const push = eio(seg(t, B.sales - .2, B.sales + .6));
    setCam(0, lerp(.9, .8, push), lerp(-1.2, -.8, push), lerp(-5, 3, eio(u)), lerp(16, 22, push), lerp(10.4, 9.0, push), 40);
    const [lx] = proj(-1.05, 2.0, -1.2), [rx] = proj(1.05, 2.0, -1.2);
    const lab = 1 - ss(seg(t, B.p38 - .2, B.p38));
    drawTags.push(() => tag(lx, 450, ['FAST DAYS'], { a: ss(seg(t, SC[3] + .1, SC[3] + .4)) * lab, px: 40 }));
    drawTags.push(() => tag(rx, 450, ['SLOW DAYS'], { a: ss(seg(t, SC[3] + .2, SC[3] + .5)) * lab, px: 40 }));
    const [tx, ty] = projObj(TROL[1], 1.2);
    drawTags.push(() => burst(tx, ty, t, B.p38 + .05)); glows.push(() => halo(tx, ty, 140, .5 * ss(seg(t, B.p38, B.p38 + .3)), true));
    drawTags.push(() => tag(CX, 620, ['+38%'], { a: ss(seg(t, B.p38, B.p38 + .3)), px: 100, inv: true, sub: 'SALES ON SLOW DAYS', anchor: [tx, ty] }));
    drawTags.push(() => srcNote(t, ss(seg(t, B.walked, B.walked + .3)), 'SAME STORE · DIFFERENT DAYS'));
  }

  if (S === 4) { // the checkout: shopper unloads, music still playing above; a question mark: what music?
    const u = seg(t, SC[4], SC[5]);
    place(CHK, 0, 0, 0); look(CHK, 1, 1, 0);
    const C = PEOPLE[1]; place(C, .75, 0, -.75, 0); look(C, 1, 1, 0); C.userData.AL.rotation.x = -.7; C.userData.AR.rotation.x = -.9;
    const P = PEOPLE[2]; place(P, -.2, 0, .75, Math.PI); look(P, 1, 1, 0); P.userData.AR.rotation.x = -.9 - .25 * Math.sin(t * 3);
    place(TROL[0], -1.2, 0, .85, -R90); look(TROL[0], 1, 1, 0); TROL[0].userData.fill(6, -1, t);
    place(CSPK, -1.0, 2.2, -.4);
    const look_ = ss(seg(t, B.few, B.few + .4)); P.userData.head.rotation.x = -.25 * look_; P.userData.head.rotation.y = .2 * look_;
    setCam(0, 1.1, 0, lerp(30, 22, eio(u)), lerp(12, 16, u), lerp(7.2, 6.6, eio(u)), 40);
    const [sx, sy] = projObj(CSPK, -.13);
    drawTags.push(() => notes(sx, sy + 20, t, 1.1, 1, .7));
    const [hx, hy] = projObj(P.userData.head, .3);
    drawTags.push(() => { const a = ss(seg(t, B.hear - .2, B.hear + .2)); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = CSS.ink; g.font = `${Math.round(110 * (0.8 + .2 * back(clamp(seg(t, B.hear - .2, B.hear + .3)), 1.6)))}px Serif`; g.textAlign = 'center'; g.fillText('?', hx + 40, hy - 40); g.restore(); });
    drawTags.push(() => tag(CX, 470, ['FEW EVEN', 'NOTICED IT'], { a: ss(seg(t, B.few, B.few + .3)), px: 60, inv: true }));
  }

  if (S === 5) { // a small boutique: the customer's phone screams pop-ups; the owner had no idea; she walks out
    const u = seg(t, SC[5], SC[6]);
    place(RAIL, .55, 0, -1.2, 0); look(RAIL, 1, 1, 0);
    const O = PEOPLE[1]; place(O, 1.25, 0, -.55, -.35); look(O, 1, 1, 0);
    const shrug = ss(seg(t, B.sorry, B.sorry + .3)) * (1 - ss(seg(t, B.rush, B.rush + .4))); O.userData.AR.rotation.z = .5 * shrug; O.userData.AL.rotation.z = -.5 * shrug; O.userData.head.rotation.z = .15 * shrug;
    const lv = eio(seg(t, B.rush, B.leave + .6));
    const C = PEOPLE[2]; place(C, lerp(-.1, -1.6, lv), 0, lerp(.6, 1.2, lv), lerp(.5, -1.9, ss(seg(t, B.rush - .1, B.rush + .3)))); look(C, 1, 1, 0);
    if (lv > 0) walkPose(C, t * 6, .6 * (lv < 1 ? 1 : 0)); else oneHandPhone(C, PHS[0], ss(seg(t, B.pop, B.pop + .3)));
    place(BPH, -1.35, 0, -.9, .35); look(BPH, 1, 1, 0);
    BPH.userData.pops.forEach((p, i) => { const k = sp(seg(t, B.pop + .25 + i * .35, B.pop + .7 + i * .35)); p.scale.setScalar(Math.max(.001, k)); p.position.x = [.05, -.06, .07][i] + Math.sin(t * 7 + i) * .012 * Math.min(1, k); });
    const push = eio(seg(t, B.onl - .1, B.onl + .8));
    setCam(lerp(-.1, -.5, push), 1.25, -.3, lerp(4, -6, eio(u)), lerp(10, 8, u), lerp(7.6, 6.8, push), 40);
    const PT = ['SIGN UP!', 'SALE!', 'ALLOW?'];
    BPH.userData.pops.forEach((p, i) => drawTags.push(printAt(p, new THREE.Vector3(0, .08, .02), PT[i], 34, ss(seg(t, B.pop + .4 + i * .35, B.pop + .7 + i * .35)), 0, 'Jost')));
    drawTags.push(() => tag(CX, 470, ['YOUR WEBSITE', 'SETS THE PACE'], { a: ss(seg(t, B.pace - .1, B.pace + .2)), px: 56, inv: true }));
  }

  if (S === 6) { // the giant phone: a calm, clear shop site; she scrolls slowly and adds more; the owner's phone lights up
    const u = seg(t, SC[6], DUR);
    setCam(-.3, 1.7, -.6, lerp(-8, 4, eio(u)), lerp(5, 8, u), lerp(8.2, 7.6, eio(u)), 40);
    place(BPH, -.45, 0, -.9, .15); look(BPH, 1, 1, 0); const U = BPH.userData;
    U.pops.forEach(p => { p.visible = false; });
    const scroll = eio(seg(t, B.calm, B.send)) * .68;
    U.cards.forEach((c, i) => { const y = c.userData.y + scroll; c.position.y = y; c.visible = y < 1.75 && y > .4; const k = sp(seg(t, B.mb + .05 + i * .12, B.mb + .45 + i * .12)); c.scale.set(Math.max(.001, k), 1, 1); });
    const adds = [B.calm + .3, B.find - .4, B.find + .1];
    let cart = 0; adds.forEach((ta, i) => { if (t > ta) { cart++; setCol(U.cards[i + 1].userData.parts.ad, 0xd6f25a); } });
    const C = PEOPLE[2]; place(C, .45, 0, -.15, -2.0); look(C, 1, 1, 0);
    const tap = Math.max(...adds.map(ta => ss(seg(t, ta - .3, ta)) * (1 - ss(seg(t, ta + .1, ta + .4))))); C.userData.AR.rotation.x = -1.15 * Math.max(tap, .35);
    const O = PEOPLE[1]; place(O, -1.35, 0, -.7, .6); look(O, 1, 1, 0); oneHandPhone(O, PHS[1], ss(seg(t, B.find + .1, B.find + .4)));
    const [px, py] = projObj(PHS[1], 0); glows.push(() => halo(px, py, 130, .7 * ss(seg(t, B.find + .1, B.find + .4)), true));
    drawTags.push(printAt(BPH, new THREE.Vector3(.22, 1.86, .07), 'CART ' + cart, 30, ss(seg(t, B.mb + .3, B.mb + .6)), cart > 0 ? 1 : 0, 'Jost'));
    const [cx2, cy2] = proj(...BPH.localToWorld(new THREE.Vector3(.22, 1.89, .07)).toArray()); adds.forEach(ta => drawTags.push(() => burst(cx2, cy2, t, ta)));
    const sw = ss(seg(t, B.send - .25, B.send)), A1 = 1 - sw;
    drawTags.push(() => { g.save(); g.globalAlpha = ss(seg(t, B.mb - .1, B.mb + .2)) * A1; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 30px Jost'; g.letterSpacing = '5px'; g.fillText('MOODBOD BUILDS', CX, 340); g.restore(); });
    drawTags.push(() => headline(['calm, clear websites,', 'so customers find more.'], 410, 56, [null, 'find more.'], [ss(seg(t, B.calm - .1, B.calm + .2)) * A1, ss(seg(t, B.find - .2, B.find + .1)) * A1]));
    drawTags.push(() => headline(['Send this to the friend', 'who takes forever', 'in the supermarket.'], 360, 58, [null, null, 'in the supermarket.'], [sw, sw, ss(seg(t, B.forever, B.forever + .3))]));
    const tl = LINES.filter(l => l.sc === 6).at(-1), t0 = tl.start + tl.dur, hA = ss(seg(t, t0 + .05, t0 + .45));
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
