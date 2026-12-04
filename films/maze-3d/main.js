// One Lamp: IKEA one-way layout (Alan Penn, UCL, 2011: ~60% of purchases unplanned) -> lost customer on a website -> Moodbod builds one clear path to BOOK. Mono 3D, Minecraft people.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, mulberry, hash } from '/core/lib.js';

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
// lift the whole picture 150 px so subjects sit above Instagram's caption/username block (bottom 420 px)
const LIFT = 150; camera.setViewOffset(W, H, 0, LIFT, W, H);
const ov = document.getElementById('ov'), G2 = ov.getContext('2d'); let g = G2; let WHIP = 0;

const grid = new THREE.GridHelper(80, 160, 0x45453f, 0x2e2e2a); scene.add(grid); // the Moodbod grid-floor background stays

const mat = (w = 2.6, o = 1) => { const m = new LineMaterial({ color: INKC, linewidth: w, transparent: true, opacity: o, fog: true }); m.resolution.set(W, H); return m; };
const COLOR = false; // true = coloured fills (Minecraft palette, shaded faces), same outlines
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

const KEY = w => /[$%0-9]/.test(w) && !/^(1|2|5)$/.test(w);
function subtitles(t) {
  let cur = null; for (const c of CHUNKS) if (t >= c.t0 - .04 && t < c.t1 + .3 && c.sc > 0 && c.sc < 6 && c.sc !== 4) cur = c;
  if (!cur) return;
  const u = eo(seg(t, cur.t0 - .04, cur.t0 + .14));
  const font = '500 46px Jost', ls = wrap(cur.text, font, 700), lh = 62;
  const cx = (SAFE.x0 + SAFE.x1) / 2, y1 = 1400, y0 = y1 - ls.length * lh;
  g.save(); g.globalAlpha = u; g.font = font; g.textAlign = 'left';
  { const pw = Math.max(...ls.map(l => textW(l, font))) + 56; g.fillStyle = 'rgba(17,17,17,.72)'; g.beginPath(); g.roundRect(cx - pw / 2, y0 - 6, pw, ls.length * lh + 22, 14); g.fill(); } // plate so words never sit on props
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
const wire = (w, h, d, x, y, z, lw = 2) => { const e = edges(new THREE.BoxGeometry(w, h, d).translate(x, y, z), lw); return e; };
// shopping trolley: wire basket 0.85 x 0.42 x 0.55 m (top at 0.97 m), handle at local -x, pushes toward +x
function trolley() {
  const G = new THREE.Group();
  G.add(wire(.85, .42, .55, 0, .76, 0, 2.4));
  const p = [];
  for (let i = 1; i < 8; i++) { const x = -.425 + .85 * i / 8; p.push(x, .55, .275, x, .97, .275, x, .55, -.275, x, .97, -.275, x, .55, -.275, x, .55, .275); }
  for (let j = 1; j < 4; j++) { const y = .55 + .42 * j / 4; p.push(-.425, y, .275, .425, y, .275, -.425, y, -.275, .425, y, -.275, -.425, y, -.275, -.425, y, .275, .425, y, -.275, .425, y, .275); }
  G.add(L(p, 1.1, .45));
  const f = [];
  [[-.36, -.22], [.36, -.22], [-.36, .22], [.36, .22]].forEach(([x, z]) => f.push(x, .1, z, x * 1.05, .55, z * 1.1));
  f.push(-.36, .1, -.22, .36, .1, -.22, -.36, .1, .22, .36, .1, .22, -.36, .1, -.22, -.36, .1, .22, .36, .1, -.22, .36, .1, .22);
  f.push(-.425, .97, -.26, -.52, 1.02, -.32, -.425, .97, .26, -.52, 1.02, .32);
  G.add(L(f, 2, .9));
  G.add(obj(new THREE.CylinderGeometry(.022, .022, .7, 10).rotateX(R90).translate(-.52, 1.02, 0), 2.2, 30)); // handle bar
  [[-.36, -.22], [.36, -.22], [-.36, .22], [.36, .22]].forEach(([x, z]) => G.add(obj(new THREE.CylinderGeometry(.05, .05, .04, 14).rotateX(R90).translate(x, .05, z), 1.6, 30)));
  return G;
}
// things that end up in the trolley (base at y = 0)
function item(k) {
  const G = new THREE.Group();
  if (k === 'lamp') { G.add(obj(new THREE.CylinderGeometry(.08, .09, .03, 16).translate(0, .015, 0), 1.6, 30)); G.add(box(.018, .34, .018, 0, .2, 0, 1.4)); G.add(obj(new THREE.CylinderGeometry(.08, .14, .16, 16, 1, true).translate(0, .42, 0), 2, 30)); }
  if (k === 'box') G.add(box(.42, .12, .3, 0, .06, 0, 2));
  if (k === 'box2') G.add(box(.26, .1, .2, 0, .05, 0, 1.8));
  if (k === 'cushion') G.add(obj(new THREE.BoxGeometry(.34, .1, .34, 2, 1, 2).translate(0, .05, 0), 1.8, 30));
  if (k === 'plant') { G.add(obj(new THREE.CylinderGeometry(.08, .06, .13, 14).translate(0, .065, 0), 1.6, 30)); G.add(obj(new THREE.IcosahedronGeometry(.13, 0).translate(0, .24, 0), 1.6, 1)); }
  if (k === 'vase') G.add(obj(new THREE.LatheGeometry([[0, 0], [.05, 0], [.07, .08], [.04, .2], [.05, .26]].map(([x, y]) => new THREE.Vector2(x, y)), 14), 1.6, 40));
  if (k === 'frame') { G.add(box(.32, .42, .02, 0, .21, 0, 1.8)); G.add(wire(.24, .34, .022, 0, .21, 0, 1.2)); }
  if (k === 'candle') [-.04, .04, 0].forEach((x, i) => G.add(obj(new THREE.CylinderGeometry(.025, .025, .1 + i * .03, 10).translate(x, (.1 + i * .03) / 2, i === 2 ? .05 : 0), 1.3, 30)));
  if (k === 'rug') G.add(obj(new THREE.CylinderGeometry(.06, .06, .8, 14).rotateZ(R90).translate(0, .06, 0), 1.8, 30));
  return G;
}
// inside the basket (trolley-local): kind, x, y, z, rotY
const SLOTS = [['lamp', .2, .56, .06, 0], ['box', -.15, .56, -.08, 0], ['cushion', -.18, .68, .1, .3], ['plant', .22, .56, -.14, 0], ['vase', -.02, .56, .16, 0],
  ['frame', -.05, .6, -.2, .1], ['box2', .02, .68, -.02, .4], ['candle', -.32, .56, .17, 0], ['rug', 0, .8, .02, .15], ['cushion', .3, .62, .15, -.2]];
const UNPLANNED = [1, 2, 3, 4, 6, 8]; // 6 of 10 light up (60%)
function wall(len, h = 2.4) { return box(.1, h, len, 0, h / 2, 0, 2.4); }
function sofa() { const G = new THREE.Group(); G.add(box(1.6, .42, .8, 0, .21, 0, 2.2), box(1.6, .42, .18, 0, .63, -.31, 2.2), box(.18, .62, .8, -.71, .31, 0, 2), box(.18, .62, .8, .71, .31, 0, 2)); G.add(box(.7, .12, .55, -.38, .48, .05, 1.6), box(.7, .12, .55, .38, .48, .05, 1.6)); return G; }
function shelf() { const G = new THREE.Group(); G.add(wire(.8, 2.0, .3, 0, 1.0, 0, 2.4)); const p = []; for (let i = 0; i < 6; i++) { const y = .04 + i * .38; p.push(-.4, y, .15, .4, y, .15, -.4, y, -.15, .4, y, -.15); } G.add(L(p, 1.6, .9)); G.userData.y = [.04, .42, .8, 1.18, 1.56]; return G; }
function table() { const G = new THREE.Group(); G.add(box(.9, .04, .9, 0, .75, 0, 2.2), box(.06, .73, .06, -.38, .365, -.38, 1.5), box(.06, .73, .06, .38, .365, -.38, 1.5), box(.06, .73, .06, -.38, .365, .38, 1.5), box(.06, .73, .06, .38, .365, .38, 1.5)); return G; }
function chair() { const G = new THREE.Group(); G.add(box(.44, .04, .42, 0, .45, 0, 2)); [[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]].forEach(([x, z]) => G.add(box(.035, .45, .035, x, .225, z, 1.4))); G.add(box(.44, .45, .035, 0, .72, -.2, 2)); return G; }
function bed() { const G = new THREE.Group(); G.add(box(1.4, .45, 2.0, 0, .225, 0, 2.2), box(1.4, .9, .08, 0, .45, -1.0, 2.2), box(.5, .12, .32, -.33, .51, -.75, 1.6), box(.5, .12, .32, .33, .51, -.75, 1.6), box(1.36, .06, 1.3, 0, .48, .32, 1.4)); return G; }
function listSign() { // a giant shopping list on two legs (faces +z), 0.8 x 1.2 m
  const G = new THREE.Group(); const paper = box(.8, 1.2, .015, 0, 1.0, 0, 2.4); G.add(paper);
  G.add(box(.04, .4, .04, -.3, .2, -.02, 1.4), box(.04, .4, .04, .3, .2, -.02, 1.4));
  const p = []; for (let i = 0; i < 5; i++) { const y = 1.22 - i * .17; p.push(-.3, y, .012, .3, y, .012); } G.add(L(p, 1, .3));
  G.userData = { paper, title: new THREE.Vector3(0, 1.43, .02), row: new THREE.Vector3(-.02, 1.27, .02), tick: [-.27, 1.28, .02] }; return G;
}
function counter() { const G = new THREE.Group(); const body = box(2.0, 1.0, .6, 0, .5, 0, 2.6); G.add(body); const till = box(.36, .24, .32, .6, 1.12, 0, 2.2); G.add(till); G.userData = { body, till }; return G; }
function bigPhone() { // a 1.9 m phone on a small foot (faces +z): screen A = a maze of links, screen B = one clear path to BOOK
  const G = new THREE.Group(); const body = box(.95, 1.95, .08, 0, 1.12, 0, 2.8); G.add(body); G.add(box(.4, .14, .4, 0, .07, -.05, 2));
  const maze = new THREE.Group(); G.add(maze); const mb = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const b = box(.2, .12, .012, -.26 + c * .26, 1.75 - r * .3, .056, 1.4); maze.add(b); mb.push(b); }
  const ml = []; const P = (r, c) => [-.26 + c * .26, 1.75 - r * .3, .066];
  [[0, 0, 1, 1], [0, 2, 1, 0], [1, 1, 2, 2], [1, 0, 2, 1], [2, 2, 3, 0], [2, 0, 3, 2], [0, 1, 2, 0], [1, 2, 3, 1]].forEach(([a, b, c, d]) => ml.push(...P(a, b), ...P(c, d)));
  const ML = L(ml, 1.4, .55); maze.add(ML);
  const clean = new THREE.Group(); G.add(clean); const hdr = box(.84, .2, .012, 0, 1.87, .056, 1.6); clean.add(hdr);
  const rb = []; for (let i = 0; i < 3; i++) { const r = box(.74, .16, .012, 0, 1.58 - i * .22, .056, 1.4); clean.add(r); rb.push(r); }
  const btn = box(.6, .18, .03, 0, .62, .065, 2.4); clean.add(btn);
  G.userData = { body, maze, mb, clean, hdr, rb, btn }; return G;
}

const TRO = Array.from({ length: 2 }, () => { const o = trolley(); scene.add(o); return o; });
const ITEMS = SLOTS.map(s => { const o = item(s[0]); scene.add(o); return o; });
const SVASE = Array.from({ length: 4 }, () => { const o = item('vase'); scene.add(o); return o; });
const WALLS = Array.from({ length: 8 }, () => { const o = new THREE.Group(); scene.add(o); return o; });
const WALLG = []; // built on demand per length
function wallAt(i, x, z, len, ry = 0, h = 2.4) { const key = len.toFixed(2) + '_' + h; let W0 = WALLS[i].userData[key]; if (!W0) { W0 = wall(len, h); WALLS[i].add(W0); WALLS[i].userData[key] = W0; } WALLS[i].children.forEach(c => c.visible = c === W0); WALLS[i].visible = true; WALLS[i].position.set(x, 0, z); WALLS[i].rotation.set(0, ry, 0); look(WALLS[i], 1, 1, 0); return WALLS[i]; }
const SOFA = sofa(); scene.add(SOFA);
const SHELF = Array.from({ length: 2 }, () => { const o = shelf(); scene.add(o); return o; });
const TABLE = table(); scene.add(TABLE);
const CHAIRS = Array.from({ length: 2 }, () => { const o = chair(); scene.add(o); return o; });
const BED = bed(); scene.add(BED);
const LIST = listSign(); scene.add(LIST);
const CNT = counter(); scene.add(CNT);
const BPH = bigPhone(); scene.add(BPH);
const PHS = Array.from({ length: 2 }, () => { const o = phoneR(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 4 }, () => { const p = pawn(1); scene.add(p); return p; });
const PATHL = (() => { const l = segs([0, 0, 0, 0, 0, 0], 5, 1); l.material.color.copy(_cl); scene.add(l); return l; })();
const CHEV = (() => { const l = segs([0, 0, 0, 0, 0, 0], 3, .9); l.material.color.copy(_cl); scene.add(l); return l; })();

// the one-way showroom: lanes along z, walls at x = -3, -1, 1, 3
const MP = [[-1.75, 4.6], [-1.75, -3.75], [-.25, -3.75], [-.25, 3.75], [1.6, 3.75], [1.6, -4.6]];
const MLEN = MP.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - MP[i][0], p[1] - MP[i][1]), 0);
function pathPt(s) { // distance along path -> [x, z, heading]
  let d = clamp(s, 0, MLEN);
  for (let i = 1; i < MP.length; i++) { const [x0, z0] = MP[i - 1], [x1, z1] = MP[i], l = Math.hypot(x1 - x0, z1 - z0); if (d <= l || i === MP.length - 1) { const k = Math.min(1, d / l); return [lerp(x0, x1, k), lerp(z0, z1, k), Math.atan2(x1 - x0, z1 - z0)]; } d -= l; }
}
function pathPos(s1) { const p = []; let prev = pathPt(0); const n = 80; for (let k = 1; k <= n; k++) { const q = pathPt(s1 * k / n); p.push(prev[0], .02, prev[1], q[0], .02, q[1]); prev = q; } return p; }
function chevrons(s1) { const p = []; for (let s = .6; s < s1; s += 1.1) { const [x, z, h] = pathPt(s); const fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h), a = .22; p.push(x - fx * a + rx * a, .02, z - fz * a + rz * a, x, .02, z, x, .02, z, x - fx * a - rx * a, .02, z - fz * a - rz * a); } return p.length ? p : [0, -9, 0, 0, -9, 0]; }
function showroom() {
  wallAt(0, -3, 0, 9.2); wallAt(1, -1, .75, 7.5); wallAt(2, 1, -.75, 7.5); wallAt(3, 3, 0, 9.2); wallAt(4, -1, -4.6, 4, R90);
  place(SOFA, -2.55, 0, 1.2, R90); place(SHELF[0], -1.2, 0, -1.2, R90); place(SHELF[1], -1.2, 0, .1, R90);
  place(BED, -.25 + .6, 0, -1.6, -R90); BED.position.x = .05; BED.rotation.y = -R90; BED.position.x = .0; BED.visible = false;
  place(TABLE, 2.45, 0, 0); place(CHAIRS[0], 2.45, 0, -.7, 0); place(CHAIRS[1], 2.45, 0, .7, Math.PI);
  [SOFA, ...SHELF, TABLE, ...CHAIRS].forEach(o => look(o, .9, 1, 0));
}
// person pushing a trolley: person at (x,z) facing ry; trolley 1.06 m ahead
function pushRig(P, T, x, z, ry, walk = 0, ph = 0) {
  place(P, x, 0, z, ry); look(P, 1, 1, 0); walkPose(P, ph, walk); P.userData.AL.rotation.x = -1.2; P.userData.AR.rotation.x = -1.2;
  place(T, x + Math.sin(ry) * 1.06, 0, z + Math.cos(ry) * 1.06, ry - R90); look(T, 1, 1, 0);
}
function slotWorld(T, i) { const s = SLOTS[i]; T.updateWorldMatrix(true, false); return new THREE.Vector3(s[1], s[2], s[3]).applyMatrix4(T.matrixWorld); }
function putItem(T, i, drop = 1, acc = 0) { const o = ITEMS[i], s = SLOTS[i]; if (drop <= 0) return; const v = slotWorld(T, i); o.visible = true; o.position.set(v.x, v.y + (1 - Math.min(1, drop)) * 1.1, v.z); o.rotation.set(0, T.rotation.y + s[4], 0); look(o, 1, 1 + .3 * acc, acc); }

// ------------------------------------------------------------------ beats
const B = {
  lamp: at('one lamp'), came: at('You came out'), full: at('full trolley'),
  luck: at('bad luck'), store: at('The store'), one: at('one long path'), winds: at('winds past'), every: at('every room'),
  arch: at('An architecture'), ucl: at('University College'), stud: at('studied it'), says: at('He says'), n60: at('about 60%'), plan: at("wasn't planned"),
  conf: at('so confusing'), grab: at('you grab'), see: at('when you see'), cant: at("You can't find"), back: at('way back'),
  dec: at('The path decides'), what: at('what you buy'),
  hi: at('Hi! Where'), cont: at('Somewhere on'), think: at('I think'), onl: at('Online, a lost'), wander: at("doesn't wander"), leave: at('They leave'),
  mb: at('Moodbod builds'), clear: at('one clear path'), str: at('straight to'), btn: at('book button'), send: at('Send this'), lamp2: at('for a lamp.'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() {
  [...TRO, ...ITEMS, ...SVASE, ...WALLS, SOFA, ...SHELF, TABLE, ...CHAIRS, BED, LIST, CNT, BPH, ...PHS, ...PEOPLE, DOT, PATHL, CHEV].forEach(o => { o.visible = false; o.scale.setScalar(1); o.rotation.set(0, 0, 0); });
  PEOPLE.forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); });
  BPH.userData.maze.visible = true; BPH.userData.clean.visible = true;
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
    g.fillStyle = hi > .5 ? '#111' : CSS.ink; g.textAlign = 'center'; g.fillText(txt, x, y); g.restore(); };
}

function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a shopper pushes an empty trolley; one lamp drops in, then the trolley fills up
    const u = seg(t, 0, SC[1]);
    const P = PEOPLE[0], T = TRO[0], x = lerp(-1.5, -.7, u);
    pushRig(P, T, x, 0, R90, 1, t * 7);
    putItem(T, 0, sp(seg(t, B.lamp - .1, B.lamp + .35)), ss(seg(t, B.lamp, B.lamp + .2)) * (1 - ss(seg(t, B.full - .2, B.full))));
    for (let i = 1; i < SLOTS.length; i++) putItem(T, i, sp(seg(t, B.came + (i - 1) * .13, B.came + .35 + (i - 1) * .13)));
    setCam(x + .75, .95, 0, lerp(40, 30, eio(u)), lerp(14, 11, u), lerp(6.6, 6.0, eio(u)), 40);
    const [lx, ly] = projObj(ITEMS[0], .45); glows.push(() => halo(lx, ly, 150, .5 * ss(seg(t, B.lamp, B.lamp + .3)) * (1 - ss(seg(t, B.full - .2, B.full))), true));
    drawTags.push(() => burst(lx, ly, t, B.lamp + .1));
    drawTags.push(() => headline(['You went in for', 'one lamp.', 'You left with this.'], 340, 66, [null, 'one lamp.', 'this.'], [1, ss(seg(t, B.lamp - .15, B.lamp + .15)), ss(seg(t, B.came - .1, B.came + .2))]));
  }

  if (S === 1 || S === 4) { // the one-way showroom from above: a lime path snakes past every room
    const s0 = SC[S], s1 = SC[S + 1], u = seg(t, s0, s1);
    showroom();
    const prog = S === 1 ? eio(seg(t, B.one - .2, s1 - .25)) : 1;
    PATHL.visible = true; PATHL.geometry.setPositions(pathPos(MLEN * Math.max(.002, prog))); look(PATHL, 1, 1, 1); PATHL.material.color.copy(_cl); PATHL.material.opacity = S === 4 ? .6 + .4 * ss(seg(t, B.dec, B.dec + .3)) : 1;
    CHEV.visible = true; CHEV.geometry.setPositions(chevrons(MLEN * prog)); CHEV.material.color.copy(_cl); CHEV.material.opacity = .9;
    if (S === 1) {
      const [px, pz, hh] = pathPt(MLEN * prog); const P = PEOPLE[0]; place(P, px, 0, pz, hh); look(P, 1, 1, 0); walkPose(P, t * 7, prog > 0 && prog < 1 ? 1 : 0);
      setCam(0, 0, -.2, lerp(10, 4, eio(u)), lerp(62, 66, u), lerp(23, 21.5, eio(u)), 40);
      drawTags.push(() => tag(CX, 400, ['ONE WAY'], { a: ss(seg(t, B.one, B.one + .3)), px: 64, inv: true, sub: 'ONE LONG PATH' }));
      const rooms = [[SOFA, 'sofas'], [SHELF[0], 'shelves'], [TABLE, 'tables']];
      rooms.forEach(([o, nm], i) => { const [rx, ry] = projObj(o, .9); drawTags.push(() => tag(rx, ry - 30, [nm], { a: ss(seg(t, B.every - .2 + i * .2, B.every + .1 + i * .2)), px: 38 })); });
    } else {
      setCam(0, 0, -.2, lerp(4, -2, eio(u)), lerp(66, 70, u), lerp(21.5, 23.5, eio(u)), 40);
            drawTags.push(() => headline(['The path decides', 'what you buy.'], 360, 72, [null, 'what you buy.'], [ss(seg(t, s0 - .05, s0 + .25)), ss(seg(t, B.what - .15, B.what + .15))]));
    }
  }

  if (S === 2) { // a giant shopping list with one line on it, next to the full trolley; 6 of 10 things light up
    const u = seg(t, SC[2], SC[3]);
    const rise = sp(seg(t, SC[2] + .05, SC[2] + .6)); place(LIST, -1.55, 0, -.1, .15); LIST.scale.setScalar(Math.max(.001, rise)); look(LIST, 1, 1, 0);
    const P = PEOPLE[0], T = TRO[0]; place(P, -.7, 0, .25, .35); look(P, 1, 1, 0); place(T, .15, 0, .1, .2); look(T, 1, 1, 0); P.userData.AR.rotation.x = -.5;
    P.userData.head.rotation.y = -.9 * ss(seg(t, B.says - .3, B.says + .2)) * (1 - ss(seg(t, B.n60, B.n60 + .4)));
    for (let i = 0; i < SLOTS.length; i++) { const j = UNPLANNED.indexOf(i); putItem(T, i, 1, j >= 0 ? ss(seg(t, B.n60 + .1 + j * .14, B.n60 + .35 + j * .14)) : 0); }
    setCam(-.7, .95, 0, lerp(-6, 6, eio(u)), lerp(12, 9, u), lerp(8.4, 7.9, eio(u)), 40);
    drawTags.push(printAt(LIST, LIST.userData.title, 'SHOPPING LIST', 24, rise, 0, 'Jost'));
    drawTags.push(printAt(LIST, LIST.userData.row, '1 lamp', 40, ss(seg(t, SC[2] + .4, SC[2] + .7))));
    { LIST.updateWorldMatrix(true, true); const v = new THREE.Vector3(...LIST.userData.tick).applyMatrix4(LIST.matrixWorld).project(camera); const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * H; const k = ss(seg(t, SC[2] + .7, SC[2] + 1.0));
      drawTags.push(() => { if (k <= 0) return; g.save(); g.strokeStyle = CSS.lime; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 30, y - 12); g.lineTo(x - 30 + 12 * Math.min(1, k * 2), y - 12 + 12 * Math.min(1, k * 2)); if (k > .5) g.lineTo(x - 18 + 28 * (k - .5) * 2, y - 26 * (k - .5) * 2); g.stroke(); g.restore(); }); }
    drawTags.push(() => srcNote(t, ss(seg(t, B.arch, B.arch + .4)) * (1 - ss(seg(t, B.n60 - .3, B.n60 - .1))), 'UCL ARCHITECTURE · PROF. ALAN PENN · 2011'));
    const n = Math.round(60 * eio(seg(t, B.n60 - .1, B.n60 + .9)));
    drawTags.push(() => tag(CX, 480, [n + '%'], { a: ss(seg(t, B.n60 - .2, B.n60 + .1)), px: 92, inv: true, sub: 'NOT PLANNED' }));
    const [tx, ty] = projObj(T, .9); drawTags.push(() => burst(tx, ty, t, B.n60 + .9));
  }

  if (S === 3) { // stuck at a corner: he grabs a vase off a shelf, looks back, and the way back is a wall
    const u = seg(t, SC[3], SC[4]);
    const P = PEOPLE[0], T = TRO[0]; pushRig(P, T, 0, 0, 0);
    for (let i = 0; i < SLOTS.length; i++) if (i !== 4) putItem(T, i, 1);
    wallAt(1, 1.3, -1.6, 2.6);
    const shut = sp(seg(t, B.cant, B.cant + .6)); wallAt(2, lerp(1.9, 0, Math.min(1, shut)), -2.6, 2.2, R90);
    place(SHELF[0], -1.0, 0, .7, R90); look(SHELF[0], 1, 1, 0);
    const sy = SHELF[0].userData.y;
    [0, 1, 2, 3].forEach(i => { const o = SVASE[i]; place(o, -1.0, sy[2], .4 + i * .2); look(o, 1, 1, 0); });
    // grab: the right arm swings to the shelf, vase 1 arcs into the basket
    const reach = ss(seg(t, B.grab - .2, B.grab + .2)) * (1 - ss(seg(t, B.see + .1, B.see + .5)));
    P.userData.AL.rotation.x = -1.2 - .3 * reach; P.userData.AL.rotation.z = -.9 * reach; P.userData.I.rotation.y = -.35 * reach;
    const fly = eio(seg(t, B.see - .05, B.see + .55)); const V = SVASE[1], a0 = new THREE.Vector3(-1.0, sy[2], .6), a1 = slotWorld(T, 4);
    V.position.lerpVectors(a0, a1, fly); V.position.y += Math.sin(fly * Math.PI) * .35; look(V, 1, 1.2, ss(seg(t, B.grab - .1, B.grab + .2)));
    // look back
    const lb = ss(seg(t, B.cant - .25, B.cant + .2)); P.userData.head.rotation.y = 1.1 * lb; P.userData.I.rotation.y += .4 * lb;
    look(WALLS[2], 1, 1 + .5 * ss(seg(t, B.back, B.back + .3)), ss(seg(t, B.back, B.back + .3)));
    setCam(-.3, .95, -.2, lerp(30, 20, eio(u)) + 8 * lb, lerp(12, 15, u), lerp(6.8, 7.4, eio(u)), 40);
    const [vx, vy] = projObj(V, .15); glows.push(() => halo(vx, vy, 120, .55 * ss(seg(t, B.grab, B.grab + .3)) * (1 - lb), true));
    drawTags.push(() => tag(CX, 420, ['grab it now'], { a: ss(seg(t, B.grab, B.grab + .3)) * (1 - ss(seg(t, B.cant - .2, B.cant))), px: 60, inv: true }));
    drawTags.push(() => tag(CX, 420, ['NO WAY BACK'], { a: ss(seg(t, B.back - .1, B.back + .2)), px: 64, inv: true }));
  }

  if (S === 5) { // a small shop: she asks where to book online; the owner shrugs; the giant phone shows a maze of links; she walks out
    const u = seg(t, SC[5], SC[6]);
    place(CNT, .4, 0, -.7); look(CNT, .95, 1, 0);
    const O = PEOPLE[1]; place(O, .6, 0, -1.35, -.25); look(O, 1, 1, 0);
    const leave = ss(seg(t, B.wander - .1, B.wander + .4)), walk = eio(seg(t, B.wander + .3, SC[6] - .1));
    const C = PEOPLE[2]; place(C, lerp(-.35, -3.8, walk), 0, lerp(.75, 2.0, walk), lerp(.6, -R90, leave)); look(C, 1, 1, 0);
    if (leave < .5) oneHandPhone(C, PHS[0], ss(seg(t, B.hi, B.hi + .3)) * (1 - ss(seg(t, B.cont, B.cont + .3)))); else walkPose(C, t * 7, 1);
    const shrug = ss(seg(t, B.cont, B.cont + .3)); O.userData.AR.rotation.z = .5 * shrug; O.userData.AL.rotation.z = -.5 * shrug; O.userData.head.rotation.z = .15 * shrug;
    place(BPH, -1.55, 0, -.6, .3); BPH.userData.clean.visible = false; look(BPH, 1, 1, 0);
    BPH.userData.mb.forEach((b, i) => { const k = sp(seg(t, B.hi + .2 + i * .06, B.hi + .5 + i * .06)); b.scale.set(Math.max(.001, k), Math.max(.001, k), 1); look(b, 1, 1, 0); });
    const push = eio(seg(t, B.cont - .1, B.onl));
    setCam(lerp(-.4, -.9, push), 1.25, -.2, lerp(-6, 8, eio(u)), lerp(10, 7, u), lerp(9.4, 8.0, push), 40);
    const [bx, by] = projObj(BPH, 1.3);
    drawTags.push(() => tag(bx + 60, by - 360, ['contact page?'], { a: ss(seg(t, B.cont + .3, B.cont + .6)) * (1 - ss(seg(t, B.onl - .1, B.onl + .2))), px: 46, anchor: [bx, by - 120] }));
    drawTags.push(() => tag(CX, 440, ['THEY LEAVE'], { a: ss(seg(t, B.leave - .1, B.leave + .2)), px: 64, inv: true }));
  }

  if (S === 6) { // the giant phone shows one clear path down to BOOK; she taps it, the owner's phone lights up
    const u = seg(t, SC[6], DUR);
    setCam(-.3, 1.7, -.6, lerp(-8, 4, eio(u)), lerp(5, 8, u), lerp(8.2, 7.6, eio(u)), 40);
    place(BPH, -.45, 0, -.9, .15); look(BPH, 1, 1, 0); const U = BPH.userData; U.maze.visible = false; U.clean.visible = true;
    U.rb.forEach((r, i) => { const k = sp(seg(t, B.mb + .1 + i * .15, B.mb + .5 + i * .15)); r.scale.set(Math.max(.001, k), 1, 1); });
    const C = PEOPLE[2]; place(C, .45, 0, -.15, -2.0); look(C, 1, 1, 0);
    const pr = ss(seg(t, B.btn - .3, B.btn)); C.userData.AR.rotation.x = -1.15 * pr;
    const hit = ss(seg(t, B.btn, B.btn + .15)); look(U.btn, 1, 1 + .4 * hit, Math.max(hit, .35 * ss(seg(t, B.clear, B.clear + .3))));
    const O = PEOPLE[1]; place(O, -1.35, 0, -.7, .6); look(O, 1, 1, 0); oneHandPhone(O, PHS[1], ss(seg(t, B.btn + .3, B.btn + .6)));
    // the one clear path: a lime line from the header straight down to the button
    BPH.updateWorldMatrix(true, true); const pk = eio(seg(t, B.clear - .1, B.btn));
    const a = new THREE.Vector3(.4, 1.8, .07).applyMatrix4(BPH.matrixWorld), b = new THREE.Vector3(.4, lerp(1.8, .7, pk), .07).applyMatrix4(BPH.matrixWorld);
    PATHL.visible = pk > 0; PATHL.geometry.setPositions([a.x, a.y, a.z, b.x, b.y, b.z]); PATHL.material.color.copy(_cl); PATHL.material.opacity = 1;
    drawTags.push(printAt(BPH, new THREE.Vector3(0, .6, .09), 'BOOK', 36, ss(seg(t, B.mb + .5, B.mb + .8)), hit));
    const [bx, by] = projObj(U.btn, .62); drawTags.push(() => burst(bx, by, t, B.btn + .05));
    const [px, py] = projObj(PHS[1], 0); glows.push(() => halo(px, py, 130, .7 * ss(seg(t, B.btn + .3, B.btn + .6)), true));
    const sw = ss(seg(t, B.send - .25, B.send)), A1 = 1 - sw;
    drawTags.push(() => { g.save(); g.globalAlpha = ss(seg(t, B.mb - .1, B.mb + .2)) * A1; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 30px Jost'; g.letterSpacing = '5px'; g.fillText('MOODBOD BUILDS', CX, 340); g.restore(); });
    drawTags.push(() => headline(['websites with one clear path,', 'straight to BOOK.'], 410, 54, ['one clear path,', null], [ss(seg(t, B.mb + .3, B.mb + .6)) * A1, ss(seg(t, B.str, B.str + .3)) * A1]));
    drawTags.push(() => headline(['Send this to the friend', 'who only went in', 'for a lamp.'], 360, 58, [null, null, 'for a lamp.'], [sw, sw, ss(seg(t, B.lamp2 - .1, B.lamp2 + .2))]));
    const tl = LINES.filter(l => l.sc === 6).at(-1), t0 = tl.start + tl.dur, hA = ss(seg(t, t0 + .05, t0 + .45));
    drawTags.push(() => {
      const font = '46px Serif', h = '@moodbod.agency', w = textW(h, font);
      g.save(); g.globalAlpha = Math.max(hA, 0); g.textAlign = 'center'; g.font = '600 24px Jost'; g.letterSpacing = '4px'; g.fillStyle = CSS.ink; g.fillText('FOLLOW FOR MORE', CX, 590); g.letterSpacing = '0px';
      g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(CX - w / 2 - 16, 608, w + 32, 58, 12); g.fill();
      g.font = font; g.fillStyle = '#111'; g.fillText(h, CX, 651); g.restore();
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
  g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(244,241,234,${a * .8})`; g.lineWidth = 3; g.lineCap = 'round';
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
