// Ask the Bot: AI-referred shoppers (Adobe, Thanksgiving/Black Friday 2026; Apr 2026 readability) -> AI cannot recommend what it cannot read -> Moodbod builds websites people and AI can read.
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
function shopfront() { // 2.4 m wide shop: 2.8 m walls, 2 m door, window, awning, sign board
  const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(2.4, 2.8, 1.2).translate(0, 1.4, 0), 2.4));
  G.add(obj(new THREE.BoxGeometry(.95, 2.0, .05).translate(-.55, 1.0, .61), 2));
  const win = obj(new THREE.BoxGeometry(.8, .9, .05).translate(.6, 1.35, .61), 1.8); G.add(win);
  const aw = obj(new THREE.BoxGeometry(2.6, .06, .7).translate(0, 0, .35), 2.2); aw.position.set(0, 2.25, .6); aw.rotation.x = .4; G.add(aw);
  const sign = obj(new THREE.BoxGeometry(1.8, .4, .06).translate(0, 2.55, .64), 2.4); G.add(sign);
  G.userData.sign = sign; G.userData.win = win; G.userData.aw = aw; return G;
}
function bag() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.34, .4, .16).translate(0, -.32, 0), 2)); G.add(L(ringXY(.09, 12, 0, -.12, 0, 0, Math.PI), 1.6, .9)); return G; }
function robot() { // the chatbot: a Minecraft-proportion robot with an antenna and a visor
  const P = pawn(1); const hd = P.userData.head;
  hd.add(obj(new THREE.BoxGeometry(.03, .22, .03).translate(0, 8 * PX + .11, 0), 1.8)); const tip = obj(new THREE.BoxGeometry(.09, .09, .09).translate(0, 8 * PX + .26, 0), 2); hd.add(tip);
  const vis = obj(new THREE.BoxGeometry(7 * PX, 2 * PX, .04).translate(0, 4.2 * PX, 4 * PX + .02), 2); hd.add(vis);
  P.userData.vis = vis; P.userData.tip = tip; return P;
}
function bubble() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.9, .5, .08), 2.4)); const sh = new THREE.Shape(); sh.moveTo(-.25, 0); sh.lineTo(-.05, 0); sh.lineTo(-.3, -.22); sh.lineTo(-.25, 0); G.add(obj(new THREE.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: false }).translate(0, -.25, -.04), 2, 20)); const dots = []; for (let k = 0; k < 3; k++) { const d = obj(new THREE.BoxGeometry(.09, .09, .02).translate(-.22 + k * .22, 0, .05), 1.8); G.add(d); dots.push(d); } G.userData.dots = dots; return G; }
function magnifier() { const G = new THREE.Group(); G.add(obj(new THREE.TorusGeometry(.3, .045, 6, 16), 2.4, 30)); G.add(obj(new THREE.BoxGeometry(.08, .5, .08).translate(0, -.55, 0), 2)); return G; }
function webPage() { // a 2.6 m product page standing on two feet: image, title, text lines, price, button. The bottom third can go "unreadable"
  const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(2.0, 2.6, .08).translate(0, 1.6, 0), 2.6));
  [-.6, .6].forEach(x => G.add(obj(new THREE.BoxGeometry(.14, .3, .5).translate(x, .15, 0), 2)));
  const img = obj(new THREE.BoxGeometry(1.6, .8, .03).translate(0, 2.35, .055), 2.2); G.add(img);
  const title = obj(new THREE.BoxGeometry(1.2, .13, .03).translate(-.2, 1.75, .055), 2); G.add(title);
  const lines = L([-.8, 1.5, .06, .7, 1.5, .06, -.8, 1.36, .06, .5, 1.36, .06, -.8, 1.22, .06, .75, 1.22, .06], 1.4, .7); G.add(lines);
  const low = new THREE.Group(); G.add(low); // the bottom third: price, size buttons, add-to-cart
  low.add(obj(new THREE.BoxGeometry(.55, .18, .03).translate(-.52, .98, .055), 2));
  for (let k = 0; k < 4; k++) low.add(obj(new THREE.BoxGeometry(.24, .18, .03).translate(-.6 + k * .32, .7, .055), 1.6));
  const btn = obj(new THREE.BoxGeometry(1.4, .24, .04).translate(0, .42, .06), 2.2); low.add(btn);
  const p = [], z = .1, x0 = -.98, x1 = .98, y0 = .32, y1 = 1.1, n = 18; const dash = (a, b) => { for (let k = 0; k < n; k += 2) { const s0 = k / n, s1 = (k + 1) / n; p.push(a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0, z, a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1, z); } };
  dash([x0, y0], [x1, y0]); dash([x1, y0], [x1, y1]); dash([x1, y1], [x0, y1]); dash([x0, y1], [x0, y0]);
  const ghost = L(p, 2.4, 1); G.add(ghost);
  G.userData.img = img; G.userData.title = title; G.userData.low = low; G.userData.btn = btn; G.userData.ghost = ghost; return G;
}
function counter() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(2.2, 1.0, .6).translate(0, .5, 0), 2.6)); G.add(obj(new THREE.BoxGeometry(.4, .25, .35).translate(.65, 1.125, 0), 2.2)); return G; }

const SHOPS = Array.from({ length: 4 }, () => { const o = shopfront(); scene.add(o); return o; });
const BAGS = Array.from({ length: 4 }, () => { const o = bag(); scene.add(o); return o; });
const BOT = robot(); scene.add(BOT);
const BUB = bubble(); scene.add(BUB);
const MAG = magnifier(); scene.add(MAG);
const PAGE = webPage(); scene.add(PAGE);
const CNT = counter(); scene.add(CNT);
const PHS = Array.from({ length: 6 }, () => { const o = phoneR(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 6 }, () => { const p = pawn(1); scene.add(p); return p; });
const PAL = [[0x3fa7a0, 0x3b4f9a, 0xe0b48a], [0xe8743b, 0x2f3a5a, 0x8d5a3b], [0xd94f70, 0x3a3a46, 0xc68e64], [0x6c8ef0, 0x4a3b2e, 0xf0c8a0], [0xf2c14e, 0x2e4a3a, 0x7a4b30], [0x8e6cc8, 0x333344, 0xd8a57c]];
if (COLOR) {
  PAL.forEach(([shirt, pants, skin], i) => { const P = PEOPLE[i]; paint(P.userData.I.children[0], shirt); paint(P.userData.head, skin); paint(P.userData.L, pants); paint(P.userData.R, pants); paint(P.userData.AL, shirt); paint(P.userData.AR, shirt); });
  paint(BOT, 0x9aa3ad); paint(BOT.userData.head, 0xc7ced6); paint(BOT.userData.vis, 0xd6f25a); paint(BOT.userData.tip, 0xd6f25a);
  const SC = [[0xe9dcc6, 0xd94f70], [0xd8e6ef, 0x3fa7a0], [0xf3e3c3, 0xe8743b], [0xe4ddf0, 0x6c8ef0]];
  SHOPS.forEach((S, i) => { paint(S, SC[i][0]); paint(S.children[1], 0x6b4226); paint(S.userData.win, 0x9fd3e8); paint(S.userData.aw, SC[i][1]); paint(S.userData.sign, 0x2b2b2b); });
  BAGS.forEach((b, i) => paint(b, [0xd6f25a, 0xe8743b, 0xd6f25a, 0x6c8ef0][i]));
  paint(BUB, 0xffffff); BUB.userData.dots.forEach(d => paint(d, 0x3fa7a0)); paint(MAG, 0x3a3a3a);
  paint(PAGE, 0xffffff); paint(PAGE.userData.img, 0xf2c14e); paint(PAGE.userData.title, 0x2b2b2b); paint(PAGE.userData.low, 0xb9c0c8); paint(PAGE.userData.btn, 0xd6f25a);
  paint(CNT, 0xb07a4a); PHS.forEach(p => paint(p, 0x2b2b2b));
}

// ------------------------------------------------------------------ beats
const B = {
  more: at('more shoppers'), bot: at('a chatbot'), where: at('where to buy'),
  thx: at('On Thanksgiving'), p163: at('163%'),
  buy: at('And they buy'), sent: at('sent by AI'), p42: at('42%'), ever: at('everyone else'),
  chk: at('But Adobe checked'), read: at('actually read'), third: at('About a third'), cant: at("it can't properly"),
  cake: at('birthday cake'), three: at('Here are three'), ifai: at('If AI'), rec: at("can't recommend"),
  mb: at('Moodbod builds'), both: at('people and AI'), next: at('So next time'), you: at("it's you"),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() {
  [...SHOPS, ...BAGS, BOT, BUB, MAG, PAGE, CNT, ...PHS, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); });
  [...PEOPLE, BOT].forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); });
  PAGE.userData.low.visible = true;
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
function holdPhone(P, ph, k = 0, s = 3.0) { // both hands forward, big phone between them, looking down at it
  P.userData.AR.rotation.x = -1.1; P.userData.AL.rotation.x = -1.1; P.userData.AR.rotation.z = -.28; P.userData.AL.rotation.z = .28; P.userData.head.rotation.x = .25;
  const a = handPos(P), b = handPos(P, 'AL'); P.updateWorldMatrix(true, false);
  place(ph, (a.x + b.x) / 2, a.y + .1, (a.z + b.z) / 2, P.rotation.y); ph.scale.setScalar(s); ph.rotation.x = -.5; look(ph, 1, 1.2, k);
}
function oneHandPhone(P, ph, k = 0) { P.userData.AR.rotation.x = -1.25; P.userData.AR.rotation.z = -.25; const a = handPos(P); place(ph, a.x, a.y + .14, a.z + .03, P.rotation.y); ph.scale.setScalar(2.6); ph.rotation.x = -.35; look(ph, 1, 1.2, k); }
function hold(P, o, side = 'AR', dy = 0) { const a = handPos(P, side); place(o, a.x, a.y + dy, a.z); }
function pointAt(P, k, side = 'AR') { P.userData[side].rotation.x = -1.45 * k; P.userData[side].rotation.z = (side === 'AR' ? -.15 : .15) * k; }

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a shopper with a big phone asks; a chat bubble types; the chatbot pops out and points to a shop
    const u = seg(t, 0, SC[1]);
    setCam(.2, 1.55, 0, lerp(-14, 6, eio(u)), lerp(4, 7, u), lerp(7.8, 7.0, eio(u)), 40);
    const P = PEOPLE[0]; place(P, -.75, 0, .3, .35); look(P, 1, 1, 0); holdPhone(P, PHS[0], ss(seg(t, .2, .6)));
    const bu = sp(seg(t, .3, .8)); const pw = new THREE.Vector3(); PHS[0].getWorldPosition(pw);
    place(BUB, 0, 1.5, .95, .1); BUB.scale.setScalar(Math.max(.001, bu)); look(BUB, 1, 1, 0);
    BUB.userData.dots.forEach((d, k) => { d.position.y = Math.max(0, Math.sin(t * 8 - k * .9)) * .06; look(d, 1, 1, 1); });
    const pop = sp(seg(t, B.bot, B.bot + .5)); place(BOT, .75, 0, .1, -.35); BOT.scale.setScalar(Math.max(.001, pop)); look(BOT, 1, 1, 0); look(BOT.userData.vis, 1, 1.3, 1); look(BOT.userData.tip, 1, 1.3, 1);
    pointAt(BOT, ss(seg(t, B.where, B.where + .3)));
    place(SHOPS[0], 3.4, 0, -2.4, -.5); look(SHOPS[0], .8, 1, 0); look(SHOPS[0].userData.sign, 1, 1, ss(seg(t, B.where, B.where + .3)));
    const [px, py] = projObj(PHS[0], 0); glows.push(() => halo(px, py, 110, .55, true));
    const [bx, by] = projObj(BOT.userData.head, .3); drawTags.push(() => burst(bx, by, t, B.bot));
    drawTags.push(() => headline(['This Black Friday, more', 'shoppers than ever asked', 'a chatbot where to buy.'], 380, 60, [null, null, 'a chatbot'], [1, 1, 1]));
  }

  if (S === 1) { // a crowd with phones walks into a row of shops along lime trails
    const u = seg(t, SC[1], SC[2]);
    setCam(0, 1.7, 0, lerp(-12, 10, eio(u)), lerp(10, 14, u), lerp(12.5, 11.5, eio(u)), 40);
    [-2.7, 0, 2.7].forEach((x, i) => { place(SHOPS[i], x, 0, -2.6); look(SHOPS[i], 1 - i * .05, 1, 0); look(SHOPS[i].userData.sign, 1, 1, ss(seg(t, B.p163 + i * .2, B.p163 + i * .2 + .3))); });
    PEOPLE.forEach((P, i) => { const lane = (i % 3) - 1, k = clamp((t - SC[1] - (i >> 1) * .35) / 4.6); const x = lane * 2.7 + (i < 3 ? -.45 : .45), z = lerp(3.2, -1.2, k); place(P, x, 0, z, Math.PI); look(P, 1, 1, 0); walkPose(P, t * 8 + i, k < 1 ? 1 : 0); oneHandPhone(P, PHS[i], .9); P.visible = k < .98; PHS[i].visible = P.visible; });
    drawTags.push(() => tag(CX, 640, ['+163%'], { a: ss(seg(t, B.p163, B.p163 + .3)), px: 96, inv: true, sub: 'AI TRAFFIC TO US SHOPS · THANKSGIVING' }));
    drawTags.push(() => burst(CX, 560, t, B.p163 + .1));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)), 'ADOBE · 27 NOV 2026'));
  }

  if (S === 2) { // at the till: the two who came from AI walk out with bags; the other two leave empty-handed
    const u = seg(t, SC[2], SC[3]);
    setCam(0, 1.35, 0, lerp(-10, 8, eio(u)), lerp(6, 9, u), lerp(10.6, 9.8, eio(u)), 40);
    place(CNT, 0, 0, -1.4); look(CNT, .9, 1, 0);
    const O = PEOPLE[5]; place(O, 0, 0, -2.0, 0); look(O, 1, 1, 0);
    [-1.7, -.6, .6, 1.7].forEach((x, i) => { const P = PEOPLE[i]; place(P, x, 0, .2, 0); look(P, 1, 1, i < 2 ? .35 * ss(seg(t, B.sent, B.sent + .3)) : 0);
      if (i < 2) { const k = sp(seg(t, B.p42 + i * .15, B.p42 + i * .15 + .45)); P.userData.AR.rotation.z = -.1; hold(P, BAGS[i], 'AR', .05); BAGS[i].scale.setScalar(Math.max(.001, k)); look(BAGS[i], 1, 1, 0); P.userData.AL.rotation.z = .9 * ss(seg(t, B.ever, B.ever + .3)); }
      else { const sh = ss(seg(t, B.ever, B.ever + .3)); P.userData.AR.rotation.z = .5 * sh; P.userData.AL.rotation.z = -.5 * sh; P.userData.head.rotation.x = .2 * sh; }
    });
    drawTags.push(() => tag(CX, 600, ['+42%'], { a: ss(seg(t, B.p42, B.p42 + .3)), px: 96, inv: true, sub: 'MORE LIKELY TO BUY · MARCH 2026' }));
    drawTags.push(() => burst(CX, 520, t, B.p42 + .1));
  }

  if (S === 3) { // the chatbot reads a giant product page with a magnifier; the bottom third goes blank to it
    const u = seg(t, SC[3], SC[4]);
    setCam(-.1, 1.75, 0, lerp(-10, 8, eio(u)), lerp(4, 7, u), lerp(9.0, 8.2, eio(u)), 40);
    place(PAGE, .3, 0, -.4, -.12); look(PAGE, 1, 1, 0);
    const scan = eio(seg(t, B.read, B.third + .6)), my = lerp(2.4, 1.0, scan);
    const lost = ss(seg(t, B.third, B.third + .5));
    look(PAGE.userData.low, 1 - .85 * lost, 1, 0); look(PAGE.userData.ghost, lost, 1, 1);
    place(BOT, -1.0, 0, .2, .45); look(BOT, 1, 1, 0); look(BOT.userData.vis, 1, 1.3, 1); look(BOT.userData.tip, 1, 1.3, 1);
    BOT.userData.AR.rotation.x = -lerp(2.0, 1.2, scan); BOT.userData.AR.rotation.z = -.35; BOT.userData.head.rotation.z = .25 * lost; BOT.userData.head.rotation.y = -.3;
    place(MAG, lerp(-.2, .1, scan) + .3, my, .2, -.12); look(MAG, 1, 1.2, 0);
    const [gx, gy] = proj(PAGE.position.x + .6, .75, PAGE.position.z + .15);
    drawTags.push(() => tag(gx, gy + 40, ['?'], { a: lost, px: 70 }));
    drawTags.push(() => tag(CX, 560, ['1 in 3'], { a: ss(seg(t, B.third, B.third + .3)), px: 90, inv: true, sub: "PRODUCT PAGES AI CAN'T PROPERLY READ" }));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[3] + .3, SC[3] + .8)), 'ADOBE · APR 2026'));
  }

  if (S === 4) { // a street of four bakeries: the chatbot lights three of them; the fourth stays dark, its owner outside
    const u = seg(t, SC[4], SC[5]);
    setCam(0, 1.75, 0, lerp(-8, 8, eio(u)), lerp(6, 9, u), lerp(12.6, 11.8, eio(u)), 40);
    const xs = [-2.7, -.9, .9, 2.7];
    SHOPS.forEach((S2, i) => { place(S2, xs[i], 0, -2.6); S2.scale.set(.72, 1, .8); const lit = i === 2 ? 0 : ss(seg(t, B.three + i * .25, B.three + i * .25 + .3)); look(S2, i === 2 ? .55 : 1, 1, 0); look(S2.userData.sign, 1, 1 + lit * .4, lit); look(S2.userData.win, 1, 1, lit * .6);
      if (lit > .05) { const [sx, sy] = projObj(S2.userData.sign, 2.55); glows.push(() => halo(sx, sy, 90, .5 * lit, true)); } });
    const C = PEOPLE[0]; place(C, -1.6, 0, 1.2, .4); look(C, 1, 1, 0); oneHandPhone(C, PHS[0], ss(seg(t, B.cake, B.cake + .3)));
    place(BOT, .35, 0, .9, -.3); look(BOT, 1, 1, 0); look(BOT.userData.vis, 1, 1.3, 1); look(BOT.userData.tip, 1, 1.3, 1); pointAt(BOT, ss(seg(t, B.three, B.three + .3)), 'AL'); BOT.userData.AL.rotation.z = .6 * ss(seg(t, B.three, B.three + .3));
    const O = PEOPLE[1]; place(O, .9, 0, -1.4, 0); look(O, 1, 1, 0); const sh = ss(seg(t, B.ifai, B.ifai + .3)); O.userData.AR.rotation.z = .6 * sh; O.userData.AL.rotation.z = -.6 * sh; O.userData.head.rotation.x = .25 * sh;
    const [cxh, cyh] = projObj(C, 1.9), [bxh, byh] = projObj(BOT, 2.1), [oxh, oyh] = projObj(O, 1.9);
    drawTags.push(() => tag(cxh, cyh - 50, ['birthday cake?'], { a: ss(seg(t, B.cake, B.cake + .2)) * (1 - ss(seg(t, B.ifai - .2, B.ifai))), px: 42, anchor: [cxh, cyh] }));
    drawTags.push(() => tag(bxh, byh - 50, ['3 bakeries'], { a: ss(seg(t, B.three, B.three + .2)) * (1 - ss(seg(t, B.ifai - .2, B.ifai))), px: 42, inv: true, anchor: [bxh, byh] }));
    drawTags.push(() => tag(oxh, oyh - 50, ['not found'], { a: ss(seg(t, B.ifai, B.ifai + .2)), px: 46, anchor: [oxh, oyh] }));
  }

  if (S === 5) { // close: the fourth bakery lights up too; the chatbot points the customer to it
    const u = seg(t, SC[5], DUR);
    setCam(0, 2.95, 0, lerp(-8, 6, eio(u)), lerp(4, 7, u), lerp(12.4, 11.8, eio(u)), 40);
    const xs = [-2.7, -.9, .9, 2.7], on = ss(seg(t, B.both, B.both + .4));
    SHOPS.forEach((S2, i) => { place(S2, xs[i], 0, -2.6); S2.scale.set(.72, 1, .8); const lit = i === 2 ? on : 1; look(S2, i === 2 ? lerp(.55, 1, on) : .85, 1, 0); look(S2.userData.sign, 1, 1 + (i === 2 ? on * .5 : 0), lit); look(S2.userData.win, 1, 1, lit * .6); });
    const [sx, sy] = projObj(SHOPS[2].userData.sign, 2.55); glows.push(() => halo(sx, sy, 150, .7 * on, true)); drawTags.push(() => burst(sx, sy, t, B.both + .2));
    place(BOT, -.4, 0, .1, .1); look(BOT, 1, 1, 0); look(BOT.userData.vis, 1, 1.3, 1); look(BOT.userData.tip, 1, 1.3, 1); pointAt(BOT, ss(seg(t, B.next, B.next + .3)));
    const O = PEOPLE[1]; place(O, 1.45, 0, -1.4, -.3); look(O, 1, 1, 0); const wave = ss(seg(t, B.you, B.you + .3)); O.userData.AR.rotation.z = 2.4 * wave + Math.sin(t * 10) * .2 * wave;
    const C = PEOPLE[0]; const wk = clamp((t - B.next) / 2.2); place(C, lerp(-1.7, .55, eo(wk)), 0, lerp(1.2, -.7, eo(wk)), lerp(.4, Math.PI * .85, ss(seg(wk, 0, .2)))); look(C, 1, 1, 0); walkPose(C, t * 8, wk > 0 && wk < 1 ? 1 : 0);
    drawTags.push(() => { g.save(); g.globalAlpha = ss(seg(t, B.mb - .1, B.mb + .2)); g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 30px Jost'; g.letterSpacing = '5px'; g.fillText('MOODBOD BUILDS', CX, 340); g.restore(); });
    drawTags.push(() => headline(['websites people and', 'AI can both read.'], 410, 56, [null, null], [ss(seg(t, B.mb + .3, B.mb + .6)), ss(seg(t, B.both, B.both + .3))]));
    drawTags.push(() => headline(['Next time someone', "asks, it's you."], 565, 56, [null, "it's you."], [ss(seg(t, B.next, B.next + .3)), ss(seg(t, B.you - .2, B.you + .1))]));
    const tl = LINES.find(l => l.sc === 5), t0 = tl.start + tl.dur, hA = ss(seg(t, t0 + .1, t0 + .5));
    drawTags.push(() => {
      const font = '46px Serif', h = '@moodbod.agency', w = textW(h, font);
      g.save(); g.globalAlpha = hA; g.textAlign = 'center'; g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(CX - w / 2 - 16, 660, w + 32, 58, 12); g.fill();
      g.font = font; g.fillStyle = '#111'; g.fillText(h, CX, 703); g.restore();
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
