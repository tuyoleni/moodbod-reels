// Price endings (Anderson & Simester) — decoy-3d format.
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
  g.fillText('ANDERSON & SIMESTER · QME 2003', SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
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
function priceTag() { // a hanging price tag: string, hole ring, tag body
  const G = new THREE.Group(), P = new THREE.Group(); G.add(P);
  P.add(segs([0, 0, 0, 0, -.5, 0], 1.6, .8));
  P.add(obj(new THREE.BoxGeometry(.5, .62, .05).translate(0, -.81, 0), 2.6, 20));
  const r = []; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, b = (k + 1) / 16 * 6.283; r.push(Math.cos(a) * .045, -.56 + Math.sin(a) * .045, .03, Math.cos(b) * .045, -.56 + Math.sin(b) * .045, .03); }
  P.add(segs(r, 1.6, .9)); G.userData.P = P; return G;
}
function shirt() {
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(.5, .6, .17).translate(0, .3, 0), 2.6, 20));
  [-1, 1].forEach(s => { const a = obj(new THREE.BoxGeometry(.4, .17, .15), 2.4, 20); a.position.set(s * .4, .5, 0); a.rotation.z = -s * .5; G.add(a); });
  G.add(obj(new THREE.CylinderGeometry(.1, .1, .05, 12).translate(0, .62, 0), 2, 20));
  G.add(obj(new THREE.BoxGeometry(.04, .1, .04).translate(0, .7, 0), 2, 20)); // hanger hook
  return G;
}
function rail() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(3.2, .05, .06).translate(0, 1.72, 0), 2.6)); [-1.6, 1.6].forEach(x => G.add(obj(new THREE.BoxGeometry(.06, 1.72, .06).translate(x, .86, 0), 2.6))); return G; }
function sign() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.06, 1.0, .06).translate(0, .5, 0), 2.4)); G.add(gridBox(1.5, .95, .09, .19).translateY(1.0)); return G; }
function progBar() { const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.7, .09, .04), 2.4)); const f = new THREE.Group(); f.position.x = -.35; f.add(obj(new THREE.BoxGeometry(.7, .09, .05).translate(.35, 0, 0), 2)); G.add(f); G.userData.fill = f; return G; }
const TG = Array.from({ length: 4 }, () => { const o = priceTag(); scene.add(o); return o; });
const SH = Array.from({ length: 3 }, () => { const o = shirt(); scene.add(o); return o; });
const RAIL = rail(); scene.add(RAIL);
const SIGN = sign(); scene.add(SIGN);
const STORE = (() => { const G = new THREE.Group(); G.add(gridBox(.9, .9, .6, .225)); G.add(obj(new THREE.BoxGeometry(1.0, .07, .7).translate(0, .94, 0), 2.6)); G.add(obj(new THREE.BoxGeometry(.96, .035, .32).translate(0, .72, .46), 2.2)); G.add(obj(new THREE.BoxGeometry(.24, .52, .03).translate(-.2, .26, .31), 2.2)); scene.add(G); return G; })();
const PB = [progBar(), progBar(), progBar()]; PB.forEach(p => scene.add(p));
const FLOOR = obj(new THREE.BoxGeometry(3.2, .04, 1.3).translate(0, -.02, 0), 2.2); scene.add(FLOOR);
const UNIT = .16;
const STK = Array.from({ length: 3 }, () => { const b = gridBox(.36, 1, .36, .09); scene.add(b); return b; });
const CAP = Array.from({ length: 1 }, () => { const b = gridBox(.36, 1, .36, .09); scene.add(b); return b; });
const PEOPLE = Array.from({ length: 6 }, () => { const p = pawn(1.5); scene.add(p); return p; });
const GAZE = segs([0, 0, 0, 1, 1, 1], 2.2, .9); scene.add(GAZE);

// ------------------------------------------------------------------ beats
const B = {
  tag: at('Your price tag'), notb: at('Not because'),
  res: at('Two researchers'), p44: at('$44.'), p49: at('$49.'), p54: at('$54.'),
  same: at('$44 and'), more: at('$49 sold'), beat: at('The higher'),
  glance: at('Shoppers'), gl2: at('They glance'), newi: at('It worked best'),
  two: at('Two hundred'), guess: at('If you guess'), we: at("That's what"),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [...TG, ...SH, RAIL, SIGN, STORE, ...PB, FLOOR, ...STK, ...CAP, ...PEOPLE, GAZE, DOT].forEach(o => o.visible = false); }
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
function cap(i, x, base, extra, t0, t) { const k = sp(seg(t, t0, t0 + .6)); const b = CAP[i]; place(b, x, base * UNIT, 0); b.scale.set(1, Math.max(.001, extra * UNIT * k), 1); look(b, 1, 1.3, 1); return base * UNIT + extra * UNIT * k; }
function bar(p, x, y, z, f, lime = false) { place(p, x, y, z); p.userData.fill.scale.x = Math.max(.001, f); look(p, 1, 1, lime ? 1 : 0); }
const CX = (SAFE.x0 + SAFE.x1) / 2;
const dots = t => '.'.repeat(1 + Math.floor(t * 3) % 3);
function tagAt(i, x, y, z, s, swing, acc = 0, a = 1) { const o = TG[i]; place(o, x, y, z); o.scale.setScalar(Math.max(.001, s)); o.userData.P.rotation.z = swing; look(o, a, 1, acc); }
function shirtAt(i, x, s, acc = 0) { const o = SH[i]; place(o, x, 1.0, 0); o.scale.setScalar(Math.max(.001, s) * 1.05); look(o, 1, 1, acc); }
function stack(i, x, n, t0, t, acc = 0) { const h = Math.max(.001, n * UNIT * sp(seg(t, t0, t0 + .9))); const b = STK[i]; place(b, x, 0, 0); b.scale.set(1, h, 1); look(b, 1, 1, acc); return h; }

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a big price tag swings from its string; only the ending is wrong
    const u = seg(t, 0, SC[1]);
    setCam(0, 1.3, 0, lerp(-14, 8, eio(u)), lerp(6, 10, u), lerp(9.6, 8.6, eio(u)), 36);
    const e = sp(seg(t, .05, .6)); const sw = Math.sin(t * 3.1) * .42 * Math.exp(-t * .22) * e;
    tagAt(0, 0, 3.0, 0, 1.9 * e, sw, ss(seg(t, B.notb, B.notb + .6)) * .9);
    FLOOR.visible = true; look(FLOOR, .5, 1, 0);
    const [px, py] = projObj(TG[0], -.81);
    drawTags.push(() => tag(px, py + 62, ['$49'], { a: ss(seg(t, .5, .8)), px: 110, inv: t > B.notb + .3 }));
    drawTags.push(() => headline(['Your price tag could', 'be costing you sales.'], 390, 62, [null, 'costing you sales.'], t, 1));
  }

  if (S === 1) { // same dress on a rail, three price tags
    const u = seg(t, SC[1], SC[2]);
    setCam(0, 1.2, 0, lerp(10, -8, eio(u)), lerp(8, 12, u), lerp(8.6, 7.8, eio(u)), 36);
    RAIL.visible = true; look(RAIL, .9, 1, 0);
    [[-.95, B.p44, '$44'], [0, B.p49, '$49'], [.95, B.p54, '$54']].forEach(([x, tb, lab], k) => {
      const s = sp(seg(t, B.res + .15 + k * .2, B.res + .55 + k * .2)); shirtAt(k, x, s, 0);
      const ts = sp(seg(t, tb - .15, tb + .3)); tagAt(k + 1, x + .17, 1.3, .12, .5 * ts, Math.sin(t * 4 + k) * .2 * Math.exp(-(t - tb) * .6) * ts, ss(seg(t, tb, tb + .5)));
      const [px, py] = projObj(TG[k + 1], -.81);
      drawTags.push(() => tag(px, py + 24, [lab], { a: ss(seg(t, tb, tb + .3)), px: 46 }));
    });
    const [rx, ry] = proj(0, 1.75, 0);
    drawTags.push(() => tag(CX, ry - 150, ['same dress'], { a: ss(seg(t, B.res + .6, B.res + .9)) * (1 - ss(seg(t, SC[2] - .4, SC[2] - .1))), px: 56, inv: true }));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8))));
  }

  if (S === 2) { // three stacks of orders: 44 ~ 54, 49 taller
    const u = seg(t, SC[2], SC[3]);
    setCam(0, .85, 0, lerp(-10, 9, eio(u)), lerp(6, 10, u), lerp(11.2, 10.4, eio(u)), 36);
    FLOOR.visible = true; look(FLOOR, .6, 1, 0);
    [[-.9, B.same - .2, 10, '$44'], [0, B.more - .2, 10, '$49'], [.9, B.same + .3, 10, '$54']].forEach(([x, tb, n, lab], k) => {
      stack(k, x, k === 1 ? 14 : 10, tb, t, k === 1 ? ss(seg(t, B.more + .6, B.more + 1)) : 0);
      const hh = (k === 1 ? 14 : 10) * UNIT * sp(seg(t, tb, tb + .9));
      const [px, py] = proj(x, hh + .05, 0);
      drawTags.push(() => tag(px, py - 8, [lab], { a: ss(seg(t, tb + .5, tb + .8)), px: 50, inv: k === 1 && t > B.more + .8 }));
      if (k === 1) drawTags.push(() => burst(px, py + 60, t, B.more + 1.0));
    });
    const [cx2, cy2] = proj(0, 14 * UNIT + .5, 0);
    drawTags.push(() => tag(CX, 1160, ['higher price, more sales'], { a: ss(seg(t, B.beat, B.beat + .4)), px: 54, inv: true }));
    drawTags.push(() => tag(CX, 360, ['orders per version'], { a: ss(seg(t, B.same, B.same + .3)) * .0 + .0, px: 40 }));
    drawTags.push(() => srcNote(t, 1));
    drawTags.push(() => { g.save(); g.globalAlpha = .55 * ss(seg(t, B.same, B.same + .4)); g.fillStyle = CSS.ink; g.font = '500 24px Jost'; g.letterSpacing = '2px'; g.textAlign = 'left'; g.fillText('BAR HEIGHTS ILLUSTRATE THE RESULT', SAFE.x0 + 4, SAFE.y0 + 76); g.restore(); });
  }

  if (S === 3) { // a shopper glances at the sign; the eye lands on the ending
    const u = seg(t, SC[3], SC[4]);
    setCam(0, 1.15, .3, lerp(-12, 10, eio(u)), lerp(7, 10, u), lerp(8.4, 7.6, eio(u)), 36);
    SIGN.visible = true; place(SIGN, .5, 0, 0); look(SIGN, 1, 1, 0);
    const P = PEOPLE[0]; const ent = ss(seg(t, SC[3], SC[3] + .6)); place(P, lerp(-2.0, -.85, ent), 0, 1.0, 2.2 + Math.sin(t * 2.2) * .06); walkPose(P, t * 9, ent > .02 && ent < .98 ? 1 : 0); P.scale.setScalar(1.5 * .9); look(P, 1, 1, 0);
    const gs = seg(t, B.glance, B.gl2 + .9), tx = lerp(-.45, .4, ss(seg(gs, .1, .9))) + .5, ty = 1.45;
    const fixed = t > B.gl2 + .9;
    DOT.visible = true; DOT.position.set(fixed ? .9 : tx, ty, .08); DOT.updateMatrixWorld();
    const hx = P.position.x, hz = P.position.z;
    GAZE.visible = t > B.glance - .2; const ga = ss(seg(t, B.glance - .2, B.glance));
    GAZE.geometry.setPositions([hx, 1.05, hz, DOT.position.x, ty, .08]); GAZE.material.opacity = ga * .8; GAZE.material.color.copy(_ci).lerp(_cl, fixed ? 1 : 0);
    const [sx, sy] = proj(.5, 1.45, 0), [dx, dy] = proj(DOT.position.x, ty, .08);
    glows.push(() => halo(dx, dy, 100, ga, fixed));
    drawTags.push(() => tag(sx, sy + 56, ['$49'], { a: ss(seg(t, SC[3] + .2, SC[3] + .5)), px: 120 }));
    drawTags.push(() => burst(dx, dy, t, B.gl2 + .9));
    const [nx, ny] = proj(.5, 2.1, 0);
    drawTags.push(() => tag(nx, ny - 20, ['NEW'], { a: ss(seg(t, B.newi + .3, B.newi + .6)), px: 56, inv: true }));
  }

  if (S === 4) { // owner guesses; Moodbod shop tests three prices
    const u = seg(t, SC[4], SC[5]);
    setCam(0, .85, 0, lerp(8, -8, eio(u)), lerp(8, 12, u), lerp(9.6, 8.8, eio(u)), 36);
    STORE.visible = true; place(STORE, -.15, 0, 0); STORE.scale.setScalar(.7); look(STORE, 1, 1, ss(seg(t, B.we, B.we + .6)) * .9);
    const O = PEOPLE[0]; place(O, -.95, 0, 1.0, Math.PI * .85 + Math.sin(t * 2) * .05); O.scale.setScalar(1.35); look(O, 1, 1, 0);
    const wk = ss(seg(t, B.we - .2, B.we + .8));
    const fills = [.3 + .3 * wk, .4 + .2 * wk, .25 + .72 * wk];
    [0, 1, 2].forEach(i => { const f = ss(seg(t, B.guess + .2 + i * .25, B.guess + 1.0 + i * .25)) * fills[i]; bar(PB[i], .9, 1.55 - i * .45, 0, f * (i === 2 ? 1 : 1), i === 2 && wk > .99); });
    const [ox, oy] = projObj(O, 1.05);
    drawTags.push(() => tag(ox, oy - 30, ['200 or 199?'], { a: ss(seg(t, B.two, B.two + .25)) * (1 - ss(seg(t, B.guess, B.guess + .2))), px: 44 }));
    ['199', '229', '249'].forEach((lab, i) => { const [bx, by] = proj(.55, 1.55 - i * .45, 0); drawTags.push(() => tag(bx - 60, by + 18, [lab], { a: ss(seg(t, B.guess + .4 + i * .25, B.guess + .7 + i * .25)), px: 36, inv: i === 2 && wk > .99 })); });
    drawTags.push(() => tag(CX, 1300, ['test a price'], { a: ss(seg(t, B.we + .5, B.we + .85)), px: 56, inv: true }));
    drawTags.push(() => burst(...proj(1.0, .85, 0), t, B.we + 1.0));
  }

  if (S === 5) { // CTA
    const u = seg(t, SC[5], DUR);
    setCam(0, .85, 0, lerp(-8, 6, eio(u)), lerp(7, 10, u), lerp(12.2, 11.4, eio(u)), 34);
    STORE.visible = true; place(STORE, 0, 0, 0); STORE.scale.setScalar(.95); look(STORE, 1, 1, 0);
    bar(PB[1], 0, 1.4, .1, Math.min(1, ((t - SC[5]) % 1.2) * 4), true);
    PEOPLE.slice(0, 5).forEach((p, i) => { place(p, (i - 2) * .38, 0, 1.5 + (i % 2) * .22, Math.PI); p.scale.setScalar(1.2); look(p, 1, 1, i === 2 ? 1 : 0); });
    const head = 'Send this to the friend who prices everything by guessing.';
    const font = '74px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 5);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
    ls.forEach((ln, li) => {
      const lw = textW(ln, font); let x = CX - lw / 2; const y = 400 + li * 86;
      for (const w of ln.split(' ')) {
        const kk = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * kk / head.length;
        const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = kk >= head.indexOf('prices everything') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
        x += textW(w + ' ', font); wi++;
      }
    });
    g.restore(); });
    const t0 = tl.start + tl.dur + .1, pa = ss(seg(t, t0, t0 + .4));
    drawTags.push(() => {
      const w = 560, h = 92, x = CX - w / 2, y = 1330, word = 'PRICE', n = Math.floor(clamp((t - t0 - .5) / .9) * (word.length + .99));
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
