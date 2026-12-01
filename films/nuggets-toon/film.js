// "The Robot Called the Salon" — Mid-century Cartoon reel, 1080x1920.
// Safe area: x 65..940, y 250..1500. Captions sit above y=1480.
import { PAL, setClock, shape, ink, plane, ellipse, spline, rrect, rect, text, fit, star, sparkle, rays, starPts, pat, TAU, reg } from './engine/toon.js';
import { drawOwner, drawHand, armJoints, toScreen } from './engine/chars.js';
import { icon } from './engine/icons.js';

const W = 1080, H = 1920;
let LINES, TALK;
export function setup(l, t) { LINES = l; TALK = t; }
export function DUR() { return LINES.total + 2.4; }

// ---------- timing helpers
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const back = (x, s = 2.2) => { x = clamp(x); return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const twos = t => Math.floor(t * 12) / 12;                       // poses on twos
const SC = [0, 5.39, 13.0, 19.21, 26.79, 30.9];             // scene starts
const allLines = () => LINES.scenes.flatMap(s => s.lines);
function speaking(t, who) { return allLines().find(l => l.who === who && t >= l.start && t <= l.start + l.dur); }
function talkOf(t, whos) {
  for (const w of [].concat(whos)) if (speaking(t, w)) { const i = Math.floor(t * TALK.fps); const v = TALK.rms[i] || 0; return clamp(v * 1.1) * (0.6 + 0.4 * Math.abs(Math.sin(twos(t) * 19))); }
  return 0;
}
const blinkAt = (t, ph = 0) => { const c = (t + ph) % 3.3; return c > 3.12 ? 1 : 0; };

// ---------- IK for an arm: returns {a1,a2} so the hand lands on target (local units)
function ik(pose, which, target, bend = 1) {
  const view = pose.view || 'q';
  const sh = view === 'front' ? [which === 'F' ? 46 : -46, -384] : (which === 'F' ? [40, -384] : [-36, -386]);
  const L1 = 100, L2 = 92; let dx = target[0] - sh[0], dy = target[1] - sh[1]; let d = Math.hypot(dx, dy);
  d = Math.min(d, L1 + L2 - 1);
  const base = Math.atan2(dy, dx); const c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const a1 = base + bend * Math.acos(c);
  const el = [sh[0] + Math.cos(a1) * L1, sh[1] + Math.sin(a1) * L1];
  const a2 = Math.atan2(target[1] - el[1], target[0] - el[0]);
  return { a1, a2 };
}

// ---------- casting (look2 = clothes / skin / hair)
const CAST = {
  ama:   { skin: '#8A5A3C', skinD: '#6E4430', hair: '#1E1614', hairStyle: 'braids', top: '#2F2B2C', topD: '#1E1B1C', band: '#5A4036', collar: '#3F3A3B', cheek: '#A86A50' },
  tomas: { skin: '#C98E62', skinD: '#A9714B', hair: '#2A1C17', hairStyle: 'short', top: PAL.mustard, topD: PAL.mustardD, band: PAL.mustardD, collar: PAL.white, cheek: '#D9967A' },
  nandi: { skin: '#5E3B26', skinD: '#4A2D1C', hair: '#171111', hairStyle: 'bun', top: PAL.teal, topD: PAL.tealD, band: PAL.tealD, collar: PAL.white, cheek: '#7A4A34' },
  c1: { skin: '#F2C7A0', hair: '#7B4B2E', hairStyle: 'bob', top: PAL.blue, topD: PAL.blueD, band: PAL.mustard },
  c2: { skin: '#8A5A3C', hair: '#1E1614', hairStyle: 'afro', top: PAL.mustard, topD: PAL.mustardD, band: PAL.mustardD, cheek: '#A86A50' },
  c3: { skin: '#C98E62', hair: '#2A1C17', hairStyle: 'short', top: PAL.avocado, topD: PAL.avocadoD, band: PAL.avocadoD, collar: PAL.white },
  c4: { skin: '#5E3B26', hair: '#171111', hairStyle: 'bun', top: PAL.plum, topD: '#553853', band: PAL.plum, cheek: '#7A4A34' },
};

// ---------- props
const PHONE = PAL.coral;   // the product: every phone in the film is this one colour
function deskPhone(ctx, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, spline([[-120, 0], [-96, -110], [96, -110], [120, 0]], true, 4), { fill: PHONE, line: 4.5, seed: 200, grain: 0.3, shade: [{ pts: [[40, -120], [140, -120], [140, 10], [60, 10]], color: PAL.coralD, alpha: 0.6 }] });
  shape(ctx, ellipse(0, -52, 46, 30, 30), { fill: PAL.white, line: 3.5, seed: 201, grain: 0.1 });
  for (let i = 0; i < 10; i++) { const a = -Math.PI + i * Math.PI / 9; shape(ctx, ellipse(Math.cos(a) * 32, -52 + Math.sin(a) * 20, 5, 4, 10), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] }); }
  if (!o.lifted) {
    const j = o.ring ? (Math.floor(o.t * 12) % 2 ? 6 : -6) : 0;
    ctx.save(); ctx.translate(0, -118); ctx.rotate(j * 0.01); ctx.translate(0, -Math.abs(j));
    handset(ctx, 0, 0, 1, 0);
    ctx.restore();
  }
  ctx.restore();
}
function handset(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  const P = spline([[-130, -6], [-110, -26], [110, -26], [130, -6], [150, 22], [96, 30], [80, 4], [-80, 4], [-96, 30], [-150, 22]], true, 5);
  shape(ctx, P, { fill: PHONE, line: 4.5, seed: 210, grain: 0.3, shade: [{ pts: [[-160, 8], [160, 8], [160, 40], [-160, 40]], color: PAL.coralD, alpha: 0.55 }] });
  ctx.restore();
}
function smartphone(ctx, x, y, w, h, rot, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  shape(ctx, rrect(-w / 2, -h / 2, w, h, w * 0.16), { fill: PHONE, line: 4.5, seed: 220, grain: 0.25 });
  shape(ctx, rrect(-w / 2 + w * 0.07, -h / 2 + w * 0.1, w * 0.86, h - w * 0.2, w * 0.08), { fill: o.screen || PAL.white, line: 3, seed: 221, grain: 0, off: [0, 0] });
  if (o.draw) o.draw(-w / 2 + w * 0.07, -h / 2 + w * 0.1, w * 0.86, h - w * 0.2);
  ctx.restore();
}
function robot(ctx, x, y, s, tk = 0, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ink(ctx, [[0, -112], [0, -150]], 4, { seed: 230, taper: false });
  shape(ctx, ellipse(0, -158, 13, 13, 16), { fill: PAL.coral, line: 3.5, seed: 231, grain: 0 });
  [-1, 1].forEach((d, i) => shape(ctx, rrect(d * 96 - 12, -40, 24, 60, 8), { fill: PAL.chromeD, line: 3.5, seed: 232 + i, grain: 0.2 }));
  shape(ctx, rrect(-92, -112, 184, 176, 38), { fill: PAL.chrome, line: 4.5, seed: 234, grain: 0.3, shade: [{ pts: [[40, -120], [100, -120], [100, 70], [40, 70]], color: PAL.chromeD, alpha: 0.5 }] });
  const bl = blinkAt(t, 1.1);
  [-40, 40].forEach((ex, i) => {
    shape(ctx, ellipse(ex, -42, 24, 24, 20), { fill: PAL.white, line: 3.5, seed: 236 + i, grain: 0 });
    if (bl) ink(ctx, [[ex - 14, -42], [ex + 14, -42]], 4, { seed: 238 + i, taper: false });
    else { shape(ctx, ellipse(ex + 3, -40, 10, 10, 14), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] }); shape(ctx, ellipse(ex + 6, -44, 3, 3, 8), { fill: PAL.white, line: 0, grain: 0, off: [0, 0] }); }
  });
  // mouth grille: bars open with the voice
  const mh = 10 + 26 * tk;
  shape(ctx, rrect(-46, 12 - mh / 2 + 10, 92, mh, 8), { fill: PAL.ink, line: 3, seed: 240, grain: 0, off: [0, 0] });
  for (let i = 1; i < 5; i++) ink(ctx, [[-46 + i * 18.4, 22 - mh / 2 + 2], [-46 + i * 18.4, 22 + mh / 2 - 2]], 2.4, { seed: 241 + i, color: PAL.chromeD, taper: false });
  ctx.restore();
}
function dog(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const wag = Math.sin(twos(t) * 10) * 0.35;
  ctx.save(); ctx.translate(-120, -120); ctx.rotate(-0.6 + wag); shape(ctx, ellipse(0, -40, 16, 44, 16), { fill: PAL.white, line: 4, seed: 250, grain: 0.2 }); ctx.restore();
  shape(ctx, ellipse(-20, -100, 130, 80, 40), { fill: PAL.white, line: 4.5, seed: 251, grain: 0.25, shade: [{ pts: ellipse(10, -60, 130, 60, 30), color: PAL.paperD, alpha: 0.8 }] });
  [-90, -40, 40, 90].forEach((lx, i) => shape(ctx, rrect(lx - 14, -50, 28, 50, 10), { fill: PAL.white, line: 4, seed: 252 + i, grain: 0.2 }));
  shape(ctx, ellipse(110, -200, 66, 60, 30), { fill: PAL.white, line: 4.5, seed: 256, grain: 0.25 });
  shape(ctx, ellipse(160, -180, 40, 26, 20), { fill: PAL.white, line: 4, seed: 257, grain: 0.2 });
  shape(ctx, ellipse(196, -186, 11, 9, 12), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
  shape(ctx, ellipse(116, -214, 8, 10, 12), { fill: PAL.ink, line: 0, grain: 0, off: [0, 0] });
  shape(ctx, spline([[70, -246], [40, -220], [44, -150], [74, -160], [88, -220]], true, 5), { fill: PAL.kraft, line: 4, seed: 258, grain: 0.3 });
  shape(ctx, rrect(60, -150, 100, 18, 8), { fill: PAL.coral, line: 3, seed: 259, grain: 0 });
  ctx.restore();
}

// ---------- graphic language
function ground(ctx, wall, floor, horizon) {
  plane(ctx, rect(0, 0, W, H), wall, { off: [0, 0], grain: 0.2 });
  if (floor) { plane(ctx, rect(0, horizon, W, H - horizon), floor, { off: [0, 0], grain: 0.25 }); ink(ctx, [[30, horizon], [W - 30, horizon]], 3.2, { breaks: 0.35, seed: 7, taper: false }); }
}
function callout(ctx, cx, cy, r, fill, draw, u = 1, leader) {
  if (u <= 0) return; const k = back(u);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  if (leader) ink(ctx, [[0, 0], [(leader[0] - cx) / k, (leader[1] - cy) / k]], 3, { seed: 260, breaks: 0.2, taper: true });
  shape(ctx, ellipse(10, 12, r, r, 60), { fill: PAL.paperDD, line: 0, grain: 0, off: [0, 0], alpha: 0.5 });
  shape(ctx, ellipse(0, 0, r, r, 60), { fill, line: 4.5, seed: 261, grain: 0.2 });
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, TAU); ctx.clip(); draw(ctx); ctx.restore();
  ink(ctx, ellipse(0, 0, r, r, 60), 4.5, { closed: true, seed: 262, breaks: 0.15 });
  ctx.restore();
}
function medallion(ctx, x, y, r, str, u, o = {}) {
  if (u <= 0) return; const k = back(u, 2.6);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(o.rot || -0.08);
  shape(ctx, starPts(0, 0, r * 1.18, 14, 0.86), { fill: o.burst || PAL.mustard, line: 3, seed: 270, grain: 0.25 });
  shape(ctx, ellipse(0, 0, r, r, 40), { fill: PAL.ink, line: 0, seed: 271, grain: 0.1 });
  const f = fit(ctx, str, '{px}px Slab', r * 0.62, r * 1.5, 1);
  text(ctx, str, 0, f.px * 0.36, { font: f.font, fill: PAL.white, plate: PAL.coral, align: 'center' });
  if (o.sub) text(ctx, o.sub, 0, r * 0.62, { font: `600 ${Math.round(r * 0.17)}px Jost`, fill: PAL.white, align: 'center', track: 3 });
  ctx.restore();
}
function tag(ctx, x, y, str, u, o = {}) {
  if (u <= 0) return; const k = back(u);
  const font = `600 ${o.px || 40}px Jost`; ctx.save(); ctx.font = font; const w = ctx.measureText(str).width + 96; ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(o.rot || 0);
  shape(ctx, rrect(-w / 2, -42, w, 84, 18), { fill: o.fill || PAL.white, line: 3.5, seed: 280, grain: 0.15 });
  star(ctx, -w / 2 + 38, 0, 15, { fill: o.star || PAL.coral, n: 4 });
  text(ctx, str, 18, 14, { font, fill: PAL.ink, align: 'center' });
  ctx.restore();
}
function stamp(ctx, x, y, str, u, col = PAL.coralD) {
  if (u <= 0) return; const k = 1 + 0.6 * (1 - eo(clamp(u * 3)));
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.14); ctx.scale(k, k); ctx.globalAlpha = clamp(u * 4) * 0.92;
  ctx.font = '86px Slab'; const w = ctx.measureText(str).width + 60;
  ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.beginPath(); ctx.roundRect(-w / 2, -66, w, 118, 16); ctx.stroke();
  text(ctx, str, 0, 26, { font: '86px Slab', fill: col, align: 'center' });
  ctx.restore();
}
function title(ctx, lines, y, u, plate = PAL.coral, px = 78) {
  lines.forEach((s, i) => { const v = eo(seg(u, i * 0.18, i * 0.18 + 0.5)); if (v <= 0) return;
    text(ctx, s, 80, y + i * (px * 1.12) + (1 - v) * 30, { font: `${px}px Slab`, fill: PAL.ink, plate, alpha: v, maxW: 840 }); });
}

// ---------- captions (bottom of the safe area)
const LABEL = { brand: "WENDY'S", teen: 'THE TEENAGER' };
const FIX = s => s.replace('twenty seventeen', '2017').replace('eighteen million', '18 million').replace('three point four million', '3.4 million').replace('a hundred thousand dollars', '$100,000').replace('May ninth', 'May 9').replace('the word reply', 'the word REPLY');
function captions(ctx, t) {
  const ls = allLines();
  let cur = null; for (const l of ls) if (t >= l.start - 0.05 && t <= l.start + l.dur + (l === ls[ls.length - 1] ? 9 : 0.35)) cur = l;
  if (!cur) return;
  const u = eo(seg(t, cur.start - 0.05, cur.start + 0.2));
  const f = fit(ctx, FIX(cur.text), '500 {px}px Jost', 44, 760, 3, 36);
  const lh = f.px * 1.22, hh = f.lines.length * lh + 52, y1 = 1480, y0 = y1 - hh + (1 - u) * 18;
  ctx.save(); ctx.globalAlpha = u;
  shape(ctx, rrect(80, y0, 840, hh, 26), { fill: PAL.white, line: 3.5, seed: 290, grain: 0.1 });
  f.lines.forEach((s, i) => text(ctx, s, 120, y0 + 26 + f.px * 0.92 + i * lh, { font: f.font, fill: PAL.ink }));
  if (LABEL[cur.who]) {
    const lab = LABEL[cur.who]; ctx.font = '700 28px Jost'; ctx.letterSpacing = '4px'; const w = ctx.measureText(lab).width + 44; ctx.letterSpacing = '0px';
    shape(ctx, rrect(100, y0 - 30, w, 50, 14), { fill: PAL.ink, line: 0, seed: 291, grain: 0 });
    text(ctx, lab, 122, y0 + 6, { font: '700 28px Jost', fill: PAL.white, track: 4 });
  }
  ctx.restore();
}

// ---------- a held figure on the phone (IK hand at the ear)
function onPhone(ctx, who, x, y, s, t, o = {}) {
  const pose = { x, y, s, view: 'front', look2: CAST[who], face: o.face || 'neutral', blink: blinkAt(t, o.ph || 0), talk: o.talk || 0, shadow: false, look: o.look };
  const HAND = [74, -462 + (o.nod ? Math.sin(twos(t) * 3) * 3 : 0)];
  pose.armF = ik(pose, 'F', HAND, 1); pose.handF = 'grip';
  pose.armB = o.armB || { a1: 1.86, a2: 1.4 }; pose.handB = o.handB || 'open';
  drawOwner(ctx, pose, t);
  const P = toScreen(pose, [62, -462]);
  if (o.mobile) smartphone(ctx, P[0] - 4 * s, P[1] - 6 * s, 46 * s, 92 * s, 0.1, {});
  else handset(ctx, P[0] - 6 * s, P[1] + 4 * s, 0.62 * s, 1.72);
  const J = armJoints(pose, 'F'); const hp = toScreen(pose, J.ha);
  drawHand(ctx, hp[0], hp[1], J.a2, 'grip', -1, s);
  return pose;
}

// ---------- scenes
CAST.teen = { skin: '#C98E62', skinD: '#A9714B', hair: '#2A1C17', hairStyle: 'short', top: PAL.teal, topD: PAL.tealD, band: PAL.tealD, cheek: '#D9967A' };
function nugget(ctx, x, y, s, seed) {
  const R = []; for (let i = 0; i < 10; i++) { const a = i * TAU / 10, r = 1 + 0.18 * Math.sin(seed * 3.1 + i * 2.3); R.push([x + Math.cos(a) * 34 * s * r, y + Math.sin(a) * 26 * s * r]); }
  shape(ctx, spline(R, true, 4), { fill: PAL.kraftL, line: 3.5, seed: 600 + seed, grain: 0.5, shade: [{ pts: ellipse(x + 8 * s, y + 10 * s, 34 * s, 20 * s, 16), color: PAL.kraft, alpha: 0.7 }] });
}
function nugBox(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  [[-50, -120], [0, -132], [50, -118], [-25, -100], [28, -98]].forEach(([nx, ny], i) => nugget(ctx, nx, ny, 1, i));
  shape(ctx, spline([[-110, -110], [110, -110], [90, 40], [-90, 40]], true, 3), { fill: PAL.coral, line: 4.5, seed: 620, grain: 0.3, shade: [{ pts: [[30, -120], [120, -120], [100, 50], [40, 50]], color: PAL.coralD, alpha: 0.6 }] });
  star(ctx, 0, -40, 40, { fill: PAL.mustardL, n: 10, inner: 0.6 });
  ctx.restore();
}
function tweet(ctx, x, y, w, who, handle, body, u, o = {}) {
  if (u <= 0) return; const k = back(u);
  const f = fit(ctx, body, `${o.bold ? 700 : 500} {px}px Jost`, o.px || 44, w - 80, 3, 32);
  const h = 120 + f.lines.length * f.px * 1.2;
  ctx.save(); ctx.translate(x + w / 2, y); ctx.scale(k, k); ctx.translate(-w / 2, 0);
  shape(ctx, rrect(0, 0, w, h, 24), { fill: PAL.white, line: 3.5, seed: 640 + (o.seed || 0), grain: 0.1 });
  shape(ctx, ellipse(52, 52, 28, 28, 20), { fill: o.av || PAL.teal, line: 3, seed: 650 + (o.seed || 0), grain: 0.2 });
  if (o.avDraw) o.avDraw(52, 52);
  text(ctx, who, 96, 48, { font: '700 30px Jost', fill: PAL.ink });
  text(ctx, handle, 96, 80, { font: '500 24px Jost', fill: PAL.inkSoft });
  f.lines.forEach((l, i) => text(ctx, l, 36, 120 + f.px * 0.9 + i * f.px * 1.2, { font: f.font, fill: PAL.ink }));
  ctx.restore();
  return h;
}
function phoneTeen(ctx, who, x, y, s, t, o = {}) {
  const pose = { x, y, s, view: 'front', look2: CAST[who], face: o.face || 'focus', blink: blinkAt(t, o.ph || 0), talk: o.talk || 0, shadow: false, look: o.look || [0, 5] };
  pose.armF = ik(pose, 'F', [36, -290], 1); pose.handF = 'grip';
  pose.armB = ik(pose, 'B', [-30, -284], -1); pose.handB = 'grip';
  drawOwner(ctx, pose, t);
  const P = toScreen(pose, [4, -312]);
  smartphone(ctx, P[0], P[1], 62 * s, 112 * s, 0.05, {});
  const J = armJoints(pose, 'F'); const hp = toScreen(pose, J.ha); drawHand(ctx, hp[0], hp[1], J.a2, 'grip', -1, s);
  // thumb taps on twos while typing
  if (o.typing && Math.floor(t * 12) % 3 === 0) sparkle(ctx, P[0] + 6 * s, P[1] - 30 * s, 10 * s, { fill: PAL.white });
  return pose;
}
const NUGAV = (x, y) => nugget(_ctx, x, y + 2, 0.55, 9);
let _ctx;
function S1(ctx, t) {   // hook
  ground(ctx, PAL.pink, PAL.pinkD, 1500);
  rays(ctx, 540, 900, 30, 1000, PAL.white, { alpha: 0.22, rot: t * 0.05 });
  title(ctx, ['A teenager asked', 'for free nuggets.'], 330, seg(t, 0, 1), PAL.mustard);
  phoneTeen(ctx, 'teen', 540, 1800, 1.75, t, { typing: t < 2.8, face: t > 3.0 ? 'happy' : 'focus' });
  plane(ctx, rect(0, 1500, W, H - 1500), PAL.plum, { off: [0, 0], grain: 0.3 });
  medallion(ctx, 820, 640, 105, '#1', seg(t, 3.05, 3.35), { sub: 'RETWEETED', burst: PAL.mustard });
}
function S2(ctx, t) {   // the thread
  ground(ctx, PAL.blueL, null);
  tweet(ctx, 90, 300, 830, 'A teenager', 'April 2017', 'Yo @Wendys how many retweets for a year of free chicken nuggets?', seg(t, 6.0, 6.3), { seed: 1 });
  tweet(ctx, 170, 600, 750, "Wendy's", '@Wendys', '18 million.', seg(t, 10.4, 10.65), { seed: 2, av: PAL.coral, bold: true, px: 60, avDraw: NUGAV });
  tweet(ctx, 90, 880, 560, 'A teenager', 'reply', 'Consider it done.', seg(t, 11.68, 11.93), { seed: 3, bold: true, px: 56 });
  phoneTeen(ctx, 'teen', 800, 1700, 1.35, t, { typing: t > 11.2 && t < 12.6, face: t > 10.5 && t < 11.6 ? 'wow' : 'focus', talk: talkOf(t, 'teen') });
  plane(ctx, rect(0, 1440, W, H - 1440), PAL.blueD, { off: [0, 0], grain: 0.3 });
}
function S3(ctx, t) {   // the record
  ground(ctx, PAL.mustardL, null);
  title(ctx, ['Most retweeted', 'tweet ever'], 330, seg(t, 13.1, 14), PAL.coral, 70);
  const bars = [['Oscars selfie, 2014', 3.43, PAL.blue, '3.43M'], ['Nugget tweet, 2017', 3.47, PAL.coral, '3.47M']];
  bars.forEach(([lab, v, col, val], i) => {
    const y = 680 + i * 250, u = eo(seg(t, 13.6 + i * 0.5, 16.2 + i * 0.4)) * v / 3.6;
    text(ctx, lab, 90, y - 24, { font: '600 40px Jost', fill: PAL.ink });
    shape(ctx, rect(90, y, Math.max(8, 760 * u), 110), { fill: col, line: 4, seed: 700 + i, grain: 0.3 });
    if (u > 0.05) text(ctx, val, 90 + 760 * u - 20, y + 74, { font: '52px Slab', fill: PAL.white, align: 'right' });
  });
  icon(ctx, 'spark', 860, 740, 70, { main: PAL.blue });
  medallion(ctx, 760, 1190, 110, 'RECORD', seg(t, 17.0, 17.3), { sub: 'MAY 9, 2017', burst: PAL.coralL });
}
function S4(ctx, t) {   // nuggets anyway
  ground(ctx, PAL.avocadoL, PAL.avocado, 1360);
  const up = Math.floor(twos(t) * 3) % 2;
  const pose = { x: 380, y: 1760, s: 1.5, view: 'front', look2: CAST.teen, face: 'happy', blink: 0, shadow: false, armF: { a1: -1.1 - up * 0.15, a2: -1.4 }, armB: { a1: -2.0 + up * 0.15, a2: -1.7 }, handF: 'open', handB: 'open' };
  drawOwner(ctx, pose, t);
  plane(ctx, rect(0, 1380, W, H - 1380), PAL.avocadoD, { off: [0, 0], grain: 0.3 });
  const bu = back(seg(t, 21.2, 21.5)); if (bu > 0) nugBox(ctx, 740, 1180, 1.6 * bu);
  tag(ctx, 640, 420, 'A year of nuggets', seg(t, 21.6, 21.85), { star: PAL.coral });
  medallion(ctx, 780, 690, 120, '$100K', seg(t, 23.9, 24.2), { sub: 'TO ADOPTION', burst: PAL.mustard });
  for (let i = 0; i < 5; i++) sparkle(ctx, 140 + i * 170, 300 + (i % 2) * 80, 20, { fill: PAL.white });
}
function S5(ctx, t) {   // your turn
  ground(ctx, PAL.blueL, null);
  const pose = { x: 470, y: 1720, s: 1.6, view: 'front', look2: CAST.tomas, face: t > 28.4 ? 'wow' : 'neutral', blink: blinkAt(t, 0.5), shadow: false, look: [0, 5] };
  pose.armF = ik(pose, 'F', [36, -290], 1); pose.handF = 'grip'; pose.armB = ik(pose, 'B', [-30, -284], -1); pose.handB = 'grip';
  drawOwner(ctx, pose, t);
  const P = toScreen(pose, [4, -312]); smartphone(ctx, P[0], P[1], 62 * 1.6, 112 * 1.6, 0.05, {});
  const J = armJoints(pose, 'F'); const hp = toScreen(pose, J.ha); drawHand(ctx, hp[0], hp[1], J.a2, 'grip', -1, 1.6);
  plane(ctx, rect(0, 1240, W, H - 1240), PAL.kraft, { off: [0, 0], grain: 0.35 });
  shape(ctx, rect(-20, 1226, W + 40, 32), { fill: PAL.kraftL, line: 4, seed: 800, grain: 0.3 });
  callout(ctx, 330, 560, 170, PAL.white, c => {
    text(c, 'Messages', -110, -80, { font: '700 34px Jost', fill: PAL.ink });
    [0, 1, 2].forEach(i => { shape(c, rrect(-130, -50 + i * 62, 260, 48, 14), { fill: PAL.paper, line: 2.4, seed: 810 + i, grain: 0, off: [0, 0] }); text(c, ['Price?', 'Open today?', 'Hello??'][i], -112, -16 + i * 62, { font: '500 26px Jost', fill: PAL.ink }); });
  }, seg(t, 26.9, 27.2));
  medallion(ctx, 790, 520, 95, '12', seg(t, 27.6, 27.9), { sub: 'UNREAD', burst: PAL.coralL });
  icon(ctx, 'clock', 790, 830, 110, { main: PAL.mustard });
}
function S6(ctx, t) {   // CTA, held still
  ground(ctx, PAL.mustardL, PAL.mustard, 1380);
  rays(ctx, 540, 620, 30, 1100, PAL.white, { alpha: 0.28 });
  const card = eo(seg(t, 30.95, 31.3)), u = seg(t, 31.2, 31.55);
  ctx.save(); ctx.translate(0, (1 - card) * 60); ctx.globalAlpha = card;
  shape(ctx, rrect(110, 300, 800, 560, 30), { fill: PAL.white, line: 4.5, seed: 700, grain: 0.15 });
  text(ctx, 'DM us the word', 510, 440, { font: '700 72px Oleo', fill: PAL.ink, plate: PAL.mustard, align: 'center' });
  ctx.save(); ctx.translate(510, 620); const k = back(u, 2.4); ctx.scale(k, k);
  text(ctx, 'REPLY', 0, 60, { font: '170px Slab', fill: PAL.ink, plate: PAL.coral, align: 'center' }); ctx.restore();
  text(ctx, '@moodbod.agency', 510, 800, { font: '600 40px Jost', fill: PAL.inkSoft, align: 'center', track: 2 });
  ctx.restore();
  const pose = { x: 300, y: 1620, s: 1.05, view: 'front', look2: CAST.teen, face: 'happy', talk: talkOf(t, 'narrator'), blink: blinkAt(t, 0.7), shadow: false };
  pose.armF = ik(pose, 'F', [150, -560], -1); pose.handF = 'point'; pose.armB = { a1: 1.86, a2: 1.6 };
  drawOwner(ctx, pose, t);
  plane(ctx, rect(0, 1440, W, H - 1440), PAL.mustardD, { off: [0, 0], grain: 0.3 });
  sparkle(ctx, 860, 340, 30, { fill: PAL.coral }); sparkle(ctx, 150, 900, 24, { fill: PAL.teal });
}
const SCENES = [S1, S2, S3, S4, S5, S6];

export function renderFilm(ctx, t, Q) {
  setClock(t); _ctx = ctx;
  let k = 0; for (let i = 0; i < SC.length; i++) if (t >= SC[i]) k = i;
  SCENES[k](ctx, t);
  // colour-block wipe from the bottom for the first 0.32 s of a new scene (k>0): draw the previous scene underneath
  const wu = seg(t, SC[k], SC[k] + 0.32);
  if (k > 0 && wu < 1) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H * (1 - eo(wu))); ctx.clip(); SCENES[k - 1](ctx, t); ctx.restore();
    ink(ctx, [[0, H * (1 - eo(wu))], [W, H * (1 - eo(wu))]], 5, { seed: 9, taper: false });
  }
  if (!Q || Q.get('nosubs') !== '1') captions(ctx, t);
  // print grain only: no vignette
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.22; ctx.fillStyle = pat(ctx, 'pf'); ctx.fillRect(0, 0, W, H); ctx.restore();
  if (Q && Q.get('safe') === '1') { ctx.save(); ctx.fillStyle = 'rgba(255,0,0,.22)'; ctx.fillRect(0, 0, W, 250); ctx.fillRect(0, 1500, W, 420); ctx.fillRect(0, 0, 65, H); ctx.fillRect(940, 960, 140, 960); ctx.restore(); }
}
