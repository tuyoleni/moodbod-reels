// Free Sample: Interactions (Costco sample stations) via The Atlantic 2014: frozen pizza +600%, beer +71% after sampling; BYU/Journal of Retailing 2017: sampling effect lasts weeks, end displays fade after two -> no photos online = no taste -> Moodbod builds websites that give a free sample.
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
const PROD = [0xd94f70, 0xf2c14e, 0x3fa7a0, 0xe8743b, 0x6a8fd0, 0x5f8a00, 0xc89b62, 0x8d5a3b];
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
function rack(bays = 2, seed = 1) { // warehouse pallet racking: blue uprights 4.6 m, orange beams, pallets of cases on 3 levels (front +z)
  const G = new THREE.Group(), r = mulberry(seed), bw = 2.7, dep = 1.1, H = 4.6, x0 = -bays * bw / 2;
  const up = [], beams = [], loads = [];
  for (let i = 0; i <= bays; i++) for (const z of [-dep / 2, dep / 2]) { const u = box(.09, H, .09, x0 + i * bw, H / 2, z, 2.2); G.add(u); up.push(u); }
  for (let i = 0; i < bays; i++) for (const y of [1.75, 3.35]) for (const z of [-dep / 2, dep / 2]) { const b = box(bw, .14, .07, x0 + i * bw + bw / 2, y, z, 2); G.add(b); beams.push(b); }
  for (let i = 0; i < bays; i++) for (const y of [0, 1.82, 3.42]) for (const k of [0, 1]) {
    const cx = x0 + i * bw + bw * (k ? .73 : .27), P = new THREE.Group(); P.position.set(cx, y, 0);
    const pal = box(1.1, .13, 1.0, 0, .065, 0, 1.6); P.add(pal);
    const h = y > 3 ? .5 + r() * .5 : .8 + r() * .6, c = PROD[Math.floor(r() * PROD.length)];
    const ld = gridBox(1.04, h, .96, .26); ld.position.y = .13; P.add(ld); P.userData = { pal, ld, c }; G.add(P); loads.push(P);
  }
  G.userData = { up, beams, loads }; return G;
}
function demoCart() { // sample cart: steel table 0.9 m high, hot plate at the back, tray of paper cups at the front, sign on a pole (front +z)
  const G = new THREE.Group();
  const top = box(1.2, .04, .62, 0, .9, 0, 2.4); G.add(top);
  const legs = [[-.56, -.27], [.56, -.27], [-.56, .27], [.56, .27]].map(([x, z]) => { const l = box(.04, .88, .04, x, .44, z, 1.6); G.add(l); return l; });
  const shelf = box(1.14, .03, .56, 0, .22, 0, 1.6); G.add(shelf);
  const oven = box(.42, .2, .34, -.3, 1.02, -.1, 2); G.add(oven);
  const tray = box(.56, .025, .32, .25, .935, .1, 1.6); G.add(tray);
  const cups = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const c = obj(new THREE.CylinderGeometry(.03, .022, .05, 12).translate(0, .025, 0), 1.3, 30); c.position.set(.25 - .195 + i * .13, .95, .1 - .1 + j * .1); G.add(c); cups.push(c); }
  const pole = box(.03, .7, .03, .5, 1.25, -.25, 1.6); G.add(pole);
  const sign = box(.46, .3, .03, .5, 1.72, -.25, 2.2); G.add(sign);
  G.userData = { top, legs, shelf, oven, tray, cups, pole, sign }; return G;
}
function cup() { return obj(new THREE.CylinderGeometry(.03, .022, .05, 12).translate(0, .025, 0), 1.3, 30); }
function pallet() { return box(.78, .13, .78, 0, .065, 0, 1.6); }
function pizzaStack(n = 21) { // frozen pizza boxes 0.42 x 0.055 x 0.42 on a pallet
  const G = new THREE.Group(); const p = pallet(); G.add(p); const bx = [];
  for (let i = 0; i < n; i++) { const b = box(.42, .055, .42, 0, .0275, 0, 1.6); b.userData.y = .13 + i * .058; b.position.set(((i % 2) - .5) * .02, b.userData.y, 0); G.add(b); bx.push(b); }
  G.userData = { p, bx }; return G;
}
function beerStack(n = 6) { // beer cases 0.4 x 0.24 x 0.27, one column
  const G = new THREE.Group(); const p = pallet(); G.add(p); const bx = [];
  for (let i = 0; i < n; i++) { const b = gridBox(.4, .24, .27, .1); b.userData.y = .13 + i * .245; b.position.set(0, b.userData.y, 0); G.add(b); bx.push(b); }
  G.userData = { p, bx }; return G;
}
function endDisplay() { // end-of-aisle display: pyramid of cases + SALE sign on a 1.7 m pole
  const G = new THREE.Group(), bx = [];
  [[3, 0], [2, 1], [1, 2]].forEach(([n, row]) => { for (let i = 0; i < n; i++) { const b = box(.4, .4, .4, (i - (n - 1) / 2) * .42, .2 + row * .41, 0, 1.8); G.add(b); bx.push(b); } });
  const SG = new THREE.Group(); SG.position.set(.75, 0, -.1); G.add(SG);
  const pole = box(.04, 1.7, .04, 0, .85, 0, 1.6); SG.add(pole); const base = box(.3, .03, .3, 0, .015, 0, 1.4); SG.add(base);
  const sign = box(.7, .4, .03, 0, 1.75, 0, 2.4); SG.add(sign);
  G.userData = { bx, SG, sign }; return G;
}
function workbench() { // carpenter's bench 1.8 m, top at 0.9 m, pegboard with tools behind (front +z)
  const G = new THREE.Group();
  const top = box(1.8, .07, .7, 0, .9, 0, 2.4); G.add(top);
  [[-.84, -.3], [.84, -.3], [-.84, .3], [.84, .3]].forEach(([x, z]) => G.add(box(.07, .87, .07, x, .435, z, 1.8)));
  G.add(box(1.7, .03, .6, 0, .25, 0, 1.6));
  const peg = box(1.8, 1.0, .03, 0, 1.6, -.36, 2); G.add(peg);
  const tools = [box(.05, .3, .02, -.6, 1.62, -.33, 1.6), box(.18, .05, .02, -.6, 1.78, -.33, 1.6), box(.5, .14, .02, -.1, 1.7, -.33, 1.6), box(.04, .26, .02, .35, 1.6, -.33, 1.4), box(.04, .26, .02, .45, 1.6, -.33, 1.4), box(.04, .26, .02, .55, 1.6, -.33, 1.4)];
  tools.forEach(o => G.add(o));
  const vice = box(.2, .12, .16, .75, .99, .3, 1.6); G.add(vice);
  const plank = box(.9, .03, .18, -.2, .95, .1, 1.6); G.add(plank);
  G.userData = { top, peg, tools, vice, plank }; return G;
}
function woodTable() { // finished dining table 1.4 x 0.75 x 0.8
  const G = new THREE.Group(); const top = box(1.4, .05, .8, 0, .725, 0, 2.4); G.add(top);
  const legs = [[-.62, -.32], [.62, -.32], [-.62, .32], [.62, .32]].map(([x, z]) => { const l = box(.06, .7, .06, x, .35, z, 1.8); G.add(l); return l; });
  G.userData = { top, legs }; return G;
}
function sawhorse() { const G = new THREE.Group(); G.add(box(1.0, .06, .08, 0, .67, 0, 1.8)); [[-.4], [.4]].forEach(([x]) => { const a = box(.05, .7, .05, x, .35, .12, 1.4); a.rotation.x = .18; const b = box(.05, .7, .05, x, .35, -.12, 1.4); b.rotation.x = -.18; G.add(a, b); }); return G; }
function bigPhone() { // a 1.95 m phone standing on a foot (faces +z): the shop's website, empty -> full of photos, prices and a quote button
  const G = new THREE.Group(); const body = box(.95, 1.95, .08, 0, 1.12, 0, 2.8); G.add(body); G.add(box(.4, .14, .4, 0, .07, -.05, 2));
  const sc = box(.84, 1.7, .01, 0, 1.12, .045, 1.6); G.add(sc);
  const site = new THREE.Group(); G.add(site);
  const hdr = box(.84, .16, .012, 0, 1.89, .056, 1.6); site.add(hdr);
  const cards = [1.6, 1.2, .8].map(y => {
    const C = new THREE.Group(); C.position.set(0, y, .056); site.add(C);
    const fr = box(.74, .34, .012, 0, 0, 0, 1.4); const ph = box(.32, .28, .014, -.17, 0, .002, 1.2);
    const cross = L([-.33, -.14, .012, -.01, .14, .012, -.33, .14, .012, -.01, -.14, .012], 1.6, .7);
    const mini = new THREE.Group(); mini.position.set(-.17, -.08, .02); // a tiny table drawn in the photo
    const mt = box(.22, .025, .05, 0, .1, 0, 1.4), l1 = box(.02, .1, .02, -.09, .045, 0, 1.2), l2 = box(.02, .1, .02, .09, .045, 0, 1.2); mini.add(mt, l1, l2);
    const ln1 = box(.3, .03, .014, .18, .08, .002, 1.2), price = box(.26, .08, .016, .15, -.07, .004, 1.4);
    C.add(fr, ph, cross, mini, ln1, price); C.userData = { fr, ph, cross, mini, ln1, price }; return C;
  });
  const btn = box(.6, .13, .016, 0, .47, .058, 2); site.add(btn);
  G.userData = { body, sc, site, hdr, cards, btn }; return G;
}

const RACK = Array.from({ length: 4 }, (_, i) => { const o = rack(2, i + 5); scene.add(o); return o; });
const CART = Array.from({ length: 2 }, () => { const o = demoCart(); scene.add(o); return o; });
const CUP = Array.from({ length: 2 }, () => { const o = cup(); scene.add(o); return o; });
const TROL = Array.from({ length: 3 }, () => { const o = trolley(); scene.add(o); return o; });
const PIZ = [pizzaStack(3), pizzaStack(21)]; PIZ.forEach(o => scene.add(o));
const BEER = [beerStack(3), beerStack(6)]; BEER.forEach(o => scene.add(o));
const DISP = endDisplay(); scene.add(DISP);
const BENCH = workbench(); scene.add(BENCH);
const TABLE = woodTable(); scene.add(TABLE);
const HORSE = sawhorse(); scene.add(HORSE);
const BPH = bigPhone(); scene.add(BPH);
const PHS = Array.from({ length: 2 }, () => { const o = phoneR(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 9 }, () => { const p = pawn(1); scene.add(p); return p; });
// hair nets for the two sample-cart staff (PEOPLE[0], PEOPLE[8])
const NETS = [0, 8].map(i => { const n = box(8.6 * PX, 2.2 * PX, 8.6 * PX, 0, 7.4 * PX, 0, 1.6); PEOPLE[i].userData.head.add(n); return n; });
const PAL = [[0xfaf7f0, 0x2b2b33, 0xc68e64], [0x3fa7a0, 0x3b4f9a, 0xe0b48a], [0xd94f70, 0x3a3a46, 0x8d5a3b], [0xe8743b, 0x2f3a5a, 0xd8a57c], [0x6a8fd0, 0x3a3a46, 0x8d5a3b], [0xf2c14e, 0x3b4f9a, 0xe0b48a], [0x8d6e4a, 0x3a3a46, 0x8d5a3b], [0x5f8a00, 0x2f3a5a, 0xc68e64], [0xfaf7f0, 0x2b2b33, 0x8d5a3b]];
if (COLOR) {
  PEOPLE.forEach((P, i) => { const [shirt, pants, skin] = PAL[i % PAL.length]; paint(P.userData.I.children[0], shirt); paint(P.userData.head, skin); paint(P.userData.L, pants); paint(P.userData.R, pants); paint(P.userData.AL, shirt); paint(P.userData.AR, shirt); });
  NETS.forEach(n => paint(n, 0xffffff));
  RACK.forEach(R => { R.userData.up.forEach(u => paint(u, 0x3b5fa0)); R.userData.beams.forEach(b => paint(b, 0xe8743b)); R.userData.loads.forEach(P => { paint(P.userData.pal, 0xc8a06a); paint(P.userData.ld, P.userData.c); }); });
  CART.forEach(C => { const U = C.userData; paint(C, 0xc9ced4); paint(U.oven, 0x3a3a46); paint(U.tray, 0x2b2b33); U.cups.forEach(c => paint(c, 0xffffff)); paint(U.sign, 0xd94f70); paint(U.pole, 0x8d8d95); });
  CUP.forEach(c => paint(c, 0xffffff));
  TROL.forEach(T => { paint(T, 0xb9c0c8); paint(T.userData.handle, 0xd94f70); T.userData.wheels.forEach(w => paint(w, 0x2b2b2b)); T.userData.items.forEach(it => paint(it, it.userData.col)); });
  PIZ.forEach(S => { paint(S.userData.p, 0xc8a06a); S.userData.bx.forEach((b, i) => paint(b, i % 2 ? 0xd94f70 : 0xe8743b)); });
  BEER.forEach(S => { paint(S.userData.p, 0xc8a06a); S.userData.bx.forEach(b => paint(b, 0xf2c14e)); });
  DISP.userData.bx.forEach((b, i) => paint(b, PROD[i % 5])); paint(DISP.userData.SG, 0x8d8d95); paint(DISP.userData.sign, 0xf2c14e);
  paint(BENCH, 0xc8945a); paint(BENCH.userData.peg, 0xe6d8bf); BENCH.userData.tools.forEach(o => paint(o, 0x55555f)); paint(BENCH.userData.vice, 0x3b5fa0); paint(BENCH.userData.plank, 0xe0b48a);
  paint(TABLE, 0xa8703f); paint(HORSE, 0xd8b47c);
  const U = BPH.userData; paint(BPH, 0x2b2b2b); paint(U.sc, 0xffffff); paint(U.hdr, 0x8d6e4a);
  PHS.forEach(p => paint(p, 0x2b2b2b));
}
const setCol = (G, hex) => { if (COLOR) paint(G, hex); };
function siteState(full) { // empty site (grey boxes, crosses, CALL US) or full (wood photos with tables, lime prices, quote button)
  const U = BPH.userData;
  U.cards.forEach(C => { const c = C.userData; setCol(c.fr, 0xf2eee6); setCol(c.ph, full ? 0xe9d7b8 : 0xd0ccc4); c.cross.visible = !full; c.mini.visible = !!full; setCol(c.mini, 0xa8703f); setCol(c.ln1, 0xb9c0c8); c.price.visible = !!full; setCol(c.price, 0xd6f25a); });
  setCol(U.btn, full ? 0xd6f25a : 0xb9c0c8);
}

// ------------------------------------------------------------------ beats
const B = {
  free: at('free sample'), notfree: at("isn't really"),
  company: at('The company'), costco: at("Costco's"), nums: at('shared the numbers'),
  taste: at('After a free'), pizza: at('frozen pizza'), jump: at('jumped'), p600: at('600%'),
  beer: at('Beer samples'), p71: at('71%'),
  uni: at('A university'), weeks: at('lasts for weeks'), disp: at('Shelf displays'), two: at('after two'),
  trust: at('Once we taste'), trust2: at('we trust it'),
  ask: at('Can I see'), sorry: at('Sorry, no'), visit: at('visit the workshop'), onl: at('Online, nobody'), cant: at("If they can't"), leave: at('they leave'),
  mb: at('Moodbod builds'), give: at('give a free'), photos: at('real photos'), prices: at('prices,'), quote: at('a quote'), tap: at('one tap'), send: at('Send this'), lap: at('full lap'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() {
  [...RACK, ...CART, ...CUP, ...TROL, ...PIZ, ...BEER, DISP, BENCH, TABLE, HORSE, BPH, ...PHS, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); o.rotation.set(0, 0, 0); });
  PEOPLE.forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); });
  TROL.forEach(T => T.userData.items.forEach(it => { it.visible = false; }));
  [...PIZ, ...BEER].forEach(S => S.userData.bx.forEach(b => { b.visible = true; b.scale.setScalar(1); b.position.y = b.userData.y; }));
  DISP.userData.bx.forEach(b => { b.visible = true; b.scale.setScalar(1); }); DISP.userData.SG.rotation.set(0, 0, 0);
  CART.forEach(C => C.userData.cups.forEach(c => { c.visible = true; }));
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
function pusher(P, T, x, z, ry, ph, amt) {
  place(P, x, 0, z, ry); look(P, 1, 1, 0); walkPose(P, ph, amt);
  P.userData.AL.rotation.x = -1.05; P.userData.AR.rotation.x = -1.05; P.userData.AL.rotation.z = .12; P.userData.AR.rotation.z = -.12;
  place(T, x + Math.sin(ry) * .78, 0, z + Math.cos(ry) * .78, ry); look(T, 1, 1, 0);
}
// staff member behind a cart (cart faces +z, staff at -z side facing +z), offering arm moves
function staff(P, C, t) { place(P, C.position.x - .1, 0, C.position.z - .55, C.rotation.y); P.userData.AR.rotation.x = -.9 - .15 * Math.sin(t * 2.4); P.userData.AL.rotation.x = -.5; }
// a shopper takes a cup from the tray: k = 0..1 (reach), m = 0..1 (to mouth)
function takeCup(P, C, cupO, k, m) {
  const reach = Math.min(k * 2, 1), back_ = clamp(k * 2 - 1);
  P.userData.AR.rotation.x = -1.2 * reach * (1 - back_) + (-1.2 - .45 * m) * back_; P.userData.AR.rotation.z = -.4 * m;
  C.userData.cups[0].visible = back_ <= 0;
  if (back_ > 0) { cupO.visible = true; const a = handPos(P); cupO.position.set(a.x, a.y - .02, a.z); cupO.rotation.set(0, 0, 0); look(cupO, 1, 1, 0); }
  else cupO.visible = false;
}

function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // warehouse aisle between pallet racks; a sample cart; a shopper with a trolley takes a free cup
    const u = seg(t, 0, SC[1]);
    place(RACK[0], -2.3, 0, -1.5, R90); place(RACK[1], 2.3, 0, -1.5, -R90);
    place(CART[0], 0, 0, -.3, 0); look(CART[0], 1, 1, 0); staff(PEOPLE[0], CART[0], t);
    const P = PEOPLE[1], zz = lerp(.75, .42, eo(seg(t, 0, 1.0))); place(P, .55, 0, zz, Math.PI + .35); look(P, 1, 1, 0); walkPose(P, t * 4, .4 * (1 - ss(seg(t, .3, 1.0))));
    place(TROL[0], 1.0, 0, .85, Math.PI + .2); look(TROL[0], 1, 1, 0); TROL[0].userData.fill(3, -1, t);
    const k = seg(t, B.free - .1, B.free + .9), m = ss(seg(t, B.notfree - .4, B.notfree + .2));
    P.userData.AL.rotation.x = -1.05; takeCup(P, CART[0], CUP[0], k, m);
    setCam(.25, 1.05, .1, lerp(-22, -12, eio(u)), lerp(12, 9, u), lerp(7.4, 6.6, eio(u)), 40);
    const [sx, sy] = projObj(CART[0], 1.72); drawTags.push(printAt(CART[0], new THREE.Vector3(.5, 1.69, -.23), 'FREE', 30, 1, 0, 'Jost', '#fff'));
    glows.push(() => halo(sx, sy, 140, .35 * ss(seg(t, B.free, B.free + .3)), true));
    drawTags.push(() => headline(['That free sample', 'you grabbed?', "It isn't really free."], 330, 64, ['free sample', null, 'really free.'], [1, 1, ss(seg(t, B.notfree - .25, B.notfree + .1))]));
  }

  if (S === 1) { // high wide: the warehouse floor, a queue at the sample cart
    const u = seg(t, SC[1], SC[2]);
    place(RACK[0], -3.2, 0, -1.2, R90); place(RACK[1], 3.2, 0, -1.2, -R90); place(RACK[2], 0, 0, -4.0, 0);
    place(CART[0], 0, 0, -1.4, 0); look(CART[0], 1, 1, 0); staff(PEOPLE[0], CART[0], t);
    [[0, -.55, 3.1], [.1, .3, 3.0], [-.1, 1.1, 3.2], [.15, 1.9, 3.1]].forEach(([x, z, ry], i) => {
      const P = PEOPLE[i + 1]; const kk = sp(seg(t, SC[1] + .1 + i * .15, SC[1] + .6 + i * .15)); place(P, x, 0, z, ry); P.scale.setScalar(Math.max(.001, kk)); walkPose(P, t * 3 + i, .15);
    });
    pusher(PEOPLE[5], TROL[0], -1.5, lerp(1.6, .6, u), Math.PI, t * 4, .5); TROL[0].userData.fill(4, -1, t);
    pusher(PEOPLE[6], TROL[1], 1.6, lerp(-.6, .4, u), 0, t * 4 + 1, .5); TROL[1].userData.fill(2, -1, t);
    setCam(0, .6, -.2, lerp(12, 4, eio(u)), lerp(36, 42, u), lerp(11.4, 10.4, eio(u)), 40);
    const [cx, cy] = projObj(CART[0], 1.1);
    drawTags.push(() => tag(CX, 560, ['THE SAMPLE', 'STATIONS'], { a: ss(seg(t, B.costco - .2, B.costco + .15)), px: 70, inv: true, anchor: [cx, cy] }));
    drawTags.push(() => srcNote(t, ss(seg(t, B.company, B.company + .4)), 'INTERACTIONS · VIA THE ATLANTIC, 2014'));
  }

  if (S === 2) { // two pallets of frozen pizza: no sample vs after a taste (7x), then beer cases (1.71x)
    const u = seg(t, SC[2], SC[3]);
    const toBeer = ss(seg(t, B.beer - .3, B.beer + .2));
    const pz = 1 - toBeer, br = toBeer;
    place(PIZ[0], -.52, 0, 0); place(PIZ[1], .52, 0, 0); place(BEER[0], -.52, 0, 0); place(BEER[1], .52, 0, 0);
    PIZ.forEach(S2 => { S2.scale.set(1, Math.max(.001, pz), 1); S2.visible = pz > .01; });
    BEER.forEach(S2 => { S2.scale.set(1, Math.max(.001, br), 1); S2.visible = br > .01; });
    PIZ[1].userData.bx.forEach((b, i) => { if (i < 3) return; const kk = sp(seg(t, B.jump - .2 + (i - 3) * .05, B.jump + .25 + (i - 3) * .05)); b.visible = kk > .001; b.position.y = b.userData.y + (1 - Math.min(kk, 1)) * .5; });
    BEER[1].userData.bx.forEach((b, i) => { if (i < 3) return; const kk = sp(seg(t, B.p71 - .5 + (i - 3) * .12, B.p71 - .1 + (i - 3) * .12)); b.visible = kk > .001; b.position.y = b.userData.y + (1 - Math.min(kk, 1)) * .5; });
    place(CART[1], .1, 0, -1.7, 0); look(CART[1], 1, 1, 0); staff(PEOPLE[8], CART[1], t);
    const P = PEOPLE[3]; place(P, -1.65, 0, -.2, .5); look(P, 1, 1, 0);
    setCam(.06, .85, 0, lerp(-6, 6, eio(u)), lerp(10, 14, u), lerp(6.0, 5.5, eio(u)), 40);
    const [lx] = proj(-.52, 0, 0), [rx] = proj(.52, 0, 0);
    const lb = 1 - ss(seg(t, B.p600 - .2, B.p600));
    drawTags.push(() => tag(lx, 1290, ['NO SAMPLE'], { a: ss(seg(t, SC[2] + .1, SC[2] + .4)) * (pz * .6 + .4 * (1 - pz) + 0) * 1, px: 34 }));
    drawTags.push(() => tag(rx, 1290, ['AFTER A TASTE'], { a: ss(seg(t, SC[2] + .2, SC[2] + .5)), px: 34 }));
    const [tx, ty] = projObj(PIZ[1], 1.35), [bx2, by2] = projObj(BEER[1], 1.6);
    if (pz > .5) drawTags.push(() => burst(tx, ty, t, B.p600 + .05)); glows.push(() => halo(tx, ty, 140, .5 * ss(seg(t, B.p600, B.p600 + .3)) * pz, true));
    drawTags.push(() => tag(CX, 560, ['+600%'], { a: ss(seg(t, B.p600 - .1, B.p600 + .2)) * pz, px: 110, inv: true, sub: 'FROZEN PIZZA' }));
    drawTags.push(() => burst(bx2, by2, t, B.p71 + .05));
    drawTags.push(() => tag(CX, 560, ['+71%'], { a: ss(seg(t, B.p71 - .1, B.p71 + .2)), px: 110, inv: true, sub: 'BEER' }));
    drawTags.push(() => tag(CX, 560, ['BEER'], { a: ss(seg(t, B.beer - .1, B.beer + .2)) * (1 - ss(seg(t, B.p71 - .2, B.p71 - .1))), px: 60, inv: false, sub: 'THEN' }));
  }

  if (S === 3) { // end-of-aisle display vs sample cart over the weeks; then a shopper tastes, trusts, buys
    const u = seg(t, SC[3], SC[4]);
    place(DISP, -.95, 0, -.2, .25); look(DISP, 1, 1, 0);
    place(CART[0], .95, 0, -.4, -.2); look(CART[0], 1, 1, 0); staff(PEOPLE[0], CART[0], t);
    const wk = clamp((t - B.weeks) / (B.trust - .3 - B.weeks)) * 6; // 0..6 weeks across the line
    const fade = ss(clamp((wk - 1.6) / .8));
    DISP.userData.SG.rotation.z = -1.35 * sp(clamp((wk - 1.8) / .7)); DISP.userData.SG.position.x = .75;
    DISP.userData.bx.forEach((b, i) => { b.scale.setScalar(Math.max(.001, 1 - ss(clamp((wk - 1.8 - (5 - i) * .08) / .5)))); });
    // people at the display wander off after week 2; the cart queue stays
    [[-1.8, .35, 2.0], [-1.65, -.55, 1.4]].forEach(([x, z, ry], i) => { const P = PEOPLE[4 + i]; const lv = fade; place(P, x - lv * 1.4 * (i ? -1 : 1) * .6, 0, z + lv * 1.2, ry - lv * 3.0); look(P, 1, 1, 0); P.scale.setScalar(Math.max(.001, 1 - ss(clamp(lv * 1.4 - .4)))); walkPose(P, t * 5, .5 * Math.min(1, lv * 4)); });
    const T = PEOPLE[1], tr = seg(t, B.trust - .2, B.trust + .6);
    place(T, .9, 0, .45, Math.PI); look(T, 1, 1, 0);
    const kk = seg(t, B.trust - .3, B.trust + .4), m = ss(seg(t, B.trust + .1, B.trust + .5)) * (1 - ss(seg(t, B.trust2 + .2, B.trust2 + .5)));
    takeCup(T, CART[0], CUP[0], t > B.trust - .3 ? Math.max(kk, .001) : 0, m);
    
    place(TROL[0], .25, 0, .55, Math.PI * .5); look(TROL[0], 1, 1, 0); TROL[0].userData.fill(2 + (t > B.trust2 + .2 ? 1 : 0) + (t > B.trust2 + .5 ? 1 : 0), -1, t);
    const push = eio(seg(t, B.trust - .4, B.trust + .6));
    setCam(lerp(0, .7, push), lerp(.9, 1.0, push), lerp(0, .1, push), lerp(-4, 8, eio(u)), lerp(16, 12, push), lerp(10.6, 8.2, push), 40);
    drawTags.push(() => { // week tiles
      const n = 6, tw = 84, gap = 12, x0 = CX - (n * tw + (n - 1) * gap) / 2, y = 330, a0 = ss(seg(t, B.weeks - .3, B.weeks)) * (1 - ss(seg(t, B.trust - .3, B.trust)));
      for (let i = 0; i < n; i++) { const kk2 = ss(clamp(wk - i)); if (a0 <= 0) continue; g.save(); g.globalAlpha = a0 * (.35 + .65 * kk2); const on = kk2 > .5; g.fillStyle = on ? (i < 2 ? CSS.lime : CSS.bg) : CSS.bg; g.strokeStyle = CSS.ink; g.lineWidth = 2; g.fillRect(x0 + i * (tw + gap), y, tw, tw); g.strokeRect(x0 + i * (tw + gap) + 1, y + 1, tw - 2, tw - 2); g.fillStyle = CSS.ink; g.font = '600 22px Jost'; g.textAlign = 'center'; g.fillText('WEEK', x0 + i * (tw + gap) + tw / 2, y + 30); g.font = '38px Serif'; g.fillText(String(i + 1), x0 + i * (tw + gap) + tw / 2, y + 70); g.restore(); }
    });
    const [dx, dy] = projObj(DISP, 1.3), [cx, cy] = projObj(CART[0], 1.3);
    const tg = ss(seg(t, B.weeks, B.weeks + .3)) * (1 - ss(seg(t, B.trust - .3, B.trust)));
    drawTags.push(() => tag(dx, 610, ['DISPLAY'], { a: tg, px: 40, sub: fade > .5 ? 'FADES AFTER 2' : 'WEEKS 1-2' }));
    drawTags.push(() => tag(cx, 610, ['SAMPLES'], { a: tg, px: 40, inv: true, sub: 'STILL WORKING' }));
    drawTags.push(() => srcNote(t, ss(seg(t, B.uni, B.uni + .4)) * (1 - ss(seg(t, B.trust - .3, B.trust))), 'BYU · JOURNAL OF RETAILING, 2017'));
    const [hx, hy] = projObj(TROL[0], 1.1);
    drawTags.push(() => burst(hx, hy, t, B.trust2 + .2));
    drawTags.push(() => tag(CX, 470, ['TASTE IT,', 'TRUST IT.'], { a: ss(seg(t, B.trust2 - .1, B.trust2 + .2)), px: 72, inv: true }));
  }

  if (S === 4) { // a carpenter's workshop: he's on the phone; her giant phone shows his site with no photos; she leaves
    const u = seg(t, SC[4], SC[5]);
    place(BENCH, .55, 0, -1.3, 0); look(BENCH, 1, 1, 0); place(TABLE, 1.2, 0, .1, -.3); look(TABLE, 1, 1, 0); place(HORSE, -.1, 0, .2, .5); look(HORSE, 1, 1, 0);
    const O = PEOPLE[6]; place(O, .2, 0, -.55, .35); look(O, 1, 1, 0); oneHandPhone(O, PHS[1], 0);
    const shrug = ss(seg(t, B.sorry, B.sorry + .3)) * (1 - ss(seg(t, B.onl, B.onl + .4))); O.userData.AL.rotation.z = -.5 * shrug; O.userData.head.rotation.z = .12 * shrug;
    place(BPH, -1.7, 0, -.6, .45); look(BPH, 1, 1, 0); siteState(false);
    const lv = eio(seg(t, B.cant, B.leave + .7));
    const C = PEOPLE[2]; place(C, lerp(-.95, -2.6, lv), 0, lerp(.45, 1.3, lv), lerp(-.6, -2.0, ss(seg(t, B.cant - .1, B.cant + .3)))); look(C, 1, 1, 0);
    if (lv > 0) walkPose(C, t * 6, .6 * (lv < 1 ? 1 : 0)); else oneHandPhone(C, PHS[0], 0);
    BPH.userData.site.scale.y = 1; BPH.userData.site.visible = true;
    const close_ = ss(seg(t, B.leave - .1, B.leave + .3)); BPH.userData.site.scale.set(1, Math.max(.001, 1 - close_), 1); BPH.userData.site.position.y = 1.12 * close_;
    setCam(-.4, 1.2, -.3, lerp(8, -4, eio(u)), lerp(11, 8, u), lerp(8.0, 7.2, eio(u)), 40);
    const [px2, py2] = projObj(BPH, 1.12);
    const na = ss(seg(t, B.sorry - .2, B.sorry + .2)) * (1 - close_);
    drawTags.push(() => tag(px2, py2 - 250, ['NO PHOTOS'], { a: na, px: 40 }));
    drawTags.push(printAt(BPH, new THREE.Vector3(0, .445, .07), 'CALL US', 26, (1 - close_), 0, 'Jost'));
    drawTags.push(() => tag(CX, 470, ['ONLINE, NOBODY', 'CAN TASTE FIRST'], { a: ss(seg(t, B.onl - .1, B.onl + .2)), px: 56, inv: true }));
  }

  if (S === 5) { // the giant phone: the same workshop site, now a free sample: photos of tables, prices, a quote button; she taps, his phone lights
    const u = seg(t, SC[5], DUR);
    setCam(-.3, 1.7, -.6, lerp(-8, 4, eio(u)), lerp(5, 8, u), lerp(8.2, 7.6, eio(u)), 40);
    place(BPH, -.45, 0, -.9, .15); look(BPH, 1, 1, 0); siteState(true); const U = BPH.userData;
    U.cards.forEach((c, i) => { const kk = sp(seg(t, B.photos - .2 + i * .14, B.photos + .25 + i * .14)); c.userData.mini.scale.setScalar(Math.max(.001, kk)); c.userData.ph.scale.set(1, 1, 1); c.userData.price.scale.setScalar(Math.max(.001, sp(seg(t, B.prices - .1 + i * .1, B.prices + .3 + i * .1)))); });
    const bk = sp(seg(t, B.quote - .1, B.quote + .3)); U.btn.scale.set(Math.max(.001, bk), 1, 1);
    const tapK = ss(seg(t, B.tap - .3, B.tap)) * (1 - ss(seg(t, B.tap + .1, B.tap + .4)));
    const C = PEOPLE[2]; place(C, .45, 0, -.15, -2.0); look(C, 1, 1, 0); C.userData.AR.rotation.x = -1.15 * Math.max(tapK, .3);
    const O = PEOPLE[6]; place(O, -1.4, 0, -.6, .6); look(O, 1, 1, 0); oneHandPhone(O, PHS[1], ss(seg(t, B.tap + .1, B.tap + .4)));
    const [px, py] = projObj(PHS[1], 0); glows.push(() => halo(px, py, 130, .7 * ss(seg(t, B.tap + .1, B.tap + .4)), true));
    drawTags.push(printAt(BPH, new THREE.Vector3(0, .445, .07), 'GET A QUOTE', 24, ss(seg(t, B.quote, B.quote + .3)), 0, 'Jost'));
    U.cards.forEach((c, i) => drawTags.push(printAt(c, new THREE.Vector3(.15, -.088, .03), ['N$4,800', 'N$2,900', 'N$1,200'][i], 19, ss(seg(t, B.prices + .1 + i * .1, B.prices + .4 + i * .1)), 0, 'Jost')));
    const [bx, by] = projObj(U.btn, .47); drawTags.push(() => burst(bx, by, t, B.tap));
    const sw = ss(seg(t, B.send - .25, B.send)), A1 = 1 - sw;
    drawTags.push(() => { g.save(); g.globalAlpha = ss(seg(t, B.mb - .1, B.mb + .2)) * A1; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 30px Jost'; g.letterSpacing = '5px'; g.fillText('MOODBOD BUILDS', CX, 340); g.restore(); });
    drawTags.push(() => headline(['websites that give', 'a free sample.'], 410, 60, [null, 'a free sample.'], [ss(seg(t, B.mb + .2, B.mb + .5)) * A1, ss(seg(t, B.give - .1, B.give + .2)) * A1]));
    drawTags.push(() => headline(['Send this to the friend', 'who does a full lap', 'of the samples.'], 360, 58, [null, null, 'of the samples.'], [sw, sw, ss(seg(t, B.lap, B.lap + .3))]));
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
