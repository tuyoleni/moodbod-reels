// First Glance (Lindgaard et al. 2006, 50 ms first impressions) — decoy-3d format.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, mulberry } from '/core/lib.js';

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
  let cur = null; for (const c of CHUNKS) if (t >= c.t0 - .04 && t < c.t1 + .3 && c.sc > 0 && c.sc < 6) cur = c;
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
const R90 = Math.PI / 2;
function pageLayout(w, h, bad = false, seed = 3) { // a web page as a physical panel: frame, nav, hero, cards
  const G = new THREE.Group(); const blocks = [];
  G.add(obj(new THREE.BoxGeometry(w, h, .015), 2.2));
  const blk = (x, y, bw, bh, lw = 1.8) => { const o = obj(new THREE.BoxGeometry(bw, bh, .012).translate(0, 0, .014), lw); o.position.set(x, y, 0); G.add(o); blocks.push(o); return o; };
  if (!bad) {
    blk(0, h * .4, w * .88, h * .09);
    blk(0, h * .1, w * .88, h * .36);
    [-1, 0, 1].forEach(i => blk(i * w * .3, -h * .27, w * .26, h * .26));
    const p = []; [-1, 0, 1].forEach(i => { for (let k = 0; k < 2; k++) { const y = -h * .45 + k * .035; p.push(i * w * .3 - w * .1, y, .02, i * w * .3 + w * .08, y, .02); } });
    const L = segs(p, 1.2, .6); L.userData.base = .6; G.add(L);
  } else {
    const r = mulberry(seed);
    for (let k = 0; k < 11; k++) blk((r() - .5) * w * .7, (r() - .5) * h * .75, w * (.12 + r() * .3), h * (.06 + r() * .2), 1.4);
    const p = []; for (let k = 0; k < 16; k++) { const y = (r() - .5) * h * .85, x = (r() - .5) * w * .6; p.push(x, y, .02, x + w * (.1 + r() * .25), y, .02); }
    const L = segs(p, 1.1, .55); L.userData.base = .55; G.add(L);
  }
  G.userData.blocks = blocks; return G;
}
function stopwatch() { // dial faces +z: body, 20 ticks, crown + button, a hand, a lime 1/20 sector
  const G = new THREE.Group();
  G.add(obj(new THREE.CylinderGeometry(.9, .9, .22, 56).rotateX(R90), 2.8, 20));
  const p = [...ringSegs(.8, 64).map((v, i) => i % 3 === 1 ? 0 : v)];
  const rp = []; for (let i = 0; i < p.length; i += 3) rp.push(p[i], p[i + 2], .12); // ring in the xy plane
  for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, r0 = k % 5 ? .7 : .62; rp.push(Math.sin(a) * r0, Math.cos(a) * r0, .12, Math.sin(a) * .78, Math.cos(a) * .78, .12); }
  const T = segs(rp, 1.6, .85); T.userData.base = .85; G.add(T);
  G.add(obj(new THREE.CylinderGeometry(.08, .08, .16, 10).translate(0, .98, 0), 2.2, 20));
  G.add(obj(new THREE.BoxGeometry(.3, .09, .14).translate(0, 1.1, 0), 2.4));
  const sb = obj(new THREE.BoxGeometry(.16, .07, .12).translate(0, .98, 0), 2.2); sb.rotation.z = -.75; G.add(sb);
  const sec = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI * 2 / 20; sec.push(0, 0, .125, Math.sin(a) * .66, Math.cos(a) * .66, .125); }
  const S = segs(sec, 2.2, 1); S.userData.base = 1; G.add(S);
  const hand = new THREE.Group(); hand.position.z = .14; hand.add(obj(new THREE.BoxGeometry(.035, .72, .02).translate(0, .26, 0), 2.4)); G.add(hand);
  G.add(obj(new THREE.CylinderGeometry(.06, .06, .05, 14).rotateX(R90).translate(0, 0, .15), 2.2, 20));
  G.add(obj(new THREE.BoxGeometry(.6, .1, .34).translate(0, -.95, 0), 2.2)); // little stand
  G.userData.hand = hand; G.userData.sec = S; return G;
}
function monitor() { // a 2006 lab monitor: thick bezel, neck, foot; a page panel sits on the screen
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(.6, .04, .4).translate(0, .02, 0), 2.2));
  G.add(obj(new THREE.BoxGeometry(.12, .3, .1).translate(0, .18, -.05), 2.2));
  G.add(obj(new THREE.BoxGeometry(1.45, 1.05, .32).translate(0, .82, -.05), 2.8));
  const scr = obj(new THREE.BoxGeometry(1.25, .86, .02).translate(0, .82, .12), 1.8); G.add(scr);
  const pg = pageLayout(1.12, .74); pg.position.set(0, .82, .14); G.add(pg);
  G.userData.scr = scr; G.userData.pg = pg; return G;
}
function desk() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(2.0, .06, .9).translate(0, .78, 0), 2.4)); [[-.9, -.38], [.9, -.38], [-.9, .38], [.9, .38]].forEach(([x, z]) => G.add(obj(new THREE.BoxGeometry(.05, .78, .05).translate(x, .39, z), 2))); return G; }
function chair() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.5, .05, .5).translate(0, .46, 0), 2.2)); G.add(obj(new THREE.BoxGeometry(.5, .55, .05).translate(0, .76, .24), 2.2)); [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]].forEach(([x, z]) => G.add(obj(new THREE.BoxGeometry(.04, .46, .04).translate(x, .23, z), 1.8))); return G; }
function fader(vertical = false, len = 2.6) { // a rating slider: track with ticks, a knob
  const G = new THREE.Group();
  if (!vertical) {
    G.add(obj(new THREE.BoxGeometry(len, .06, .12), 2.4));
    const p = []; for (let k = 0; k <= 10; k++) { const x = -len / 2 + len * k / 10, h = k % 5 ? .08 : .15; p.push(x, -.09, .07, x, -.09 - h, .07); }
    const L = segs(p, 1.4, .7); L.userData.base = .7; G.add(L);
    const kn = obj(new THREE.BoxGeometry(.18, .38, .24), 2.6); G.add(kn); G.userData.knob = kn;
  } else {
    G.add(obj(new THREE.BoxGeometry(.06, len, .1).translate(0, len / 2, 0), 2.2));
    const kn = obj(new THREE.BoxGeometry(.32, .12, .22), 2.4); G.add(kn); G.userData.knob = kn;
  }
  G.userData.len = len; G.userData.v = vertical; return G;
}
function setF(F, v) { const k = F.userData.knob, L = F.userData.len; if (F.userData.v) k.position.y = .08 + v * (L - .16); else k.position.x = -L / 2 + v * L; }
function laptop() { // base with keyboard, lid on a hinge; two pages on the lid (old one, new one)
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(1.3, .05, .85).translate(0, .025, 0), 2.6));
  const kp = []; for (let r = 0; r < 4; r++) { const z = -.3 + r * .1; kp.push(-.5, .052, z, .5, .052, z); } for (let c = 0; c <= 10; c++) { const x = -.5 + c * .1; kp.push(x, .052, -.3, x, .052, 0); }
  const K = segs(kp, 1.1, .5); K.userData.base = .5; G.add(K);
  const hinge = new THREE.Group(); hinge.position.set(0, .05, -.42); G.add(hinge);
  hinge.add(obj(new THREE.BoxGeometry(1.3, .85, .04).translate(0, .425, 0), 2.6));
  const old = pageLayout(1.12, .68, true, 7); old.position.set(0, .44, .03); hinge.add(old);
  const neu = pageLayout(1.12, .68, false); neu.position.set(0, .44, .03); hinge.add(neu);
  G.userData.lid = hinge; G.userData.old = old; G.userData.neu = neu; return G;
}
function cafeTable() { const G = new THREE.Group(); G.add(obj(new THREE.CylinderGeometry(.75, .75, .05, 36).translate(0, .74, 0), 2.4, 20)); G.add(obj(new THREE.CylinderGeometry(.04, .04, .72, 8).translate(0, .37, 0), 2, 20)); G.add(obj(new THREE.CylinderGeometry(.32, .32, .03, 24).translate(0, .015, 0), 2, 20)); return G; }
function stool() { const G = new THREE.Group(); G.add(obj(new THREE.CylinderGeometry(.22, .22, .05, 20).translate(0, .5, 0), 2.2, 20)); [0, 1, 2].forEach(k => { const a = k / 3 * Math.PI * 2; const l = obj(new THREE.BoxGeometry(.035, .5, .035).translate(Math.cos(a) * .15, .25, Math.sin(a) * .15), 1.8); G.add(l); }); return G; }
function mark(good) { const p = good ? [-.12, 0, 0, -.03, -.1, 0, -.03, -.1, 0, .15, .14, 0] : [-.11, -.11, 0, .11, .11, 0, -.11, .11, 0, .11, -.11, 0]; const L = segs(p, 5, 1); L.userData.base = 1; const G = new THREE.Group(); G.add(L); return G; }

const SW = stopwatch(); scene.add(SW);
const MON = monitor(); scene.add(MON);
const DESK = desk(); scene.add(DESK);
const CHAIR = chair(); scene.add(CHAIR);
const FH = fader(false, 2.0); scene.add(FH);
const MINI = [pageLayout(1.0, .66, false), pageLayout(1.0, .66, true, 11), pageLayout(1.0, .66, false), pageLayout(1.0, .66, true, 19)]; MINI.forEach(o => scene.add(o));
const FV = Array.from({ length: 10 }, () => { const o = fader(true, 1.7); scene.add(o); return o; });
const STREAM = Array.from({ length: 7 }, (_, i) => { const o = pageLayout(.8, .55, i % 2 === 1, 30 + i); scene.add(o); return o; });
const MARKS = Array.from({ length: 7 }, (_, i) => { const o = mark(i % 2 === 0); scene.add(o); return o; });
const LAP = laptop(); scene.add(LAP);
const TABLE = cafeTable(); scene.add(TABLE);
const STOOL = stool(); scene.add(STOOL);
const PEOPLE = Array.from({ length: 3 }, () => { const p = pawn(1.5); scene.add(p); return p; });

// ------------------------------------------------------------------ beats
const B = {
  judged: at('judged'), frac: at('1/20'),
  y06: at('In 2006'), flashed: at('flashed'), half: at('half a second'), fifty: at('just 50'),
  rated: at('People rated'), liked: at('liked'), each: at('each page'), one: at('from 1'), hund: at('to 100'),
  s50: at('The 50 ms'), closely: at('closely'), matched: at('matched'), halfs: at('half-second ones'),
  decide: at('We decide'), like: at('like something'), before: at('before we'), word: at('read a word'),
  looks: at('This looks old'), next: at('Next.'), but: at('But we have'), best: at('best prices'), never: at('She never'), we: at("That's what"), glance: at('first glance'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [SW, MON, DESK, CHAIR, FH, ...MINI, ...FV, ...STREAM, ...MARKS, LAP, TABLE, STOOL, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); }); PEOPLE.forEach(p => { p.scale.setScalar(1.2); ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); }); }
function headline(lines, y, px, hl, a = 1) {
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
function sit(P) { P.userData.L.rotation.x = -1.45; P.userData.R.rotation.x = -1.45; P.userData.AL.rotation.x = -.9; P.userData.AR.rotation.x = -.9; }
// hand angle: spins fast from frame 1, decelerates and lands exactly on the 1/20 mark
function handAngle(t, t1) { const u = clamp(t / t1); return (1 + 1 / 20) * Math.PI * 2 * (1 - Math.pow(1 - u, 2.2)) + (u >= 1 ? Math.sin((t - t1) * 18) * .03 * Math.exp(-(t - t1) * 5) : 0); }

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // hook: a stopwatch hand races and stops on one twentieth; behind, a lab monitor flickers a page
    const u = seg(t, 0, SC[1]);
    setCam(0, 1.15, 0, lerp(-14, 4, eio(u)), lerp(4, 8, u), lerp(7.4, 6.4, eio(u)), 36);
    place(SW, 0, 1.0, 0); look(SW, 1, 1, 0);
    const lit = ss(seg(t, B.frac, B.frac + .25));
    SW.userData.hand.rotation.z = -handAngle(t, B.frac);
    look(SW.userData.sec, .15 + .85 * lit, 1 + lit, 1);
    place(MON, -2.0, 0, -2.2, .35); look(MON, .35, 1, 0);
    MON.userData.pg.visible = Math.floor(t * 7) % 3 === 0;
    const [sx, sy] = projObj(SW, .45);
    glows.push(() => halo(sx + 20, sy - 60, 120 + 220 * lit, .2 + .6 * lit, true));
    drawTags.push(() => burst(sx + 20, sy - 70, t, B.frac + .1));
    drawTags.push(() => tag(sx + 150, sy - 230, ['0.05 s'], { a: lit, px: 48, inv: true, anchor: [sx + 30, sy - 110] }));
    drawTags.push(() => headline(['Your website gets judged', 'in 1/20 of a second.'], 380, 64, [null, '1/20 of a second.']));
  }

  if (S === 1) { // the lab: a volunteer at a desk; the monitor flashes pages, one long, one barely there
    const u = seg(t, SC[1], SC[2]);
    setCam(0, 1.0, 0, lerp(-30, -12, eio(u)), lerp(10, 7, u), lerp(7.8, 5.6, eio(seg(t, B.half - .5, B.fifty + 1.2))), 36);
    place(DESK, 0, 0, -.2); look(DESK, .8, 1, 0);
    place(MON, 0, .81, -.35); look(MON, 1, 1, 0);
    place(CHAIR, .05, 0, .75, Math.PI); look(CHAIR, .8, 1, 0);
    const P = PEOPLE[0]; place(P, .05, .14, .62, Math.PI); sit(P); look(P, 1, 1, 0);
    P.userData.I.rotation.x = .05 * ss(seg(t, B.fifty, B.fifty + .2)); // a small flinch on the 50 ms flash
    // flashes: a few quick ones on 'flashed', a 0.5 s one on 'half a second', a 2-frame one on '50'
    const fl = [[B.flashed, .25], [B.flashed + .5, .25], [B.flashed + 1.0, .25], [B.half + .25, .5], [B.fifty + .45, .067]];
    let on = 0; for (const [a, d] of fl) if (t >= a && t < a + d) on = 1;
    MON.userData.pg.visible = on > 0; look(MON.userData.scr, on ? 1 : .4, 1, on * .9);
    const [mx, my] = proj(0, 1.63, -.2);
    if (on) glows.push(() => halo(mx, my, 260, .55, true));
    const aft = Math.exp(-Math.max(0, t - B.fifty - .45) * 3) * (t > B.fifty + .45 ? 1 : 0); glows.push(() => halo(mx, my, 160, aft * .5, true));
    drawTags.push(() => burst(mx, my, t, B.fifty + .45));
    drawTags.push(() => tag(mx, my - 260, ['500 ms'], { a: ss(seg(t, B.half, B.half + .2)) * (1 - ss(seg(t, B.fifty, B.fifty + .2))), px: 52, anchor: [mx, my - 150] }));
    drawTags.push(() => tag(mx, my - 260, ['50 ms'], { a: ss(seg(t, B.fifty + .45, B.fifty + .6)), px: 60, inv: true, anchor: [mx, my - 150] }));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)), 'CARLETON UNIVERSITY · OTTAWA · 2006'));
  }

  if (S === 2) { // a rating slider from 1 to 100; the knob jumps for each page shown above it
    const u = seg(t, SC[2], SC[3]);
    setCam(0, 1.15, 0, lerp(16, -8, eio(u)), lerp(9, 12, u), lerp(7.2, 6.6, eio(u)), 36);
    place(FH, 0, .75, 0); look(FH, 1, 1, 0);
    const keys = [[SC[2], .5], [B.rated + .2, .82], [B.liked, .2], [B.each, .64], [B.one, .02], [B.hund, .98], [B.hund + .9, .74]];
    let v = keys[0][1]; for (let i = 1; i < keys.length; i++) { const k = sp(seg(t, keys[i][0], keys[i][0] + .45)); v = lerp(v, keys[i][1], k); }
    setF(FH, v); look(FH.userData.knob, 1, 1.2, 1);
    const pi = t < B.liked ? 0 : t < B.each ? 1 : t < B.one ? 2 : 3;
    const mp = MINI[pi]; place(mp, 0, 1.75, -.1); mp.scale.setScalar(Math.max(.001, sp(seg(t, [SC[2], B.liked, B.each, B.one][pi] - .05, [SC[2], B.liked, B.each, B.one][pi] + .3)))); look(mp, 1, 1, 0);
    const [lx, ly] = proj(-1.0, .5, 0), [rx, ry] = proj(1.0, .5, 0), [kx, ky] = projObj(FH.userData.knob, .2);
    drawTags.push(() => tag(lx, ly + 90, ['1'], { a: ss(seg(t, B.one - .1, B.one + .2)), px: 56, inv: t > B.one && t < B.hund }));
    drawTags.push(() => tag(rx, ry + 90, ['100'], { a: ss(seg(t, B.hund - .1, B.hund + .2)), px: 56, inv: t > B.hund }));
    glows.push(() => halo(kx, ky, 90, .6, true));
    drawTags.push(() => tag(CX, 560, ['how much do you like it?'], { a: ss(seg(t, B.rated, B.rated + .3)), px: 44 }));
  }

  if (S === 3) { // five pages, two sliders each: 50 ms rises first, 500 ms lands in nearly the same place
    const u = seg(t, SC[3], SC[4]);
    setCam(0, .9, 0, lerp(-24, -6, eio(u)), lerp(14, 10, u), lerp(7.6, 7.0, eio(u)), 36);
    const a50 = [.82, .34, .6, .16, .72], a500 = [.78, .38, .64, .2, .75];
    FV.forEach((F, i) => {
      const c = i >> 1, slow = i % 2; place(F, (c - 2) * .62 + (slow ? .14 : -.14), 0, 0);
      const t0 = (slow ? B.closely : B.s50 + .2) + c * .12;
      const v = lerp(0, slow ? a500[c] : a50[c], sp(seg(t, t0, t0 + .55)));
      setF(F, v); look(F, slow ? .85 : 1, 1, 0); look(F.userData.knob, 1, 1.15, slow ? 0 : 1);
    });
    const ml = ss(seg(t, B.matched, B.matched + .4));
    if (ml > 0) FV.forEach((F, i) => { if (i % 2) return; const a = projObj(F.userData.knob, 0), b = projObj(FV[i + 1].userData.knob, 0); glows.push(() => { g.save(); g.globalAlpha = ml; g.strokeStyle = CSS.lime; g.lineWidth = 4; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore(); }); });
    const [l0x] = projObj(FV[0], 0), [l1x] = projObj(FV[9], 0), [, by] = projObj(FV[0], -.2);
    drawTags.push(() => tag(CX - 150, 620, ['50 ms'], { a: ss(seg(t, B.s50, B.s50 + .3)), px: 52, inv: true }));
    drawTags.push(() => tag(CX + 150, 620, ['500 ms'], { a: ss(seg(t, B.halfs, B.halfs + .3)) , px: 52 }));
    drawTags.push(() => burst(CX, 900, t, B.matched + .3));
    drawTags.push(() => srcNote(t, 1, 'LINDGAARD ET AL. · BEHAVIOUR & IT · 2006'));
  }

  if (S === 4) { // pages stream past a person; a tick or a cross snaps on each before any word is read
    const u = seg(t, SC[4], SC[5]);
    setCam(0, 1.0, 0, lerp(10, -6, eio(u)), lerp(6, 9, u), lerp(6.6, 6.0, eio(u)), 36);
    const P = PEOPLE[0]; place(P, -.55, 0, -.1, .9); P.scale.setScalar(1.45); look(P, 1, 1, 0);
    P.userData.I.rotation.y = Math.sin(t * 3) * .05;
    STREAM.forEach((S2, i) => {
      const t0 = SC[4] - .3 + i * .42, x = lerp(3.0, -.1, eo(seg(t, t0, t0 + .5))) - 2.6 * ei(seg(t, t0 + .9, t0 + 1.4));
      if (t < t0 || t > t0 + 1.4) return;
      place(S2, x + .5, 1.25, .2, -.25); look(S2, 1, 1, 0);
      const m = MARKS[i]; const s = sp(seg(t, t0 + .45, t0 + .7)); if (s > 0) { place(m, x + .5, 1.72, .35); m.scale.setScalar(Math.max(.001, s * 1.5)); look(m, 1, 1.4, i % 2 === 0 ? 1 : 0); }
    });
    const [hx, hy] = projObj(P, .95); glows.push(() => halo(hx, hy, 110, .5, true));
    drawTags.push(() => tag(CX, 1230, ["before you've read a word"], { a: ss(seg(t, B.before, B.before + .3)), px: 50, inv: true }));
  }

  if (S === 5) { // the viewer's business: a customer at a café table, the shop's old site, the lid slams; then the rebuild
    const u = seg(t, SC[5], SC[6]);
    const ownerF = eio(seg(t, B.but - .3, B.but + .5)) * (1 - eio(seg(t, B.never - .2, B.never + .8)));
    setCam(.45 - .3 * ss(seg(t, B.we, B.we + 1)), .95, 0, lerp(-14, 8, eio(u)), lerp(10, 13, u), 7.4 - .9 * eio(seg(t, B.we, B.we + 1.4)), 36);
    place(TABLE, 0, 0, 0); look(TABLE, .7, 1, 0);
    place(LAP, .1, .765, -.05, -.15); LAP.scale.setScalar(.85);
    place(STOOL, -.15, 0, .95); look(STOOL, .7, 1, 0);
    const C = PEOPLE[0]; place(C, -.15, .2, .9, Math.PI); sit(C); look(C, 1, 1, 0);
    const shut = sp(seg(t, B.next, B.next + .35)), reopen = sp(seg(t, B.we, B.we + .6));
    LAP.userData.lid.rotation.x = lerp(-.25, R90 - .02, shut * (1 - reopen));
    C.userData.I.rotation.y = .35 * ss(seg(t, B.next + .2, B.next + .6)) * (1 - reopen);
    const isNew = t > B.we + .25; LAP.userData.old.visible = !isNew; LAP.userData.neu.visible = isNew;
    look(LAP, 1, 1, 0); look(LAP.userData.old, .8, 1, 0);
    LAP.userData.neu.userData.blocks.forEach((b, i) => { const s = sp(seg(t, B.we + .5 + i * .18, B.we + .9 + i * .18)); b.scale.setScalar(Math.max(.001, s)); look(b, 1, 1.2, i === 1 ? 1 : 0); });
    const O = PEOPLE[1]; place(O, 1.35, 0, -.7, -.5); O.scale.setScalar(1.4); look(O, .35 + .65 * ownerF, 1, 0);
    O.userData.AL.rotation.z = -1.9 * ownerF * (1 + .1 * Math.sin(t * 8)); O.userData.AR.rotation.z = 1.9 * ownerF * (1 + .1 * Math.sin(t * 8 + 1));
    const [lx, ly] = projObj(LAP.userData.lid, .4), [ox, oy] = projObj(O, 1.0);
    drawTags.push(() => tag(lx, ly - 170, ['looks old'], { a: ss(seg(t, B.looks, B.looks + .2)) * (1 - ss(seg(t, B.but - .2, B.but))), px: 46, anchor: [lx, ly - 40] }));
    drawTags.push(() => tag(ox, oy - 90, ['best prices in town'], { a: ss(seg(t, B.best, B.best + .2)) * (1 - ss(seg(t, B.never - .1, B.never + .2))), px: 44, anchor: [ox, oy] }));
    drawTags.push(() => tag(CX, 610, ['never saw the prices'], { a: ss(seg(t, B.never + .3, B.never + .5)) * (1 - ss(seg(t, B.we - .2, B.we))), px: 52, inv: true }));
    if (isNew) glows.push(() => halo(lx, ly - 10, 230, .45 * ss(seg(t, B.we + .5, B.we + 1)), true));
    drawTags.push(() => burst(lx, ly - 10, t, B.glance));
    drawTags.push(() => tag(CX, 600, ['sites that win the first glance'], { a: ss(seg(t, B.glance - .3, B.glance)), px: 48, inv: true, sub: 'MOODBOD BUILDS' }));
  }

  if (S === 6) { // CTA
    const u = seg(t, SC[6], DUR);
    setCam(0, 1.0, 0, lerp(-8, 6, eio(u)), lerp(6, 9, u), lerp(7.6, 7.0, eio(u)), 34);
    place(SW, 0, 1.0, 0); SW.scale.setScalar(.8); look(SW, .8, 1, 0);
    SW.userData.hand.rotation.z = -((t - SC[6]) * 2.2 % (Math.PI * 2)); look(SW.userData.sec, .5 + .5 * Math.sin(t * 4), 1.4, 1);
    const head = 'Send this to the friend whose website still looks like 2010.';
    const font = '72px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 6);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
      ls.forEach((ln, li) => {
        const lw = textW(ln, font); let x = CX - lw / 2; const y = 380 + li * 84;
        for (const w of ln.split(' ')) {
          const kk = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * kk / head.length;
          const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = kk >= head.indexOf('still looks') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
          x += textW(w + ' ', font); wi++;
        }
      });
      g.restore(); });
    const t0 = tl.start + tl.dur + .1, pa = ss(seg(t, t0, t0 + .4));
    drawTags.push(() => {
      const w = 560, h = 92, x = CX - w / 2, y = 1280, word = 'GLANCE', n = Math.floor(clamp((t - t0 - .5) / .9) * (word.length + .99));
      g.save(); g.globalAlpha = pa; g.fillStyle = CSS.bg; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.strokeStyle = CSS.ink; g.lineWidth = 3; g.stroke();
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
window.B = B; window.READY = true;
