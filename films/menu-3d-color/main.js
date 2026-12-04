// No Dollar Sign: Cornell menu-price study (Yang, Kimes & Sessarego 2009): no $ sign -> diners spent ~8% more -> blurry menu photo online -> Moodbod builds websites and online menus.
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
function table() { // 0.9 m two-top: white cloth top at 0.75 m, dark pedestal + foot
  const G = new THREE.Group(); const top = box(.9, .04, .9, 0, .75, 0, 2.4); G.add(top);
  const leg = box(.08, .71, .08, 0, .375, 0, 2); const foot = box(.5, .04, .5, 0, .02, 0, 2); G.add(leg, foot);
  G.userData = { top, leg, foot }; return G;
}
function chair() { // seat 0.45 m, back to 0.95 m (back at -z)
  const G = new THREE.Group(); G.add(box(.44, .04, .42, 0, .45, 0, 2));
  [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]].forEach(([x, z]) => G.add(box(.035, .45, .035, x, .225, z, 1.6)));
  G.add(box(.44, .45, .035, 0, .72, -.2, 2)); return G;
}
function plate() { // white plate with a small meal on it
  const G = new THREE.Group(); const p = obj(new THREE.CylinderGeometry(.13, .11, .02, 24).translate(0, .01, 0), 1.6, 30); G.add(p);
  const f1 = obj(new THREE.IcosahedronGeometry(.055, 0).scale(1.2, .6, 1).translate(-.02, .04, 0), 1.4, 30), f2 = box(.07, .03, .05, .05, .035, .02, 1.4), f3 = obj(new THREE.IcosahedronGeometry(.03, 0).translate(.03, .045, -.05), 1.2, 30);
  G.add(f1, f2, f3); G.userData = { p, f1, f2, f3 }; return G;
}
function glass() { return obj(new THREE.CylinderGeometry(.035, .03, .13, 12).translate(0, .065, 0), 1.4, 30); }
function menuCard(w = .3, h = .42) { // a printed menu card (faces +z): cover border, title bar, 4 dish lines; price slots at the right
  const G = new THREE.Group(); const card = box(w, h, .008, 0, 0, 0, 2.2); G.add(card);
  const z = .006, p = [], rows = [];
  p.push(-w * .32, h * .38, z, w * .32, h * .38, z); // title rule
  for (let i = 0; i < 4; i++) { const y = h * (.2 - i * .17); p.push(-w * .4, y, z, w * .08, y, z, -w * .4, y - h * .05, z, -w * .05, y - h * .05, z); rows.push(new THREE.Vector3(w * .3, y - h * .02, z)); }
  G.add(L(p, 1.6, .8)); G.userData = { card, rows, w, h }; return G;
}
function standMenu() { const G = new THREE.Group(); const M = menuCard(.6, .84); M.position.set(0, .42, 0); M.rotation.x = -.18; G.add(M); G.add(box(.05, .1, .3, 0, .05, -.12, 1.6)); G.userData = { M }; return G; }
function receipt() { // a tall Roblox-size receipt strip coming out of a bill folder (grows with userData.set)
  const G = new THREE.Group(); const fold = box(.5, .06, .3, 0, .03, 0, 2.2); G.add(fold);
  const strip = new THREE.Group(); G.add(strip); const paper = box(.36, 1, .01, 0, .5, 0, 2); strip.add(paper);
  const ln = []; for (let i = 1; i < 12; i++) { const y = i / 12; ln.push(-.13, y, .008, i % 3 === 0 ? .13 : .04, y, .008); } const LL = L(ln, 1.2, .6); strip.add(LL);
  G.userData = { fold, strip, paper, set: hh => { strip.scale.y = Math.max(.001, hh); strip.position.y = .06; } };
  return G;
}
function dollar() { // a 1.3 m dollar sign: S-curve tube + vertical bar, standing on its base (faces +z)
  const G = new THREE.Group();
  const P = [];
  for (let k = 0; k <= 18; k++) { const a = .35 + (1.5 * Math.PI - .35) * k / 18; P.push(new THREE.Vector3(Math.cos(a) * .25, .92 + Math.sin(a) * .22, 0)); }
  for (let k = 1; k <= 18; k++) { const a = Math.PI / 2 - (Math.PI / 2 + 2.8) * k / 18; P.push(new THREE.Vector3(Math.cos(a) * .25, .48 + Math.sin(a) * .22, 0)); }
  const curve = new THREE.CatmullRomCurve3(P);
  const S = obj(new THREE.TubeGeometry(curve, 60, .065, 8, false), 2.2, 30); G.add(S);
  const bar = box(.09, 1.3, .09, 0, .65, 0, 2.2); G.add(bar);
  G.userData = { S, bar }; return G;
}
function terminal() { const G = new THREE.Group(); const b = box(.09, .05, .17, 0, .025, 0, 1.6); b.rotation.x = 0; G.add(b); const scr = box(.07, .005, .06, 0, .053, -.04, 1.2); G.add(scr); G.userData = { b, scr }; return G; }
function card() { return box(.085, .054, .004, 0, 0, 0, 1.4); }
function lamp() { const G = new THREE.Group(); G.add(L([0, 0, 0, 0, -1.0, 0], 1.4, .8)); const sh = obj(new THREE.ConeGeometry(.18, .18, 14, 1, true).translate(0, -1.09, 0), 1.6, 30); G.add(sh); G.userData = { sh }; return G; }
function counter() { const G = new THREE.Group(); const body = box(2.0, 1.0, .6, 0, .5, 0, 2.6); G.add(body); const till = box(.36, .24, .32, .6, 1.12, 0, 2.2); G.add(till); const board = box(1.4, .8, .04, -.2, 2.2, -.9, 2.2); G.add(board); G.userData = { body, till, board }; return G; }
function bigPhone() { // a 1.9 m phone standing on a small foot (faces +z), two screens: blurry photo / clean menu site
  const G = new THREE.Group(); const body = box(.95, 1.95, .08, 0, 1.12, 0, 2.8); G.add(body); G.add(box(.4, .14, .4, 0, .07, -.05, 2));
  const sc = box(.84, 1.7, .01, 0, 1.12, .045, 1.6); G.add(sc);
  const blur = new THREE.Group(); G.add(blur); const photo = box(.66, .9, .012, 0, 1.15, .056, 1.6); photo.rotation.z = .09; blur.add(photo);
  const bl = []; for (let i = 0; i < 9; i++) { const y = 1.48 - i * .075, j = Math.sin(i * 2.3) * .03; bl.push(-.22 + j, y, .066, .1 + j + (i % 3) * .04, y + .02, .066); } const BL = L(bl, 3.2, .25); blur.add(BL);
  const clean = new THREE.Group(); G.add(clean); const hdr = box(.84, .2, .012, 0, 1.87, .056, 1.6); clean.add(hdr);
  const rows = [], rb = []; for (let i = 0; i < 4; i++) { const y = 1.62 - i * .22; const r = box(.74, .18, .012, 0, y, .056, 1.4); clean.add(r); rb.push(r); rows.push(new THREE.Vector3(.25, y - .02, .07)); }
  const btn = box(.6, .16, .03, 0, .5, .065, 2.2); clean.add(btn);
  G.userData = { body, sc, blur, photo, clean, hdr, rb, rows, btn }; return G;
}

const TABLES = Array.from({ length: 6 }, () => { const o = table(); scene.add(o); return o; });
const CHAIRS = Array.from({ length: 12 }, () => { const o = chair(); scene.add(o); return o; });
const PLATES = Array.from({ length: 6 }, () => { const o = plate(); scene.add(o); return o; });
const GLASSES = Array.from({ length: 4 }, () => { const o = glass(); scene.add(o); return o; });
const HMENU = menuCard(.42, .6); scene.add(HMENU);
const SMENU = Array.from({ length: 3 }, () => { const o = standMenu(); scene.add(o); return o; });
const RCP = Array.from({ length: 3 }, () => { const o = receipt(); scene.add(o); return o; });
const DOL = dollar(); scene.add(DOL);
const TERM = terminal(); scene.add(TERM);
const CARD = card(); scene.add(CARD);
const LAMPS = Array.from({ length: 6 }, () => { const o = lamp(); scene.add(o); return o; });
const CNT = counter(); scene.add(CNT);
const BPH = bigPhone(); scene.add(BPH);
const PHS = Array.from({ length: 2 }, () => { const o = phoneR(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 12 }, () => { const p = pawn(1); scene.add(p); return p; });
const PAL = [[0x3fa7a0, 0x3b4f9a, 0xe0b48a], [0x2b2b33, 0x2b2b33, 0x8d5a3b], [0xd94f70, 0x3a3a46, 0xc68e64], [0xe8743b, 0x2f3a5a, 0xd8a57c], [0x6a8fd0, 0x3a3a46, 0x8d5a3b], [0xf2c14e, 0x3b4f9a, 0xe0b48a]]; // [1] = waiter / owner in black
if (COLOR) {
  PEOPLE.forEach((P, i) => { const [shirt, pants, skin] = PAL[i % PAL.length]; paint(P.userData.I.children[0], shirt); paint(P.userData.head, skin); paint(P.userData.L, pants); paint(P.userData.R, pants); paint(P.userData.AL, shirt); paint(P.userData.AR, shirt); });
  TABLES.forEach(T => { paint(T, 0x3a3a46); paint(T.userData.top, 0xfaf7f0); });
  CHAIRS.forEach(c => paint(c, 0x8d5a3b));
  PLATES.forEach(p => { paint(p, 0xffffff); paint(p.userData.f1, 0xe8743b); paint(p.userData.f2, 0xb07a4a); paint(p.userData.f3, 0x5f8a00); });
  GLASSES.forEach(g => paint(g, 0xdfe9ef));
  paint(HMENU, 0xfaf7f0); paint(HMENU.userData.card, 0xfaf7f0);
  SMENU.forEach(s => { paint(s, 0x3a3a46); paint(s.userData.M, 0xfaf7f0); });
  RCP.forEach(r => { paint(r, 0x3a3a46); paint(r.userData.paper, 0xffffff); });
  paint(DOL, 0xd94f70);
  paint(TERM, 0x2b2b2b); paint(TERM.userData.scr, 0x8fd0c8); paint(CARD, 0x3b4f9a);
  LAMPS.forEach(l => paint(l, 0xf2c14e));
  paint(CNT, 0xb07a4a); paint(CNT.userData.till, 0x3a3a46); paint(CNT.userData.board, 0x2b2b2b);
  const U = BPH.userData; paint(BPH, 0x2b2b2b); paint(U.sc, 0xffffff); paint(U.photo, 0xb9b3a8); paint(U.hdr, 0x3fa7a0); U.rb.forEach(r => paint(r, 0xf2eee6)); paint(U.btn, 0xb9c0c8);
  PHS.forEach(p => paint(p, 0x2b2b2b));
}
const setCol = (G, hex) => { if (COLOR) paint(G, hex); };

// ------------------------------------------------------------------ beats
const B = {
  that: at('That menu'), nod: at('no dollar signs'), spend: at('spend more'),
  corn: at('Cornell'), n201: at('201 diners'), ny: at('New York'),
  same: at('Same food'), prices: at('same prices'), only: at('Only the menu'),
  words: at('Twenty dollars'), sign: at('$20 with'), just: at('or just'),
  with: at('With no dollar'), more: at('about 8%'),
  res: at('The researchers'), rem: at('reminds you'), take: at('Take it away'), hurts: at('it hurts less'),
  hi: at('Hi! Is your'), blur: at('Only a blurry'), sorry: at('sorry'), onl: at('Online, your menu'), first: at('first thing'),
  mb: at('Moodbod builds'), menus: at('online menus'), down: at('right down to'), send: at('Send this'), never: at('never checks'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() {
  [...TABLES, ...CHAIRS, ...PLATES, ...GLASSES, HMENU, ...SMENU, ...RCP, DOL, TERM, CARD, ...LAMPS, CNT, BPH, ...PHS, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); o.rotation.set(0, 0, 0); });
  PEOPLE.forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); });
  SMENU.forEach(s => { setCol(s.userData.M, 0xfaf7f0); look(s, 1, 1, 0); });
  RCP.forEach(r => setCol(r.userData.paper, 0xffffff));
  setCol(BPH.userData.btn, 0xb9c0c8);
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
function sit(P) { P.userData.L.rotation.x = -R90; P.userData.R.rotation.x = -R90; P.userData.AL.rotation.x = -1.1; P.userData.AR.rotation.x = -1.1; }
// a seated two-top: diner(s) on chairs, table between. Table centre (x,z); side 0 faces +z, side 1 faces -z
function twoTop(x, z, ti, pa, pb, ci) {
  place(TABLES[ti], x, 0, z);
  [[pa, -1, 0], [pb, 1, Math.PI]].forEach(([P, s, ry], j) => {
    const C = CHAIRS[ci + j]; place(C, x, 0, z + s * .65, ry); if (!P) return;
    place(P, x, -.186, z + s * .85, ry); sit(P); look(P, 1, 1, 0);
  });
}
// a printed price on a card face: local point -> screen, drawn as ink text
function printAt(o, v, txt, px, a = 1, hi = 0) {
  o.updateWorldMatrix(true, true); const w = v.clone().applyMatrix4(o.matrixWorld).project(camera); const x = (w.x * .5 + .5) * W, y = (-w.y * .5 + .5) * H;
  return () => { if (a <= 0) return; g.save(); g.globalAlpha = a; const font = `${px}px Serif`; g.font = font; const tw = textW(txt, font);
    if (hi > 0) { g.globalAlpha = a * hi; g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x - tw / 2 - 10, y - px * .82, tw + 20, px * 1.05, 8); g.fill(); g.globalAlpha = a; }
    g.fillStyle = '#111'; g.textAlign = 'center'; g.fillText(txt, x, y); g.restore(); };
}

function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // over a diner's shoulder: she reads a menu with no dollar signs; the waiter waits with a plate
    const u = seg(t, 0, SC[1]);
    const P = PEOPLE[0]; twoTop(0, .9, 0, P, null, 0);
    P.userData.head.rotation.x = .3; P.userData.AR.rotation.z = -.35; P.userData.AL.rotation.z = .35;
    place(HMENU, 0, .9, .78, 0); HMENU.rotation.x = -.95; HMENU.scale.setScalar(1.25); look(HMENU, 1, 1.1, 0);
    const Wt = PEOPLE[1]; place(Wt, .8, 0, -.25, -R90 + .55); look(Wt, 1, 1, 0); Wt.userData.AR.rotation.x = -1.3; const hp = handPos(Wt); place(PLATES[0], hp.x, hp.y + .02, hp.z); look(PLATES[0], 1, 1, 0);
    place(GLASSES[0], .25, .77, 1.15); look(GLASSES[0], 1, 1, 0);
    setCam(.25, 1.4, .6, lerp(20, 8, eio(u)), lerp(34, 30, u), lerp(4.8, 4.3, eio(u)), 40);
    const PR = ['24', '18', '32', '27'];
    HMENU.userData.rows.forEach((v, i) => drawTags.push(printAt(HMENU, v, PR[i], 40, ss(seg(t, .05 + i * .12, .3 + i * .12)), i === 0 ? ss(seg(t, B.nod, B.nod + .25)) : 0)));
    const [mx, my] = projObj(HMENU, 0); glows.push(() => halo(mx, my, 160, .35 * ss(seg(t, B.nod, B.nod + .3)), true));
    drawTags.push(() => headline(['That menu with', 'no dollar signs?', 'You spend more.'], 330, 64, [null, 'no dollar signs?', 'spend more.'], [1, ss(seg(t, B.nod - .1, B.nod + .2)), ss(seg(t, B.spend - .25, B.spend + .1))]));
  }

  if (S === 1) { // wide: a whole restaurant floor fills up, table by table
    const u = seg(t, SC[1], SC[2]);
    let pi = 0;
    [[-1.3, -1.2], [0, -1.2], [1.3, -1.2], [-1.3, 1.0], [0, 1.0], [1.3, 1.0]].forEach(([x, z], i) => {
      const a = PEOPLE[pi++], b = PEOPLE[pi++]; twoTop(x, z, i, a, b, i * 2);
      const k = sp(seg(t, SC[1] + .25 + i * .28, SC[1] + .75 + i * .28)); [a, b].forEach(P => { P.scale.setScalar(Math.max(.001, k)); });
      place(PLATES[i], x - .12, .77, z); place(LAMPS[i], x, 2.75, z);
    });
    setCam(0, .6, 0, lerp(24, 12, eio(u)), lerp(34, 40, u), lerp(9.4, 8.6, eio(u)), 40);
    const n = Math.round(201 * eio(seg(t, B.n201 - .3, B.n201 + .6)));
    drawTags.push(() => tag(CX, 540, [String(n)], { a: ss(seg(t, B.n201 - .3, B.n201)), px: 110, inv: true, sub: 'DINERS' }));
    drawTags.push(() => burst(CX, 470, t, B.n201 + .5));
    drawTags.push(() => srcNote(t, ss(seg(t, B.corn, B.corn + .4)), 'CORNELL · CULINARY INSTITUTE OF AMERICA'));
  }

  if (S === 2) { // three identical plates; three menus flip up, each printed a different way
    const u = seg(t, SC[2], SC[3]);
    const xs = [-1.05, 0, 1.05];
    xs.forEach((x, i) => {
      place(TABLES[i], x, 0, 0); TABLES[i].scale.set(1.1, 1, .9);
      const pk = sp(seg(t, B.same + i * .18, B.same + .5 + i * .18)); place(PLATES[i], x, .77, .22); PLATES[i].scale.setScalar(Math.max(.001, pk) * 1.4); look(PLATES[i], 1, 1, 0);
      const fl = sp(seg(t, B.only + i * .15, B.only + .6 + i * .15)); place(SMENU[i], x, .77, -.12); SMENU[i].rotation.x = -R90 * (1 - Math.min(1, fl)); SMENU[i].scale.setScalar(.9);
    });
    setCam(.08, 1.0, 0, lerp(-6, 6, eio(u)), lerp(14, 10, u), lerp(8.0, 7.4, eio(u)), 40);
    const act = [B.words, B.sign, B.just];
    const TX = ['twenty dollars', '$20', '20'];
    SMENU.forEach((s, i) => {
      const on = ss(seg(t, act[i] - .1, act[i] + .2)), cur = i === 2 ? on : on * (1 - ss(seg(t, act[i + 1] - .1, act[i + 1] + .2)));
      const M = s.userData.M; look(M, 1, 1 + .4 * cur, cur);
      drawTags.push(printAt(M, new THREE.Vector3(0, .02, .01), TX[i], i === 0 ? 25 : 56, on, cur));
    });
    drawTags.push(() => tag(CX, 470, ['SAME FOOD · SAME PRICES'], { a: ss(seg(t, B.prices - .1, B.prices + .2)) * (1 - ss(seg(t, B.words - .2, B.words))), px: 54, inv: true }));
    drawTags.push(() => tag(CX, 470, ['3 MENUS'], { a: ss(seg(t, B.words - .1, B.words + .2)), px: 60, inv: true, sub: 'DINERS GOT ONE AT RANDOM' }));
  }

  if (S === 3) { // three giant receipts print up; the no-sign one keeps going
    const u = seg(t, SC[3], SC[4]);
    setCam(.08, 1.0, 0, lerp(-10, 4, eio(u)), lerp(6, 9, u), lerp(7.6, 7.0, eio(u)), 40);
    const xs = [-1.0, 0, 1.0], tops = [1.0, 1.0, 1.08];
    xs.forEach((x, i) => { place(RCP[i], x, 0, 0); const k = eio(seg(t, SC[3] + .2, B.more + .2)); RCP[i].userData.set(1.6 * tops[i] * k + .001); look(RCP[i], 1, 1, i === 2 ? ss(seg(t, B.more, B.more + .3)) : 0); });
    setCol(RCP[2].userData.paper, t > B.more ? 0xd6f25a : 0xffffff);
    const LB = ['twenty dollars', '$20', '20'];
    xs.forEach((x, i) => { const [lx, ly] = proj(x, .07, .3); drawTags.push(() => tag(lx, ly + 10, [LB[i]], { a: ss(seg(t, SC[3] + .1 + i * .1, SC[3] + .4 + i * .1)), px: i === 0 ? 28 : 38, inv: i === 2 && t > B.more })); });
    const [tx, ty] = proj(1.0, .06 + 1.6 * 1.08, 0);
    drawTags.push(() => burst(tx, ty, t, B.more + .05));
    drawTags.push(() => tag(CX, 470, ['+8%'], { a: ss(seg(t, B.more, B.more + .3)), px: 110, inv: true, sub: 'ABOUT $5.55 MORE PER DINER' }));
  }

  if (S === 4) { // a giant dollar sign looms over the diner while she pays; take it away and she relaxes
    const u = seg(t, SC[4], SC[5]);
    const P = PEOPLE[2]; twoTop(0, .9, 0, P, null, 0);
    place(TERM, .12, .77, .75, .3); TERM.scale.setScalar(1.6); look(TERM, 1, 1, 0);
    const rise = sp(seg(t, SC[4] + .1, SC[4] + .7)), fall = clamp(seg(t, B.take, B.take + .55)), fb = fall < 1 ? fall * fall : 1;
    place(DOL, -.85, 0, 1.0, .3); DOL.scale.setScalar(Math.max(.001, rise) * 1.35); DOL.rotation.x = -R90 * fb; DOL.position.z = 1.0 - .1 * fb; look(DOL, 1, 1 + .3 * ss(seg(t, B.rem, B.rem + .3)), 0);
    if (fall >= 1) DOL.position.y = .1 + Math.abs(Math.sin(seg(t, B.take + .55, B.take + .9) * Math.PI)) * .04;
    const fear = ss(seg(t, B.rem, B.rem + .3)) * (1 - ss(seg(t, B.take + .3, B.take + .7)));
    P.userData.I.rotation.x = -.18 * fear; P.userData.head.rotation.x = -.25 * fear;
    const pay = ss(seg(t, B.hurts - .2, B.hurts + .3)); P.userData.AR.rotation.x = -1.1 - .25 * pay; P.userData.AR.rotation.z = -.25 * pay;
    const hp = handPos(P); place(CARD, hp.x, hp.y + .01, hp.z); CARD.rotation.x = -R90; CARD.scale.setScalar(1.6); look(CARD, 1, 1, 0);
    setCam(-.3, 1.05, .9, lerp(26, 14, eio(u)), lerp(10, 14, u), lerp(6.0, 5.5, eio(u)), 40);
    const [dx, dy] = projObj(DOL, 1.35);
    drawTags.push(() => tag(CX, 400, ['THE PAIN OF PAYING'], { a: ss(seg(t, B.rem, B.rem + .3)) * (1 - ss(seg(t, B.take, B.take + .2))), px: 60, inv: true }));
    const [px, py] = projObj(TERM, .05);
    drawTags.push(() => burst(px, py, t, B.hurts + .1)); glows.push(() => halo(px, py, 120, .6 * pay, true));
    drawTags.push(() => tag(CX, 470, ['hurts less'], { a: ss(seg(t, B.hurts, B.hurts + .3)), px: 64, inv: true }));
  }

  if (S === 5) { // a small cafe: she asks if the menu is online; the owner shrugs; behind them a giant phone shows a blurry photo
    const u = seg(t, SC[5], SC[6]);
    place(CNT, .3, 0, -.6); look(CNT, .95, 1, 0);
    const O = PEOPLE[1]; place(O, .55, 0, -1.25, -.2); look(O, 1, 1, 0);
    const C = PEOPLE[3]; place(C, -.45, 0, .8, .6); look(C, 1, 1, 0); oneHandPhone(C, PHS[0], ss(seg(t, B.hi, B.hi + .3)));
    const shrug = ss(seg(t, B.blur, B.blur + .3)); O.userData.AR.rotation.z = .5 * shrug; O.userData.AL.rotation.z = -.5 * shrug; O.userData.head.rotation.z = .15 * shrug;
    place(BPH, -1.7, 0, -.5, .35); BPH.userData.blur.visible = true; BPH.userData.clean.visible = false; look(BPH, 1, 1, 0);
    const push = eio(seg(t, B.sorry + .2, SC[6] - .1));
    setCam(lerp(-.3, -1.0, push), lerp(1.3, 1.25, push), -.3, lerp(-4, 10, eio(u)), lerp(10, 6, u), lerp(9.6, 7.2, push), 40);
    const [bx, by] = projObj(BPH, 1.15);
    drawTags.push(() => tag(bx + 40, by - 330, ['blurry photo'], { a: ss(seg(t, B.blur + .3, B.blur + .6)) * (1 - ss(seg(t, B.onl - .1, B.onl + .2))), px: 46, anchor: [bx, by - 150] }));
    drawTags.push(() => tag(CX, 470, ['THE FIRST THING THEY SEE'], { a: ss(seg(t, B.first, B.first + .3)), px: 54, inv: true }));
  }

  if (S === 6) { // the giant phone now shows a clean menu site with prices and an ORDER button; she taps it, the owner's phone lights up
    const u = seg(t, SC[6], DUR);
    setCam(-.3, 1.7, -.6, lerp(-8, 4, eio(u)), lerp(5, 8, u), lerp(8.2, 7.6, eio(u)), 40);
    place(BPH, -.45, 0, -.9, .15); look(BPH, 1, 1, 0); const U = BPH.userData; U.blur.visible = false; U.clean.visible = true;
    U.rb.forEach((r, i) => { const k = sp(seg(t, B.mb + .1 + i * .15, B.mb + .5 + i * .15)); r.scale.set(Math.max(.001, k), 1, 1); });
    const C = PEOPLE[3]; place(C, .45, 0, -.15, -2.0); look(C, 1, 1, 0);
    const pr = ss(seg(t, B.down - .3, B.down)); C.userData.AR.rotation.x = -1.15 * pr;
    const hit = ss(seg(t, B.down, B.down + .15)); setCol(U.btn, hit > .5 ? 0xd6f25a : 0xb9c0c8); look(U.btn, 1, 1 + .3 * hit, hit);
    const O = PEOPLE[1]; place(O, -1.35, 0, -.7, .6); look(O, 1, 1, 0); oneHandPhone(O, PHS[1], ss(seg(t, B.down + .3, B.down + .6)));
    const PRC = ['45', '60', '38', '25'];
    U.rows.forEach((v, i) => drawTags.push(printAt(BPH, v, PRC[i], 40, ss(seg(t, B.menus + i * .12, B.menus + .3 + i * .12)), 0)));
    const [bx, by] = projObj(U.btn, .5); drawTags.push(() => burst(bx, by, t, B.down + .05));
    drawTags.push(printAt(BPH, new THREE.Vector3(0, .48, .09), 'ORDER', 34, ss(seg(t, B.mb + .5, B.mb + .8)), 0));
    const [px, py] = projObj(PHS[1], 0); glows.push(() => halo(px, py, 130, .7 * ss(seg(t, B.down + .3, B.down + .6)), true));
    const sw = ss(seg(t, B.send - .25, B.send)), A1 = 1 - sw;
    drawTags.push(() => { g.save(); g.globalAlpha = ss(seg(t, B.mb - .1, B.mb + .2)) * A1; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 30px Jost'; g.letterSpacing = '5px'; g.fillText('MOODBOD BUILDS', CX, 340); g.restore(); });
    drawTags.push(() => headline(['websites + online menus,', 'down to the dollar sign.'], 410, 56, [null, 'dollar sign.'], [ss(seg(t, B.mb + .3, B.mb + .6)) * A1, ss(seg(t, B.down, B.down + .3)) * A1]));
    drawTags.push(() => headline(['Send this to the friend', 'who never checks', 'the prices.'], 360, 58, [null, null, 'the prices.'], [sw, sw, ss(seg(t, B.never - .1, B.never + .2))]));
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
