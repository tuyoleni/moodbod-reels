# usage: python3 tools/colorize.py films/<name> -> writes films/<name>-color (COLOR=true, light paper background, dark outlines)
import sys, os, shutil
src = sys.argv[1].rstrip('/'); dst = src + '-color'
s = open(src + '/main.js').read().replace("const COLOR = false;", "const COLOR = true;")
for a, b in [("BG = 0x141414, INKC = 0xF4F1EA, LIMEC = 0xD6F25A;", "BG = 0xF2EEE6, INKC = 0x1E1E1C, LIMEC = 0x8FB31D; // colour version: light paper background, dark outlines"),
             ("const CSS = { bg: '#141414', ink: '#F4F1EA', lime: '#D6F25A' };", "const CSS = { bg: '#F2EEE6', ink: '#1E1E1C', lime: '#D6F25A' };"),
             ("new THREE.GridHelper(80, 160, 0x45453f, 0x2e2e2a)", "new THREE.GridHelper(80, 160, 0xc9c2b4, 0xdcd6ca)"),
             ("g.fillStyle = 'rgba(17,17,17,.72)';", "g.fillStyle = 'rgba(255,255,255,.85)';"),
             ("g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(244,241,234,${a * .8})`;", "g.save(); g.strokeStyle = `rgba(30,30,28,${a * .55})`;")]:
    assert s.count(a) == 1, a; s = s.replace(a, b)
os.makedirs(dst, exist_ok=True)
for x in ['index.html', 'lines.json', 'voice.wav']: shutil.copy(f'{src}/{x}', dst)
if not os.path.exists(dst + '/fonts'): shutil.copytree(src + '/fonts', dst + '/fonts')
open(dst + '/main.js', 'w').write(s); print('wrote', dst)
