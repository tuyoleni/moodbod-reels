// Decoy option — monochrome wireframe void (HyperSkalers-like composition).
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
const DUR = +(LN.total + 1.2).toFixed(2); window.DUR = DUR;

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
const ov = document.getElementById('ov'), g = ov.getContext('2d');

const grid = new THREE.GridHelper(80, 160, 0x45453f, 0x2e2e2a); scene.add(grid);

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
const FIX = s => s.replace('fifty nine dollars', '$59').replaceAll('a hundred and twenty five', '$125').replace('Eighty four percent', '84%')
  .replace('sixty eight percent', '68%').replace('A hundred students', '100 students');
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
  let cur = null; for (const c of CHUNKS) if (t >= c.t0 - .04 && t < c.t1 + .3 && c.sc >= 1 && c.sc <= 3) cur = c;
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
  g.fillText('BUELL & NORTON · HARVARD BUSINESS SCHOOL (2011)', SAFE.x0 + 4, SAFE.y0 + 40); g.restore();
}

// ------------------------------------------------------------------ phones
function makePhone() {
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(.9, 1.8, .08).translate(0, .9, 0), 2.6));
  const z = .042, p = [];
  const R = (x0, y0, x1, y1) => p.push(x0, y0, z, x1, y0, z, x1, y0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, y0, z);
  R(-.38, .1, .38, 1.7); p.push(-.08, 1.64, z, .08, 1.64, z);
  const sc = segs(p, 1.6, .7); sc.userData.base = .7; G.add(sc);
  // progress bar
  const bar = new THREE.Group(); bar.position.set(0, 1.52, z);
  const bo = segs([-.3, -.025, 0, .3, -.025, 0, .3, -.025, 0, .3, .025, 0, .3, .025, 0, -.3, .025, 0, -.3, .025, 0, -.3, -.025, 0], 1.8, 1); bar.add(bo);
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(.6, .05).translate(.3, 0, 0), new THREE.MeshBasicMaterial({ color: LIMEC, transparent: true }));
  fill.position.x = -.3; fill.position.z = .002; bar.add(fill); G.add(bar);
  // result rows
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const r = obj(new THREE.BoxGeometry(.6, .13, .02), 2.0); r.position.set(0, 1.3 - i * .2, z + .01);
    const tick = segs([-.27, -.01, .012, -.24, -.04, .012, -.24, -.04, .012, -.19, .03, .012], 2.4, 1); tick.material.color.set(LIMEC); r.add(tick); r.userData.tick = tick;
    const ln = segs([-.13, .02, .012, .2, .02, .012, -.13, -.025, .012, .08, -.025, .012], 1.4, .6); ln.userData.base = .6; r.add(ln);
    G.add(r); rows.push(r);
  }
  scene.add(G);
  return { G, rows, fill, bar };
}
function setPhone(P, o = {}) {
  P.G.visible = true;
  P.fill.scale.x = Math.max(.001, o.bar ?? 0); P.bar.visible = (o.showBar ?? true);
  P.rows.forEach((r, i) => { const v = (o.rows ?? [])[i] ?? 0; r.visible = v > .02; r.scale.setScalar(Math.max(.001, back(clamp(v), 1.6))); r.userData.tick.visible = ((o.ticks ?? [])[i] ?? 0) > .5; });
  look(P.G, o.op ?? 1, o.wk ?? 1, o.acc ?? 0);
  P.rows.forEach(r => { r.userData.tick.material.color.set(LIMEC); r.userData.tick.material.opacity = o.op ?? 1; });
}
const PH = [makePhone(), makePhone()];
// refresh arrow for the CTA
const REF = new THREE.Group(); scene.add(REF);
{ const tor = new THREE.TorusGeometry(.32, .028, 6, 40, Math.PI * 1.6); REF.add(obj(tor, 2.4, 30));
  const cone = new THREE.ConeGeometry(.08, .16, 6); cone.rotateZ(-Math.PI / 2); cone.translate(.32, 0, 0); const c = obj(cone, 2.2); c.rotation.z = Math.PI * 1.6; REF.add(c); }

// ------------------------------------------------------------------ beats (each sentence is its own voice line)
const LS = s => LINES.find(l => l.text.startsWith(s));
const T = { l1: LS('Some apps'), l2: LS('Harvard'), l3: LS('One was'), l4: LS('The other'), l5: LS('Most people'), l6: LS('When we see'), l7: LS("It's called"), l8: LS('Send this') };
const tSame = at('the same results');
const shot = t => t < T.l2.start - .05 ? 0 : t < T.l5.start - .05 ? 1 : t < T.l6.start - .05 ? 2 : t < T.l8.start - .05 ? 3 : 4;
function hideAll() { PH.forEach(p => p.G.visible = false); REF.visible = false; }
function headline(lines, y, px, hl, t0, t, a = 1) {
  const font = `${px}px Serif`;
  lines.forEach((ln, li) => {
    const cx = (SAFE.x0 + SAFE.x1) / 2, w = textW(ln, font), yy = y + li * px * 1.08;
    if (hl && hl[li]) { const [s] = hl[li]; const pre = ln.slice(0, ln.indexOf(s)), x0 = cx - w / 2 + textW(pre, font), ww = textW(s, font);
      g.save(); g.globalAlpha = a; g.fillStyle = CSS.lime; g.beginPath(); g.roundRect(x0 - 10, yy - px * .8, ww + 20, px * 1.0, 10); g.fill(); g.restore();
      g.save(); g.globalAlpha = a; g.font = font; g.textAlign = 'left'; g.fillStyle = CSS.ink; g.fillText(pre, cx - w / 2, yy); g.fillStyle = '#111'; g.fillText(s, x0, yy); g.fillStyle = CSS.ink; g.fillText(ln.slice(pre.length + s.length), x0 + ww, yy); g.restore(); }
    else { g.save(); g.globalAlpha = a; g.font = font; g.textAlign = 'center'; g.fillStyle = CSS.ink; g.fillText(ln, cx, yy); g.restore(); }
  });
}

// ------------------------------------------------------------------ render
function render(t) {
  const S = shot(t), drawTags = [];
  hideAll(); g.clearRect(0, 0, W, H);

  if (S === 0) { // HOOK: on screen from frame 1
    setCam(0, .95, 0, lerp(-16, -6, t / 2.4), lerp(6, 8, t / 2.4), lerp(6.6, 6.0, ss(t / 2.4)), 36);
    PH[0].G.position.set(0, 0, 0); PH[0].G.rotation.y = .15;
    const b = Math.min(.62, t * .5) + .02 * Math.sin(t * 9) * (t > 1.2 ? 1 : 0);
    setPhone(PH[0], { bar: b, rows: [], showBar: true });
    headline(['Some apps make', 'you wait on purpose.'], 400, 76, [null, ['on purpose.']], 0, t);
  }

  if (S === 1) { // two flight searches, same results; one instant; the other shows the work
    const u = seg(t, T.l2.start, T.l5.start);
    const fx = t < T.l3.start ? 0 : t < T.l4.start ? -.25 : .25;
    const fxS = lerp(0, fx, ss(seg(t, T.l3.start - .2, T.l3.start + .4))) * (t < T.l4.start ? 1 : 0) + (t >= T.l4.start ? lerp(-.25, .25, ss(seg(t, T.l4.start - .1, T.l4.start + .6))) : 0);
    setCam(fxS, .95, 0, lerp(-10, 8, eio(u)), lerp(5, 8, u), lerp(9.6, 8.8, eio(u)), 36);
    [-.62, .62].forEach((x, i) => {
      const P = PH[i]; P.G.position.set(x, 0, 0); P.G.rotation.y = i ? -.12 : .12;
      const up = back(seg(t, T.l2.start + .15 + i * .15, T.l2.start + .6 + i * .15), 1.5); P.G.scale.set(1, Math.max(.001, up), 1);
      let rows = [], ticks = [], bar = 0;
      if (i === 0) { const k = t >= T.l3.start + .15 ? 1 : 0; rows = Array(6).fill(k); ticks = Array(6).fill(k); bar = k; }
      else { const s0 = T.l4.start + .1, e0 = T.l4.start + T.l4.dur; bar = clamp(seg(t, s0, e0)); rows = [0, 1, 2, 3, 4, 5].map(j => seg(t, s0 + j * (e0 - s0) / 6.2, s0 + j * (e0 - s0) / 6.2 + .25)); ticks = rows.map(v => v); }
      setPhone(P, { bar, rows, ticks });
    });
    const sA = ss(seg(t, tSame, tSame + .3));
    const [x1, y1] = projObj(PH[0].G, 1.9), [x2] = projObj(PH[1].G, 1.9);
    drawTags.push(() => tag((x1 + x2) / 2, y1 - 120, ['same results'], { a: sA * (1 - ss(seg(t, T.l3.start, T.l3.start + .3))), px: 46, sub: 'TWO FLIGHT SEARCHES' }));
    const iA = ss(seg(t, T.l3.start + .1, T.l3.start + .35));
    drawTags.push(() => tag(x1, y1 - 20, ['0 sec'], { a: iA, px: 48, sub: 'INSTANT' }));
    const wA = ss(seg(t, T.l4.start + .1, T.l4.start + .4));
    drawTags.push(() => tag(x2, y1 - 20, ['up to 60 sec'], { a: wA, px: 48, sub: 'SHOWS THE WORK' }));
    srcNote(t, ss(seg(t, T.l2.start + .2, T.l2.start + .6)));
  }

  if (S === 2) { // most people picked the slow one
    const u = seg(t, T.l5.start, T.l6.start), pick = ss(seg(t, T.l5.start + .2, T.l5.start + .6));
    setCam(.62 * pick * .3, .95, 0, lerp(8, 12, u), 8, lerp(9.2, 8.6, eio(u)), 36);
    [-.62, .62].forEach((x, i) => {
      const P = PH[i]; P.G.position.set(x, i ? .12 * pick : 0, 0); P.G.rotation.y = i ? -.12 : .12; P.G.scale.set(1, 1, 1);
      setPhone(P, { bar: 1, rows: Array(6).fill(1), ticks: Array(6).fill(1), op: i ? 1 : lerp(1, .3, pick), acc: i ? pick : 0, wk: i ? lerp(1, 1.4, pick) : 1 });
    });
    const [x2, y2] = projObj(PH[1].G, 1.9), [x1, y1] = projObj(PH[0].G, 1.9);
    drawTags.push(() => tag(x1, y1 - 20, ['0 sec'], { a: lerp(1, .35, pick), px: 44, sub: 'INSTANT' }));
    drawTags.push(() => tag(x2, y2 - 20, ['the slow one'], { a: pick, px: 54, inv: true, sub: 'MOST PEOPLE PICKED' }));
    srcNote(t, 1);
  }

  if (S === 3) { // we trust what we see being made: the labor illusion
    const u = seg(t, T.l6.start, T.l8.start);
    setCam(0, .8, 0, lerp(-14, 10, eio(u)), lerp(4, 9, u), lerp(7.6, 7.0, eio(u)), 36);
    const P = PH[1]; P.G.position.set(0, 0, 0); P.G.rotation.y = 0; P.G.scale.set(1, 1, 1);
    // the work replays: the bar runs again and rows tick in
    const s0 = T.l6.start + .1, e0 = T.l6.start + T.l6.dur;
    const rows = [0, 1, 2, 3, 4, 5].map(j => seg(t, s0 + j * .3, s0 + j * .3 + .25));
    setPhone(P, { bar: seg(t, s0, e0), rows, ticks: rows, acc: 1, wk: 1.2 });
    const lA = ss(seg(t, T.l7.start + .3, T.l7.start + .6));
    const [x, y] = projObj(P.G, 1.9);
    drawTags.push(() => tag(x, y - 20, ['the labor illusion'], { a: lA, px: 62, inv: true }));
    srcNote(t, 1);
  }

  if (S === 4) { // CTA
    const u = seg(t, T.l8.start, DUR);
    setCam(0, .9, 0, lerp(-8, 8, eio(u)), 7, lerp(8.4, 7.8, eio(u)), 36);
    const P = PH[0]; P.G.position.set(0, -.2, 0); P.G.rotation.y = 0; P.G.scale.set(1, 1, 1);
    setPhone(P, { bar: .35 + .03 * Math.sin(t * 7), rows: [] });
    REF.visible = true; REF.position.set(0, 1.0, .12); REF.rotation.z = -t * 5; look(REF, 1, 1.2, 1);
    const head = T.l8.text, font = '78px Serif', ls = wrap(head, font, 700); let k = 0;
    ls.forEach((ln, li) => { const y = 380 + li * 86; let x = (SAFE.x0 + SAFE.x1) / 2 - textW(ln, font) / 2;
      for (const w of ln.split(' ')) { const idx = head.indexOf(w, k); k = idx + w.length; const tw = T.l8.start + T.l8.dur * idx / head.length, a = ss(seg(t, tw - .06, tw + .14));
        const hl = idx >= head.indexOf('every two'); const ww = textW(w, font);
        if (hl && a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = CSS.lime; g.fillRect(x - 6, y - 64, ww + 12 + 16, 82); g.restore(); }
        g.save(); g.globalAlpha = a; g.font = font; g.textAlign = 'left'; g.fillStyle = hl ? '#111' : CSS.ink; g.fillText(w, x, y + (1 - a) * 8); g.restore(); x += textW(w + ' ', font); } });
    const hA = ss(seg(t, T.l8.start + T.l8.dur + .05, T.l8.start + T.l8.dur + .4));
    drawTags.push(() => tag((SAFE.x0 + SAFE.x1) / 2, 1450, ['@moodbod.agency'], { a: hA, px: 50, sub: 'FOLLOW FOR MORE' }));
  }

  renderer.render(scene, camera);
  drawTags.forEach(f => f());
  subtitles(t);
  if (new URLSearchParams(location.search).has('safe')) { g.save(); g.strokeStyle = 'rgba(255,0,0,.8)'; g.lineWidth = 3; g.strokeRect(SAFE.x0, SAFE.y0, SAFE.x1 - SAFE.x0, SAFE.y1 - SAFE.y0); g.restore(); }
}
window.render = t => render(t);
window.READY = true;
