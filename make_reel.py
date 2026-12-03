#!/usr/bin/env python3
"""make_reel.py spec.json [--stills]   ->  out/<slug>.mp4 + out/<slug>.caption.txt
Spec: {slug,bg,voice,voices:{role:{voice,speed,fx}},scenes:[{type,who,lines:[str|{who,t,speed,gap,overlap,fx}],...}],caption}
Needs: kokoro-onnx + models (kokoro-v1.0.onnx, voices-v1.0.bin in ./models), playwright+chrome, ffmpeg, numpy, soundfile."""
from icons import icon
import asyncio, json, os, re, subprocess, sys, shutil, math
import numpy as np, soundfile as sf
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import chars as C
import cine as CN
import promo as PR
spec=json.load(open(sys.argv[1])); STILLS="--stills" in sys.argv
OUT=os.path.join(HERE,"out"); TMP=os.path.join(HERE,"tmp_"+spec["slug"]); os.makedirs(OUT,exist_ok=True); os.makedirs(TMP,exist_ok=True)
BGS={"lavender":"#CDBBFF","sky":"#A9D8FF","peach":"#FFCBA6","lime":"#D6F25A","offwhite":"#F4F1EA","dark":"#141414"}
BG=BGS[spec.get("bg","peach")]; DARK=spec.get("bg")=="dark"
PADTOP=100
LIME="#D6F25A"; INK="#fff" if DARK else "#111"; RED="#E5322D"
PH=os.path.join(HERE,"photos")
def ph(n): return "file://"+os.path.join(PH,n)
def hl(s): return re.sub(r"\[\[(.+?)\]\]",lambda m:f"<span class=hl>{m.group(1)}</span>",s)
# ---------- voice (multi-voice cast)
# A line is either a string (narrator) or an object:
#   {"who":"manager","t":"text","speed":0.95,"gap":0.1,"overlap":0.2,"fx":"phone|radio|room|far|whisper","vol":0.9}
# spec["voices"] maps roles to {"voice":"am_michael" | {"am_michael":0.6,"am_eric":0.4}, "speed":1.0, "fx":..., "vol":...}
# "narrator" defaults to spec["voice"] (af_heart). Every line is loudness-matched so voices sit together.
def _voice_style(k,v):
    if isinstance(v,dict):
        tot=sum(v.values()); return sum(k.get_voice_style(n)*(w/tot) for n,w in v.items()).astype(np.float32)
    return v
def _bp(a,sr,lo,hi):
    F=np.fft.rfft(a); f=np.fft.rfftfreq(len(a),1/sr); g=np.clip((f-lo*.7)/(lo*.3),0,1)*np.clip((hi*1.3-f)/(hi*.3),0,1)
    return np.fft.irfft(F*g,len(a)).astype(np.float32)
def _verb(a,sr,dec=.35,wet=.22):
    L=int(dec*sr); rng=np.random.default_rng(7); ir=(rng.standard_normal(L)*np.exp(-np.arange(L)/(L/5))).astype(np.float32); ir/=np.sqrt((ir**2).sum())
    w=np.convolve(a,ir)[:len(a)+L//2]; d=np.concatenate([a,np.zeros(len(w)-len(a),np.float32)]); return (d*(1-wet)+w*wet).astype(np.float32)
def voice_fx(a,sr,fx):
    if not fx: return a
    if fx=="phone": a=np.tanh(_bp(a,sr,320,3300)*2.2)/1.6
    elif fx=="radio": a=np.tanh(_bp(a,sr,450,2800)*3)/2+np.random.default_rng(3).standard_normal(len(a)).astype(np.float32)*.006
    elif fx=="speaker": a=_verb(np.tanh(_bp(a,sr,380,3600)*2.6)/1.8,sr,.25,.18)
    elif fx=="room": a=_verb(a,sr,.4,.2)
    elif fx=="far": a=_verb(_bp(a,sr,120,4200),sr,.6,.35)*.7
    elif fx=="whisper": a=_bp(a,sr,900,7000)*.8
    return a.astype(np.float32)
def _norm(a,target=.075):
    r=np.sqrt(np.mean(a[np.abs(a)>.005]**2)) if np.any(np.abs(a)>.005) else 0
    return a*(target/r) if r>0 else a
def tts():
    from kokoro_onnx import Kokoro
    k=Kokoro(os.path.join(HERE,"models","kokoro-v1.0.onnx"),os.path.join(HERE,"models","voices-v1.0.bin"))
    roles={"narrator":{"voice":spec.get("voice","af_heart"),"speed":spec.get("speed",1.0)}}; roles.update(spec.get("voices",{}))
    sr=24000; segs=[]; t=0.0; GAP=spec.get('gap',0.28); scenes=[]; prev=None
    import re as _re
    FILL=_re.compile(r"\b(u+h+|u+m+|e+r+m+|a+h+m*|m+h+m*|h+m+|mm+-?hm+|mhm+|m{2,})\b",_re.I)
    for sc in spec["scenes"]:
        for ln in sc["lines"]:
            _t=ln if isinstance(ln,str) else ln["t"]
            if FILL.search(_t): raise SystemExit(f"FILLER BANNED (user 2026-12-01/03): {_t!r} -> use real words")
    for sc in spec["scenes"]:
        st=t; tl=[]; t+=sc.get("lead",0)
        for ln in sc["lines"]:
            L={"t":ln} if isinstance(ln,str) else dict(ln)
            who=L.get("who",sc.get("who","narrator")); R={**roles["narrator"],**roles.get(who,{})}
            if who!=prev and prev is not None and "gap" not in L and "overlap" not in L: t+=0.12   # beat between speakers
            if "overlap" in L: t=max(st,t-GAP-L["overlap"])
            a,sr=k.create(L["t"],voice=_voice_style(k,L.get("voice",R["voice"])),speed=L.get("speed",R.get("speed",1.0)),lang=R.get("lang","en-us"))
            a=voice_fx(_norm(np.asarray(a,dtype=np.float32)),sr,L.get("fx",R.get("fx")))*L.get("vol",R.get("vol",1.0))
            segs.append((t,a)); tl.append((t,len(a)/sr)); t+=len(a)/sr+L.get("gap",GAP); prev=who
        scenes.append({"start":st,"dur":t-st+0.15,"lines":tl})
    scenes[-1]["dur"]+=0.9
    total=scenes[-1]["start"]+scenes[-1]["dur"]
    v=np.zeros(int(total*sr)+2*sr,dtype=np.float32)
    for s,a in segs: i=int(s*sr); v[i:i+len(a)]+=a
    v/=max(1,np.max(np.abs(v))/.9)
    return v,sr,scenes,total
# ---------- scene html
CSS=f"""*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:720px;height:1280px;background:{BG};font-family:Inter,sans-serif;color:{INK};position:relative;overflow:hidden}}
.safe{{position:absolute;left:88px;top:167px;width:487px;height:833px;display:flex;flex-direction:column;padding-top:{PADTOP}px}}
h1{{font-weight:500;font-size:52px;line-height:1.12;letter-spacing:-1px}}
.hl{{background:{'#111' if spec.get('bg')=='lime' else LIME};color:{LIME if spec.get('bg')=='lime' else '#111'};padding:0 8px;border-radius:8px;box-decoration-break:clone;-webkit-box-decoration-break:clone}}
.card{{background:#fff;color:#111;border:2px solid #111;border-radius:22px}}
@keyframes fu{{from{{opacity:0;transform:translateY(34px)}}to{{opacity:1;transform:none}}}}
@keyframes pop{{0%{{opacity:0;transform:scale(.5)}}60%{{opacity:1;transform:scale(1.1)}}100%{{opacity:1;transform:scale(1)}}}}
@keyframes push{{from{{transform:scale(1.0)}}to{{transform:scale(1.09)}}}}
@keyframes sc{{from{{opacity:0;transform:translateY(40px)}}to{{opacity:1;transform:none}}}}
@keyframes inL{{from{{opacity:0;transform:translateX(-160px)}}to{{opacity:1;transform:none}}}}
@keyframes inR{{from{{opacity:0;transform:translateX(160px)}}to{{opacity:1;transform:none}}}}
@keyframes bob{{0%,100%{{transform:translateY(0)}}50%{{transform:translateY(-4px)}}}}
@keyframes draw{{from{{stroke-dashoffset:1}}to{{stroke-dashoffset:0}}}}
@keyframes swingR{{0%,100%{{transform:rotate(-16deg)}}50%{{transform:rotate(16deg)}}}}
@keyframes swingL{{0%,100%{{transform:rotate(16deg)}}50%{{transform:rotate(-16deg)}}}}
@keyframes shake{{0%,100%{{transform:rotate(-7deg)}}50%{{transform:rotate(7deg)}}}}
@keyframes tap{{0%,100%{{transform:rotate(0deg)}}50%{{transform:rotate(-12deg)}}}}
@keyframes drip{{0%{{opacity:0;transform:translateY(0)}}25%{{opacity:1}}100%{{opacity:0;transform:translateY(24px)}}}}
@keyframes show{{to{{opacity:1}}}}
@keyframes hide{{to{{opacity:0}}}}
@keyframes pace{{from{{transform:translateX(-12px)}}to{{transform:translateX(12px)}}}}
@keyframes outR{{to{{opacity:0;transform:translateX(220px)}}}}
@keyframes outL{{to{{opacity:0;transform:translateX(-220px)}}}}
@keyframes floaty{{0%{{opacity:0;transform:translateY(0) scale(.6)}}30%{{opacity:1}}100%{{opacity:0;transform:translateY(-70px) scale(1.2)}}}}
@keyframes camera{{from{{transform:scale(1) translateY(0)}}to{{transform:scale(1.025) translateY(-6px)}}}}@keyframes grainmv{{0%{{transform:translate(0,0)}}25%{{transform:translate(-14px,9px)}}50%{{transform:translate(11px,-12px)}}75%{{transform:translate(-8px,-6px)}}100%{{transform:translate(6px,13px)}}}}@keyframes growY{{from{{transform:scaleY(0)}}to{{transform:scaleY(1)}}}}@keyframes grow{{from{{transform:scaleX(0)}}to{{transform:scaleX(1)}}}}@keyframes jolt{{0%{{transform:translate(0,0)}}15%{{transform:translate(-10px,6px)}}30%{{transform:translate(9px,-7px)}}45%{{transform:translate(-7px,5px)}}60%{{transform:translate(6px,-4px)}}80%{{transform:translate(-3px,2px)}}100%{{transform:none}}}}
@keyframes flash{{0%{{opacity:0}}12%{{opacity:.38}}100%{{opacity:0}}}}
@keyframes fall{{0%{{opacity:0;transform:translateY(-40px) rotate(0)}}15%{{opacity:1}}100%{{opacity:1;transform:translateY(420px) rotate(540deg)}}}}
@keyframes wob{{0%,100%{{transform:rotate(-5deg)}}50%{{transform:rotate(5deg)}}}}
@keyframes bh{{from{{max-height:0;opacity:0}}to{{max-height:var(--h);opacity:1}}}}
@keyframes wave{{from{{transform:scaleY(.35)}}to{{transform:scaleY(1.15)}}}}
@keyframes pulse2{{0%,100%{{opacity:1}}50%{{opacity:.45}}}}
@keyframes planeX{{from{{transform:translateX(-30px)}}to{{transform:translateX(90px)}}}}
@keyframes spin{{to{{transform:rotate(360deg)}}}}
@keyframes grey{{to{{filter:grayscale(1);opacity:.45}}}}
@keyframes pulse{{0%,100%{{box-shadow:0 0 0 0 rgba(31,168,85,.6)}}50%{{box-shadow:0 0 0 14px rgba(31,168,85,0)}}}}
"""
def A(name,dur,delay,ease="cubic-bezier(.2,.8,.2,1)"): return f"animation:{name} {dur}s {ease} {delay}s both"
def head(text,d=0.05):
    lines=text.split("|"); return "".join(f"<h1 style='margin-top:{0 if i==0 else 6}px;{A('fu',.45,d+i*.12)}'>{hl(l)}</h1>" for i,l in enumerate(lines))
CINE="""<div style='position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.38) 100%)'></div><div style='position:absolute;inset:-20px;pointer-events:none;opacity:.16;mix-blend-mode:multiply;background-image:url(\"data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27><filter id=%27n%27><feTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27 numOctaves=%272%27/></filter><rect width=%27160%27 height=%27160%27 filter=%27url(%23n)%27/></svg>\");animation:grainmv .5s steps(4) infinite'></div>"""
DNPTS='10,20 90,40 160,34 230,80 300,70 370,120 440,112 510,170 570,186'
UPPTS='10,186 90,170 160,176 230,130 300,140 370,90 440,98 510,40 570,20'
def scene_html(sc,dur):
    t=sc["type"]; body=""; BAD=sc.get("tone")=="bad"; TONE="#FF9B93" if BAD else LIME
    if t=="photo":
        chip=f"<div style='position:absolute;left:22px;bottom:22px;background:{TONE};color:#111;border:2px solid #111;border-radius:14px;padding:10px 20px;font-weight:700;font-size:30px;{A('pop',.5,.9)}'>{sc['chip']}</div>" if sc.get("chip") else ""
        bub=f"<div class=card style='position:absolute;right:22px;top:22px;padding:14px 20px;font-size:26px;font-weight:600;{A('pop',.5,1.4)}'>{sc['bubble']}<div style='font-size:18px;color:#c0392b;margin-top:4px'>⏱ Not delivered</div></div>" if sc.get("bubble") else ""
        body=head(sc["headline"])+f"<div style='position:relative;margin-top:28px;flex:1;max-height:600px;border-radius:26px;overflow:hidden;border:2px solid #111;{A('fu',.6,.25)}'><img src='{ph(sc['photo'])}' style='width:100%;height:100%;object-fit:cover;object-position:{sc.get('pos','50% 30%')};{A('push',dur,0,'linear')}'>{chip}{bub}</div>"
    elif t=="pills":
        rows="".join(f"<div class=card style='display:flex;align-items:center;justify-content:space-between;padding:26px 28px;margin-bottom:18px;{A('fu',.5,.4+i*.35)}'><div style='display:flex;align-items:center;gap:16px;font-size:38px;font-weight:600;{A('grey',.5,sc.get('dim',2.2)+i*.15)}'><span style='width:18px;height:18px;border-radius:50%;background:{RED}'></span>{x}</div><div style='font-size:26px;font-weight:700;background:{RED};color:#fff;border-radius:12px;padding:6px 16px;{A('pop',.4,sc.get('dim',2.2)+i*.15)}'>Down</div></div>" for i,x in enumerate(sc["items"]))
        body=head(sc["headline"])+f"<div style='margin-top:44px'>{rows}</div>"
    elif t=="stat" and sc.get("style") in ("receipt","bars","big"):
        stl=sc["style"]; col=RED if BAD else '#111'
        cnt=f"<span id=cnt data-to='{sc['to']}' data-pre='{sc.get('pre','')}' data-suf='{sc.get('suf','')}' data-dec='{sc.get('dec',0)}'>0</span>"
        if stl=="receipt":
            rws="".join(f"<div style='display:flex;justify-content:space-between;font-size:30px;padding:8px 0;border-bottom:2px dashed #bbb;{A('fu',.45,.5+i*.35)}'><span>{a}</span><b>{b}</b></div>" for i,(a,b) in enumerate(sc["rows"]))
            zig="<svg width='100%' height='22' viewBox='0 0 520 22' preserveAspectRatio='none' style='display:block;margin-top:-1px'><polygon points='"+" ".join(f"{i*20},0 {i*20+10},20 {i*20+20},0" for i in range(26))+"' fill='#fff' stroke='#111' stroke-width='2'/></svg>"
            body=head(sc["headline"])+f"<div style='margin-top:40px;width:487px;{A('fu',.6,.3)};transform-origin:top'><div style='background:#fff;border:2px solid #111;border-bottom:0;padding:26px 28px 14px;position:relative;font-family:ui-monospace,Menlo,monospace'><div style='display:flex;align-items:center;gap:10px;font-size:26px;font-weight:700;letter-spacing:2px;margin-bottom:12px'>{icon('receipt',30,'#111',2.2)}COST REPORT</div>{rws}<div style='display:flex;justify-content:space-between;align-items:baseline;margin-top:18px;{A('fu',.5,.5+len(sc['rows'])*.35)}'><span style='font-size:28px;font-weight:700'>{sc['sub']}</span></div><div style='font-size:112px;font-weight:700;letter-spacing:-4px;line-height:1.05;color:{col};{A('pop',.5,.5+len(sc['rows'])*.35)}'>{cnt}</div><div style='position:absolute;right:14px;{"top:12px" if sc.get("stamp_top") else "bottom:34px"};border:5px solid {RED};color:{RED};border-radius:10px;padding:2px 14px;font-size:{34 if sc.get("stamp_top") else 44}px;font-weight:700;transform:rotate(-12deg);{A('pop',.3,1.5)}'>{sc.get('stamp','LOSS')}</div></div>{zig}</div>"
        elif stl=="bars":
            br="".join(f"<div style='margin-top:26px;{A('fu',.45,.5+i*.4)}'><div style='font-size:30px;font-weight:600;margin-bottom:8px'>{a}</div><div style='height:46px;width:{w}%;background:{c};border:2px solid #111;border-radius:12px;transform-origin:left;animation:grow .9s ease-out {.8+i*.4}s both'></div></div>" for i,(a,w,c) in enumerate(sc["bars"]))
            body=head(sc["headline"])+f"<div style='margin-top:34px;font-size:130px;font-weight:700;letter-spacing:-5px;line-height:1;color:{col};{A('pop',.5,.4)}'>{cnt}</div><div style='font-size:30px;font-weight:600;margin-top:6px'>{sc['sub']}</div>{br}"
        else:
            body=head(sc["headline"])+f"<div style='margin-top:70px;font-size:165px;font-weight:700;letter-spacing:-7px;line-height:1;color:{col};{A('pop',.5,.4)}'>{cnt}</div><div style='height:12px;width:420px;background:{col};border-radius:6px;transform-origin:left;animation:grow .8s ease-out 1.2s both;margin-top:6px'></div><div style='font-size:36px;font-weight:600;margin-top:24px;{A('fu',.5,1.5)}'>{sc['sub']}</div>"
    elif t=="stat":
        body=head(sc["headline"])+f"<div class=card style='margin-top:36px;background:{'#fff' if BAD else LIME};padding:40px 30px;text-align:center;{A('pop',.6,.5)}{';animation:pop .6s cubic-bezier(.2,.8,.2,1) .5s both, jolt .5s linear 1.5s both' if BAD else ''}'><div id=cnt data-to='{sc['to']}' data-pre='{sc.get('pre','')}' data-suf='{sc.get('suf','')}' data-dec='{sc.get('dec',0)}' style='font-size:150px;font-weight:700;letter-spacing:-6px;line-height:1;color:{RED if BAD else '#111'}'>0</div><div style='font-size:30px;font-weight:600;margin-top:16px'>{sc['sub']}</div></div><svg viewBox='0 0 584 200' width='487' height='167' preserveAspectRatio='none' style='margin-top:6px;margin-bottom:-80px;overflow:visible;transform:scaleY(.5);transform-origin:top' class='stage'><g class='chk'><polyline points='{UPPTS if sc.get("up") else DNPTS}' fill='none' stroke='#d3382c' stroke-width='9' stroke-linecap='round' stroke-linejoin='round' pathLength='1' stroke-dasharray='1' style='animation:draw 1.6s ease-out .9s both'/><circle cx='570' cy='{20 if sc.get("up") else 186}' r='13' fill='#d3382c' style='animation:pop .4s ease 2.4s both;transform-box:fill-box;transform-origin:center'/></g></svg>"
    elif t=="chats":
        rows="".join(f"<div style='display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #eee;{A('fu',.45,.5+i*.3)}'><div style='width:44px;height:44px;border-radius:50%;overflow:hidden;flex:none'><img src='{ph(r['photo'])}' style='width:100%;height:100%;object-fit:cover;object-position:{r.get('pos','50% 25%')}'></div><div style='flex:1;min-width:0'><div style='font-size:16px;font-weight:700'>{r['name']}</div><div style='font-size:14px;color:#555;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>{r['msg']}</div></div><div style='min-width:24px;height:24px;border-radius:12px;background:#1FA855;color:#fff;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;{A('pop',.4,.9+i*.3)}'>{r['n']}</div></div>" for i,r in enumerate(sc["rows"]))
        body=head(sc["headline"])+f"<div style='margin:22px auto 0;width:272px;background:#0b0b0c;border-radius:42px;padding:9px;box-shadow:0 24px 50px rgba(0,0,0,.25);position:relative;{A('fu',.6,.2)}'><div style='position:absolute;left:50%;top:15px;width:70px;height:20px;margin-left:-35px;background:#0b0b0c;border-radius:12px;z-index:2'></div><div style='background:#fff;color:#111;border-radius:34px;overflow:hidden;height:520px;display:flex;flex-direction:column'><div style='height:40px;display:flex;justify-content:space-between;align-items:flex-end;padding:0 22px 4px;font-size:13px;font-weight:700'><span>9:41</span><span style='display:flex;gap:5px;align-items:center'>{icon('signal',14,'#111',2.4)}{icon('wifi-off',14,'#111',2.4)}{icon('battery-full',18,'#111',2.2)}</span></div><div style='display:flex;align-items:center;gap:8px;background:#fff3cd;padding:9px 12px;font-size:14px;font-weight:600'><span style='display:inline-flex;{A('spin',1,0,'linear')};animation-iteration-count:infinite'>{icon('loader-circle',16,'#111',2.6)}</span>Connecting…</div>{rows}<div style='margin-top:auto;padding:10px 12px;border-top:1px solid #eee;font-size:13px;color:#888;display:flex;align-items:center;gap:8px'>{icon('search',14,'#888',2.2)}Search</div></div></div>"
    elif t=="browser":
        body=head(sc["headline"])+f"<div style='margin-top:30px;border:2px solid #111;border-radius:22px;overflow:hidden;background:#fff;color:#111;{A('fu',.6,.25)}'><div style='background:#eee;padding:14px 18px;display:flex;align-items:center;gap:12px'><span style='display:flex;gap:7px'><i style='width:13px;height:13px;border-radius:50%;background:#ff5f57'></i><i style='width:13px;height:13px;border-radius:50%;background:#febc2e'></i><i style='width:13px;height:13px;border-radius:50%;background:#28c840'></i></span><div style='flex:1;background:#fff;border-radius:12px;padding:8px 16px;font-size:22px;display:flex;align-items:center;gap:8px'>{icon('lock',18,'#555',2.2)}<span>{sc['url']}</span></div></div><div style='position:relative;height:430px;overflow:hidden'><img src='{ph(sc['photo'])}' style='width:100%;height:100%;object-fit:cover;object-position:{sc.get('pos','50% 30%')};{A('push',dur,0,'linear')}'><div style='position:absolute;left:0;right:0;bottom:0;padding:26px;background:linear-gradient(transparent,rgba(0,0,0,.75));color:#fff'><div style='font-size:40px;font-weight:700;line-height:1.1'>{sc['site_title']}</div><div style='display:inline-block;margin-top:16px;background:#1FA855;border-radius:14px;padding:14px 30px;font-size:28px;font-weight:700;{A('pulse',1.2,1.2,'ease')};animation-iteration-count:infinite'>{sc['cta']}</div></div></div><div style='display:flex;gap:12px;padding:16px 18px'><span style='background:{LIME};border-radius:10px;padding:6px 14px;font-size:22px;font-weight:700;{A('pop',.4,2.0)}'>Open 24/7</span><span style='background:#eee;border-radius:10px;padding:6px 14px;font-size:22px;font-weight:700;{A('pop',.4,2.3)}'>You own it</span></div></div>"
    elif t=="stage":
        acts=""
        for ob in sc["objects"]:
            k=ob["k"]; d=ob.get("d",0.3); 
            if k=="person":
                ent={"L":f"animation:inL .6s cubic-bezier(.2,.8,.2,1) {d}s both","R":f"animation:inR .6s cubic-bezier(.2,.8,.2,1) {d}s both","pop":f"animation:pop .5s ease {d}s both"}[ob.get("enter","pop")]
                inner=C.person(ob.get("skin","a"),ob.get("shirt","lav"),ob.get("pose","stand"),ob.get("expr","smile"),ob.get("apron"),ob.get("hat",False),ob.get("hair","short"),False,ob.get("dress"),ob.get("anim"),ob.get("expr2"),ob.get("expr2_at",0),ob.get("sweat",False),ob.get("hairc"))
                if ob.get("exit"): ent+=f", {'outR' if ob.get('exit_dir','R')=='R' else 'outL'} .8s ease-in {ob['exit']}s forwards"
                body_in=f"<g style='animation:bob 1.6s ease-in-out {d+.6}s infinite'>{inner}</g>"
                if ob.get("pace"): body_in=f"<g style='animation:pace 1.8s ease-in-out infinite alternate'>{body_in}</g>"
                acts+=C.actor(ob["x"],ob["y"],ob.get("s",1),ent+";transform-box:fill-box",body_in,ob.get("flip",False))
            elif k=="float": acts+=f"<g class='chk'><text x='{ob['x']}' y='{ob['y']}' font-size='{ob.get('size',44)}' fill='{ob.get('color','#e5322d')}' style='animation:floaty 1.8s ease-out {ob.get('d',0)}s infinite;transform-box:fill-box;transform-origin:center'>{ob['text']}</text></g>"
            elif k=="prop": acts+=C.prop(ob)
            elif k=="svg": acts+=f"<g class='chk' style='{ob.get('style','')}'>{ob['svg']}</g>"
            elif k=="counter": acts+=C.counter(ob["x"],ob["y"],ob["w"],ob.get("h",100))
            elif k=="awning": acts+=C.awning(ob["x"],ob["y"],ob["w"])
            elif k=="sign": acts+=C.sign(ob["x"],ob["y"],ob["text"],ob.get("color","#1FA855"),f"animation:pop .5s ease {d}s both;transform-box:fill-box;transform-origin:center top")
            elif k=="bubble": acts+=C.bubble(ob["x"],ob["y"],ob["text"],ob.get("w",84),ob.get("h",56),f"animation:pop .45s ease {d}s both;transform-box:fill-box;transform-origin:center bottom",ob.get("tail","left"))
            elif k=="phone": acts+=C.phone_prop(ob["x"],ob["y"],ob["w"],ob["h"],ob.get("lines",[]),ob.get("spinner",False),f"animation:pop .5s ease {d}s both;transform-box:fill-box;transform-origin:center")
        chip=f"<div style='position:absolute;left:0;top:410px;background:{TONE};color:#111;border:2px solid #111;border-radius:14px;padding:8px 18px;font-weight:700;font-size:28px;{A('pop',.5,.8)}'>{sc['chip']}</div>" if sc.get("chip") else ""
        body=head(sc["headline"])+f"<div style='position:relative;margin-top:34px;width:487px;height:434px'>{chip}<svg viewBox='0 0 584 520' width='487' height='434' style='position:absolute;left:0;top:0;overflow:visible' class='stage'>{acts}</svg></div>"
    elif t=="kinetic":
        ls="".join(f"<div style='font-size:{sc.get('size',96)}px;font-weight:700;letter-spacing:-3px;line-height:1.0;margin-top:10px;{A('pop',.45,.2+i*sc.get('gap',.5))}'>{hl(l)}</div>" for i,l in enumerate(sc["big"]))
        sub=f"<div style='font-size:32px;font-weight:600;margin-top:30px;{A('fu',.5,.4+len(sc['big'])*sc.get('gap',.5))}'>{sc['sub']}</div>" if sc.get("sub") else ""
        body=f"<div style='margin-top:{sc.get('top',120)}px'>{ls}{sub}</div>"
    elif t=="timeline":
        n=len(sc["events"]); H=n*104
        rows="".join(f"<div style='position:relative;padding-left:46px;height:104px;{A('fu',.45,.5+i*.55)}'><div style='position:absolute;left:0;top:6px;width:24px;height:24px;border-radius:50%;background:{TONE if i==n-1 else '#fff'};border:3px solid #111'></div><div style='font-size:22px;font-weight:700;opacity:.65;letter-spacing:.5px'>{a}</div><div style='font-size:34px;font-weight:600;line-height:1.1;margin-top:4px'>{b}</div></div>" for i,(a,b) in enumerate(sc["events"]))
        body=head(sc["headline"])+f"<div style='position:relative;margin-top:40px'><div style='position:absolute;left:10px;top:12px;width:4px;height:{H-30}px;background:#111;border-radius:2px;transform-origin:top;animation:growY {n*.55+.4}s linear .4s both'></div>{rows}</div>"
    elif t=="versus":
        def col(c,bad,delay):
            its="".join(f"<div style='display:flex;gap:8px;align-items:flex-start;font-size:25px;font-weight:600;line-height:1.15;margin-top:12px'>{icon('x' if bad else 'check',20,'#d3382c' if bad else '#1c8a4c',3)}<span>{x}</span></div>" for x in c["items"])
            return f"<div class=card style='flex:1;padding:20px 16px;background:{'#fff0ee' if bad else '#fff'};{A('pop',.5,delay)}{';animation:pop .5s ease '+str(delay)+'s both, jolt .5s linear '+str(delay+.9)+'s both' if bad else ''}'><div style='display:flex;align-items:center;gap:8px;font-size:22px;font-weight:700;letter-spacing:1px;text-transform:uppercase'>{icon(c['icon'],26,'#111',2.4)}{c['title']}</div>{its}</div>"
        body=head(sc["headline"])+f"<div style='display:flex;gap:12px;margin-top:44px'>{col(sc['left'],False,.5)}{col(sc['right'],True,1.4)}</div>"
    elif t=="thread":
        ms="".join(f"<div style='display:flex;justify-content:{'flex-end' if m['from']=='me' else 'flex-start'};margin-top:10px;{A('fu',.35,.7+i*.7)}'><div style='max-width:78%;padding:9px 13px;border-radius:18px;font-size:17px;font-weight:500;line-height:1.2;background:{'#1FA855' if m['from']=='me' else '#e9e9eb'};color:{'#fff' if m['from']=='me' else '#111'}'>{m['text']}</div></div>" for i,m in enumerate(sc["msgs"]))
        body=head(sc["headline"])+f"<div style='margin:26px auto 0;width:272px;zoom:{sc.get("zoom",1)};background:#0b0b0c;border-radius:42px;padding:9px;box-shadow:0 24px 50px rgba(0,0,0,.25);position:relative;{A('fu',.6,.2)}'><div style='position:absolute;left:50%;top:15px;width:70px;height:20px;margin-left:-35px;background:#0b0b0c;border-radius:12px;z-index:2'></div><div style='background:#fff;color:#111;border-radius:34px;overflow:hidden;height:{sc.get('h',500)}px;display:flex;flex-direction:column'><div style='height:40px;display:flex;justify-content:space-between;align-items:flex-end;padding:0 22px 4px;font-size:13px;font-weight:700'><span>{sc.get('time','9:41')}</span><span style='display:flex;gap:5px'>{icon('signal',14,'#111',2.4)}{icon('battery-full',18,'#111',2.2)}</span></div><div style='display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #eee;font-size:16px;font-weight:700'>{icon('chevron-left',18,'#111',2.4)}<div style='width:28px;height:28px;border-radius:50%;background:{TONE};display:flex;align-items:center;justify-content:center;font-size:14px'>{sc['contact'][0]}</div>{sc['contact']}</div><div style='padding:6px 12px'>{ms}</div></div></div>"
    elif t=="call":
        # live phone call: in-call screen + transcript bubbles synced to each voice line, set in front of the story's place
        # sc: env {icons:[..], tag, tint}, caller, sub, show:[per line text or null], tags {who:{label,icon,color}}
        tl=sc.get("_tl",[]); TG=sc.get("tags",{}); env=sc.get("env",{})
        def bub(i,ln):
            L={"t":ln} if isinstance(ln,str) else ln; who=L.get("who","narrator")
            txt=(sc.get("show") or [None]*99)[i] if sc.get("show") else L.get("show",L["t"] if who!="narrator" else None)
            if not txt: return ""
            g=TG.get(who,{"label":who,"icon":"user","color":"#e9e9eb"}); me=g.get("side","left")=="right"
            d=tl[i][0] if i<len(tl) else .5+i*.8; H=46+23*(-(-len(re.sub(r'\*','',txt))//17))
            hi=re.sub(r"\*(.+?)\*",lambda m:f"<b style='background:{RED};color:#fff;padding:0 5px;border-radius:6px'>{m.group(1)}</b>",txt)
            return f"<div style='overflow:hidden;flex:none;animation:bh .35s ease {d:.2f}s both;--h:{H+120}px'><div style='display:flex;justify-content:{'flex-end' if me else 'flex-start'};padding-top:8px'><div style='max-width:86%;padding:7px 11px 9px;border-radius:16px;background:{g['color']};color:{g.get('ink','#111')};font-size:18px;font-weight:500;line-height:1.25'><div style='display:flex;align-items:center;gap:5px;font-size:12px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;opacity:.75'>{icon(g['icon'],13,g.get('ink','#111'),2.6)}{g['label']}</div>{hi}</div></div></div>"
        bubs="".join(bub(i,l) for i,l in enumerate(sc["lines"]))
        bars="".join(f"<i style='display:block;width:5px;border-radius:3px;background:#1FA855;height:{8+((k*37)%26)}px;animation:wave {.5+(k%5)*.09:.2f}s ease-in-out {k*.05:.2f}s infinite alternate'></i>" for k in range(17))
        bgi="".join(f"<div style='position:absolute;{p}'>{icon(n,s,'rgba(0,0,0,.16)',1.6)}</div>" for n,s,p in zip(env.get("icons",["scissors","armchair"]),(170,150,120),("left:-18px;top:30px;transform:rotate(-14deg)","right:-22px;top:250px;transform:rotate(10deg)","left:-6px;bottom:20px")))
        mirror="".join(f"<i style='position:absolute;left:{50+44*math.cos(a*math.pi/5):.1f}%;top:{50+44*math.sin(a*math.pi/5):.1f}%;width:12px;height:12px;margin:-6px;border-radius:50%;background:#fff6c8;box-shadow:0 0 12px #ffe27a'></i>" for a in range(10)) if env.get("mirror") else ""
        mir=f"<div style='position:absolute;left:300px;top:28px;width:170px;height:170px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffffff,#cfe3ea);border:6px solid #111;opacity:.9'>{mirror}</div>" if env.get("mirror") else ""
        tag=f"<div style='position:absolute;left:0;top:0;background:#ffe27a;border:2px solid #111;border-width:0 2px 2px 0;padding:6px 12px;font-size:16px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;z-index:3'>{env.get('tag','')}</div>" if env.get("tag") else ""
        phone=f"<div style='position:absolute;left:50%;top:{sc.get('ptop',20)}px;margin-left:-165px;width:330px;background:#0b0b0c;border-radius:42px;padding:9px;box-shadow:0 24px 50px rgba(0,0,0,.3);{A('fu',.6,.15)}'><div style='position:absolute;left:50%;top:15px;width:70px;height:20px;margin-left:-35px;background:#0b0b0c;border-radius:12px;z-index:2'></div><div style='border-radius:34px;overflow:hidden;height:{sc.get('h',540)}px;display:flex;flex-direction:column;background:linear-gradient(#1d2b26,#0f1513);color:#fff;padding:44px 12px 14px'><div style='text-align:center'><div style='width:62px;height:62px;margin:0 auto;border-radius:50%;background:{sc.get('avatar','#3a4b45')};display:flex;align-items:center;justify-content:center;animation:pulse 1.4s ease infinite'>{icon(sc.get('caller_icon','phone'),32,'#fff',2)}</div><div style='font-size:22px;font-weight:700;margin-top:8px'>{sc.get('caller','Unknown')}</div><div style='font-size:13px;opacity:.7;margin-top:2px;display:flex;justify-content:center;align-items:center;gap:6px'><i style='width:8px;height:8px;border-radius:50%;background:#1FA855'></i>{sc.get('sub','On call')}</div></div><div style='flex:1;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;margin-top:8px;-webkit-mask-image:linear-gradient(transparent,#000 46px)'>{bubs}</div><div style='display:flex;gap:4px;align-items:center;justify-content:center;height:34px;margin-top:8px'>{bars}</div><div style='display:flex;justify-content:center;margin-top:10px'><div style='width:52px;height:52px;border-radius:50%;background:#e5322d;display:flex;align-items:center;justify-content:center'>{icon('phone-off',24,'#fff',2.2)}</div></div></div></div>"
        body=head(sc["headline"])+f"<div style='position:relative;margin-top:22px;width:487px;height:{sc.get('h',540)+60}px'><div style='position:absolute;inset:0;border-radius:22px;background:{env.get('tint','rgba(255,255,255,.35)')};border:2px solid #111;overflow:hidden;{A('fu',.5,.05)}'>{bgi}{mir}{tag}</div>{phone}</div>"
    elif t=="realphoto":
        # full-bleed REAL photo (assets/photos), slow push, white caption cards, timed call subtitles, picture-in-picture
        img="file://"+os.path.join(HERE,"assets","photos",sc["img"]); kb=sc.get("kb",[1.0,1.1]); pos=sc.get("pos","50% 50%")
        pre=(f"<style>@keyframes kb{{from{{transform:scale({kb[0]})}}to{{transform:scale({kb[1]})}}}}.safe h1{{font-size:46px}}.safe h1 span.bx{{background:#fff;color:#111;padding:2px 12px;border-radius:8px;box-decoration-break:clone;-webkit-box-decoration-break:clone;line-height:1.32}}</style>"
             f"<div style='position:absolute;inset:0;overflow:hidden;background:#000'><div style='position:absolute;inset:0;background:url({img}) {pos}/cover no-repeat;transform-origin:{sc.get('origin','50% 50%')};animation:kb {dur:.2f}s linear both'></div></div>")
        hd="".join(f"<h1 style='margin-top:{0 if i==0 else 8}px;{A('fu',.45,.1+i*.12)}'><span class=bx>{hl(l)}</span></h1>" for i,l in enumerate(sc["headline"].split("|"))) if sc.get("headline") else ""
        tl=sc.get("_tl",[]); SP=sc.get("subs",{}); subs=""
        for i,ln in enumerate(sc["lines"]):
            if isinstance(ln,str) or ln.get("who") not in SP or i>=len(tl): continue
            g=SP[ln["who"]]; t0=tl[i][0]; t1=tl[i+1][0] if i+1<len(tl) else dur
            txt=re.sub(r"\*(.+?)\*",lambda m:f"<span style='color:{g.get('hi',RED)}'>{m.group(1)}</span>",ln.get("show",ln["t"]))
            subs+=(f"<div style='position:absolute;left:0;right:0;bottom:{g.get('bottom',0)}px;opacity:0;animation:fu .25s ease {t0:.2f}s both, hide .12s ease {t1-.05:.2f}s forwards'>"
                   f"<div style='background:{g.get('color','#fff')};color:{g.get('ink','#111')};border-radius:20px;padding:14px 18px 16px'>"
                   f"<div style='display:flex;align-items:center;gap:7px;font-size:15px;font-weight:800;letter-spacing:1px;text-transform:uppercase;opacity:.8'>{icon(g.get('icon','phone'),17,g.get('ink','#111'),2.6)}{g['label']}</div>"
                   f"<div style='font-size:30px;font-weight:700;line-height:1.2;margin-top:6px'>{txt}</div></div></div>")
        pip=""
        if sc.get("pip"):
            P=sc["pip"]; pt=tl[P["line"]][0] if "line" in P and P["line"]<len(tl) else P.get("at",1)
            pip=(f"<div style='position:absolute;right:0;top:{P.get('top',150)}px;width:{P.get('w',210)}px;{A('pop',.4,pt)}'><div style='border:4px solid #fff;border-radius:18px;overflow:hidden;height:{P.get('h',280)}px;background:url(file://{os.path.join(HERE,'assets','photos',P['img'])}) {P.get('pos','50% 30%')}/cover'></div>"
                 f"<div style='margin-top:6px;background:#fff;color:#111;border-radius:10px;padding:5px 10px;font-size:15px;font-weight:800;text-align:center'>{P['label']}</div></div>")
        lt=sc.get("lt"); ltx=f"<div style='position:absolute;left:0;bottom:{lt.get('bottom',0)}px;{A('fu',.4,lt.get('d',.6))}'><div style='background:#fff;color:#111;border-radius:14px;padding:10px 16px;border-left:8px solid {LIME if not BAD else RED}'><div style='font-size:15px;font-weight:800;letter-spacing:1.2px;opacity:.6'>{lt['tag']}</div><div style='font-size:26px;font-weight:700;margin-top:2px'>{lt['text']}</div></div></div>" if lt else ""
        cta=sc.get("cta")
        ctx=f"<div style='position:absolute;left:0;right:0;bottom:{cta.get('bottom',0)}px;{A('pop',.5,cta.get('d',1.0))}'><div style='background:{LIME};color:#111;border-radius:22px;padding:18px 22px;text-align:center'><div style='font-size:24px;font-weight:700'>{cta.get('pre','DM us the word')}</div><div style='font-size:76px;font-weight:900;letter-spacing:3px;line-height:1.02'>{cta['word']}</div><div style='font-size:20px;font-weight:600;margin-top:4px'>{cta.get('sub','')}</div></div></div>" if cta else ""
        body=hd+pip+subs+ltx+ctx
    elif t=="realphone":
        # phone at true 19.5:9 proportions over a blurred real photo; screens copied from real UI references (assets/refs):
        # "aicall" = Google Search local results + "Let Google call" card -> calling status; "catalogue" = WhatsApp Business catalog
        PW,PHh=(300,650) if sc.get("headline") else (380,823); v=sc.get("screen","aicall"); P=lambda f:"file://"+os.path.join(HERE,"assets","photos",f)
        bgp=f"<div style='position:absolute;inset:-40px;background:url({P(sc['bgimg'])}) {sc.get('bgpos','50% 50%')}/cover;filter:blur(16px) brightness(.8)'></div>" if sc.get("bgimg") else ""
        pre=f"<div style='position:absolute;inset:0;overflow:hidden;background:#222'>{bgp}</div>"
        thumb=lambda f,pos,w=74,h=74,r=10:f"<div style='width:{w}px;height:{h}px;border-radius:{r}px;flex:none;background:url({P(f)}) {pos}/cover'></div>"
        if v=="aicall":
            press=sc.get("press",1.0)
            def place(n,r,c,typ,st,f,pos,d):
                return (f"<div style='display:flex;gap:10px;padding:10px 0;border-bottom:1px solid #e8eaed;{A('fu',.3,d)}'><div style='flex:1;min-width:0'><div style='font-size:16px;color:#202124'>{n}</div>"
                        f"<div style='font-size:13px;color:#4d5156'>{r} <span style='color:#fbbc04'>&#9733;</span> ({c})</div><div style='font-size:13px;color:#4d5156'>{typ}</div><div style='font-size:13px'><span style='color:#188038'>Open</span><span style='color:#4d5156'> &middot; {st}</span></div></div>{thumb(f,pos)}</div>")
            places=place("Happy Paws Grooming","4.8","212","Pet groomer &middot; 12 Elm St","Closes 6PM","groomer_dog_pexels19145889.jpg","30% 30%",.2)+place("Suds &amp; Pups","4.6","98","Pet groomer &middot; 301 Main St","Closes 7PM","groomer_table_pexels6130991.jpg","55% 60%",.35)
            card=(f"<div style='margin:12px -6px 0;background:#fff;border-radius:18px;padding:14px 16px 16px;box-shadow:0 0 0 1px #e3e3e3,0 0 24px rgba(66,133,244,.25);{A('pop',.4,.6)}'>"
                  f"<div style='font-size:20px;color:#1f1f1f'>Let Google call</div><div style='font-size:13.5px;color:#444746;line-height:1.4;margin-top:4px'>Google can call a few nearby groomers to check pricing and availability.</div>"
                  f"<div style='margin-top:12px;border-radius:24px;padding:2px;background:linear-gradient(90deg,#ea4335,#fbbc04,#34a853,#4285f4)'><div style='border-radius:22px;background:#f0f4f9;padding:9px;display:flex;justify-content:center;align-items:center;gap:8px;font-size:15px;font-weight:600;color:#1f1f1f;animation:pressb .25s ease {press}s both'>{icon('phone',16,'#1f1f1f',2)}Get started</div></div></div>")
            calls=""
            for i,(n,ok) in enumerate(sc.get("calls",[["Happy Paws Grooming",True],["Suds & Pups",True],["Bark Avenue Spa",False]])):
                d=press+.9+i*.3; dd=press+2.2+i*.6
                calls+=(f"<div style='display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #e8eaed;{A('fu',.3,d)}'><div style='width:34px;height:34px;border-radius:50%;background:#e8f0fe;display:flex;align-items:center;justify-content:center'>{icon('phone-outgoing',17,'#1a73e8',2.2)}</div><div style='flex:1;font-size:15px;color:#202124'>{n}</div>"
                        f"<div style='position:relative;width:96px;height:18px'><span style='position:absolute;right:0;font-size:13px;color:#1a73e8;animation:hide .01s linear {dd:.2f}s forwards'>Calling...</span><span style='position:absolute;right:0;font-size:13px;font-weight:600;opacity:0;color:{'#188038' if ok else '#80868b'};animation:show .01s linear {dd:.2f}s forwards'>{'Got a quote' if ok else 'No answer'}</span></div></div>")
            sheet=(f"<div style='position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:22px 22px 0 0;box-shadow:0 -1px 0 #e3e3e3;padding:10px 16px 18px;transform:translateY(105%);animation:sheet .45s cubic-bezier(.2,.8,.2,1) {press+.3:.2f}s forwards'>"
                   f"<div style='width:36px;height:4px;border-radius:2px;background:#c4c7c5;margin:0 auto 10px'></div><div style='display:flex;align-items:center;gap:6px;font-size:13px;color:#0b57d0;font-weight:600'>{icon('sparkles',15,'#0b57d0',2)}AI calling for you</div>"
                   f"<div style='font-size:19px;color:#1f1f1f;margin:4px 0 4px'>Full groom, medium dog, Saturday</div>{calls}"
                   f"<div style='display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13.5px;color:#444746;{A('fu',.3,sc.get('toast',4.4))}'>{icon('mail',16,'#444746',2)}Quotes will be emailed to you in about 30 min</div></div>")
            scr=(f"<div style='padding:4px 16px 0'><div style='display:flex;align-items:center;gap:10px;background:#f0f4f9;border-radius:24px;padding:10px 14px;font-size:15px;color:#1f1f1f'>{icon('search',17,'#444746',2.2)}dog groomers near me</div>"
                 f"<div style='display:flex;gap:16px;font-size:13px;color:#444746;padding:10px 4px 0;border-bottom:1px solid #e8eaed'><span style='color:#0b57d0;border-bottom:3px solid #0b57d0;padding-bottom:7px'>All</span><span>Maps</span><span>Images</span><span>News</span></div>{places}{card}</div>{sheet}")
            pre+="<style>@keyframes sheet{to{transform:none}}@keyframes pressb{0%{transform:scale(1)}50%{transform:scale(.95);background:#dbe6f7}100%{transform:scale(1);background:#dbe6f7}}</style>"
        else:
            items="".join(f"<div style='display:flex;gap:12px;padding:10px 14px;{A('fu',.3,.5+i*.3)}'>{thumb(f,pos,64,64,6)}<div style='flex:1;min-width:0'><div style='font-size:15px;font-weight:600;color:#111b21'>{n}</div><div style='font-size:13px;color:#667781;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'>{ds}</div><div style='font-size:13px;color:#111b21;margin-top:2px'>{p}</div></div></div>"
                          for i,(n,ds,p,f,pos) in enumerate(sc.get("items",[["Full groom, small dog","Bath, cut, nails, ears","N$280.00","groomer_table_pexels6130991.jpg","60% 55%"],["Full groom, large dog","Bath, cut, nails, ears","N$420.00","groomer_dog_pexels19145889.jpg","35% 40%"],["Wash & blow-dry","Shampoo, conditioner, dry","N$180.00","groomer_dog_pexels19145889.jpg","20% 20%"],["Nail trim","Walk-in, 10 minutes","N$80.00","groomer_table_pexels6130991.jpg","50% 75%"]])))
            scr=(f"<div style='background:#008069;color:#fff;padding:10px 14px 12px;display:flex;align-items:center;gap:16px;font-size:19px;font-weight:500'>{icon('arrow-left',22,'#fff',2.2)}Catalog<span style='flex:1'></span>{icon('ellipsis-vertical',20,'#fff',2.2)}</div>"
                 f"<div style='height:150px;background:url({P('groomer_dog_pexels19145889.jpg')}) 40% 35%/cover;display:flex;align-items:center;justify-content:center'><div style='color:#fff;font-size:26px;font-weight:700;text-shadow:0 1px 3px rgba(0,0,0,.6)'>{sc.get('shop','Paws &amp; Co. Windhoek')}</div></div>"
                 f"<div style='padding:6px 0'>{items}</div>"
                 f"<div style='margin:6px 14px;border:1px solid #d1d7db;border-radius:22px;text-align:center;padding:10px;font-size:15px;font-weight:600;color:#008069;{A('pop',.3,2.0)}'>Message business</div>")
        phone=(f"<div style='position:relative;margin:{sc.get('pm',10 if sc.get('headline') else -92)}px auto 0;width:{PW}px;height:{PHh}px;{A('fu',.5,.05)}'><div style='position:absolute;inset:0;border-radius:52px;background:linear-gradient(135deg,#e9e9e9,#a9a9a9 40%,#f2f2f2 60%,#9c9c9c);padding:4px'><div style='width:100%;height:100%;border-radius:48px;background:#0a0a0a'></div></div>"
               f"<div style='position:absolute;left:13px;top:13px;right:13px;bottom:13px;background:#fff;border-radius:40px;overflow:hidden;font-family:Roboto,Inter,sans-serif'>"
               f"<div style='height:40px;display:flex;justify-content:space-between;align-items:center;padding:4px 24px 0;font-size:15px;font-weight:600;color:{'#fff;background:#008069' if v!='aicall' else '#1f1f1f'}'><span>{sc.get('clock','12:28')}</span><span style='width:14px;height:14px;border-radius:50%;background:#000'></span><span style='display:flex;gap:4px'>{icon('wifi',15,'#fff' if v!='aicall' else '#1f1f1f',2.4)}{icon('battery-full',17,'#fff' if v!='aicall' else '#1f1f1f',2)}</span></div>"
               f"<div style='position:relative;height:{PHh-26-40}px;overflow:hidden'>{scr}</div></div></div>")
        body=(f"<h1 style='{A('fu',.45,.05)}'><span style='background:#fff;color:#111;padding:2px 12px;border-radius:8px;box-decoration-break:clone;-webkit-box-decoration-break:clone;line-height:1.3;font-size:44px'>{hl(sc['headline'].replace('|','<br>'))}</span></h1>" if sc.get("headline") else "")+phone
    elif t=="dealersite":
        # car-dealer website with live-chat widget (environment of the story); generic, no brand marks
        ms="".join(f"<div style='display:flex;justify-content:{'flex-end' if m['from']=='me' else 'flex-start'};margin-top:9px;{A('fu',.35,m.get('at',.9+i*.8))}'><div style='max-width:84%;padding:9px 12px;border-radius:14px;font-size:17px;font-weight:500;line-height:1.22;background:{'#2563eb' if m['from']=='me' else '#eef0f3'};color:{'#fff' if m['from']=='me' else '#111'};{('border:2px solid '+RED) if m.get('bad') else ''}'>{m['text']}</div></div>" for i,m in enumerate(sc["msgs"]))
        cars="".join(f"<div style='flex:1;border:1px solid #ddd;border-radius:10px;padding:8px;text-align:center'>{icon('car-front',46,'#333',1.6)}<div style='font-size:13px;font-weight:700'>{n}</div><div style='font-size:12px;color:#666'>{p}</div></div>" for n,p in sc.get("cars",[["SUV","$58,195"],["Truck","$36,800"]]))
        body=head(sc["headline"])+f"<div style='position:relative;margin-top:26px;width:487px;border:2px solid #111;border-radius:18px;overflow:hidden;background:#fff;color:#111;{A('fu',.6,.2)}'><div style='background:#eee;padding:10px 14px;display:flex;align-items:center;gap:10px'><span style='display:flex;gap:6px'><i style='width:11px;height:11px;border-radius:50%;background:#ff5f57'></i><i style='width:11px;height:11px;border-radius:50%;background:#febc2e'></i><i style='width:11px;height:11px;border-radius:50%;background:#28c840'></i></span><div style='flex:1;background:#fff;border-radius:10px;padding:6px 12px;font-size:16px;display:flex;align-items:center;gap:6px'>{icon('lock',14,'#555',2.2)}{sc.get('url','yourdealer.com/new-cars')}</div></div><div style='padding:12px 14px 0;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #eee;padding-bottom:10px'><b style='font-size:18px;display:flex;gap:6px;align-items:center'>{icon('car',20,'#111',2.2)}{sc.get('dealer','Valley Motors')}</b><span style='font-size:13px;color:#555'>New · Used · Service</span></div><div style='display:flex;gap:8px;padding:12px 14px;opacity:.55'>{cars}</div><div style='height:{sc.get('h',430)}px'></div><div style='position:absolute;right:12px;bottom:12px;width:330px;background:#fff;border:2px solid #111;border-radius:16px;box-shadow:0 14px 34px rgba(0,0,0,.25);overflow:hidden;{A('pop',.5,.5)}'><div style='background:#111;color:#fff;padding:9px 12px;font-size:15px;font-weight:700;display:flex;align-items:center;gap:8px'>{icon('bot',18,'#D6F25A',2.2)}Chat with us<span style='margin-left:auto;font-size:11px;background:#D6F25A;color:#111;border-radius:6px;padding:2px 6px'>AI</span></div><div style='padding:4px 10px 12px;min-height:{sc.get('ch',380)}px'>{ms}</div></div></div>"
    elif t=="news":
        p=sc["paper"]
        cols="".join(f"<div style='height:9px;border-radius:4px;background:#cfc9bd;margin-top:9px;width:{w}%'></div>" for w in (100,92,100,84,96,70))
        body=f"<div style='margin-top:{sc.get('top',60)}px;transform:rotate(-2.5deg);{A('pop',.6,.2)}'><div style='background:#f6f1e4;color:#111;border:2px solid #111;padding:22px 22px 26px;box-shadow:0 18px 40px rgba(0,0,0,.2)'><div style='font-family:Georgia,serif;font-size:34px;font-weight:700;text-align:center;border-bottom:3px double #111;padding-bottom:8px'>{p['name']}</div><div style='display:flex;justify-content:space-between;font-size:15px;font-weight:600;margin:8px 0 14px'><span>{p['date']}</span><span>{p.get('edition','LATE EDITION')}</span></div><div style='font-family:Georgia,serif;font-size:{p.get('size',46)}px;font-weight:700;line-height:1.05;{A('fu',.5,.9)}'>{p['head']}</div><div style='display:flex;gap:14px;margin-top:16px'><div style='width:150px;height:120px;border:2px solid #111;background:{TONE};display:flex;align-items:center;justify-content:center;flex:none;{A('pop',.5,1.4)}'>{icon(p.get('icon','triangle-alert'),64,'#111',2)}</div><div style='flex:1'>{cols}</div></div></div></div>"+(f"<div style='font-size:32px;font-weight:600;margin-top:34px;{A('fu',.5,1.8)}'>{sc['sub']}</div>" if sc.get('sub') else "")
    elif t=="list":
        its="".join(f"<div class=card style='display:flex;align-items:center;gap:16px;padding:20px 20px;margin-top:16px;{A('fu',.5,.4+i*.55)}'><div style='width:46px;height:46px;border-radius:50%;background:{TONE};border:2px solid #111;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:24px;flex:none'>{i+1}</div><div style='font-size:30px;font-weight:600;line-height:1.1'>{x}</div></div>" for i,x in enumerate(sc["items"]))
        body=head(sc["headline"])+f"<div style='margin-top:20px'>{its}</div>"
    elif t=="object":
        body=head(sc["headline"])+f"<div style='margin:56px auto 0;width:300px;height:300px;border-radius:50%;background:#fff;border:3px solid #111;display:flex;align-items:center;justify-content:center;{A('pop',.6,.4)};{('animation:pop .6s ease .4s both, jolt .5s linear 1.4s both') if BAD else ''}'>{icon(sc['icon'],150,'#d3382c' if BAD else '#111',1.8)}</div><div style='text-align:center;font-size:36px;font-weight:700;margin-top:30px;{A('fu',.5,1.1)}'>{sc['label']}</div>"
    elif t=="comic":
        P=sc["panels"]; n=len(P); ph=int(sc.get("ph",(700-(n-1)*12)//n))
        def panel(i,p):
            bg=p.get("bg",TONE); d=.35+i*.7
            dots=f"background-image:radial-gradient(rgba(0,0,0,.16) 2.2px,transparent 2.6px);background-size:12px 12px;"
            rays=f"<div style='position:absolute;inset:-40%;background:repeating-conic-gradient(rgba(255,255,255,.55) 0 4deg,transparent 4deg 12deg);animation:spin 14s linear infinite;opacity:.9'></div>" if p.get("rays",True) else ""
            sfx=f"<div style='position:absolute;right:10px;bottom:6px;font-family:Impact,Anton,sans-serif;font-size:{p.get('sfxsize',54)}px;letter-spacing:1px;color:#fff;-webkit-text-stroke:3px #111;text-shadow:4px 4px 0 #111;transform:rotate(-8deg);{A('pop',.35,d+.5)}'>{p['sfx']}</div>" if p.get("sfx") else ""
            cap=f"<div style='position:absolute;left:0;top:0;background:#ffe27a;border:2px solid #111;border-width:0 2px 2px 0;padding:6px 12px;font-size:17px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;max-width:78%'>{p['cap']}</div>" if p.get("cap") else ""
            spd=f"<div style='position:absolute;inset:0;{dots}'></div>"
            return f"<div style='position:relative;height:{ph}px;border:4px solid #111;background:{bg};overflow:hidden;{'transform:rotate('+str(p.get('rot',0))+'deg);'}{A('pop',.45,d)}'>{rays}{spd}<div style='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;{A('pop',.5,d+.15)};{'animation:pop .5s ease '+str(d+.15)+'s both, jolt .5s linear '+str(d+.7)+'s both' if p.get('shake') else ''}'>{icon(p['icon'],p.get('isize',130),'#111',2.2)}</div>{cap}{sfx}</div>"
        body=(head(sc["headline"]) if sc.get("headline") else "")+f"<div style='display:flex;flex-direction:column;gap:12px;margin-top:{sc.get('top',10)}px'>{''.join(panel(i,p) for i,p in enumerate(P))}</div>"
    elif t=="promo":
        pre,body=PR.render(sc,dur,sc.get("_tl",[(0,dur)]*len(sc["lines"])))
    elif t=="cinema":
        pre=CN.render(sc,dur)+"<style>h1{color:#fff;text-shadow:0 3px 22px rgba(0,0,0,.75),0 1px 2px rgba(0,0,0,.6)}.lt{position:absolute;left:0;bottom:36px;width:487px}</style>"
        hd=head(sc["headline"]) if sc.get("headline") else ""
        lt=sc.get("lt")
        ltx=f"<div class=lt style='{A('fu',.5,lt.get('d',.8))}'><div style='display:flex;align-items:stretch;background:rgba(10,10,20,.72);border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.18)'><div style='width:8px;background:{TONE}'></div><div style='padding:12px 16px;color:#fff'><div style='font-size:17px;font-weight:800;letter-spacing:1.4px;opacity:.75'>{lt['tag']}</div><div style='font-size:28px;font-weight:700;line-height:1.1;margin-top:3px'>{lt['text']}</div></div></div></div>" if lt else ""
        cta=sc.get("cta")
        ctx=f"<div style='position:absolute;left:0;right:0;bottom:{cta.get('bottom',40)}px;display:flex;justify-content:center;{A('pop',.5,cta.get('d',1.0))}'><div style='background:{LIME};color:#111;border:3px solid #111;border-radius:22px;padding:16px 26px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.45)'><div style='font-size:22px;font-weight:700'>{cta.get('pre','DM us the word')}</div><div style='font-size:64px;font-weight:900;letter-spacing:2px;line-height:1'>{cta['word']}</div><div style='font-size:19px;font-weight:600;margin-top:4px'>{cta.get('sub','')}</div></div></div>" if cta else ""
        body=hd+ltx+ctx
    elif t=="awardcard":
        # backstage of an awards show: velvet curtain, spotlight, red envelope with gold lettering, winner card with a tiny category line, magnifier reveals it (generic, no real logos)
        mz=sc.get("mag_at",2.2)
        curtain="background:repeating-linear-gradient(90deg,#4a0b12 0 22px,#6d1420 22px 34px,#8a1c2a 34px 40px,#5a0e17 40px 56px)"
        spot=f"<div style='position:absolute;left:50%;top:-40px;width:520px;height:620px;margin-left:-260px;background:radial-gradient(ellipse at 50% 0%,rgba(255,244,205,.55),rgba(255,244,205,.12) 55%,transparent 72%);clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);{A('fu',1.2,.1)}'></div>"
        env=f"<div style='position:absolute;left:18px;top:250px;width:250px;height:165px;background:#7d0f1c;border:2px solid #2a0408;border-radius:6px;transform:rotate(-9deg);box-shadow:0 18px 30px rgba(0,0,0,.5);{A('fu',.6,.2)}'><div style='position:absolute;left:0;right:0;top:0;height:82px;background:linear-gradient(160deg,#8f1422,#6a0c17);clip-path:polygon(0 0,100% 0,50% 100%)'></div><div style='position:absolute;left:0;right:0;bottom:26px;text-align:center;font-family:Georgia,serif;font-style:italic;font-size:15px;color:#c9a54a;opacity:.8'>{sc.get('envtext','the winner is')}</div></div>"
        cardh=f"<div style='position:absolute;left:178px;top:70px;width:270px;height:370px;background:#fbf7ee;border:2px solid #c9a54a;border-radius:8px;box-shadow:0 24px 40px rgba(0,0,0,.45);transform:rotate(4deg);text-align:center;color:#111;{A('fu',.7,.6)}'><div style='margin-top:26px;display:flex;justify-content:center'>{icon('star',170,'#c9a54a',1.3)}</div><div style='font-family:Georgia,serif;font-size:20px;letter-spacing:6px;margin-top:8px;color:#8a6d22'>THE AWARDS</div><div style='font-family:Georgia,serif;font-size:24px;font-weight:400;margin-top:22px;line-height:1.2'>{sc.get('winner','“The Film”')}</div><div id=tiny style='position:absolute;left:0;right:0;bottom:20px;font-family:Georgia,serif;font-style:italic;font-weight:300;font-size:11px;color:#9b8a5a'>{sc.get('category','Best Actress')}</div></div>"
        mag=f"<div style='position:absolute;left:228px;top:336px;width:180px;height:180px;border-radius:50%;border:7px solid #111;background:#fbf7ee;box-shadow:0 14px 30px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;overflow:hidden;{A('pop',.5,mz)}'><div style='font-family:Georgia,serif;font-style:italic;font-size:36px;line-height:1;color:{RED};text-align:center;font-weight:700'>{sc.get('category','Best Actress')}</div></div><div style='position:absolute;left:385px;top:488px;width:22px;height:90px;background:#111;border-radius:10px;transform:rotate(-40deg);transform-origin:top;{A('pop',.5,mz)}'></div>"
        lab=f"<div style='position:absolute;left:14px;top:20px;background:#ffe27a;border:2px solid #111;padding:6px 12px;font-size:17px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;{A('pop',.4,.4)}'>{sc.get('cap','Backstage')}</div>" if sc.get("cap",True) else ""
        body=head(sc["headline"])+f"<div style='position:relative;margin-top:24px;width:487px;height:{sc.get('h',640)}px;border:3px solid #111;border-radius:18px;overflow:hidden;{curtain};{A('fu',.5,.05)}'><div style='position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,transparent 30%,rgba(0,0,0,.55) 100%)'></div>{spot}<div style='position:absolute;left:0;right:0;bottom:0;height:120px;background:linear-gradient(#2a1a10,#160d08)'></div>{env}{cardh}{mag}{lab}</div>"
    elif t=="question":
        body=head(sc["headline"])+f"<div class=card style='margin-top:60px;padding:36px;display:flex;gap:22px;align-items:center;{A('pop',.6,.6)}'><div style='width:70px;height:70px;border-radius:50%;background:{LIME};display:flex;align-items:center;justify-content:center;font-size:42px;flex:none'>?</div><div style='font-size:40px;font-weight:600;line-height:1.2'>{sc['q']}</div></div>"
    extra=""
    pre=locals().get('pre','')
    if BAD: extra+=f"<style>.hl{{background:{TONE}}}</style>"
    if sc.get("flash"): extra+=f"<div style='position:absolute;inset:0;background:#E5322D;pointer-events:none;{A('flash',.7,sc['flash'],'ease-out')}'></div>"
    if False:
        import random; random.seed(7); cols=["#FF6B6B","#FFD23F","#3BCEAC","#5B8DEF","#B084F5","#fff"]
        extra+="".join(f"<i style='position:absolute;left:{random.randint(60,660)}px;top:150px;width:{random.randint(9,15)}px;height:{random.randint(14,22)}px;background:{random.choice(cols)};border:1.5px solid #111;border-radius:3px;animation:fall {random.uniform(1.6,2.6):.2f}s ease-in {sc['confetti']+random.random()*.9:.2f}s both'></i>" for _ in range(34))
    return f"<html><head><style>{CSS}</style>{extra if BAD else ''}</head><body>{pre}{extra if not BAD else extra.replace('<style>.hl{background:'+TONE+'}</style>','')}<div class=safe style='{A('sc',.3,0)}{';animation:sc .3s ease both,camera '+str(dur)+'s linear both' if sc.get('cine') else ''}'>{body}</div>{CINE if sc.get('cine') else ''}</body></html>"
# ---------- audio fx / music
def tone(f,d,sr,vol=.25,dec=18):
    t=np.arange(int(d*sr))/sr; return (np.sin(2*np.pi*f*t)*np.exp(-dec*t)*vol).astype(np.float32)
def place(fx,sr,t,p,g=1.0):
    i=int(t*sr)
    if i<0 or i>=len(fx): return
    q=p[:len(fx)-i]; fx[i:i+len(q)]+=q*g
def pop(sr,f=620,vol=.3):
    t=np.arange(int(.12*sr))/sr; fr=f*(1+1.2*np.exp(-40*t)); return (np.sin(2*np.pi*np.cumsum(fr)/sr)*np.exp(-30*t)*vol).astype(np.float32)
def thud(sr,f=70,d=.5,vol=.5):
    t=np.arange(int(d*sr))/sr; fr=f*(1+1.5*np.exp(-25*t)); return (np.sin(2*np.pi*np.cumsum(fr)/sr)*np.exp(-9*t)*vol).astype(np.float32)
def buzz(sr,f=150,d=.32,vol=.22):
    t=np.arange(int(d*sr))/sr; w=np.sign(np.sin(2*np.pi*f*t))*.6+np.sin(2*np.pi*f*2.01*t)*.4; return (w*np.minimum(1,t*80)*np.exp(-5*t)*vol).astype(np.float32)
def ding(sr,f=1175,vol=.2):
    t=np.arange(int(.9*sr))/sr; return ((np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.76*t))*np.exp(-5*t)*vol).astype(np.float32)
def sparkle(sr,vol=.12):
    out=np.zeros(int(.7*sr),dtype=np.float32)
    for k,f in enumerate([1568,2093,2637,3136]):
        p=tone(f,.25,sr,vol,14); j=int(k*.06*sr); out[j:j+len(p)]+=p
    return out
def mix(v,sr,scenes,total):
    n=len(v); fx=np.zeros(n,dtype=np.float32)
    for sc,s in zip(spec["scenes"],scenes):
        t0=s["start"]
        if spec.get("scene_pop",False): place(fx,sr,t0+.05,pop(sr,520,.18))
        ty=sc["type"]; bad=sc.get("tone")=="bad"
        if ty=="call" and sc.get("ring",True):
            for r in range(sc.get("rings",1)):
                rt=np.arange(int(.9*sr))/sr; rr=((np.sin(2*np.pi*440*rt)+np.sin(2*np.pi*480*rt))*.05*(np.sin(2*np.pi*20*rt)>0)).astype(np.float32); place(fx,sr,t0+.15+r*1.2,rr)
        if ty=="stat":
            for k in range(10): place(fx,sr,t0+.5+k*.085,tone(500+k*60,.1,sr,.1,30))
            place(fx,sr,t0+1.5,thud(sr,60,.7,.7))
            if bad: place(fx,sr,t0+1.5,buzz(sr,110,.5,.25))
        if ty=="awardcard":
            place(fx,sr,t0+.7,pop(sr,520,.22)); place(fx,sr,t0+sc.get("mag_at",2.2),ding(sr,1047,.2))
        if ty=="pills":
            for i in range(len(sc["items"])): place(fx,sr,t0+sc.get("dim",2.2)+i*.15,buzz(sr,160-i*12,.28,.2))
        if ty=="chats":
            for k in range(len(sc["rows"])): place(fx,sr,t0+.9+k*.3,ding(sr,1568,.1)[:int(.4*sr)])
        if ty=="stage":
            for ob in sc["objects"]:
                d=t0+ob.get("d",.3); k=ob["k"]
                if k=="bubble": place(fx,sr,d,pop(sr,700 if ob["text"] not in("!!","?") else 420,.28))
                elif k=="person": place(fx,sr,d+.3,thud(sr,90,.18,.22)); place(fx,sr,d+.5,thud(sr,85,.18,.18))
                elif k=="sign": place(fx,sr,d,ding(sr,1319,.22))
                elif k=="phone" and ob.get("spinner"): place(fx,sr,d,buzz(sr,130,.45,.22))
                elif k=="float": place(fx,sr,d,sparkle(sr))
        if ty=="promo":
            for e in sc["els"]:
                k=e["k"]; d=e.get("d",.3)
                if k not in("space","confetti"): place(fx,sr,t0+d+.05,pop(sr,560,.2))
                if k=="phone":
                    for m in e["msgs"]: place(fx,sr,t0+m["d"]+.05,pop(sr,880 if m["from"]=="me" else 620,.22))
                    for tt,nb in e.get("badge",[]): place(fx,sr,t0+tt,tone(1300,.08,sr,.12,30))
                if k=="moon":
                    for tt,nb in e.get("badge",[]): place(fx,sr,t0+tt,tone(1100+nb*40,.08,sr,.12,30))
                if k=="toggles":
                    for i in range(len(e["items"])): place(fx,sr,t0+d+.9+i*.85,pop(sr,1000,.3)); place(fx,sr,t0+d+.9+i*.85+.05,ding(sr,1568,.1)[:int(.3*sr)])
                if k=="check":
                    for i in range(len(e["items"])): place(fx,sr,t0+d+.6+i*e.get("gap",.55),ding(sr,1319,.14)[:int(.35*sr)])
                if k=="fan":
                    for i in range(3): place(fx,sr,t0+d+i*.22,pop(sr,640+i*120,.22))
                if k=="bar": place(fx,sr,t0+d+1.6,pop(sr,1100,.3))
                if k=="confetti":
                    for j in range(5): place(fx,sr,t0+d+j*.08,pop(sr,800+j*140,.18))
                if k=="big": place(fx,sr,t0+d+.1,thud(sr,70,.4,.5))
                if k=="notif":
                    for nn in e["items"]: place(fx,sr,t0+nn["d"],ding(sr,1480,.12)[:int(.3*sr)])
                if k=="meter":
                    for i in range(len(e["rows"])): place(fx,sr,t0+d+.6+i*.5,pop(sr,700+i*100,.22))
                if k=="burst": place(fx,sr,t0+d,pop(sr,900,.3)); place(fx,sr,t0+d+.05,sparkle(sr))
                if k=="phone":
                    for t in e.get("buzz",[]): place(fx,sr,t0+t,buzz(sr,140,.25,.18))
        if ty in ("cinema","realphoto","realphone"):
            for e in sc.get("sfx",[]):
                k=e["k"]; tt=t0+e["t"]
                if k=="thud": place(fx,sr,tt,thud(sr,e.get("f",55),e.get("d",.9),e.get("v",.7)))
                elif k=="ding": place(fx,sr,tt,ding(sr,e.get("f",1319),.2))
                elif k=="buzz": place(fx,sr,tt,buzz(sr,e.get("f",120),e.get("d",.6),.22))
                elif k=="pop": place(fx,sr,tt,pop(sr,e.get("f",520),.25))
                elif k=="spark": place(fx,sr,tt,sparkle(sr))
                elif k=="ring":
                    rt=np.arange(int(e.get("d",.9)*sr))/sr; place(fx,sr,tt,((np.sin(2*np.pi*440*rt)+np.sin(2*np.pi*480*rt))*.05*(np.sin(2*np.pi*20*rt)>0)).astype(np.float32))
                elif k=="crowd":
                    n_=int(e.get("d",1.6)*sr); r_=np.random.default_rng(5).standard_normal(n_).astype(np.float32); env_=np.minimum(1,np.arange(n_)/(.2*sr))*np.minimum(1,(n_-np.arange(n_))/(.6*sr)); place(fx,sr,tt,(np.convolve(r_,np.ones(40)/40,'same')*env_*.35).astype(np.float32))
                elif k=="beat":
                    for j in range(e.get("n",4)): place(fx,sr,tt+j*e.get("gap",.6),thud(sr,48,.35,.55))
        if sc.get("flash"): place(fx,sr,t0+sc["flash"],thud(sr,55,.8,.7))
        if False:
            for k in range(5): place(fx,sr,t0+sc["confetti"]+k*.05,pop(sr,800+k*140,.25))
            for k,f in enumerate([523,659,784,1047]): place(fx,sr,t0+sc["confetti"]+.1+k*.1,ding(sr,f,.16)[:int(.6*sr)])
    # soft music: 96bpm pad + bass + kick, ducked by voice
    bpm=96; spb=60/bpm; t=np.arange(n)/sr; m=np.zeros(n,dtype=np.float32)
    chords=[(220,277,330),(196,247,294),(175,220,262),(196,247,294)]
    for b in range(int(total/(spb*4))+1):
        c=chords[b%4]; i0=int(b*spb*4*sr); L=int(spb*4*sr)
        seg=np.arange(min(L,max(0,n-i0)))/sr
        for f in c: m[i0:i0+len(seg)]+=(np.sin(2*np.pi*f*seg)*.04*np.minimum(1,seg*3)*np.minimum(1,(spb*4-seg)*3)).astype(np.float32)
        for bt in range(4):
            j=i0+int(bt*spb*sr); k=tone(55,.3,sr,.22,9); m[j:j+len(k)]+=k[:max(0,n-j)] if j<n else 0
    env=np.convolve(np.abs(v),np.ones(int(.15*sr))/int(.15*sr),"same"); duck=1-.7*np.clip(env*6,0,1)
    out=v*1.0+fx+m*duck*.55
    out/=max(1,np.max(np.abs(out))/.95); return out
# ---------- video
async def render(scenes,total):
    from playwright.async_api import async_playwright
    FPS=30; fdir=os.path.join(TMP,"f"); shutil.rmtree(fdir,ignore_errors=True); os.makedirs(fdir); n=0
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=shutil.which("google-chrome") or "/usr/bin/google-chrome",args=["--no-sandbox","--allow-file-access-from-files"])
        pg=await b.new_page(viewport={"width":720,"height":1280},device_scale_factor=1.5)
        for si,(sc,s) in enumerate(zip(spec["scenes"],scenes)):
            f=os.path.join(TMP,f"s{si}.html"); sc["cine"]=spec.get("cine",False); sc["_tl"]=[(a-s["start"],d) for a,d in s["lines"]]; open(f,"w").write(scene_html(sc,s["dur"])); await pg.goto("file://"+f); await pg.wait_for_timeout(300)
            await pg.evaluate("document.getAnimations().forEach(a=>a.pause())")
            if STILLS:
                tq=max(0.5,s['dur']-0.55); await pg.evaluate("(t)=>document.getAnimations().forEach(a=>a.currentTime=t*1000)",tq); await pg.evaluate(SETCNT,tq)
                iss=await pg.evaluate(QA_JS)
                for i in iss: QA_ISSUES.append(f"scene {si+1}: {i}")
                await pg.screenshot(path=os.path.join(OUT,f"{spec['slug']}_still{si+1}.png")); continue
            nf=int(round(s["dur"]*FPS))
            for k in range(nf):
                t=k/FPS
                await pg.evaluate("(t)=>document.getAnimations().forEach(a=>a.currentTime=t*1000)",t); await pg.evaluate(SETCNT,t)
                await pg.screenshot(path=os.path.join(fdir,f"{n:05d}.jpg"),type="jpeg",quality=90); n+=1
        await b.close()
    return n

QA_JS="""()=>{const sx=88,sr=575,st=167,sb=1000,tol=3,issues=[];
const safe=document.querySelector('.safe'); safe.style.animation='none'; const svg=document.querySelector('svg.stage'); const sv=svg?svg.getBoundingClientRect():null;
const els=[...safe.querySelectorAll('*')].filter(e=>{const c=e.children.length===0||e.tagName==='IMG'||e.tagName==='svg'; return c && !(e.parentElement&&e.parentElement.closest('[style*="overflow:hidden"]'))});
for(const e of els){ if(e.closest('svg')&&e.tagName!=='svg') continue; const r=(e.tagName==='IMG'?e.parentElement:e).getBoundingClientRect(); if(r.width<2||r.height<2) continue; const cs=getComputedStyle(e); if(parseFloat(cs.opacity)<0.05) continue;
 if(r.left<sx-tol||r.right>sr+tol||r.top<st-tol||r.bottom>sb+tol) issues.push('outside safe area: '+(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className||e.tagName)+' '+(e.textContent||'').slice(0,30)+' ['+[r.left,r.top,r.right,r.bottom].map(Math.round)+']');
 if(e.scrollWidth>e.clientWidth+2&&cs.overflow!=='visible'&&e.tagName!=='svg') issues.push('text overflow: '+(e.textContent||'').slice(0,30));}
if(sv){for(const a of document.querySelectorAll('svg.stage .chk')){const r=a.getBoundingClientRect(); if(r.width<2) continue; if(r.left<sv.left-tol||r.right>sv.right+tol||r.top<sv.top-tol||r.bottom>sv.bottom+tol) issues.push('stage object clipped: '+Math.round(r.left-sv.left)+','+Math.round(r.top-sv.top)+','+Math.round(r.right-sv.left)+','+Math.round(r.bottom-sv.top));}}
const hs=[...document.querySelectorAll('h1')]; const sr2=svg?svg.getBoundingClientRect():(document.querySelector('.safe > div:not(h1)')||{getBoundingClientRect:()=>null}).getBoundingClientRect(); if(hs.length&&sr2){const hb=hs[hs.length-1].getBoundingClientRect(); if(hb.bottom>sr2.top+2) issues.push('headline overlaps visual by '+Math.round(hb.bottom-sr2.top)+'px');}
return issues;}"""
QA_ISSUES=[]
SETCNT="""(t)=>{const c=document.getElementById('cnt'); if(!c) return; const to=parseFloat(c.dataset.to); const x=Math.max(0,Math.min(1,(t-0.5)/1.0)); const e=1-Math.pow(1-x,3); const dec=parseInt(c.dataset.dec||'0'); c.textContent=c.dataset.pre+(to*e).toFixed(dec)+c.dataset.suf;}"""
def main():
    v,sr,scenes,total=tts(); print("voice total",round(total,1),"s",flush=True)
    n=asyncio.run(render(scenes,total))
    if STILLS:
        open(os.path.join(OUT,spec['slug']+'.qa.txt'),'w').write('\n'.join(QA_ISSUES) or 'QA OK'); print('QA:',QA_ISSUES or 'OK'); return
    audio=mix(v,sr,scenes,total); sf.write(os.path.join(TMP,"a.wav"),audio,sr)
    mp4=os.path.join(OUT,spec["slug"]+".mp4")
    subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate","30","-i",os.path.join(TMP,"f","%05d.jpg"),"-i",os.path.join(TMP,"a.wav"),"-c:v","libx264","-preset","veryfast","-crf","20","-pix_fmt","yuv420p","-vf","scale=1080:1920","-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart",mp4],check=True)
    open(os.path.join(OUT,spec["slug"]+".caption.txt"),"w").write(spec["caption"]); print("DONE",mp4,flush=True)
main()
