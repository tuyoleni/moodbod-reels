// Pizza Tracker (Domino's 2008) — decoy-3d format.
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
function projObj(o, y = 0) { o.updateWorldMatrix(true, false); P3.set(0, y, 0).applyMatrix4(o.matrixWorld).project(camera); return [(P3.x * .5 + .5) * W, (-P3.y * .5 + .5) * H]; }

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
const KEY = w => /[$%0-9]/.test(w) && !/^(1|2|5)$/.test(w);
function subtitles(t) {
  let cur = null; for (const c of CHUNKS) if (t >= c.t0 - .04 && t < c.t1 + .3 && c.sc < 6) cur = c;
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


// ------------------------------------------------------------------ objects (all new for this reel)
function bulb(lo = false) { // a light bulb: glass globe, neck, screw base
  const G = new THREE.Group();
  G.add(obj(new THREE.SphereGeometry(.15, lo ? 9 : 14, lo ? 7 : 10).translate(0, .3, 0), 2.2, 1));
  G.add(obj(new THREE.CylinderGeometry(.075, .09, .1, 10).translate(0, .12, 0), 2, 20));
  G.add(obj(new THREE.CylinderGeometry(.07, .07, .08, 10).translate(0, .04, 0), 2, 20));
  const core = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshBasicMaterial({ color: LIMEC, transparent: true, opacity: 0 }));
  core.position.y = .3; G.add(core); G.userData.core = core; return G;
}
function tracker(lo = false) { // five bulbs on a rail = the tracker, built as a real object
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(2.5, .07, .12).translate(0, -.035, 0), 2.4));
  const b = [0, 1, 2, 3, 4].map(i => { const o = bulb(lo); o.position.x = (i - 2) * .55; G.add(o); return o; });
  const wire = segs([-1.1, .02, .07, 1.1, .02, .07], 1.2, .5); wire.userData.base = .5; G.add(wire);
  G.userData.b = b; return G;
}
// light bulb i of tracker T: v in 0..1 (lime + glowing core)
function lit(T, i, v, s = 1) { const o = T.userData.b[i]; o.scale.setScalar(Math.max(.001, s)); look(o, .55 + .45 * Math.max(v, .2), 1 + .3 * v, v); o.userData.core.material.opacity = v; }
function shop() { // a small shop front: wall with a window grid, a closed door, an awning
  const G = new THREE.Group();
  G.add(gridBox(2.4, 1.7, .3, .17));
  const door = obj(new THREE.BoxGeometry(.6, 1.05, .06).translate(0, .525, .18), 2.6); door.position.x = .55; G.add(door);
  G.add(obj(new THREE.BoxGeometry(.05, .05, .05).translate(.75, .55, .22), 2));
  const win = obj(new THREE.BoxGeometry(.9, .6, .05).translate(-.5, .85, .18), 2.6); G.add(win);
  const sh = []; for (let k = 1; k < 6; k++) { const y = .55 + .6 * k / 6; sh.push(-.95, y, .21, -.05, y, .21); }
  const SH = segs(sh, 1.6, .9); SH.userData.base = .9; G.add(SH); // shutter slats over the window
  const aw = obj(new THREE.BoxGeometry(2.6, .06, .55).translate(0, 1.75, .2), 2.4); aw.rotation.x = .18; G.add(aw);
  G.userData.win = win; return G;
}
function pizza() {
  const G = new THREE.Group();
  G.add(obj(new THREE.CylinderGeometry(.42, .42, .05, 40).translate(0, .025, 0), 2.4, 20));
  const p = []; for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI; p.push(Math.cos(a) * .4, .053, Math.sin(a) * .4, -Math.cos(a) * .4, .053, -Math.sin(a) * .4); }
  [[.18, .1], [-.15, .2], [-.12, -.2], [.2, -.17], [0, 0], [-.27, -.02]].forEach(([x, z]) => { for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, b = (k + 1) / 10 * 6.283; p.push(x + Math.cos(a) * .055, .055, z + Math.sin(a) * .055, x + Math.cos(b) * .055, .055, z + Math.sin(b) * .055); } });
  const L = segs(p, 1.5, .8); L.userData.base = .8; G.add(L); return G;
}
function oven() { // pizza oven: body, mouth opening, chimney, glow inside
  const G = new THREE.Group();
  G.add(gridBox(1.5, 1.0, 1.0, .125));
  G.add(obj(new THREE.BoxGeometry(1.0, .34, .04).translate(0, .45, .52), 2.8));
  G.add(obj(new THREE.CylinderGeometry(.09, .09, .5, 10).translate(.45, 1.25, -.2), 2.2, 20));
  G.add(obj(new THREE.BoxGeometry(1.7, .08, 1.15).translate(0, -.04, 0), 2.2));
  return G;
}
function pizzaBox() { // a box with a lid hinged at the back
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(1.0, .12, 1.0).translate(0, .06, 0), 2.6));
  const hinge = new THREE.Group(); hinge.position.set(0, .12, -.5);
  hinge.add(obj(new THREE.BoxGeometry(1.0, .03, 1.0).translate(0, .015, .5), 2.6)); G.add(hinge);
  G.userData.lid = hinge; return G;
}
function bench() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(1.1, .06, .4).translate(0, .42, 0), 2.4)); [-.48, .48].forEach(x => G.add(obj(new THREE.BoxGeometry(.06, .42, .36).translate(x, .21, 0), 2.2))); return G; }
function phone() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.62, 1.25, .06).translate(0, .625, 0), 2.8)); G.add(obj(new THREE.BoxGeometry(.54, 1.08, .02).translate(0, .64, .035), 1.6)); return G; }
function bubble() { // a chat message: rounded-ish slab with a tail
  const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.9, .26, .05), 2.4));
  const p = [-.32, .03, .03, .18, .03, .03, -.32, -.04, .03, .05, -.04, .03, -.42, -.13, 0, -.32, -.2, 0];
  const L = segs(p, 1.5, .8); L.userData.base = .8; G.add(L); return G;
}
const SHOP = shop(); scene.add(SHOP);
const TR = tracker(); scene.add(TR);
const MANY = Array.from({ length: 15 }, () => { const o = tracker(true); scene.add(o); return o; });
const PZ = pizza(); scene.add(PZ);
const OV = oven(); scene.add(OV);
const BOX = pizzaBox(); scene.add(BOX);
const BENCH = bench(); scene.add(BENCH);
const PH = phone(); scene.add(PH);
const BUB = Array.from({ length: 8 }, () => { const o = bubble(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 5 }, () => { const p = pawn(1.5); scene.add(p); return p; });
const FLOOR = obj(new THREE.BoxGeometry(3.4, .04, 1.6).translate(0, -.02, 0), 2.2); scene.add(FLOOR);

// ------------------------------------------------------------------ beats
const B = {
  imp: at("aren't impatient"), see: at("They just can't"),
  y08: at('In 2008'), five: at('5 lights'), o1: at('Order placed'), o2: at('Prep.'), o3: at('Oven.'), o4: at('Box.'), o5: at('Out the door'),
  sp: at('Same pizza'), so: at('Same oven'), sd: at('Same driver'), watch: at('But now'),
  mil: at('1 million'), two: at('under 2'), bil: at('It has now'), b18: at('1.8 billion'),
  wait: at('Waiting feels'), work: at('see the work'),
  hi: at('Hi! Is my'), sorry: at('Sorry'), every: at('Every'), cant: at("who can't see"), we: at("That's what"), step: at('every step'),
};
const STAGES = ['ORDER PLACED', 'PREP', 'OVEN', 'BOX', 'OUT THE DOOR'];
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [SHOP, TR, ...MANY, PZ, OV, BOX, BENCH, PH, ...BUB, ...PEOPLE, FLOOR, DOT].forEach(o => o.visible = false); }
function headline(lines, y, px, hl, t, a = 1) {
  const font = `${px}px Serif`; g.save(); g.font = font; g.textAlign = 'left'; g.globalAlpha = a;
  lines.forEach((ln, i) => {
    const w = textW(ln, font), x = (SAFE.x0 + SAFE.x1) / 2 - w / 2, yy = y + i * (px * 1.12);
    if (hl[i]) { const k = ln.indexOf(hl[i]), pre = textW(ln.slice(0, k), font), hw = textW(hl[i], font); g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x + pre - 10, yy - px * .8, hw + 20, px * 1.0, 10); g.fill(); g.fillStyle = CSS.ink; g.fillText(ln.slice(0, k), x, yy); g.fillStyle = '#111'; g.fillText(hl[i], x + pre, yy); g.fillStyle = CSS.ink; g.fillText(ln.slice(k + hl[i].length), x + pre + hw, yy); }
    else { g.fillStyle = CSS.ink; g.fillText(ln, x, yy); }
  });
  g.restore();
}
const place = (o, x, y, z, ry = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); };
const CX = (SAFE.x0 + SAFE.x1) / 2;
// glow halos on lit bulbs of a tracker
function bulbGlows(T, vals, glows, r = 70) { vals.forEach((v, i) => { if (v > .02) { const o = T.userData.b[i]; const [x, y] = projObj(o, .3); glows.push(() => halo(x, y, r, v * .8, true)); } }); }

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a customer paces outside a shop with the shutters down; inside, the work glows unseen
    const u = seg(t, 0, SC[1]);
    setCam(0, 1.0, 0, lerp(-18, 6, eio(u)), lerp(5, 9, u), lerp(9.8, 8.8, eio(u)), 36);
    place(SHOP, 0, 0, -.4); look(SHOP, 1, 1, 0);
    FLOOR.visible = true; look(FLOOR, .45, 1, 0);
    const P = PEOPLE[0]; const px = Math.sin(t * 1.7) * .75;
    place(P, px, 0, .75, Math.cos(t * 1.7) > 0 ? Math.PI / 2 : -Math.PI / 2); walkPose(P, t * 8, 1); look(P, 1, 1, 0);
    if (t > B.see - .1) { place(P, px, 0, .75, Math.PI); walkPose(P, 0, 0); P.userData.I.rotation.z = Math.sin(t * 5) * .05; }
    const sv = ss(seg(t, B.see, B.see + .5)); look(SHOP, 1 - .45 * sv, 1, 0);
    const [wx, wy] = proj(-.5, .85, -.2);
    glows.push(() => halo(wx, wy, 140 + 30 * Math.sin(t * 6), .35 + .5 * sv, true));
    drawTags.push(() => tag(wx, wy - 120, ['the work'], { a: sv, px: 44, inv: true, anchor: [wx, wy] }));
    drawTags.push(() => headline(["Your customers aren't", "impatient."], 390, 66, [null, 'impatient.'], t, 1));
  }

  if (S === 1) { // the tracker: five bulbs pop in on a rail, then light one by one
    const u = seg(t, SC[1], SC[2]);
    setCam(0, .55, 0, lerp(12, -10, eio(u)), lerp(6, 10, u), lerp(8.4, 7.8, eio(u)), 36);
    place(TR, 0, .3, 0); look(TR, 1, 1, 0);
    const on = [B.o1, B.o2, B.o3, B.o4, B.o5]; const vals = [];
    for (let i = 0; i < 5; i++) { const s = sp(seg(t, B.five - .2 + i * .12, B.five + .3 + i * .12)); const v = ss(seg(t, on[i], on[i] + .2)); lit(TR, i, v, s); vals.push(v); }
    bulbGlows(TR, vals, glows);
    let cur = -1; on.forEach((o, i) => { if (t >= o) cur = i; });
    if (cur >= 0) { const [bx, by] = projObj(TR.userData.b[cur], .3); drawTags.push(() => tag(bx, by - 120, [STAGES[cur]], { a: ss(seg(t, on[cur], on[cur] + .15)), px: 50, inv: true, anchor: [bx, by - 40] })); drawTags.push(() => burst(bx, by, t, on[cur])); }
    else drawTags.push(() => tag(CX, 560, ['2008'], { a: ss(seg(t, B.y08, B.y08 + .3)), px: 120 }));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)), "DOMINO'S PIZZA TRACKER · JAN 2008"));
  }

  if (S === 2) { // same pizza goes in the oven, into the box, off it goes — and now the bulbs follow it
    const u = seg(t, SC[2], SC[3]);
    setCam(.2, .85, 0, lerp(-14, 12, eio(u)), lerp(10, 14, u), lerp(8.4, 7.9, eio(u)), 36);
    place(OV, -.55, 0, 0); OV.scale.setScalar(.8); look(OV, 1, 1, ss(seg(t, B.so, B.so + .3)) * (1 - ss(seg(t, B.sd, B.sd + .3))) * .9);
    const inO = ss(seg(t, B.sp + .2, B.so)), outO = ss(seg(t, B.sd - .5, B.sd));
    const pzx = outO > 0 ? lerp(-.55, .9, outO) : lerp(-1.6, -.55, inO), pzz = outO > 0 ? .1 : lerp(.9, 0, inO);
    place(PZ, pzx, outO > 0 ? lerp(.38, .13, outO) : .38, pzz); PZ.scale.setScalar(.8); look(PZ, inO > .95 && outO < .05 ? .25 : 1, 1, 0);
    place(BOX, .9, 0, .1); BOX.scale.setScalar(.75); look(BOX, 1, 1, 0);
    const close = sp(seg(t, B.sd + .1, B.sd + .5)); BOX.userData.lid.rotation.x = lerp(-1.9, 0, close);
    const go = eio(seg(t, B.sd + .6, B.watch + .2)); BOX.position.x = .9 + go * 2.4; PZ.position.x += go * 2.4;
    if (outO > .99) { PZ.position.y = .13; }
    const [ox, oy] = proj(-.55, .4, .45); glows.push(() => halo(ox, oy, 120, ss(seg(t, B.so, B.so + .3)) * (1 - ss(seg(t, B.sd, B.sd + .3))), true));
    const w = ss(seg(t, B.watch - .1, B.watch + .3)); place(TR, .1, 1.3, 0); TR.scale.setScalar(.8 * Math.max(.001, sp(seg(t, B.watch - .1, B.watch + .4))));
    const vals = [0, 1, 2, 3, 4].map(i => ss(seg(t, B.watch + .15 + i * .2, B.watch + .3 + i * .2))); vals.forEach((v, i) => lit(TR, i, v)); if (w > 0) bulbGlows(TR, vals, glows, 50);
    [['same pizza', B.sp, PZ, .1], ['same oven', B.so, OV, 1.05], ['same driver', B.sd, BOX, .2]].forEach(([s, tb, o, y], k) => {
      const nx = k === 0 ? B.so : k === 1 ? B.sd : B.watch; const a = ss(seg(t, tb, tb + .2)) * (1 - ss(seg(t, nx - .1, nx + .1)));
      if (a > 0) { const [x, yy] = projObj(o, y); drawTags.push(() => tag(x, yy - 60, [s], { a, px: 48, anchor: [x, yy] })); }
    });
  }

  if (S === 3) { // a field of trackers, lights rippling in a wave; pull back for the 1.8 billion
    const u = seg(t, SC[3], SC[4]); const pb = eio(seg(t, B.bil, B.bil + 1.6));
    setCam(0, .4, -1.5 * pb, lerp(-16, 10, eio(u)), lerp(14, 26, pb), lerp(7.2, 12.5, pb), 38);
    MANY.forEach((T, i) => {
      const r = Math.floor(i / 3), c = i % 3; place(T, (c - 1) * 2.75, 0, -r * 1.25 + .6); T.scale.setScalar(.95); look(T, 1 - r * .1, 1, 0);
      const app = r === 0 ? 1 : ss(seg(t, B.mil + r * .12, B.mil + .4 + r * .12)) * (r < 3 ? 1 : ss(seg(t, B.bil, B.bil + 1.2)));
      for (let k = 0; k < 5; k++) { const ph = ((t * 1.6 - k * .22 - r * .18 - c * .1) % 1.6 + 1.6) % 1.6; lit(T, k, (ph < .9 ? 1 : 0) * app, Math.max(.001, sp(clamp(app * 1.2)))); }
    });
    drawTags.push(() => tag(CX, 620, ['1,000,000 users'], { a: ss(seg(t, B.mil + .1, B.mil + .4)) * (1 - ss(seg(t, B.bil - .1, B.bil + .1))), px: 64, inv: true, sub: 'IN UNDER 2 MONTHS' }));
    drawTags.push(() => tag(CX, 620, ['1.8 billion orders'], { a: ss(seg(t, B.b18, B.b18 + .3)), px: 64, inv: true, sub: 'TRACKED BY 2023' }));
    drawTags.push(() => burst(CX, 560, t, B.b18 + .2));
    drawTags.push(() => srcNote(t, 1, "DOMINO'S · 2008 & 2023"));
  }

  if (S === 4) { // someone waits on a bench, calm, watching the bulbs light
    const u = seg(t, SC[4], SC[5]);
    setCam(.05, .85, 0, lerp(16, 4, eio(u)), lerp(5, 8, u), lerp(7.4, 6.8, eio(u)), 36);
    place(BENCH, -.55, 0, .3, .3); look(BENCH, 1, 1, 0);
    const P = PEOPLE[0]; place(P, -.55, .24, .38, .3 + .5); P.userData.L.rotation.x = -1.4; P.userData.R.rotation.x = -1.4; P.userData.AL.rotation.x = -.4; P.userData.AR.rotation.x = -.4; P.userData.AL.rotation.z = 0; look(P, 1, 1, 0);
    P.userData.I.rotation.x = Math.sin(t * 1.4) * .03;
    place(TR, .55, 1.0, -.3, -.4); TR.scale.setScalar(.55);
    const vals = [0, 1, 2, 3, 4].map(i => ss(seg(t, SC[4] + .15 + i * .32, SC[4] + .3 + i * .32))); vals.forEach((v, i) => lit(TR, i, v)); bulbGlows(TR, vals, glows, 45);
    const gz = TR.userData.b[Math.min(4, Math.floor((t - SC[4] - .15) / .32))]; const [hx, hy] = projObj(P, 1.25);
    if (gz) { const [bx, by] = projObj(gz, .3); glows.push(() => { g.save(); g.strokeStyle = 'rgba(214,242,90,.55)'; g.setLineDash([6, 10]); g.lineWidth = 2; g.beginPath(); g.moveTo(hx, hy); g.lineTo(bx, by); g.stroke(); g.restore(); }); }
    drawTags.push(() => tag(CX, 1170, ['see the work'], { a: ss(seg(t, B.work, B.work + .3)), px: 60, inv: true }));
  }

  if (S === 5) { // owner's phone buzzes with 'is it ready?' messages; then a tracker replaces them
    const u = seg(t, SC[5], SC[6]);
    setCam(0, .95, 0, lerp(-10, 10, eio(u)), lerp(7, 11, u), lerp(7.0, 6.6, eio(u)), 36);
    const O = PEOPLE[1]; place(O, -.7, 0, .5, .5); O.scale.setScalar(1.35); look(O, 1, 1, 0);
    const think = ss(seg(t, B.sorry, B.sorry + .3)) * (1 - ss(seg(t, B.we, B.we + .3))); O.userData.AR.rotation.x = -1.2 * think; O.userData.I.rotation.z = -.06 * think;
    const buzz = t < B.we ? Math.sin(t * 60) * .012 * (Math.floor(t * 2) % 2) : 0;
    place(PH, .25 + buzz, 0, 0, -.15); look(PH, 1, 1, ss(seg(t, B.we, B.we + .5)) * .9);
    const times = [B.hi, B.hi + .7, B.every, B.every + .35, B.every + .7, B.every + 1.05, B.every + 1.4, B.every + 1.75];
    const gone = ss(seg(t, B.we - .1, B.we + .5));
    BUB.forEach((b, i) => {
      const s = sp(seg(t, times[i], times[i] + .4)); if (s <= 0) return;
      const row = i % 4, side = i < 4 ? 0 : 1;
      place(b, .25 + (i % 2 ? .12 : -.12) + side * .02 + gone * (2.5 + i * .2), .35 + row * .26 + side * .13 + gone * .4, .1 + side * .06 + i * .01, -.15 + gone * .5);
      b.scale.setScalar(Math.max(.001, s * .62)); look(b, 1 - gone, 1, 0);
    });
    if (t > B.we) {
      place(TR, .3, 1.55, .15, -.15); TR.scale.setScalar(.48 * Math.max(.001, sp(seg(t, B.we + .1, B.we + .5))));
      const vals = [0, 1, 2, 3, 4].map(i => ss(seg(t, B.step - .3 + i * .18, B.step - .15 + i * .18))); vals.forEach((v, i) => lit(TR, i, v)); bulbGlows(TR, vals, glows, 40);
    }
    const [px, py] = projObj(PH, 1.3);
    drawTags.push(() => tag(px, py - 40, ['is it ready?'], { a: ss(seg(t, B.hi, B.hi + .2)) * (1 - ss(seg(t, B.every + 2.2, B.every + 2.5))), px: 46 }));
    drawTags.push(() => tag(CX, 1220, ['order page: every step'], { a: ss(seg(t, B.step, B.step + .3)), px: 52, inv: true, sub: 'MOODBOD BUILDS' }));
    drawTags.push(() => burst(px, py + 60, t, B.step + .5));
  }

  if (S === 6) { // CTA
    const u = seg(t, SC[6], DUR);
    setCam(0, .55, 0, lerp(-8, 6, eio(u)), lerp(7, 10, u), lerp(8.6, 8.0, eio(u)), 34);
    place(TR, 0, .4, 0); TR.scale.setScalar(1);
    const vals = [0, 1, 2, 3, 4].map(i => { const ph = ((t - SC[6]) * 1.2 - i * .18) % 1.6; return ph > 0 && ph < 1.1 ? 1 : 0; });
    vals.forEach((v, i) => lit(TR, i, v)); bulbGlows(TR, vals, glows, 55);
    const head = "Send this to the friend who answers 'is it ready?' all day.";
    const font = '72px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 6);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
      ls.forEach((ln, li) => {
        const lw = textW(ln, font); let x = CX - lw / 2; const y = 400 + li * 84;
        for (const w of ln.split(' ')) {
          const kk = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * kk / head.length;
          const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = kk >= head.indexOf("'is it") && kk < head.indexOf('all day') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
          x += textW(w + ' ', font); wi++;
        }
      });
      g.restore(); });
    const t0 = tl.start + tl.dur + .1, pa = ss(seg(t, t0, t0 + .4));
    drawTags.push(() => {
      const w = 560, h = 92, x = CX - w / 2, y = 1280, word = 'TRACK', n = Math.floor(clamp((t - t0 - .5) / .9) * (word.length + .99));
      g.save(); g.globalAlpha = pa; g.strokeStyle = CSS.ink; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.stroke();
      g.font = '600 38px Jost'; g.letterSpacing = '6px'; g.fillStyle = CSS.ink; g.textAlign = 'left'; g.fillText('DM  ' + word.slice(0, n) + (n < word.length && Math.floor(t * 3) % 2 ? '|' : ''), x + 44, y + 60); g.letterSpacing = '0px';
      g.fillStyle = CSS.lime; g.beginPath(); g.arc(x + w - 46, y + h / 2, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.moveTo(x + w - 54, y + h / 2 - 12); g.lineTo(x + w - 54, y + h / 2 + 12); g.lineTo(x + w - 34, y + h / 2); g.closePath(); g.fill();
      g.restore();
    });
    const hA = ss(seg(t, t0 + 1.6, t0 + 2.0));
    drawTags.push(() => {
      const font = '54px Serif', h = '@moodbod.agency', w = textW(h, font);
      g.save(); g.globalAlpha = hA; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.font = '600 24px Jost'; g.letterSpacing = '4px'; g.fillText('FOLLOW FOR MORE', CX, 1420); g.letterSpacing = '0px';
      g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(CX - w / 2 - 16, 1440, w + 32, 66, 12); g.fill();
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
