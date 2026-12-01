import json
INK="#1c2033"; LIME="#D6F25A"
GY=470  # ground y in stage units (584x520)
def ground(x0=0,x1=584): return {"k":"svg","svg":f"<line x1='{x0}' y1='{GY}' x2='{x1}' y2='{GY}' stroke='#c9c5bb' stroke-width='3'/>"}
def pop(d): return f"animation:pop .5s cubic-bezier(.2,.8,.2,1) {d}s both;transform-box:fill-box;transform-origin:center"
def car(x,y,col="#bcd8f5",d=.2,enter="inL"):
    s=(f"<g transform='translate({x},{y})'>"
       f"<path d='M10 70 Q10 50 30 48 L60 46 L88 18 Q94 12 104 12 L170 12 Q180 12 186 20 L208 46 L236 50 Q250 54 250 70 L250 84 Q250 92 242 92 L18 92 Q10 92 10 84Z' fill='{col}' stroke='{INK}' stroke-width='3.5' stroke-linejoin='round'/>"
       f"<path d='M96 24 L130 24 L130 46 L74 46Z M140 24 L176 24 L196 46 L140 46Z' fill='#fff' stroke='{INK}' stroke-width='3'/>"
       f"<circle cx='64' cy='92' r='20' fill='#3a3f55' stroke='{INK}' stroke-width='3.5'/><circle cx='64' cy='92' r='7' fill='#ddd'/>"
       f"<circle cx='198' cy='92' r='20' fill='#3a3f55' stroke='{INK}' stroke-width='3.5'/><circle cx='198' cy='92' r='7' fill='#ddd'/>"
       f"<rect x='236' y='60' width='12' height='8' rx='3' fill='#ffe08a' stroke='{INK}' stroke-width='2'/></g>")
    return {"k":"svg","svg":s,"style":f"animation:{enter} .9s cubic-bezier(.2,.8,.2,1) {d}s both"}
def bubbles(x,y,d=.6):
    s="".join(f"<circle cx='{x+dx}' cy='{y+dy}' r='{r}' fill='#fff' stroke='{INK}' stroke-width='2.5' style='animation:floaty 2.2s ease-out {d+i*.35}s infinite;transform-box:fill-box;transform-origin:center'/>" for i,(dx,dy,r) in enumerate([(0,0,9),(30,-10,6),(60,4,11),(90,-6,7),(120,2,8)]))
    return {"k":"svg","svg":s}
def card(x,y,n,pre,label,d=.3,w=250,stamp_at=None,hl8=False,dim=1):
    cols=5; r=max(14,w/24); m=r+16; gx=(w-2*m)/(cols-1); rs=r*2.6; rows=(n+cols-1)//cols; h=60+rows*rs+10
    s=f"<g transform='translate({x},{y})' opacity='{dim}'><rect width='{w}' height='{h}' rx='16' fill='#fff' stroke='{INK}' stroke-width='3.5'/>"
    s+=f"<text x='20' y='36' font-family='Inter' font-weight='700' font-size='22' fill='{INK}'>{label}</text>"
    for i in range(n):
        cx=m+(i%cols)*gx; cy=60+r+(i//cols)*rs
        if i<pre:
            st=f" style='{pop(stamp_at+i*.35)}'" if stamp_at is not None else ""
            s+=f"<g{st}><circle cx='{cx}' cy='{cy}' r='{r}' fill='{LIME}' stroke='{INK}' stroke-width='3'/><path d='M{cx-r*.45} {cy} l{r*.35} {r*.35} l{r*.65} {-r*.7}' fill='none' stroke='{INK}' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'/></g>"
        else:
            s+=f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='{'#f3f8d4' if hl8 else '#fff'}' stroke='{INK}' stroke-width='3' stroke-dasharray='{'0' if hl8 else '5 5'}'/>"
    s+="</g>"
    return {"k":"svg","svg":s,"style":f"animation:sc .6s cubic-bezier(.2,.8,.2,1) {d}s both"}
def bar(x,y,w,pct,label,d,col=LIME):
    s=(f"<g transform='translate({x},{y})'><text x='0' y='-14' font-family='Inter' font-weight='600' font-size='24' fill='{INK}'>{label}</text>"
       f"<rect width='{w}' height='34' rx='17' fill='#fff' stroke='{INK}' stroke-width='3'/>"
       f"<rect x='3' y='3' width='{(w-6)*pct/100}' height='28' rx='14' fill='{col}' style='animation:grow 1.2s cubic-bezier(.2,.8,.2,1) {d}s both;transform-origin:left;transform-box:fill-box'/>"
       f"<text x='{w+14}' y='26' font-family='Inter' font-weight='700' font-size='30' fill='{INK}' style='animation:show .3s ease {d+.9}s both;opacity:0'>{pct}%</text></g>")
    return {"k":"svg","svg":s}
def person(x,s=.78,**kw):
    o={"k":"person","x":x,"y":GY-205*s,"s":s}; o.update(kw); return o
def clock(x,y,d):
    s=(f"<g transform='translate({x},{y})'><circle r='34' fill='#fff' stroke='{INK}' stroke-width='3.5'/>"
       f"<line x1='0' y1='0' x2='0' y2='-22' stroke='{INK}' stroke-width='4' stroke-linecap='round' style='animation:spin 1.4s linear {d}s infinite;transform-origin:0 0'/>"
       f"<line x1='0' y1='0' x2='14' y2='0' stroke='{INK}' stroke-width='4' stroke-linecap='round'/></g>")
    return {"k":"svg","svg":s,"style":pop(d)}
def phone(x,y,d):
    s=(f"<g transform='translate({x},{y})'><rect width='200' height='400' rx='30' fill='#fff' stroke='{INK}' stroke-width='5'/>"
       f"<rect x='70' y='14' width='60' height='10' rx='5' fill='{INK}'/>"
       f"<circle cx='100' cy='96' r='38' fill='#eee' stroke='{INK}' stroke-width='3'/><circle cx='100' cy='86' r='13' fill='#c9c5bb'/><path d='M76 120 Q100 96 124 120' fill='#c9c5bb'/>"
       f"<text x='100' y='170' text-anchor='middle' font-family='Inter' font-weight='700' font-size='19' fill='{INK}'>Your profile</text>"
       f"<rect x='24' y='190' width='152' height='16' rx='8' fill='#eee' stroke='{INK}' stroke-width='2'/>"
       f"<rect x='26' y='192' width='30' height='12' rx='6' fill='{LIME}' style='animation:grow .8s ease {d+.6}s both;transform-origin:left;transform-box:fill-box'/>"
       f"<text x='100' y='232' text-anchor='middle' font-family='Inter' font-weight='600' font-size='17' fill='#555'>20% complete</text>"
       + "".join(f"<rect x='24' y='{256+i*30}' width='{152-i*22}' height='12' rx='6' fill='#e6e3da'/>" for i in range(3))
       + f"<rect x='40' y='346' width='120' height='34' rx='17' fill='{LIME}' stroke='{INK}' stroke-width='2.5'/><text x='100' y='369' text-anchor='middle' font-family='Inter' font-weight='700' font-size='16' fill='{INK}'>Continue</text></g>")
    return {"k":"svg","svg":s,"style":pop(d)}

S=[]
# 1 hook: car + card with two free stamps popping
S.append({"type":"stage","lines":["A car wash gave customers two free stamps, and almost twice as many came back to finish the card."],
 "headline":"Two free stamps.|[[Almost 2x]] the comebacks.",
 "objects":[ground(), car(250,GY-112,d=0.0), bubbles(300,GY-150,.4), person(70,expr="smile",shirt="lime",skin="b"), card(40,40,10,2,"WASH CARD",d=.2,w=300,stamp_at=.5)]})
# 2 setup
S.append({"type":"stage","lines":["Researchers handed out loyalty cards at a car wash."],
 "headline":"A car wash.|Two [[loyalty cards.]]",
 "objects":[ground(), car(300,GY-112,col="#f6c6cf",d=.1), person(40,expr="smile",shirt="white",skin="d",pose="hold",enter="L",d=.3), person(170,expr="smile",shirt="blue",skin="a",pose="point",enter="L",d=.6)]})
# 3 card A
S.append({"type":"stage","lines":["One card needed eight stamps."],
 "headline":"Card one:|[[8 stamps]] to go.",
 "objects":[card(60,120,8,0,"CARD ONE",d=.15,w=440)]})
# 4 card B
S.append({"type":"stage","lines":["The other needed ten, but two were already stamped."],
 "headline":"Card two: 10.|[[2 already done.]]",
 "objects":[card(60,120,10,2,"CARD TWO",d=.15,w=440,stamp_at=1.6)]})
# 5 same work
S.append({"type":"stage","lines":["Same eight washes to go."],
 "headline":"Same [[8 washes]]|to go.",
 "objects":[card(20,90,8,0,"ONE",d=.1,w=260,hl8=True), card(300,90,10,2,"TWO",d=.3,w=260,hl8=True)]})
# 6 result
S.append({"type":"stage","lines":["Nineteen percent finished card one.","Thirty four percent finished card two."],
 "headline":"19% vs [[34%]]",
 "objects":[bar(30,140,420,19,"Card one finished",.3,col="#e6e3da"), bar(30,290,420,34,"Card two finished",2.6)]})
# 7 faster
S.append({"type":"stage","lines":["And they came back faster."],
 "headline":"And [[faster.]]",
 "objects":[ground(), car(280,GY-112,col="#e3ee9a",d=.0,enter="inR"), bubbles(330,GY-150,.6), clock(120,140,.4), person(60,expr="grin",shirt="lav",skin="c",anim="wave")]})
# 8 why
S.append({"type":"stage","lines":["A head start makes the finish line feel closer."],
 "headline":"A head start feels|[[closer.]]",
 "objects":[ground(), {"k":"svg","svg":f"<g><line x1='470' y1='{GY}' x2='470' y2='{GY-170}' stroke='{INK}' stroke-width='4'/><path d='M470 {GY-170} h70 l-14 22 l14 22 h-70z' fill='{LIME}' stroke='{INK}' stroke-width='3'/></g>","style":pop(.8)},
   {"k":"svg","svg":"".join(f"<rect x='{130+i*32}' y='{GY-14}' width='22' height='10' rx='5' fill='{LIME if i<2 else '#fff'}' stroke='{INK}' stroke-width='2.5'/>" for i in range(10)),"style":"animation:sc .5s ease .3s both"},
   person(30,expr="smile",shirt="blue",skin="b",enter="L",d=.1,pace=True)]})
def scr(x,y,d,inner,w=210,h=410):
    s=(f"<g transform='translate({x},{y})'><rect width='{w}' height='{h}' rx='30' fill='#fff' stroke='{INK}' stroke-width='5'/>"
       f"<rect x='{w/2-30}' y='14' width='60' height='10' rx='5' fill='{INK}'/>{inner}</g>")
    return {"k":"svg","svg":s,"style":pop(d)}
def T(x,y,t,sz=17,w=600,c=INK,anc="start"): return f"<text x='{x}' y='{y}' text-anchor='{anc}' font-family='Inter' font-weight='{w}' font-size='{sz}' fill='{c}'>{t}</text>"
def field(y,label,val="",d=None,filled=False):
    st=f" style='{pop(d)}'" if d is not None else ""
    return T(22,y,label,13,600,"#777")+f"<g{st}><rect x='20' y='{y+6}' width='170' height='30' rx='8' fill='{'#f3f8d4' if filled else '#fff'}' stroke='{INK}' stroke-width='2'/>"+(T(30,y+27,val,14,600) if val else "")+"</g>"
# 9 your business
S.append({"type":"stage","lines":["Now think about your business."],
 "headline":"Now, think about|[[your business.]]",
 "objects":[ground(), {"k":"awning","x":40,"y":120,"w":360}, person(170,expr="smile",shirt="white",skin="a",apron="#d9d3f0",d=.2), {"k":"counter","x":60,"y":GY-110,"w":320,"h":110}, person(430,expr="calm",shirt="lime",skin="d",enter="R",d=.5,flip=True)]})
# 10 the problem
form=T(105,62,"Book an appointment",15,700,anc="middle")+field(84,"Full name")+field(132,"Phone")+field(180,"Service")+field(228,"Date")+field(276,"Time")+field(324,"Notes")
S.append({"type":"stage","lines":["Every new customer starts at zero.","A long form. An empty card."],
 "headline":"Every customer|starts at [[zero.]]",
 "objects":[ground(), scr(300,40,.2,form), person(80,expr="worried",expr2="frown",expr2_at=2.0,shirt="blue",skin="c",pose="hold",d=.1,sweat=True)]})
# 11 the fix
loy=T(105,62,"Welcome back",17,700,anc="middle")+T(105,86,"2 of 10 visits",14,600,"#666","middle")
for i in range(10):
    cx=40+(i%5)*32; cy=118+(i//5)*36
    loy+=(f"<g style='{pop(.8+i*.25)}'><circle cx='{cx}' cy='{cy}' r='12' fill='{LIME}' stroke='{INK}' stroke-width='2.5'/></g>" if i<2 else f"<circle cx='{cx}' cy='{cy}' r='12' fill='#fff' stroke='{INK}' stroke-width='2' stroke-dasharray='4 4'/>")
loy+=field(196,"Name","Your details saved",filled=True,d=2.2)+field(244,"Service","Same as last time",filled=True,d=2.6)
loy+=f"<g style='{pop(3.0)}'><rect x='30' y='330' width='150' height='40' rx='20' fill='{LIME}' stroke='{INK}' stroke-width='2.5'/>"+T(105,356,"Book in 1 tap",15,700,anc="middle")+"</g>"
S.append({"type":"stage","lines":["So give them a head start.","Details saved. Booking in one tap."],
 "headline":"Give them a|[[head start.]]",
 "objects":[ground(), scr(300,40,.2,loy), person(80,expr="smile",expr2="grin",expr2_at=2.6,shirt="blue",skin="c",pose="hold",d=.1)]})
# 12 how we help + CTA
S.append({"type":"stage","lines":["That's what we build at Moodbod: sites and booking apps that bring customers back.","DM us the word STAMP."],
 "headline":"We build the|[[head start.]]",
 "objects":[ground(), scr(40,40,.2,T(105,70,"Your shop",18,700,anc="middle")+"".join(f"<rect x='22' y='{96+i*46}' width='166' height='34' rx='8' fill='{['#e3ee9a','#d9d3f0','#bcd8f5','#f6c6cf'][i]}' stroke='{INK}' stroke-width='2'/>" for i in range(4))+f"<rect x='30' y='330' width='150' height='40' rx='20' fill='{LIME}' stroke='{INK}' stroke-width='2.5'/>"+T(105,356,"Book now",15,700,anc="middle")),
   person(300,expr="grin",shirt="white",skin="a",apron="#d9d3f0",anim="wave",d=.3),
   {"k":"svg","svg":f"<g transform='translate(300,60)'><rect width='240' height='70' rx='18' fill='{INK}'/>"+T(120,45,"DM  STAMP",30,700,LIME,"middle")+"</g>","style":pop(3.2)}]})
spec={"slug":"2026-12-02-car-wash-head-start","format":"character-scene","bg":"offwhite","voice":"am_fenrir","speed":1.12,"gap":0.16,"cine":False,"scenes":S,
"caption":"""A car wash gave away two free stamps, and almost twice as many customers finished the card.

Researchers Joseph Nunes and Xavier Drèze handed out car wash loyalty cards. One card needed 8 stamps. The other needed 10, but came with 2 already stamped. Same 8 washes to go. 19% finished the first card. 34% finished the one with the head start, and they came back sooner between washes.

A head start makes the finish line feel closer. Your customers are the same. A long booking form, an empty loyalty card, details they have to type again every time: that's starting from zero.

Give them a head start instead: a stamp on the first visit, their details saved, booking in one tap. That's what we build at Moodbod: websites and booking apps that bring customers back.

DM us the word STAMP and we'll show you where to start.

Source: Nunes & Drèze, "The Endowed Progress Effect", Journal of Consumer Research (2006)."""}
json.dump(spec,open('/home/claude/moodbod-reels/specs/2026-12-02-car-wash-head-start.json','w'),indent=1)
print('ok')
