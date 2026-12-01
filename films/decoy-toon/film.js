// "The Robot Called the Salon" — Mid-century Cartoon reel, 1080x1920.
// Safe area: x 65..940, y 250..1500. Captions sit above y=1480.
import { PAL, setClock, shape, ink, plane, ellipse, spline, rrect, rect, text, fit, star, sparkle, rays, starPts, pat, TAU, reg, dashed } from './engine/toon.js';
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
const SC = [0, 6.52, 16.46, 22.0, 27.11, 32.98, 36.1];             // scene starts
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

// ===================== "The Decoy" — bespoke worlds: a juice bar, a magazine ad, 100 students =====================
// Palette: turquoise / mustard / navy on cream.
const TQ = '#3FA7A0', TQD = '#257A74', TQL = '#A9DCD5', MU = PAL.mustard, MUD = PAL.mustardD, MUL = PAL.mustardL, NAVY2 = '#2E3A5C', NAVY2D = '#1F2842', CREAM = '#F6EBD3', NEWS = '#EFE6D2';
CAST.barista = { skin: '#B07850', skinD: '#8E5E3C', hair: '#2A1C17', hairStyle: 'short', top: NAVY2, topD: NAVY2D, band: MU, collar: CREAM, cheek: '#C98468' };
CAST.ama2 = { skin: '#6B4330', skinD: '#53321F', hair: '#171111', hairStyle: 'afro', top: TQ, topD: TQD, band: TQD, cheek: '#8A5440', legs: NAVY2, legsD: NAVY2D };

// ---------- kinetic narration (no box): two-plate words in the lower safe band
const NFIX = s => s.replaceAll('a hundred and twenty five', '$125').replace('fifty nine dollars', '$59').replace('a hundred and twenty five', '$125').replace('A hundred students', '100 students').replace('Eighty four percent', '84%').replace('sixty eight percent', '68%').replace('yes or no', 'YES or NO');
let NCH = null;
function nchunks() {
  const out = [];
  for (const l of allLines()) {
    if (l.who !== 'narrator') continue;
    const parts = NFIX(l.text).split(/(?<=[.,?])\s+/).filter(Boolean);
    const m = []; for (const p of parts) { if (m.length && (m[m.length - 1].length < 16 || p.length < 12)) m[m.length - 1] += ' ' + p; else m.push(p); }
    const tot = m.reduce((a, p) => a + p.length, 0); let t0 = l.start;
    m.forEach(p => { const d = l.dur * p.length / tot; out.push({ t0, t1: t0 + d, text: p }); t0 += d; });
  }
  return out;
}
function narration(ctx, t) {
  NCH = NCH || nchunks();
  const c = NCH.find(c => t >= c.t0 - 0.05 && t < c.t1 + 0.1); if (!c) return;
  const words = c.text.split(' '), f = fit(ctx, c.text, '{px}px Slab', 64, 860, 2, 46);
  // reveal word by word across the chunk
  const nShow = Math.max(1, Math.ceil(words.length * clamp((t - c.t0) / Math.max(0.3, (c.t1 - c.t0) * 0.55))));
  let wi = 0; const lh = f.px * 1.15, y0 = 1480 - f.lines.length * lh + f.px * 0.2;
  f.lines.forEach((line, li) => {
    const ws = line.split(' '); ctx.save(); ctx.font = f.font; const full = ctx.measureText(line).width; ctx.restore();
    let x = 540 - full / 2;
    ws.forEach(w => { if (wi < nShow) { const u = back(clamp((t - c.t0) * 8 - wi * 0.6), 2); ctx.save(); ctx.translate(x, y0 + li * lh); ctx.scale(1, u);
        text(ctx, w, 0, 0, { font: f.font, fill: PAL.ink, plate: MUL, off: [4, 4] }); ctx.restore(); }
      ctx.save(); ctx.font = f.font; x += ctx.measureText(w + ' ').width; ctx.restore(); wi++; });
  });
}
function sbubble(ctx, x, y, str, u, tailTo, o = {}) {   // speech bubble anchored at its bottom-left corner
  if (u <= 0) return; const k = back(u);
  const px = o.px || 52; ctx.save(); ctx.font = `700 ${px}px Jost`; const w = ctx.measureText(str).width + 70; ctx.restore(); const h = px + 54;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  shape(ctx, [[tailTo[0] - x - 10, -6], [tailTo[0] - x + 40, -6], [tailTo[0] - x, tailTo[1] - y]], { fill: o.fill || PAL.white, line: 4, seed: 1300, grain: 0 });
  shape(ctx, rrect(0, -h, w, h, h / 2), { fill: o.fill || PAL.white, line: 4.5, seed: 1301, grain: 0.1 });
  plane(ctx, rect(tailTo[0] - x - 6, -10, 42, 10), o.fill || PAL.white, { off: [0, 0], grain: 0 });
  text(ctx, str, w / 2, -h / 2 + px * 0.36, { font: `700 ${px}px Jost`, fill: PAL.ink, align: 'center' });
  ctx.restore();
}
function cup(ctx, x, y, s, label, price, col, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, [[-50, -150], [50, -150], [38, 0], [-38, 0]], { fill: PAL.white, line: 4, seed: 1310 + label.length, grain: 0.15 });
  shape(ctx, rect(-46, -110, 92, 50), { fill: col, line: 3, seed: 1314 + label.length, grain: 0.2 });
  shape(ctx, rrect(-58, -172, 116, 26, 8), { fill: NAVY2, line: 3, seed: 1318 + label.length, grain: 0 });
  ctx.restore();
  if (price) text(ctx, price, x, y + 46, { font: '600 34px Jost', fill: PAL.ink, align: 'center' });
  if (o.lab) text(ctx, label, x, y - 170 * s - 26, { font: '30px Slab', fill: PAL.ink, plate: o.plate || MUL, align: 'center' });
}
function coupon(ctx, x, y, w, h, title, price, u, o = {}) {
  if (u <= 0) return; const k = back(u, 2);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(o.rot || 0);
  shape(ctx, rrect(-w / 2, -h / 2, w, h, 14), { fill: o.fill || CREAM, line: 0, seed: 1330 + (o.seed || 0), grain: 0.3 });
  dashed(ctx, rrect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 12).concat([[-w / 2 + 6 + 12, -h / 2 + 6]]), 3, 14, 9, 0, PAL.ink);
  const f = fit(ctx, title, '600 {px}px Jost', 36, w - 40, 2, 26);
  f.lines.forEach((l, i) => text(ctx, l, 0, -h / 2 + 60 + i * f.px * 1.1, { font: f.font, fill: PAL.ink, align: 'center' }));
  text(ctx, price, 0, h / 2 - 40, { font: '76px Slab', fill: PAL.ink, plate: o.plate || TQL, align: 'center' });
  ctx.restore();
}
function head(ctx, x, y, r, col, seed) {   // a tiny student
  shape(ctx, ellipse(x, y + r * 1.5, r * 1.15, r * 0.75, 12), { fill: col, line: 2.4, seed, grain: 0, off: [2, 1] });
  shape(ctx, ellipse(x, y, r * 0.78, r * 0.86, 12), { fill: ['#F2C7A0', '#C98E62', '#8A5A3C', '#5E3B26'][seed % 4], line: 2.4, seed: seed + 1, grain: 0, off: [2, 1] });
}
// 100 students; groups = [{n, x, col}] -> each student flies to its column slot
function students(ctx, t, from, groups, u) {
  let idx = 0;
  groups.forEach(g => { for (let j = 0; j < g.n; j++, idx++) {
    const gx = (idx % 10), gy = Math.floor(idx / 10);
    const ax = 270 + gx * 60, ay = from + gy * 62;
    const cx = g.x + (j % 5) * 40 - 80, cy = 1160 - Math.floor(j / 5) * 28;
    const e = eo(clamp(u * 1.6 - idx * 0.006));
    head(ctx, ax + (cx - ax) * e, ay + (cy - ay) * e, 15, e > 0.5 ? g.col : PAL.paperDD, 1400 + idx);
  } });
}

// ---------------- scenes
const S1 = (ctx, t) => {   // juice bar
  plane(ctx, rect(0, 0, W, H), CREAM, { off: [0, 0], grain: 0.2 });
  // menu board
  shape(ctx, rrect(110, 280, 860, 330, 24), { fill: NAVY2, line: 4.5, seed: 1500, grain: 0.3 });
  text(ctx, 'Fresh juice', 540, 360, { font: '700 64px Oleo', fill: CREAM, plate: MU, align: 'center' });
  [['Small', '$6.10'], ['Medium', '$7.10'], ['Large', '$7.50']].forEach(([a, b], i) => { const y = 440 + i * 58;
    text(ctx, a, 200, y, { font: '600 44px Jost', fill: CREAM }); dashed(ctx, [[360, y - 12], [740, y - 12]], 3, 6, 10, 0, TQL); text(ctx, b, 880, y, { font: '600 44px Jost', fill: CREAM, align: 'right' }); });
  // barista behind the counter
  const btk = talkOf(t, 'barista');
  person(ctx, 'barista', 780, 1480, 1.2, t, { face: 'happy', talk: btk, armF: { a1: 1.0, a2: 0.2 }, handF: 'open', ph: 0.3, view: 'front' });
  // counter
  plane(ctx, rect(0, 1200, W, 800), TQ, { off: [0, 0], grain: 0.3 });
  shape(ctx, rect(-20, 1180, W + 40, 34), { fill: TQD, line: 4, seed: 1501, grain: 0.2 });
  const pick = seg(t, 2.2, 2.6);
  cup(ctx, 440, 1180, 0.6, 'S', '', MUL); cup(ctx, 540, 1180, 0.72, 'M', '', MU);
  cup(ctx, 650, 1180 - eo(pick) * 60, 0.86, 'L', '', PAL.coral);
  // customer, back three-quarter, on the left
  person(ctx, 'ama2', 230, 1760, 1.4, t, { view: 'front', face: 'focus', talk: talkOf(t, 'customer'), ph: 1.0, ikF: [140, -330], handF: 'point', look: [6, 0] });
  sbubble(ctx, 440, 700, 'Small, medium or large?', seg(t, 0.0, 0.25), [760, 800], { px: 44 });
  sbubble(ctx, 80, 870, 'Large, I guess.', seg(t, 2.1, 2.35), [220, 960], { px: 48 });
  if (t > 3.78) { const u = back(seg(t, 3.9, 4.2)); ctx.save(); ctx.translate(540, 950); ctx.scale(u, u); text(ctx, '?', 0, 0, { font: '150px Slab', fill: PAL.coral, plate: NAVY2, align: 'center' }); ctx.restore(); }
};
function S2(ctx, t) {   // the magazine ad
  plane(ctx, rect(0, 0, W, H), NEWS, { off: [0, 0], grain: 0.35 });
  ink(ctx, [[60, 330], [1020, 330]], 6, { seed: 1600, taper: false }); ink(ctx, [[60, 344], [1020, 344]], 2, { seed: 1601, taper: false });
  text(ctx, 'SUBSCRIPTIONS', 540, 310, { font: '64px Slab', fill: PAL.ink, align: 'center', track: 6 });
  for (let i = 0; i < 18; i++) ink(ctx, [[80, 1300 + (i % 6) * 26], [80 + 280 + (i * 37 % 120), 1300 + (i % 6) * 26]], 4, { seed: 1610 + i, color: PAL.paperDD, taper: false });
  const L = allLines().find(l => l.start === LINES.scenes[1].lines[0].start), at = w => L.start + L.dur * L.text.indexOf(w) / L.text.length;
  coupon(ctx, 300, 560, 400, 300, 'Web only', '$59', seg(t, at('Web only') - 0.1, at('Web only') + 0.2), { seed: 1, rot: -0.03 });
  coupon(ctx, 780, 560, 400, 300, 'Print only', '$125', seg(t, at('Print only') - 0.1, at('Print only') + 0.2), { seed: 2, rot: 0.03, plate: MUL });
  coupon(ctx, 540, 960, 560, 300, 'Print & web', '$125', seg(t, at('Print and web') - 0.1, at('Print and web') + 0.2), { seed: 3, plate: MUL });
  if (t > at('also') - 0.05) { const u = back(seg(t, at('also'), at('also') + 0.3)); ctx.save(); ctx.translate(880, 830); ctx.rotate(0.2); ctx.scale(u, u); text(ctx, 'same price!', 0, 0, { font: '700 54px Oleo', fill: PAL.coral, plate: NAVY2, align: 'center' }); ctx.restore(); }
}
function S3(ctx, t) {   // 100 students choose
  plane(ctx, rect(0, 0, W, H), CREAM, { off: [0, 0], grain: 0.2 });
  const u = seg(t, 17.7, 19.2);
  [['Web only', 260, 16], ['Print only', 540, 0], ['Print & web', 820, 84]].forEach(([lab, x, n], i) => {
    text(ctx, lab, x, 1240, { font: '600 34px Jost', fill: PAL.ink, align: 'center' });
    if (u > 0.4) text(ctx, n + '%', x, 1160 - Math.ceil(n / 5) * 28 - 40, { font: '58px Slab', fill: PAL.ink, plate: i === 2 ? MUL : TQL, align: 'center', alpha: seg(t, 18.4, 18.7) });
  });
  students(ctx, t, 320, [{ n: 16, x: 260, col: TQ }, { n: 0, x: 540, col: PAL.coral }, { n: 84, x: 820, col: MU }], u);
  if (t > 20.2) stamp(ctx, 540, 520, 'NOBODY', seg(t, 20.3, 20.7), PAL.coralD);
}
function S4(ctx, t) {   // remove the decoy
  plane(ctx, rect(0, 0, W, H), NEWS, { off: [0, 0], grain: 0.35 });
  const cut = seg(t, 22.4, 23.4), fall = seg(t, 23.4, 24.2);
  coupon(ctx, 280, 430, 360, 270, 'Web only', '$59', 1, { seed: 1 });
  coupon(ctx, 800, 430, 360, 270, 'Print & web', '$125', 1, { seed: 3, plate: MUL });
  if (fall < 1) { ctx.save(); ctx.translate(0, 900 * fall * fall); ctx.globalAlpha = 1 - fall; coupon(ctx, 540, 870, 360, 270, 'Print only', '$125', 1, { seed: 2, rot: fall * 0.8 }); ctx.restore();
    // scissors travel along the dashed edge
    const sx = 360 + 360 * cut, sy = 735; ctx.save(); ctx.translate(sx, sy); const o = Math.sin(twos(t) * 40) * 0.25;
    [o, -o].forEach((a, i) => { ctx.save(); ctx.rotate(a); shape(ctx, ellipse(-60, i ? 16 : -16, 24, 14, 14), { fill: PAL.coral, line: 3.5, seed: 1700 + i, grain: 0 }); shape(ctx, [[-36, -4], [70, i ? 6 : -6], [-36, 4]], { fill: PAL.chrome, line: 3, seed: 1702 + i, grain: 0 }); ctx.restore(); });
    ctx.restore(); }
  const u = seg(t, 24.6, 26.0);
  if (u > 0) { [['Web only', 300, 68], ['Print & web', 780, 32]].forEach(([lab, x, n], i) => { text(ctx, n + '%', x, 1160 - Math.ceil(n / 5) * 28 - 40, { font: '58px Slab', fill: PAL.ink, plate: i ? MUL : TQL, align: 'center', alpha: seg(t, 25.3, 25.6) }); text(ctx, lab, x, 1240, { font: '600 34px Jost', fill: PAL.ink, align: 'center', alpha: seg(t, 25.3, 25.6) }); });
    students(ctx, t, 760, [{ n: 68, x: 300, col: TQ }, { n: 32, x: 780, col: MU }], u); }
}
function S5(ctx, t) {   // the scale: we compare
  plane(ctx, rect(0, 0, W, H), TQL, { off: [0, 0], grain: 0.2 });
  const tilt = 0.16 * eo(seg(t, 29.3, 30.3)) * Math.min(1, 1);
  const cx = 540, cy = 640;
  shape(ctx, [[cx - 20, cy], [cx + 20, cy], [cx + 60, 1180], [cx - 60, 1180]], { fill: NAVY2, line: 4, seed: 1800, grain: 0.3 });
  shape(ctx, rrect(cx - 160, 1170, 320, 40, 14), { fill: NAVY2D, line: 4, seed: 1801, grain: 0.2 });
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
  shape(ctx, rrect(-400, -14, 800, 28, 12), { fill: MU, line: 4, seed: 1802, grain: 0.3 });
  ctx.restore();
  [-1, 1].forEach((d, i) => { const px = cx + d * 380 * Math.cos(tilt), py = cy + d * 380 * Math.sin(tilt);
    ink(ctx, [[px, py], [px - 120, py + 220]], 3, { seed: 1803 + i, taper: false }); ink(ctx, [[px, py], [px + 120, py + 220]], 3, { seed: 1805 + i, taper: false });
    shape(ctx, ellipse(px, py + 230, 150, 34, 30), { fill: MUL, line: 4, seed: 1807 + i, grain: 0.2 });
    coupon(ctx, px, py + 120, 260, 190, i ? 'Print & web' : 'Print only', '$125', 1, { seed: 4 + i, plate: i ? MUL : TQL }); });
  shape(ctx, ellipse(cx, cy, 26, 26, 16), { fill: PAL.coral, line: 4, seed: 1809, grain: 0 });
  if (t > 31.0) { const u = back(seg(t, 31.1, 31.4)); ctx.save(); ctx.translate(820, 1040); ctx.rotate(-0.12); ctx.scale(u, u); text(ctx, 'a steal!', 0, 0, { font: '700 70px Oleo', fill: PAL.coral, plate: NAVY2, align: 'center' }); ctx.restore(); }
}
function S6(ctx, t) {   // pricing pages work the same way
  plane(ctx, rect(0, 0, W, H), CREAM, { off: [0, 0], grain: 0.2 });
  smartphone(ctx, 540, 840, 560, 1060, 0, { screen: PAL.white, draw: (x0, y0, w, h) => {
    text(ctx, 'Choose a plan', x0 + w / 2, y0 + 90, { font: '48px Slab', fill: PAL.ink, plate: TQL, align: 'center' });
    [['Basic', '$9', TQL], ['Plus', '$19', MUL], ['Pro', '$21', TQL]].forEach(([n, p, c], i) => { const y = y0 + 150 + i * 250, mid = i === 1;
      shape(ctx, rrect(x0 + 30, y, w - 60, 220, 22), { fill: mid ? MUL : PAL.white, line: mid ? 5 : 3, seed: 1900 + i, grain: 0.1 });
      text(ctx, n, x0 + 70, y + 80, { font: '600 46px Jost', fill: PAL.ink }); text(ctx, p, x0 + w - 70, y + 90, { font: '72px Slab', fill: PAL.ink, align: 'right' });
      text(ctx, '/ month', x0 + 70, y + 140, { font: '500 32px Jost', fill: PAL.inkSoft });
      if (mid) { shape(ctx, rrect(x0 + w - 300, y - 26, 250, 52, 26), { fill: PAL.coral, line: 3, seed: 1910, grain: 0 }); text(ctx, 'MOST POPULAR', x0 + w - 175, y + 9, { font: '700 26px Jost', fill: PAL.white, align: 'center', track: 2 }); } });
  } });
  const tap = t > 34.6 && t < 34.9;
  drawHand(ctx, 560, 1010 + (tap ? -20 : 0) + (1 - eo(seg(t, 33.4, 34.4))) * 300, -1.9, 'point', 1, 2.6, CAST.ama2.skin);
}
function S7(ctx, t) {   // the viewer's turn
  plane(ctx, rect(0, 0, W, H), MUL, { off: [0, 0], grain: 0.2 });
  const pose = { x: 540, y: 1960, s: 1.9, view: 'front', look2: CAST.ama2, face: t > 38.5 ? 'wink' : 'happy', talk: talkOf(t, 'narrator'), blink: blinkAt(t, 0.4), shadow: false };
  pose.armF = ik(pose, 'F', [70, -330], 1); pose.handF = 'grip'; pose.armB = { a1: 1.9, a2: 1.6 };
  drawOwner(ctx, pose, t);
  const P = toScreen(pose, [96, -380]); cup(ctx, P[0], P[1] + 90, 1.0, 'L', '', PAL.coral);
  const J = armJoints(pose, 'F'), hp = toScreen(pose, J.ha); drawHand(ctx, hp[0], hp[1], J.a2, 'grip', -1, pose.s, CAST.ama2.skin);
  sbubble(ctx, 120, 520, 'YES', seg(t, 38.3, 38.55), [320, 640], { px: 90, fill: TQL });
  sbubble(ctx, 640, 520, 'NO', seg(t, 38.6, 38.85), [720, 640], { px: 90, fill: PAL.coralL });
  text(ctx, 'Follow @moodbod.agency for more', 540, 760, { font: '600 36px Jost', fill: PAL.inkSoft, align: 'center', alpha: seg(t, 39.2, 39.5) });
  text(ctx, 'Comment below', 540, 330, { font: '700 64px Oleo', fill: PAL.ink, plate: PAL.white, align: 'center', alpha: seg(t, 38.9, 39.2) });
}
const SCENES = [S1, S2, S3, S4, S5, S6, S7];
function person(ctx, who, x, y, s, t, o = {}) {
  const pose = { x, y, s, view: o.view || 'front', dir: o.dir || 1, look2: CAST[who], face: o.face || 'neutral', blink: blinkAt(t, o.ph || 0), talk: o.talk || 0, shadow: o.shadow ?? false, look: o.look, armF: o.armF, armB: o.armB, handF: o.handF, handB: o.handB };
  if (o.ikF) pose.armF = ik(pose, 'F', o.ikF, o.bendF ?? 1);
  drawOwner(ctx, pose, t); return pose;
}

export function renderFilm(ctx, t, Q) {
  setClock(t);
  let k = 0; for (let i = 0; i < SC.length; i++) if (t >= SC[i]) k = i;
  SCENES[k](ctx, t);
  // transition for this film: an iris (circle) opening from the centre
  const wu = seg(t, SC[k], SC[k] + 0.35);
  if (k > 0 && wu < 1) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(540, 960, 1150 * eo(wu), 0, TAU, true); ctx.clip('evenodd'); SCENES[k - 1](ctx, t); ctx.restore();
    ink(ctx, ellipse(540, 960, 1150 * eo(wu), 1150 * eo(wu), 60), 6, { closed: true, seed: 11, breaks: 0.1 }); }
  narration(ctx, t);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.22; ctx.fillStyle = pat(ctx, 'pf'); ctx.fillRect(0, 0, W, H); ctx.restore();
  if (Q && Q.get('safe') === '1') { ctx.save(); ctx.fillStyle = 'rgba(255,0,0,.22)'; ctx.fillRect(0, 0, W, 250); ctx.fillRect(0, 1500, W, 420); ctx.fillRect(0, 0, 65, H); ctx.fillRect(940, 960, 140, 960); ctx.restore(); }
}
