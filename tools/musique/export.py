# Met les morceaux au format du jeu : mp3 qui déborde d'une demi-seconde de chaque côté de la boucle, et src/tracks.js.
import soundfile as sf, numpy as np, subprocess, glob, os, sys, pyloudnorm as pyln
W=sys.argv[1]; SR=48000; P=SR//2; O=W+'/assets/musique'; os.makedirs(O,exist_ok=True); mt=pyln.Meter(SR)
ordre=['ciel','volcans','espace','sous_terre','mer','glace','jungle','chateau','bonbons','ville']; ordre+=['boss_'+x for x in ordre]+['carte','village','magicien','fin','victoire']; L=[]
VISE=dict(carte=-19,village=-21,magicien=-20,victoire=-15)
from concurrent.futures import ThreadPoolExecutor
def un(n):
    a,_=sf.read(f'sortie/{n}_base.wav',always_2d=True); g=10**((VISE.get(n,-16.5 if n[:4]=='boss' else -17.8)-mt.integrated_loudness(a))/20); s=len(a)/SR; f=os.path.exists(f'sortie/{n}_force.wav')
    for c,nom,br in (('base','base','112k'),)+((('force','danger','80k'),) if f else ()):
        x,_=sf.read(f'sortie/{n}_{c}.wav',always_2d=True); x=x*(g if c=='base' else 10**(((-17.6 if n[:4]=='boss' else -19)-mt.integrated_loudness(x))/20)); assert len(x)==len(a); y=np.vstack([x[-P:] if n!='victoire' else np.zeros((P,2)),x,x[:P] if n!='victoire' else np.zeros((P,2))])
        pk=np.abs(y).max(); 
        if pk>.99: y=np.clip(y,-.99,.99); print(n,c,'crête',round(pk,2))
        t=f'/tmp/x_{n}_{c}.wav'; sf.write(t,y,SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',t,'-c:a','libmp3lame','-b:a',br,'-ar','48000',f'{O}/{n}_{nom}.mp3'],check=True); os.remove(t)
    return f"  {n}: {{ seconds: {s:.5f}, danger: {str(f).lower()} }},"
with ThreadPoolExecutor(4) as ex: L=list(ex.map(un,ordre))
open(W+'/src/tracks.js','w').write("// Les morceaux de assets/musique/ : la durée exacte de la boucle, et s'il y a une couche « danger » (<nom>_danger.mp3).\n// Écrit par tools/musique/export.py.\nexport const TRACKS = {\n"+'\n'.join(L)+"\n};\n")
print(sum(os.path.getsize(f) for f in glob.glob(O+'/*'))/1e6,'Mo')
