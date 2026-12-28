# A small sampler on the CC0 libraries VSCO 2 CE and VCSL: finds the notes in the file names, checks their real pitch,
# lines the attacks up on the beat, evens the levels out, and plays notes on stereo buses.
import numpy as np, soundfile as sf, re, os, glob, pickle, hashlib, soxr
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR=48000; BANKS=os.path.expanduser(os.environ.get('SAMPLES','~/samples'))+'/'; VS=BANKS+'VSCO-2-CE/'; VC=BANKS+'VCSL/'; CA=BANKS+'cache/'; os.makedirs(CA,exist_ok=True)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(s):
    """'F#4' -> 66"""
    k=re.fullmatch(r'([A-G])([#b]?)(-?\d)',s); return N[k[1]]+(k[2]=='#')-(k[2]=='b')+12*(int(k[3])+1)
def db(x): return 10**(x/20)
def kw(x):
    """K weighting (as loudness meters do)"""
    b1=[1.53512485958697,-2.69169618940638,1.19839281085285]; a1=[1,-1.69065929318241,.73248077421585]; b2=[1,-2,1]; a2=[1,-1.99004745483398,.99007225036621]
    return lfilter(b2,a2,lfilter(b1,a1,x,axis=0),axis=0)
def read(f):
    k=CA+hashlib.md5(f.encode()).hexdigest()+'.npy'
    if os.path.exists(k): return np.load(k)
    x,sr=sf.read(f,always_2d=True,dtype='float32'); x=x[:int(sr*9)]
    if x.shape[1]==1: x=np.repeat(x,2,1)
    x=x[:,:2]
    if sr!=SR: x=soxr.resample(x,sr,SR).astype(np.float32)
    np.save(k,x); return x
def rms_env(x,w=96):
    e=(kw(x)**2).sum(1); c=np.cumsum(np.r_[np.zeros(w),e]); return np.sqrt(np.maximum(c[w:]-c[:-w],0)/w)
def onset(x,frac=.5,look=.35):
    """where the attack is felt: first time the level passes a part of its early peak"""
    e=rms_env(x); a=np.argmax(e>e[:int(SR*2)].max()*.02); pk=e[a:a+int(look*SR)].max(); return int(a+np.argmax(e[a:]>pk*frac))
def level(x,o,w=.35):
    y=kw(x[o:o+int(w*SR)]); return float(np.sqrt((y**2).sum(1).mean())+1e-9)
def f0(x,o,guess):
    """real pitch near a guess (in midi), over a few octaves"""
    s=x[o+int(.03*SR):o+int(.03*SR)+int(.45*SR)].mean(1); 
    if len(s)<4000: return None
    n=1<<18; S=np.abs(np.fft.rfft(s*np.hanning(len(s)),n)); fr=np.fft.rfftfreq(n,1/SR); best=None
    for oc in (-24,-12,0,12,24):
        g=440*2**((guess+oc-69)/12)
        if g<24 or g>9000: continue
        for c in np.arange(-70,71,5.):
            f=g*2**(c/1200); h=[]; 
            for q in range(1,7):
                if f*q>12000: break
                i=int(round(f*q/fr[1])); h.append(S[max(0,i-3):i+4].max()/np.sqrt(q))
            odd=[S[max(0,int(round(f*(q+.5)/fr[1]))-3):int(round(f*(q+.5)/fr[1]))+4].max() for q in range(0,3)]
            v=sum(h)-1.1*sum(odd)
            if best is None or v>best[0]: best=(v,oc,c)
    return best
def fine(x,o,p):
    """cents between the sample and the midi note p, within a semitone and a bit"""
    s=x[o+int(.03*SR):o+int(.03*SR)+int(.5*SR)].mean(1); e=np.abs(s); L=len(s)
    if L<4000: return 0.
    k=np.convolve(e,np.ones(960)/960,'same'); q=np.where(k<k[:9600].max()*.06)[0]; q=q[q>6000]; s=s[:q[0]] if len(q) else s
    n=1<<18; S=np.abs(np.fft.rfft(s*np.hanning(len(s)),n))**.7; fr=np.fft.rfftfreq(n,1/SR); f=440*2**((p-69)/12); C=np.arange(-130,131,2.); V=[]
    for c in C:
        g=f*2**(c/1200); V.append(sum(np.interp(g*q,fr,S)/np.sqrt(q) for q in range(1,9) if g*q<10000))
    V=np.array(V)*(1-np.abs(C)/900); return float(C[np.argmax(V)])
META={}; MF=CA+'meta.pkl'
if os.path.exists(MF): META=pickle.load(open(MF,'rb'))
def save_meta(): pickle.dump(META,open(MF,'wb'))
class Inst:
    """dirs: folder(s); vel: tags from soft to loud; frac: part of the peak that counts as the attack; tune: correct the pitch file by file"""
    def __init__(s,d,rx=r'_([A-G]#?-?\d)(?:_|\.)',vel=None,frac=.5,octave=None,rel=.12,lag=0.,only=None,win=.35,tune=True):
        s.rel=rel; s.lag=lag; s.S=[]; s.rr={}; s.memo={}; fs=[f for q in (d if isinstance(d,list) else [d]) for f in sorted(glob.glob(glob.escape(q)+'/*.wav'))]
        for f in fs:
            b=os.path.basename(f)
            if only and not re.search(only,b): continue
            k=re.search(rx,b)
            if not k: continue
            v=0
            if vel:
                h=[i for i,t in enumerate(vel) if re.search(t,b)]
                if not h: continue
                v=h[0]
            s.S.append([f,m(k[1]),v])
        assert s.S,('no sample',d); s.nv=max(q[2] for q in s.S)+1; new=False
        for q in s.S:
            key=(q[0],frac,win)
            if key not in META:
                x=read(q[0]); o=onset(x,frac); META[key]=dict(o=o,l=level(x,o,win),p=f0(x,o,q[1])); new=True
            q.append(META[key])
        if new: save_meta()
        ocs=[q[3]['p'][1] for q in s.S if q[3]['p']]; s.oc=octave if octave is not None else (max(set(ocs),key=ocs.count) if ocs else 0)
        new=False
        for q in s.S:
            c=0
            if tune:
                k=('fine',q[0],s.oc)
                if k not in META: META[k]=fine(read(q[0]),q[3]['o'],q[1]+s.oc); new=True
                c=META[k]
            q.append(q[1]+s.oc+c/100)
        if new: save_meta()
        s.lo=min(q[4] for q in s.S); s.hi=max(q[4] for q in s.S)
    def note(s,p,v):
        """samples of the note, index of its attack; levels evened out"""
        want=min(s.nv-1,int(v*s.nv)); C=sorted(s.S,key=lambda q: abs(q[4]-p)+3.2*abs(q[2]-want)); near=[q for q in C if abs(q[4]-C[0][4])<.8 and q[2]==C[0][2]]
        i=s.rr.get(round(p),0); s.rr[round(p)]=i+1; q=near[i%len(near)]; k=(q[0],round(p,2))
        if k not in s.memo:
            x=read(q[0]); r=2**((p-q[4])/12)
            if abs(r-1)>1e-4: x=soxr.resample(x,SR*r,SR).astype(np.float32); o=int(q[3]['o']/r)
            else: o=q[3]['o']
            s.memo[k]=(x/q[3]['l']*.1,o)
        return s.memo[k]
class Hit:
    """unpitched samples: a list of files from soft to loud, or one"""
    def __init__(s,fs,frac=.5,win=.12,rel=.05): s.F=fs if isinstance(fs,list) else [fs]; s.i=0; s.frac=frac; s.win=win; s.memo={}; s.rel=rel
    def note(s,p,v):
        f=s.F[s.i%len(s.F)]; s.i+=1; k=(f,p)
        if k not in s.memo:
            x=read(f); r=2**((p or 0)/12)
            if abs(r-1)>1e-4: x=soxr.resample(x,SR*r,SR).astype(np.float32)
            o=onset(x,s.frac); s.memo[k]=(x/level(x,o,s.win)*.1,o)
        return s.memo[k]
class Synth:
    """a sound computed once: arr is mono or stereo, attack at index o"""
    def __init__(s,arr,o=0): a=np.asarray(arr,np.float32); s.a=a if a.ndim==2 else np.repeat(a[:,None],2,1); s.o=o; s.rel=.01
    def note(s,p,v): 
        if p: return soxr.resample(s.a,SR*2**(p/12),SR).astype(np.float32),int(s.o/2**(p/12))
        return s.a,s.o
class Bus:
    def __init__(s,name,dur,send=.2,pan=0.,gain=0.,hp=None,lp=None,room=.0): s.name=name; s.x=np.zeros((int(dur*SR)+SR*3,2),np.float32); s.send=send; s.pan=pan; s.g=gain; s.hp=hp; s.lp=lp; s.room=room
    def put(s,ins,t,p,d=None,v=.7,g=0.,pan=None,fade=None,shift=0.,rel=None):
        """t and d in seconds; v 0..1 chooses the layer and the level"""
        x,o=ins.note(p,v); a=int((t+shift)*SR)-o-int(getattr(ins,'lag',0)*SR); n=len(x)
        if d is not None: n=min(n,o+int((d+(rel if rel is not None else ins.rel)*4)*SR))
        y=x[:n].copy(); r=rel if rel is not None else ins.rel
        if d is not None:
            k=o+int(d*SR)
            if k<n: y[k:]*=np.exp(-np.arange(n-k)/(r*SR))[:,None].astype(np.float32)
        q=min(480,n); y[n-q:]*=np.linspace(1,0,q)[:,None]
        if fade: q=int(fade*SR); q=min(q,n); y[:q]*=(np.linspace(0,1,q)**2)[:,None]
        P=s.pan if pan is None else pan; l,rr=np.cos((P+1)*np.pi/4)*1.414,np.sin((P+1)*np.pi/4)*1.414
        y=y*(db(g)*(.25+.75*v))*np.array([l,rr],np.float32)
        if a<0: y=y[-a:]; a=0
        e=min(len(s.x),a+len(y)); s.x[a:e]+=y[:e-a]
def eq(x,hp=None,lp=None):
    if hp: x=sosfilt(butter(2,hp,'hp',fs=SR,output='sos'),x,axis=0)
    if lp: x=sosfilt(butter(2,lp,'lp',fs=SR,output='sos'),x,axis=0)
    return x
def hall(rt=1.9,pre=.018,seed=1,bright=5200,dur=2.6):
    """impulse response of a warm hall: early echoes, then a tail whose top fades first"""
    r=np.random.RandomState(seed); n=int(dur*SR); t=np.arange(n)/SR; out=np.zeros((n,2))
    for c in range(2):
        for f0_,f1_,k in ((90,400,1.12),(400,1500,1.0),(1500,4200,.72),(4200,9000,.42)):
            z=sosfilt(butter(2,[f0_,min(f1_,SR/2-100)],'bp',fs=SR,output='sos'),r.randn(n)); out[:,c]+=z*np.exp(-6.9*t/(rt*k))*(.8 if f1_>4000 else 1)
        e=np.zeros(n)
        for j in range(14): i=int((.004+.0055*j*(1+.35*r.rand()))*SR); e[i]+=(.9**j)*(1 if r.rand()>.4 else -1)*9
        out[:,c]+=e*.6
    out*=np.minimum(1,t/.012)[:,None]*.6+.4; out=eq(out,140,bright); p=int(pre*SR); out=np.vstack([np.zeros((p,2)),out])
    return (out/np.sqrt((out**2).sum(0).mean())).astype(np.float32)
def conv(x,h): return np.stack([fftconvolve(x[:,c],h[:,c])[:len(x)] for c in range(2)],1)
