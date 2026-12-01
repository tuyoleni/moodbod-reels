// "The Robot Called the Salon" — Mid-century Cartoon reel, 1080x1920.
// Safe area: x 65..940, y 250..1500. Captions sit above y=1480.
import { PAL, setClock, shape, ink, plane, ellipse, spline, rrect, rect, text, fit, star, sparkle, rays, starPts, pat, TAU, reg } from './engine/toon.js';
import { drawOwner, drawHand, armJoints, toScreen } from './engine/chars.js';
import { icon } from './engine/icons.js';

const W = 1080, H = 1920;
let LINES, TALK;
export function setup(l, t) { LINES = l; TALK = t; }
export function DUR() { return LINES.total + 0.6; }

// ---------- timing helpers
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const back = (x, s = 2.2) => { x = clamp(x); return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const twos = t => Math.floor(t * 12) / 12;                       // poses on twos
const SC = [0, 3.77, 15.07, 17.96, 24.45, 34.0, 38.6];             // scene starts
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
const LABEL = { salon: 'SALON', robot: "GOOGLE'S AI", googlebot: "GOOGLE'S AI", owner: 'SHOP OWNER', rival: 'ANOTHER SHOP' };
const FIX = s => s.replace('twenty eighteen', '2018').replace('July twenty twenty five', 'July 2025').replace('thirty minutes', '30 minutes');
function captions(ctx, t) {
  const ls = allLines();
  let cur = null; for (const l of ls) if (t >= l.start - 0.05 && t <= l.start + l.dur + 0.35) cur = l;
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
function S1(ctx, t) {   // the ring
  ground(ctx, PAL.mustardL, PAL.mustard, 1240);
  rays(ctx, 540, 1000, 30, 900, PAL.white, { alpha: 0.25, rot: t * 0.05 });
  const ring = t < 3.6;
  deskPhone(ctx, 540, 1240, 2.1, { ring, t });
  if (ring && Math.floor(t * 6) % 2 === 0) [[-1, 1], [1, 1]].forEach(([d], i) => { for (let k = 0; k < 3; k++) ink(ctx, [[540 + d * (300 + k * 34), 820 - k * 30], [540 + d * (330 + k * 34), 780 - k * 36]], 6, { seed: 300 + k + i * 3, taper: false }); });
  title(ctx, ['A robot called', 'a hair salon.'], 330, seg(t, 0, 1));
  callout(ctx, 790, 640, 120, PAL.blueL, c => robot(c, 0, 50, 0.72, talkOf(t, 'robot'), t), seg(t, 1.9, 2.25), [640, 900]);
}
function S2(ctx, t) {   // the 2018 call, acted out
  ground(ctx, PAL.blueL, null);
  // wall panels like the real salon: rings
  for (let i = 0; i < 6; i++) { const cx = 150 + (i % 3) * 390, cy = 330 + Math.floor(i / 3) * 420; ink(ctx, ellipse(cx, cy, 120, 120, 40), 5, { closed: true, seed: 310 + i, color: PAL.blue, breaks: 0.2 }); ink(ctx, ellipse(cx, cy, 70, 70, 30), 4, { closed: true, seed: 320 + i, color: PAL.blue, breaks: 0.3 }); }
  const salonTalk = talkOf(t, 'salon');
  onPhone(ctx, 'ama', 420, 1720, 1.8, t, { talk: salonTalk, face: t > 12.3 ? 'wow' : 'neutral', ph: 0.4, nod: true, look: t > 12.3 ? [-4, -2] : [0, 0] });
  // desk
  plane(ctx, rect(0, 1230, W, H - 1230), PAL.kraft, { off: [0, 0], grain: 0.35 });
  shape(ctx, rect(-20, 1214, W + 40, 34), { fill: PAL.kraftL, line: 4, seed: 330, grain: 0.3 });
  deskPhone(ctx, 800, 1226, 0.8, { lifted: true });
  ink(ctx, spline([[545, 1010], [600, 1120], [640, 1180], [700, 1150], [760, 1190]], false, 10).map((p, i) => [p[0] + Math.sin(i * 1.3) * 6, p[1]]), 4, { seed: 331, taper: false });
  shape(ctx, rrect(110, 1170, 220, 54, 6), { fill: PAL.white, line: 3.5, seed: 332, grain: 0.1 });  // appointment book
  callout(ctx, 780, 560, 140, PAL.mustardL, c => robot(c, 0, 50, 0.85, talkOf(t, 'robot'), t), seg(t, 4.0, 4.35));
  medallion(ctx, 210, 560, 100, '2018', seg(t, 12.35, 12.65), { sub: 'GOOGLE I/O' });
}
function S3(ctx, t) {   // the crowd
  ground(ctx, PAL.pink, PAL.pinkD, 1250);
  rays(ctx, 540, 1250, 30, 1100, PAL.white, { alpha: 0.22, rot: -t * 0.04 });
  const ppl = [['c1', 190], ['c2', 410], ['c3', 630], ['c4', 840]];
  ppl.forEach(([c, x], i) => {
    const up = Math.floor(twos(t) * 4 + i) % 2;
    drawOwner(ctx, { x, y: 1560, s: 0.95, view: 'front', look2: CAST[c], face: 'happy', shadow: false, armF: { a1: -1.2 - up * 0.2, a2: -1.5 }, armB: { a1: -1.9 + up * 0.2, a2: -1.6 }, handF: 'open', handB: 'open', blink: 0 }, t);
  });
  plane(ctx, rect(0, 1290, W, H - 1290), PAL.plum, { off: [0, 0], grain: 0.3 });
  for (let i = 0; i < 7; i++) sparkle(ctx, 120 + i * 135, 420 + (i % 2) * 120, 22 + (i % 3) * 6, { fill: PAL.white });
  stamp(ctx, 540, 520, 'DECEPTION?', seg(t, 16.55, 17.0));
}
function S4(ctx, t) {   // 2025: it calls shops for you
  ground(ctx, PAL.tealL, null);
  const u = eo(seg(t, 18.0, 18.5));
  const rows = [['Hair salon', 'Got a quote', 19.6, PAL.avocado], ['Pet groomer', 'Calling…', 20.6, PAL.mustard], ['Auto shop', 'No answer', 21.6, PAL.coralL]];
  smartphone(ctx, 500, 880 + (1 - u) * 300, 440, 860, -0.04, { draw: (x0, y0, w) => {
    text(ctx, 'AI calling for you', x0 + 30, y0 + 70, { font: '600 34px Jost', fill: PAL.ink });
    rows.forEach(([n, st, at, col], i) => { const v = seg(t, at, at + 0.25); if (v <= 0) return; const y = y0 + 120 + i * 140;
      shape(ctx, rrect(x0 + 20, y, w - 40, 116, 16), { fill: PAL.paper, line: 2.6, seed: 400 + i, grain: 0, off: [0, 0] });
      icon(ctx, 'phone', x0 + 74, y + 58, 52, { main: PHONE });
      text(ctx, n, x0 + 120, y + 48, { font: '600 30px Jost', fill: PAL.ink });
      shape(ctx, rrect(x0 + 120, y + 64, 190, 36, 12), { fill: col, line: 0, seed: 410 + i, grain: 0, off: [0, 0] });
      text(ctx, st, x0 + 134, y + 92, { font: '500 24px Jost', fill: PAL.ink }); });
  } });
  drawHand(ctx, 262, 1130 + (1 - u) * 300, -0.15, 'grip', 1, 2.6, CAST.ama.skin);
  medallion(ctx, 790, 430, 105, '2025', seg(t, 18.3, 18.6), { sub: 'SINCE JULY', burst: PAL.coralL });
  tag(ctx, 640, 1340 - 200, 'Quotes in ~30 min', seg(t, 22.4, 22.7), { rot: -0.04 });
}
function S5(ctx, t) {   // the groomer who couldn't answer vs. the one who could
  const rivalU = seg(t, 31.55, 31.9);
  if (rivalU < 1) {
    ground(ctx, PAL.coralL, null);
    onPhone(ctx, 'tomas', 640, 1700, 1.45, t, { talk: talkOf(t, 'owner'), face: t > 29.6 ? 'wow' : 'focus', mobile: true, ph: 1.2, armB: ik({ view: 'front' }, 'B', [-120, -300], -1), handB: 'flat' });
    plane(ctx, rect(0, 1250, W, H - 1250), PAL.chromeD, { off: [0, 0], grain: 0.3 });
    shape(ctx, rect(-20, 1236, W + 40, 30), { fill: PAL.chrome, line: 4, seed: 500, grain: 0.2 });
    dog(ctx, 260, 1240, 1.15, t);
    callout(ctx, 250, 520, 135, PAL.mustardL, c => robot(c, 0, 50, 0.82, talkOf(t, 'googlebot'), t), seg(t, 24.5, 24.85));
    if (t > 29.75) stamp(ctx, 660, 470, 'NO PRICE', seg(t, 30.2, 30.6));
  }
  if (rivalU > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, H * (1 - eo(rivalU)), W, H); ctx.clip();
    ground(ctx, PAL.avocadoL, null);
    onPhone(ctx, 'nandi', 470, 1700, 1.45, t, { talk: talkOf(t, 'rival'), face: speaking(t, 'rival') ? 'neutral' : 'happy', mobile: true, ph: 2 });
    plane(ctx, rect(0, 1250, W, H - 1250), PAL.avocadoD, { off: [0, 0], grain: 0.3 });
    shape(ctx, rect(-20, 1236, W + 40, 30), { fill: PAL.avocado, line: 4, seed: 501, grain: 0.2 });
    tag(ctx, 640, 460, 'Sat 10:00', seg(t, 32.3, 32.55), { star: PAL.teal });
    tag(ctx, 640, 570, 'Price sent', seg(t, 33.0, 33.25), { star: PAL.teal });
    ctx.restore();
  }
}
function S6(ctx, t) {   // the one question
  ground(ctx, PAL.paper, PAL.paperD, 1250);
  callout(ctx, 290, 620, 170, PAL.blueL, c => robot(c, 0, 60, 1.0, 0, t), seg(t, 34.1, 34.4));
  callout(ctx, 790, 620, 170, PAL.mustardL, c => drawOwner(c, { x: 0, y: 470, s: 0.95, view: 'front', look2: CAST.ama, face: 'neutral', blink: blinkAt(t), shadow: false }, t), seg(t, 34.3, 34.6));
  text(ctx, '=', 540, 680, { font: '120px Slab', fill: PAL.ink, plate: PAL.coral, align: 'center', alpha: seg(t, 34.6, 34.8) });
  medallion(ctx, 300, 1040, 120, 'PRICE?', seg(t, 36.0, 36.3), { burst: PAL.coralL });
  medallion(ctx, 780, 1040, 120, 'WHEN?', seg(t, 37.0, 37.3), { burst: PAL.tealL, rot: 0.06 });
}
function S7(ctx, t) {   // CTA, held still
  ground(ctx, PAL.mustardL, PAL.mustard, 1380);
  rays(ctx, 540, 620, 30, 1100, PAL.white, { alpha: 0.28 });
  const u = seg(t, 41.35, 41.7);
  const card = eo(seg(t, 38.7, 39.1));
  ctx.save(); ctx.translate(0, (1 - card) * 60); ctx.globalAlpha = card;
  shape(ctx, rrect(110, 300, 800, 560, 30), { fill: PAL.white, line: 4.5, seed: 700, grain: 0.15 });
  if (u <= 0) {
    text(ctx, 'If a robot called', 510, 470, { font: '64px Slab', fill: PAL.ink, plate: PAL.coralL, align: 'center' });
    text(ctx, 'you today,', 510, 560, { font: '64px Slab', fill: PAL.ink, plate: PAL.coralL, align: 'center' });
    text(ctx, 'would it get', 510, 650, { font: '64px Slab', fill: PAL.ink, plate: PAL.coralL, align: 'center' });
    text(ctx, 'a price?', 510, 740, { font: '64px Slab', fill: PAL.ink, plate: PAL.coralL, align: 'center' });
  } else {
    text(ctx, 'DM us the word', 510, 440, { font: '700 72px Oleo', fill: PAL.ink, plate: PAL.mustard, align: 'center' });
    ctx.save(); ctx.translate(510, 620); const k = back(u, 2.4); ctx.scale(k, k);
    text(ctx, 'PRICE', 0, 60, { font: '170px Slab', fill: PAL.ink, plate: PAL.coral, align: 'center' }); ctx.restore();
    text(ctx, '@moodbod.agency', 510, 800, { font: '600 40px Jost', fill: PAL.inkSoft, align: 'center', track: 2 });
  }
  ctx.restore();
  const pose = { x: 300, y: 1620, s: 1.05, view: 'front', look2: CAST.ama, face: u > 0 ? 'happy' : 'neutral', talk: talkOf(t, 'narrator'), blink: blinkAt(t, 0.7), shadow: false };
  pose.armF = ik(pose, 'F', [150, -560], -1); pose.handF = 'point';
  pose.armB = { a1: 1.86, a2: 1.6 };
  drawOwner(ctx, pose, t);
  plane(ctx, rect(0, 1440, W, H - 1440), PAL.mustardD, { off: [0, 0], grain: 0.3 });
  sparkle(ctx, 860, 340, 30, { fill: PAL.coral }); sparkle(ctx, 150, 900, 24, { fill: PAL.teal });
}
const SCENES = [S1, S2, S3, S4, S5, S6, S7];

export function renderFilm(ctx, t, Q) {
  setClock(t);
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
