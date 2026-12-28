# A picture of the sound, to check a piece without listening: frequencies, level, and figures along the way.
#   python3 inspect_audio.py output/ciel_base.wav …   (the first three are drawn in spectrum.jpg)
import sys, cv2
from sampler import *
def draw(f,W=1700,H=430):
    x,_=sf.read(f,always_2d=True); x=x.mean(1); n=8192; hop=(len(x)-n)//W; fr=np.fft.rfftfreq(n,1/SR); ys=30*(16000/30)**np.linspace(1,0,H); w=np.hanning(n)
    S=np.stack([np.interp(ys,fr,20*np.log10(np.abs(np.fft.rfft(x[i*hop:i*hop+n]*w))+1e-6)) for i in range(W)],1); S-=S.max(); im=cv2.applyColorMap(np.clip((S+70)/70*255,0,255).astype(np.uint8),cv2.COLORMAP_INFERNO); cv2.putText(im,f,(5,20),0,.6,(255,255,255),1); return im
def bands(f):
    x,_=sf.read(f,always_2d=True); S=np.abs(np.fft.rfft(x.mean(1)))**2; fr=np.fft.rfftfreq(len(x),1/SR); E=[20,60,120,250,500,1000,2000,4000,8000,16000]; T=S.sum(); return ' '.join(f'{a}:{10*np.log10(S[(fr>=a)&(fr<b)].sum()/T+1e-9):.0f}' for a,b in zip(E,E[1:]))
if __name__=='__main__':
    for f in sys.argv[1:]: 
        x,_=sf.read(f,always_2d=True); k=int(len(x)/16); print(f, bands(f),'| level by sixteenth:',' '.join(f'{10*np.log10((kw(x[i*k:i*k+k])**2).sum(1).mean()+1e-9)-.7:.0f}' for i in range(16)),'| seam',f'{np.abs(x[0]-x[-1]).max():.3f} (largest step {np.abs(np.diff(x[:SR],axis=0)).max():.3f})')
    cv2.imwrite('spectrum.jpg',np.vstack([draw(f) for f in sys.argv[1:4]]))
