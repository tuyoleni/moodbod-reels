// Tenth of a second — site speed (decoy-3d format).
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
  g.fillText('DELOITTE & 55 FOR GOOGLE · MILLISECONDS MAKE MILLIONS (2020)', SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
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
  I.add(obj(new THREE.BoxGeometry(.14, .12, .1).translate(0, .7, 0), 2.2, 20));
  const t = []; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; t.push(Math.sin(a) * .5, Math.cos(a) * .5, .055, Math.sin(a) * .56, Math.cos(a) * .56, .055); }
  const tk = segs(t, 1.8, .8); tk.userData.base = .8; I.add(tk);
  const mh = new THREE.Group(); mh.add(obj(new THREE.BoxGeometry(.05, .46, .03).translate(0, .23, .08), 2.2)); I.add(mh);
  G.userData = { mh, I }; return G;
}
function store() {
  const G = new THREE.Group(); G.add(gridBox(.9, .9, .6, .225));
  G.add(obj(new THREE.BoxGeometry(1.0, .07, .7).translate(0, .94, 0), 2.6));
  G.add(obj(new THREE.BoxGeometry(.96, .035, .32).translate(0, .72, .46), 2.2));
  G.add(obj(new THREE.BoxGeometry(.24, .52, .03).translate(-.2, .26, .31), 2.2));
  G.add(obj(new THREE.BoxGeometry(.3, .28, .03).translate(.22, .42, .31), 2.2));
  return G;
}
function progBar() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.7, .09, .04), 2.4)); const f = new THREE.Group(); f.position.x = -.35; f.add(obj(new THREE.BoxGeometry(.7, .09, .05).translate(.35, 0, 0), 2)); G.add(f); G.userData.fill = f; return G; }
const SW = clockObj(); scene.add(SW);
const MINI = Array.from({ length: 42 }, () => { const m = obj(new THREE.BoxGeometry(.2, .14, .12).translate(0, .07, 0), 2); scene.add(m); return m; });
const STORES = [store(), store()]; STORES.forEach(s => scene.add(s));
const PB = [progBar(), progBar()]; PB.forEach(p => scene.add(p));
const FLOOR = obj(new THREE.BoxGeometry(3.2, .04, 1.3).translate(0, -.02, 0), 2.2); scene.add(FLOOR);
const UNIT = .16;
const STK = Array.from({ length: 6 }, () => { const b = gridBox(.36, 1, .36, .09); scene.add(b); return b; });
const CAP = Array.from({ length: 3 }, () => { const b = gridBox(.36, 1, .36, .09); scene.add(b); return b; });
const PEOPLE = Array.from({ length: 6 }, () => { const p = pawn(1.5); scene.add(p); return p; });
const WEDGE = (() => { const p = [], n = 10, r = .52; for (let k = 0; k < n; k++) { const a = k / n * Math.PI / 5, b = (k + 1) / n * Math.PI / 5; p.push(Math.sin(a) * r, Math.cos(a) * r, .1, Math.sin(b) * r, Math.cos(b) * r, .1); } for (let k = 0; k < 6; k++) { const a = Math.PI / 5 * k / 5; p.push(0, 0, .1, Math.sin(a) * r, Math.cos(a) * r, .1); } const w = segs(p, 3, 1); w.userData.base = 1; scene.add(w); return w; })();

// ------------------------------------------------------------------ beats
const B = {
  tenth: at('0.1 seconds'), spend: at('shoppers spend'),
  goog: at('Google and'), brands: at('37 brands'), visits: at('30 million'), every: at('Every page'), nothing: at('Nothing else'),
  retail: at('Retail shoppers'), travel: at('Travel bookings'), form: at('And 22%'),
  why: at('Why is'), forget: at('Forget it'), nobody: at('Nobody notices'),
  slow: at('If your website'), we: at("That's what"), send: at('Send this'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [SW, ...MINI, ...STORES, ...PB, FLOOR, ...STK, ...CAP, ...PEOPLE, WEDGE, DOT].forEach(o => o.visible = false); }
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
function setSW(x, y, z, s, ang, acc = 0, o = 1) { place(SW, x, y, z); SW.scale.setScalar(Math.max(.001, s)); SW.userData.mh.rotation.z = -ang; look(SW, o, 1, acc); }
function stack(i, x, n, t0, t, acc = 0) { const h = Math.max(.001, n * UNIT * sp(seg(t, t0, t0 + .9))); const b = STK[i]; place(b, x, 0, 0); b.scale.set(1, h, 1); look(b, 1, 1, acc); return h; }
function cap(i, x, base, extra, t0, t) { const k = sp(seg(t, t0, t0 + .6)); const b = CAP[i]; place(b, x, base * UNIT, 0); b.scale.set(1, Math.max(.001, extra * UNIT * k), 1); look(b, 1, 1.3, 1); return base * UNIT + extra * UNIT * k; }
function bar(p, x, y, z, f, lime = false) { place(p, x, y, z); p.userData.fill.scale.x = Math.max(.001, f); look(p, 1, 1, lime ? 1 : 0); }
const CX = (SAFE.x0 + SAFE.x1) / 2;
const dots = t => '.'.repeat(1 + Math.floor(t * 3) % 3);

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a stopwatch, a 0.1 s wedge, two stacks of money
    const u = seg(t, 0, SC[1]);
    setCam(0, .85, 0, lerp(-16, 6, eio(u)), lerp(8, 13, u), lerp(10.6, 9.6, eio(u)), 34);
    const sw = sp(seg(t, .15, .7)); setSW(0, 1.95, 0, .9 * sw, t * 2.2, ss(seg(t, B.tenth, B.tenth + .5)));
    const wa = ss(seg(t, B.tenth, B.tenth + .4)); WEDGE.visible = wa > 0; place(WEDGE, 0, 1.95, 0); WEDGE.scale.setScalar(.9); WEDGE.position.z = .0; WEDGE.rotation.z = -t * 2.2; WEDGE.material.color.copy(_cl); WEDGE.material.opacity = wa;
    FLOOR.visible = true; look(FLOOR, .6, 1, 0);
    stack(0, -.8, 10, B.spend, t, 0);
    stack(1, .8, 10, B.spend + .3, t, 0); cap(1, .8, 10, .92, B.spend + 1.1, t);
    const [px, py] = proj(.8, 1.75, 0);
    drawTags.push(() => tag(px, py - 30, ['+9%'], { a: ss(seg(t, B.spend + 1.5, B.spend + 1.8)), px: 80, inv: true }));
    drawTags.push(() => burst(px, py + 30, t, B.spend + 1.2));
    drawTags.push(() => headline(['0.1 seconds faster,', 'shoppers spend 9% more.'], 390, 66, [null, '9% more.'], t, 1));
  }

  if (S === 1) { // 37 brands, 0.1 s faster, nothing else changed
    const u = seg(t, SC[1], SC[2]);
    setCam(0, .5, 0, lerp(8, -8, eio(u)), lerp(26, 34, u), lerp(9.8, 8.8, eio(u)), 36);
    MINI.forEach((m, i) => { const k = i < 37 ? sp(seg(t, B.brands - .6 + i * .035, B.brands - .2 + i * .035)) : 0; m.visible = k > .02; const x = (i % 7 - 3) * .34, z = (Math.floor(i / 7) - 2.5) * .3 + .2; m.position.set(x, (1 - k) * .7, z); m.scale.setScalar(Math.max(.001, k));
      const w = ss(seg(t, B.every + .3 + (i % 7) * .07 + Math.floor(i / 7) * .05, B.every + .7 + (i % 7) * .07 + Math.floor(i / 7) * .05)); look(m, 1, 1, w); });
    const swk = sp(seg(t, B.every - .2, B.every + .4)); setSW(0, 1.6, -.2, .8 * swk, ss(seg(t, B.every + .3, B.every + .9)) * .35, ss(seg(t, B.every + .8, B.every + 1.2)));
    const [gx, gy] = proj(0, 0, .2), [kx, ky] = proj(0, 1.6, -.2);
    drawTags.push(() => tag(CX, gy - 260, ['37 brands'], { a: ss(seg(t, B.brands + .2, B.brands + .5)) * (1 - ss(seg(t, B.visits + .6, B.visits + .9))), px: 58 }));
    drawTags.push(() => tag(CX, gy - 260, ['30 million visits'], { a: ss(seg(t, B.visits + .5, B.visits + .8)) * (1 - ss(seg(t, B.every, B.every + .3))), px: 58 }));
    drawTags.push(() => tag(kx, ky - 130, ['0.1 s faster'], { a: ss(seg(t, B.every + 1.0, B.every + 1.3)) * (1 - ss(seg(t, B.nothing + .6, B.nothing + .9))), px: 58, inv: true }));
    drawTags.push(() => tag(CX, gy - 260, ['nothing else changed'], { a: ss(seg(t, B.nothing + .5, B.nothing + .8)), px: 50, inv: true }));
    drawTags.push(() => burst(kx, ky, t, B.every + 1.0));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8))));
  }

  if (S === 2) { // three pairs: retail spend, travel bookings, form visits
    const u = seg(t, SC[2], SC[3]);
    setCam(0, .85, 0, lerp(-10, 9, eio(u)), lerp(6, 10, u), lerp(11.4, 10.6, eio(u)), 36);
    FLOOR.visible = true; look(FLOOR, .6, 1, 0);
    [[-.9, B.retail, 9.2, '+9%', 'RETAIL'], [0, B.travel, 10, '+10%', 'TRAVEL'], [.9, B.form, 21.6, '+22%', 'FORM']].forEach(([x, tb, pct, lab, sub], k) => {
      stack(k * 2, x - .21, 10, tb - .2, t, 0); const h = stack(k * 2 + 1, x + .21, 10, tb + .1, t, 0);
      const extra = pct / 10, top = cap(k, x + .21, 10, extra, tb + 1.0, t);
      const [px, py] = proj(x + .21, Math.max(top, 1.7) + .02, 0);
      drawTags.push(() => tag(px, py - 10, [lab], { a: ss(seg(t, tb + 1.4, tb + 1.7)), px: 50, sub, inv: true }));
      drawTags.push(() => burst(px, py + 60, t, tb + 1.1));
    });
    drawTags.push(() => srcNote(t, 1));
  }

  if (S === 3) { // loading… the customer leaves for the fast one
    const u = seg(t, SC[3], SC[4]);
    setCam(0, .6, .3, lerp(-12, 10, eio(u)), lerp(8, 13, u), lerp(9.6, 8.8, eio(u)), 36);
    const A = STORES[0], Bs = STORES[1]; place(A, -.62, 0, 0); place(Bs, .62, 0, 0); [A, Bs].forEach(s => s.scale.setScalar(.72));
    const gone = ss(seg(t, B.forget, B.forget + .5)); look(A, 1 - gone * .6, 1, 0);
    const fa = .35 * ss(seg(t, B.why, B.forget + .5)), fb = sp(seg(t, B.forget + 1.2, B.forget + 1.45));
    bar(PB[0], -.62, 1.15, .1, fa); bar(PB[1], .62, 1.15, .1, fb, fb > .99);
    look(Bs, 1, 1, ss(seg(t, B.forget + 1.4, B.forget + 1.9)) * .9);
    const walk = ss(seg(t, B.forget + .3, B.forget + 1.6)), enter = ss(seg(t, B.forget + 1.7, B.forget + 2.2)), P = PEOPLE[0];
    P.scale.setScalar(1.2 * (1 - enter * .97)); place(P, lerp(0, .62, walk), 0, lerp(1.35, 1.3, walk) - enter * 1.0, Math.PI + Math.sin(t * 3) * .05 * (1 - walk)); walkPose(P, t * 9, walk > .02 && walk < .99 ? 1 : 0); look(P, 1, 1, 1);
    const [px, py] = projObj(P, 1.0), [ax, ay] = proj(-.62, 1.4, 0), [bx, by] = proj(.62, 1.4, 0);
    drawTags.push(() => tag(px, py - 110, ['Why is this still loading?'], { a: ss(seg(t, B.why, B.why + .3)) * (1 - ss(seg(t, B.forget, B.forget + .2))), px: 34 }));
    drawTags.push(() => tag(ax, ay - 8, ['loading' + dots(t)], { a: ss(seg(t, B.why + .3, B.why + .6)) * (1 - gone * .5), px: 38 }));
    drawTags.push(() => tag(bx, by - 8, ['0.1 s'], { a: ss(seg(t, B.forget + 1.4, B.forget + 1.7)), px: 50, inv: true }));
    drawTags.push(() => burst(bx, by + 160, t, B.forget + 1.7));
  }

  if (S === 4) { // slow bar crawls, then Moodbod build: instant loads, customers stream in
    const u = seg(t, SC[4], SC[5]);
    setCam(0, .6, .2, lerp(8, -8, eio(u)), lerp(8, 12, u), lerp(10, 9.2, eio(u)), 36);
    const St = STORES[1]; place(St, 0, 0, 0); St.scale.setScalar(.95);
    const fast = t >= B.we, cyc = ((t - B.we) / 1.2) % 1;
    const f = fast ? Math.min(1, cyc * 5) : .45 * ss(seg(t, SC[4], B.we - .3));
    bar(PB[1], 0, 1.4, .1, f, fast && cyc * 5 >= 1); look(St, 1, 1, fast ? ss(seg(t, B.we, B.we + .5)) * .9 : 0);
    PEOPLE.slice(0, 4).forEach((p, i) => {
      const per = 3.2, ph = fast ? ((t - B.we - i * .8) / per) : -1, k = ph - Math.floor(ph), walk = ph < 0 ? 0 : Math.min(1, k / .55), ent = ph < 0 ? 0 : ss(seg(k, .55, .75));
      const waiting = !fast;
      p.visible = waiting ? i < 2 : (ph >= 0 && ent < .99 || ph >= 0 && k < .55);
      p.scale.setScalar(1.2 * (1 - ent * .97));
      if (waiting) place(p, -.4 + i * .7, 0, 1.4, Math.PI - .2 + Math.sin(t * 4 + i) * .05); else place(p, lerp(-1.5, -.2, ss(walk)), 0, lerp(1.4, 1.35, walk) - ent * 1.0, lerp(Math.PI / 2, Math.PI, ss(seg(k, .4, .6))));
      walkPose(p, t * 9 + i, !waiting && walk > .02 && walk < .99 ? 1 : 0); look(p, 1, 1, waiting ? 0 : 1);
    });
    const [sx, sy] = proj(0, 1.7, 0);
    drawTags.push(() => tag(sx, sy - 14, ['slow on a phone'], { a: ss(seg(t, B.slow + .6, B.slow + .9)) * (1 - ss(seg(t, B.we - .3, B.we))), px: 46 }));
    drawTags.push(() => tag(sx, sy - 14, ['loads in a blink'], { a: ss(seg(t, B.we + .8, B.we + 1.1)), px: 46, inv: true }));
    drawTags.push(() => tag(CX, 1130, ['built by Moodbod'], { a: ss(seg(t, B.we + .4, B.we + .75)), px: 56, inv: true }));
  }

  if (S === 5) { // CTA
    const u = seg(t, SC[5], DUR);
    setCam(0, .85, 0, lerp(-8, 6, eio(u)), lerp(7, 10, u), lerp(12.2, 11.4, eio(u)), 34);
    place(STORES[1], 0, 0, 0); STORES[1].scale.setScalar(.95); look(STORES[1], 1, 1, 0);
    bar(PB[1], 0, 1.4, .1, Math.min(1, ((t - SC[5]) % 1.2) * 4), true);
    PEOPLE.slice(0, 5).forEach((p, i) => { place(p, (i - 2) * .38, 0, 1.5 + (i % 2) * .22, Math.PI); p.scale.setScalar(1.2); look(p, 1, 1, i === 2 ? 1 : 0); });
    const head = 'Send this to the friend whose website takes forever to load.';
    const font = '74px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 5);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
    ls.forEach((ln, li) => {
      const lw = textW(ln, font); let x = CX - lw / 2; const y = 400 + li * 86;
      for (const w of ln.split(' ')) {
        const kk = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * kk / head.length;
        const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = kk >= head.indexOf('takes forever') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
        x += textW(w + ' ', font); wi++;
      }
    });
    g.restore(); });
    const t0 = tl.start + tl.dur + .1, pa = ss(seg(t, t0, t0 + .4));
    drawTags.push(() => {
      const w = 560, h = 92, x = CX - w / 2, y = 1330, word = 'SPEED', n = Math.floor(clamp((t - t0 - .5) / .9) * (word.length + .99));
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
