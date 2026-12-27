# Le moteur des musiques du jeu : accords, mélodies, accompagnements, boucles sans couture, mélange équilibré par la mesure.
# Un morceau = des sections (mélodie + accords + orchestre). Deux pistes de même longueur : 'base' et 'force' (le danger).
import sys, os, json, subprocess, itertools
from orch import *
import pyloudnorm as pyln
F=VC+'Aerophones/Free Aerophones/'; Z=VC+'Chordophones/Zithers/'
DEF.update({
 'arec': lambda: Inst(A+'Baroque Alto Recorder/SusVib',rel=.08,lag=.02),
 'harmo':lambda: Inst(F+'Harmonica-Hohner-Super64/Sustains/Normal',rx=r'_([A-G]#?\d)\.',rel=.09,lag=.02),
 'harmv':lambda: Inst(F+'Harmonica-Hohner-Super64/Sustains/Vib',rx=r'_([A-G]#?\d)\.',rel=.09,lag=.02),
 'balaf':lambda: Inst(I+'Balafon/Traditional Mallet',vel=['vl1','vl2','vl3'],rel=.4),
 'saxv': lambda: Inst(VC+'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato',rx=r'_([A-G]#?\d)_',rel=.08,lag=.02),
 'organq':lambda: Inst(A+'Pipe Organ/Quiet',rx=r'_([A-G]#?\d)_',rel=.3),
 'fharp':lambda: Inst(VC+'Chordophones/Composite Chordophones/Folk Harp',rx=r'_([A-G]#?\d)_',vel=['_v2','_v3'],rel=.6),
 'cl':   lambda: Inst(VS+'Woodwinds/Clarinet/susLong',rel=.09,lag=.03),
 'pick': lambda: Inst(VS+'Woodwinds/Piccolo/Sus',rel=.09,lag=.02),
})
P0=VC+'Membranophones/Struck Membranophones/'
def G_(p): r=sorted(glob.glob(p)); assert r,p; return r
DRF=dict(
 bd=(P0+'Bass Drum 1/BDrumNew_hit_v7_*.wav',.2),bds=(P0+'Bass Drum 1/BDrumNew_hit_v3_*.wav',.2),boom=(P0+'Bass Drum 2/bassdrum_hit_ff.wav',.25),
 taiko=(VS+'VSCO 1 Percussion/drums/other/ethnic/giant/mallet/*hit_ff*.wav',.16),tomL=(P0+'Tom 2/Mallet/*HitM_v[34]*.wav',.14),tomH=(P0+'Tom 1/Mallet/*HitM_v[34]*.wav',.14),
 sn=(P0+'Snare Drum, Rope Tension/Hi/*vl[34]*.wav',.1),sng=(P0+'Snare Drum, Modern 1/*HitSN_v3*.wav',.08),snf=(P0+'Snare Drum, Modern 1/*HitSN_v[79]*.wav',.1),
 clap=(I+'Claps/Clap_rr*.wav',.06),tamb=(I+'Tambourine 1/*Hit*.wav',.06),shk=(I+'Shaker, Small/*.wav',.05),crash=(I+'Clash Cymbals 1/cymbal_crash1_ff[23].wav',.3),splash=(I+'Suspended Cymbal 1/susCymb1_hit_f1.wav',.2),
 wood=(I+'Woodblock/wood_click_f_*.wav',.04),log=(I+'Slit Drum/LogDrumLo*v[23]*.wav',.08),logh=(I+'Slit Drum/LogDrumHi*v[23]*.wav',.08),tri=(I+'Triangles/Triangle1_HitFM*.wav',.1),bells=(I+'Sleigh Bells/Sleighbells_Hit*.wav',.08),
 conga=(P0+'Conga/Conga_HitN*v[23]*.wav',.08),congal=(P0+'Conga/Conga_HitFM*v2*.wav',.08),bongo=(P0+'Bongos/BongoH_Hit1*.wav',.06),anvil=(I+'Anvil/*.wav',.1),gong=(I+'Gong 1/gong_p.wav',.5),frame=(P0+'Frame Drum/HDrumL_Hit_v2*.wav',.12),
 darb=(P0+'Darbuka/Darbuka_1_hit_vl2*.wav',.08),darbh=(P0+'Darbuka/Darbuka_2_hit_vl2*.wav',.06),hat=(I+'Hi-Hat Cymbal/HiHat_HitC_v2*.wav',.05),claves=(I+'Claves/*.wav',.04),cabasa=(I+'Cabasa/*.wav',.05),ratchet=(I+'Ratchet/*.wav',.1),fcym=(I+'Finger Cymbals/*.wav',.1),ocean=(VC+'Membranophones/Other Membranophones/Ocean Drum/*.wav',.6))
_D={}
def dr(n):
    if n not in _D: _D[n]=Hit(G_(DRF[n][0]),win=DRF[n][1])
    return _D[n]
def _sweep(f0,f1,d,k=6.):
    n=int(d*SR); t=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-t*k*4); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*k)*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.02)
_D['kick']=Synth(_sweep(150,50,.4,9)*.34)
# ------------------------------------------------------------ accords
Q={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'M7':(0,4,7,11),'dim':(0,3,6),'m7b5':(0,3,6,10),'dim7':(0,3,6,9),'sus4':(0,5,7),'sus2':(0,2,7),'6':(0,4,7,9),'m6':(0,3,7,9),'add9':(0,4,7,14),'madd9':(0,3,7,14),'5':(0,7),'aug':(0,4,8)}
def chord(s):
    """'Bbm7/F' -> (basse, [classes de hauteur], fondamentale)"""
    b=None
    if '/' in s: s,b=s.split('/')
    k=re.fullmatch(r'([A-G][#b]?)(.*)',s); r=m(k[1]+'4')%12; pcs=[(r+i)%12 for i in Q[k[2]]]
    return (m(b+'4')%12 if b else r),pcs,r
def prog(s,meter):
    """'D | G | Em A' -> [(temps, durée, accord)] ; plusieurs accords dans une mesure la partagent"""
    out=[]; 
    for i,b in enumerate(s.split('|')):
        c=b.split(); d=meter/len(c)
        for j,x in enumerate(c): out.append((i*meter+j*d,d,x))
    return out,len(s.split('|'))*meter
def voice(pcs,lo,hi,n,prev=None):
    """n notes de l'accord entre lo et hi, les plus proches de la position d'avant"""
    A_=[p for p in range(lo,hi+1) if p%12 in pcs]; best=None
    for c in itertools.combinations(A_,min(n,len(A_))):
        if len({x%12 for x in c})<min(len(set(pcs)),n): continue
        if min(np.diff(c),default=9)<2: continue
        v=(sum(abs(a-b) for a,b in zip(c,prev)) if prev and len(prev)==len(c) else abs(np.mean(c)-(lo+hi)/2)*n)+.15*(c[-1]-c[0])
        if best is None or v<best[0]: best=(v,c)
    return list(best[1]) if best else voice(pcs,lo-5,hi+5,n,None)
def tok(s,meter=None,where=''):
    """'D4!:.5 A4+D5:1 r:2 | ...' -> [(temps, durée, [notes], accent)] ; chaque mesure est vérifiée"""
    out=[]; t=0
    for i,b in enumerate(s.split('|')):
        t0=t
        for q in b.split():
            n,d=q.split(':'); d=float(eval(d)); a=n.endswith('!'); n=n.rstrip('!')
            if n!='r': out.append((t,d,[m(x) for x in n.split('+')],a))
            t+=d
        if meter and abs(t-t0-meter)>1e-6: raise ValueError(f'{where} mesure {i+1}: {t-t0} temps au lieu de {meter} : {b}')
    return out,t
# niveau visé de chaque rôle (LUFS), salle, coupe-bas
ROLE=dict(mel=(-19,.26,170),mel2=(-22.5,.30,170),contre=(-26,.34,150),tapis=(-28,.42,150),arp=(-27,.34,160),basse=(-23.5,.08,38),rythme=(-26.5,.24,130),brille=(-30,.46,400),
 tamb=(-24,.13,38),petit=(-31,.14,350),cymb=(-31,.24,250),ambi=(-38,.3,200),
 f_spic=(-24.5,.20,120),f_cuiv=(-23,.28,100),f_tamb=(-21.5,.14,55),f_petit=(-30,.14,350),f_cymb=(-29,.24,250),f_basse=(-23.5,.10,38))
class Morceau:
    def __init__(s,nom,bpm,meter,tonique=0,swing=0.,seed=1,vol=None):
        s.nom=nom; s.B=60/bpm; s.meter=meter; s.ton=tonique; s.sw=swing; s.r=np.random.RandomState(seed); s.ev=[]; s.t=0.; s.L=0; s.vol=vol or {}; s.alerte=[]
    def _t(s,b):
        """temps en secondes, avec le balancement (swing) des contretemps"""
        if s.sw:
            k=np.floor(b); f=b-k; f=f*(1+s.sw) if f<=.5 else .5*(1+s.sw)+(f-.5)*(1-s.sw); b=k+f
        return b*s.B
    def note(s,role,ins_,b,p,d=None,v=.7,pan=0.,g=0.,h=.005,**k):
        """b : temps depuis le début du morceau ; p : note(s) midi ou None pour une percussion"""
        t=s._t(b)+(s.r.randn()*h if h else 0)
        for x in (p if isinstance(p,(list,tuple)) else [p]):
            s.ev.append((role,ins_,t,m(x) if isinstance(x,str) else x,None if d is None else d*s.B,float(np.clip(v*(1+.05*s.r.randn()),.05,1)),pan,g,k))
    def tessiture(s):
        """notes trop loin des notes enregistrées : elles sonneraient faux ou criard"""
        W={}
        for _,i,t,p,*r in s.ev:
            if i[0]!='@':
                q=ins(i); d=max(q.lo-p,p-q.hi)
                if d>3: W[i]=max(W.get(i,(0,0)),(d,p))
        for i,(d,p) in W.items(): s.alerte.append(f'{i} : note {p} à {d:.0f} demi-tons des notes enregistrées ({ins(i).lo:.0f}-{ins(i).hi:.0f})')
    def frap(s,role,n,b,v=.8,pan=0.,g=0.,p=0,h=.003): s.note(role,'@'+n,b,p,None,v,pan,g,h)
    def section(s,mes): 
        """réserve mes mesures ; rend le temps de départ"""
        a=s.t; s.t+=mes*s.meter; s.L=s.t; return a
    def melo(s,t0,txt,ins_,role='mel',v=.72,tr=0,leg=.96,pan=0.,g=0.,acc=None,orne=False,**k):
        """mélodie avec un phrasé : elle respire par phrases de deux mesures"""
        N_,L=tok(txt,s.meter,s.nom)
        for i,(t,d,ps,a) in enumerate(N_):
            ph=(t%(2*s.meter))/(2*s.meter); arc=.90+.16*np.sin(np.pi*min(1,ph*1.15)); b=t%s.meter
            w=v*arc*(1.1 if a or b==0 else 1.0 if b==s.meter/2 else .94)
            nxt=N_[i+1] if i+1<len(N_) else None; lg=d*leg
            if nxt and nxt[2]==ps: lg=d*.86
            s.note(role,ins_,t0+t,[p+tr for p in ps],lg,min(1,w),pan,g,**k)
        return N_
    def cale(s,t0,txt,ins_,**k):
        """comme melo, mais change d'octave s'il le faut pour rester dans les notes de l'instrument"""
        q=ins(ins_); P_=[p for _,_,ps,_ in tok(txt)[0] for p in ps]; tr=k.pop('tr',0); g=lambda o: max(0,q.lo-min(P_)-tr-o)+max(0,max(P_)+tr+o-q.hi)
        o=min((0,-12,12,-24,24),key=lambda o:(g(o)>3 and g(o),abs(o))); return s.melo(t0,txt,ins_,tr=tr+o,**k)
    def tapis(s,t0,pr,ins_,lo=55,hi=74,n=3,v=.5,role='tapis',pan=0.,g=0.,leg=1.04,fade=.12,prev=None):
        for t,d,c in prog(pr,s.meter)[0]:
            prev=voice(chord(c)[1],lo,hi,n,prev)
            for j,p in enumerate(prev): s.note(role,ins_,t0+t,p,d*leg,v,np.clip(pan+(j-(n-1)/2)*.22,-1,1),g,h=.012,fade=fade)
        return prev
    def motif(s,t0,pr,rang,ins_,lo,hi,n,role='arp',v=.55,pan=0.,g=0.,d=None,pas=.5,larg=0.):
        """motif d'accompagnement : rang = numéros des notes de l'accord à chaque pas ('0 2 1 2', '.' silence, '0+2' ensemble)"""
        R=rang.split(); prev=None
        for t,dd,c in prog(pr,s.meter)[0]:
            prev=voice(chord(c)[1],lo,hi,n,prev); k=int(round(dd/pas)); o=int(round((t%(len(R)*pas))/pas)) if len(R)*pas>dd else 0
            for i in range(k):
                x=R[(i+o)%len(R)]
                if x=='.': continue
                a=x.endswith('!'); x=x.rstrip('!')
                for y in x.split('+'):
                    y=int(y); p=prev[y%len(prev)]+12*(y//len(prev)); s.note(role,ins_,t0+t+i*pas,p,d if d else pas*1.1,v*(1.18 if a else 1.),np.clip(pan+larg*((y%n)-(n-1)/2),-1,1),g)
    def basse(s,t0,pr,pat,ins_,role='basse',v=.7,lo=31,g=0.,pas=.5,d=None):
        """pat : R fondamentale, 5 quinte, 8 octave, 3 tierce, > note qui mène à l'accord suivant, . silence ; '-' prolonge"""
        P_=prog(pr,s.meter)[0]; T_=pat.split()
        for q,(t,dd,c) in enumerate(P_):
            b,pcs,r=chord(c); lo_=lo+((b-lo)%12); k=int(round(dd/pas)); nb=chord(P_[(q+1)%len(P_)][2])[0]; o=int(round((t%(len(T_)*pas))/pas)) if len(T_)*pas>dd else 0
            for i in range(k):
                x=T_[(i+o)%len(T_)]
                if x in '.-': continue
                L=1
                while i+L<k and T_[(i+o+L)%len(T_)]=='-': L+=1
                a=x.endswith('!'); x=x.rstrip('!')
                fifth=[y for y in pcs if (y-r)%12 in (6,7,8)]; third=[y for y in pcs if (y-r)%12 in (3,4,5)]
                if x=='R': p=lo_
                elif x=='8': p=lo_+12
                elif x=='5': f=fifth[0] if fifth else b; p=lo+((f-lo)%12); p=p+12 if p<lo_ and p+12<lo+17 else p
                elif x=='3': f=third[0] if third else b; p=lo+((f-lo)%12); p=p+12 if p<lo_ else p
                elif x=='>': 
                    nx=lo+((nb-lo)%12); p=nx-1 if nx>lo else nx+2
                s.note(role,ins_,t0+t+i*pas,p,(d or L*pas*.95),v*(1.1 if a or i==0 else .95),0,g)
    def tambour(s,t0,mes,grille,role='tamb',v=.8,pas=.25,pan=None,g=0.):
        """grille : {'kick':'x...x...'} une lettre par pas ; x normal, X fort, o doux"""
        W={'X':1.,'x':.78,'o':.5,'.':0}
        for n,gr in grille.items():
            gr=gr.replace(' ','').replace('|',''); K=len(gr); 
            for i in range(int(round(mes*s.meter/pas))):
                w=W[gr[i%K]]
                if w: s.frap(role,n,t0+i*pas,v*w,(pan or {}).get(n,0.),g)
    def fill(s,t0,b,seq='tomH tomH tomL tomL',role='tamb',v0=.5,v1=.95):
        q=seq.split()
        for i,n in enumerate(q): 
            if n!='.': s.frap(role,n,t0+b*i/len(q),v0+(v1-v0)*i/max(1,len(q)-1),(-.3 if n=='tomH' else .3 if n=='tomL' else 0))
    def gliss(s,t1,d,lo,hi,gamme,role='brille',ins_='harp',v=.5,pan=-.2):
        a,z=m(lo),m(hi); ns=[x for x in range(min(a,z),max(a,z)+1) if (x-s.ton)%12 in gamme]; ns=ns if z>a else ns[::-1]
        for j,x in enumerate(ns): s.note(role,ins_,t1-d+d*j/len(ns),x,1.5,v*(.7+.3*j/len(ns)),pan,h=0)
    def montee(s,t1,d=2,role='cymb',v=.7,g=0.):
        """roulement de cymbale qui s'ouvre sur t1"""
        x=read(I+'Suspended Cymbal 1/susCymb1_cresc_1.5s.wav'); e=rms_env(x,960); pk=int(np.argmax(e)); y=x[:pk]/level(x,max(0,pk-9600),.2)*.1; y=y*np.linspace(0,1,len(y))[:,None]**.8
        _D['swell']=Synth(y,len(y)); s.frap(role,'swell',t1,v,0,g,h=0)
    def verifie(s,t0,txt,pr,quoi=''):
        """notes longues sur un temps fort qui ne sont pas dans l'accord"""
        C=prog(pr,s.meter)[0]
        for t,d,ps,a in tok(txt,s.meter,s.nom)[0]:
            c=[c for x,dd,c in C if x<=t+1e-6<x+dd][0]; pcs=chord(c)[1]
            if d>=1 and t%1==0: 
                for p in ps:
                    if p%12 not in pcs: s.alerte.append(f"{s.nom}{quoi} mes {int(t//s.meter)+1} temps {t%s.meter+1:g}: {'C C# D Eb E F F# G Ab A Bb B'.split()[p%12]} ({d:g}t) sur {c}")
    # -------------------------------------------------------- rendu
    def rendre(s,dossier='sortie',lufs=-17.,force=3.):
        n=int(round(s.L*s.B*SR)); H=hall(); mt=pyln.Meter(SR); os.makedirs(dossier,exist_ok=True); roles={}
        for e in s.ev: roles.setdefault(e[0],[]).append(e)
        s.tessiture(); out={}; info={}
        for ro,E in roles.items():
            tgt,send,hp=ROLE[ro]; tgt+=s.vol.get(ro,0); b=Bus(ro,n/SR+6.); ld={}
            # chaque instrument du rôle est d'abord mis au même niveau, puis ajouté
            per={}
            for e in E: per.setdefault(e[1],[]).append(e)
            for k,L in per.items():
                b.x[:]=0
                for _,i,t,p,d,v,pan,g,kw_ in L:
                    if i[0]=='@': b.put(dr(i[1:]),t+1,p,d,v,g,pan)
                    else: b.put(ins(i),t+1,p,d,v,g,pan,**kw_)
                x=b.x.astype(np.float64); x=x[SR:] if False else x
                ld[k]=x.copy()
            if ro.endswith('tamb') or ro.endswith('petit') or ro.endswith('cymb'): x=sum(ld.values())
            else:
                x=0
                for k,y in ld.items():
                    x=x+y*db(-30-gate(y,mt))
            x=eq(x,hp); l=gate(x,mt); x=x*db(tgt-l)
            st='force' if ro.startswith('f_') else 'base'; o=out.setdefault(st,[0,0]); o[0]=o[0]+x; o[1]=o[1]+x*send; info[ro]=l
        res={}
        for st,(dry,wet) in out.items():
            w=conv(eq(np.vstack([wet,np.zeros((SR*2,2))]),180,7500),H)*.55; x=np.vstack([dry,np.zeros((SR*2,2))])+w
            y=np.zeros((n,2))   # le morceau se replie sur lui-même : la fin résonne sur le début
            for a in range(0,len(x),n):
                q=x[a:a+n]; y[:len(q)]+=q
            res[st]=np.roll(y,-SR,axis=0)
        k=db(lufs-mt.integrated_loudness(res['base'])); 
        for st in res:
            x=res[st]*k; x=doux(np.vstack([x[-SR*2:],x,x[:SR]]))[SR*2:SR*2+n]; res[st]=x
        tot=sum(res.values()); pk=max(np.abs(x).max() for x in res.values()); 
        if pk>.97: 
            for st in res: res[st]=res[st]*.97/pk
        for st,x in res.items(): sf.write(f'{dossier}/{s.nom}_{st}.wav',x.astype(np.float32),SR,subtype='FLOAT')
        s.res=res; print(f"{s.nom:16s} {n/SR:5.1f} s  base {mt.integrated_loudness(res['base']):.1f}"+(f"  avec force {mt.integrated_loudness(tot):.1f}" if len(res)>1 else '')+f"  crête {20*np.log10(pk):.1f}"); [print('   ?',a) for a in s.alerte]
        return res
def gate(x,mt):
    try: l=mt.integrated_loudness(x)
    except Exception: l=-60
    return l if np.isfinite(l) else -60
def doux(x,thr=-15.,ratio=2.):
    """compression douce, puis arrondi des crêtes"""
    e=(kw(x)**2).sum(1); a=np.exp(-1/(.012*SR)); e=lfilter([1-a],[1,-a],e); o=10*np.log10(e+1e-9)-thr; g=np.where(o<-3,0,np.where(o>3,o*(1/ratio-1),(1/ratio-1)*(o+3)**2/12)); st=48; g=g[::st]; y=np.zeros_like(g); p=0.; ka=np.exp(-st/(.012*SR)); kr=np.exp(-st/(.18*SR))
    for i,v in enumerate(g): k=ka if v<p else kr; p=k*p+(1-k)*v; y[i]=p
    x=x*(10**(np.interp(np.arange(len(x)),np.arange(len(y))*st,y)/20))[:,None]; c=.8; q=np.abs(x); return np.where(q<c,x,np.sign(x)*(c+(1-c)*np.tanh((q-c)/(1-c))))
MAJ=(0,2,4,5,7,9,11); PENTA=(0,2,4,7,9); LYD=(0,2,4,6,7,9,11)
