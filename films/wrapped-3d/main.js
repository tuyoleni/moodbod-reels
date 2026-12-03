// Wrapped: free ads (Spotify Wrapped 2026, 2 Dec) — decoy-3d format, metric scale.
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


// ------------------------------------------------------------------ objects (all new for this reel)
const R90 = Math.PI / 2;
function ringXY(r, n = 28, cx = 0, cy = 0, z = 0, a0 = 0, a1 = Math.PI * 2) { const p = []; for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n; p.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z, cx + Math.cos(b) * r, cy + Math.sin(b) * r, z); } return p; }
function card(portrait = true) { // a share card: frame, a portrait (head + shoulders), stat lines, a small mark in the corner
  const G = new THREE.Group();
  G.add(obj(new THREE.BoxGeometry(.4, .56, .02), 2.4));
  const p = [...ringXY(.085, 22, 0, .1, .012)];
  if (portrait) p.push(...ringXY(.15, 18, 0, -.1, .012, .25, Math.PI - .25)); else p.push(-.12, .1, .012, .12, .1, .012);
  [-.15, -.19].forEach((y, i) => p.push(-.14, y, .012, i ? .04 : .12, y, .012));
  const L = segs(p, 1.6, .9); L.userData.base = .9; G.add(L);
  const c = new THREE.Group(); const cr = segs(ringXY(.024, 20, .15, -.24, .014), 2, 1); cr.userData.base = 1; c.add(cr); G.add(c); G.userData.corner = c; // flat round mark, not a globe
  return G;
}
function billboard() { // two posts, a big frame, 12 slots
  const G = new THREE.Group();
  [-1.1, 1.1].forEach(x => G.add(obj(new THREE.BoxGeometry(.1, 1.3, .1).translate(x, .65, 0), 2.4)));
  G.add(obj(new THREE.BoxGeometry(2.8, 1.55, .08).translate(0, 2.05, 0), 2.8));
  G.add(obj(new THREE.BoxGeometry(2.9, .05, .3).translate(0, 1.25, .12), 2)); // catwalk
  const slots = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) slots.push([(c - 2.5) * .44, 2.4 - r * .66, .06]);
  G.userData.slots = slots; return G;
}
function giftBox() { // box with ribbon, lid on top with a bow
  const G = new THREE.Group();
  G.add(gridBox(1.1, .75, 1.1, .1375));
  const p = []; const h = .75, s = .555, e = .004;
  p.push(-.06, 0, s + e, -.06, h, s + e, .06, 0, s + e, .06, h, s + e, s + e, 0, -.06, s + e, h, -.06, s + e, 0, .06, s + e, h, .06);
  const L = segs(p, 2.2, 1); L.userData.base = 1; G.add(L);
  const lid = new THREE.Group(); lid.position.set(0, .75, 0); G.add(lid);
  lid.add(obj(new THREE.BoxGeometry(1.2, .18, 1.2).translate(0, .09, 0), 2.6));
  const lp = []; for (const s2 of [-1, 1]) lp.push(-.07 * s2, .181, -.6, -.07 * s2, .181, .6, -.6, .181, .07 * s2, .6, .181, .07 * s2);
  const LL = segs(lp, 2, 1); LL.userData.base = 1; lid.add(LL);
  [-1, 1].forEach(s2 => { const b = obj(new THREE.TorusGeometry(.13, .03, 6, 16).translate(0, 0, 0), 2, 20); b.position.set(.13 * s2, .3, 0); b.rotation.set(0, R90 * .4 * s2, .6 * s2); lid.add(b); });
  G.userData.lid = lid; return G;
}
function house() { // 4 m x 3.2 m house in scene units: walls, gable roof with the ridge UP, a door, a window
  const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.4, .3, .36).translate(0, .15, 0), 1.8));
  const sh = new THREE.Shape(); sh.moveTo(-.23, 0); sh.lineTo(.23, 0); sh.lineTo(0, .17); sh.lineTo(-.23, 0);
  G.add(obj(new THREE.ExtrudeGeometry(sh, { depth: .4, bevelEnabled: false }).translate(0, .3, -.2), 1.8, 20));
  G.add(obj(new THREE.BoxGeometry(.08, .16, .01).translate(-.1, .08, .185), 1.4));
  const w = obj(new THREE.BoxGeometry(.1, .08, .01).translate(.08, .17, .185), 1.4); G.add(w); G.userData.win = w; return G; }
function phoneR() { // a real phone: 7.5 x 15.5 cm; the share card sits on its screen
  const G = new THREE.Group(); G.add(obj(new THREE.BoxGeometry(.075, .155, .009), 2.2));
  const C = card(); C.scale.setScalar(.2); C.position.z = .006; G.add(C); G.userData.card = C; return G; }
function handPos(P, side = 'AR') { P.updateWorldMatrix(true, true); return P.userData[side].localToWorld(new THREE.Vector3(0, -11 * PX, 0)); }

const BB = billboard(); scene.add(BB);
const FLY = Array.from({ length: 12 }, () => { const o = card(); scene.add(o); return o; });
const GIFT = giftBox(); scene.add(GIFT);
const TOWN = Array.from({ length: 30 }, () => { const o = house(); scene.add(o); return o; });
const TC = Array.from({ length: 30 }, () => { const o = card(); scene.add(o); return o; });
const HERO = card(); scene.add(HERO); const ADC = card(false); scene.add(ADC);
const PH = Array.from({ length: 8 }, () => { const o = phoneR(); scene.add(o); return o; });
const PEOPLE = Array.from({ length: 6 }, () => { const p = pawn(1); scene.add(p); return p; });

// ------------------------------------------------------------------ beats
const B = {
  yest: at('Yesterday'), ad: at('posted an ad'), nobody: at('Nobody paid'),
  wrapped: at('called Wrapped'), dropped: at('It dropped'), top: at('Your top songs'), age: at('listening age'), twin: at('audio twin'),
  last: at('Last year'), mil: at('300 million'),
  noad: at('Nobody shares'), every: at('But everybody'), them: at('themselves'), signs: at('Spotify just'), corner: at('in the corner'),
  q: at("What's your top"), judge: at("Don't judge"),
};
const shot = t => { let i = 0; for (let k = 0; k < SC.length; k++) if (t >= SC[k] - .02) i = k; return i; };
function hideAll() { [BB, ...FLY, GIFT, ...TOWN, ...TC, HERO, ADC, ...PH, ...PEOPLE, DOT].forEach(o => { o.visible = false; o.scale.setScalar(1); }); PEOPLE.forEach(p => { p.scale.setScalar(PK); ['L', 'R', 'AL', 'AR'].forEach(k => p.userData[k].rotation.set(0, 0, 0)); p.userData.I.rotation.set(0, 0, 0); }); GIFT.userData.lid.position.set(0, .75, 0); GIFT.userData.lid.rotation.set(0, 0, 0); }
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
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function arc(a, b, u, h) { const v = a.clone().lerp(b, u); v.y += Math.sin(u * Math.PI) * h; return v; }
function holdUp(P, k = 1) { P.userData.AR.rotation.x = -2.6 * k; P.userData.AL.rotation.x = -.5 * k; }

// ------------------------------------------------------------------ render
function renderOne(t, main) {
  const S = shot(t), drawTags = [], glows = [];
  hideAll(); g.clearRect(0, 0, W, H); RINGS.visible = false;

  if (S === 0) { // a crowd (1.75 m people) holds up phones; each sends a poster up onto a 6 m billboard
    const u = seg(t, 0, SC[1]);
    setCam(0, 4.1, 0, lerp(-12, 8, eio(u)), lerp(5, 9, u), lerp(16.5, 15.6, eio(u)), 38);
    place(BB, 0, 0, -1.6); BB.scale.setScalar(2.2); look(BB, 1, 1, 0);
    const xs = [-1.9, -1.15, -.4, .4, 1.15, 1.9];
    PEOPLE.forEach((P, i) => { place(P, xs[i], 0, 1.2, Math.PI + (i - 2.5) * .06); look(P, .95, 1, 0); P.userData.AR.rotation.x = -2.5; P.userData.AR.rotation.z = .15; P.userData.I.rotation.x = -.06;
      const hp = handPos(P); const ph = PH[i]; place(ph, hp.x, hp.y + .2, hp.z, Math.PI + .2); ph.scale.setScalar(2.4); ph.rotation.x = -.35; look(ph, 1, 1, 0); });
    FLY.forEach((C, i) => {
      const t0 = -.5 + i * .36, uu = seg(t, t0, t0 + 1.0); if (t < t0) return;
      const pi = (i * 5) % 6, hp = handPos(PEOPLE[pi]); const s0 = BB.userData.slots[i];
      const to = V3(s0[0] * 2.2, s0[1] * 2.2, -1.6 + .2);
      const pos = arc(V3(hp.x, hp.y + .1, hp.z), to, eio(uu), .8); place(C, pos.x, pos.y, pos.z, (1 - eo(uu)) * 2.5); C.rotation.x = (1 - uu) * -.6;
      C.scale.setScalar(lerp(.25, 2.0, eo(uu))); look(C, 1, 1, 0);
    });
    const nb = ss(seg(t, B.nobody, B.nobody + .25));
    if (nb > 0) look(BB, 1, 1.2, nb);
    const [bx, by] = proj(0, 4.5, -1.6);
    glows.push(() => halo(bx, by, 300, nb * .5, true));
    drawTags.push(() => burst(bx, by, t, B.nobody + .05));
    drawTags.push(() => headline(['Yesterday, people', 'posted an ad for Spotify.', 'Nobody paid them.'], 370, 62, [null, 'an ad', 'Nobody paid them.'], [1, 1, nb]));
  }

  if (S === 1) { // the gift box: lid pops on 'Wrapped', then three cards rise out and fan
    const u = seg(t, SC[1], SC[2]);
    setCam(0, 1.0, 0, lerp(14, -10, eio(u)), lerp(14, 10, u), lerp(7.4, 6.9, eio(u)), 36);
    place(GIFT, 0, 0, 0, .5); look(GIFT, 1, 1, 0);
    const pop = sp(seg(t, B.wrapped + .1, B.wrapped + .55)); const L = GIFT.userData.lid;
    const fall = eio(seg(t, B.wrapped + .5, B.wrapped + 1.2)); L.position.set(lerp(-.4 * pop, -1.45, fall), lerp(.75 + 1.0 * pop, 0, fall), lerp(.1 * pop, .3, fall)); L.rotation.set(0, lerp(0, .35, fall), lerp(.7 * pop, 0, fall)); // lid lands flat on the floor
    const [gx, gy] = proj(0, .9, 0);
    drawTags.push(() => burst(gx, gy, t, B.wrapped + .3));
    const ks = [[B.top, -.95, 'top songs'], [B.age, 0, 'listening age'], [B.twin, .95, 'audio twin']];
    ks.forEach(([tb, x, lab], i) => {
      const C = [HERO, ADC, FLY[0]][i]; if (i === 1) { /* use a portrait card for every slot */ }
      const CC = i === 1 ? TC[0] : C; const r = sp(seg(t, tb - .15, tb + .5)); if (r <= 0) return;
      place(CC, -.12 + x * .85 * r, .5 + .85 * r, .3, -x * .3 * r); CC.rotation.z = -x * .25 * r; CC.scale.setScalar(1.5); look(CC, 1, 1, i === 2 ? 1 : 0);
      const [cx, cy] = projObj(CC, .45); drawTags.push(() => tag(cx, cy - 20 - (i === 1 ? 80 : 0), [lab], { a: ss(seg(t, tb, tb + .2)), px: 42, inv: i === 2 }));
    });
    drawTags.push(() => tag(CX, 560, ['2 DEC 2026'], { a: ss(seg(t, B.dropped, B.dropped + .3)) * (1 - ss(seg(t, B.top - .2, B.top))), px: 70, inv: true, sub: 'WRAPPED DROPPED' }));
    drawTags.push(() => srcNote(t, ss(seg(t, SC[1] + .3, SC[1] + .8)), 'SPOTIFY WRAPPED · 2 DEC 2026'));
  }

  if (S === 2) { // a town at night: every house sends a card up in a wave; pull back for the number
    const u = seg(t, SC[2], SC[3]), pb = eio(seg(t, B.mil, B.mil + 1.8));
    setCam(0, .6 + 1.2 * pb, -.6, lerp(-14, 10, eio(u)), lerp(18, 34, pb), lerp(6.2, 11, pb), 38);
    TOWN.forEach((Hh, i) => {
      const r = Math.floor(i / 6), c = i % 6; const x = (c - 2.5) * .95 + (r % 2) * .2, z = -r * .95 + 1.2; place(Hh, x, 0, z, (hash(i) - .5) * .5); look(Hh, 1 - r * .1, 1, 0);
      const t0 = SC[2] + .2 + (c * .12 + r * .22), ph = ((t - t0) % 1.8 + 1.8) % 1.8; const on = t > t0;
      look(Hh.userData.win, 1, 1, on ? ss(clamp(1 - ph)) : 0);
      const C = TC[i]; if (on) { const k = clamp(ph / 1.6); place(C, x, .4 + k * 2.4, z, k * 4); C.scale.setScalar(Math.max(.001, .4 * sp(clamp(ph * 3)) * (1 - ss(seg(k, .75, 1))))); look(C, 1, 1, (i % 7 === 0) ? 1 : 0); }
    });
    drawTags.push(() => tag(CX, 640, ['300,000,000+'], { a: ss(seg(t, B.mil, B.mil + .3)), px: 80, inv: true, sub: 'INTERACTED WITH WRAPPED · 2025' }));
    drawTags.push(() => burst(CX, 560, t, B.mil + .25));
    drawTags.push(() => srcNote(t, 1, 'SPOTIFY NEWSROOM'));
  }

  if (S === 3) { // a person drops a paper flyer (an ad) without looking; raises her phone with her own card; push in on the tiny name in the corner
    const u = seg(t, SC[3], SC[4]), pin = eio(seg(t, B.signs - .1, B.corner + .3));
    const P = PEOPLE[0]; place(P, 0, 0, 0, 0); look(P, 1, 1, 0);
    const up = sp(seg(t, B.every - .05, B.every + .45));
    P.userData.AR.rotation.x = lerp(-.1, -.95, up); P.userData.AR.rotation.z = lerp(0, -.3, up);
    P.userData.AL.rotation.x = up > 0 ? lerp(0, -.95, up) : -.9 * (1 - ss(seg(t, B.noad + .2, B.noad + .5))); P.userData.AL.rotation.z = lerp(0, .3, up);
    const hp = handPos(P), hq = handPos(P, 'AL'), ph = PH[0]; // an oversized phone (Roblox-style), gripped in both hands once she raises it
    place(ph, lerp(hp.x + .02, (hp.x + hq.x) / 2, up), lerp(hp.y - .12, hp.y + .02, up), lerp(hp.z + .03, hp.z + .04, up), lerp(-R90, 0, up)); ph.scale.setScalar(3.4); ph.rotation.x = lerp(0, -.1, up); look(ph, 1, 1.2, 0);
    const pc = ph.userData.card; look(pc, .4 + .6 * up, 1, 0); look(pc.userData.corner, 1, 1.5, ss(seg(t, B.corner - .2, B.corner + .2)));
    const hl = handPos(P, 'AL'), ad = ss(seg(t, B.noad + .3, B.noad + 1.1));
    place(ADC, hl.x - .05 - .2 * ad, lerp(hl.y + .05, .01, ad * ad), hl.z + .05 + .25 * ad, .4); ADC.scale.setScalar(.45); ADC.rotation.x = -.4 - 1.17 * ad; ADC.rotation.z = ad * .8; look(ADC, 1 - .6 * ad, 1, 0);
    const cw = new THREE.Vector3(); pc.userData.corner.updateWorldMatrix(true, false); cw.set(.15, -.24, .014).applyMatrix4(pc.matrixWorld);
    const pw = new THREE.Vector3(); ph.getWorldPosition(pw);
    const fx = lerp(lerp(0, pw.x, up * .5), cw.x, pin), fy = lerp(lerp(1.0, pw.y, up * .5), cw.y, pin), fz = lerp(0, cw.z, pin);
    setCam(fx, fy, fz, lerp(-10, 2, eio(u)) * (1 - pin), lerp(4, 2, pin), lerp(4.4, .5, pin) - .6 * up * (1 - pin), 36);
    const [ax, ay] = projObj(ADC, 0), [hx, hy] = projObj(ph, 0), [kx, ky] = proj(cw.x, cw.y, cw.z);
    drawTags.push(() => tag(ax - 40, ay - 170, ['an ad'], { a: ss(seg(t, B.noad, B.noad + .2)) * (1 - ad), px: 50, anchor: [ax, ay - 20] }));
    if (up > .3) glows.push(() => halo(hx, hy, 150, .35 * up * (1 - pin), true));
    drawTags.push(() => burst(hx, hy, t, B.them));
    drawTags.push(() => tag(hx + 250, hy - 120, ['you'], { a: ss(seg(t, B.them, B.them + .2)) * (1 - ss(seg(t, B.signs, B.signs + .2))), px: 70, inv: true, anchor: [hx + 90, hy - 20] }));
    glows.push(() => halo(kx, ky, 160, ss(seg(t, B.corner - .2, B.corner + .2)) * .8, true));
    drawTags.push(() => tag(kx, ky - 220, ['their name'], { a: ss(seg(t, B.corner, B.corner + .25)), px: 56, inv: true, anchor: [kx, ky - 30] }));
  }

  if (S === 4) { // two friends with phones: she turns hers to show him; he hides his behind his back
    const u = seg(t, SC[4], SC[5]);
    setCam(0, 1.15, 0, lerp(-6, 8, eio(u)), lerp(4, 7, u), lerp(8.2, 7.6, eio(u)), 36);
    const A = PEOPLE[0], M = PEOPLE[1]; place(A, -.85, 0, 0, R90 - .35); place(M, .85, 0, 0, -R90 + .35); look(A, 1, 1, 0); look(M, 1, 1, 0);
    A.userData.AR.rotation.x = -1.05; A.userData.AL.rotation.x = -.1;
    const show = ss(seg(t, B.q + .1, B.q + .6));
    const ha = handPos(A); place(PH[0], ha.x, ha.y + .2, ha.z, R90 - .35 + Math.PI * .5 + show * Math.PI * .5); PH[0].scale.setScalar(3); PH[0].rotation.x = -.2; look(PH[0], 1, 1.2, 0);
    const hide = sp(seg(t, B.judge, B.judge + .4));
    M.userData.AR.rotation.x = lerp(-1.05, .5, hide); M.userData.I.rotation.y = -.35 * hide;
    const hm = handPos(M); place(PH[1], hm.x, hm.y + .2, hm.z, -R90 + .35 - Math.PI * .5); PH[1].scale.setScalar(3); PH[1].rotation.x = -.2; look(PH[1], 1, 1.2, hide);
    const [ax, ay] = projObj(A, 1.9), [mx, my] = projObj(M, 1.9);
    drawTags.push(() => tag(ax, ay - 70, ['top song?'], { a: ss(seg(t, B.q, B.q + .2)), px: 46, anchor: [ax, ay] }));
    drawTags.push(() => tag(mx, my - 70, ["don't judge me"], { a: ss(seg(t, B.judge, B.judge + .2)), px: 46, inv: true, anchor: [mx, my] }));
  }

  if (S === 5) { // CTA: the open gift box keeps sending cards up
    const u = seg(t, SC[5], DUR);
    setCam(0, 2.55, 0, lerp(-8, 6, eio(u)), lerp(4, 7, u), lerp(8.4, 7.8, eio(u)), 34);
    place(GIFT, 0, 0, 0, .5); look(GIFT, .9, 1, 0); GIFT.userData.lid.position.set(-1.45, 0, .3); GIFT.userData.lid.rotation.set(0, .35, 0);
    FLY.forEach((C, i) => { const ph = ((t - SC[5]) * .7 + i / 12) % 1; place(C, Math.sin(i * 2.4) * .3 * (1 + ph * 3), .5 + ph * 1.7, Math.cos(i * 2.4) * .2, ph * 6 + i); C.scale.setScalar(Math.max(.001, (1 - ss(seg(ph, .7, 1))) * sp(clamp(ph * 5)))); look(C, 1, 1, i % 4 === 0 ? 1 : 0); });
    const head = 'Send this to the friend who posted their Wrapped before breakfast.';
    const font = '72px Serif', ls = wrap(head, font, 720), words = head.split(' ');
    let wi = 0; const tl = LINES.find(l => l.sc === 5);
    drawTags.push(() => { g.save(); g.textAlign = 'left'; g.font = font; wi = 0;
      ls.forEach((ln, li) => {
        const lw = textW(ln, font); let x = CX - lw / 2; const y = 380 + li * 84;
        for (const w of ln.split(' ')) {
          const kk = head.indexOf(w, words.slice(0, wi).join(' ').length); const tw = tl.start + tl.dur * kk / head.length;
          const a = ss(seg(t, tw - .08, tw + .15)); g.globalAlpha = a; g.font = font; g.fillStyle = kk >= head.indexOf('before breakfast') ? CSS.lime : CSS.ink; g.fillText(w, x, y + (1 - a) * 8);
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
