// Close Button: elevator door-close buttons switched off since the ADA (1990), NYT 2016 -> a website form nobody reads -> Moodbod builds websites where every button does something.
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
function iconTri(cx, cy, z, s, dir) { // small triangle arrow, dir +1 points right
  return [cx - s * dir, cy + s, z, cx + s * dir, cy, z, cx + s * dir, cy, z, cx - s * dir, cy - s, z, cx - s * dir, cy - s, z, cx - s * dir, cy + s, z];
}
function liftPanel() { // the in-car button panel: plate, 6 floor buttons, open + close buttons (faces +z)
  const G = new THREE.Group(); const plate = box(.26, .56, .025, 0, 0, 0, 2.2); G.add(plate);
  const fl = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const b = box(.06, .06, .02, -.055 + c * .11, .17 - r * .1, .02, 1.6); G.add(b); fl.push(b); }
  const open = box(.075, .075, .025, -.055, -.18, .022, 1.8), close = box(.075, .075, .025, .055, -.18, .022, 2); G.add(open, close);
  const ic = [];
  ic.push(...iconTri(-.055 - .016, -.18, .037, .011, -1), ...iconTri(-.055 + .016, -.18, .037, .011, 1)); // open: <|>
  ic.push(...iconTri(.055 - .016, -.18, .037, .011, 1), ...iconTri(.055 + .016, -.18, .037, .011, -1));   // close: >|<
  const I = L(ic, 1.6, 1); G.add(I);
  G.userData = { ...G.userData, plate, fl, open, close, icons: I }; return G;
}
function car() { // a cut-away elevator car: floor, right wall, back wall stub, front facade with two sliding doors, ceiling lip
  const G = new THREE.Group();
  const floor = box(1.8, .06, 1.5, 0, .03, 0, 2.2); G.add(floor);
  const rw = box(.05, 2.4, 1.5, .9, 1.2, 0, 2.2); G.add(rw);
  const fl = box(.4, 2.4, .06, -.7, 1.2, .72, 2.2), fr = box(.4, 2.4, .06, .7, 1.2, .72, 2.2), fh = box(1.0, .3, .06, 0, 2.25, .72, 2.2);
  G.add(fl, fr, fh);
  const dl = box(.5, 2.1, .04, 0, 1.05, 0, 2.2), dr = box(.5, 2.1, .04, 0, 1.05, 0, 2.2); G.add(dl, dr);
  const pan = liftPanel(); pan.position.set(.87, 1.15, .45); pan.rotation.y = -R90; G.add(pan);
  const ind = box(.4, .12, .03, 0, 2.47, .76, 1.8); G.add(ind); // floor indicator above the doors
  G.userData = { floor, rw, fl, fr, fh, dl, dr, pan, ind };
  G.userData.doors = k => { // k = 0 closed, 1 open
    dl.position.set(-.25 - .45 * k, 0, .66); dr.position.set(.25 + .45 * k, 0, .66);
  };
  G.userData.doors(1); return G;
}
function lobby() { // what is outside the doors: a floor slab, a potted plant and a wall strip
  const G = new THREE.Group(); G.add(box(4, .04, 2.2, 0, .02, 1.85, 2));
  const pot = box(.36, .4, .36, -1.5, .2, 2.0, 2); G.add(pot);
  const leaf = obj(new THREE.IcosahedronGeometry(.36, 0).translate(-1.5, .75, 2.0), 2, 30); G.add(leaf);
  G.userData = { pot, leaf }; return G;
}
function bigPanel() { // oversized panel on a wall slab, cable hanging out, plug lying on the floor next to a socket
  const G = new THREE.Group(); const wall = box(2.4, 2.8, .1, 0, 1.4, -.1, 2.4); G.add(wall);
  const P = liftPanel(); P.scale.setScalar(3.0); P.position.set(-.25, 1.75, 0); G.add(P);
  const sock = box(.18, .14, .05, .95, 1.35, -.02, 2); G.add(sock);
  const plug = box(.13, .08, .1, 0, 0, 0, 2); G.add(plug);
  const cable = new THREE.Group(); G.add(cable);
  G.userData = { wall, P, sock, plug, cable }; return G;
}
function wheelchair() {
  const G = new THREE.Group();
  G.add(box(.46, .07, .44, 0, .5, 0, 2)); const back = box(.46, .45, .05, 0, .76, -.22, 2); G.add(back);
  const wh = []; [-.27, .27].forEach(x => { const w = obj(new THREE.TorusGeometry(.3, .025, 6, 22).rotateY(R90).translate(x, .3, -.05), 2, 30); G.add(w); wh.push(w); });
  [-.2, .2].forEach(x => G.add(obj(new THREE.TorusGeometry(.07, .02, 5, 10).rotateY(R90).translate(x, .07, .2), 1.6, 30)));
  [-.2, .2].forEach(x => G.add(box(.03, .42, .03, x, .28, .2, 1.4)));
  G.userData = { back, wh }; return G;
}
function sit(P) { P.userData.L.rotation.x = -R90; P.userData.R.rotation.x = -R90; P.userData.AL.rotation.x = -.5; P.userData.AR.rotation.x = -.5; }
function helmet() { const G = new THREE.Group(); G.add(box(.5, .06, .5, 0, 0, .02, 2)); G.add(box(.46, .18, .46, 0, .11, 0, 2)); G.add(box(.12, .14, .04, 0, .12, .24, 1.6)); return G; }
function keyObj() { const G = new THREE.Group(); G.add(obj(new THREE.TorusGeometry(.035, .012, 5, 12), 1.6, 30)); G.add(box(.012, .012, .09, 0, 0, .075, 1.4)); return G; }
function gauge() { // a 1.3 m dial on a post: arc, ticks, needle (faces +z)
  const G = new THREE.Group(); G.add(box(.08, 1.1, .08, 0, .55, 0, 2));
  const face = obj(new THREE.CylinderGeometry(.62, .62, .06, 32).rotateX(R90).translate(0, 1.6, 0), 2.4, 30); G.add(face);
  const a0 = Math.PI * 1.1, a1 = -Math.PI * .1; const arc = L(ringXY(.5, 26, 0, 1.6, .04, a1, a0), 2.4, 1); G.add(arc);
  const tk = []; for (let k = 0; k <= 6; k++) { const a = a0 + (a1 - a0) * k / 6; tk.push(Math.cos(a) * .42, 1.6 + Math.sin(a) * .42, .04, Math.cos(a) * .5, 1.6 + Math.sin(a) * .5, .04); } G.add(L(tk, 2, 1));
  const hot = obj(new THREE.CylinderGeometry(.08, .08, .03, 12).rotateX(R90).translate(.38, 1.82, .05), 1.6, 30), cool = obj(new THREE.CylinderGeometry(.08, .08, .03, 12).rotateX(R90).translate(-.38, 1.82, .05), 1.6, 30); G.add(hot, cool);
  const needle = new THREE.Group(); needle.position.set(0, 1.6, .07); needle.add(box(.04, .44, .02, 0, .2, 0, 2)); needle.add(box(.1, .1, .03, 0, 0, 0, 2)); G.add(needle);
  G.userData = { face, needle, hot, cool, a0, a1 }; return G;
}
function counter() { const G = new THREE.Group(); G.add(box(2.0, 1.0, .6, 0, .5, 0, 2.6)); const till = box(.36, .24, .32, .6, 1.12, 0, 2.2); G.add(till); G.userData.till = till; return G; }
function envelope() { const G = new THREE.Group(); G.add(box(.3, .2, .012, 0, 0, 0, 1.8)); G.add(L([-.15, .1, .008, 0, -.01, .008, 0, -.01, .008, .15, .1, .008], 1.6, 1)); return G; }
function formBoard() { // a 2.4 m website contact form on two feet: header, three fields, big SEND button
  const G = new THREE.Group(); const board = box(2.0, 2.4, .08, 0, 1.5, 0, 2.6); G.add(board);
  [-.6, .6].forEach(x => G.add(box(.14, .3, .5, x, .15, 0, 2)));
  const hdr = box(2.0, .3, .09, 0, 2.55, 0, 2.2); G.add(hdr);
  const f = []; [2.12, 1.78, 1.44].forEach((y, i) => { const fb = box(1.5, i === 2 ? .3 : .2, .03, 0, y - (i === 2 ? .05 : 0), .055, 1.8); G.add(fb); f.push(fb); });
  const btn = box(1.0, .28, .06, 0, .82, .07, 2.4); G.add(btn);
  G.userData = { board, hdr, f, btn }; return G;
}
function tray() { const G = new THREE.Group(); G.add(box(.6, .06, .45, 0, .03, 0, 2)); [[-.3, 0, .02, .45], [.3, 0, .02, .45]].forEach(([x]) => G.add(box(.03, .2, .45, x, .1, 0, 1.6))); G.add(box(.6, .2, .03, 0, .1, -.22, 1.6)); return G; }

const CAR = car(); scene.add(CAR);
const LOB = lobby(); scene.add(LOB);
const BIG = bigPanel(); scene.add(BIG);
const WC = wheelchair(); scene.add(WC);
const HEL = helmet(); scene.add(HEL);
const KEYO = keyObj(); scene.add(KEYO);
const GAU = gauge(); scene.add(GAU);
const CNT = counter(); scene.add(CNT);
const FORM = formBoard(); scene.add(FORM);
const TRAY = tray(); scene.add(TRAY);
const ENVS = Array.from({ length: 7 }, () => { const o = envelope(); scene.add(o); return o; });
const PHS = Array.from({ length: 3 }, () => { const o = phoneR(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 4 }, () => { const p = pawn(1); scene.add(p); return p; });
const PAL = [[0x3fa7a0, 0x3b4f9a, 0xe0b48a], [0xe8743b, 0x2f3a5a, 0x8d5a3b], [0xd94f70, 0x3a3a46, 0xc68e64], [0xc8352b, 0x2b2b33, 0xd8a57c]]; // [3] = firefighter
if (COLOR) {
  PAL.forEach(([shirt, pants, skin], i) => { const P = PEOPLE[i]; paint(P.userData.I.children[0], shirt); paint(P.userData.head, skin); paint(P.userData.L, pants); paint(P.userData.R, pants); paint(P.userData.AL, shirt); paint(P.userData.AR, shirt); });
  const U = CAR.userData; paint(CAR, 0xb8bcc2); paint(U.floor, 0x6d6a66); paint(U.rw, 0xd3d6da); [U.fl, U.fr, U.fh].forEach(o => paint(o, 0xa9aeb5)); [U.dl, U.dr].forEach(o => paint(o, 0xc9ced4)); paint(U.ind, 0x2b2b2b);
  const PU = U.pan.userData; paint(PU.plate, 0x8c9198); PU.fl.forEach(b => paint(b, 0xeeeeee)); paint(PU.open, 0xeeeeee); paint(PU.close, 0xeeeeee);
  paint(LOB, 0xdcd3c3); paint(LOB.userData.pot, 0xb07a4a); paint(LOB.userData.leaf, 0x5f8a00);
  const BU = BIG.userData; paint(BU.wall, 0xd3d6da); paint(BU.P.userData.plate, 0x8c9198); BU.P.userData.fl.forEach(b => paint(b, 0xeeeeee)); paint(BU.P.userData.open, 0xeeeeee); paint(BU.P.userData.close, 0xeeeeee); paint(BU.sock, 0xffffff); paint(BU.plug, 0x2b2b2b);
  paint(WC, 0x3a3a46); WC.userData.wh.forEach(w => paint(w, 0x2b2b2b)); paint(WC.userData.back, 0x3b4f9a);
  paint(HEL, 0xf2c14e); paint(KEYO, 0xd9b44a);
  paint(GAU, 0x6d6a66); paint(GAU.userData.face, 0xffffff); paint(GAU.userData.needle, 0x2b2b2b); paint(GAU.userData.hot, 0xd94f70); paint(GAU.userData.cool, 0x5f8a00);
  paint(CNT, 0xb07a4a); paint(CNT.userData.till, 0x3a3a46);
  paint(FORM, 0xffffff); paint(FORM.userData.hdr, 0x3b4f9a); FORM.userData.f.forEach(o => paint(o, 0xf2eee6)); paint(FORM.userData.btn, 0xb9c0c8);
  paint(TRAY, 0x8c9198); ENVS.forEach(e => paint(e, 0xfaf7f0)); PHS.forEach(p => paint(p, 0x2b2b2b));
}
const setBtn = (G, hex) => { if (COLOR) paint(G, hex); };

// ------------------------------------------------------------------ beats
const B = {
  that: at('That elevator'), press: at('you keep pressing'), noth: at('It probably'),
  nyt: at('The New York Times'), y16: at('2016'), most: at('Most American'), off: at('switched it off'),
  law: at('A 1990 law'), open: at('must stay open'), wc: at('a wheelchair'),
  only: at('Only firefighters'), key: at('with a key'), use: at('can still use'),
  why: at('So why keep'), feels: at('feels like control'), stress: at('lowers stress'),
  form: at('I filled in'), which: at('Sorry, which'), nobody: at('Nobody checks'), plenty: at('Plenty of websites'), too: at('close button too'),
  mb: at('Moodbod builds'), every: at('every button'), does: at('does something'), send: at('Send this'), smash: at('smashes'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() {
  [CAR, LOB, BIG, WC, HEL, KEYO, GAU, CNT, FORM, TRAY, ...ENVS, ...PHS, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); });
  PEOPLE.forEach(p => { ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); p.userData.head.rotation.set(0, 0, 0); });
  const PU = CAR.userData.pan.userData; setBtn(PU.close, 0xeeeeee); PU.close.position.z = 0; look(PU.close, 1, 1, 0);
  setBtn(FORM.userData.btn, 0xb9c0c8); FORM.userData.btn.position.z = 0;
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


PEOPLE[3].userData.head.add(HEL); HEL.position.set(0, 8 * PX, 0);
function jab(P, t, t0, rate = 2.6) { // right arm reaches out to the +x wall and jabs
  const on = ss(seg(t, t0, t0 + .25)); const ph = t > t0 ? Math.max(0, Math.sin((t - t0) * rate * Math.PI * 2)) : 0;
  P.userData.AR.rotation.z = on * (.72 + .1 * ph); P.userData.AR.rotation.x = -.12 * on; return on * ph;
}
function pressClose(pan, k, lime = 0) { const c = pan.userData.close; c.position.z = -.012 * k; if (lime > 0) { setBtn(c, 0xd6f25a); } look(c, 1, 1 + .3 * k, lime); }
function cableTo(G, px, py, pz) {
  const C = G.userData.cable; C.children.forEach(c => { c.geometry.dispose(); }); C.clear();
  const A = [-.25, .92, .03], M = [.1, .3, .15], p = []; let prev = A;
  for (let k = 1; k <= 18; k++) { const s = k / 18, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s; const q = [a * A[0] + b * M[0] + c * px, a * A[1] + b * M[1] + c * py, a * A[2] + b * M[2] + c * pz]; p.push(...prev, ...q); prev = q; }
  const l = L(p, 4, 1); C.add(l);
}
const insideCar = (t, i) => { place(CAR, 0, 0, 0); look(CAR, 1, 1, 0); place(LOB, 0, 0, 0); look(LOB, .8, 1, 0); };

function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;
  const pan = CAR.userData.pan;

  if (S === 0) { // inside a cut-away elevator: doors wide open, a man jabs the close button; nothing happens; he turns and shrugs
    const u = seg(t, 0, SC[1]);
    insideCar(t); CAR.userData.doors(1);
    setCam(.2, 1.85, .2, lerp(208, 222, eio(u)), lerp(10, 14, u), lerp(8.6, 8.0, eio(u)), 40);
    const P = PEOPLE[0]; place(P, .02, 0, .4, 0); look(P, 1, 1, 0);
    const k = jab(P, t, .15, 2.4); pressClose(pan, k, .25 * k);
    const shrug = ss(seg(t, B.noth, B.noth + .35)); P.userData.head.rotation.y = -1.0 * shrug;
    const [bx, by] = projObj(pan.userData.close, 0); glows.push(() => halo(bx, by, 70, .5 + .3 * k, true));
    const n = Math.min(9, Math.floor(Math.max(0, t - .15) * 2.4 + .7));
    drawTags.push(() => tag(bx - 40, by - 70, ['x' + n], { a: ss(seg(t, .3, .5)), px: 44, anchor: [bx, by] }));
    drawTags.push(() => headline(['That close button', 'you keep pressing?', 'It does nothing.'], 330, 62, [null, null, 'does nothing.'], [1, ss(seg(t, B.press - .1, B.press + .2)), ss(seg(t, B.noth, B.noth + .3))]));
  }

  if (S === 1) { // oversized panel on the wall: someone pulls the plug: NOT CONNECTED
    const u = seg(t, SC[1], SC[2]);
    place(BIG, 0, 0, 0); look(BIG, 1, 1, 0);
    setCam(.1, 1.75, 0, lerp(-14, 8, eio(u)), lerp(4, 8, u), lerp(8.4, 7.8, eio(u)), 40);
    const pl = sp(seg(t, B.off, B.off + .6)); const px = lerp(.95, .5, pl), py = lerp(1.35, .62, Math.min(1, pl)), pz = lerp(.06, .3, pl);
    BIG.userData.plug.position.set(px, py, pz); BIG.userData.plug.rotation.z = -.5 * pl; cableTo(BIG, px, py, pz); look(BIG.userData.cable, 1, 1, 0);
    const P = BIG.userData.P; const k = Math.max(0, Math.sin((t - SC[1]) * 2.2 * Math.PI * 2)) * (1 - ss(seg(t, B.most, B.most + .3))); pressClose(P, k, 0);
    look(P.userData.close, 1, 1.2, .3 + .7 * ss(seg(t, B.most, B.most + .3)));
    const [sx, sy] = projObj(BIG.userData.sock, .35); const [qx, qy] = proj(px, py + .05, pz);
    drawTags.push(() => tag(CX, 470, ['NOT CONNECTED'], { a: ss(seg(t, B.off + .2, B.off + .5)), px: 70, inv: true, sub: 'MOST U.S. ELEVATORS' }));
    drawTags.push(() => burst(qx, qy, t, B.off + .25));
    drawTags.push(() => srcNote(t, ss(seg(t, B.nyt, B.nyt + .4)), 'THE NEW YORK TIMES · 2016'));
  }

  if (S === 2) { // from the lobby: doors stay open while a wheelchair user rolls in
    const u = seg(t, SC[2], SC[3]);
    insideCar(t); CAR.userData.doors(1 - .25 * Math.sin(Math.PI * seg(t, B.open, B.open + 1.0)));
    setCam(0, 1.35, .6, lerp(18, 6, eio(u)), lerp(8, 11, u), lerp(9.6, 9.0, eio(u)), 40);
    const k = eio(seg(t, SC[2] + .3, B.wc + 1.0)); const z = lerp(1.7, -.05, k);
    place(WC, -.05, 0, z, Math.PI); look(WC, 1, 1, 0);
    const P = PEOPLE[1]; place(P, -.05, -.13, z - .02, Math.PI); sit(P); P.userData.AR.rotation.x = -.6 - .3 * Math.sin(t * 5) * (k < 1 ? 1 : 0); P.userData.AL.rotation.x = -.6 - .3 * Math.sin(t * 5 + 1) * (k < 1 ? 1 : 0); look(P, 1, 1, 0);
    const [dx, dy] = proj(.48, 1.9, .7);
    drawTags.push(() => tag(CX, 500, ['1990'], { a: ss(seg(t, B.law, B.law + .3)), px: 96, inv: true, sub: 'AMERICANS WITH DISABILITIES ACT' }));
    drawTags.push(() => burst(CX, 420, t, B.law + .1));
    drawTags.push(() => tag(dx + 60, dy - 40, ['doors stay open'], { a: ss(seg(t, B.open, B.open + .3)), px: 44, anchor: [dx, dy] }));
  }

  if (S === 3) { // inside again: a firefighter turns a key; the close button lights up and the doors finally shut
    const u = seg(t, SC[3], SC[4]);
    insideCar(t);
    const cl = sp(seg(t, B.use, B.use + .9)); CAR.userData.doors(1 - Math.min(1, cl));
    setCam(.45, 1.5, .2, lerp(196, 208, eio(u)), lerp(8, 11, u), lerp(6.4, 5.9, eio(u)), 40); HEL.visible = true;
    const P = PEOPLE[3]; place(P, .15, 0, .3, R90); look(P, 1, 1, 0);
    const r = ss(seg(t, B.key - .2, B.key + .3)); P.userData.AL.rotation.x = -1.35 * r;
    const hp = handPos(P, 'AL'); place(KEYO, hp.x, hp.y, hp.z); KEYO.rotation.set(0, R90, Math.PI / 2 * ss(seg(t, B.key + .2, B.key + .5))); KEYO.scale.setScalar(2.2); look(KEYO, 1, 1.2, .8);
    const lit = ss(seg(t, B.use - .1, B.use + .2)); pressClose(pan, lit, lit);
    const [bx, by] = projObj(pan.userData.close, 0); glows.push(() => halo(bx, by, 110, lit * .8, true));
    drawTags.push(() => burst(bx, by, t, B.use));
    drawTags.push(() => tag(CX, 500, ['KEY ONLY'], { a: ss(seg(t, B.key, B.key + .3)), px: 84, inv: true, sub: 'FIREFIGHTERS · REPAIR CREWS' }));
  }

  if (S === 4) { // from the lobby: he keeps pressing; a stress dial beside the door swings from red to green
    const u = seg(t, SC[4], SC[5]);
    insideCar(t); CAR.userData.doors(.85);
    setCam(-.45, 1.45, .8, lerp(-22, -8, eio(u)), lerp(7, 10, u), lerp(9.2, 8.6, eio(u)), 40);
    const P = PEOPLE[0]; place(P, .05, 0, .3, 0); look(P, 1, 1, 0); const k = jab(P, t, SC[4] + .1, 2.2); pressClose(pan, k, .3 * k);
    place(GAU, -1.45, 0, 1.4, .3); look(GAU, 1, 1, 0);
    const calm = eio(seg(t, B.feels, B.stress + .8)); const { a0, a1 } = GAU.userData; const ang = lerp(a1 + .25, a0 - .25, calm); GAU.userData.needle.rotation.z = ang - Math.PI / 2 + Math.sin(t * 9) * .04 * (1 - calm);
    look(GAU.userData.cool, 1, 1.2, calm);
    const [gx, gy] = projObj(GAU, 2.3);
    LOB.userData.pot.visible = false; LOB.userData.leaf.visible = false;
    drawTags.push(() => tag(gx + 30, gy + 70, ['less stress'], { a: ss(seg(t, B.stress, B.stress + .3)), px: 44 }));
    drawTags.push(() => tag(CX, 480, ['FEELS LIKE CONTROL'], { a: ss(seg(t, B.feels, B.feels + .3)), px: 66, inv: true }));
  }

  if (S === 5) { // a shop counter: she says she filled in the website form; the envelope dropped into a tray nobody opens
    const u = seg(t, SC[5], SC[6]);
    place(CNT, .2, 0, -.7); look(CNT, .95, 1, 0);
    const O = PEOPLE[1]; place(O, .3, 0, -1.35, 0); look(O, 1, 1, 0);
    const C = PEOPLE[2]; place(C, -.35, 0, .7, .45); look(C, 1, 1, 0); oneHandPhone(C, PHS[0], ss(seg(t, B.form, B.form + .3)));
    place(FORM, -2.0, 0, -2.0, .45); look(FORM, .9, 1, 0);
    place(TRAY, .95, 0, .15, -.3); look(TRAY, 1, 1, 0);
    const shrug = ss(seg(t, B.which, B.which + .3)); O.userData.AR.rotation.z = .5 * shrug; O.userData.AL.rotation.z = -.5 * shrug; O.userData.head.rotation.z = .15 * shrug;
    ENVS.forEach((e, i) => { // a pile of unread envelopes, the last one flies from her phone into it
      if (i < 5) { place(e, .95 + (i % 2 ? .05 : -.04), .08 + i * .015, .15 + (i % 3 - 1) * .04, i * .5); e.rotation.x = -R90; look(e, .9, 1, 0); }
      if (i === 5) { const f = clamp((t - B.form - .4) / 1.1); if (f > 0) { const a = new THREE.Vector3(); PHS[0].getWorldPosition(a); const x = lerp(a.x, .95, f), z = lerp(a.z, .15, f), y = lerp(a.y, .2, f) + Math.sin(f * Math.PI) * .9; place(e, x, y, z, f * 3); e.rotation.x = -R90 * f; look(e, 1, 1.2, .8 * (1 - f)); } }
    });
    setCam(.1, 1.25, -.5, lerp(-10, 12, eio(u)), lerp(9, 13, u), lerp(9.0, 8.4, eio(u)), 40);
    const [tx, ty] = projObj(TRAY, .25), [fx, fy] = projObj(FORM, .82);
    drawTags.push(() => tag(tx - 30, ty - 70, ['never opened'], { a: ss(seg(t, B.nobody, B.nobody + .3)) * (1 - ss(seg(t, B.plenty - .1, B.plenty + .2))), px: 44, anchor: [tx, ty] }));
    drawTags.push(() => tag(fx + 80, fy - 90, ['SEND · goes nowhere'], { a: ss(seg(t, B.plenty, B.plenty + .3)), px: 46, inv: true, anchor: [fx, fy] }));
  }

  if (S === 6) { // close: she presses SEND on a working form; the envelope flies to the owner's phone, which lights up
    const u = seg(t, SC[6], DUR);
    place(FORM, -.75, 0, -1.2, .2); look(FORM, 1, 1, 0);
    const C = PEOPLE[2]; place(C, -.55, 0, .1, Math.PI + .2); look(C, 1, 1, 0);
    const pr = ss(seg(t, B.every - .2, B.every + .1)); C.userData.AR.rotation.x = -1.6 * pr; C.userData.AR.rotation.z = .25 * pr;
    const hit = ss(seg(t, B.every + .05, B.every + .2)); FORM.userData.btn.position.z = -.03 * hit; setBtn(FORM.userData.btn, hit > .5 ? 0xd6f25a : 0xb9c0c8); look(FORM.userData.btn, 1, 1 + hit * .3, hit);
    const O = PEOPLE[1]; place(O, 1.3, 0, -.4, -.5); look(O, 1, 1, 0); oneHandPhone(O, PHS[1], ss(seg(t, B.does, B.does + .3)));
    const e = ENVS[0], f = clamp((t - B.every - .2) / 1.1);
    if (f > 0 && f < 1) { const ph = new THREE.Vector3(); PHS[1].getWorldPosition(ph); const x = lerp(-.75, ph.x, f), y = lerp(.82, ph.y, f) + Math.sin(f * Math.PI) * 1.0, z = lerp(-1.1, ph.z, f); place(e, x, y, z, f * 2); look(e, 1, 1.2, .8); }
    const wave = ss(seg(t, B.does + .2, B.does + .5)); O.userData.AL.rotation.z = -2.4 * wave + Math.sin(t * 10) * .2 * wave;
    const [px, py] = projObj(PHS[1], 0); glows.push(() => halo(px, py, 140, .7 * ss(seg(t, B.does, B.does + .3)), true)); drawTags.push(() => burst(px, py, t, B.does));
    setCam(.55, 1.95, -.5, lerp(-8, 8, eio(u)), lerp(5, 8, u), lerp(9.0, 8.5, eio(u)), 40);
    const sw = ss(seg(t, B.send - .25, B.send)), A1 = 1 - sw;
    drawTags.push(() => { g.save(); g.globalAlpha = ss(seg(t, B.mb - .1, B.mb + .2)) * A1; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 30px Jost'; g.letterSpacing = '5px'; g.fillText('MOODBOD BUILDS', CX, 340); g.restore(); });
    drawTags.push(() => headline(['websites where every', 'button does something.'], 410, 58, [null, 'does something.'], [ss(seg(t, B.mb + .3, B.mb + .6)) * A1, ss(seg(t, B.every + .2, B.every + .5)) * A1]));
    drawTags.push(() => headline(['Send this to the friend', 'who smashes the', 'close button.'], 360, 58, [null, null, 'close button.'], [sw, sw, ss(seg(t, B.smash - .1, B.smash + .2))]));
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
