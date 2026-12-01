// Hotel towel card — social proof (decoy-3d format).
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
const FIX = s => s.replace('Thirty five percent', '35%').replace('Forty four percent', '44%');
const CHUNKS = [];
for (const l of LINES) {
  let parts = l.text.split(/(?<=[.?])\s+/);
  parts = parts.flatMap(p => p.length > 48 ? p.split(/(?<=,)\s+/) : [p]);
  let c = 0; const N = l.text.length;
  for (const p of parts) { const k = l.text.indexOf(p, c); CHUNKS.push({ who: l.who, sc: l.sc, text: FIX(p), t0: l.start + l.dur * k / N, t1: l.start + l.dur * (k + p.length) / N }); c = k + p.length; }
}
const WHO = { barista: 'BARISTA', customer: 'CUSTOMER' };
const KEY = w => /[$%0-9]/.test(w);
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
function srcNote(t, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a * .6; g.fillStyle = CSS.ink; g.font = '500 26px Jost'; g.letterSpacing = '2px'; g.textAlign = 'left';
  g.fillText('GOLDSTEIN, CIALDINI & GRISKEVICIUS · JCR (2008)', SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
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
// ------------------------------------------------------------------ S0/S1 the hotel card
function hangCard() {
  const G = new THREE.Group(), I = new THREE.Group(); G.add(I);
  I.add(obj(new THREE.BoxGeometry(.85, 1.25, .04).translate(0, -.625, 0), 2.6));
  const ring = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, b = (k + 1) / 24 * Math.PI * 2; ring.push(Math.cos(a) * .09, -.16 + Math.sin(a) * .09, .025, Math.cos(b) * .09, -.16 + Math.sin(b) * .09, .025); }
  I.add(segs(ring, 1.6, .8));
  const title = segs([-.28, -.34, .025, .28, -.34, .025, -.28, -.42, .025, .18, -.42, .025], 2.4, .95); title.userData.base = .95; I.add(title);
  // the sentence: two alternative versions, drawn as ruled lines
  const A = segs([-.28, -.6, .025, .28, -.6, .025, -.28, -.7, .025, .2, -.7, .025, -.28, -.8, .025, .1, -.8, .025], 1.8, .85); A.userData.base = .85; I.add(A);
  const Bq = segs([-.28, -.6, .025, .28, -.6, .025, -.28, -.7, .025, .28, -.7, .025, -.28, -.8, .025, .28, -.8, .025, -.28, -.9, .025, .16, -.9, .025], 2.4, 1); Bq.userData.base = 1; I.add(Bq);
  G.userData = { I, A, B: Bq }; return G;
}
const HC = hangCard(); scene.add(HC);
const RAIL = new THREE.Group(); scene.add(RAIL);
RAIL.add(obj(new THREE.BoxGeometry(1.3, .05, .05).translate(0, 1.3, 0), 2.6));
for (const x of [-.65, .65]) RAIL.add(obj(new THREE.BoxGeometry(.05, .12, .12).translate(x, 1.3, -.04), 2.4));
const TOWEL = gridBox(.95, .75, .09, .1583); TOWEL.position.set(0, .55, .06); RAIL.add(TOWEL);
// ------------------------------------------------------------------ S2 two corridors of doors
const ROWS = [0, 1].map(() => {
  const G = new THREE.Group(); const doors = [];
  for (let i = 0; i < 20; i++) {
    const d = new THREE.Group(); d.add(obj(new THREE.BoxGeometry(.2, .34, .03).translate(0, .17, 0), 2));
    const kn = obj(new THREE.SphereGeometry(.02, 6, 5).translate(.07, .16, .03), 1.5, 30); d.add(kn);
    const tw = obj(new THREE.BoxGeometry(.05, .13, .012).translate(.07, .065, .045), 1.6); tw.visible = false; d.add(tw); d.userData.tw = tw;
    d.position.set((i % 5 - 2) * .24, Math.floor(i / 5) * .43, 0); G.add(d); doors.push(d);
  } G.userData.doors = doors; scene.add(G); return G;
});
// ------------------------------------------------------------------ S3 pawns that follow
const PAWNS = Array.from({ length: 9 }, (_, i) => { const p = pawn(1.5); scene.add(p); return p; });
// ------------------------------------------------------------------ S4/S5 two restaurants
function shopFront() {
  const G = new THREE.Group(); G.add(gridBox(1.2, .8, .6, .2));
  G.add(obj(new THREE.BoxGeometry(1.35, .06, .75).translate(0, .95, .12), 2.6));
  for (const x of [-.6, .6]) { const p = gridBox(.05, .9, .05, .3); p.position.set(x, 0, .38); G.add(p); }
  const door = obj(new THREE.BoxGeometry(.28, .5, .03).translate(0, .25, .31), 2.2); G.add(door);
  const stars = Array.from({ length: 5 }, (_, i) => { const st = obj(new THREE.OctahedronGeometry(.07).scale(1, 1, .3), 2, 15); st.position.set(-.34 + i * .17, 1.25, .1); st.visible = false; G.add(st); return st; });
  G.userData.stars = stars; return G;
}
const SHOPS = [shopFront(), shopFront()]; SHOPS.forEach(s => scene.add(s));
const CROWD = Array.from({ length: 8 }, () => { const p = pawn(1.15); scene.add(p); return p; });
const WALKER = pawn(1.5); scene.add(WALKER);

// ------------------------------------------------------------------ beats
const B = {
  card: at('Please reuse'), ign: at('Asking people'), secret: at('The secret'), res: at('Researchers'), one: at('One asked'), other: at('The other said'),
  p35: at('Thirty five'), p44: at('Forty four'), copy: at('People copy'),
  pic: at('Now picture'), empty: at('A website with no'), anyone: at('Is anyone'), walk: at('So people walk'),
  show: at('Show them'), real: at('Real reviews'), recent: at('Recent orders'), pop: at('Most popular'), we: at("That's what we build"), send: at('Send this'),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [HC, RAIL, ...ROWS, ...PAWNS, ...SHOPS, ...CROWD, WALKER, DOT].forEach(o => o.visible = false); }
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
const CANVAS_P = new THREE.Vector3();
function dotAt(x, y, z, a = 1, lime = false) { DOT.visible = a > 0; DOT.position.set(x, y, z); DOT.updateMatrixWorld(); const [sx, sy] = proj(x, y, z); return () => halo(sx, sy, 90, a, lime); }

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H);
  RINGS.visible = false;

  if (S === 0) { // the plain card swings; nobody reuses the towel
    const u = seg(t, 0, SC[1]);
    setCam(0, .72, 0, lerp(-14, 5, eio(u)), lerp(5, 9, u), lerp(11.4, 10.2, eio(u)), 34);
    RAIL.visible = true; RAIL.scale.setScalar(.82); RAIL.position.set(-.62, 0, 0); look(RAIL, 1, 1, 0);
    HC.visible = true; HC.scale.setScalar(.82); HC.position.set(.72, 1.1, 0); HC.rotation.z = .35 * Math.exp(-t * .8) * Math.cos(t * 5); look(HC, 1, 1, 0);
    HC.userData.A.visible = true; HC.userData.B.visible = false;
    glows.push(dotAt(.72, 1.1 - .16 * .82, .03, 1));
    drawTags.push(() => headline(['Asking people', 'to save the planet', 'barely works.'], 380, 80, [null, null, 'barely works.'], t));
  }

  if (S === 1) { // one card on a turntable; one sentence swaps
    const u = seg(t, SC[1], SC[2]);
    setCam(0, .55, 0, lerp(10, -10, eio(u)), lerp(6, 9, u), lerp(9.4, 8.4, eio(u)), 36);
    HC.visible = true; HC.scale.setScalar(1.15); HC.position.set(0, 1.45, 0); HC.rotation.set(0, 0, 0);
    HC.userData.I.rotation.y = Math.sin(t * .8) * .35;
    const sw = ss(seg(t, B.other - .05, B.other + .35));
    HC.userData.A.visible = sw < .5; HC.userData.B.visible = sw >= .5; look(HC, 1, 1, 0);
    HC.userData.B.material.color.copy(_cl); HC.userData.B.material.opacity = 1; HC.userData.B.material.linewidth = 3.2;
    const [cx, cy] = projObj(HC, -.6);
    const flash = Math.sin(clamp((t - B.other) / .8) * Math.PI);
    halo(cx, cy + 120, 190 * flash, flash * .7, true);
    drawTags.push(() => tag(cx, cy - 330, ['help the planet'], { a: ss(seg(t, B.one + .1, B.one + .45)) * (1 - sw), px: 44, sub: 'CARD ONE' }));
    drawTags.push(() => tag(cx, cy - 330, ['most guests reuse'], { a: sw, px: 44, sub: 'CARD TWO', inv: true }));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8))));
  }

  if (S === 2) { // two blocks of 20 doors: towels hang on the knobs of guests who reuse
    const u = seg(t, SC[2], SC[3]);
    setCam(0, .7, 0, lerp(-10, 8, eio(u)), lerp(4, 7, u), lerp(11.8, 10.8, eio(u)), 38);
    const on = [[0, 1, 2, 3, 4, 5, 6, 7, 8].slice(0, 7), [0, 1, 2, 3, 4, 5, 6, 7, 8]];
    const idx = [[1, 4, 6, 9, 13, 16, 18], [0, 2, 3, 6, 8, 11, 13, 15, 19]];
    const T0 = [B.p35 + .9, B.p44 + .9];
    [[-.72, 'CARD ONE', '35%', B.p35], [.72, 'CARD TWO', '44%', B.p44]].forEach(([x, sub, lab, tb], r) => {
      const R = ROWS[r]; R.visible = true; R.position.set(x, 0, 0); R.rotation.y = 0; look(R, r ? 1 : .85, 1, 0);
      R.userData.doors.forEach((d, i) => {
        const pop = sp(seg(t, tb - .1 + (i % 7) * .03, tb + .5 + (i % 7) * .03)); d.scale.set(1, Math.max(.001, pop), 1);
        const k = idx[r].indexOf(i); const tw = k >= 0 ? sp(seg(t, T0[r] + k * .16, T0[r] + k * .16 + .4)) : 0;
        d.userData.tw.visible = tw > .02; d.userData.tw.scale.setScalar(Math.max(.001, tw)); look(d.userData.tw, 1, 1.4, ss(tw));
      });
      const [px, py] = projObj(R, 1.9);
      drawTags.push(() => tag(px, py - 14, [lab], { a: ss(seg(t, tb + 1.4, tb + 1.8)), px: 60, sub, inv: r === 1 }));
    });
    const [bx2, by2] = projObj(ROWS[1], .9); drawTags.push(() => burst(bx2, by2, t, T0[1] + 1.3));
    drawTags.push(() => srcNote(t, 1));
  }

  if (S === 3) { // people copy people like them: pawns turn and follow a leader
    const u = seg(t, SC[3], SC[4]);
    setCam(0, .4, 0, lerp(-14, 8, eio(u)), lerp(8, 12, u), lerp(8.6, 7.8, eio(u)), 36);
    PAWNS.forEach((p, i) => {
      const gx = (i % 3 - 1) * .55 - .35, gz = (Math.floor(i / 3) - 1) * .6;
      const turn = ss(seg(t, B.copy + .3 + (i % 3) * .12 + Math.floor(i / 3) * .18, B.copy + .8 + (i % 3) * .12 + Math.floor(i / 3) * .18));
      const lead = i === 4 ? sp(seg(t, B.copy + .2, B.copy + 1.2)) : 0;
      const walk = ss(seg(t, B.copy + .9 + (i % 3) * .1 + Math.floor(i / 3) * .15, B.copy + 1.8));
      place(p, gx + (i === 4 ? lead * .9 : walk * .9), 0, gz, lerp(.4 * (i - 4), Math.PI / 2, i === 4 ? 1 : turn)); p.userData.I.position.y = 0; walkPose(p, t * 9 + i, (i === 4 ? (lead > .02 && lead < .99 ? 1 : 0) : (walk > .02 && walk < .99 ? 1 : 0)));
      look(p, i === 4 ? 1 : .8, 1, i === 4 ? 1 : turn * .85);
    });
    glows.push(dotAt(-.4 + sp(seg(t, B.copy + .2, B.copy + 1.2)) * .9, .72, 0, 1, true));
    const [x, y] = projObj(PAWNS[4], .8);
    drawTags.push(() => tag(x, y - 60, ['people like them'], { a: ss(seg(t, B.copy + .9, B.copy + 1.3)), px: 52, inv: true }));
    drawTags.push(() => srcNote(t, 1 - ss(seg(t, SC[4] - .5, SC[4] - .1))));
  }

  if (S === 4) { // two restaurants: the busy one wins
    const u = seg(t, SC[4], SC[5]);
    setCam(0, .3, 0, lerp(-10, 8, eio(u)), lerp(7, 9, u), lerp(11.4, 10.4, eio(u)), 36);
    place(SHOPS[0], -.76, 0, 0); place(SHOPS[1], .76, 0, 0); SHOPS.forEach(s => { s.scale.setScalar(.74); look(s, 1, 1, 0); s.userData.stars.forEach(st => st.visible = false); });
    CROWD.forEach((c, i) => { const q = i < 5; const r = q ? sp(seg(t, B.empty + .4 + i * .18, B.empty + .8 + i * .18)) : 0; c.visible = q && r > .02; c.scale.setScalar(1.15 * Math.max(.001, r)); place(c, .76 + (i % 2 ? .13 : -.13), 0, .7 + i * .3, 0); c.rotation.y = Math.PI; look(c, 1, 1, 0); c.visible = q && r > .02; });
    const wk = ss(seg(t, B.walk, B.walk + 1.3));
    place(WALKER, lerp(-.0, .76, wk), 0, lerp(1.6, 2.0, wk), lerp(.3, -.4, wk)); walkPose(WALKER, t * 9, wk > .02 && wk < .99 ? 1 : 0); look(WALKER, 1, 1, 1);
    glows.push(dotAt(WALKER.position.x, .75, WALKER.position.z, 1, true));
    const [wx, wy] = projObj(WALKER, .9);
    const qA = ss(seg(t, B.anyone, B.anyone + .3)) * (1 - ss(seg(t, B.walk, B.walk + .4)));
    drawTags.push(() => tag(wx - 40, wy - 40, ['?'], { a: qA, px: 70 }));
    const [sx, sy] = projObj(SHOPS[0], 1.2);
    drawTags.push(() => tag(sx, sy - 10, ['no reviews'], { a: ss(seg(t, B.empty + .5, B.empty + .85)) * (1 - ss(seg(t, B.walk + .6, B.walk + 1))), px: 40 }));
    drawTags.push(() => tag((SAFE.x0 + SAFE.x1) / 2, 1330, ['the busy one'], { a: ss(seg(t, B.walk + .7, B.walk + 1.1)), px: 56, inv: true }));
  }

  if (S === 5) { // the fix: crowd and stars arrive at the empty shop
    const u = seg(t, SC[5], SC[6]);
    setCam(0, .3, 0, lerp(8, -8, eio(u)), lerp(7, 10, u), lerp(11.2, 10.4, eio(u)), 36);
    place(SHOPS[0], -.76, 0, 0); place(SHOPS[1], .76, 0, 0); SHOPS.forEach(s => { s.scale.setScalar(.74); look(s, 1, 1, 0); });
    SHOPS[1].userData.stars.forEach(st => st.visible = false);
    SHOPS[0].userData.stars.forEach((st, i) => { const k = sp(seg(t, B.real + .1 + i * .22, B.real + .5 + i * .22)); st.visible = k > .02; st.scale.setScalar(Math.max(.001, k)); look(st, 1, 1.5, ss(k)); });
    CROWD.forEach((c, i) => { // left shop gets customers one by one, right shop keeps its queue
      const left = i >= 5 ? false : false; void left;
      const r = i < 5 ? 1 : sp(seg(t, B.recent + .2 + (i - 5) * .3, B.recent + .7 + (i - 5) * .3));
      const x = i < 5 ? .76 + (i % 2 ? .13 : -.13) : -.76 + ((i - 5) % 2 ? .13 : -.13), z = i < 5 ? .7 + i * .3 : .7 + (i - 5) * .3;
      c.visible = r > .02; c.scale.setScalar(1.15 * Math.max(.001, r)); c.position.set(x, 0, z); c.rotation.y = Math.PI; look(c, i < 5 ? .6 : 1, 1, i < 5 ? 0 : ss(r));
    });
    WALKER.visible = false;
    glows.push(dotAt(-.95 + (-.34 + 4 * .17) * .82, 1.25 * .82, .1 * .82, ss(seg(t, B.real + 1.0, B.real + 1.3)), true));
    const [sx, sy] = projObj(SHOPS[0], 1.6);
    const tx = (a, b, c) => [['real reviews', ss(seg(t, B.real + 1.1, B.real + 1.4)) * (1 - ss(seg(t, B.recent, B.recent + .25)))], ['recent orders', ss(seg(t, B.recent + .5, B.recent + .8)) * (1 - ss(seg(t, B.pop, B.pop + .25)))], ['most popular', ss(seg(t, B.pop + .3, B.pop + .6))]];
    tx().forEach(([txt, a]) => drawTags.push(() => tag(sx, sy - 14, [txt], { a, px: 44, inv: true })));
    const [bx3, by3] = projObj(SHOPS[0], .7); drawTags.push(() => burst(bx3, by3, t, B.we));
    const wA = ss(seg(t, B.we, B.we + .35));
    drawTags.push(() => tag((SAFE.x0 + SAFE.x1) / 2, 1290, ['built by Moodbod'], { a: wA, px: 56, inv: true }));
  }

  if (S === 6) { // CTA: shop is busy now; keyword typed into a pill
    const u = seg(t, SC[6], DUR);
    setCam(0, .85, 0, lerp(-8, 6, eio(u)), lerp(7, 10, u), lerp(12.2, 11.4, eio(u)), 34);
    place(SHOPS[0], 0, 0, 0); SHOPS[0].scale.setScalar(.95); look(SHOPS[0], 1, 1, 0); SHOPS[0].userData.stars.forEach(st => { st.visible = true; st.scale.setScalar(1); look(st, 1, 1.5, 1); });
    CROWD.slice(0, 6).forEach((c, i) => { place(c, (i - 2.5) * .26, 0, .85 + (i % 2) * .22, Math.PI); c.scale.setScalar(1.15); look(c, 1, 1, i % 3 === 0 ? 1 : 0); });
    const head = 'Send this to the friend whose website has no reviews.';
    const font = '74px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 6);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
    ls.forEach((ln, li) => {
      const lw = textW(ln, font); let x = (SAFE.x0 + SAFE.x1) / 2 - lw / 2; const y = 400 + li * 86;
      for (const w of ln.split(' ')) {
        const k = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * k / head.length;
        const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = k >= head.indexOf('no reviews') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
        x += textW(w + ' ', font); wi++;
      }
    });
    g.restore(); });
    // keyword pill: the viewer types the word (as in the reference's SKILL bar)
    const t0 = tl.start + tl.dur + .1, pa = ss(seg(t, t0, t0 + .4));
    drawTags.push(() => {
      const cx = (SAFE.x0 + SAFE.x1) / 2, w = 560, h = 92, x = cx - w / 2, y = 1330, word = 'TOWEL', n = Math.floor(clamp((t - t0 - .5) / .9) * (word.length + .99));
      g.save(); g.globalAlpha = pa; g.strokeStyle = CSS.ink; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.stroke();
      g.font = '600 38px Jost'; g.letterSpacing = '6px'; g.fillStyle = CSS.ink; g.textAlign = 'left'; g.fillText('DM  ' + word.slice(0, n) + (n < word.length && Math.floor(t * 3) % 2 ? '|' : ''), x + 44, y + 60); g.letterSpacing = '0px';
      g.fillStyle = CSS.lime; g.beginPath(); g.arc(x + w - 46, y + h / 2, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.moveTo(x + w - 54, y + h / 2 - 12); g.lineTo(x + w - 54, y + h / 2 + 12); g.lineTo(x + w - 34, y + h / 2); g.closePath(); g.fill();
      g.restore();
    });
    const hA = ss(seg(t, t0 + 1.6, t0 + 2.0));
    drawTags.push(() => {
      const cx = (SAFE.x0 + SAFE.x1) / 2, font = '54px Serif', h = '@moodbod.agency', w = textW(h, font);
      g.save(); g.globalAlpha = hA; g.textAlign = 'center'; g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(cx - w / 2 - 16, 1440, w + 32, 66, 12); g.fill();
      g.font = font; g.fillStyle = '#111'; g.fillText(h, cx, 1489); g.restore();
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
