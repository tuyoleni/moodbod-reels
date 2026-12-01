"""Cinematic scene engine: full-bleed layered sets (720x1280), parallax drift, camera moves, silhouette reveals, FX.
Used by make_reel.py for scene type "cinema". All art is generated SVG (no photos, no real likenesses)."""
import random, math, re
import chars as C
from icons import icon_at

W, H = 720, 1280
SKY = {
 "dusk":  [("0","#10123a"),("45","#4b2a70"),("80","#ff7a5c"),("100","#ffbd75")],
 "night": [("0","#05071c"),("60","#161b46"),("100","#2b2a66")],
 "alert": [("0","#12040a"),("55","#4a0d16"),("100","#a3202b")],
 "day":   [("0","#7fc4ff"),("100","#e9f6ff")],
 "warm":  [("0","#1d1530"),("100","#4a2b49")],
}

def _sky(kind, h=H):
    st = "".join(f"<stop offset='{o}%' stop-color='{c}'/>" for o, c in SKY[kind])
    return f"<linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'>{st}</linearGradient>"

def skyline(seed, base, hmin, hmax, col, lit="#ffd27a", dens=.35, x0=-120, x1=860, wmin=34, wmax=86, flick=6):
    r = random.Random(seed); x = x0; out = []; fl = 0
    while x < x1:
        w = r.randint(wmin, wmax); h = r.randint(hmin, hmax)
        out.append(f"<rect x='{x}' y='{base-h}' width='{w}' height='{h+400}' fill='{col}'/>")
        if r.random() < .25:  # antenna
            out.append(f"<rect x='{x+w//2-1}' y='{base-h-r.randint(14,40)}' width='2' height='40' fill='{col}'/>")
        for wy in range(base - h + 12, base - 6, 15):
            for wx in range(x + 7, x + w - 8, 12):
                if r.random() < dens:
                    a = r.choice((.95, .75, .55))
                    anim = ""
                    if fl < flick and r.random() < .06:
                        fl += 1; anim = f" style='animation:pulse2 {r.uniform(1.2,2.6):.1f}s ease-in-out infinite'"
                    out.append(f"<rect x='{wx}' y='{wy}' width='6' height='9' fill='{lit}' opacity='{a}'{anim}/>")
        x += w + r.randint(0, 6)
    return "".join(out)

def drift(k, inner, dur, dx):
    return f"<g style='animation:dr{k} {dur:.2f}s linear both'>{inner}</g><style>@keyframes dr{k}{{from{{transform:translateX(0)}}to{{transform:translateX({dx}px)}}}}</style>"

def stars(n=46, seed=3):
    r = random.Random(seed)
    return "".join(f"<circle cx='{r.randint(0,W)}' cy='{r.randint(0,520)}' r='{r.choice((.8,1.1,1.5))}' fill='#fff' opacity='{r.uniform(.4,.95):.2f}' style='animation:pulse2 {r.uniform(1.5,3.5):.1f}s ease-in-out infinite'/>" for _ in range(n))

def bokeh(n=14, seed=9, cols=("#ffb36b", "#ff7a8c", "#7ad7ff")):
    r = random.Random(seed)
    return "".join(f"<circle cx='{r.randint(0,W)}' cy='{r.randint(700,1250)}' r='{r.randint(14,42)}' fill='{r.choice(cols)}' opacity='{r.uniform(.07,.2):.2f}'/>" for _ in range(n))

# ---------------------------------------------------------------- sets
def set_city(sc, dur):
    sky = sc.get("sky", "dusk")
    g = f"<rect width='{W}' height='{H}' fill='url(#sky)'/>"
    if sky in ("dusk", "night", "alert"): g += stars(40 if sky != "alert" else 14)
    g += "<circle cx='540' cy='300' r='150' fill='url(#moonglow)'/><circle cx='540' cy='300' r='44' fill='#fff6df'/><circle cx='554' cy='290' r='40' fill='url(#sky)' opacity='0'/>" if sc.get("moon", True) else ""
    g += drift(1, skyline(11, 820, 120, 330, "#2b2257" if sky != "alert" else "#3a0f1d", dens=.18, wmin=44, wmax=90, flick=2), dur, -10)
    g += drift(2, skyline(23, 960, 150, 420, "#171238" if sky != "alert" else "#240a14", dens=.3, flick=5), dur, -26)
    # hero tower (lit office floor) centre-right
    tx = sc.get("tower_x", 250)
    tower = (f"<rect x='{tx}' y='330' width='230' height='900' fill='#0b0a22'/><rect x='{tx+6}' y='330' width='218' height='6' fill='#ff6a5a' opacity='.9' style='animation:pulse2 1.1s ease-in-out infinite'/>")
    for fy in range(360, 1180, 38):
        for fx in range(tx + 14, tx + 214, 26):
            lit = (fy * 7 + fx * 3) % 5 != 0
            tower += f"<rect x='{fx}' y='{fy}' width='16' height='22' fill='{'#ffdc8a' if lit else '#1c1a45'}' opacity='{.9 if lit else 1}'/>"
    # the "one lit window" the camera pushes into
    wx, wy = tx + 92, 548
    tower += (f"<rect x='{wx-6}' y='{wy-6}' width='44' height='46' fill='#ffcf6b' opacity='.22' style='animation:pulse2 1.6s ease-in-out infinite'/><rect x='{wx}' y='{wy}' width='32' height='34' fill='#fff1b8'/>"
              f"<path d='M{wx+10} {wy+34} v-14 q6 -10 12 0 v14z' fill='#0b0a22'/>")
    g += drift(3, tower, dur, -44)
    g += drift(4, skyline(37, 1180, 170, 470, "#0a081f", dens=.22, wmin=50, wmax=110, flick=4), dur, -70)
    g += f"<rect y='1120' width='{W}' height='160' fill='#05040f'/><rect y='1120' width='{W}' height='4' fill='#ff7a5c' opacity='.5'/>" + bokeh()
    return g

def set_boardroom(sc, dur):
    g = f"<rect width='{W}' height='{H}' fill='#0c1a22'/>"
    # window with city
    g += "<clipPath id='win'><rect x='20' y='130' width='390' height='520'/></clipPath><g clip-path='url(#win)'>"
    g += f"<rect x='20' y='130' width='390' height='520' fill='url(#sky)'/>"
    g += drift(1, skyline(5, 560, 90, 230, "#2b2257", dens=.25, x0=-60, x1=480, flick=2), dur, -12)
    g += drift(2, skyline(8, 650, 120, 330, "#151034", dens=.35, x0=-60, x1=480, flick=3), dur, -30) + "</g>"
    g += "<g stroke='#06141b' stroke-width='10' fill='none'><rect x='20' y='130' width='390' height='520'/><path d='M150 130 V650 M280 130 V650 M20 390 H410'/></g>"
    # screen with falling chart
    sx, sy, sw, sh = 440, 210, 250, 300
    g += f"<rect x='{sx-8}' y='{sy-8}' width='{sw+16}' height='{sh+16}' rx='10' fill='#05090d' stroke='#25404d' stroke-width='3'/><rect x='{sx}' y='{sy}' width='{sw}' height='{sh}' fill='#0e1c26'/>"
    for i in range(1, 5): g += f"<path d='M{sx} {sy+i*60} H{sx+sw}' stroke='#27404d' stroke-width='1.5'/>"
    pts = [(0,.18),(.15,.2),(.3,.15),(.45,.34),(.6,.5),(.75,.62),(.9,.84),(1,.92)]
    d = "M" + " L".join(f"{sx+12+(sw-24)*a:.0f} {sy+sh*b:.0f}" for a, b in pts)
    g += f"<path d='{d}' fill='none' stroke='#ff5c6b' stroke-width='6' stroke-linecap='round' stroke-linejoin='round' pathLength='1' stroke-dasharray='1' style='animation:draw 2.2s ease-out .5s both'/>"
    g += f"<text x='{sx+16}' y='{sy+34}' font-size='24' font-weight='800' fill='#ff8a95' font-family='Inter,sans-serif'>{sc.get('screen','▼ 50%')}</text>"
    # pendant lamps
    for lx in (120, 360, 600):
        g += f"<path d='M{lx} 0 V90' stroke='#05090d' stroke-width='3'/><path d='M{lx-34} 118 Q{lx} 70 {lx+34} 118Z' fill='#1b2a33'/><path d='M{lx-30} 120 L{lx-150} 520 L{lx+150} 520 L{lx+30} 120Z' fill='url(#beam)' opacity='.55'/>"
    # long table front (drawn later over characters via 'front')
    return g

def front_boardroom(sc):
    return (f"<path d='M-20 830 L740 830 L760 1280 L-40 1280Z' fill='#1a2430'/><path d='M-20 830 L740 830' stroke='#7fa6bb' stroke-width='4' opacity='.8'/>"
            f"<path d='M-20 840 L740 840 L742 880 L-22 880Z' fill='#fff' opacity='.05'/>"
            f"<rect x='80' y='760' width='86' height='60' rx='6' fill='#10161d' stroke='#2c3a47' stroke-width='3'/><rect x='88' y='766' width='70' height='46' fill='#1d3b52'/>"
            f"<rect x='520' y='772' width='34' height='50' rx='7' fill='#0d1318' stroke='#2c3a47' stroke-width='2'/>")

def set_hall(sc, dur):
    g = f"<rect width='{W}' height='{H}' fill='#06060d'/>"
    # corridor perspective
    g += "<path d='M0 0 L250 330 L470 330 L720 0Z' fill='#0d0d1a'/><path d='M0 1280 L250 900 L470 900 L720 1280Z' fill='#101022'/><path d='M0 0 L250 330 L250 900 L0 1280Z' fill='#0a0a14'/><path d='M720 0 L470 330 L470 900 L720 1280Z' fill='#0a0a14'/>"
    for i in range(1, 7):
        t = i / 7; y = 330 - 330 * t * .0
    # floor lines
    for i in range(-4, 5):
        g += f"<path d='M{360+i*28} 900 L{360+i*190} 1280' stroke='#2a2a55' stroke-width='2' opacity='.5'/>"
    # door light
    g += "<rect x='250' y='330' width='220' height='570' fill='url(#door)'/><rect x='250' y='330' width='220' height='570' fill='none' stroke='#fff3d0' stroke-width='4' opacity='.9'/>"
    g += "<path d='M310 900 L120 1280 L600 1280 L410 900Z' fill='#ffe9b0' opacity='.18' style='animation:pulse2 2.4s ease-in-out infinite'/>"
    g += "<path d='M300 330 L-100 -120 L120 -200 L420 330Z' fill='#fff3d0' opacity='.10'/><path d='M420 330 L820 -120 L600 -200 L300 330Z' fill='#fff3d0' opacity='.10'/>"
    # drifting dust
    r = random.Random(4)
    g += "".join(f"<circle cx='{r.randint(100,620)}' cy='{r.randint(300,1000)}' r='{r.choice((1.5,2,3))}' fill='#fff1c9' opacity='{r.uniform(.2,.6):.2f}' style='animation:bob {r.uniform(1.4,2.8):.1f}s ease-in-out infinite'/>" for _ in range(40))
    return g

def set_office(sc, dur):
    g = f"<rect width='{W}' height='{H}' fill='url(#sky)'/>"
    g += "<clipPath id='win'><rect x='360' y='170' width='320' height='420'/></clipPath><g clip-path='url(#win)'><rect x='360' y='170' width='320' height='420' fill='#1b1f4f'/>"
    g += skyline(7, 590, 80, 240, "#241d57", dens=.3, x0=340, x1=700, flick=3) + skyline(9, 640, 120, 300, "#120e33", dens=.35, x0=340, x1=700, flick=3) + "</g>"
    g += "<g stroke='#120c1f' stroke-width='9' fill='none'><rect x='360' y='170' width='320' height='420'/><path d='M520 170 V590 M360 380 H680'/></g>"
    g += f"<ellipse cx='150' cy='520' rx='240' ry='300' fill='url(#lamp)'/>"
    g += "<rect x='40' y='300' width='8' height='260' fill='#0d0a16'/><path d='M0 300 Q44 240 90 300Z' fill='#f6c36b'/>"
    return g

def front_office(sc):
    return (f"<rect x='-20' y='930' width='760' height='360' fill='#171021'/><rect x='-20' y='926' width='760' height='10' fill='#3b2d52'/>"
            f"<path d='M150 940 L560 940 L590 1010 L120 1010Z' fill='#cfd3e6'/><rect x='170' y='700' width='360' height='240' rx='10' fill='#0f1220' stroke='#cfd3e6' stroke-width='6'/>"
            f"<rect x='182' y='712' width='336' height='216' fill='#1c2a4a'/>"
            + "".join(f"<rect x='200' y='{730+i*34}' width='{[220,170,250,140,200][i]}' height='10' rx='5' fill='#7fb0ff' opacity='.55'/>" for i in range(5)))


# --- customer-support floor (rows of desks, ceiling light panels, wall dashboard). sc: staffed (bool), screen (text), screen_sub, lights_off
def _bust(x, y, s, skin, shirt, expr, hair, d):
    sk = C.SKIN[skin]; sh = C.SHIRT[shirt]; back, cap = C._hair(hair)
    g = (f"{back}<path d='M14 110 Q14 62 50 60 Q86 62 86 110Z' fill='{sh}' stroke='{C.INK}' stroke-width='3'/>"
         f"<rect x='45' y='44' width='10' height='14' fill='{sk}' stroke='{C.INK}' stroke-width='3'/>"
         f"<circle cx='50' cy='30' r='18' fill='{sk}' stroke='{C.INK}' stroke-width='3'/>{cap}{C.face(expr)}"
         f"<path d='M31 30 Q31 6 50 6 Q69 6 69 30' fill='none' stroke='#1c2033' stroke-width='4'/><rect x='27' y='24' width='8' height='14' rx='3' fill='#1c2033'/><rect x='65' y='24' width='8' height='14' rx='3' fill='#1c2033'/><path d='M31 36 Q34 46 44 44' fill='none' stroke='#1c2033' stroke-width='3'/>")
    return (f"<g transform='translate({x},{y}) scale({s})'><g style='opacity:0;animation:fu .45s ease {d:.2f}s both'>"
            f"<g style='animation:bob 1.9s ease-in-out {d+.4:.2f}s infinite'>{g}</g></g></g>")

def set_callcenter(sc, dur):
    staffed = sc.get("staffed", False); off = sc.get("lights_off", False)
    g = f"<rect width='{W}' height='{H}' fill='{'#0a0f1c' if not staffed else '#1a1630'}'/>"
    # ceiling panels in perspective
    for row, (y, w, h) in enumerate(((60, 150, 26), (150, 120, 20), (220, 96, 15), (272, 76, 11))):
        for k in (-1, 0, 1):
            cx = 360 + k * (w + 60 - row * 12)
            anim = f"animation:pulse2 {1.1+row*.3:.1f}s steps(2) infinite" if (off and k == 1) else ""
            col = '#cfe6ff' if not staffed else '#ffe6b0'
            g += f"<rect x='{cx-w/2:.0f}' y='{y}' width='{w}' height='{h}' rx='3' fill='{col}' opacity='{.25 if off else .85}' style='{anim}'/>"
    # back wall + dashboard screen
    g += "<rect x='0' y='300' width='720' height='420' fill='#111a2c'/>" if not staffed else "<rect x='0' y='300' width='720' height='420' fill='#241d3d'/>"
    sx, sy, sw, sh = 150, sc.get('sy', 430), 420, 230
    g += f"<rect x='{sx-10}' y='{sy-10}' width='{sw+20}' height='{sh+20}' rx='12' fill='#04070d' stroke='#2a3b55' stroke-width='3'/><rect x='{sx}' y='{sy}' width='{sw}' height='{sh}' fill='#0b1830'/>"
    g += icon_at(sc.get("screen_icon", "bot"), sx + 24, sy + 26, 64, "#7fe0ff", 2) 
    g += f"<text x='{sx+104}' y='{sy+82}' font-size='56' font-weight='800' fill='#e8f6ff' font-family='Inter,sans-serif'>{sc.get('screen','')}</text>"
    g += f"<text x='{sx+26}' y='{sy+140}' font-size='24' font-weight='700' fill='#7fa7c9' font-family='Inter,sans-serif'>{sc.get('screen_sub','')}</text>"
    g += f"<rect x='{sx+26}' y='{sy+170}' width='{sw-52}' height='18' rx='9' fill='#13243f'/><rect x='{sx+26}' y='{sy+170}' width='{sw-52}' height='18' rx='9' fill='{sc.get('bar_col','#7fe0ff')}' style='transform-box:fill-box;transform-origin:left;animation:grow 2.6s cubic-bezier(.3,.1,.2,1) .4s both'/>"
    g += f"<circle cx='{sx+sw-28}' cy='{sy+28}' r='8' fill='#ff4a5a' style='animation:pulse2 1s ease-in-out infinite'/>"
    # floor
    g += f"<path d='M0 700 L720 700 L720 1280 L0 1280Z' fill='{'#0d1322' if not staffed else '#221a33'}'/>"
    for i in range(-5, 6): g += f"<path d='M{360+i*40} 700 L{360+i*260} 1280' stroke='#ffffff' stroke-width='1.5' opacity='.05'/>"
    # rows of desks, back to front
    r = random.Random(12); skins = "abcde"; shirts = ["blue", "pink", "lime", "cream", "teal", "lav", "white", "camel"]; hairs = ["short", "bun", "long", "afro", "short"]
    exprs = sc.get("expr", "smile")
    for row, (y, s, xs) in enumerate(((735, .55, (110, 255, 400, 545)), (830, .78, (60, 260, 460, 660)), (990, 1.08, (90, 380, 670)))):
        for j, x in enumerate(xs):
            dw = 170 * s; mon = f"#{'7fe0ff' if not staffed else 'ffd27a'}"
            if staffed:
                g += _bust(x - 50 * s, y - 100 * s, s, r.choice(skins), r.choice(shirts), exprs, r.choice(hairs), .3 + row * .25 + j * .12)
            else:  # empty office chair
                g += f"<path d='M{x-30*s:.0f} {y-80*s:.0f} q{30*s:.0f} {-22*s:.0f} {60*s:.0f} 0 v{60*s:.0f} h{-60*s:.0f}z' fill='#1b2740' stroke='#2e3f5e' stroke-width='2'/>"
            # desk top + monitor (seen from behind, glow spills up)
            g += f"<ellipse cx='{x}' cy='{y-10*s:.0f}' rx='{dw*.55:.0f}' ry='{30*s:.0f}' fill='{mon}' opacity='.10'/>"
            g += f"<rect x='{x-dw/2:.0f}' y='{y:.0f}' width='{dw:.0f}' height='{16*s:.0f}' rx='3' fill='#2b3550'/><rect x='{x-dw/2+6:.0f}' y='{y+16*s:.0f}' width='{dw-12:.0f}' height='{60*s:.0f}' fill='#161d30'/>"
            g += f"<rect x='{x+dw*.12:.0f}' y='{y-58*s:.0f}' width='{62*s:.0f}' height='{46*s:.0f}' rx='3' fill='#0e1424' stroke='#3a4868' stroke-width='2'/><rect x='{x+dw*.12+28*s:.0f}' y='{y-12*s:.0f}' width='{6*s:.0f}' height='{12*s:.0f}' fill='#3a4868'/>"
            if not staffed: g += icon_at("bot", x - 22 * s, y - 52 * s, 30 * s, "#7fe0ff", 2, f"animation:pulse2 {1.4+j*.2:.1f}s ease-in-out infinite")
    return g

# --- customer at night on the bed, lit by the phone
def set_bedroom(sc, dur):
    g = f"<rect width='{W}' height='{H}' fill='#0a0b1d'/>"
    g += "<clipPath id='bwin'><rect x='390' y='190' width='260' height='340'/></clipPath><g clip-path='url(#bwin)'><rect x='390' y='190' width='260' height='340' fill='url(#sky)'/>" + stars(22, 8) + "<circle cx='560' cy='270' r='30' fill='#fff6df'/>" + skyline(14, 540, 40, 150, "#16143a", dens=.25, x0=380, x1=660, flick=2) + "</g>"
    g += "<g stroke='#05060f' stroke-width='9' fill='none'><rect x='390' y='190' width='260' height='340'/><path d='M520 190 V530'/></g>"
    g += "<path d='M380 180 Q420 380 372 560 L340 560 Q380 380 350 180Z' fill='#3a2a5c' opacity='.8'/>"
    g += "<rect x='0' y='640' width='720' height='640' fill='#0f1026'/>"
    # bed
    g += "<rect x='-20' y='860' width='620' height='420' rx='30' fill='#2b2f5a'/><rect x='-20' y='840' width='620' height='60' rx='26' fill='#3d4378'/><rect x='30' y='790' width='200' height='80' rx='34' fill='#e9e6f5' opacity='.85'/>"
    # bedside lamp off, clock
    g += "<rect x='600' y='860' width='120' height='300' fill='#1a1838'/><rect x='605' y='820' width='90' height='40' rx='6' fill='#0a0a18'/>"
    g += f"<text x='650' y='848' text-anchor='middle' font-size='22' font-weight='800' fill='#ff5c6b' font-family='Inter,sans-serif' style='animation:pulse2 1s steps(2) infinite'>{sc.get('clock','02:14')}</text>"
    # phone glow on the person
    g += f"<ellipse cx='{sc.get('glow_x',300)}' cy='{sc.get('glow_y',760)}' rx='220' ry='200' fill='#7fc6ff' opacity='.16' style='animation:pulse2 2.2s ease-in-out infinite'/>"
    return g

SETS = {"city": (set_city, None), "boardroom": (set_boardroom, front_boardroom), "hall": (set_hall, None), "office": (set_office, front_office), "callcenter": (set_callcenter, None), "bedroom": (set_bedroom, None)}

# ---------------------------------------------------------------- fx
def fx_speed(cx, cy, delay=0, col="#fff", n=44, r0=170, r1=700, seed=2):
    r = random.Random(seed); L = ""
    for i in range(n):
        a = 2 * math.pi * i / n + r.uniform(-.03, .03); a0 = r.uniform(r0, r0 + 120); a1 = r.uniform(r1 * .7, r1)
        L += f"<path d='M{cx+math.cos(a)*a0:.0f} {cy+math.sin(a)*a0:.0f} L{cx+math.cos(a)*a1:.0f} {cy+math.sin(a)*a1:.0f}' stroke='{col}' stroke-width='{r.choice((2,3,4,6))}' stroke-linecap='round'/>"
    return f"<g opacity='0' style='transform-origin:{cx}px {cy}px;transform-box:view-box;animation:spd .5s steps(2) {delay}s 3 both, spdjit .12s steps(2) {delay}s infinite'>{L}</g>"

def fx_rain(n=70, seed=1, col="#cfe4ff"):
    r = random.Random(seed); L = ""
    for _ in range(n):
        x = r.randint(-60, W + 60); y = r.randint(-80, H); ln = r.randint(34, 70)
        L += f"<path d='M{x} {y} l-8 {ln}' stroke='{col}' stroke-width='{r.choice((1.2,1.8,2.4))}' opacity='{r.uniform(.2,.5):.2f}' style='animation:rain {r.uniform(.45,.8):.2f}s linear -{r.uniform(0,.8):.2f}s infinite'/>"
    return L

def fx_papers(n=16, seed=5):
    r = random.Random(seed); L = ""
    for _ in range(n):
        x = r.randint(40, 680); d = r.uniform(0, 1.6); sp = r.uniform(2.2, 3.6)
        L += f"<g style='transform:translate({x}px,-60px)'><rect width='34' height='44' rx='3' fill='#fff' opacity='.9' style='transform-box:fill-box;transform-origin:center;animation:paperfall {sp:.1f}s ease-in {d:.1f}s infinite'/></g>"
    return L

def fx_embers(n=26, seed=6, col="#ffb36b"):
    r = random.Random(seed)
    return "".join(f"<circle cx='{r.randint(0,W)}' cy='{r.randint(900,1300)}' r='{r.choice((2,3,4))}' fill='{col}' style='animation:ember {r.uniform(2,4):.1f}s ease-out -{r.uniform(0,3):.1f}s infinite'/>" for _ in range(n))

def fx_alert(): return f"<rect width='{W}' height='{H}' fill='#ff2a3d' opacity='0' style='animation:alertp 1s ease-in-out infinite'/>"

def fx_cards(cards, cx, cy):
    out = ""
    pos = [(-185,-215,-7),(150,-250,6),(-205,-20,5),(185,-30,-6),(0,-340,-3),(0,90,2)]
    for i, cd in enumerate(cards):
        ic, label = cd[0], cd[1]; badge = cd[2] if len(cd) > 2 else "lock"; bcol = {"lock": "#e5322d", "bot": "#1c8a4c", "headset": "#7a3fd1"}.get(badge, "#1c2033")
        dx, dy, rot = pos[i % len(pos)]; x = cx + dx - 70; y = cy + dy
        out += (f"<g style='transform-origin:{x+70}px {y}px;transform-box:view-box;animation:fu .5s ease {.4+i*.25}s both'><g style='transform-origin:{x+70}px {y}px;transform-box:view-box;animation:wob {2.2+i*.3:.1f}s ease-in-out infinite'>"
                f"<path d='M{x+70} {y} L{x+70} -60' stroke='#8d86b8' stroke-width='2' opacity='.6'/>"
                f"<g transform='rotate({rot} {x+70} {y})'><rect x='{x}' y='{y}' width='140' height='84' rx='16' fill='#ffffff' opacity='.94' stroke='#1c2033' stroke-width='3'/>"
                f"{icon_at(ic, x+14, y+16, 30, '#1c2033', 2.4)}<text x='{x+52}' y='{y+40}' font-size='22' font-weight='800' fill='#1c2033' font-family='Inter,sans-serif'>{label}</text>"
                f"<rect x='{x+14}' y='{y+58}' width='84' height='8' rx='4' fill='#d7d9e8'/>{icon_at(badge, x+108, y+50, 24, bcol, 2.6)}</g></g></g>")
    return out


def fx_bubbles(msgs, x0, y0, w=360):
    out = ""; y = y0
    for m in msgs:
        me = m.get("from") == "me"; txt = m["text"]; lines = []; cur = ""
        for wd in txt.split():
            if len(cur) + len(wd) + 1 > int((w - 40) / 14): lines.append(cur); cur = wd
            else: cur = (cur + " " + wd).strip()
        lines.append(cur); h = 22 + 32 * len(lines)
        bw = min(w, max(len(l) for l in lines) * 14 + 40); x = x0 + (w - bw if me else 0)
        fill = "#1FA855" if me else ("#fff" if not m.get("bad") else "#ffe1e1"); col = "#fff" if me else "#111"
        t = "".join(f"<tspan x='{x+20}' dy='{0 if i==0 else 32}'>{l}</tspan>" for i, l in enumerate(lines))
        out += (f"<g style='opacity:0;animation:fu .35s ease {m.get('d',0)}s both'><rect x='{x}' y='{y}' width='{bw}' height='{h}' rx='20' fill='{fill}' stroke='{'#e5322d' if m.get('bad') else '#111'}' stroke-width='3'/>"
                f"<text x='{x+20}' y='{y+38}' font-size='25' font-weight='700' fill='{col}' font-family='Inter,sans-serif'>{t}</text></g>")
        y += h + 14
    return out

# ---------------------------------------------------------------- cast
def cast_svg(cast, dur):
    out = ""
    for i, c in enumerate(cast):
        s = c.get("s", 1.9); x = c["x"]; y = c["y"]; d = c.get("d", .3)
        inner = C.person(c.get("skin", "a"), c.get("shirt", "suit"), c.get("pose", "stand"), c.get("expr", "calm"), None, False, c.get("hair", "short"), False, c.get("dress"), c.get("anim"), c.get("expr2"), c.get("expr2_at", 0), c.get("sweat", False), c.get("hairc"))
        if c.get("tie"): inner += f"<path d='M50 56 L45 64 L50 100 L55 64Z' fill='{c['tie']}' stroke='{C.INK}' stroke-width='2'/><path d='M43 55 L50 66 L57 55' fill='#fff' stroke='{C.INK}' stroke-width='2'/>"
        if c.get("sil"):  # backlit silhouette -> reveal to colour
            r = c["reveal"]
            pct=int(100*r/(r+.4))
            inner = (f"<style>@keyframes sil{i}{{0%,{pct}%{{filter:brightness(0)}}100%{{filter:brightness(1)}}}}</style><g style='animation:sil{i} {r+.4:.2f}s linear both'>{inner}</g>")
        glow = c.get("glow", "#000")
        ent = {"fade": f"animation:fu .6s ease {d}s both", "pop": f"animation:pop .5s ease {d}s both", "walk": f"animation:walk {c.get('walk',2.6)}s cubic-bezier(.3,.1,.3,1) {d}s both"}[c.get("enter", "fade")]
        shake = f"<g style='transform-box:fill-box;transform-origin:center bottom;animation:jolt .5s linear {c['jolt']}s both'>{inner}</g>" if c.get("jolt") else inner
        body = f"<g style='animation:bob 1.7s ease-in-out {d+.5}s infinite;filter:drop-shadow(0 0 22px {glow})'>{shake}</g>"
        out += C.actor(x, y, s, ent + ";transform-box:fill-box", body, c.get("flip", False), chk=False)
    return out

KEY = """
@keyframes spd{0%{opacity:0}30%{opacity:.85}100%{opacity:0}}
@keyframes spdjit{from{transform:rotate(0)}to{transform:rotate(2.5deg)}}
@keyframes rain{from{transform:translate(0,-120px)}to{transform:translate(-30px,1300px)}}
@keyframes paperfall{0%{transform:translateY(0) rotate(0);opacity:0}15%{opacity:.9}100%{transform:translateY(1450px) rotate(420deg);opacity:.9}}
@keyframes ember{0%{transform:translateY(0);opacity:0}20%{opacity:.9}100%{transform:translateY(-520px) translateX(30px);opacity:0}}
@keyframes alertp{0%,100%{opacity:0}50%{opacity:.22}}
@keyframes sil{0%{filter:brightness(0)}78%{filter:brightness(0)}100%{filter:brightness(1)}}
@keyframes walk{from{opacity:0;transform:translateY(-90px) scale(.55)}to{opacity:1;transform:none}}
@keyframes hand{from{transform:translate(2px,-3px) rotate(.22deg)}to{transform:translate(-3px,2px) rotate(-.22deg)}}
@keyframes punch{0%{transform:scale(1)}30%{transform:scale(1.07)}100%{transform:scale(1)}}
@keyframes bar{from{transform:translateY(var(--o))}to{transform:none}}
"""

def render(sc, dur):
    setname = sc.get("set", "city"); bgf, frontf = SETS[setname]
    cam = sc.get("cam", {}); f = cam.get("from", [1, 0, 0]); t = cam.get("to", [1.12, 0, 0]); o = cam.get("o", [360, 640])
    camcss = (f"@keyframes cam{{from{{transform:translate({f[1]}px,{f[2]}px) scale({f[0]})}}to{{transform:translate({t[1]}px,{t[2]}px) scale({t[0]})}}}}")
    defs = (f"<defs>{_sky(sc.get('sky','dusk'))}"
            "<radialGradient id='moonglow'><stop offset='0' stop-color='#fff1c9' stop-opacity='.55'/><stop offset='1' stop-color='#fff1c9' stop-opacity='0'/></radialGradient>"
            "<linearGradient id='beam' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffe9b0' stop-opacity='.45'/><stop offset='1' stop-color='#ffe9b0' stop-opacity='0'/></linearGradient>"
            "<linearGradient id='door' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff8e0'/><stop offset='1' stop-color='#ffd78a'/></linearGradient>"
            "<radialGradient id='lamp'><stop offset='0' stop-color='#ffb36b' stop-opacity='.55'/><stop offset='1' stop-color='#ffb36b' stop-opacity='0'/></radialGradient></defs>")
    bg = bgf(sc, dur)
    cast = cast_svg(sc.get("cast", []), dur)
    front = frontf(sc) if frontf else ""
    fx = ""
    for e in sc.get("fx", []):
        k = e["k"]; d = e.get("d", 0)
        if k == "speed": fx += fx_speed(e.get("x", 360), e.get("y", 700), d, e.get("col", "#fff"))
        elif k == "rain": fx += fx_rain()
        elif k == "papers": fx += fx_papers()
        elif k == "embers": fx += fx_embers(col=e.get("col", "#ffb36b"))
        elif k == "alert": fx += fx_alert()
        elif k == "cards": fx += fx_cards(e["cards"], e.get("x", 360), e.get("y", 700))
        elif k == "text":  # comic SFX word in-world
            fx += (f"<text x='{e['x']}' y='{e['y']}' text-anchor='middle' font-family='Impact,Anton,sans-serif' font-size='{e.get('size',120)}' fill='{e.get('col','#fff')}' stroke='#111' stroke-width='9' paint-order='stroke' stroke-linejoin='round' "
                   f"style='transform-box:fill-box;transform-origin:center;transform:rotate({e.get('rot',-8)}deg);animation:pop .35s ease {d}s both'>{e['text']}</text>")
        elif k == "bubbles": fx += fx_bubbles(e["msgs"], e.get("x", 300), e.get("y", 420), e.get("w", 380))
        elif k == "flash": fx += f"<rect width='{W}' height='{H}' fill='{e.get('col','#fff')}' opacity='0' style='animation:flash .6s ease-out {d}s both'/>"
    punch = sc.get("punch")
    world = f"{bg}{cast}{front}{fx}"
    world = f"<g style='transform-box:view-box;transform-origin:360px 640px;animation:hand 2.6s ease-in-out infinite alternate'>{world}</g>"
    world = f"<g style='transform-box:view-box;transform-origin:{o[0]}px {o[1]}px;animation:cam {dur:.2f}s cubic-bezier(.35,.05,.25,1) both'>{world}</g>"
    if punch: world = f"<g style='transform-box:view-box;transform-origin:360px 640px;animation:punch .35s ease-out {punch}s both'>{world}</g>"
    bars = ("<rect width='720' height='104' fill='#000' style='--o:-104px;animation:bar .7s ease-out both'/><rect y='1176' width='720' height='104' fill='#000' style='--o:104px;animation:bar .7s ease-out both'/>") if sc.get("bars", True) else ""
    subs = fx_subs(sc, dur) if sc.get('subs') else ''
    return (f"<style>{KEY}{camcss}</style><svg width='720' height='1280' viewBox='0 0 720 1280' style='position:absolute;left:0;top:0'>{defs}{world}{bars}{subs}</svg>")


# --- fast-food drive-thru lane at night: lit menu board, speaker post, order-confirmation screen, car in the lane (generic, no brand marks)
# sc: dt_mode "spam" (items keep stacking + qty climbs) | "off" (screen dies, board flickers) | "ok" (order read back, confirm tick)
#     items: list of row labels; qty_seq: list of [t, "x3"]; off_at: seconds
def _onoff(t0, t1=None):
    a = f"animation:show .01s linear {t0:.2f}s forwards" + (f", hide .01s linear {t1:.2f}s forwards" if t1 is not None else "")
    return f"opacity:0;{a}"

def set_drivethru(sc, dur):
    mode = sc.get("dt_mode", "spam"); off_at = sc.get("off_at", 1.6)
    g = f"<rect width='{W}' height='{H}' fill='url(#sky)'/>" + (stars(30, 21) if sc.get("sky") != "day" else "")
    # restaurant building behind (left), with pickup window glow
    g += drift(1, "<rect x='-60' y='420' width='330' height='480' fill='#1d1a2e'/><rect x='-60' y='400' width='350' height='34' fill='#2c2742'/>"
               "<rect x='-60' y='434' width='350' height='14' fill='#ffb84d' opacity='.85'/>"
               "<rect x='40' y='560' width='150' height='120' rx='6' fill='#ffe3a3' opacity='.9'/><rect x='40' y='560' width='150' height='120' rx='6' fill='none' stroke='#0d0b18' stroke-width='8'/><path d='M115 560 V680' stroke='#0d0b18' stroke-width='6'/>"
               "<path d='M40 690 L-40 900 L280 900 L200 690Z' fill='#ffe3a3' opacity='.10'/>", dur, -14)
    # lane + curb
    g += "<path d='M0 880 L720 860 L720 1280 L0 1280Z' fill='#141320'/><path d='M0 880 L720 860' stroke='#ffd23f' stroke-width='5' stroke-dasharray='40 26' opacity='.55'/>"
    # menu board on posts (right)
    bx, by, bw, bh = 330, 300, 330, 420
    flick = "animation:pulse2 .18s steps(2) infinite" if mode == "off" else ""
    g += f"<rect x='{bx+60}' y='{by+bh}' width='16' height='200' fill='#0b0a14'/><rect x='{bx+bw-76}' y='{by+bh}' width='16' height='200' fill='#0b0a14'/>"
    g += f"<rect x='{bx-10}' y='{by-10}' width='{bw+20}' height='{bh+20}' rx='14' fill='#0b0a14'/>"
    g += f"<g style='{flick}'><rect x='{bx}' y='{by}' width='{bw}' height='{bh}' rx='8' fill='#2a1f18'/><ellipse cx='{bx+bw/2}' cy='{by+bh/2}' rx='{bw*.7}' ry='{bh*.6}' fill='#ffcf7a' opacity='.10'/>"
    for i in range(3):  # three menu columns of item tiles (food photos implied by warm blocks)
        for j in range(4):
            x = bx + 18 + i * 104; y = by + 20 + j * 98
            g += f"<rect x='{x}' y='{y}' width='92' height='86' rx='8' fill='#3b2b20'/><circle cx='{x+46}' cy='{y+34}' r='22' fill='{['#e9a23b','#c9672e','#f3d36b','#d9452b'][(i+j)%4]}' opacity='.9'/><rect x='{x+12}' y='{y+64}' width='68' height='8' rx='4' fill='#f5e6c8' opacity='.7'/>"
    g += "</g>"
    if mode == "off":
        g += f"<rect x='{bx}' y='{by}' width='{bw}' height='{bh}' rx='8' fill='#05040a' style='{_onoff(off_at)}'/>"
    # speaker post + order screen (centre, big so it reads) -- drawn in front of board
    sx, sy, sw, sh = 150, sc.get("sy", 470), 300, 360
    g += f"<rect x='{sx+sw/2-20}' y='{sy+sh}' width='40' height='240' fill='#1a1826'/>"
    g += f"<rect x='{sx-12}' y='{sy-12}' width='{sw+24}' height='{sh+24}' rx='22' fill='#0d0c16' stroke='#3a3654' stroke-width='3'/>"
    g += f"<rect x='{sx}' y='{sy}' width='{sw}' height='{sh}' rx='12' fill='#0f1d2e'/>"
    g += f"<g opacity='.10'><ellipse cx='{sx+sw/2}' cy='{sy+sh/2}' rx='200' ry='240' fill='#7fd0ff' style='animation:pulse2 2s ease-in-out infinite'/></g>"
    g += f"<text x='{sx+20}' y='{sy+40}' font-size='22' font-weight='800' letter-spacing='2' fill='#7fa7c9' font-family='Inter,sans-serif'>YOUR ORDER</text>"
    g += icon_at("mic", sx + sw - 50, sy + 16, 30, "#7fe0ff", 2.2, "animation:pulse2 .8s ease-in-out infinite")
    items = sc.get("items", [])
    if mode == "spam":
        for k, (t, lab) in enumerate(items[:6]):
            y = sy + 60 + k * 38
            bad = k >= 2
            g += (f"<g style='opacity:0;animation:fu .25s ease {t:.2f}s both'><rect x='{sx+14}' y='{y}' width='{sw-28}' height='34' rx='6' fill='{'#3a1420' if bad else '#16304a'}'/>"
                  f"<text x='{sx+26}' y='{y+24}' font-size='21' font-weight='700' fill='{'#ffb3bd' if bad else '#e8f6ff'}' font-family='Inter,sans-serif'>{lab}</text></g>")
        # qty badge climbing
        seq = sc.get("qty_seq", [])
        for k, (t, q) in enumerate(seq):
            t1 = seq[k + 1][0] if k + 1 < len(seq) else None
            g += f"<g style='{_onoff(t, t1)}'><rect x='{sx+sw-130}' y='{sy+sh-66}' width='116' height='52' rx='26' fill='#ff3b4f'/><text x='{sx+sw-72}' y='{sy+sh-30}' text-anchor='middle' font-size='30' font-weight='900' fill='#fff' font-family='Inter,sans-serif'>{q}</text></g>"
        g += f"<text x='{sx+20}' y='{sy+sh-30}' font-size='22' font-weight='800' fill='#7fa7c9' font-family='Inter,sans-serif'>NUGGETS</text>"
    elif mode == "off":
        for k, (t, lab) in enumerate(items[:4]):
            y = sy + 64 + k * 40
            g += f"<g style='{_onoff(0, off_at)}'><rect x='{sx+14}' y='{y}' width='{sw-28}' height='34' rx='6' fill='#16304a'/><text x='{sx+26}' y='{y+24}' font-size='21' font-weight='700' fill='#e8f6ff' font-family='Inter,sans-serif'>{lab}</text></g>"
        g += f"<g style='{_onoff(off_at)}'><rect x='{sx}' y='{sy}' width='{sw}' height='{sh}' rx='12' fill='#030306'/>{icon_at('power-off', sx+sw/2-46, sy+sh/2-80, 92, '#ff4a5a', 2)}<text x='{sx+sw/2}' y='{sy+sh/2+60}' text-anchor='middle' font-size='34' font-weight='900' letter-spacing='3' fill='#ff4a5a' font-family='Inter,sans-serif'>AI OFF</text></g>"
        g += f"<rect width='{W}' height='{H}' fill='#ff2a3d' style='opacity:0;animation:flash .6s ease-out {off_at:.2f}s both'/>"
    else:  # ok: read-back + confirm
        for k, (t, lab) in enumerate(items[:4]):
            y = sy + 64 + k * 44
            g += f"<g style='opacity:0;animation:fu .3s ease {t:.2f}s both'><rect x='{sx+14}' y='{y}' width='{sw-28}' height='38' rx='6' fill='#16304a'/><text x='{sx+26}' y='{y+27}' font-size='22' font-weight='700' fill='#e8f6ff' font-family='Inter,sans-serif'>{lab}</text></g>"
        ct = sc.get("confirm_at", 2.0)
        g += (f"<g style='opacity:0;animation:pop .45s ease {ct:.2f}s both'><rect x='{sx+14}' y='{sy+sh-86}' width='{sw-28}' height='68' rx='34' fill='#1FA855'/>"
              f"{icon_at('circle-check', sx+34, sy+sh-74, 44, '#fff', 2.4)}<text x='{sx+90}' y='{sy+sh-41}' font-size='28' font-weight='900' fill='#fff' font-family='Inter,sans-serif'>Correct?  YES</text></g>")
    return g

def front_drivethru(sc):
    # car in the lane, side view, window open (people drawn behind show through)
    cx = sc.get("car_x", -60); cy = sc.get("car_y", 900); col = sc.get("car_col", "#2d6fb0")
    body = (f"M{cx} {cy+150} Q{cx} {cy+70} {cx+60} {cy+60} L{cx+140} {cy+60} L{cx+210} {cy-20} L{cx+420} {cy-20} L{cx+500} {cy+60} L{cx+560} {cy+70} Q{cx+600} {cy+80} {cx+600} {cy+150} L{cx+600} {cy+190} L{cx} {cy+190}Z"
            f" M{cx+225} {cy+0} L{cx+410} {cy+0} L{cx+470} {cy+62} L{cx+175} {cy+62}Z")
    g = (f"<g style='animation:carin 1.1s cubic-bezier(.2,.8,.2,1) both'><path d='{body}' fill='{col}' fill-rule='evenodd' stroke='#0b0a14' stroke-width='5'/>"
         f"<path d='M{cx+175} {cy+62} L{cx+225} {cy} L{cx+410} {cy} L{cx+470} {cy+62}' fill='none' stroke='#0b0a14' stroke-width='5'/>"
         f"<rect x='{cx+300}' y='{cy+90}' width='40' height='8' rx='4' fill='#0b0a14' opacity='.6'/>"
         f"<circle cx='{cx+140}' cy='{cy+190}' r='52' fill='#0b0a14'/><circle cx='{cx+140}' cy='{cy+190}' r='22' fill='#8a8ca3'/>"
         f"<circle cx='{cx+470}' cy='{cy+190}' r='52' fill='#0b0a14'/><circle cx='{cx+470}' cy='{cy+190}' r='22' fill='#8a8ca3'/>"
         f"<path d='M{cx+585} {cy+100} l40 -10 l0 30z' fill='#fff3c4' opacity='.9'/><path d='M{cx+620} {cy+90} L{cx+900} {cy+30} L{cx+900} {cy+200} L{cx+620} {cy+120}Z' fill='#fff3c4' opacity='.10'/>"
         f"<rect x='{cx+560}' y='{cy+150}' width='40' height='20' rx='4' fill='#ff3b4f' opacity='.0'/></g>")
    return g + "<style>@keyframes carin{from{transform:translateX(-260px)}to{transform:none}}</style>"

# --- fast-food kitchen: stainless wall, heat lamps over the pass, ticket rail with printed orders, fryers
# sc: tickets: [{"lines":[...], "d":t, "bad":bool}], lamp ("#ff9a3c")
def set_kitchen(sc, dur):
    warm = sc.get("sky") == "warm"
    g = f"<rect width='{W}' height='{H}' fill='{'#2a2233' if warm else '#1a1c24'}'/>"
    for y in range(120, 760, 48):  # tiled wall
        for x in range(-20 + (24 if (y // 48) % 2 else 0), 740, 96):
            g += f"<rect x='{x}' y='{y}' width='92' height='44' rx='3' fill='{'#3a3146' if warm else '#262a36'}'/>"
    # hood
    g += "<path d='M-20 60 L740 60 L700 180 L20 180Z' fill='#545a6b'/><rect x='20' y='176' width='680' height='10' fill='#3c4150'/>"
    # heat lamps glow
    lc = sc.get("lamp", "#ff9a3c")
    for lx in (150, 360, 570):
        g += f"<rect x='{lx-40}' y='186' width='80' height='16' rx='6' fill='#2b2f3b'/><g opacity='.13'><path d='M{lx-36} 202 L{lx-130} 600 L{lx+130} 600 L{lx+36} 202Z' fill='{lc}' style='animation:pulse2 {1.8+lx/600:.1f}s ease-in-out infinite'/></g>"
    # ticket rail
    ry = sc.get("rail_y", 430); g += f"<rect x='40' y='{ry-4}' width='640' height='14' rx='4' fill='#b8bfd1'/>"
    for k, tk in enumerate(sc.get("tickets", [])):
        x = tk.get("x", 70 + k * 150); d = tk.get("d", .3 + k * .4); bad = tk.get("bad", False)
        h = 60 + 40 * len(tk["lines"])
        g += (f"<g style='transform-origin:{x+65}px {ry}px;transform-box:view-box;animation:tkt .5s cubic-bezier(.2,.8,.2,1) {d:.2f}s both'><g style='transform-origin:{x+65}px {ry}px;transform-box:view-box;animation:wob {2+k*.3:.1f}s ease-in-out {d+.5:.2f}s infinite'>"
              f"<path d='M{x} {ry} h130 v{h} l-13 10 l-13 -10 l-13 10 l-13 -10 l-13 10 l-13 -10 l-13 10 l-13 -10 l-13 10 l-13 -10z' fill='#fbf8ef' stroke='#111' stroke-width='2'/>"
              f"<text x='{x+12}' y='{ry+32}' font-size='16' font-weight='800' fill='#555' font-family='monospace'>#{482+k}</text>")
        for j, ln in enumerate(tk["lines"]):
            g += f"<text x='{x+12}' y='{ry+66+j*40}' font-size='21' font-weight='800' fill='{'#d4202f' if bad and j>0 else '#111'}' font-family='Inter,sans-serif'>{ln}</text>"
        if bad: g += icon_at("circle-x", x + 84, ry + 6, 38, "#d4202f", 2.6)
        if tk.get("ok"): g += icon_at("circle-check", x + 84, ry + 6, 38, "#1c8a4c", 2.6)
        g += "</g></g>"
    # counter / pass (steel) and fryers below
    g += "<rect x='-20' y='760' width='760' height='520' fill='#2b2f3b'/><rect x='-20' y='752' width='760' height='16' fill='#c9cfdc'/>"
    for fx in (60, 260, 460):
        g += f"<rect x='{fx}' y='820' width='190' height='300' rx='8' fill='#3a3f4d' stroke='#1b1e26' stroke-width='4'/><rect x='{fx+20}' y='800' width='150' height='34' rx='6' fill='#1b1e26'/><rect x='{fx+30}' y='806' width='130' height='18' fill='{lc}' opacity='.5'/>"
    # steam
    r = random.Random(31)
    g += "<g opacity='.12'>" + "".join(f"<circle cx='{r.randint(80,640)}' cy='{r.randint(700,800)}' r='{r.randint(10,24)}' fill='#fff' style='animation:ember {r.uniform(2.5,4):.1f}s ease-out -{r.uniform(0,3):.1f}s infinite'/>" for _ in range(14)) + "</g>"
    return g + "<style>@keyframes tkt{from{opacity:0;transform:translateY(-120px) rotate(-12deg)}to{opacity:1;transform:none}}</style>"

SETS["drivethru"] = (set_drivethru, front_drivethru)
SETS["kitchen"] = (set_kitchen, None)


# ================= 2026-12-01: real-world sets for the "robot called the salon" remake =================
# --- hair salon interior: mirror stations with bulbs, styling chairs, product shelf, checker floor; front = reception desk + desk phone
def set_salon(sc, dur):
    g = f"<rect width='{W}' height='{H}' fill='#e8d6c0'/>"
    g += "<rect x='0' y='0' width='720' height='120' fill='#d9c3a8'/>"
    # pendant lamps
    for x in (180, 540):
        g += f"<path d='M{x} 0 V150' stroke='#2b2b2b' stroke-width='3'/><path d='M{x-46} 190 Q{x} 120 {x+46} 190Z' fill='#2b2b2b'/><ellipse cx='{x}' cy='196' rx='30' ry='8' fill='#fff4cc'/>"
        g += f"<path d='M{x-40} 196 L{x-150} 760 L{x+150} 760 L{x+40} 196Z' fill='#fff4cc' opacity='.16'/>"
    # mirror stations
    for mx in (40, 400):
        g += f"<rect x='{mx}' y='300' width='280' height='400' rx='140' fill='#2b2b2b'/><rect x='{mx+14}' y='314' width='252' height='372' rx='126' fill='#b9cdd3'/>"
        g += f"<path d='M{mx+40} 420 L{mx+120} 340 L{mx+150} 340 L{mx+60} 440Z' fill='#fff' opacity='.35'/>"
        for k in range(9):
            a = math.pi * (k / 8); bx = mx + 140 - 150 * math.cos(a); by = 440 - 150 * math.sin(a)
            g += f"<circle cx='{bx:.0f}' cy='{by:.0f}' r='9' fill='#fff7d1' stroke='#c9a54a' stroke-width='2' style='filter:drop-shadow(0 0 6px #ffe9a0)'/>"
        # counter + products
        g += f"<rect x='{mx-10}' y='700' width='300' height='22' fill='#2b2b2b'/>"
        for j, (c, h) in enumerate((("#e5605a", 44), ("#4fb3a9", 58), ("#f7e3b2", 36), ("#7a5bd6", 50))):
            g += f"<rect x='{mx+20+j*30}' y='{700-h}' width='20' height='{h}' rx='5' fill='{c}' stroke='#2b2b2b' stroke-width='2'/>"
        # styling chair (back view)
        g += f"<path d='M{mx+80} 560 Q{mx+140} 530 {mx+200} 560 L{mx+196} 700 L{mx+84} 700Z' fill='#1c1c1c'/><rect x='{mx+70}' y='690' width='140' height='26' rx='10' fill='#1c1c1c'/><rect x='{mx+134}' y='716' width='12' height='70' fill='#555'/><ellipse cx='{mx+140}' cy='792' rx='54' ry='10' fill='#555'/>"
    # floor (checker in perspective)
    g += "<rect x='0' y='760' width='720' height='520' fill='#f2ede6'/>"
    for r_ in range(7):
        y0 = 760 + (r_ * r_) * 11 + r_ * 18; y1 = 760 + ((r_ + 1) ** 2) * 11 + (r_ + 1) * 18
        for c_ in range(-6, 7):
            if (r_ + c_) % 2 == 0:
                x0a = 360 + c_ * (40 + r_ * 16); x1a = 360 + (c_ + 1) * (40 + r_ * 16); x0b = 360 + c_ * (40 + (r_ + 1) * 16); x1b = 360 + (c_ + 1) * (40 + (r_ + 1) * 16)
                g += f"<path d='M{x0a} {y0} L{x1a} {y0} L{x1b} {y1} L{x0b} {y1}Z' fill='#2b2b2b' opacity='.85'/>"
    return g

def front_salon(sc):
    if sc.get("no_desk"): return ""
    ring = sc.get("ring", 0)
    g = "<rect x='-20' y='960' width='760' height='330' fill='#b88a5e'/><rect x='-20' y='944' width='760' height='26' rx='6' fill='#e8cfae'/>"
    g += "".join(f"<rect x='{x}' y='990' width='8' height='300' fill='#9c7149'/>" for x in range(30, 720, 90))
    # appointment book
    g += "<path d='M60 930 L250 930 L262 956 L48 956Z' fill='#fff' stroke='#2b2b2b' stroke-width='3'/><path d='M155 930 V956' stroke='#2b2b2b' stroke-width='2'/>"
    g += "".join(f"<path d='M{70+i%2*96} {936+(i//2)*6} h70' stroke='#9aa' stroke-width='2'/>" for i in range(6))
    # desk phone (base + handset); rings via jolt
    px = sc.get("phone_x", 470)
    anim = f"animation:shake .18s linear {ring}s 8" if ring is not None and sc.get("ringing", True) else ""
    g += (f"<g style='transform-box:fill-box;transform-origin:center bottom;{anim}'><path d='M{px} 948 L{px+150} 948 L{px+132} 900 L{px+18} 900Z' fill='#202330' stroke='#111' stroke-width='3'/>"
          f"<rect x='{px+44}' y='908' width='62' height='30' rx='4' fill='#7fc6ff' opacity='.85'/>"
          + ("" if sc.get("handset_off") else f"<path d='M{px+6} 900 Q{px+6} 868 {px+30} 868 L{px+120} 868 Q{px+144} 868 {px+144} 900 L{px+120} 900 Q{px+112} 884 {px+75} 884 Q{px+38} 884 {px+30} 900Z' fill='#202330' stroke='#111' stroke-width='3'/>")
          + "</g>")
    if sc.get("ringing", True) and not sc.get("handset_off"):
        g += "".join(f"<path d='M{px+160+i*16} {870-i*10} q14 18 0 36' fill='none' stroke='#e5322d' stroke-width='5' stroke-linecap='round' style='opacity:0;animation:pulse2 .6s ease-in-out {ring+i*.1:.2f}s 5'/>" for i in range(3))
    # plant
    g += "<rect x='620' y='900' width='60' height='48' rx='6' fill='#e8cfae' stroke='#2b2b2b' stroke-width='3'/>" + "".join(f"<path d='M650 902 q{dx} -60 {dx*2} -80' stroke='#3c8a4c' stroke-width='9' fill='none' stroke-linecap='round'/>" for dx in (-22, -8, 6, 20))
    return g

# --- tech keynote: huge screen with a call waveform, presenter on a lit stage, audience silhouettes holding up lit phones
def set_keynote(sc, dur):
    g = f"<rect width='{W}' height='{H}' fill='#07070f'/>"
    for x, a in ((120, -18), (600, 18), (360, 0)):
        g += f"<path d='M{x} -40 L{x-140+a*6} 900 L{x+140+a*6} 900Z' fill='#9fc3ff' opacity='.07'/>"
    sx, sy, sw, sh = 50, 300, 620, 360
    g += f"<rect x='{sx-8}' y='{sy-8}' width='{sw+16}' height='{sh+16}' rx='10' fill='#1c2233'/><rect x='{sx}' y='{sy}' width='{sw}' height='{sh}' fill='#0d1830'/>"
    g += f"<text x='360' y='{sy+64}' text-anchor='middle' font-size='30' font-weight='800' fill='#9fc3ff' font-family='Inter,sans-serif' letter-spacing='3'>{sc.get('screen_tag','LIVE CALL DEMO')}</text>"
    for k in range(34):
        h = 30 + ((k * 53) % 110)
        g += f"<rect x='{sx+48+k*15.5:.0f}' y='{sy+200-h/2:.0f}' width='9' height='{h}' rx='4' fill='#7fe0ff' style='transform-box:fill-box;transform-origin:center;animation:wave {.4+(k%5)*.08:.2f}s ease-in-out {k*.03:.2f}s infinite alternate'/>"
    g += f"<text x='360' y='{sy+320}' text-anchor='middle' font-size='44' font-weight='800' fill='#fff' font-family='Inter,sans-serif'>{sc.get('screen','“Mm-hmm.”')}</text>"
    # stage
    g += "<path d='M0 820 L720 820 L720 900 L0 900Z' fill='#141a2c'/><rect x='0' y='812' width='720' height='10' fill='#2c3a5e'/>"
    g += "<ellipse cx='360' cy='818' rx='120' ry='16' fill='#fff4cc' opacity='.35'/>"
    g += "<g transform='translate(330,700) scale(.62)'><circle cx='50' cy='30' r='18' fill='#0a0a12'/><rect x='28' y='52' width='44' height='120' rx='14' fill='#0a0a12'/></g>"
    g += "<rect x='0' y='900' width='720' height='380' fill='#05050b'/>"
    return g

def front_keynote(sc):
    r = random.Random(21); g = ""
    for row, (y, s, n) in enumerate(((980, .9, 9), (1080, 1.15, 7), (1200, 1.45, 5))):
        for j in range(n):
            x = (j + .5) * 720 / n + r.randint(-14, 14)
            g += f"<g transform='translate({x:.0f},{y}) scale({s})'><circle cx='0' cy='-34' r='22' fill='#0b0b14'/><path d='M-40 40 Q-40 -8 0 -8 Q40 -8 40 40Z' fill='#0b0b14'/></g>"
            if r.random() < .35:
                d = r.uniform(.2, 1.4)
                g += f"<g style='opacity:0;animation:fu .4s ease {d:.2f}s both'><rect x='{x+18*s:.0f}' y='{y-110*s:.0f}' width='{18*s:.0f}' height='{32*s:.0f}' rx='3' fill='#cfe6ff' style='filter:drop-shadow(0 0 10px #9fc3ff)'/><path d='M{x+22*s:.0f} {y-78*s:.0f} L{x+14*s:.0f} {y-30*s:.0f}' stroke='#0b0b14' stroke-width='{10*s:.0f}'/></g>"
    return g

# --- dog groomer: tiled wall, grooming table with arm + dog, bath tub with shower, leashes on pegboard, counter
def _dog(x, y, s=1.0, col="#e9c48f"):
    return (f"<g transform='translate({x},{y}) scale({s})'><ellipse cx='0' cy='0' rx='70' ry='40' fill='{col}' stroke='#2b2b2b' stroke-width='4'/>"
            f"<rect x='-55' y='20' width='18' height='50' rx='8' fill='{col}' stroke='#2b2b2b' stroke-width='4'/><rect x='35' y='20' width='18' height='50' rx='8' fill='{col}' stroke='#2b2b2b' stroke-width='4'/>"
            f"<path d='M-70 -10 q-30 -20 -24 -44' stroke='#2b2b2b' stroke-width='12' fill='none' stroke-linecap='round'/><path d='M-70 -10 q-30 -20 -24 -44' stroke='{col}' stroke-width='5' fill='none' stroke-linecap='round'/>"
            f"<circle cx='70' cy='-40' r='38' fill='{col}' stroke='#2b2b2b' stroke-width='4'/><path d='M50 -70 q-26 10 -18 50 q16 -10 22 -40Z' fill='#b8854d' stroke='#2b2b2b' stroke-width='3'/><path d='M92 -72 q24 10 16 48 q-16 -10 -20 -38Z' fill='#b8854d' stroke='#2b2b2b' stroke-width='3'/>"
            f"<circle cx='60' cy='-44' r='5' fill='#111'/><circle cx='84' cy='-44' r='5' fill='#111'/><ellipse cx='72' cy='-26' rx='9' ry='6' fill='#111'/><rect x='52' y='-6' width='40' height='9' rx='4' fill='#e5322d'/></g>")

def set_groomer(sc, dur):
    g = f"<rect width='{W}' height='{H}' fill='#d7ece8'/>"
    for y in range(0, 800, 46):
        g += f"<path d='M0 {y} H720' stroke='#b9d8d2' stroke-width='2'/>"
    for x in range(0, 720, 46):
        g += f"<path d='M{x} 0 V800' stroke='#b9d8d2' stroke-width='2'/>"
    # pegboard with leashes + towels
    g += "<rect x='40' y='260' width='250' height='200' rx='8' fill='#c99a5b' stroke='#2b2b2b' stroke-width='3'/>"
    for i, c in enumerate(("#e5605a", "#4f7bd6", "#1FA855", "#f2b630")):
        x = 70 + i * 58; g += f"<circle cx='{x}' cy='290' r='6' fill='#2b2b2b'/><path d='M{x} 290 q-16 70 0 130 q16 -40 0 -130' stroke='{c}' stroke-width='7' fill='none'/>"
    g += "<rect x='40' y='480' width='250' height='26' rx='4' fill='#2b2b2b'/>" + "".join(f"<rect x='{52+i*58}' y='506' width='48' height='70' rx='6' fill='{c}' stroke='#2b2b2b' stroke-width='2'/>" for i, c in enumerate(("#ffffff", "#f6c6cf", "#bcd8f5", "#ffffff")))
    # tub + shower
    g += "<path d='M440 300 V420 q0 20 20 20 h40' stroke='#8a96a0' stroke-width='10' fill='none'/><rect x='490' y='428' width='40' height='20' rx='6' fill='#8a96a0'/>"
    g += "<rect x='400' y='560' width='300' height='190' rx='26' fill='#f4f7f8' stroke='#2b2b2b' stroke-width='4'/><rect x='420' y='578' width='260' height='40' rx='14' fill='#bfe3f2'/>"
    g += "".join(f"<circle cx='{450+i*44}' cy='{560-((i*29)%40)}' r='{8+i%3*4}' fill='#fff' stroke='#9cc' stroke-width='2' style='animation:bob {1.4+i*.2:.1f}s ease-in-out infinite'/>" for i in range(6))
    # floor
    g += "<rect x='0' y='780' width='720' height='500' fill='#9aa7ad'/>" + "".join(f"<path d='M{360+i*30} 780 L{360+i*170} 1280' stroke='#87959b' stroke-width='2'/>" for i in range(-5, 6))
    # grooming table with arm + dog
    if sc.get("dog", True):
        g += "<path d='M120 640 V380 H250' stroke='#8a96a0' stroke-width='10' fill='none'/><path d='M250 380 V520' stroke='#c99a5b' stroke-width='4'/>"
        g += "<rect x='60' y='690' width='300' height='22' rx='6' fill='#5f6b73' stroke='#2b2b2b' stroke-width='3'/><rect x='200' y='712' width='18' height='160' fill='#8a96a0'/><rect x='150' y='870' width='120' height='14' rx='6' fill='#5f6b73'/>"
        g += _dog(180, 612, .95)
    return g

def front_groomer(sc):
    if not sc.get("counter", True): return ""
    return ("<rect x='-20' y='1010' width='760' height='280' fill='#4f7bd6'/><rect x='-20' y='996' width='760' height='22' rx='6' fill='#e9eef2'/>"
            "<rect x='520' y='950' width='120' height='50' rx='8' fill='#fff' stroke='#2b2b2b' stroke-width='3'/>" + icon_at("paw-print", 556, 952, 46, "#2b2b2b", 2.2))

SETS["salon"] = (set_salon, front_salon)
SETS["keynote"] = (set_keynote, front_keynote)
SETS["groomer"] = (set_groomer, front_groomer)

# --- film subtitles: one bubble per spoken line, anchored to the speaker, on screen only while that line plays
# sc["subs"] = {who: {x, y, w, label, color, ink, tail:"down|none"}}; uses sc["_tl"] (line timings) + line "show"/"t"
def fx_subs(sc, dur):
    spk = sc.get("subs", {}); tl = sc.get("_tl", []); out = ""
    for i, ln in enumerate(sc.get("lines", [])):
        if isinstance(ln, str) or ln.get("who", "narrator") not in spk or i >= len(tl): continue
        S = spk[ln["who"]]; txt = ln.get("show", ln["t"]); t0 = tl[i][0]
        t1 = tl[i + 1][0] if i + 1 < len(tl) else dur
        w = S.get("w", 420); fs = 30; cpl = int((w - 40) / (fs * .55)); lines = []; cur = ""
        for wd in txt.split():
            if len(cur) + len(wd) + 1 > cpl: lines.append(cur); cur = wd
            else: cur = (cur + " " + wd).strip()
        lines.append(cur); h = 64 + 38 * len(lines); x = S["x"]; y = S["y"] - h
        def rich(s):
            return re.sub(r"\*(.+?)\*", lambda m: f"<tspan fill='#e5322d'>{m.group(1)}</tspan>", s)
        tsp = "".join(f"<tspan x='{x+22}' dy='{0 if k==0 else 38}'>{rich(l)}</tspan>" for k, l in enumerate(lines))
        tail = f"<path d='M{x+S.get('tx',60)} {y+h-2} l18 30 l14 -30Z' fill='{S.get('color','#fff')}' stroke='#111' stroke-width='3'/>" if S.get("tail", "down") == "down" else ""
        out += (f"<g style='opacity:0;animation:fu .25s ease {t0:.2f}s both, hide .15s ease {t1-.05:.2f}s forwards'>{tail}"
                f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='22' fill='{S.get('color','#fff')}' stroke='#111' stroke-width='3'/>"
                f"<rect x='{x+18}' y='{y+12}' width='{len(S['label'])*10+46}' height='26' rx='13' fill='#111'/>{icon_at(S.get('icon','user'), x+24, y+15, 20, '#fff', 2.4)}"
                f"<text x='{x+50}' y='{y+31}' font-size='15' font-weight='800' letter-spacing='1.2' fill='#fff' font-family='Inter,sans-serif'>{S['label'].upper()}</text>"
                f"<text x='{x+22}' y='{y+76}' font-size='{fs}' font-weight='700' fill='{S.get('ink','#111')}' font-family='Inter,sans-serif'>{tsp}</text></g>")
    return out
