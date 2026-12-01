// "The Night Shift" — story episode 1. Mid-century cartoon, Moodbod dark (night) -> off-white (morning), lime helpers.
// A small town where every building is one of the shop's tools: the Salon, the Inbox post office, the Calendar house.
// Safe area: x 132..862, y 250..1500.
import { PAL, setClock, shape, ink, plane, ellipse, spline, rrect, rect, text, fit, star, sparkle, rays, starPts, pat, TAU, reg, dashed, measure } from './engine/toon.js';
import { drawOwner, drawHand, armJoints, toScreen } from './engine/chars.js';

const W = 1080, H = 1920;
let LINES, TALK, SC, ALL;
export function setup(l, t) { LINES = l; TALK = t; SC = l.scenes.map(s => s.start); ALL = l.scenes.flatMap((s, i) => s.lines.map(x => ({ ...x, sc: i }))); }
export function DUR() { return +(LINES.total + 2.0).toFixed(2); }

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x, s = 2.2) => { x = clamp(x); return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const twos = t => Math.floor(t * 12) / 12;
const at = sub => { for (const l of ALL) { const k = l.text.indexOf(sub); if (k >= 0) return l.start + l.dur * k / l.text.length; } throw new Error('beat ' + sub); };
function talkOf(t, who) {
  const l = ALL.find(l => l.who === who && t >= l.start && t <= l.start + l.dur); if (!l) return 0;
  const v = TALK.rms[Math.floor(t * TALK.fps)] || 0; return clamp(v * 1.1) * (0.6 + 0.4 * Math.abs(Math.sin(twos(t) * 19)));
}
const blinkAt = (t, ph = 0) => ((t + ph) % 3.3) > 3.12 ? 1 : 0;
function ik(pose, which, target, bend = 1) {
  const view = pose.view || 'q';
  const sh = view === 'front' ? [which === 'F' ? 46 : -46, -384] : (which === 'F' ? [40, -384] : [-36, -386]);
  const L1 = 100, L2 = 92; let dx = target[0] - sh[0], dy = target[1] - sh[1]; let d = Math.min(Math.hypot(dx, dy), L1 + L2 - 1);
  const base = Math.atan2(dy, dx); const c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const a1 = base + bend * Math.acos(c); const el = [sh[0] + Math.cos(a1) * L1, sh[1] + Math.sin(a1) * L1];
  return { a1, a2: Math.atan2(target[1] - el[1], target[0] - el[0]) };
}

// ---------- palette (Moodbod: dark #141414, lime #D6F25A, off-white #F4F1EA)
const LIME = '#D6F25A', LIMED = '#A9C23A', OFF = '#F4F1EA', DARK = '#141414';
const NIGHT = { sky: '#181C27', ground: '#242A3A', salon: '#46557A', salonRoof: '#2D3552', inbox: '#5C4A6C', inboxRoof: '#3A2E48', cal: '#B9B3A4', calHead: '#9C4C36', win: '#2A3048', glow: '#F3D37F', rival: '#5B6E5A', rivalRoof: '#384637', door: '#1C2030' };
const DAY = { sky: OFF, ground: '#E4D9C2', salon: PAL.blue, salonRoof: PAL.blueD, inbox: PAL.plum, inboxRoof: '#553853', cal: PAL.white, calHead: PAL.coral, win: PAL.blueL, glow: PAL.mustardL, rival: PAL.avocado, rivalRoof: PAL.avocadoD, door: PAL.inkSoft };

const CAST = {
  ndapewa: { skin: '#6A422B', skinD: '#53331F', hair: '#171111', hairStyle: 'braids', top: PAL.coral, topD: PAL.coralD, band: PAL.mustard, cheek: '#8A5038', legs: '#3B4766', legsD: '#2A3350' },
  customer: { skin: '#8A5A3C', skinD: '#6E4430', hair: '#1E1614', hairStyle: 'afro', top: PAL.teal, topD: PAL.tealD, band: PAL.tealD, cheek: '#A86A50' },
};

// ---------- the town
function sky(ctx, P, t, starsOn = 1) {
  plane(ctx, rect(0, 0, W, H), P.sky, { grain: 0.15 });
  if (starsOn > 0) for (let i = 0; i < 26; i++) {
    const x = 120 + ((i * 397) % 760), y = 300 + ((i * 233) % 520), tw = 0.55 + 0.45 * Math.sin(twos(t) * 2 + i * 1.7);
    sparkle(ctx, x, y, 6 + (i % 3) * 3, { fill: '#E9E4D2', alpha: starsOn * tw });
  }
}
function groundPlane(ctx, P, gy) {
  plane(ctx, rect(0, gy, W, H - gy), P.ground, { grain: 0.25 });
  ink(ctx, [[70, gy], [W - 70, gy]], 3.2, { breaks: 0.3, seed: 7, taper: false });
}
function moon(ctx, x, y, r) {
  shape(ctx, ellipse(x, y, r, r, 40), { fill: PAL.mustardL, line: 3.5, seed: 11, grain: 0.3 });
  shape(ctx, ellipse(x + r * 0.42, y - r * 0.18, r * 0.86, r * 0.86, 40), { fill: NIGHT.sky, line: 0, off: [0, 0], grain: 0.1 });
}
function win(ctx, pts, lit, P, seed, glowCol) {
  if (lit > 0) { ctx.save(); ctx.globalAlpha = 0.35 * lit; ctx.fillStyle = glowCol || P.glow; ctx.filter = 'blur(18px)'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.filter = 'none'; ctx.restore(); }
  shape(ctx, pts, { fill: lit > 0.5 ? (glowCol || P.glow) : P.win, line: 3.2, seed, grain: 0.15 });
}
function salon(ctx, x, gy, s, P, o = {}) {
  ctx.save(); ctx.translate(x, gy); ctx.scale(s, s);
  const wall = o.rival ? P.rival : P.salon, roof = o.rival ? P.rivalRoof : P.salonRoof;
  shape(ctx, rect(-130, -250, 260, 250), { fill: wall, line: 4.2, seed: 20, grain: 0.3 });
  shape(ctx, [[-152, -248], [0, -352], [152, -248]], { fill: roof, line: 4.2, seed: 21, grain: 0.3 });
  win(ctx, rect(-108, -178, 62, 72), o.lit || 0, P, 22);
  win(ctx, rect(46, -178, 62, 72), o.lit || 0, P, 23);
  shape(ctx, rect(-34, -128, 68, 128), { fill: o.doorLit ? P.glow : P.door, line: 3.6, seed: 24, grain: 0.2 });
  shape(ctx, rrect(-92, -238, 184, 46, 10), { fill: OFF, line: 3, seed: 25, grain: 0.1 });
  text(ctx, o.label || 'SALON', 0, -203, { font: '30px Slab', fill: DARK, align: 'center', track: 3 });
  // scissors sign on a bracket
  ink(ctx, [[130, -200], [178, -200]], 4, { seed: 26, taper: false });
  ctx.save(); ctx.translate(178, -168); ctx.rotate(Math.sin(twos(o.t || 0) * 1.6) * 0.06);
  ink(ctx, [[0, -32], [0, -10]], 3, { seed: 27, taper: false });
  shape(ctx, ellipse(-10, 0, 9, 9, 14), { fill: OFF, line: 3, seed: 28, grain: 0 }); shape(ctx, ellipse(10, 0, 9, 9, 14), { fill: OFF, line: 3, seed: 29, grain: 0 });
  ink(ctx, [[-5, -8], [12, -40]], 4, { seed: 30, taper: false }); ink(ctx, [[5, -8], [-12, -40]], 4, { seed: 31, taper: false });
  ctx.restore();
  if (o.sign) { ctx.save(); ctx.translate(0, -88); ctx.rotate(-0.05); shape(ctx, rrect(-44, -16, 88, 32, 6), { fill: o.signFill || PAL.coral, line: 2.6, seed: 32, grain: 0 }); text(ctx, o.sign, 0, 8, { font: '600 18px Jost', fill: o.signInk || OFF, align: 'center', track: 2 }); ctx.restore(); }
  ctx.restore();
}
function clockFace(ctx, x, y, r, hours) {
  shape(ctx, ellipse(x, y, r, r, 30), { fill: OFF, line: 3.4, seed: 40, grain: 0.1 });
  const hA = (hours % 12) / 12 * TAU - Math.PI / 2, mA = (hours % 1) * TAU - Math.PI / 2;
  ink(ctx, [[x, y], [x + Math.cos(hA) * r * 0.5, y + Math.sin(hA) * r * 0.5]], 4, { seed: 41, taper: false });
  ink(ctx, [[x, y], [x + Math.cos(mA) * r * 0.78, y + Math.sin(mA) * r * 0.78]], 3, { seed: 42, taper: false });
}
function inbox(ctx, x, gy, s, P, o = {}) {
  ctx.save(); ctx.translate(x, gy); ctx.scale(s, s);
  clockFace(ctx, 0, -290, 36, o.hours ?? 23);
  ink(ctx, [[0, -254], [0, -240]], 4, { seed: 43, taper: false });
  shape(ctx, rect(-140, -240, 280, 240), { fill: P.inbox, line: 4.2, seed: 44, grain: 0.3 });
  shape(ctx, rect(-150, -252, 300, 22), { fill: P.inboxRoof, line: 3.6, seed: 45, grain: 0.2 });
  ink(ctx, [[-140, -230], [0, -132], [140, -230]], 3.6, { seed: 46, taper: false, color: DARK });
  win(ctx, ellipse(-92, -150, 24, 24, 20), o.lit1 || 0, P, 47, LIME);
  win(ctx, ellipse(92, -150, 24, 24, 20), o.lit2 || 0, P, 48, LIME);
  shape(ctx, rrect(-54, -96, 108, 18, 6), { fill: o.slotGlow ? LIME : DARK, line: 2.6, seed: 49, grain: 0 });
  shape(ctx, rrect(-64, -60, 128, 40, 8), { fill: OFF, line: 3, seed: 50, grain: 0.1 });
  text(ctx, 'INBOX', 0, -31, { font: '28px Slab', fill: DARK, align: 'center', track: 3 });
  ctx.restore();
}
const HOURS = ['9', '10', '11', '12', '1', '2', '3', '4', '5'];
function calendar(ctx, x, gy, s, P, o = {}) {
  ctx.save(); ctx.translate(x, gy); ctx.scale(s, s);
  shape(ctx, rrect(-130, -310, 260, 310, 10), { fill: P.cal, line: 4.2, seed: 60, grain: 0.25 });
  shape(ctx, rect(-130, -310, 260, 72), { fill: P.calHead, line: 4.2, seed: 61, grain: 0.3 });
  for (let i = 0; i < 5; i++) { const rx = -96 + i * 48; shape(ctx, ellipse(rx, -312, 8, 14, 12), { fill: DARK, line: 0, off: [0, 0], grain: 0 }); }
  text(ctx, 'SATURDAY', 0, -262, { font: '600 28px Jost', fill: OFF, align: 'center', track: 4 });
  for (let i = 0; i < 9; i++) {
    const c = i % 3, r = Math.floor(i / 3), sx = -112 + c * 78, sy = -222 + r * 70;
    const f = (o.fill || [])[i] || 0, open = (o.open || 0);
    shape(ctx, rrect(sx, sy, 68, 58, 8), { fill: f > 0.5 ? LIME : OFF, line: 2.8, seed: 62 + i, grain: 0.05, lineColor: DARK });
    if (open > 0 && f < 0.5 && (o.openSet || []).includes(i)) { ctx.save(); ctx.globalAlpha = open; ctx.strokeStyle = LIMED; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(sx - 4, sy - 4, 76, 66, 10); ctx.stroke(); ctx.restore(); }
    text(ctx, HOURS[i], sx + 10, sy + 22, { font: '600 17px Jost', fill: PAL.inkSoft });
    if (f > 0) { const k = back(f, 2.6); ctx.save(); ctx.translate(sx + 40, sy + 36); ctx.scale(k, k); ink(ctx, [[-14, 0], [-4, 10], [16, -12]], 5, { seed: 80 + i, taper: false }); ctx.restore(); }
  }
  ctx.restore();
}
// the letter (a WhatsApp message in the story world), optionally with legs and eyes
function letter(ctx, x, y, s, rot = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if (o.walk != null) {
    const p = Math.sin(o.walk) * 12;
    ink(ctx, [[-16, 30], [-16 + p, 62]], 4.5, { seed: 90, taper: false }); ink(ctx, [[16, 30], [16 - p, 62]], 4.5, { seed: 91, taper: false });
    shape(ctx, ellipse(-16 + p + 5, 62, 9, 5, 10), { fill: DARK, line: 0, off: [0, 0], grain: 0 }); shape(ctx, ellipse(16 - p + 5, 62, 9, 5, 10), { fill: DARK, line: 0, off: [0, 0], grain: 0 });
  }
  shape(ctx, rrect(-52, -34, 104, 68, 8), { fill: OFF, line: 3.6, seed: 92, grain: 0.1 });
  ink(ctx, [[-50, -30], [0, 6], [50, -30]], 3, { seed: 93, taper: false });
  shape(ctx, ellipse(0, 6, 9, 9, 12), { fill: LIME, line: 2.4, seed: 94, grain: 0 });
  if (o.eyes) { [-18, 18].forEach((ex, i) => shape(ctx, ellipse(ex + (o.look || 0), -12, 4, 6, 10), { fill: DARK, line: 0, off: [0, 0], grain: 0 })); }
  ctx.restore();
}
// a night-shift helper: a lime bean with a dark cap
function helper(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir || 1), s);
  const ph = twos(t) * 14 + (o.ph || 0), sw = o.walk ? Math.sin(ph) * 10 : 0, hop = o.walk ? Math.abs(Math.sin(ph)) * 4 : 0;
  if (o.sleep) {
    shape(ctx, ellipse(0, -24, 58, 26, 30), { fill: LIME, line: 3.6, seed: 100, grain: 0.2 });
    shape(ctx, ellipse(-40, -40, 18, 8, 12, 0, TAU, -0.4), { fill: DARK, line: 0, off: [0, 0], grain: 0 });
    ink(ctx, [[-30, -26], [-22, -22], [-14, -26]], 3, { seed: 101, taper: false });
    ctx.restore(); return;
  }
  ink(ctx, [[-14, -18], [-14 + sw, 0]], 4.5, { seed: 102, taper: false }); ink(ctx, [[14, -18], [14 - sw, 0]], 4.5, { seed: 103, taper: false });
  ctx.translate(0, -hop);
  // arms
  const wave = o.wave ? Math.sin(twos(t) * 10) * 0.5 : 0;
  const aF = o.armF ?? (o.wave ? -2.2 + wave : 0.9 + (o.walk ? Math.sin(ph) * 0.4 : 0)), aB = o.armB ?? (2.3 - (o.walk ? Math.sin(ph) * 0.4 : 0));
  const hF = [36 + Math.cos(aF) * 34, -66 + Math.sin(aF) * 34], hB = [-36 + Math.cos(aB) * 34, -66 + Math.sin(aB) * 34];
  ink(ctx, [[-34, -66], hB], 4.5, { seed: 104, taper: false });
  shape(ctx, ellipse(0, -66, 40, 54, 30), { fill: LIME, line: 3.8, seed: 105, grain: 0.25, shade: [{ pts: ellipse(16, -60, 30, 50, 20), color: LIMED, alpha: 0.5 }] });
  // cap
  shape(ctx, spline([[-30, -110], [-22, -134], [22, -134], [30, -110]], true, 4), { fill: DARK, line: 0, off: [0, 0], grain: 0.1 });
  shape(ctx, rrect(-6, -112, 50, 8, 4), { fill: DARK, line: 0, off: [0, 0], grain: 0 });
  const blink = blinkAt(t, o.ph || 0), lk = o.look || [0, 0];
  [-12, 12].forEach((ex, i) => blink ? ink(ctx, [[ex - 5 + lk[0], -82], [ex + 5 + lk[0], -82]], 3, { seed: 106 + i, taper: false }) : shape(ctx, ellipse(ex + lk[0], -82 + lk[1], 4.5, 6.5, 10), { fill: DARK, line: 0, off: [0, 0], grain: 0 }));
  if (o.happy) ink(ctx, spline([[-10, -64], [0, -57], [10, -64]], false, 4), 3, { seed: 108, taper: false });
  ink(ctx, [[34, -66], hF], 4.5, { seed: 109, taper: false });
  if (o.lantern) {
    const [lx, ly] = hF; ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = PAL.mustardL; ctx.filter = 'blur(16px)'; ctx.beginPath(); ctx.arc(lx, ly + 22, 34, 0, TAU); ctx.fill(); ctx.filter = 'none'; ctx.restore();
    ink(ctx, [[lx, ly], [lx, ly + 8]], 2.5, { seed: 110, taper: false });
    shape(ctx, rrect(lx - 11, ly + 8, 22, 30, 5), { fill: PAL.mustardL, line: 2.8, seed: 111, grain: 0 });
  }
  if (o.hold) o.hold(ctx, hF, hB);
  ctx.restore();
}
// owner asleep (inside a callout)
function asleep(ctx, cx, cy, s, t) {
  const breath = Math.sin(t * 2.2) * 2;
  shape(ctx, rrect(cx - 170, cy + 40, 340, 40, 10), { fill: '#3A3350', line: 3.4, seed: 119, grain: 0.2 });          // bed
  shape(ctx, rrect(cx - 170, cy - 40, 130, 80, 30), { fill: OFF, line: 3.2, seed: 120, grain: 0.05 });            // pillow
  const pose = { x: cx + 250, y: cy + 4, s: 0.7, view: 'front', look2: CAST.ndapewa, face: 'neutral', blink: 1, shadow: false };
  ctx.save(); ctx.translate(pose.x, pose.y); ctx.rotate(-Math.PI / 2); ctx.translate(-pose.x, -pose.y); drawOwner(ctx, pose, t); ctx.restore();
  shape(ctx, spline([[cx - 50, cy - 50 + breath], [cx + 80, cy - 62 + breath], [cx + 200, cy - 44], [cx + 210, cy + 44], [cx - 60, cy + 44]], true, 5), { fill: PAL.mustard, line: 3.6, seed: 121, grain: 0.3, shade: [{ pts: rect(cx - 60, cy + 20, 260, 40), color: PAL.mustardD, alpha: 0.5 }] });
}

// ---------- captions (white card, bottom of the safe area; no speaker labels)
function captions(ctx, t, k) {
  if (k === 1 || k === 7) return;
  let cur = null; for (const l of ALL) if (t >= l.start - 0.05 && t <= l.start + l.dur + 0.3) cur = l;
  if (!cur) return;
  const u = eo(seg(t, cur.start - 0.05, cur.start + 0.2));
  const f = fit(ctx, cur.text, '500 {px}px Jost', 44, 640, 3, 34);
  const lh = f.px * 1.22, hh = f.lines.length * lh + 48, y1 = 1482, y0 = y1 - hh + (1 - u) * 18;
  ctx.save(); ctx.globalAlpha = u;
  shape(ctx, rrect(140, y0, 712, hh, 24), { fill: OFF, line: 3.2, seed: 290, grain: 0.05 });
  f.lines.forEach((s, i) => text(ctx, s, 496, y0 + 24 + f.px * 0.92 + i * lh, { font: f.font, fill: DARK, align: 'center' }));
  ctx.restore();
}
function cam(ctx, cx, cy, z) { ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); }
function note(ctx, str, u) { if (u <= 0) return; text(ctx, str, 150, 330, { font: '700 52px Oleo', fill: '#E9E4D2', alpha: u }); }

// ---------- scenes
const GY = 1200;
function S1(ctx, t) {   // the town at 11pm
  sky(ctx, NIGHT, t); moon(ctx, 760, 470, 56);
  ctx.save(); cam(ctx, 497, 1100, lerp(1, 1.06, eio(seg(t, 0, SC[1]))));
  groundPlane(ctx, NIGHT, GY);
  salon(ctx, 250, GY, 0.82, NIGHT, { t, sign: 'CLOSED' });
  inbox(ctx, 505, GY, 0.8, NIGHT, { hours: 23 });
  calendar(ctx, 750, GY, 0.74, NIGHT, {});
  ctx.restore();
  note(ctx, 'Windhoek, 11 pm', eo(seg(t, 0.2, 0.8)));
}
function S2(ctx, t) {   // the customer in bed, typing
  const s0 = SC[1], l = ALL.find(l => l.sc === 1);
  plane(ctx, rect(0, 0, W, H), '#1E2333', { grain: 0.2 });
  shape(ctx, rect(620, 600, 220, 260), { fill: NIGHT.sky, line: 4, seed: 200, grain: 0.1 });
  moon(ctx, 760, 680, 30); ink(ctx, [[730, 600], [730, 860]], 4, { seed: 201, taper: false }); ink(ctx, [[620, 730], [840, 730]], 4, { seed: 202, taper: false });
  shape(ctx, spline([[190, 1300], [190, 960], [300, 900], [700, 900], [810, 960], [810, 1300]], true, 5), { fill: '#3A3350', line: 4, seed: 203, grain: 0.3 });     // headboard
  shape(ctx, rrect(320, 960, 360, 130, 55), { fill: OFF, line: 3.6, seed: 204, grain: 0.1 });        // pillow
  const pose = { x: 500, y: 1760, s: 1.45, view: 'front', look2: CAST.customer, face: 'neutral', blink: blinkAt(t, 0.4), talk: talkOf(t, 'customer'), shadow: false, look: [2, 6] };
  pose.armF = ik(pose, 'F', [16, -300], 1); pose.handF = 'grip'; pose.armB = ik(pose, 'B', [-24, -290], -1); pose.handB = 'open';
  pose.prop = { kind: 'phone', hand: 'F', dx: 10, dy: -30, rot: 0.1, screen: '#EAF6C0' };
  // phone glow on the face
  ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = '#EAF6C0'; ctx.filter = 'blur(60px)'; ctx.beginPath(); ctx.arc(500, 1180, 200, 0, TAU); ctx.fill(); ctx.filter = 'none'; ctx.restore();
  drawOwner(ctx, pose, t);
  shape(ctx, spline([[-20, 1400], [300, 1320], [520, 1312], [760, 1330], [1100, 1400], [1100, 1940], [-20, 1940]], true, 5), { fill: PAL.mustard, line: 4, seed: 205, grain: 0.3, shade: [{ pts: rect(-20, 1560, 1120, 400), color: PAL.mustardD, alpha: 0.35 }] });
  // the message, typed into a chat bubble
  const n = Math.floor(l.text.length * seg(t, l.start - 0.1, l.start + l.dur * 0.92));
  const u = back(seg(t, s0 + 0.05, s0 + 0.35), 1.8);
  if (u > 0) {
    ctx.save(); ctx.translate(497, 300); ctx.scale(u, u); ctx.translate(-497, -300);
    const f = fit(ctx, l.text, '500 {px}px Jost', 44, 560, 3, 34), lh = f.px * 1.25, h = Math.max(1, f.lines.length) * lh + 70;
    shape(ctx, rrect(170, 300, 660, h, 28), { fill: OFF, line: 3.6, seed: 206, grain: 0.05 });
    shape(ctx, [[220, 300 + h - 4], [200, 300 + h + 34], [262, 300 + h - 4]], { fill: OFF, line: 3.6, seed: 207, grain: 0 });
    let left = n; f.lines.forEach((s, i) => { const part = s.slice(0, Math.max(0, left)); left -= s.length + 1; text(ctx, part, 210, 300 + 34 + f.px * 0.9 + i * lh, { font: f.font, fill: DARK }); });
    text(ctx, '11:02 pm', 800, 300 + h - 18, { font: '500 22px Jost', fill: PAL.inkSoft, align: 'right' });
    ctx.restore();
  }
}
function S3(ctx, t) {   // the message flies into the inbox; she is asleep
  const s0 = SC[2];
  sky(ctx, NIGHT, t); moon(ctx, 760, 470, 56);
  ctx.save(); cam(ctx, 497, 1200, lerp(1, 1.04, eio(seg(t, s0, SC[3]))));
  groundPlane(ctx, NIGHT, GY);
  salon(ctx, 300, GY, 1.0, NIGHT, { t, sign: 'CLOSED' });
  const landed = t > s0 + 1.35;
  inbox(ctx, 660, GY, 0.95, NIGHT, { hours: 23.05, slotGlow: landed && t < s0 + 1.9 });
  ctx.restore();
  const u = eio(seg(t, s0 + 0.1, s0 + 1.35));
  if (u < 1) {
    const x = lerp(170, 660, u), y = lerp(330, GY - 86, u) - Math.sin(u * Math.PI) * 220;
    // the camera transform above is not applied to the letter on purpose: it flies "over" the town toward the slot
    letter(ctx, x, y, lerp(1.1, 0.35, u), Math.sin(u * 9) * 0.2);
  }
  const cu = eo(seg(t, at('Ndapewa is asleep') - 0.2, at('Ndapewa is asleep') + 0.25));
  if (cu > 0) {
    ctx.save(); const k = back(cu); ctx.translate(360, 620); ctx.scale(k, k);
    ink(ctx, [[0, 170], [-60, 370]], 3, { seed: 210, taper: true });
    shape(ctx, ellipse(0, 0, 180, 180, 60), { fill: '#262C40', line: 4.5, seed: 211, grain: 0.2 });
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 176, 0, TAU); ctx.clip(); asleep(ctx, 0, 20, 1, t); ctx.restore();
    ink(ctx, ellipse(0, 0, 180, 180, 60), 4.5, { closed: true, seed: 212, breaks: 0.15 });
    ctx.restore();
  }
}
function S4(ctx, t) {   // the letter walks to the rival that's open late
  const s0 = SC[3];
  sky(ctx, NIGHT, t); moon(ctx, 820, 440, 44);
  groundPlane(ctx, NIGHT, GY);
  const hrs = 23.05 + 8 * eio(seg(t, s0 + 0.6, SC[4] - 0.4));
  inbox(ctx, 310, GY, 1.1, NIGHT, { hours: hrs });
  const stampT = SC[4] - 0.9;
  salon(ctx, 690, GY, 0.95, NIGHT, { t, rival: true, lit: 1, label: 'SALON 2', sign: 'OPEN', signFill: LIME, signInk: DARK, doorLit: t > s0 + 2.6 });
  // letter: peeks out of the slot, hops down, walks over, goes in
  const out = eo(seg(t, s0 + 0.2, s0 + 0.7)), walkU = seg(t, s0 + 1.0, s0 + 2.6);
  const slotY = GY - 96 * 1.1;
  if (t < s0 + 2.75) {
    let x = 310, y = slotY - 20 * out;
    if (walkU > 0) { x = lerp(310, 690, eio(walkU)); y = lerp(slotY - 20, GY - 44, seg(walkU, 0, 0.15)); }
    const a = 1 - seg(t, s0 + 2.55, s0 + 2.75);
    ctx.save(); ctx.globalAlpha = a; letter(ctx, x, y - (walkU > 0 ? 18 : 0), 0.75, 0, { walk: walkU > 0 && walkU < 1 ? twos(t) * 14 : null, eyes: true, look: walkU > 0 ? 6 : 0 }); ctx.restore();
  }
  const st = seg(t, stampT, stampT + 0.25);
  if (st > 0) { const k = 1 + 0.6 * (1 - eo(clamp(st * 3))); ctx.save(); ctx.translate(690, 740); ctx.rotate(-0.12); ctx.scale(k, k); ctx.globalAlpha = clamp(st * 4);
    ctx.strokeStyle = PAL.coral; ctx.lineWidth = 9; ctx.beginPath(); ctx.roundRect(-150, -62, 300, 112, 14); ctx.stroke(); text(ctx, 'BOOKED', 0, 22, { font: '74px Slab', fill: PAL.coral, align: 'center' }); ctx.restore(); }
  note(ctx, 'the next morning', seg(t, SC[4] - 1.6, SC[4] - 1.2) * 0 );
}
function S5(ctx, t) {   // what if her shop had a night shift? helpers pop out of the inbox roof
  const s0 = SC[4];
  sky(ctx, NIGHT, t); moon(ctx, 780, 430, 50);
  ctx.save(); cam(ctx, 497, 1250, lerp(1, 1.04, seg(t, s0, SC[5])));
  groundPlane(ctx, NIGHT, 1250);
  const l1 = seg(t, s0 + 0.35, s0 + 0.45), l2 = seg(t, s0 + 0.7, s0 + 0.8);
  inbox(ctx, 497, 1250, 1.55, NIGHT, { hours: 23, lit1: l1, lit2: l2 });
  const roofY = 1250 - 252 * 1.55;
  [[-120, 0.95, 0], [0, 1.15, 1], [120, 1.35, 2]].forEach(([dx, d, i]) => {
    const u = back(seg(t, s0 + d, s0 + d + 0.35), 2.4); if (u <= 0) return;
    ctx.save(); ctx.translate(497 + dx, roofY); ctx.scale(1, u); helper(ctx, 0, 0, 1.25, t, { ph: i, lantern: i === 1, wave: i === 2 && t > s0 + 1.8, armF: i === 1 ? 0.5 : undefined, look: [i === 0 ? 3 : -3, 0] }); ctx.restore();
  });
  ctx.restore();
}
function S6(ctx, t) {   // answering at 11: prices, open slots, a booking
  const s0 = SC[5], tP = at('The prices'), tS = at('the open slots'), tB = at('and a booking');
  sky(ctx, NIGHT, t); moon(ctx, 800, 420, 44);
  groundPlane(ctx, NIGHT, GY);
  inbox(ctx, 380, GY, 0.95, NIGHT, { hours: 23, lit1: 1, lit2: 1 });
  const fills = [0, 0, 0, 0, 0, 0, 0, 0, 0]; fills[1] = eo(seg(t, tB + 0.9, tB + 1.2));
  calendar(ctx, 735, GY, 0.95, NIGHT, { fill: fills, open: eo(seg(t, tS, tS + 0.3)), openSet: [0, 1, 4, 5, 8] });
  // the path from the inbox to the calendar (dashed, drawn in)
  const path = spline([[470, GY - 6], [560, GY + 40], [640, GY - 6]], false, 10);
  const pu = eo(seg(t, tS, tS + 0.6));
  if (pu > 0) dashed(ctx, path, 5, 16, 12, 0, LIME, pu);
  // a new letter flies in to helper A
  const lu = eio(seg(t, s0 + 0.1, s0 + 0.9));
  const hx = 195;
  const caught = lu >= 1;
  if (!caught) letter(ctx, lerp(140, hx + 40, lu), lerp(330, GY - 120, lu) - Math.sin(lu * Math.PI) * 160, lerp(1, 0.55, lu), Math.sin(lu * 9) * 0.2);
  // helper A reads it and holds up the price card
  const card = back(seg(t, tP, tP + 0.3), 2);
  helper(ctx, hx, GY + 10, 1.05, t, { ph: 0, look: [3, 2], happy: t > tP, armF: caught ? -0.5 : undefined,
    hold: caught && t < tB ? (c, hF) => letter(c, hF[0] + 10, hF[1] - 10, 0.42, -0.1) : null });
  if (card > 0) {
    ctx.save(); ctx.translate(hx + 30, GY - 330); ctx.scale(card, card); ctx.rotate(-0.04);
    shape(ctx, rrect(-110, -90, 220, 180, 14), { fill: OFF, line: 3.6, seed: 230, grain: 0.05 });
    text(ctx, 'PRICES', 0, -46, { font: '30px Slab', fill: DARK, align: 'center', track: 2 });
    ['Braids', 'Cornrows', 'Twists'].forEach((s, i) => { text(ctx, s, -84, -2 + i * 34, { font: '500 24px Jost', fill: DARK }); ink(ctx, [[30, -10 + i * 34], [84, -10 + i * 34]], 3, { seed: 231 + i, taper: false, color: PAL.inkSoft }); });
    ctx.restore();
  }
  // helper B runs the booking along the path
  const ru = seg(t, tB, tB + 0.9);
  if (ru > 0 || t > tS) {
    const P = ru > 0 ? path[Math.min(path.length - 1, Math.floor(eio(ru) * (path.length - 1)))] : path[0];
    const bx = ru >= 1 ? 640 : P[0], by = ru >= 1 ? GY : P[1];
    helper(ctx, bx, by + 6, 0.85, t, { ph: 1.3, walk: ru > 0 && ru < 1, happy: ru >= 1, hold: ru < 1 ? (c, hF) => letter(c, hF[0] + 8, hF[1] - 8, 0.36, 0.1) : null, armF: ru > 0 && ru < 1 ? -0.4 : undefined, wave: ru >= 1 });
  }
  if (fills[1] > 0) { const k = back(fills[1], 2); ctx.save(); ctx.translate(735, GY - 400); ctx.scale(k, k);
    shape(ctx, rrect(-120, -36, 240, 72, 14), { fill: LIME, line: 3.4, seed: 240, grain: 0 }); text(ctx, 'Sat 10:00', 0, 14, { font: '600 38px Jost', fill: DARK, align: 'center' }); ctx.restore(); }
}
function S7(ctx, t) {   // morning: three bookings she never had to answer
  const s0 = SC[6], tb = at('three new bookings');
  plane(ctx, rect(0, 0, W, H), OFF, { grain: 0.15 });
  ctx.save(); ctx.translate(790, 470); rays(ctx, 0, 0, 12, 150, PAL.mustardL, { rot: t * 0.15 }); ctx.restore();
  shape(ctx, ellipse(790, 470, 62, 62, 40), { fill: PAL.mustard, line: 3.6, seed: 300, grain: 0.3 });
  groundPlane(ctx, DAY, GY);
  const f = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  f[1] = 1; f[4] = eo(seg(t, tb + 0.1, tb + 0.35)); f[8] = eo(seg(t, tb + 0.45, tb + 0.7));
  calendar(ctx, 680, GY, 1.1, DAY, { fill: f });
  const roof = GY - 315 * 1.1;
  [[-80, 0], [0, 1], [80, 2]].forEach(([dx, i]) => helper(ctx, 680 + dx, roof, 0.75, t, { sleep: true }));
  const pose = { x: 300, y: GY + 10, s: 1.05, view: 'front', look2: CAST.ndapewa, face: t > tb ? 'happy' : 'neutral', blink: blinkAt(t, 0.7), shadow: true, look: [8, -2] };
  pose.armF = ik(pose, 'F', [70, -330], 1); pose.handF = 'grip'; pose.armB = { a1: 1.9, a2: 1.6 };
  drawOwner(ctx, pose, t);
  const J = armJoints(pose, 'F'), hp = toScreen(pose, J.ha);
  shape(ctx, rrect(hp[0] - 6, hp[1] - 52, 50, 58, 10), { fill: OFF, line: 3.4, seed: 301, grain: 0.05 });
  shape(ctx, ellipse(hp[0] + 48, hp[1] - 24, 12, 16, 14), { fill: null, line: 3.4, seed: 302 });
  for (let i = 0; i < 2; i++) ink(ctx, spline([[hp[0] + 10 + i * 18, hp[1] - 62], [hp[0] + 4 + i * 18 + Math.sin(t * 3 + i) * 6, hp[1] - 86], [hp[0] + 14 + i * 18, hp[1] - 110]], false, 5), 2.6, { seed: 303 + i, color: PAL.inkSoft, taper: true });
  drawHand(ctx, hp[0], hp[1], J.a2, 'grip', -1, pose.s, CAST.ndapewa.skin);
  const n = (f[1] > .5) + (f[4] > .5) + (f[8] > .5);
  if (t > tb) text(ctx, `${n} new booking${n > 1 ? 's' : ''}`, 680, roof - 90, { font: '44px Slab', fill: DARK, plate: LIME, align: 'center', alpha: seg(t, tb, tb + 0.2) });
  note(ctx, '7 am', eo(seg(t, s0, s0 + 0.5)) * 0);
}
function S8(ctx, t) {   // CTA
  const s0 = SC[7], l = ALL.find(l => l.sc === 7);
  plane(ctx, rect(0, 0, W, H), OFF, { grain: 0.15 });
  const head = l.text, f = fit(ctx, head, '{px}px Slab', 74, 700, 4, 56), lh = f.px * 1.18;
  let k = 0;
  f.lines.forEach((ln, li) => {
    let x = 497 - measure(ctx, ln, f.font) / 2; const y = 400 + li * lh;
    for (const w of ln.split(' ')) {
      const idx = head.indexOf(w, k); k = idx + w.length; const tw = l.start + l.dur * idx / head.length;
      const a = eo(seg(t, tw - 0.06, tw + 0.16)); const hl = /midnight/.test(w);
      text(ctx, w, x, y + (1 - a) * 10, { font: f.font, fill: DARK, plate: hl ? LIME : null, alpha: a, off: [5, 4] });
      x += measure(ctx, w + ' ', f.font);
    }
  });
  plane(ctx, rect(0, 1300, W, 620), '#E4D9C2', { grain: 0.25 }); ink(ctx, [[70, 1300], [W - 70, 1300]], 3.2, { breaks: 0.3, seed: 7, taper: false });
  helper(ctx, 497, 1300, 2.3, t, { ph: 0.4, wave: true, lantern: false, happy: true });
  const hu = eo(seg(t, l.start + l.dur + 0.1, l.start + l.dur + 0.5));
  if (hu > 0) { ctx.save(); ctx.globalAlpha = hu; shape(ctx, rrect(277, 1360, 440, 92, 18), { fill: DARK, line: 0, off: [0, 0], grain: 0 });
    text(ctx, '@moodbod.agency', 497, 1420, { font: '600 42px Jost', fill: LIME, align: 'center' }); ctx.restore(); }
}
const SCENES = [S1, S2, S3, S4, S5, S6, S7, S8];

export function renderFilm(ctx, t, Q) {
  setClock(t);
  let k = 0; for (let i = 0; i < SC.length; i++) if (t >= SC[i] - 0.15) k = i;
  SCENES[k](ctx, t);
  // transition: a soft iris from the previous scene (0.3 s)
  const u = seg(t, SC[k] - 0.15, SC[k] + 0.2);
  if (k > 0 && u < 1) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(497, 900, 1300 * eo(u), 0, TAU, true); ctx.clip(); SCENES[k - 1](ctx, t); ctx.restore(); }
  captions(ctx, t, k);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.2; ctx.fillStyle = pat(ctx, 'pf'); ctx.fillRect(0, 0, W, H); ctx.restore();
  if (Q && Q.get('safe') === '1') { ctx.save(); ctx.strokeStyle = 'rgba(255,0,0,.8)'; ctx.lineWidth = 3; ctx.strokeRect(132, 250, 730, 1250); ctx.restore(); }
}
