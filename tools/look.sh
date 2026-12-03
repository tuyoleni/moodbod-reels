#!/bin/sh
# usage: look.sh <filmdir> <outdir> t1 t2 ...  -> full-size stills + pairs at 540x960 for close inspection
# pairs carry red Instagram UI zones: no text may touch red, and no tag may touch a frame edge
F=$1; O=$2; shift 2; rm -rf $O; mkdir -p $O
cd ~/lemo-opuscar && node core/render/still.mjs $F "$@" --size 1080x1920 --out $O 2>&1 | grep -iv "GL Driver\|\[note\]\|^/tmp"
python3 - "$O" <<'PY'
import sys,glob
from PIL import Image, ImageDraw
# Instagram UI zones at 1080x1920 (header, caption+username, right button rail): text must stay out
Z=[(0,0,1080,250),(0,1500,1080,1920),(930,1000,1080,1920)]
def zones(im):
    d=ImageDraw.Draw(im,'RGBA')
    for x0,y0,x1,y1 in Z: d.rectangle((x0,y0,x1,y1),fill=(255,0,0,38),outline=(255,40,40,200),width=3)
    return im
O=sys.argv[1];fs=sorted(glob.glob(O+'/t_*.jpg'),key=lambda f:float(f.split('t_')[-1][:-4]))
for i in range(0,len(fs),2):
    S=Image.new('RGB',(1080,960))
    for j,f in enumerate(fs[i:i+2]): S.paste(zones(Image.open(f).convert('RGB')).resize((540,960)),(j*540,0))
    S.save(f'{O}/pair_{i//2:02d}.jpg')
print(len(fs))
PY
