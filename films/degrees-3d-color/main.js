// Two Degrees (COLOUR experiment): November 2026 first month >2°C above pre-industrial (Copernicus via AP, 2 Dec 2026). Minecraft people, Roblox props.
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



// ------------------------------------------------------------------ objects (metres; people are Minecraft-proportion pawns; Roblox-style oversized props)
const R90 = Math.PI / 2; const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function ringXY(r, n = 28, cx = 0, cy = 0, z = 0, a0 = 0, a1 = Math.PI * 2) { const p = []; for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z, cx + Math.cos(b) * r, cy + Math.sin(b) * r, z); } return p; }
function L(p, w = 1.6, o = .9) { const l = segs(p, w, o); l.userData.base = o; return l; }
function handPos(P, side = 'AR') { P.updateWorldMatrix(true, true); return P.userData[side].localToWorld(new THREE.Vector3(0, -11 * PX, 0)); }
// oversized (Roblox) thermometer, 3.2 m: glass tube, bulb, tick marks every 0.5 degree; mercury height set by setTemp
const TH0 = .55, TH_PER = .9; // mercury y at 0 degrees, metres per degree
function thermo() {
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(.7, 3.2, .08).translate(0, 1.6, -.2), 2.4)); // backing board
  const tubeG = obj(new THREE.CylinderGeometry(.13, .13, 2.6, 6, 1, false).translate(0, 1.6, 0), 2.2, 20); G.add(tubeG);
  tubeG.children[0].material.transparent = true; tubeG.children[0].material.opacity = .22; tubeG.children[0].material.depthWrite = false; tubeG.children[0].renderOrder = 2; // see-through glass so the mercury shows
  G.add(obj(new THREE.IcosahedronGeometry(.26, 0).translate(0, .34, 0), 2.2, 10));
  const p = []; for (let k = 0; k <= 5; k++) { const y = TH0 + k * .5 * TH_PER, wd = k % 2 ? .12 : .22; p.push(-.16, y, .02, -.16 - wd, y, .02); }
  G.add(L(p, 2, 1));
  const M = obj(new THREE.BoxGeometry(.11, 1, .11).translate(0, .5, 0), 2.4, 20); M.position.y = .3; G.add(M); G.userData.M = M;
  const bulb = obj(new THREE.IcosahedronGeometry(.17, 0).translate(0, .34, 0), 2.2, 10); G.add(bulb); G.userData.bulb = bulb;
  return G;
}
function setTemp(T, deg) { T.userData.M.scale.y = Math.max(.001, TH0 - .3 + deg * TH_PER); }
function tickY(deg) { return TH0 + deg * TH_PER; }
// an old brick factory (the "before the factories" baseline): hall with a sawtooth roof and two tall chimneys
function factory() {
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(4, 2.6, 2.4).translate(0, 1.3, 0), 2.4));
  for (let k = 0; k < 4; k++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1, 0); sh.lineTo(1, .7); sh.lineTo(0, 0); G.add(obj(new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: false }).translate(-2 + k, 2.6, -1.2), 2, 20)); }
  [-1.2, .9].forEach(x => G.add(obj(new THREE.CylinderGeometry(.22, .3, 5.2, 14).translate(x, 2.6, -.6), 2.2, 20)));
  const p = []; for (let k = 0; k < 6; k++) { const x = -1.7 + k * .65; p.push(x, .9, 1.21, x + .4, .9, 1.21, x + .4, .9, 1.21, x + .4, 1.6, 1.21, x + .4, 1.6, 1.21, x, 1.6, 1.21, x, 1.6, 1.21, x, .9, 1.21); }
  G.add(L(p, 1.4, .7)); return G;
}
function smoke() { const G = new THREE.Group(); G.add(L(ringXY(.35, 22), 1.6, .7)); return G; }
// the warming hill: a ramp whose corners are the milestones 1990 (1 deg), 2016 (1.5), 2026 (2). x = years, y = degrees
const HX = yr => -3.4 + (yr - 1990) * .14, HY = d => d * 1.5;
function hill() {
  const sh = new THREE.Shape(); sh.moveTo(HX(1990), 0); sh.lineTo(HX(1990), HY(1)); sh.lineTo(HX(2016), HY(1.5)); sh.lineTo(HX(2026), HY(2)); sh.lineTo(HX(2026), 0); sh.lineTo(HX(1990), 0);
  const G = obj(new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }).translate(0, 0, -.6), 2.6, 20);
  const p = []; [1990, 2016, 2026].forEach(y => p.push(HX(y), 0, .61, HX(y), HY(y === 1990 ? 1 : y === 2016 ? 1.5 : 2), .61)); G.add(L(p, 1.4, .5)); return G;
}
function hillTop(u) { // point on the ridge, u 0..1 over 1990..2026 (time-proportional)
  const yr = 1990 + 36 * u, d = yr <= 2016 ? 1 + .5 * (yr - 1990) / 26 : 1.5 + .5 * (yr - 2016) / 10; return [HX(yr), HY(d), yr];
}
function floe(w, d, s) { const sh = new THREE.Shape(); const n = 7; for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, r = .5 + hash(s * 7 + k) * .5; const x = Math.cos(a) * w * r, z = Math.sin(a) * d * r; k ? sh.lineTo(x, z) : sh.moveTo(x, z); } return obj(new THREE.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: false }).rotateX(R90).translate(0, .35, 0), 2.2, 20); }
function bigHouse() { // 5 m wide two-storey-ish house: 2.7 m walls, gable roof ridge up, 2 m door, windows
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(5, 2.7, 4).translate(0, 1.35, 0), 2.4));
  const sh = new THREE.Shape(); sh.moveTo(-2.75, 0); sh.lineTo(2.75, 0); sh.lineTo(0, 1.7); sh.lineTo(-2.75, 0);
  G.add(obj(new THREE.ExtrudeGeometry(sh, { depth: 4.4, bevelEnabled: false }).translate(0, 2.7, -2.2), 2.4, 20));
  G.add(obj(new THREE.BoxGeometry(.95, 2.0, .05).translate(-.9, 1.0, 2.0), 2));
  [[.9, 1.5], [2.0, 1.5]].forEach(([x, y]) => G.add(obj(new THREE.BoxGeometry(.8, .9, .05).translate(x, y, 2.0), 1.8)));
  return G;
}
function shovel() { // oversized (Roblox) snow shovel, 2.3 m
  const G = new THREE.Group(); G.add(obj(new THREE.CylinderGeometry(.04, .04, 1.9, 8).translate(0, 1.25, 0), 2, 20));
  G.add(obj(new THREE.BoxGeometry(.36, .06, .06).translate(0, 2.2, 0), 2)); G.add(obj(new THREE.BoxGeometry(.9, .55, .06).translate(0, .28, .02), 2.4)); return G;
}
function snowGhost() { // where 20 cm of snow should be: a dashed slab on the lawn
  const p = [], w = 7, d = 3, h = .2, n = 40;
  const dash = (a, b) => { for (let k = 0; k < n; k += 2) { const s0 = k / n, s1 = (k + 1) / n; p.push(a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0, a[2] + (b[2] - a[2]) * s0, a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1, a[2] + (b[2] - a[2]) * s1); } };
  const c = [[-w / 2, h, 0], [w / 2, h, 0], [w / 2, h, d], [-w / 2, h, d]]; for (let k = 0; k < 4; k++) dash(c[k], c[(k + 1) % 4]);
  [[-w / 2, 0, d], [w / 2, 0, d]].forEach(q => dash(q, [q[0], h, q[2]])); dash([-w / 2, 0, d], [w / 2, 0, d]);
  return L(p, 2, .9);
}
function coatRack() { // 1.8 m stand with a puffer coat hanging on it
  const G = new THREE.Group(); G.add(obj(new THREE.CylinderGeometry(.03, .03, 1.8, 8).translate(0, .9, 0), 2, 20)); G.add(obj(new THREE.CylinderGeometry(.28, .28, .03, 18).translate(0, .015, 0), 2, 20));
  const coat = new THREE.Group(); coat.position.set(0, 1.72, .12); G.add(coat);
  for (let k = 0; k < 5; k++) coat.add(obj(new THREE.BoxGeometry(.6 - k * .01, .19, .3).translate(0, -.12 - k * .19, 0), 2.2));
  [-1, 1].forEach(s => coat.add(obj(new THREE.BoxGeometry(.16, .75, .2).translate(s * .39, -.48, 0).rotateZ(s * .08), 2)));
  coat.add(obj(new THREE.BoxGeometry(.3, .14, .26).translate(0, .0, 0), 1.8)); G.userData.coat = coat; return G;
}

const TH = thermo(); scene.add(TH);
const FAC = factory(); scene.add(FAC);
const SMK = Array.from({ length: 8 }, () => { const o = smoke(); scene.add(o); return o; });
const HILL = hill(); scene.add(HILL);
const FLOES = Array.from({ length: 9 }, (_, i) => { const o = floe(1 + hash(i) * .8, .8 + hash(i + 9) * .6, i); scene.add(o); return o; });
const HOUSE = bigHouse(); scene.add(HOUSE);
const SHOV = shovel(); scene.add(SHOV);
const GHOST = snowGhost(); scene.add(GHOST);
const SNOW = new THREE.Mesh(new THREE.BoxGeometry(7, .2, 3).translate(0, .1, 1.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); scene.add(SNOW); // the missing 20 cm, ghosted
const RACK = coatRack(); scene.add(RACK);
const PEOPLE = Array.from({ length: 2 }, () => { const p = pawn(1); scene.add(p); return p; });
const LAWN = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-R90), new THREE.MeshLambertMaterial({ color: 0x7d8a4c })); LAWN.position.y = -.005; scene.add(LAWN); LAWN.visible = false;
if (COLOR) {
  [[0x3fa7a0, 0x3b4f9a, 0xe0b48a], [0xe8743b, 0x2f3a5a, 0x8d5a3b]].forEach(([shirt, pants, skin], i) => { const P = PEOPLE[i]; paint(P.userData.I.children[0], shirt); paint(P.userData.head, skin); paint(P.userData.L, pants); paint(P.userData.R, pants); paint(P.userData.AL, shirt); paint(P.userData.AR, shirt); });
  paint(TH, 0xf1ede4); paint(TH.children[1], 0xbfe3f0); paint(TH.userData.M, 0xe53935); paint(TH.userData.bulb, 0xe53935); paint(TH.children[2], 0xe53935);
  paint(FAC, 0xa4553a); paint(HILL, 0xe07b39); FLOES.forEach(F => paint(F, 0xeaf6fb));
  paint(HOUSE, 0xd8c3a5); paint(HOUSE.children[1], 0x8c3b2e); paint(HOUSE.children[2], 0x6b4226); paint(HOUSE.children[3], 0x9fd3e8); paint(HOUSE.children[4], 0x9fd3e8);
  paint(SHOV, 0x9c6b3c); paint(SHOV.children[2], 0x2f6fde); paint(RACK, 0x6b4a2e); paint(RACK.userData.coat, 0xc8e64a);
}

// ------------------------------------------------------------------ beats
const B = {
  last: at('Last month'), y2034: at('2034'),
  two: at('2 degrees.'), nov: at('November ran'), fac: at('before the factories'), first: at('The first month ever'),
  y1990: at('The first 1°'), y26: at('It took 26'), r15: at('reach 1.5'), y10: at('Then only 10'), r2: at('reach 2.'),
  arc: at('Parts of the Arctic'), a1216: at('12 to 16'),
  weird: at('Is it just me'), notyou: at("It's not just"), mpls: at('In Minneapolis'), nosnow: at('still no snow'), usual: at('Usually'), cm20: at('20 cm'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [TH, FAC, ...SMK, HILL, ...FLOES, HOUSE, SHOV, GHOST, SNOW, RACK, ...PEOPLE, DOT, LAWN].forEach(o => { o.visible = false; o.scale.setScalar(1); }); PEOPLE.forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); }); }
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
function lookUp(P, k = 1) { P.userData.head.rotation.x = -.45 * k; }
function fanSelf(P, t, k) { // hand waving at the face: it's hot
  P.userData.AR.rotation.x = -2.2 * k; P.userData.AR.rotation.z = -.35 * k + Math.sin(t * 14) * .25 * k;
}

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a person under a giant thermometer; the mercury climbs to the top mark; 2034 lands in lime
    const u = seg(t, 0, SC[1]);
    setCam(.2, 2.25, 0, lerp(-18, 4, eio(u)), lerp(4, 7, u), lerp(10.2, 9.4, eio(u)), 40);
    place(TH, .8, 0, 0, -.15); look(TH, 1, 1, 0);
    const lv = lerp(1.2, 2.05, eio(seg(t, .2, B.y2034 + .3))); setTemp(TH, lv); look(TH.userData.M, 1, 1.4, 1); look(TH.userData.bulb, 1, 1.2, 1);
    const P = PEOPLE[0]; place(P, -.55, 0, .45, .45); look(P, 1, 1, 0); lookUp(P, ss(seg(t, .3, 1.2))); fanSelf(P, t, ss(seg(t, B.y2034, B.y2034 + .4)));
    const [mx, my] = projObj(TH, tickY(lv) + .3); glows.push(() => halo(mx, my, 130, .55, true));
    drawTags.push(() => burst(mx, my, t, B.y2034 + .1));
    drawTags.push(() => headline(['Last month, Earth hit', 'a number most climate', 'models expected in 2034.'], 380, 62, [null, null, '2034.'], [1, 1, 1]));
  }

  if (S === 1) { // an old factory (the baseline) beside the thermometer; the mercury crosses the 2 degree line
    const u = seg(t, SC[1], SC[2]);
    setCam(lerp(-1.9, -1.0, eio(seg(t, SC[1], B.fac + .6))), 1.9, 0, lerp(16, -4, eio(u)), lerp(6, 9, u), lerp(13.5, 12.2, eio(u)), 40);
    place(FAC, -3.0, 0, -2.2, .25); look(FAC, .85, 1, 0);
    SMK.forEach((s, i) => { const k = ((t * .35 + i / 8) % 1); place(s, -3.0 + (i % 2 ? .82 : -1.18) * Math.cos(.25), 5.3 + k * 2.4, -2.2 - .6 + (i % 2 ? -.2 : .3)); s.scale.setScalar(.6 + k * 1.6); look(s, .7 * (1 - k), 1, 0); });
    place(TH, .3, 0, .3, -.2); look(TH, 1, 1, 0);
    const lv = lerp(1.5, 2.05, eio(seg(t, B.two, B.nov + 1.2))); setTemp(TH, lv); look(TH.userData.M, 1, 1.4, 1); look(TH.userData.bulb, 1, 1.2, 1);
    const P = PEOPLE[0]; place(P, -.75, 0, -.4, .3); look(P, 1, 1, 0); lookUp(P, .7); fanSelf(P, t, 1);
    const [mx, my] = projObj(TH, tickY(2));
    drawTags.push(() => tag(CX, 680, ['+2.05°C'], { a: ss(seg(t, B.two, B.two + .3)), px: 84, inv: true, sub: 'NOVEMBER 2026 · VS PRE-INDUSTRIAL' }));
    drawTags.push(() => tag(CX, 770, ['first month ever'], { a: ss(seg(t, B.first, B.first + .2)), px: 50 }));
    drawTags.push(() => burst(mx, my, t, B.first));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)), 'COPERNICUS · VIA AP, 2 DEC 2026'));
  }

  if (S === 2) { // a person walks the warming hill: 26 years of gentle slope, then 10 years of steep climb
    const u = seg(t, SC[2], SC[3]);
    const wu = clamp(lerp(0, 26 / 36, seg(t, B.y1990, B.r15 + .3)) + lerp(0, 10 / 36, seg(t, B.y10, B.r2 + .5)));
    const [hx, hy, yr] = hillTop(wu);
    setCam(lerp(-1.1, -.7, eio(u)), 2.9, 0, lerp(-8, 8, eio(u)), lerp(8, 11, u), lerp(13.5, 12.8, eio(u)), 40);
    place(HILL, 0, 0, 0); look(HILL, 1, 1, 0);
    const P = PEOPLE[0]; const steep = yr > 2016 ? 1 : 0; place(P, hx, hy, 0, R90); look(P, 1, 1, 0);
    const walking = (wu > 0 && wu < 1 && (t < B.r15 + .3 || t > B.y10)) ? 1 : 0; walkPose(P, t * 9, walking * (1 + steep * .3)); P.userData.I.rotation.x = steep * .25 * walking;
    [[1990, 1, B.y1990, '1990 · 1°'], [2016, 1.5, B.r15, '2016 · 1.5°'], [2026, 2, B.r2, '2026 · 2°']].forEach(([y, d, tb, txt], i) => {
      const [px, py] = proj(HX(y), HY(d) + .05, .6); drawTags.push(() => tag(px, py + 120, [txt], { a: ss(seg(t, tb, tb + .25)), px: 44, inv: i === 2, anchor: [px, py] }));
    });
    drawTags.push(() => tag(CX, 560, ['26 years'], { a: ss(seg(t, B.y26, B.y26 + .2)) * (1 - ss(seg(t, B.y10 - .2, B.y10))), px: 64 }));
    drawTags.push(() => tag(CX, 560, ['then 10 years'], { a: ss(seg(t, B.y10, B.y10 + .2)), px: 64, inv: true }));
    if (wu > .99) { const [px, py] = proj(HX(2026), HY(2), 0); drawTags.push(() => burst(px, py, t, B.r2 + .3)); }
  }

  if (S === 3) { // Arctic: ice floes on dark water, thinning; the thermometer reads far above normal
    const u = seg(t, SC[3], SC[4]);
    setCam(0, 1.0, 0, lerp(-12, 10, eio(u)), lerp(16, 20, u), lerp(9.5, 8.6, eio(u)), 40);
    const melt = ss(seg(t, B.a1216, B.a1216 + 1.6));
    FLOES.forEach((F, i) => { const r = Math.floor(i / 3), c = i % 3; place(F, (c - 1) * 2.2 + (r % 2) * .6, 0, (r - 1) * 2.0, hash(i) * 3); F.scale.set(1 - melt * (.25 + hash(i + 3) * .35), 1 - melt * .6, 1 - melt * (.25 + hash(i + 5) * .35)); look(F, 1 - r * .1, 1, 0); });
    place(TH, .2, 0, -2.0, 0); TH.scale.setScalar(.7); look(TH, 1, 1, 0); setTemp(TH, lerp(.4, 3.3, eio(seg(t, B.a1216 - .2, B.a1216 + 1)))); look(TH.userData.M, 1, 1.4, 1); look(TH.userData.bulb, 1, 1.2, 1);
    drawTags.push(() => tag(CX, 640, ['+12 to +16°C'], { a: ss(seg(t, B.a1216, B.a1216 + .25)), px: 80, inv: true, sub: 'PARTS OF THE ARCTIC · ABOVE NORMAL' }));
    drawTags.push(() => burst(CX, 560, t, B.a1216 + .5));
  }

  if (S === 4) { // Minneapolis in December: a house, bare lawn, an unused giant shovel; two friends in T-shirts
    const u = seg(t, SC[4], SC[5]);
    setCam(-.2, 2.2, 1.0, lerp(-10, 8, eio(u)), lerp(6, 9, u), lerp(11.6, 11.0, eio(u)), 40);
    place(HOUSE, 0, 0, -2.6); look(HOUSE, .9, 1, 0); if (COLOR) LAWN.visible = true;
    place(SHOV, -2.0, 0, -.45, .3); SHOV.rotation.z = .2; look(SHOV, 1, 1.2, ss(seg(t, B.nosnow, B.nosnow + .3)));
    const A = PEOPLE[0], M = PEOPLE[1]; place(A, -.6, 0, 1.0, .6); place(M, 1.0, 0, 1.0, -.6); look(A, 1, 1, 0); look(M, 1, 1, 0);
    const ask = ss(seg(t, B.weird, B.weird + .3)); A.userData.AR.rotation.z = .9 * ask; A.userData.AL.rotation.z = -.9 * ask; // open-hands "what?"
    const nod = Math.max(0, Math.sin(seg(t, B.notyou, B.notyou + 1) * Math.PI * 3)) * ss(seg(t, B.notyou, B.notyou + .2)) * (1 - ss(seg(t, B.notyou + .9, B.notyou + 1.1)));
    M.userData.head.rotation.x = .3 * nod;
    place(GHOST, 0, 0, -.4); look(GHOST, ss(seg(t, B.usual, B.usual + .4)), 1, 1); place(SNOW, 0, 0, -.4); SNOW.material.opacity = .28 * ss(seg(t, B.usual, B.usual + .4));
    const [ax, ay] = projObj(A, 1.9), [mx, my] = projObj(M, 1.9);
    drawTags.push(() => tag(ax, ay - 70, ['December?'], { a: ss(seg(t, B.weird, B.weird + .2)) * (1 - ss(seg(t, B.mpls - .2, B.mpls))), px: 46, anchor: [ax, ay] }));
    drawTags.push(() => tag(mx, my - 70, ['not just you'], { a: ss(seg(t, B.notyou, B.notyou + .2)) * (1 - ss(seg(t, B.mpls - .2, B.mpls))), px: 46, inv: true, anchor: [mx, my] }));
    drawTags.push(() => tag(CX, 620, ['0 cm of snow'], { a: ss(seg(t, B.nosnow, B.nosnow + .2)), px: 72, inv: true, sub: 'MINNEAPOLIS · 3 DECEMBER' }));
    drawTags.push(() => tag(CX, 780, ['usually ~20 cm'], { a: ss(seg(t, B.cm20, B.cm20 + .2)), px: 48 }));
  }

  if (S === 5) { // CTA: a puffer coat still on its rack; the person walks past it in a T-shirt
    const u = seg(t, SC[5], DUR);
    setCam(0, 1.75, 0, lerp(-10, 6, eio(u)), lerp(6, 9, u), lerp(7.6, 7.0, eio(u)), 38);
    place(RACK, .5, 0, -.2, -.2); look(RACK, 1, 1, 0); look(RACK.userData.coat, 1, 1.2, .9);
    const P = PEOPLE[0]; const wk = clamp(u * 1.6); place(P, lerp(-1.6, -.55, eo(wk)), 0, .2, lerp(R90, .35, ss(seg(wk, .7, 1)))); P.userData.head.rotation.y = .55 * ss(seg(t, SC[5] + 1.6, SC[5] + 2.2)); look(P, 1, 1, 0); walkPose(P, t * 9, 1 - ss(seg(wk, .7, 1)));
    const [cx, cy] = projObj(RACK.userData.coat, -.5); glows.push(() => halo(cx, cy, 150, .45, true));
    const head = "Send this to the friend who still hasn't taken out their winter coat.";
    const font = '68px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 5);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
      ls.forEach((ln, li) => {
        const lw = textW(ln, font); let x = CX - lw / 2; const y = 370 + li * 80;
        for (const w of ln.split(' ')) {
          const kk = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * kk / head.length;
          const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = kk >= head.indexOf('winter coat') ? '#5F8A00' : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
          x += textW(w + ' ', font); wi++;
        }
      });
      g.restore(); });
    const t0 = tl.start + tl.dur + .1, hA = ss(seg(t, t0 + .3, t0 + .7));
    drawTags.push(() => {
      const font = '54px Serif', h = '@moodbod.agency', w = textW(h, font);
      g.save(); g.globalAlpha = hA; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 24px Jost'; g.letterSpacing = '4px'; g.fillText('FOLLOW FOR MORE', CX, 585); g.letterSpacing = '0px';
      g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(CX - w / 2 - 16, 604, w + 32, 66, 12); g.fill();
      g.font = font; g.fillStyle = '#111'; g.fillText(h, CX, 653); g.restore();
    });
  }

  faceCam(); renderer.render(scene, camera);
  return () => {
    glows.forEach(f => f());
    drawTags.forEach(f => f());
    subtitles(t);
    if (new URLSearchParams(location.search).has('safe')) {
      g.save(); g.strokeStyle = 'rgba(255,0,0,.8)'; g.lineWidth = 3; g.strokeRect(SAFE.x0, SAFE.y0, SAFE.x1 - SAFE.x0, SAFE.y1 - SAFE.y0); g.restore();
    }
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
