# La carte, l'histoire du début (le village, puis le magicien), la fin, et la petite fanfare de victoire.
from moteur import *
from boss import tr_acc, nomn
import ciel as K
J='|'.join
def tt(txt,k): return J([' '.join(('r' if q[0]=='r' else nomn(m(q.split(':')[0].rstrip('!'))+k)+('!' if '!' in q else ''))+':'+q.split(':')[1] for q in b.split()) for b in txt.split('|')])
A_=J([K.A1,K.A2]); CA=J([K.CA1,K.CA2])
def carte():
    M=Morceau('carte',100,4,tonique=5,seed=111); a=tt(A_,3); ca=tr_acc(CA,3); b=tt(K.B,3); cb=tr_acc(K.CB,3)
    def pas(t,pr,n,k=1.): M.basse(t,pr,'R . . 5 8 . 5 >','cb_pz',v=.62); M.motif(t,pr,'0+1 . 2 1+2 . 0 1+2 .','strum',55,72,3,role='rythme',v=.5*k,pan=.3,d=.5); M.tambour(t,n,{'shk':'x.o.x.o.x.o.x.o.','tamb':'....o.......o...'},role='petit',v=.7*k,pan={'shk':-.3,'tamb':.3})
    t=M.section(8); pas(t,ca,8,.85); M.cale(t,a,'arec',v=.6,pan=.05); M.tapis(t,ca,'vla',55,71,3,v=.36); M.motif(t,ca,'0 1 2 3 4 3 2 1','harp',53,69,3,v=.45,pan=-.3,d=1.4)
    t=M.section(8); pas(t,cb,8); M.cale(t,b,'cl',v=.6,pan=-.1); M.cale(t+16,J(b.split('|')[4:]),'vln',v=.62,pan=-.25); M.tapis(t,cb,'vln',57,74,3,v=.4,pan=-.2); M.tapis(t,cb,'vc',45,60,2,v=.42,pan=.2); M.motif(t,cb,'0 2 1 2 3 2 1 2','harp',52,68,3,v=.48,pan=-.35,d=1.4); M.montee(t+32,v=.4)
    t=M.section(8); pas(t,ca,8,1.1); M.cale(t,a,'vln',v=.7,pan=-.2); M.cale(t,a,'fl',v=.6,pan=.2,g=-2); M.cale(t,a,'glock',v=.4,tr=24,role='brille',pan=.3); M.cale(t,'A4:3 G4:1 | F4:2 D4:2 | A4:2 Bb4:2 | G4:3 E4:1 | A4:3 C5:1 | Bb4:2 D5:2 | F4:2 Bb4:2 | G4:2 A4:2','hn',v=.5,role='contre',pan=-.3); M.tapis(t,ca,'vla',53,69,3,v=.45); M.motif(t,ca,'0 1 2 3 4 3 2 1','harp',53,69,3,v=.5,pan=-.3,d=1.4)
    return M
def village():
    M=Morceau('village',84,4,tonique=2,seed=112)
    t=M.section(8); M.cale(t,A_,'chime',v=.5,tr=12,role='mel'); M.cale(t,A_,'glock',v=.4,tr=24,role='brille',pan=.25); M.motif(t,CA,'0 1 2 3 2 1 2 1','harp',50,66,3,v=.5,pan=-.25,d=1.5); M.tapis(t,CA,'vla',52,69,3,v=.35); M.basse(t,CA,'R - - - 5 - - -','cb_pz',v=.55)
    t=M.section(8); M.cale(t,A_,'fl',v=.6,pan=.1); M.motif(t,CA,'0 1 2 3 2 1 2 1','harp',50,66,3,v=.5,pan=-.25,d=1.5); M.tapis(t,CA,'vln',57,74,3,v=.38,pan=-.2); M.tapis(t,CA,'vc',43,59,2,v=.42,pan=.2); M.basse(t,CA,'R - - - 5 - - -','cb_pz',v=.6); M.cale(t,'F#4:3 E4:1 | D4:2 B3:2 | F#4:2 G4:2 | E4:3 C#4:1 | F#4:3 A4:1 | G4:2 B4:2 | D4:2 G4:2 | E4:2 F#4:2','cl',v=.5,role='contre',pan=.3)
    return M
def magicien():
    M=Morceau('magicien',92,4,tonique=0,seed=113)
    a='C4!:1.5 F#4:.5 G4:1 Eb4:1 | C4:1.5 F#4:.5 G4:2 | Ab4:1.5 G4:.5 F4:1 C4:1 | B3:1 D4:1 G4:2 | C4!:1.5 F#4:.5 G4:1 C5:1 | C5:1 Ab4:1 F4:2 | Db4:1 F4:1 Ab4:1 F4:1 | D4:1 B3:1 G3:2'; c='Cm | Cm | Fm | G | Cm | Fm | Db | G7'
    M.verifie(0,a,c)
    def nuit(t,v): M.basse(t,c,'R . 5 . R . 5 >','cb_pz',v=.65); M.tapis(t,c,'vla_tr',52,69,3,v=v); M.tambour(t,8,{'wood':'x...o...x...o...'},role='petit',v=.45,pan={'wood':.3})
    t=M.section(8); nuit(t,.32); M.cale(t,a,'bsn',v=.7,pan=.1); M.motif(t,c,'. . . 2 . . . 1','glock',74,86,3,role='brille',v=.35,pan=-.3,d=2); M.frap('ambi','gong',t,.6)
    t=M.section(8); nuit(t,.45); M.cale(t,a,'cl',v=.65,tr=12,pan=-.15); M.cale(t,a,'hn',v=.6,pan=.15); M.motif(t,c,'0 1 2 3 2 1 2 1','harp',50,66,3,v=.45,pan=-.3,d=1.2); M.tapis(t,c,'tbn',43,58,2,v=.35,role='contre',pan=.25); M.tambour(t,8,{'bds':'x.......o.......'},v=.6); M.montee(t+32,v=.5)
    return M
def fin():
    M=Morceau('fin',108,4,tonique=2,seed=114)
    def orch(t,a,c,k):
        M.cale(t,a,'vln',v=.85,pan=-.2); M.cale(t,a,'tpt',v=.7,pan=.15,g=-2); M.cale(t,a,'hn',v=.7,tr=-12,role='mel2',pan=-.1); M.cale(t,a,'glock',v=.5,tr=24,role='brille',pan=.3); M.tapis(t,c,'vla',53,70,3,v=.5); M.tapis(t,c,'tbn',43,60,3,v=.45,pan=.25,g=-2); M.basse(t,c,'R - 5 - 8 - 5 >','cb',v=.6); M.basse(t,c,'R! . 5 . 8 . 5 >','cb_pz',v=.75,g=2)
        M.motif(t,c,'0 1 2 3 4 5 4 3 2 3 4 3 2 1 2 1','harp',50,66,3,v=.55,pan=-.35,d=1.2,pas=.25); M.tambour(t,8,{'bds':'X.....x.x.......','sn':'....x..o....x.oo','tamb':'x.x.x.x.x.x.x.x.'},v=.7,pan={'tamb':.35}); M.frap('cymb','crash',t,.7,-.2); M.frap('cymb','crash',t+16,.55,.2)
    t=M.section(8); orch(t,A_,CA,0)
    t=M.section(8); M.cale(t,K.B,'ob',v=.66,pan=.1); M.cale(t+16,J(K.B.split('|')[4:]),'vln',v=.72,pan=-.2); M.tapis(t,K.CB,'vln',57,74,3,v=.45,pan=-.2); M.tapis(t,K.CB,'vc',45,60,2,v=.45,pan=.2); M.motif(t,K.CB,'0 2 1 2 3 2 1 2','harp',52,68,3,v=.55,pan=-.35,d=1.4); M.basse(t,K.CB,'R - - 5 8 - 5 >','cb_pz',v=.65); M.tambour(t,8,{'tamb':'....o.......o...','shk':'o.o.o.o.o.o.o.o.'},role='petit'); M.montee(t+32,v=.7); M.fill(t+30,2,'tomH tomH tomH tomH tomL tomL tomL tomL')
    t=M.section(8); orch(t,tt(A_,2),tr_acc(CA,2),2)
    t=M.section(8); M.cale(t,K.C,'arec',v=.6,pan=.1); M.cale(t,K.C,'vibes',v=.5,role='brille',pan=-.25); M.tapis(t,K.CC,'vln',60,77,3,v=.4,pan=-.15); M.tapis(t,K.CC,'vla',50,64,2,v=.4,pan=.2); M.motif(t,K.CC,'0 1 2 3 4 5 4 3 2 3 1 2 0 1 2 1','harp',50,66,3,v=.48,pan=-.3,d=1.6,pas=.25); M.basse(t,K.CC,'R - - - 5 - - -','cb',v=.5); M.montee(t+32,v=.75); M.fill(t+30,2,'tomH . tomH tomH tomL . tomL tomL')
    return M
def victoire():
    # une seule fois : trois sauts, un grand accord ; une mesure vide à la fin pour laisser sonner
    M=Morceau('victoire',132,4,tonique=2,seed=115); t=M.section(5); a='D5:.5 A5:.5 D6!:1 r:.25 A5:.25 B5:.5 C#6:1 | D6!:4 | r:4 | r:4 | r:4'; c='D | D | D | D | D'
    for i,v,p,g,ro,tr in (('tpt',.85,.15,0,'mel',-12),('vln',.85,-.2,0,'mel',0),('hn',.8,-.1,0,'mel2',-12),('glock',.6,.3,0,'brille',12)): M.cale(t,a,i,v=v,pan=p,g=g,role=ro,tr=tr)
    M.tapis(t,'D G','tbn',45,62,3,v=.6,pan=.2) if False else None
    for b,d,ps in ((0,1.8,['D3','A3','F#4']),(2,.7,['G3','B3','D4']),(3,.95,['A3','C#4','E4']),(4,4,['D3','A3','D4','F#4'])): 
        for x in ps: M.note('tapis','tbn',b,x,d,.7,.2); M.note('tapis','vla',b,m(x)+12,d,.7,-.2)
        M.note('basse','cb_sp' if d<2 else 'cb',b,m(ps[0])-12,d,.8)
    for b in (0,2,3,4): M.frap('tamb','taiko',b,.9); M.frap('tamb','bd',b,.9)
    M.fill(2,2,'sn sn sn sn sn sn sn sn',v0=.4,v1=.9); M.frap('cymb','crash',4,.9,-.2); M.gliss(4,1.,'D4','D7',MAJ,v=.6); return M
S=dict(carte=carte,village=village,magicien=magicien,fin=fin,victoire=victoire)
if __name__=='__main__':
    for n in sys.argv[1:]: S[n]().rendre()
