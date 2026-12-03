// Couch Store: Cyber Monday 2026 (Adobe, 1 Dec 2026) — decoy-3d format, Minecraft people, Roblox props.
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



// ------------------------------------------------------------------ objects (metres; people are Minecraft-proportion pawns; a few Roblox-style oversized props)
const R90 = Math.PI / 2; const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function ringXY(r, n = 28, cx = 0, cy = 0, z = 0, a0 = 0, a1 = Math.PI * 2) { const p = []; for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z, cx + Math.cos(b) * r, cy + Math.sin(b) * r, z); } return p; }
function L(p, w = 1.6, o = .9) { const l = segs(p, w, o); l.userData.base = o; return l; }
function card() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.4, .56, .02), 2.4)); const p = [...ringXY(.085, 22, 0, .1, .012), ...ringXY(.15, 18, 0, -.1, .012, .25, Math.PI - .25)]; [-.15, -.19].forEach((y, i) => p.push(-.14, y, .012, i ? .04 : .12, y, .012)); G.add(L(p)); return G; }
function phoneR() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.075, .155, .009), 2.2)); const p = []; const w = .03, h = .065, z = .006; p.push(-w, -h, z, w, -h, z, w, -h, z, w, h, z, w, h, z, -w, h, z, -w, h, z, -w, -h, z); G.add(L(p, 1.4, .8)); return G; }
function handPos(P, side = 'AR') { P.updateWorldMatrix(true, true); return P.userData[side].localToWorld(new THREE.Vector3(0, -11 * PX, 0)); }
function sitPose(P) { P.userData.L.rotation.x = -R90; P.userData.R.rotation.x = -R90; }
function couch() { // 2 m three-seat sofa
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(2.0, .3, .85).translate(0, .25, 0), 2.4));
  G.add(obj(new THREE.BoxGeometry(2.0, .5, .2).translate(0, .65, -.33), 2.4));
  [-.95, .95].forEach(x => G.add(obj(new THREE.BoxGeometry(.18, .6, .85).translate(x, .3, 0), 2.2)));
  G.add(L([-.32, .401, -.2, -.32, .401, .42, .32, .401, -.2, .32, .401, .42, -.32, .62, -.229, -.32, .88, -.229, .32, .62, -.229, .32, .88, -.229], 1.3, .6));
  [-.8, .8].forEach(x => [-.32, .32].forEach(z => G.add(obj(new THREE.BoxGeometry(.06, .1, .06).translate(x, .05, z), 1.6))));
  return G;
}
function lamp() { const G = new THREE.Group(); G.add(obj(new THREE.CylinderGeometry(.16, .16, .03, 20).translate(0, .015, 0), 2, 20)); G.add(obj(new THREE.CylinderGeometry(.015, .015, 1.45, 6).translate(0, .74, 0), 1.6, 20)); G.add(obj(new THREE.CylinderGeometry(.13, .24, .3, 20, 1, true).translate(0, 1.55, 0), 2.2, 20)); return G; }
function wall(w = 4.2, h = 2.7) { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(w, h, .1).translate(0, h / 2, 0), 2.4)); G.add(L([-w / 2, .1, .052, w / 2, .1, .052], 1.3, .6)); return G; }
function wallClock() { // 60 cm wall clock with hour, minute and second hands
  const G = new THREE.Group(); G.add(obj(new THREE.CylinderGeometry(.3, .3, .05, 40).rotateX(R90), 2.4, 20));
  const p = []; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, r0 = k % 3 ? .24 : .21; p.push(Math.sin(a) * r0, Math.cos(a) * r0, .03, Math.sin(a) * .27, Math.cos(a) * .27, .03); } G.add(L(p, 1.8, .9));
  const hand = (len, w) => { const H = new THREE.Group(); H.position.z = .035; H.add(obj(new THREE.BoxGeometry(w, len, .008).translate(0, len / 2 - .03, 0), 1.8)); G.add(H); return H; };
  G.userData.h = hand(.15, .025); G.userData.m = hand(.23, .018); G.userData.s = hand(.25, .006); return G;
}
function setClock(C, hours) { const h = hours % 12; C.userData.h.rotation.z = -h / 12 * Math.PI * 2; C.userData.m.rotation.z = -(hours * 60 % 60) / 60 * Math.PI * 2; C.userData.s.rotation.z = -(hours * 3600 % 60) / 60 * Math.PI * 2; }
function coin() { return obj(new THREE.CylinderGeometry(.09, .09, .02, 20).rotateX(R90), 2, 20); }
function note() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.26, .12, .004), 1.8)); G.add(L(ringXY(.035, 14, 0, 0, .004), 1.2, .8)); return G; }
function printer() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.9, .55, .8).translate(0, .275, 0), 2.6)); G.add(obj(new THREE.BoxGeometry(.7, .04, .1).translate(0, .56, .25), 2)); G.add(L([-.3, .3, .401, .3, .3, .401, -.3, .22, .401, .1, .22, .401], 1.4, .7)); return G; }
function receipt(len, t) { // a long paper strip rising out of the printer slot, curling; printed lines across it
  const p = [], N = 60, wd = .62; let prev = null;
  for (let i = 0; i <= N; i++) { const s = len * i / N, x = Math.sin(s * .9 + t * .8) * .25 * Math.min(1, s / 1.5), z = .25 + Math.sin(s * .6) * .2 * Math.min(1, s / 2), y = .58 + s;
    const a = [x - wd / 2, y, z], b = [x + wd / 2, y, z];
    if (prev) { p.push(...prev[0], ...a, ...prev[1], ...b); }
    if (i % 3 === 0 && i > 0) p.push(x - wd / 2 + .08, y, z, x + wd / 2 - .08 - (i % 2) * .15, y, z);
    prev = [a, b]; }
  return p;
}
function house() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.4, .3, .36).translate(0, .15, 0), 1.8)); const sh = new THREE.Shape(); sh.moveTo(-.23, 0); sh.lineTo(.23, 0); sh.lineTo(0, .17); sh.lineTo(-.23, 0); G.add(obj(new THREE.ExtrudeGeometry(sh, { depth: .4, bevelEnabled: false }).translate(0, .3, -.2), 1.8, 20)); G.add(obj(new THREE.BoxGeometry(.08, .16, .01).translate(-.1, .08, .185), 1.4)); const w = obj(new THREE.BoxGeometry(.1, .08, .01).translate(.08, .17, .185), 1.4); G.add(w); G.userData.win = w; return G; }
function awning() { // shop awning + sign board above the couch (Roblox-style joke: the couch is a store)
  const G = new THREE.Group(); const aw = new THREE.Group(); aw.position.set(0, 2.25, .1); aw.rotation.x = .45; G.add(aw);
  aw.add(obj(new THREE.BoxGeometry(2.4, .05, .8).translate(0, 0, .4), 2.4)); const p = []; for (let k = 1; k < 8; k++) { const x = -1.2 + k * .3; p.push(x, .03, 0, x, .03, .8); } aw.add(L(p, 1.6, .8));
  const sign = obj(new THREE.BoxGeometry(1.6, .4, .06).translate(0, 2.7, 0), 2.6); G.add(sign); G.userData.sign = sign;
  [-1.15, 1.15].forEach(x => G.add(obj(new THREE.BoxGeometry(.05, 2.25, .05).translate(x, 1.125, .55), 1.8)));
  return G;
}
function parcel() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.7, .45, .5).translate(0, .225, 0), 2.6)); G.add(L([-.35, .451, 0, .35, .451, 0], 2, 1)); const flap = (s) => { const H = new THREE.Group(); H.position.set(0, .45, s * .25); H.add(obj(new THREE.BoxGeometry(.7, .01, .25).translate(0, 0, -s * .125), 2)); G.add(H); return H; }; G.userData.f1 = flap(1); G.userData.f2 = flap(-1); return G; }
function tube() { const G = new THREE.Group(); G.add(obj(new THREE.CylinderGeometry(.075, .11, .42, 12).translate(0, .21, 0), 2, 20)); G.add(obj(new THREE.CylinderGeometry(.04, .04, .06, 10).translate(0, -.03, 0), 1.8, 20)); G.add(obj(new THREE.BoxGeometry(.22, .02, .02).translate(0, .43, 0), 1.8)); return G; } // oversized (Roblox) toothpaste tube

const WALL = wall(); scene.add(WALL);
const SOFA = couch(); scene.add(SOFA);
const LAMP = lamp(); scene.add(LAMP);
const CLK = wallClock(); scene.add(CLK);
const COINS = Array.from({ length: 26 }, (_, i) => { const o = i % 3 ? coin() : note(); scene.add(o); return o; });
const PRN = printer(); scene.add(PRN);
const RCP = segs(receipt(1, 0), 1.6, .95); RCP.userData.base = .95; scene.add(RCP);
const TOWN = Array.from({ length: 30 }, () => { const o = house(); scene.add(o); return o; });
const AWN = awning(); scene.add(AWN);
const BOX = parcel(); scene.add(BOX);
const TUBES = Array.from({ length: 14 }, () => { const o = tube(); scene.add(o); return o; });
const PH = Array.from({ length: 3 }, () => { const o = phoneR(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 3 }, () => { const p = pawn(1); scene.add(p); return p; });

// ------------------------------------------------------------------ beats
const B = {
  mon: at('On Monday night'), spent: at('$17.5'), minute: at('Every minute'),
  cyber: at('It was Cyber'), b156: at('$15.6'), record: at('A new record'),
  lunch: at("wasn't at lunch"), night: at('8 to 10'), p59: at('59%'), phones: at('from phones'),
  store: at('The biggest store'), couchW: at('a couch'),
  sale: at('What did you get'), tooth: at('Toothpaste.'), lot: at('A lot of'), hyg: at('Hygiene'), p320: at('320%'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [WALL, SOFA, LAMP, CLK, ...COINS, PRN, RCP, ...TOWN, AWN, BOX, ...TUBES, ...PH, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); }); PEOPLE.forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); }); }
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
const SEATY = .4 - 12 * PX; // pawn origin height when sitting on the 0.4 m seat
// the living room at night: wall, sofa, lamp, clock, a person on the sofa holding a big phone in both hands
function room(t, k = 1) {
  place(WALL, 0, 0, -.65); look(WALL, .55, 1, 0);
  place(SOFA, 0, 0, 0); look(SOFA, 1, 1, 0);
  place(LAMP, -1.35, 0, -.25); look(LAMP, .9, 1, 0);
  place(CLK, .7, 1.85, -.59); look(CLK, 1, 1, 0); setClock(CLK, 21 + (t * 60) / 3600);
  const P = PEOPLE[0]; place(P, .15, SEATY, .02, 0); sitPose(P); look(P, 1, 1, 0);
  P.userData.AR.rotation.x = -1.1; P.userData.AL.rotation.x = -1.1; P.userData.AR.rotation.z = -.28; P.userData.AL.rotation.z = .28; P.userData.head.rotation.x = .25;
  const a = handPos(P), b = handPos(P, 'AL'), ph = PH[0];
  place(ph, (a.x + b.x) / 2, a.y + .1, a.z + .02, 0); ph.scale.setScalar(3.2); ph.rotation.x = -.5; look(ph, 1, 1.2, k);
  return { P, ph };
}
function money(t, from, t0, rate, spread = 1) { // coins and notes fly out of the phone in arcs, staggered
  COINS.forEach((C, i) => {
    const per = 1 / rate, ph = ((t - t0 - i * per / COINS.length * 26) % (per * 26) + per * 26) % (per * 26) / (per * 26) * 2.2; if (t < t0 + i * .05) return;
    const u = clamp(ph / 1.6); if (u >= 1) return;
    const ang = (hash(i) - .5) * 2.4 * spread;
    place(C, from.x + Math.sin(ang) * u * 1.6, from.y + u * 2.2 - u * u * 1.0, from.z + Math.cos(ang) * u * .9, u * 9 + i); C.rotation.x = u * 7;
    C.scale.setScalar(Math.max(.001, sp(clamp(u * 5)) * (1 - ss(seg(u, .8, 1))))); look(C, 1, 1, i % 4 === 0 ? 1 : 0);
  });
}

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // 9 pm, sofa, a big phone; money pours out of it; the clock's minute hand ticks on 'every minute'
    const u = seg(t, 0, SC[1]);
    setCam(0, 1.15, 0, lerp(-16, 6, eio(u)), lerp(6, 9, u), lerp(6.4, 5.6, eio(u)), 38);
    const { ph } = room(t);
    const pw = new THREE.Vector3(); ph.getWorldPosition(pw);
    money(t, pw, -1.2, 6 + 10 * ss(seg(t, B.spent, B.spent + 1)));
    const [lx, ly] = proj(-1.35, 1.55, -.25); glows.push(() => halo(lx, ly, 160, .35, false));
    const [px, py] = projObj(ph, 0); glows.push(() => halo(px, py, 120, .6, true));
    const tick = ss(seg(t, B.minute, B.minute + .25)); look(CLK, 1, 1 + tick * .4, tick);
    const [kx, ky] = projObj(CLK, 0); drawTags.push(() => burst(kx, ky, t, B.minute));
    drawTags.push(() => headline(['On Monday night, Americans', 'spent $17.5 million.', 'Every minute.'], 360, 60, [null, '$17.5 million.', 'Every minute.'], [1, 1, ss(seg(t, B.minute, B.minute + .2))]));
  }

  if (S === 1) { // an oversized receipt printer spits a receipt into the sky; a person looks up at it
    const u = seg(t, SC[1], SC[2]);
    const len = lerp(.3, 7.5, eio(seg(t, SC[1] - .1, B.record + .4)));
    setCam(0, lerp(1.2, 2.6, eio(seg(t, B.b156 - .5, B.record + .4))), 0, lerp(14, -6, eio(u)), lerp(4, 14, u), lerp(6.2, 8.4, eio(u)), 40);
    place(PRN, 0, 0, 0); look(PRN, 1, 1, 0);
    RCP.visible = true; RCP.geometry.setPositions(receipt(len, t)); RCP.position.set(0, 0, 0); look(RCP, 1, 1, ss(seg(t, B.record, B.record + .3)) * .8);
    const P = PEOPLE[0]; place(P, -1.0, 0, .7, .5); look(P, 1, 1, 0); P.userData.head.rotation.x = -.5; P.userData.AR.rotation.z = .35; P.userData.AL.rotation.z = -.35;
    const [tx, ty] = proj(0, .6 + len * .8, .3);
    drawTags.push(() => tag(CX, 640, ['$15,600,000,000'], { a: ss(seg(t, B.b156, B.b156 + .3)), px: 70, inv: true, sub: 'CYBER MONDAY 2026 · US ONLINE' }));
    drawTags.push(() => tag(CX, 800, ['new record'], { a: ss(seg(t, B.record, B.record + .2)), px: 50 }));
    drawTags.push(() => burst(CX, 560, t, B.record));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)), 'ADOBE ANALYTICS · 1 DEC 2026'));
  }

  if (S === 2) { // a neighbourhood at night: windows stay dark at lunch, then light up 8-10 pm; 59% glow lime (phones)
    const u = seg(t, SC[2], SC[3]);
    setCam(0, .7, -.8, lerp(-14, 10, eio(u)), lerp(18, 28, u), lerp(7.4, 9.0, eio(u)), 38);
    const evening = ss(seg(t, B.night - .1, B.night + 1.2)), ph = ss(seg(t, B.p59, B.p59 + .8));
    TOWN.forEach((Hh, i) => {
      const r = Math.floor(i / 6), c = i % 6; place(Hh, (c - 2.5) * .95 + (r % 2) * .2, 0, -r * .95 + 1.2, (hash(i) - .5) * .5); Hh.scale.setScalar(1.6); look(Hh, 1 - r * .1, 1, 0);
      const on = clamp(evening * 3 - (c * .12 + r * .2)); const isPhone = hash(i * 3.1) < .59;
      look(Hh.userData.win, .3 + .7 * on, 1 + on, isPhone ? ph * on : 0);
      if (on > .5 && isPhone && ph > .2) { const [wx, wy] = projObj(Hh.userData.win, .27); glows.push(() => halo(wx, wy, 40, ph * .5, true)); }
    });
    drawTags.push(() => tag(CX, 600, ['12 pm'], { a: ss(seg(t, B.lunch, B.lunch + .2)) * (1 - ss(seg(t, B.night - .2, B.night))), px: 60 }));
    drawTags.push(() => tag(CX, 600, ['8 pm to 10 pm'], { a: ss(seg(t, B.night, B.night + .2)) * (1 - ss(seg(t, B.p59 - .2, B.p59))), px: 60, inv: true, sub: 'THE PEAK' }));
    drawTags.push(() => tag(CX, 600, ['59% on phones'], { a: ss(seg(t, B.p59, B.p59 + .2)), px: 64, inv: true, sub: '$9.2 BILLION' }));
  }

  if (S === 3) { // pull back: the sofa has a shop awning and a sign. The biggest store in the world.
    const u = seg(t, SC[3], SC[4]), pb = eio(seg(t, SC[3], B.couchW + .4));
    setCam(.15, lerp(1.0, 1.55, pb), 0, lerp(8, -8, eio(u)), lerp(8, 10, u), lerp(5.4, 7.2, pb), 38);
    const { ph } = room(t);
    const pw = new THREE.Vector3(); ph.getWorldPosition(pw); money(t, pw, SC[3] - 1, 4, .8);
    place(AWN, 0, 0, -.25); const dn = sp(seg(t, B.store, B.store + .5)); AWN.position.y = lerp(1.8, 0, dn); look(AWN, 1, 1, 0); look(AWN.userData.sign, 1, 1.3, ss(seg(t, B.couchW, B.couchW + .3)));
    const [sx, sy] = projObj(AWN.userData.sign, 2.7);
    drawTags.push(() => tag(sx, sy + 40, ['OPEN · 9 PM'], { a: ss(seg(t, B.store + .3, B.store + .6)), px: 46, inv: true }));
    drawTags.push(() => burst(sx, sy, t, B.couchW + .1));
  }

  if (S === 4) { // two friends and a delivery box; the box opens and oversized toothpaste tubes burst out
    const u = seg(t, SC[4], SC[5]);
    setCam(0, 1.0, 0, lerp(-10, 8, eio(u)), lerp(8, 12, u), lerp(6.8, 6.2, eio(u)), 38);
    const A = PEOPLE[0], M = PEOPLE[1]; place(A, -1.0, 0, .1, .9); place(M, 1.0, 0, .1, -.9); look(A, 1, 1, 0); look(M, 1, 1, 0);
    A.userData.head.rotation.x = .25 * ss(seg(t, B.tooth, B.tooth + .3));
    const open = sp(seg(t, B.tooth - .1, B.tooth + .3)); place(BOX, 0, 0, .3, .2); look(BOX, 1, 1, 0); BOX.userData.f1.rotation.x = 2.2 * open; BOX.userData.f2.rotation.x = -2.2 * open;
    const shrug = ss(seg(t, B.lot, B.lot + .3)); M.userData.AR.rotation.x = -.9 * open * (1 - shrug) - .4 * shrug; M.userData.AL.rotation.x = -.9 * open * (1 - shrug) - .4 * shrug;
    M.userData.AR.rotation.z = .7 * shrug; M.userData.AL.rotation.z = -.7 * shrug; // hands into the box, then a shrug
    TUBES.forEach((T, i) => {
      const t0 = B.tooth + .15 + i * .12, k = clamp((t - t0) / .9); if (t < t0) return;
      const ang = (i * 2.399) % (Math.PI * 2), r = .25 + (i % 4) * .12, land = V3(Math.cos(ang) * r * 1.3, 0, .3 + Math.sin(ang) * r * .8);
      const x = lerp(0, land.x, k), z = lerp(.3, land.z, k), y = .45 + Math.sin(k * Math.PI) * (1.0 + (i % 3) * .25) * (1 - k * .2) - (k > .5 ? (k - .5) * .9 : 0);
      place(T, x, Math.max(.05 + (i % 3) * .08, y), z, i); T.rotation.z = k < 1 ? k * 6 + i : R90; T.rotation.x = k < 1 ? k * 3 : 0;
      look(T, 1, 1, i % 5 === 0 ? 1 : 0);
    });
    const [ax, ay] = projObj(A, 1.9), [mx, my] = projObj(M, 1.9);
    drawTags.push(() => tag(ax, ay - 70, ['on sale?'], { a: ss(seg(t, B.sale, B.sale + .2)) * (1 - ss(seg(t, B.hyg - .2, B.hyg))), px: 46, anchor: [ax, ay] }));
    drawTags.push(() => tag(mx, my - 70, ['toothpaste'], { a: ss(seg(t, B.tooth, B.tooth + .2)) * (1 - ss(seg(t, B.hyg - .2, B.hyg))), px: 46, inv: true, anchor: [mx, my] }));
    drawTags.push(() => tag(CX, 620, ['+320%'], { a: ss(seg(t, B.p320, B.p320 + .2)), px: 90, inv: true, sub: 'HYGIENE PRODUCTS · VS OCTOBER' }));
    drawTags.push(() => burst(CX, 540, t, B.p320));
  }

  if (S === 5) { // CTA: the sofa at night, phone glow, money drifting
    const u = seg(t, SC[5], DUR);
    setCam(0, 1.7, 0, lerp(-10, 4, eio(u)), lerp(10, 13, u), lerp(7.0, 6.4, eio(u)), 36);
    const { ph } = room(t); WALL.visible = false; CLK.visible = false; const pw = new THREE.Vector3(); ph.getWorldPosition(pw); money(t, pw, SC[5] - 1, 4, .7);
    const [px, py] = projObj(ph, 0); glows.push(() => halo(px, py, 140, .6, true));
    const head = 'Send this to the friend who does all their shopping in bed.';
    const font = '72px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 5);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
      ls.forEach((ln, li) => {
        const lw = textW(ln, font); let x = CX - lw / 2; const y = 380 + li * 84;
        for (const w of ln.split(' ')) {
          const kk = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * kk / head.length;
          const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = kk >= head.indexOf('in bed') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
          x += textW(w + ' ', font); wi++;
        }
      });
      g.restore(); });
    const t0 = tl.start + tl.dur + .1, hA = ss(seg(t, t0 + .3, t0 + .7));
    drawTags.push(() => {
      const font = '54px Serif', h = '@moodbod.agency', w = textW(h, font);
      g.save(); g.globalAlpha = hA; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 24px Jost'; g.letterSpacing = '4px'; g.fillText('FOLLOW FOR MORE', CX, 1405); g.letterSpacing = '0px';
      g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(CX - w / 2 - 16, 1424, w + 32, 66, 12); g.fill();
      g.font = font; g.fillStyle = '#111'; g.fillText(h, CX, 1473); g.restore();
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
