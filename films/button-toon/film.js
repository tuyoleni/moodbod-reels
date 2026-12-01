// "The Robot Called the Salon" — Mid-century Cartoon reel, 1080x1920.
// Safe area: x 65..940, y 250..1500. Captions sit above y=1480.
import { PAL, setClock, shape, ink, plane, ellipse, spline, rrect, rect, text, fit, star, sparkle, rays, starPts, pat, TAU, reg } from './engine/toon.js';
import { drawOwner, drawHand, armJoints, toScreen } from './engine/chars.js';
import { icon } from './engine/icons.js';

const W = 1080, H = 1920;
let LINES, TALK;
export function setup(l, t) { LINES = l; TALK = t; }
export function DUR() { return LINES.total + 2.0; }

// ---------- timing helpers
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 3);
const back = (x, s = 2.2) => { x = clamp(x); return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const twos = t => Math.floor(t * 12) / 12;                       // poses on twos
const SC = [0, 3.5, 9.81, 13.9, 22.11, 29.23, 33.78];             // scene starts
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

// ===================== "The $300 Million Button" — bespoke world: the shop's own web page =====================
// Palette for this film: plum / lime / sand on off-white. The product here is THE BUTTON (plum -> lime).
const LIME = '#C8DC52', LIMED = '#9DB032', SAND = '#E7CFA6', SANDD = '#CDB07E', OFF = '#F7F1E4', PLUM = PAL.plum, PLUMD = '#4E3150', PLUML = '#B58FB0';
CAST.kofi = { skin: '#7A4B30', skinD: '#5E3824', hair: '#1A1311', hairStyle: 'short', top: PAL.blue, topD: PAL.blueD, band: PAL.blueD, collar: OFF, cheek: '#93583E', legs: '#3B3A44', legsD: '#2A2930' };
CAST.lina = { skin: '#E0B08A', skinD: '#C48E68', hair: '#7A3A24', hairStyle: 'bob', top: LIME, topD: LIMED, band: PLUM, cheek: '#E99A80', legs: PLUM, legsD: PLUMD };
CAST.s1 = { skin: '#F2C7A0', hair: '#3A2621', hairStyle: 'bob', top: PAL.coral, topD: PAL.coralD, band: PAL.mustard };
CAST.s2 = { skin: '#5E3B26', hair: '#171111', hairStyle: 'afro', top: PAL.mustard, topD: PAL.mustardD, band: PAL.mustardD, cheek: '#7A4A34' };
CAST.s3 = { skin: '#C98E62', hair: '#2A1C17', hairStyle: 'short', top: PAL.teal, topD: PAL.tealD, band: PAL.tealD, collar: OFF };

// narration chunks, timed by characters inside each voice line
const CHUNK = s => s.replace('three hundred million dollars', '$300 million').replace('A hundred and sixty thousand', '160,000').replace('forty five percent', '45%').replace('Fifteen million', '$15 million').replace('register button', 'Register button').replace('became continue', 'became Continue').replace('the word button', 'the word BUTTON');
function chunks() {
  const out = [];
  for (const l of allLines()) {
    if (l.who !== 'narrator') continue;
    const parts = CHUNK(l.text).split(/(?<=[.,:?])\s+/).map(p => p.trim()).filter(Boolean);
    const merged = []; for (const p of parts) { if (merged.length && (merged[merged.length - 1].length < 14 || p.length < 10)) merged[merged.length - 1] += ' ' + p; else merged.push(p); }
    const tot = merged.reduce((a, p) => a + p.length, 0); let t0 = l.start;
    merged.forEach(p => { const d = l.dur * p.length / tot; out.push({ t0, t1: t0 + d, text: p.replace(/,$/, '') }); t0 += d; });
  }
  return out;
}
let CH = null;
// the page: browser chrome at the very top (decor), a narration toast under it
function page(ctx, t, bg = OFF) {
  plane(ctx, rect(0, 0, W, H), bg, { off: [0, 0], grain: 0.18 });
  shape(ctx, rect(-10, -10, W + 20, 230), { fill: SAND, line: 4, seed: 900, grain: 0.25 });
  [[70, PAL.coral], [118, PAL.mustard], [166, LIME]].forEach(([x, c], i) => shape(ctx, ellipse(x, 120, 16, 16, 14), { fill: c, line: 3, seed: 901 + i, grain: 0 }));
  shape(ctx, rrect(220, 92, 700, 58, 29), { fill: OFF, line: 3, seed: 905, grain: 0.1 });
  text(ctx, 'bigshop.example/checkout', 260, 131, { font: '500 28px Jost', fill: PAL.inkSoft });
  ink(ctx, [[0, 220], [W, 220]], 4, { seed: 906, breaks: 0.25, taper: false });
}
function toast(ctx, t) {
  CH = CH || chunks();
  const c = CH.find(c => t >= c.t0 - 0.05 && t < c.t1 + 0.12) || (t > CH[CH.length - 1].t0 ? CH[CH.length - 1] : null);
  if (!c) return;
  const u = back(seg(t, c.t0 - 0.05, c.t0 + 0.2), 1.6);
  const f = fit(ctx, c.text, '600 {px}px Jost', 54, 760, 2, 40);
  const h = f.lines.length * f.px * 1.18 + 44;
  ctx.save(); ctx.translate(540, 262); ctx.scale(1, u); ctx.translate(-540, 0);
  shape(ctx, rrect(80, 0, 840, h, 22), { fill: PLUM, line: 3.5, seed: 910, grain: 0.2 });
  f.lines.forEach((s, i) => text(ctx, s, 540, 22 + f.px * 0.9 + i * f.px * 1.18, { font: f.font, fill: OFF, align: 'center' }));
  ctx.restore();
}
function bigButton(ctx, x, y, w, h, label, col, press = 0, o = {}) {
  const d = press * 10;
  shape(ctx, rrect(x - w / 2 + 6, y - h / 2 + 14, w, h, h / 2), { fill: o.shadow || PAL.ink, line: 0, seed: 920, grain: 0, off: [0, 0] });
  shape(ctx, rrect(x - w / 2, y - h / 2 + d, w, h, h / 2), { fill: col, line: 4.5, seed: 921, grain: 0.25 });
  const f = fit(ctx, label, '{px}px Slab', o.px || h * 0.5, w - 60, 1);
  text(ctx, label, x, y + d + f.px * 0.36, { font: f.font, fill: o.ink || OFF, plate: o.plate, align: 'center' });
}
function field(ctx, x, y, w, label, val, seed) {
  text(ctx, label, x, y - 14, { font: '600 30px Jost', fill: PAL.inkSoft });
  shape(ctx, rrect(x, y, w, 74, 14), { fill: OFF, line: 3, seed, grain: 0 });
  if (val) text(ctx, val, x + 22, y + 48, { font: '500 32px Jost', fill: PAL.inkSoft });
}
function loginForm(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, rrect(-330, -330, 660, 700, 30), { fill: PAL.white, line: 4.5, seed: 930, grain: 0.15 });
  text(ctx, 'Sign in to checkout', 0, -250, { font: '46px Slab', fill: PAL.ink, plate: SAND, align: 'center' });
  field(ctx, -270, -170, 540, 'Email address', '', 931);
  field(ctx, -270, -30, 540, 'Password', o.pw ? '••••••' : '', 932);
  bigButton(ctx, -140, 150, 240, 96, 'Login', PLUML, 0, { ink: PAL.ink });
  if (!o.erase) bigButton(ctx, 140, 150, 240, 96, 'Register', PLUM, 0);
  else o.erase(140, 150);
  text(ctx, 'Forgot password?', 0, 280, { font: '600 30px Jost', fill: PAL.coralD, align: 'center' });
  ink(ctx, [[-120, 290], [120, 290]], 2.4, { seed: 933, color: PAL.coralD, taper: false });
  ctx.restore();
}
function laptop(ctx, x, y, s) {   // seen from behind, on a desk
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, spline([[-170, 0], [-150, -220], [150, -220], [170, 0]], true, 3), { fill: PAL.chrome, line: 4.5, seed: 940, grain: 0.25, shade: [{ pts: [[60, -230], [180, -230], [180, 10], [70, 10]], color: PAL.chromeD, alpha: 0.5 }] });
  shape(ctx, ellipse(0, -110, 26, 26, 18), { fill: LIME, line: 3, seed: 941, grain: 0 });
  shape(ctx, rect(-200, 0, 400, 18), { fill: PAL.chromeD, line: 3.5, seed: 942, grain: 0 });
  ctx.restore();
}
function envelope(ctx, x, y, s, rot, seed) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  shape(ctx, rrect(-50, -32, 100, 64, 6), { fill: PAL.white, line: 3.2, seed, grain: 0.1 });
  ink(ctx, [[-48, -30], [0, 6], [48, -30]], 3, { seed: seed + 1, taper: false });
  ctx.restore();
}
function pencil(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  shape(ctx, [[0, 0], [26, -12], [26, 12]], { fill: SAND, line: 3, seed: 950, grain: 0 });
  shape(ctx, [[0, 0], [9, -4], [9, 4]], { fill: PAL.ink, line: 0, seed: 951, grain: 0, off: [0, 0] });
  shape(ctx, rect(26, -12, 190, 24), { fill: PAL.mustard, line: 3.5, seed: 952, grain: 0.2 });
  shape(ctx, rect(216, -12, 20, 24), { fill: PAL.chrome, line: 3, seed: 953, grain: 0 });
  shape(ctx, rrect(236, -12, 30, 24, 8), { fill: PAL.pink, line: 3, seed: 954, grain: 0 });
  ctx.restore();
}
function coin(ctx, x, y, s, seed) {
  shape(ctx, ellipse(x, y, 40 * s, 14 * s, 20), { fill: PAL.mustard, line: 3, seed, grain: 0.2, shade: [{ pts: ellipse(x, y + 6 * s, 40 * s, 10 * s, 16), color: PAL.mustardD, alpha: 0.7 }] });
}
function bubble(ctx, x, y, w, str, u, tail) {
  if (u <= 0) return; const k = back(u);
  const f = fit(ctx, str, '600 {px}px Jost', 48, w - 70, 4, 36); const h = f.lines.length * f.px * 1.2 + 56;
  ctx.save(); ctx.translate(x + w / 2, y + h); ctx.scale(k, k); ctx.translate(-w / 2, -h);
  const P = [...rrect(0, 0, w, h, 34)];
  shape(ctx, P, { fill: PAL.white, line: 4.5, seed: 960, grain: 0.1 });
  shape(ctx, [[tail[0] - x - 40, h - 4], [tail[0] - x + 10, h - 4], [tail[0] - x - 30 + (tail[1] - y - h) * 0.2, tail[1] - y]], { fill: PAL.white, line: 4.5, seed: 961, grain: 0 });
  plane(ctx, rect(tail[0] - x - 37, h - 8, 44, 8), PAL.white, { off: [0, 0], grain: 0 });
  f.lines.forEach((s, i) => text(ctx, s, 36, 28 + f.px * 0.9 + i * f.px * 1.2, { font: f.font, fill: PAL.ink }));
  ctx.restore();
}
function person(ctx, who, x, y, s, t, o = {}) {
  const pose = { x, y, s, view: o.view || 'front', dir: o.dir || 1, look2: CAST[who], face: o.face || 'neutral', blink: blinkAt(t, o.ph || 0), talk: o.talk || 0, shadow: o.shadow ?? false, look: o.look, armF: o.armF, armB: o.armB, handF: o.handF, handB: o.handB };
  if (o.ikF) pose.armF = ik(pose, 'F', o.ikF, o.bendF ?? 1);
  if (o.ikB) pose.armB = ik(pose, 'B', o.ikB, o.bendB ?? -1);
  drawOwner(ctx, pose, t); return pose;
}

// ---------------- scenes
function S1(ctx, t) {   // hook: the button flips and money pours
  page(ctx, t);
  const flip = seg(t, 1.55, 1.75), press = t > 1.35 && t < 1.75 ? 1 : 0;
  const onC = flip > 0.5;
  bigButton(ctx, 540, 900, 640, 190, onC ? 'Continue' : 'Register', onC ? LIME : PLUM, press, { ink: onC ? PAL.ink : OFF, plate: onC ? PLUML : null, px: 96 });
  const hy = 1110 - (t < 1.35 ? eo(seg(t, 0.5, 1.35)) * 120 : t < 1.75 ? 120 : 120 - eo(seg(t, 1.75, 2.2)) * 120);
  drawHand(ctx, 640, hy, -1.7, 'point', 1, 3.2, CAST.kofi.skin);
  for (let i = 0; i < 14; i++) { const st = 1.8 + i * 0.09; const u = seg(t, st, st + 1.2); if (u <= 0) continue;
    const a = -Math.PI / 2 + (i % 7 - 3) * 0.33; coin(ctx, 540 + Math.cos(a) * 520 * eo(u), 860 + Math.sin(a) * 420 * eo(u) + 600 * u * u, 1.1, 970 + i); }
  const n = Math.round(300 * eo(seg(t, 1.8, 3.2)));
  if (t > 1.8) text(ctx, `+$${n},000,000`, 540, 1240, { font: '96px Slab', fill: PAL.ink, plate: LIME, align: 'center' });
}
function S2(ctx, t) {   // the store, the cart, checkout -> login wall
  page(ctx, t);
  const formU = eo(seg(t, 7.9, 8.4));
  // product grid (cart) slides up as the form arrives
  ctx.save(); ctx.globalAlpha = 1 - formU * 0.85;
  text(ctx, 'Your cart (3)', 110, 560, { font: '52px Slab', fill: PAL.ink, plate: SAND });
  [['cup', PAL.coral], ['bulb', PAL.mustard], ['leaf', PAL.teal]].forEach(([ic, c], i) => {
    const y = 610 + i * 130; shape(ctx, rrect(100, y, 520, 110, 18), { fill: PAL.white, line: 3.5, seed: 980 + i, grain: 0.1 });
    icon(ctx, ic, 170, y + 55, 70, { main: c }); text(ctx, ['Mug', 'Lamp', 'Plant'][i], 240, y + 68, { font: '600 38px Jost', fill: PAL.ink });
    text(ctx, ['$12', '$40', '$18'][i], 590, y + 68, { font: '600 38px Jost', fill: PAL.inkSoft, align: 'right' }); });
  bigButton(ctx, 360, 1060, 520, 120, 'Checkout', PAL.coral, t > 6.3 && t < 6.6 ? 1 : 0, { px: 60 });
  ctx.restore();
  if (formU > 0) { ctx.save(); ctx.globalAlpha = formU; loginForm(ctx, 540, 820 + (1 - formU) * 200, 1.15, t); ctx.restore(); }
  // the shopper at his laptop, lower right, held body, hand clicks on the beat
  const click = t > 6.15 && t < 6.5;
  person(ctx, 'kofi', 820, 1900, 1.25, t, { face: formU > 0.5 ? 'wow' : 'focus', look: [-4, 6], ikF: [10, click ? -250 : -270], ikB: [-60, -262], handF: 'point', handB: 'flat', ph: 0.3 });
  plane(ctx, rect(560, 1510, 540, 420), SANDD, { off: [0, 0], grain: 0.3 });
  shape(ctx, rect(540, 1500, 560, 26), { fill: SAND, line: 4, seed: 990, grain: 0.2 });
  laptop(ctx, 820, 1500, 0.6);
}
function S3(ctx, t) {   // "I just want to buy something."
  page(ctx, t, SAND);
  ctx.save(); ctx.globalAlpha = 0.35; loginForm(ctx, 540, 1000, 0.95, t); ctx.restore();
  const tk = talkOf(t, 'shopper');
  const shrug = Math.floor(twos(t) * 2) % 2;
  person(ctx, 'kofi', 540, 1900, 1.85, t, { face: 'focus', talk: tk, armF: { a1: 0.9, a2: -0.4 - shrug * 0.15 }, armB: { a1: 2.25, a2: -2.75 + shrug * 0.15 }, handF: 'open', handB: 'open', ph: 0.9 });
  bubble(ctx, 90, 300, 820, "I'm not here to enter into a relationship. I just want to buy something.", seg(t, 9.75, 10.05), [430, 760]);
}
function S4(ctx, t) {   // forgotten passwords -> 3 in 4 never buy
  page(ctx, t);
  const u1 = seg(t, 14.0, 19.3);
  // envelopes stream from the form's "Forgot password?" link
  if (t < 19.4) {
    loginForm(ctx, 540, 700, 0.8, t, { pw: true });
    for (let i = 0; i < 26; i++) { const st = 14.2 + i * 0.19, u = seg(t, st, st + 1.6); if (u <= 0 || u >= 1) continue;
      envelope(ctx, 540 + Math.sin(i * 2.1) * 360 * u, 930 + 520 * u, 0.9 + 0.3 * u, Math.sin(i) * 0.5 + u, 1000 + i * 2); }
    const n = Math.round(160000 * eo(seg(t, 16.4, 18.6)));
    if (t > 16.3) { shape(ctx, rrect(170, 1160, 740, 160, 26), { fill: PAL.white, line: 4, seed: 1060, grain: 0.1 });
      text(ctx, n.toLocaleString('en-US'), 540, 1262, { font: '92px Slab', fill: PAL.ink, plate: PAL.coralL, align: 'center' });
      text(ctx, 'RESET REQUESTS A DAY', 540, 1304, { font: '600 26px Jost', fill: PAL.inkSoft, align: 'center', track: 4 }); }
  } else {
    // four shoppers; three turn away and leave
    const who = ['s1', 's2', 's3', 'kofi'];
    who.forEach((w, i) => {
      const leave = i < 3, u = leave ? eo(seg(t, 19.6 + i * 0.25, 21.0 + i * 0.25)) : 0;
      ctx.save(); ctx.globalAlpha = 1 - u * 0.75;
      person(ctx, w, 180 + i * 240 - u * 60, 1330 + Math.sin(twos(t) * 9 + i) * 4 * (u > 0 && u < 1), 0.95, t, { view: leave && u > 0 ? 'q' : 'front', dir: -1, face: leave ? 'neutral' : 'happy', ph: i, shadow: true });
      ctx.restore();
      if (!leave) { const c = back(seg(t, 20.4, 20.7)); if (c > 0) { ctx.save(); ctx.translate(180 + i * 240, 700); ctx.scale(c, c); icon(ctx, 'check', 0, 0, 110, { main: LIME }); ctx.restore(); } }
    });
    ink(ctx, [[60, 1335], [1020, 1335]], 3.5, { seed: 1070, breaks: 0.3, taper: false });
    text(ctx, '3 in 4', 330, 640, { font: '150px Slab', fill: PAL.ink, plate: PAL.coralL, align: 'center', alpha: seg(t, 19.4, 19.7) });
    text(ctx, 'never finished buying', 330, 700, { font: '600 36px Jost', fill: PAL.inkSoft, align: 'center', alpha: seg(t, 19.5, 19.8) });
  }
}
function S5(ctx, t) {   // the designer rewrites the button
  page(ctx, t);
  const er = seg(t, 23.2, 24.4), wr = seg(t, 24.6, 25.9), note = seg(t, 26.1, 26.5);
  // big version of the form's button row
  shape(ctx, rrect(110, 740, 860, 400, 30), { fill: PAL.white, line: 4.5, seed: 1100, grain: 0.15 });
  bigButton(ctx, 300, 1010, 300, 120, 'Login', PLUML, 0, { ink: PAL.ink, px: 56 });
  const bx = 720, by = 1010;
  if (er < 1) { ctx.save(); ctx.beginPath(); ctx.rect(bx - 200 + 400 * er, by - 80, 420, 200); ctx.clip(); bigButton(ctx, bx, by, 330, 120, 'Register', PLUM, 0, { px: 56 }); ctx.restore(); }
  if (wr > 0) { ctx.save(); ctx.beginPath(); ctx.rect(bx - 190, by - 80, 380 * wr, 200); ctx.clip(); bigButton(ctx, bx, by, 330, 120, 'Continue', LIME, 0, { ink: PAL.ink, plate: PLUML, px: 56 }); ctx.restore(); }
  if (note > 0) { ctx.save(); ctx.globalAlpha = note;
    text(ctx, "You don't need an account", 540, 820, { font: '600 44px Jost', fill: PAL.ink, align: 'center' });
    text(ctx, 'to make purchases on our site.', 540, 878, { font: '600 44px Jost', fill: PAL.ink, align: 'center' });
    ink(ctx, [[180, 903], [900, 903]], 5, { seed: 1101, color: LIME, upto: note, taper: false }); ctx.restore(); }
  // the designer: pencil hand follows the eraser / writing stroke
  const tipX = er < 1 && t < 24.5 ? bx - 160 + 320 * er + Math.sin(twos(t) * 30) * 20 : bx - 160 + 320 * wr, tipY = by + 10 + Math.sin(twos(t) * 24) * 10;
  const pose = { x: 560, y: 1940, s: 1.45, view: 'front', look2: CAST.lina, face: note > 0 ? 'happy' : 'focus', blink: blinkAt(t, 0.2), shadow: false, look: [6, -4] };
  const tgt = [(tipX - 60 - pose.x) / pose.s, (tipY + 120 - pose.y) / pose.s];
  pose.armF = ik(pose, 'F', tgt, 1); pose.handF = 'grip'; pose.armB = { a1: 1.9, a2: 1.6 }; pose.handB = 'open';
  drawOwner(ctx, pose, t);
  const J = armJoints(pose, 'F'), hp = toScreen(pose, J.ha);
  { const a = Math.atan2(tipY - hp[1], tipX - hp[0]); pencil(ctx, hp[0] + Math.cos(a) * 120, hp[1] + Math.sin(a) * 120, 1.0, a + Math.PI); }
  drawHand(ctx, hp[0], hp[1], J.a2, 'grip', -1, pose.s, CAST.lina.skin);
}
function S6(ctx, t) {   // the result
  page(ctx, t);
  text(ctx, '+45%', 540, 640, { font: '220px Slab', fill: PAL.ink, plate: LIME, align: 'center', alpha: seg(t, 29.3, 29.6) });
  text(ctx, 'MORE CUSTOMERS BUYING', 540, 720, { font: '600 34px Jost', fill: PAL.inkSoft, align: 'center', track: 5, alpha: seg(t, 29.4, 29.7) });
  // coin stack grows on the beat of "$15 million"
  const st = Math.floor(12 * eo(seg(t, 31.2, 32.6)));
  for (let i = 0; i < st; i++) coin(ctx, 830, 1280 - i * 22, 1.3, 1200 + i);
  if (st > 0) text(ctx, '$15M', 830, 930, { font: '64px Slab', fill: PAL.ink, plate: PAL.mustardL, align: 'center', alpha: seg(t, 32.4, 32.7) });
  if (st > 0) text(ctx, 'IN MONTH ONE', 830, 968, { font: '600 26px Jost', fill: PAL.inkSoft, align: 'center', track: 4, alpha: seg(t, 32.4, 32.7) });
  // shoppers walk through the Continue button, left to right
  bigButton(ctx, 330, 900, 360, 110, 'Continue', LIME, 0, { ink: PAL.ink, px: 52 });
  ['s1', 's2', 's3'].forEach((w, i) => { const x = 140 + ((t - 29.2) * 110 + i * 170) % 520; person(ctx, w, x, 1320 + (Math.floor(twos(t) * 6 + i) % 2) * 4, 0.62, t, { view: 'q', face: 'happy', ph: i, shadow: true }); });
  ink(ctx, [[60, 1325], [1020, 1325]], 3.5, { seed: 1210, breaks: 0.3, taper: false });
}
function S7(ctx, t) {   // CTA: the viewer's own button
  page(ctx, t, OFF);
  text(ctx, 'Is a button on your', 540, 560, { font: '64px Slab', fill: PAL.ink, plate: SAND, align: 'center', alpha: seg(t, 33.8, 34.1) });
  text(ctx, 'site in the way?', 540, 640, { font: '64px Slab', fill: PAL.ink, plate: SAND, align: 'center', alpha: seg(t, 33.9, 34.2) });
  const u = back(seg(t, 35.3, 35.6), 2.2);
  if (u > 0) { ctx.save(); ctx.translate(540, 900); ctx.scale(u, u); bigButton(ctx, 0, 0, 760, 200, 'DM us: BUTTON', LIME, t > 36.2 && t < 36.45 ? 1 : 0, { ink: PAL.ink, plate: PLUML, px: 84 }); ctx.restore(); }
  text(ctx, '@moodbod.agency', 540, 1070, { font: '600 40px Jost', fill: PAL.inkSoft, align: 'center', track: 2, alpha: seg(t, 35.6, 35.9) });
  const hy = 1180 - (t > 35.9 && t < 36.45 ? eo(seg(t, 35.9, 36.2)) * 150 : 0);
  person(ctx, 'lina', 250, 1500, 0.9, t, { face: 'happy', talk: talkOf(t, 'narrator'), armF: { a1: -0.6, a2: -1.4 - Math.sin(twos(t) * 8) * 0.25 }, handF: 'open', ph: 0.6 });
}
const SCENES = [S1, S2, S3, S4, S5, S6, S7];

export function renderFilm(ctx, t, Q) {
  setClock(t);
  let k = 0; for (let i = 0; i < SC.length; i++) if (t >= SC[i]) k = i;
  SCENES[k](ctx, t);
  // transition for this film: a horizontal page-scroll wipe (the page scrolls up to the next section)
  const wu = seg(t, SC[k], SC[k] + 0.3);
  if (k > 0 && wu < 1) { const y = -H * eo(wu); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H + y); ctx.clip(); ctx.translate(0, y); SCENES[k - 1](ctx, t); ctx.restore(); }
  toast(ctx, t);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.22; ctx.fillStyle = pat(ctx, 'pf'); ctx.fillRect(0, 0, W, H); ctx.restore();
  if (Q && Q.get('safe') === '1') { ctx.save(); ctx.fillStyle = 'rgba(255,0,0,.22)'; ctx.fillRect(0, 0, W, 250); ctx.fillRect(0, 1500, W, 420); ctx.fillRect(0, 0, 65, H); ctx.fillRect(940, 960, 140, 960); ctx.restore(); }
}
