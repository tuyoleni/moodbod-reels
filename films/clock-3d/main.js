// Reply clock — speed to lead (decoy-3d format).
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
const FIX = s => s;
const CHUNKS = [];
for (const l of LINES) {
  let parts = l.text.split(/(?<=[.?])\s+/);
  parts = parts.flatMap(p => p.length > 48 ? p.split(/(?<=,)\s+/) : [p]);
  let c = 0; const N = l.text.length;
  for (const p of parts) { const k = l.text.indexOf(p, c); CHUNKS.push({ who: l.who, sc: l.sc, text: FIX(p), t0: l.start + l.dur * k / N, t1: l.start + l.dur * (k + p.length) / N }); c = k + p.length; }
}
const WHO = { barista: 'BARISTA', customer: 'CUSTOMER' };
const KEY = w => /[$%0-9]/.test(w) && !/^(1|2)$/.test(w);
function subtitles(t) {
  let cur = null; for (const c of CHUNKS) if (t >= c.t0 - .04 && t < c.t1 + .3 && c.sc < 5) cur = c;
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
  g.fillText('OLDROYD, MCELHERAN & ELKINGTON · HBR (2011)', SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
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
function pawn(s = 1) { // a person: head, torso, two arms, two legs (limbs swing when walking)
  const G = new THREE.Group(), I = new THREE.Group(); G.add(I);
  I.add(obj(new THREE.BoxGeometry(.17, .3, .1).translate(0, .43, 0), 2.2, 20));
  I.add(obj(new THREE.CylinderGeometry(.04, .04, .08, 8).translate(0, .62, 0), 2, 20)); // neck
  { const hd = obj(new THREE.SphereGeometry(.115, 14, 10).translate(0, .75, 0), 2.4, 1); hd.userData.head = 1; I.add(hd); } // clearly visible head
  const limb = (x, y, w, h) => { const P = new THREE.Group(); P.position.set(x, y, 0); P.add(obj(new THREE.BoxGeometry(w, h, w).translate(0, -h / 2, 0), 2, 20)); I.add(P); return P; };
  G.userData.L = limb(-.04, .28, .06, .28); G.userData.R = limb(.04, .28, .06, .28);
  G.userData.AL = limb(-.11, .54, .045, .24); G.userData.AR = limb(.11, .54, .045, .24);
  G.scale.setScalar(s * .8); G.userData.I = I; return G;
}
function walkPose(p, ph, amt) { const a = Math.sin(ph) * .6 * amt; p.userData.L.rotation.x = a; p.userData.R.rotation.x = -a; p.userData.AL.rotation.x = -a * .8; p.userData.AR.rotation.x = a * .8; }

// ------------------------------------------------------------------ objects
function clockObj() {
  const G = new THREE.Group(), I = new THREE.Group(); G.add(I);
  I.add(obj(new THREE.CylinderGeometry(.62, .62, .09, 40).rotateX(Math.PI / 2), 2.6, 20));
  const t = []; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; t.push(Math.sin(a) * .5, Math.cos(a) * .5, .055, Math.sin(a) * .56, Math.cos(a) * .56, .055); }
  const tk = segs(t, 1.8, .8); tk.userData.base = .8; I.add(tk);
  const mh = new THREE.Group(), hh = new THREE.Group();
  mh.add(obj(new THREE.BoxGeometry(.05, .46, .03).translate(0, .23, .08), 2.2)); hh.add(obj(new THREE.BoxGeometry(.06, .3, .03).translate(0, .15, .07), 2.4));
  I.add(mh, hh); G.userData = { mh, hh, I }; return G;
}
function envelope(w = .3, h = .2) {
  const G = obj(new THREE.BoxGeometry(w, h, .02), 2);
  const f = segs([-w / 2, h / 2, .012, 0, -.02, .012, 0, -.02, .012, w / 2, h / 2, .012], 1.8, .9); f.userData.base = .9; G.add(f);
  const x = segs([-w / 2, h / 2, .02, w / 2, -h / 2, .02, -w / 2, -h / 2, .02, w / 2, h / 2, .02], 3.2, 1); x.userData.base = 1; x.visible = false; G.add(x); G.userData.X = x; return G;
}
function store() {
  const G = new THREE.Group(); G.add(gridBox(.9, .9, .6, .225));
  G.add(obj(new THREE.BoxGeometry(1.0, .07, .7).translate(0, .94, 0), 2.6));
  G.add(obj(new THREE.BoxGeometry(.96, .035, .32).translate(0, .72, .46), 2.2));
  G.add(obj(new THREE.BoxGeometry(.24, .52, .03).translate(-.2, .26, .31), 2.2));
  G.add(obj(new THREE.BoxGeometry(.3, .28, .03).translate(.22, .42, .31), 2.2));
  const sign = obj(new THREE.BoxGeometry(.56, .13, .04).translate(0, 1.13, .1), 2.4); G.add(sign); G.userData.sign = sign; return G;
}
const CLK = [clockObj(), clockObj()]; CLK.forEach(c => scene.add(c));
const GRIDENV = Array.from({ length: 48 }, () => { const e = envelope(.26, .17); e.rotation.x = -Math.PI / 2; scene.add(e); return e; });
const FLY = Array.from({ length: 4 }, () => { const e = envelope(.34, .22); scene.add(e); return e; });
const NV = [3, 9, 12, 17, 20, 26, 31, 35, 38, 44, 46];
const STORES = [store(), store()]; STORES.forEach(s => scene.add(s));
const BARS = [gridBox(.7, 1, .7, .1), gridBox(.7, 1, .7, .1)]; BARS.forEach(b => scene.add(b));
const FLOOR = obj(new THREE.BoxGeometry(2.8, .04, 1.2).translate(.45, -.02, 0), 2.2); scene.add(FLOOR);
const PEOPLE = Array.from({ length: 6 }, () => { const p = pawn(1.5); scene.add(p); return p; });
const SUN = obj(new THREE.IcosahedronGeometry(.3, 1), 2.4, 25); scene.add(SUN);
const MOON = new THREE.Group(); MOON.add(segs(ringSegs(.3, 40).map((v, i) => i % 3 === 1 ? 0 : v).map((v, i, a) => v), 2.6, 1)); scene.add(MOON);
{ const pts = []; const R = .3, r2 = .27, off = .2; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, b = (k + 1) / 40 * Math.PI * 2; pts.push(Math.cos(a) * R, Math.sin(a) * R, 0, Math.cos(b) * R, Math.sin(b) * R, 0); } MOON.clear(); const m = segs(pts, 2.6, 1); m.userData.base = 1; MOON.add(m); const pts2 = []; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, b = (k + 1) / 40 * Math.PI * 2; pts2.push(off + Math.cos(a) * r2, .05 + Math.sin(a) * r2, 0, off + Math.cos(b) * r2, .05 + Math.sin(b) * r2, 0); } const m2 = segs(pts2, 2.6, .55); m2.userData.base = .55; MOON.add(m2); }

// ------------------------------------------------------------------ beats
const B = {
  sent: at('Researchers'), avg: at('The average'), never: at('And 23%'), study: at('Then they'), within: at('Reply within'), seven: at('nearly 7'), talk: at('to talk to'),
  hi: at('Hi, are you'), whileW: at('While you'), sorry: at('Sorry'), late: at('Too late'),
  asked: at('Your customer'), ans: at("Your competitor's"), we: at("That's what"), day: at('day or night'), night: at('night.'), send: at('Send this'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [...CLK, ...GRIDENV, ...FLY, ...STORES, ...BARS, FLOOR, ...PEOPLE, SUN, MOON, DOT].forEach(o => o.visible = false); }
function headline(lines, y, px, hl, t, a = 1) {
  const font = `${px}px Serif`; g.save(); g.font = font; g.textAlign = 'left'; g.globalAlpha = a;
  lines.forEach((ln, i) => {
    const w = textW(ln, font), x = (SAFE.x0 + SAFE.x1) / 2 - w / 2, yy = y + i * (px * 1.12);
    if (hl[i]) { const k = ln.indexOf(hl[i]), pre = textW(ln.slice(0, k), font), hw = textW(hl[i], font); g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x + pre - 10, yy - px * .8, hw + 20, px * 1.0, 10); g.fill(); g.fillStyle = CSS.ink; g.fillText(ln.slice(0, k), x, yy); g.fillStyle = '#111'; g.fillText(hl[i], x + pre, yy); g.fillStyle = CSS.ink; g.fillText(ln.slice(k + hl[i].length), x + pre + hw, yy); }
    else { g.fillStyle = CSS.ink; g.fillText(ln, x, yy); }
  });
  g.restore();
}
const place = (o, x, y, z, ry = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.y = ry; };
function dotAt(x, y, z, a = 1, lime = false) { DOT.visible = a > 0; DOT.position.set(x, y, z); DOT.updateMatrixWorld(); const [sx, sy] = proj(x, y, z); return () => halo(sx, sy, 90, a, lime); }
function setClock(C, x, y, z, s, spin, acc = 0, o = 1) { place(C, x, y, z); C.scale.setScalar(Math.max(.001, s)); C.userData.mh.rotation.z = -spin; C.userData.hh.rotation.z = -spin / 12; look(C, o, 1, acc); }
// an envelope flies along an arc from a to b during [t0,t1]
function fly(E, a, b, t, t0, t1, arc = .5, lime = false) {
  const u = seg(t, t0, t1); E.visible = u > 0 && u < 1; if (!E.visible) return null;
  const e = ss(u); E.position.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e) + Math.sin(e * Math.PI) * arc, lerp(a[2], b[2], e));
  E.rotation.set(0, 0, Math.sin(u * Math.PI * 2) * .25); E.scale.setScalar(.75 + .25 * Math.sin(u * Math.PI)); look(E, 1, 1.2, lime ? 1 : 0);
  return [E.position.x, E.position.y, E.position.z];
}
const CX = (SAFE.x0 + SAFE.x1) / 2;

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a customer waits beside a clock that races; they give up and leave
    const u = seg(t, 0, SC[1]);
    setCam(.2, .8, 0, lerp(-16, 6, eio(u)), lerp(6, 12, u), lerp(9.4, 8.4, eio(u)), 34);
    const spin = 1.4 * t * t * 1.3; setClock(CLK[0], .55, 1.55, 0, 1.15, spin, ss(seg(t, 2.0, 3.0)) * .8);
    FLOOR.visible = true; look(FLOOR, .6, 1, 0);
    const E = FLY[0]; place(E, .55, .1, .55); E.scale.setScalar(.9); look(E, 1, 1.2, 0); E.rotation.x = -Math.PI / 2; E.visible = true;
    const leave = ss(seg(t, 2.7, 3.9)), P = PEOPLE[0];
    P.scale.setScalar(1.2); place(P, lerp(-.5, -1.9, leave), 0, .45, lerp(.4, -Math.PI / 2, ss(seg(t, 2.6, 3.0)))); walkPose(P, t * 9, leave > .02 && leave < .99 ? 1 : .15 * Math.sin(t * 6)); look(P, 1, 1, 0);
    glows.push(dotAt(.55, .35, .55, 1, true));
    drawTags.push(() => headline(['Reply after an hour,', "and you've lost them."], 390, 74, [null, "lost them."], t));
  }

  if (S === 1) { // 2,241 enquiries, 42 hours, 23% silence
    const u = seg(t, SC[1], SC[2]);
    setCam(0, .4, 0, lerp(8, -8, eio(u)), lerp(24, 34, u), lerp(9.2, 8.4, eio(u)), 36);
    GRIDENV.forEach((e, i) => {
      const x = (i % 8 - 3.5) * .31, z = (Math.floor(i / 8) - 2.5) * .26 + .1;
      const k = sp(seg(t, B.sent + .1 + i * .03, B.sent + .5 + i * .03)); e.visible = k > .02; e.position.set(x, .03 + (1 - k) * .6, z); e.scale.setScalar(Math.max(.001, k));
      const di = NV.indexOf(i), dead = di >= 0 ? ss(seg(t, B.never + .2 + di * .1, B.never + .55 + di * .1)) : 0;
      look(e, 1 - dead * .65, 1, 0); e.userData.X.visible = dead > .05; e.userData.X.material.color.copy(_cl); e.userData.X.material.opacity = 1;
    });
    const ca = sp(seg(t, B.avg + .1, B.avg + .6)) * (1 - ss(seg(t, B.never - .1, B.never + .25)));
    const spin = ss(seg(t, B.avg + .1, B.avg + 2.0)) * Math.PI * 2 * 7;
    setClock(CLK[0], 0, 1.35, -.3, 1.0 * ca, spin, ss(seg(t, B.avg + 1.8, B.avg + 2.2)));
    const [gx, gy] = proj(0, 0, .1), [kx, ky] = proj(0, 1.35, -.3);
    drawTags.push(() => tag(CX, gy - 250, ['2,241 companies'], { a: ss(seg(t, B.sent + .9, B.sent + 1.3)) * (1 - ss(seg(t, B.avg, B.avg + .3))), px: 54 }));
    drawTags.push(() => tag(kx, ky - 140, ['42 hours'], { a: ss(seg(t, B.avg + 1.8, B.avg + 2.2)) * (1 - ss(seg(t, B.never - .1, B.never + .2))), px: 64, inv: true }));
    drawTags.push(() => tag(CX, gy - 250, ['23% never replied'], { a: ss(seg(t, B.never + .5, B.never + .9)), px: 56, inv: true }));
    drawTags.push(() => burst(kx, ky, t, B.avg + 2.0));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8))));
  }

  if (S === 2) { // two bars: replied late vs replied within the hour
    const u = seg(t, SC[2], SC[3]);
    setCam(.45, .95, 0, lerp(-10, 9, eio(u)), lerp(6, 11, u), lerp(10.8, 10, eio(u)), 36);
    FLOOR.visible = true; look(FLOOR, .7, 1, 0);
    const h1 = .3 * sp(seg(t, B.within + .2, B.within + .7)), h2 = 2.1 * sp(seg(t, B.within + 1.4, B.seven + .6));
    BARS[0].visible = true; BARS[0].position.set(-.5, 0, 0); BARS[0].scale.set(1, Math.max(.001, h1), 1); look(BARS[0], 1, 1, 0);
    BARS[1].visible = true; BARS[1].position.set(.4, 0, 0); BARS[1].scale.set(1, Math.max(.001, h2), 1); look(BARS[1], 1, 1, ss(seg(t, B.seven, B.seven + .5)));
    GRIDENV.forEach((e, i) => { const k = sp(seg(t, B.study + .1 + i * .02, B.study + .5 + i * .02)) * (1 - ss(seg(t, B.within + .1, B.within + .6))); e.visible = k > .02; e.position.set(-.8 + (i % 12) * .2, .03 + (1 - k) * 1.2, -.5 + Math.floor(i / 12) * .3); e.scale.setScalar(.8 * Math.max(.001, k)); look(e, 1, 1, 0); e.userData.X.visible = false; });
    const pa = ss(seg(t, B.talk - .2, B.talk + .3));
    [[1.15, Math.PI / 2], [1.5, -Math.PI / 2]].forEach(([x, ry], i) => { const P = PEOPLE[i]; place(P, x, 0, 0, ry); P.scale.setScalar(1.2 * Math.max(.001, pa)); look(P, 1, 1, i ? 0 : 1); });
    const [t1x, t1y] = proj(-.5, h1 + .05, 0), [t2x, t2y] = proj(.4, h2 + .05, 0), [bx, by] = proj(.4, h2 * .55, .36);
    // lead cloud: cubes drop onto the platform as the study is announced
    drawTags.push(() => tag(CX, 560, ['1.25 million leads'], { a: ss(seg(t, B.study + .5, B.study + .9)) * (1 - ss(seg(t, B.within, B.within + .3))), px: 60 }));
    drawTags.push(() => tag(t1x, t1y - 12, ['an hour later'], { a: ss(seg(t, B.within + .8, B.within + 1.1)), px: 40 }));
    drawTags.push(() => tag(t2x, t2y - 12, ['within the hour'], { a: ss(seg(t, B.within + 1.9, B.within + 2.2)), px: 40, inv: true }));
    drawTags.push(() => tag(bx - 40, by, ['7×'], { a: ss(seg(t, B.seven + .3, B.seven + .6)), px: 96, inv: true }));
    drawTags.push(() => burst(t2x, t2y + 40, t, B.seven + .3));
    drawTags.push(() => srcNote(t, 1));
  }

  if (S === 3) { // the enquiry sits unanswered; the customer walks to the next business
    const u = seg(t, SC[3], SC[4]);
    setCam(0, .55, .3, lerp(-12, 10, eio(u)), lerp(8, 13, u), lerp(9.6, 8.8, eio(u)), 36);
    const A = STORES[0], Bs = STORES[1]; place(A, -.62, 0, 0); place(Bs, .62, 0, 0); [A, Bs].forEach(s => s.scale.setScalar(.72));
    const dimA = ss(seg(t, B.late, B.late + .5)); look(A, 1 - dimA * .65, 1, 0); look(Bs, 1, 1, ss(seg(t, B.whileW + 1.4, B.whileW + 2)) * .9);
    const walk = ss(seg(t, B.whileW + .5, B.whileW + 1.8)), P = PEOPLE[0];
    P.scale.setScalar(1.2); place(P, lerp(0, .62, walk), 0, lerp(1.35, 1.3, walk), Math.PI); walkPose(P, t * 9, walk > .02 && walk < .99 ? 1 : 0); look(P, 1, 1, 1);
    FLY[0].rotation.set(0, 0, 0);
    const e1 = fly(FLY[0], [0, .75, 1.3], [-.62, .45, .3], t, B.hi + .9, B.hi + 1.7, .5);
    const e2 = fly(FLY[1], [.62, .75, 1.3], [.62, .45, .3], t, B.whileW + 2.0, B.whileW + 2.5, .3, true);
    setClock(CLK[0], -.62, 1.45, 0, ss(seg(t, B.hi + 1.6, B.hi + 2.0)) * .8 * (1 - dimA * .9), 1.2 * (t - B.hi) * 5, 0, 1 - dimA * .6);
    const [px, py] = projObj(P, 1.0), [ax, ay] = proj(-.62, 1.65, 0), [bx, by] = proj(.62, 1.3, 0);
    drawTags.push(() => tag(px, py - 20, ['Are you open?'], { a: ss(seg(t, B.hi, B.hi + .3)) * (1 - ss(seg(t, B.whileW + .3, B.whileW + .6))), px: 44 }));
    drawTags.push(() => tag(ax, ay + 20, ['seen 6 hours later'], { a: ss(seg(t, B.whileW + .2, B.whileW + .5)) * (1 - ss(seg(t, B.sorry, B.sorry + .2))), px: 34 }));
    drawTags.push(() => tag(ax, ay + 20, ['Sorry, only', 'just saw this!'], { a: ss(seg(t, B.sorry, B.sorry + .3)), px: 38 }));
    drawTags.push(() => tag(bx, by - 40, ['replied'], { a: ss(seg(t, B.whileW + 2.3, B.whileW + 2.6)), px: 48, inv: true }));
    drawTags.push(() => burst(bx, by + 140, t, B.late));
  }

  if (S === 4) { // night enquiry answered in seconds; what Moodbod builds
    const u = seg(t, SC[4], SC[5]);
    setCam(-.2, .6, 0, lerp(8, -8, eio(u)), lerp(8, 12, u), lerp(10, 9.2, eio(u)), 36);
    place(STORES[1], .5, 0, 0); STORES[1].scale.setScalar(.85); look(STORES[1], 1, 1, ss(seg(t, B.ans, B.ans + .8)));
    const P = PEOPLE[0]; P.scale.setScalar(1.2); place(P, -1.0, 0, .9, Math.PI / 2 + .3); P.userData.I.position.y = 0; walkPose(P, 0, 0); look(P, 1, 1, 1);
    const night = t < B.day || t >= B.night; const sunk = ss(seg(t, B.day - .2, B.day + .3));
    MOON.visible = night; MOON.position.set(.1, 2.5, -.5); MOON.scale.setScalar(1.2); look(MOON, 1, 1, 0);
    SUN.visible = !night; SUN.position.set(.1, 2.5, -.5); SUN.rotation.y = t * 1.4; SUN.scale.setScalar(1 + .12 * Math.sin(t * 5)); look(SUN, 1, 1, 1);
    // first exchange (asked/answered) then continuous ping-pong from "we build"
    const out = [-1.0, 1.0, .9], dst = [.4, .7, .4];
    let a1 = fly(FLY[0], out, dst, t, B.asked + 1.0, B.asked + 1.7, .5);
    let a2 = fly(FLY[1], dst, out, t, B.ans + .35, B.ans + .75, .5, true);
    if (t > B.we) { const per = 1.3, k = (t - B.we) / per, ph = k - Math.floor(k); fly(FLY[2], out, dst, t, t - ph * per + 0, t - ph * per + .6 - 1e-3, .5); if (ph > .55) fly(FLY[3], dst, out, t, t - (ph - .55) * per, t - (ph - .55) * per + .45, .5, true); }
    // custom fly for pingpong uses local phase
    const [sx, sy] = proj(.5, 1.45, 0), [mx, my] = proj(.1, 2.5, -.5);
    drawTags.push(() => tag(mx, my + 110, ['9 PM'], { a: ss(seg(t, B.asked + .1, B.asked + .4)) * (1 - ss(seg(t, B.day, B.day + .3))), px: 52 }));
    drawTags.push(() => tag(sx, sy - 20, ['3 seconds'], { a: ss(seg(t, B.ans + .7, B.ans + 1.0)) * (1 - ss(seg(t, B.we - .2, B.we + .1))), px: 56, inv: true }));
    drawTags.push(() => burst(sx, sy + 160, t, B.ans + .7));
    drawTags.push(() => tag(CX, 1290, ['built by Moodbod'], { a: ss(seg(t, B.we + .4, B.we + .75)), px: 56, inv: true }));
    drawTags.push(() => tag(CX, 1190, ['replies day or night'], { a: ss(seg(t, B.day, B.day + .3)), px: 44 }));
  }

  if (S === 5) { // CTA: the shop that always answers; keyword pill
    const u = seg(t, SC[5], DUR);
    setCam(0, .85, 0, lerp(-8, 6, eio(u)), lerp(7, 10, u), lerp(12.2, 11.4, eio(u)), 34);
    place(STORES[1], 0, 0, 0); STORES[1].scale.setScalar(.95); look(STORES[1], 1, 1, 0);
    const per = 1.4, k = (t - SC[5]) / per, ph = k - Math.floor(k);
    PEOPLE.slice(0, 5).forEach((p, i) => { place(p, (i - 2) * .38, 0, 1.5 + (i % 2) * .22, Math.PI); p.scale.setScalar(1.2); look(p, 1, 1, i === 2 ? 1 : 0); });
    fly(FLY[0], [0, .8, 1.0], [0, .6, .35], t, t - ph * per, t - ph * per + .55, .4);
    if (ph > .5) fly(FLY[1], [0, .6, .35], [0, .8, 1.0], t, t - (ph - .5) * per, t - (ph - .5) * per + .4, .4, true);
    const head = 'Send this to the friend who replies to customers tomorrow.';
    const font = '74px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 5);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
    ls.forEach((ln, li) => {
      const lw = textW(ln, font); let x = CX - lw / 2; const y = 400 + li * 86;
      for (const w of ln.split(' ')) {
        const kk = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * kk / head.length;
        const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = kk >= head.indexOf('replies') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
        x += textW(w + ' ', font); wi++;
      }
    });
    g.restore(); });
    const t0 = tl.start + tl.dur + .1, pa = ss(seg(t, t0, t0 + .4));
    drawTags.push(() => {
      const w = 560, h = 92, x = CX - w / 2, y = 1330, word = 'REPLY', n = Math.floor(clamp((t - t0 - .5) / .9) * (word.length + .99));
      g.save(); g.globalAlpha = pa; g.strokeStyle = CSS.ink; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.stroke();
      g.font = '600 38px Jost'; g.letterSpacing = '6px'; g.fillStyle = CSS.ink; g.textAlign = 'left'; g.fillText('DM  ' + word.slice(0, n) + (n < word.length && Math.floor(t * 3) % 2 ? '|' : ''), x + 44, y + 60); g.letterSpacing = '0px';
      g.fillStyle = CSS.lime; g.beginPath(); g.arc(x + w - 46, y + h / 2, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.moveTo(x + w - 54, y + h / 2 - 12); g.lineTo(x + w - 54, y + h / 2 + 12); g.lineTo(x + w - 34, y + h / 2); g.closePath(); g.fill();
      g.restore();
    });
    const hA = ss(seg(t, t0 + 1.6, t0 + 2.0));
    drawTags.push(() => {
      const font = '54px Serif', h = '@moodbod.agency', w = textW(h, font);
      g.save(); g.globalAlpha = hA; g.textAlign = 'center'; g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(CX - w / 2 - 16, 1440, w + 32, 66, 12); g.fill();
      g.font = font; g.fillStyle = '#111'; g.fillText(h, CX, 1489); g.restore();
    });
  }

  renderer.render(scene, camera);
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
window.READY = true;
