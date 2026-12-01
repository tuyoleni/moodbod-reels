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
  owner: { skin: '#6A422B', skinD: '#53331F', hair: '#171111', hairStyle: 'braids', top: PAL.coral, topD: PAL.coralD, band: PAL.mustard, cheek: '#8A5038', legs: '#3B4766', legsD: '#2A3350' },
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
  shape(ctx, spline([[-30, -110], [-22, -134], [22, -134], [30, -110]], true, 4), { fill: o.cap || DARK, line: 0, off: [0, 0], grain: 0.1 });
  shape(ctx, rrect(-6, -112, 50, 8, 4), { fill: o.cap || DARK, line: 0, off: [0, 0], grain: 0 });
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
// ---------- the real room (night or morning)
const ROOM = { night: { wall: '#1E2333', floor: '#171B26', frame: '#3A3350', sky: NIGHT.sky }, day: { wall: '#EFE4CC', floor: '#E0D2B4', frame: PAL.plum, sky: '#BFD9EE' } };
const PHONE_AT = [210, 1040];
function room(ctx, t, R, day) {
  plane(ctx, rect(0, 0, W, H), R.wall, { grain: 0.2 });
  plane(ctx, rect(0, 1270, W, H - 1270), R.floor, { grain: 0.25 }); ink(ctx, [[60, 1270], [W - 60, 1270]], 3, { seed: 500, breaks: 0.3, taper: false });
  shape(ctx, rect(590, 430, 250, 290), { fill: R.sky, line: 4, seed: 501, grain: 0.1 });
  if (day) { shape(ctx, ellipse(700, 540, 46, 46, 30), { fill: PAL.mustard, line: 3.4, seed: 502, grain: 0.2 }); }
  else { moon(ctx, 760, 520, 32); sparkle(ctx, 650, 640, 8, { fill: '#E9E4D2' }); }
  ink(ctx, [[715, 430], [715, 720]], 4, { seed: 503, taper: false }); ink(ctx, [[590, 575], [840, 575]], 4, { seed: 504, taper: false });
  // bedside table + the phone on its stand
  shape(ctx, rect(150, 1110, 130, 160), { fill: R.frame, line: 4, seed: 505, grain: 0.3 });
  ink(ctx, [[160, 1170], [270, 1170]], 3, { seed: 506, taper: false });
}
function phoneOnStand(ctx, glow, buzz = 0, t = 0) {
  const [x, y] = PHONE_AT, j = buzz ? (Math.floor(t * 24) % 2 ? 3 : -3) : 0;
  if (glow > 0) { ctx.save(); ctx.globalAlpha = 0.5 * glow; ctx.fillStyle = LIME; ctx.filter = 'blur(26px)'; ctx.beginPath(); ctx.arc(x, y, 70, 0, TAU); ctx.fill(); ctx.filter = 'none'; ctx.restore(); }
  shape(ctx, [[x - 26, y + 68], [x + 26, y + 68], [x + 14, y + 50], [x - 14, y + 50]], { fill: DARK, line: 0, off: [0, 0], grain: 0 });
  ctx.save(); ctx.translate(x + j, y); ctx.rotate(-0.06);
  shape(ctx, rrect(-34, -62, 68, 122, 12), { fill: DARK, line: 3.4, seed: 507, grain: 0.1 });
  shape(ctx, rrect(-27, -52, 54, 100, 6), { fill: glow > 0.5 ? '#EAF6C0' : '#2A3048', line: 0, off: [0, 0], grain: 0 });
  ctx.restore();
  if (buzz) for (const sx of [-1, 1]) ink(ctx, [[x + sx * 50, y - 30], [x + sx * 62, y - 10], [x + sx * 50, y + 10]], 3, { seed: 508, taper: false, color: day2ink(buzz) });
}
const day2ink = () => PAL.inkSoft;
function sleeper(ctx, t) {
  const breath = Math.sin(t * 2.0) * 3;
  shape(ctx, rect(300, 940, 40, 330), { fill: ROOM.night.frame, line: 4, seed: 510, grain: 0.3 });          // headboard
  shape(ctx, rect(300, 1120, 560, 90), { fill: ROOM.night.frame, line: 4, seed: 511, grain: 0.3 });          // bed base
  shape(ctx, rect(320, 1210, 22, 60), { fill: DARK, line: 0, off: [0, 0], grain: 0 }); shape(ctx, rect(828, 1210, 22, 60), { fill: DARK, line: 0, off: [0, 0], grain: 0 });
  shape(ctx, rrect(345, 1040, 150, 82, 34), { fill: OFF, line: 3.6, seed: 512, grain: 0.05 });               // pillow
  const pose = { x: 845, y: 1050, s: 0.84, view: 'front', look2: CAST.owner, face: 'neutral', blink: 1, shadow: false };
  ctx.save(); ctx.translate(pose.x, pose.y); ctx.rotate(-Math.PI / 2); ctx.translate(-pose.x, -pose.y); drawOwner(ctx, pose, t); ctx.restore();
  shape(ctx, spline([[480, 1128], [500, 1010 + breath], [640, 985 + breath], [800, 1000], [860, 1040], [860, 1128]], true, 6), { fill: PAL.mustard, line: 4, seed: 513, grain: 0.3, shade: [{ pts: rect(470, 1090, 400, 40), color: PAL.mustardD, alpha: 0.45 }] });
}
// a small shop that keeps the price list
function priceShop(ctx, x, gy, s, P, o = {}) {
  ctx.save(); ctx.translate(x, gy); ctx.scale(s, s);
  shape(ctx, rect(-105, -210, 210, 210), { fill: o.day ? PAL.mustardL : '#7A6A48', line: 4.2, seed: 520, grain: 0.3 });
  for (let i = 0; i < 6; i++) shape(ctx, [[-118 + i * 39.3, -214], [-118 + (i + 1) * 39.3, -214], [-118 + (i + 1) * 39.3, -176], [-118 + i * 39.3, -176]], { fill: i % 2 ? (o.lit ? LIME : '#8E9A4E') : OFF, line: 3, seed: 521 + i, grain: 0.1 });
  win(ctx, rect(-80, -150, 160, 70), o.lit || 0, P, 530, PAL.mustardL);
  shape(ctx, rect(-30, -70, 60, 70), { fill: P.door, line: 3.4, seed: 531, grain: 0.2 });
  shape(ctx, rrect(-80, -268, 160, 46, 10), { fill: OFF, line: 3, seed: 532, grain: 0.1 });
  text(ctx, 'PRICES', 0, -235, { font: '28px Slab', fill: DARK, align: 'center', track: 3 });
  ctx.restore();
}
function town(ctx, t, o = {}) {
  const P = o.day ? DAY : NIGHT, gy = o.gy || 1250;
  if (o.day) { plane(ctx, rect(0, 0, W, H), OFF, { grain: 0.15 }); } else { sky(ctx, NIGHT, t); moon(ctx, 790, 430, 46); }
  groundPlane(ctx, P, gy);
  inbox(ctx, 260, gy, 0.85, P, { hours: o.hours ?? 23, lit1: o.lit || 0, lit2: o.lit || 0, slotGlow: o.slotGlow });
  priceShop(ctx, 510, gy, 0.85, P, { lit: o.lit || 0, day: o.day });
  calendar(ctx, 752, gy, 0.8, P, { fill: o.fill, open: o.open, openSet: o.openSet });
}
const HELP = [{ cap: DARK, s: 1.0 }, { cap: PAL.coral, s: 0.92 }, { cap: PAL.mustard, s: 0.72 }];

// ---------- storybook narration: serif lines, no box, no speaker labels
let CH = null;
function captions(ctx, t, k, light) {
  if (k === 2) return;
  if (!CH) { CH = []; for (const l of ALL) { if (l.who !== 'narrator' || /^Send this/.test(l.text)) continue;
      let parts = l.text.split(/(?<=[.?!])\s+/); parts = parts.flatMap(p => p.length > 62 ? p.split(/(?<=,)\s+/) : [p]);
      const merged = []; for (const p of parts) { if (merged.length && (merged[merged.length - 1].length < 16 || merged[merged.length - 1].length + p.length < 34)) merged[merged.length - 1] += ' ' + p; else merged.push(p); }
      let c = 0; for (const p of merged) { const i = l.text.indexOf(p, c); CH.push({ text: p, start: l.start + l.dur * i / l.text.length, dur: l.dur * p.length / l.text.length }); c = i + p.length; } } }
  let cur = null; for (const l of CH) if (t >= l.start - 0.05 && t <= l.start + l.dur + 0.3) cur = l;
  if (!cur) return;
  const u = eo(seg(t, cur.start - 0.05, cur.start + 0.3));
  const f = fit(ctx, cur.text, '{px}px Serif', 58, 680, 2, 44);
  const lh = f.px * 1.12, y1 = 1476, y0 = y1 - f.lines.length * lh;
  ctx.save(); ctx.globalAlpha = u;
  f.lines.forEach((s, i) => { const y = y0 + (i + 1) * lh - 10 + (1 - u) * 8;
    ctx.save(); ctx.shadowColor = light ? 'rgba(244,241,234,.9)' : 'rgba(10,12,18,.85)'; ctx.shadowBlur = 18;
    text(ctx, s, 497, y, { font: f.font, fill: light ? DARK : OFF, align: 'center' }); ctx.restore(); });
  ctx.restore();
}
function cam(ctx, cx, cy, z) { ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); }

// ---------- scenes
function S1(ctx, t) {   // her room at eleven: she sleeps, the phone goes quiet
  const z = 1 + 0.9 * Math.pow(seg(t, SC[1] - 1.1, SC[1]), 2);
  ctx.save(); cam(ctx, PHONE_AT[0], PHONE_AT[1], z);
  room(ctx, t, ROOM.night, false); sleeper(ctx, t); phoneOnStand(ctx, seg(t, SC[1] - 0.9, SC[1] - 0.6));
  ctx.restore();
  text(ctx, 'The Night Shift', 497, 360, { font: '76px Serif', fill: OFF, align: 'center', alpha: eo(seg(t, 0.1, 0.7)) * (1 - seg(t, 3.6, 4.2)) });
  text(ctx, 'EPISODE ONE', 497, 410, { font: '600 24px Jost', fill: LIME, align: 'center', track: 6, alpha: eo(seg(t, 0.3, 0.9)) * (1 - seg(t, 3.6, 4.2)) });
}
function S2(ctx, t) {   // inside the phone: the little town is awake
  ctx.save(); cam(ctx, 497, 1250, lerp(1.06, 1, eo(seg(t, SC[1], SC[1] + 1.5))));
  town(ctx, t, { hours: 23 });
  ctx.restore();
}
function S3(ctx, t) {   // a letter falls into the Inbox; we read it
  const s0 = SC[2], l = ALL.find(l => l.sc === 2);
  ctx.save(); cam(ctx, 300, 1250, 1.12);
  const u = eio(seg(t, s0 - 0.3, s0 + 0.6));
  town(ctx, t, { hours: 23, slotGlow: u >= 1 && t < s0 + 1.1 });
  ctx.restore();
  if (u < 1) { const x = lerp(820, 300, u), y = lerp(260, 1250 - 92 * 0.85 * 1.12, u); ctx.save(); ctx.globalAlpha = 0.5; ink(ctx, [[x + 30, y - 30], [x + 160 * (1 - u) + 30, y - 200 * (1 - u) - 30]], 3, { seed: 540, taper: true, color: LIME }); ctx.restore(); letter(ctx, x, y, lerp(0.9, 0.4, u), -0.4); }
  // the letter, opened, with the customer's words
  const ou = back(seg(t, s0 + 0.1, s0 + 0.45), 1.6);
  if (ou > 0) {
    ctx.save(); ctx.translate(497, 330); ctx.scale(ou, ou); ctx.translate(-497, -330); ctx.rotate(-0.015);
    const f = fit(ctx, l.text, '{px}px Serif', 54, 560, 3, 40), lh = f.px * 1.15, h = f.lines.length * lh + 90;
    shape(ctx, rrect(170, 300, 660, h, 10), { fill: OFF, line: 3.6, seed: 541, grain: 0.1 });
    ink(ctx, [[170, 306], [497, 352], [830, 306]], 2.4, { seed: 542, taper: false, color: PAL.paperDD });
    const n = Math.floor(l.text.length * seg(t, l.start, l.start + l.dur * 0.95)); let left = n;
    f.lines.forEach((s, i) => { text(ctx, s.slice(0, Math.max(0, left)), 215, 300 + 50 + f.px * 0.85 + i * lh, { font: f.font, fill: DARK }); left -= s.length + 1; });
    text(ctx, '11:02 pm', 790, 300 + h - 22, { font: '500 22px Jost', fill: PAL.inkSoft, align: 'right' });
    ctx.restore();
  }
}
function S4(ctx, t) {   // the letters wait until morning... and walk away
  const s0 = SC[3], tw = at('walked away');
  sky(ctx, NIGHT, t); moon(ctx, 800, 430, 44);
  groundPlane(ctx, NIGHT, 1250);
  inbox(ctx, 330, 1250, 1.2, NIGHT, { hours: 23 + 7 * eio(seg(t, s0 + 0.5, tw - 0.3)) });
  [0, 1, 2].forEach(i => {
    const sx = 530 + i * 125, go = seg(t, tw - 0.9 + i * 0.35, tw + 1.4 + i * 0.35);
    const x = sx + eio(go) * 520, y = 1250 - 38 - (go > 0 ? 18 : 0);
    const wait = Math.sin(t * 1.4 + i) * 2;
    letter(ctx, x, y + wait - 10, 0.85, go > 0 ? 0 : (i - 1) * 0.08, { walk: go > 0 && go < 1 ? twos(t) * 14 + i : null, eyes: true, look: go > 0 ? 6 : (i === 1 ? -4 : 2) });
  });
}
function S5(ctx, t) {   // so the town hired a night shift
  const s0 = SC[4];
  sky(ctx, NIGHT, t); moon(ctx, 780, 430, 50);
  ctx.save(); cam(ctx, 497, 1250, lerp(1, 1.04, seg(t, s0, SC[5])));
  groundPlane(ctx, NIGHT, 1250);
  inbox(ctx, 497, 1250, 1.55, NIGHT, { hours: 23, lit1: seg(t, s0 + 0.3, s0 + 0.4), lit2: seg(t, s0 + 0.6, s0 + 0.7) });
  const roofY = 1250 - 252 * 1.55;
  [[-120, 0.8, 0], [0, 1.0, 1], [120, 1.2, 2]].forEach(([dx, d, i]) => {
    const u = back(seg(t, s0 + d, s0 + d + 0.35), 2.4); if (u <= 0) return;
    ctx.save(); ctx.translate(497 + dx, roofY); ctx.scale(1, u); helper(ctx, 0, 0, 1.25 * HELP[i].s, t, { cap: HELP[i].cap, ph: i, lantern: i === 1, wave: i === 2 && t > s0 + 1.7, armF: i === 1 ? 0.5 : undefined, look: [i === 0 ? 3 : -3, 0] }); ctx.restore();
  });
  ctx.restore();
}
function S6(ctx, t) {   // one opened the letter, one fetched the prices, the smallest ran the booking
  const t1 = at('One opened'), t2 = at('One fetched'), t3 = at('And the smallest'), tEnd = ALL.find(l => l.sc === 5).start + ALL.find(l => l.sc === 5).dur;
  const fills = [0, 0, 0, 0, 0, 0, 0, 0, 0]; fills[1] = eo(seg(t, tEnd - 0.5, tEnd - 0.2));
  town(ctx, t, { hours: 23.5, lit: 1, fill: fills, open: eo(seg(t, t3, t3 + 0.3)), openSet: [0, 1, 4, 5, 8] });
  const gy = 1250;
  // 1: opens the letter at the Inbox
  const op = back(seg(t, t1 + 0.1, t1 + 0.4), 1.8);
  helper(ctx, 170, gy + 30, 0.95 * HELP[0].s, t, { cap: HELP[0].cap, ph: 0, look: [4, -2], happy: t > t1 + 0.4, armF: -0.6 });
  if (op > 0 && t < t3 + 0.2) { ctx.save(); ctx.translate(200, gy - 210); ctx.scale(op, op); shape(ctx, rrect(-80, -50, 160, 100, 8), { fill: OFF, line: 3.2, seed: 560, grain: 0.05 });
    for (let i = 0; i < 3; i++) ink(ctx, [[-56, -22 + i * 22], [i === 2 ? 20 : 56, -22 + i * 22]], 3, { seed: 561 + i, taper: false, color: PAL.inkSoft }); ctx.restore(); }
  // 2: brings the prices out of the shop
  const ex = eo(seg(t, t2, t2 + 0.6));
  helper(ctx, 510, gy + 30 - (1 - ex) * 10, 0.95 * HELP[1].s, t, { cap: HELP[1].cap, ph: 1, walk: ex > 0 && ex < 1, happy: ex >= 1, armF: ex > 0 ? -1.2 : undefined });
  const card = back(seg(t, t2 + 0.4, t2 + 0.7), 2);
  if (card > 0) { ctx.save(); ctx.translate(560, gy - 420); ctx.scale(card, card); ctx.rotate(0.04);
    shape(ctx, rrect(-100, -80, 200, 160, 12), { fill: OFF, line: 3.4, seed: 570, grain: 0.05 });
    text(ctx, 'PRICES', 0, -38, { font: '28px Slab', fill: DARK, align: 'center', track: 2 });
    ['Braids', 'Cornrows', 'Twists'].forEach((s, i) => { text(ctx, s, -76, 2 + i * 30, { font: '500 22px Jost', fill: DARK }); ink(ctx, [[24, -6 + i * 30], [76, -6 + i * 30]], 3, { seed: 571 + i, taper: false, color: PAL.inkSoft }); });
    ctx.restore(); }
  // 3: the smallest runs the booking to the Calendar house
  const path = spline([[250, gy + 60], [450, gy + 96], [650, gy + 70], [752, gy + 30]], false, 12);
  const pu = eo(seg(t, t3, t3 + 0.5)); if (pu > 0) dashed(ctx, path, 5, 16, 12, 0, LIME, pu);
  const ru = seg(t, t3 + 0.3, tEnd - 0.5);
  if (t > t3 - 0.2) {
    const i = Math.min(path.length - 1, Math.floor(eio(ru) * (path.length - 1))), P = path[i];
    helper(ctx, P[0], P[1], 0.95 * HELP[2].s, t, { cap: HELP[2].cap, ph: 2, walk: ru > 0 && ru < 1, happy: ru >= 1, wave: ru >= 1, armF: ru < 1 ? -0.4 : undefined,
      hold: ru < 1 ? (c, hF) => letter(c, hF[0] + 8, hF[1] - 8, 0.36, 0.1) : null });
  }
  if (fills[1] > 0) { const k = back(fills[1], 2); ctx.save(); ctx.translate(752, gy - 330); ctx.scale(k, k);
    shape(ctx, rrect(-110, -34, 220, 68, 14), { fill: LIME, line: 3.4, seed: 580, grain: 0 }); text(ctx, 'Sat 10:00', 0, 13, { font: '600 36px Jost', fill: DARK, align: 'center' }); ctx.restore(); }
}
function S7(ctx, t) {   // morning: the phone buzzes. Saturday, ten o'clock. Braids. Booked.
  const s0 = SC[6], tb = at('her phone buzzed'), tk = at('Booked');
  room(ctx, t, ROOM.day, true);
  shape(ctx, rect(300, 940, 40, 330), { fill: ROOM.day.frame, line: 4, seed: 510, grain: 0.3 });
  shape(ctx, rect(300, 1120, 560, 90), { fill: ROOM.day.frame, line: 4, seed: 511, grain: 0.3 });
  shape(ctx, rect(320, 1210, 22, 60), { fill: DARK, line: 0, off: [0, 0], grain: 0 }); shape(ctx, rect(828, 1210, 22, 60), { fill: DARK, line: 0, off: [0, 0], grain: 0 });
  shape(ctx, rrect(345, 990, 150, 82, 34), { fill: OFF, line: 3.6, seed: 512, grain: 0.05 });
  const up = eo(seg(t, tb + 0.2, tb + 0.9));
  const pose = { x: 560, y: 1400 - up * 24, s: 1.0, view: 'front', look2: CAST.owner, face: t > tk ? 'happy' : (up > 0.5 ? 'wow' : 'neutral'), blink: blinkAt(t, 0.7), shadow: false, look: [3, 8] };
  pose.armF = ik(pose, 'F', [72, -282], -1); pose.handF = 'grip';
  pose.prop = { kind: 'phone', hand: 'F', dx: 8, dy: -34, rot: -0.15, screen: '#EAF6C0' };
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 1150); ctx.clip(); drawOwner(ctx, pose, t); ctx.restore();
  shape(ctx, spline([[300, 1140], [480, 1112], [700, 1118], [860, 1140], [860, 1215], [300, 1215]], true, 6), { fill: PAL.mustard, line: 4, seed: 590, grain: 0.3 });
  phoneOnStand(ctx, 0);
  // the notification
  const nu = back(seg(t, tb, tb + 0.35), 1.8);
  if (nu > 0) { ctx.save(); ctx.translate(497, 400); ctx.scale(nu, nu);
    shape(ctx, rrect(-300, -70, 600, 150, 26), { fill: OFF, line: 3.6, seed: 591, grain: 0.05 });
    shape(ctx, rrect(-270, -40, 90, 90, 20), { fill: LIME, line: 3, seed: 592, grain: 0 });
    ink(ctx, [[-246, 4], [-232, 18], [-206, -10]], 5, { seed: 593, taper: false });
    text(ctx, 'New booking', -150, -6, { font: '600 34px Jost', fill: DARK });
    text(ctx, 'Saturday 10:00 · Braids', -150, 40, { font: '500 30px Jost', fill: PAL.inkSoft, alpha: seg(t, at('Saturday') - 0.1, at('Saturday') + 0.2) });
    ctx.restore(); }
  if (t > tk) { const k = 1 + 0.5 * (1 - eo(clamp(seg(t, tk, tk + 0.25) * 3))); ctx.save(); ctx.translate(690, 640); ctx.rotate(-0.12); ctx.scale(k, k); ctx.globalAlpha = clamp(seg(t, tk, tk + 0.2) * 4);
    ctx.strokeStyle = LIMED; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(-120, -50, 240, 92, 12); ctx.stroke(); text(ctx, 'BOOKED', 0, 18, { font: '56px Slab', fill: LIMED, align: 'center' }); ctx.restore(); }
}
function S8(ctx, t) {   // she never found out who answered. CTA.
  const l = ALL.find(l => /^Send this/.test(l.text));
  const z = lerp(1.0, 1.05, seg(t, SC[7], DUR()));
  ctx.save(); cam(ctx, 497, 1250, z);
  plane(ctx, rect(0, 0, W, H), OFF, { grain: 0.15 });
  groundPlane(ctx, DAY, 1300);
  calendar(ctx, 497, 1300, 1.2, DAY, { fill: [0, 1, 0, 0, 1, 0, 0, 0, 1] });
  const roof = 1300 - 315 * 1.2;
  [-110, 0, 110].forEach((dx, i) => helper(ctx, 497 + dx, roof, 0.85 * HELP[i].s + 0.1, t, { sleep: true }));
  ctx.restore();
  const head = l.text, f = fit(ctx, head, '{px}px Serif', 80, 700, 3, 60), lh = f.px * 1.1;
  let k = 0;
  f.lines.forEach((ln, li) => {
    let x = 497 - measure(ctx, ln, f.font) / 2; const y = 380 + li * lh;
    for (const w of ln.split(' ')) {
      const idx = head.indexOf(w, k); k = idx + w.length; const tw = l.start + l.dur * idx / head.length;
      const a = eo(seg(t, tw - 0.06, tw + 0.18)), hl = /midnight/.test(w);
      if (hl && a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = LIME; ctx.beginPath(); ctx.roundRect(x - 8, y - f.px * 0.78, measure(ctx, w, f.font) + 12, f.px * 0.98, 10); ctx.fill(); ctx.restore(); }
      text(ctx, w, x, y + (1 - a) * 10, { font: f.font, fill: DARK, alpha: a });
      x += measure(ctx, w + ' ', f.font);
    }
  });
  const hu = eo(seg(t, l.start + l.dur + 0.1, l.start + l.dur + 0.5));
  if (hu > 0) { ctx.save(); ctx.globalAlpha = hu; shape(ctx, rrect(277, 1380, 440, 88, 18), { fill: DARK, line: 0, off: [0, 0], grain: 0 });
    text(ctx, '@moodbod.agency', 497, 1438, { font: '600 42px Jost', fill: LIME, align: 'center' }); ctx.restore(); }
}
const SCENES = [S1, S2, S3, S4, S5, S6, S7, S8];
const LIGHT = [false, false, false, false, false, false, true, true];

export function renderFilm(ctx, t, Q) {
  setClock(t);
  let k = 0; for (let i = 0; i < SC.length; i++) if (t >= SC[i] - 0.15) k = i;
  SCENES[k](ctx, t);
  const u = seg(t, SC[k] - 0.15, SC[k] + 0.25);
  const c = k === 1 ? [PHONE_AT[0], PHONE_AT[1]] : [497, 900];
  if (k > 0 && u < 1) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(c[0], c[1], 2000 * eo(u), 0, TAU, true); ctx.clip(); SCENES[k - 1](ctx, t); ctx.restore(); }
  captions(ctx, t, k, LIGHT[k]);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.2; ctx.fillStyle = pat(ctx, 'pf'); ctx.fillRect(0, 0, W, H); ctx.restore();
  if (Q && Q.get('safe') === '1') { ctx.save(); ctx.strokeStyle = 'rgba(255,0,0,.8)'; ctx.lineWidth = 3; ctx.strokeRect(132, 250, 730, 1250); ctx.restore(); }
}
