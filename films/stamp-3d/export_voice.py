import sys, json, os
spec_path, outdir = sys.argv[1], os.path.abspath(sys.argv[2]); sys.path.insert(0,'/home/claude/moodbod-reels')
sys.argv=['make_reel.py', spec_path, '--stills']
src=open('/home/claude/moodbod-reels/make_reel.py').read()
src=src[:src.rstrip().rfind('main()')]
g={'__file__':'/home/claude/moodbod-reels/make_reel.py','__name__':'mr'}
os.chdir('/home/claude/moodbod-reels'); exec(compile(src,'make_reel.py','exec'),g)
v,sr,scenes,total=g['tts']()
import soundfile as sf
sf.write(os.path.join(outdir,'voice.wav'),v,sr)
spec=g['spec']; out=[]
for sc,S in zip(spec['scenes'],scenes):
    ls=[]
    for ln,(t,d) in zip(sc['lines'],S['lines']):
        L={'t':ln} if isinstance(ln,str) else ln
        ls.append({'who':L.get('who','narrator'),'text':L.get('show',L['t']).replace('*',''),'start':round(t,3),'dur':round(d,3)})
    out.append({'start':round(S['start'],3),'dur':round(S['dur'],3),'lines':ls})
json.dump({'total':round(total,3),'scenes':out},open(os.path.join(outdir,'lines.json'),'w'),indent=1)
print('total',total)
