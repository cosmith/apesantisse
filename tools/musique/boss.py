# Les combats de boss : le thème du monde passé en mineur, puis un thème de menace commun à tous les boss, transposé.
from moteur import *
def tr_acc(pr,k):
    n='C C# D Eb E F F# G Ab A Bb B'.split(); f=lambda x: re.sub(r'([A-G][#b]?)',lambda q: n[(m(q[1]+'4')+k)%12],x,count=1)
    return ' '.join(x if x=='|' else '/'.join(f(y) for y in x.split('/')) for x in pr.split())
# menace, écrit en ré mineur, 4 temps ; la version à 3 temps juste après
B4_='F4:2 Bb4:1 F4:1 | E4:2 G4:1 C5:1 | F5:1.5 E5:.5 D5:2 | A4:3 C#5:1 | D5:2 F5:1 Bb5:1 | G5:1.5 A5:.5 E5:2 | G5:1.5 F5:.5 Eb5:1 Bb4:1 | A4:1 C#5:1 E5:1 G5:1'; CB_='Bb | C | Dm | A | Bb | C | Eb | A7'
B3_='F4:2 Bb4:1 | E4:2 C5:1 | F5:2 D5:1 | A4:2 C#5:1 | D5:1 F5:1 Bb5:1 | G5:2 E5:1 | G5:1 Eb5:1 Bb4:1 | A4:1 C#5:1 E5:1'
def boss(nom,k,mel,acc,bpm=150,meter=4,chef=('tpt','hn'),ost='vln_sp',ost2='vla_sp',coul=None,bois=None,seed=5,tr=0,heros=None):
    """k : demi-tons à partir de ré ; mel, acc : huit mesures dans le ton du monde"""
    M=Morceau('boss_'+nom,bpm,meter,tonique=(2+k)%12,seed=seed,vol=dict(mel=1.5,arp=1,tamb=-.5)); T3=meter==3
    kb=k if k<=5 else k-12; cb=tr_acc(CB_,k); mb='|'.join(' '.join(('r' if q[0]=='r' else nomn(m(q.split(':')[0])+kb))+':'+q.split(':')[1] for q in b.split()) for b in (B3_ if T3 else B4_).split('|'))
    M.verifie(0,mel,acc,' A'); M.verifie(0,mb,cb,' B')
    N_=8
    if T3: N_=16; mel,acc,mb,cb=[x+'|'+x for x in (mel,acc,mb,cb)]   # à trois temps les mesures sont courtes : tout est dit deux fois
    def lit(t,pr,fort):
        o='0! 1 2 1 2 1' if T3 else '0! 0 1 0 2 0 1 0'
        M.motif(t,pr,o,ost,57,72,3,role='arp',v=.75,pan=-.25,pas=.5,d=.3,g=2); M.motif(t,pr,'0! 0 0 0 1! 0 0 0 2! 0 0 0' if T3 else '0! 0 0 0 1! 0 0 0 2! 0 0 0 1! 0 0 0',ost2,50,62,3,role='rythme',v=.65,pan=.25,pas=.25,d=.2)
        pb='R! . R . 5 >' if T3 else 'R! R . R R . 5 >'
        M.basse(t,pr,pb,'cb_sp',v=.85); M.basse(t,pr,pb,'vc_sp',v=.8,lo=43); M.basse(t,pr,pb,'tuba_st' if fort else 'bsn_st',v=.7,g=-4)
        g={'taiko':'X..x..x.x...','kick':'X...x...x...','sn':'....X...X.oo','tomL':'..........x.'} if T3 else {'taiko':'X..x..x.X..x..x.','kick':'X.....x.X.x.....','sn':'....X.......X..o','tomL':'..........x...x.'}
        M.tambour(t,N_,g,v=.85,pan={'tomL':.3}); M.tambour(t,N_,{'tamb':'x.x.X.x.x.x.' if T3 else 'x.x.X.x.x.x.X.x.'},role='petit',pan={'tamb':.35})
        if coul: M.tambour(t,N_,coul,role='petit',v=.9,g=2)
    e=N_*meter
    t=M.section(N_); lit(t,acc,False); M.cale(t,mel,chef[1],v=.85,tr=tr,pan=-.1); M.tapis(t,acc,'tbn',46,62,3,v=.5,pan=.2)
    if bois: M.cale(t,mel,bois,v=.7,tr=tr,pan=.25,g=-3)
    M.frap('cymb','crash',t,.8,-.2); M.frap('ambi','gong',t,.7)
    t=M.section(N_); lit(t,cb,True); M.cale(t,mb,'tbn',v=.9,pan=.1); M.cale(t,mb,'hn',v=.85,pan=-.25); M.tapis(t,cb,'vln_tr',62,79,3,v=.5,role='tapis',pan=-.1); M.frap('cymb','crash',t,.7,-.2); M.montee(t+e,v=.8); M.fill(t+e-2,2,'tomH tomH tomH tomH tomL tomL tomL tomL',v0=.5,v1=1.)
    t=M.section(N_); lit(t,acc,True); M.cale(t,mel,chef[0],v=.88,tr=tr,pan=.1); M.cale(t,mel,'vln',v=.85,tr=tr,pan=-.25,g=-2); M.cale(t,mel,chef[1],v=.85,tr=tr,role='mel2'); M.tapis(t,acc,'tbn',46,62,3,v=.6,pan=.2)
    if bois: M.cale(t,mel,bois,v=.8,tr=tr+(12 if tr<0 else 0),role='mel2',pan=.3)
    M.frap('cymb','crash',t,.9,.2); M.fill(t+e-1,1,'tomH tomH tomL tomL')
    suite=[]
    if heros:   # Gravélius : les héros répondent avec leur propre thème
        hm,hc=heros; t=M.section(N_); lit(t,hc,True); M.cale(t,hm,'hn',v=.9,pan=-.15); M.cale(t,hm,'tpt',v=.8,pan=.15); M.cale(t,hm,'vln',v=.85,pan=.25,g=-2); M.tapis(t,hc,'vla_tr',57,74,3,v=.5); M.frap('cymb','crash',t,.9,-.2); M.montee(t+e,v=.8); M.fill(t+e-2,2,'tomH tomH tomH tomH tomL tomL tomL tomL'); suite=[hc]
    # 'force' : le bouclier est cassé, on frappe !
    al='|'.join([acc,cb,acc]+suite); M.motif(0,al,'0+1+2! . . 0+1+2 . 0+1+2!' if T3 else '0+1+2! . . 0+1+2 . . 0+1+2! .','tpt_st',62,79,3,role='f_cuiv',v=.8,pan=.2,d=.35); M.motif(0,al,'0+1+2! . . 0+1+2 . 0+1+2!' if T3 else '0+1+2! . . 0+1+2 . . 0+1+2! .','hn_st',53,69,3,role='f_cuiv',v=.8,pan=-.25,d=.35)
    M.motif(0,al,'2! 1 0 1','vln_sp',69,84,3,role='f_spic',v=.8,pan=-.1,pas=.25,d=.2)
    M.tambour(0,N_*(3+len(suite)),{'snf':'x.ooX.oox.oo' if T3 else 'x.ooX.oox.ooX.oo','boom':'x...........' if T3 else 'x...............','clap':'....X...X...' if T3 else '....X.......X...'},role='f_tamb',v=.8)
    for i in range(0,N_*(3+len(suite)),4): M.frap('f_cymb','crash',i*meter,.75,.2)
    return M
def nomn(p): return 'C C# D Eb E F F# G Ab A Bb B'.split()[p%12]+str(p//12-1)
C1='D4!:.5 A4:.5 D5!:1 C5:.5 Bb4:.5 A4:1 | Bb4!:.5 D5:.5 G5!:1 F5:.5 E5:.5 D5:1 | D5!:.5 F5:.5 A5!:1 G5:.5 F5:.5 D5:1 | C#5:.5 D5:.5 E5!:2 A4:1 | D4!:.5 A4:.5 D5!:1 C5:.5 Bb4:.5 A4:1 | Bb4!:.5 D5:.5 G5!:1 F5:.5 E5:.5 D5:1 | D5!:.5 F5:.5 Bb5!:1 A5:.5 G5:.5 E5:1 | E5:1 C#5:1 D5:2'
CC1='Dm | Gm | Dm | A | Dm | Gm | Bb C | A Dm'
def B(*a,**k): return lambda: boss(*a,**k)
BOSS=dict(
 ciel=B('ciel',0,C1,CC1,bpm=148),
 volcans=B('volcans',7,'A4!:.5 E5:.5 A5!:1 G5:.5 F5:.5 E5:1 | F5:.5 E5:.5 D5:1 C5:.5 D5:.5 E5:1 | F5!:.5 A5:.5 C6!:1 B5:.5 A5:.5 G#5:1 | A5:.5 G#5:.5 E5:3 | A4!:.5 E5:.5 A5!:1 G5:.5 F5:.5 E5:1 | F5:.5 E5:.5 D5:1 C5:.5 D5:.5 E5:1 | C5:.5 D5:.5 E5:1 F5:1 D5:1 | E5:1 B4:1 A4:2','Am | Dm Am | F E | E7 | Am | Dm Am | F Dm | E Am',bpm=154,chef=('tpt','tbn'),coul={'anvil':'....x.......x...'}),
 espace=B('espace',2,'B4:1 E5:1 G5!:1 | F#5:2 D5:1 | E5:1 G5:1 C6!:1 | B5:3 | B4:1 E5:1 G5!:1 | A5:2 C6:1 | A5:1 F5:1 C5:1 | B4:1 D#5:1 F#5:1','Em | D | C | B7 | Em | Am | F | B7',bpm=186,meter=3,chef=('tpt','vln'),bois='vibes',coul={'tri':'x...........'}),
 sous_terre=B('sous_terre',5,'G4!:.5 r:.5 D5:.5 r:.5 G5!:.5 F#5:.5 D5:1 | Bb4:.5 r:.5 D5:.5 r:.5 Bb4:.5 A4:.5 G4:1 | C5:.5 r:.5 Eb5:.5 r:.5 G5!:.5 F5:.5 Eb5:1 | D5:.5 Eb5:.5 D5:.5 C5:.5 A4:1 F#4:1 | G4!:.5 r:.5 D5:.5 r:.5 G5!:.5 F#5:.5 D5:1 | Bb5:.5 A5:.5 G5:.5 F5:.5 D5:1 G5:1 | Eb5:.5 G5:.5 Bb5:1 A5:.5 F#5:.5 D5:1 | G5:1 r:.5 D5:.5 G4:1 r:1','Gm | Gm | Cm | D | Gm | Gm | Eb D | Gm',bpm=140,chef=('tbn_st','hn_st'),bois='marim',coul={'anvil':'....x.......x...','log':'x..x..x...x..x..'}),
 mer=B('mer',3,'C5:1 F5:1 Ab5!:1 | F5:1 Db5:1 Bb4:1 | C5:1 E5:1 G5:1 | Ab5:2 F5:1 | Db5:1 F5:1 Ab5!:1 | Bb5:1 F5:1 Db5:1 | C5:1 E5:1 Bb5:1 | Ab5:1 F5:2','Fm | Bbm | C | Fm | Db | Bbm | C7 | Fm',bpm=184,meter=3,chef=('tpt','hn'),bois='harmo',coul={'frame':'X...x.x...x.'}),
 glace=B('glace',5,'D5:.5 G5:.5 Bb5!:1 A5:.5 G5:.5 D5:1 | A5:1.5 F#5:.5 D5:2 | Eb5:.5 G5:.5 Bb5:1 G5:.5 Eb5:.5 Bb4:1 | F5:1.5 D5:.5 Bb4:2 | Eb5:.5 G5:.5 C6!:1 Bb5:.5 A5:.5 G5:1 | D5:.5 G5:.5 Bb5:1 A5:.5 G5:.5 D5:1 | C5:.5 Eb5:.5 A5:1 F#5:1 D5:1 | G5:3 r:1','Gm | D | Eb | Bb | Cm | Gm | Am7b5 D7 | Gm',bpm=150,bois='glock',coul={'bells':'x.o.x.o.x.o.x.o.'}),
 jungle=B('jungle',-2,'G4!:.5 C5:.5 r:.5 Eb5!:1 D5:.5 C5:.5 r:.5 | G4:.5 C5:.5 r:.5 Eb5:.5 G5!:1.5 r:.5 | Ab5!:.5 G5:.5 F5:.5 Ab5:1 G5:.5 F5:1 | Eb5:1 C5:.5 D5:.5 Eb5:1.5 r:.5 | D5!:.5 F5:.5 r:.5 Bb5!:1 Ab5:.5 F5:1 | Ab5:.5 F5:.5 r:.5 C5:1 D5:.5 F5:1 | G5:.5 F5:.5 D5:.5 B4:1 D5:.5 G5:1 | Eb5:.5 D5:.5 C5:2 r:1','Cm | Cm | Fm | Cm | Bb | Fm | G | Cm',bpm=138,bois='marim',coul={'conga':'x..x..x...x.x...','bongo':'..x..xx...x..x.x'}),
 chateau=B('chateau',0,'D5!:1 A4:1 D5:1 | F5:2 E5:1 | D5:1 Bb4:1 G4:1 | A4:2 C#5:1 | D5!:1 F5:1 A5:1 | Bb5:2 F5:1 | G5:1 Eb5:1 Bb4:1 | A4:1 C#5:1 E5:1','Dm | Dm | Gm | A | Dm | Bb | Eb | A7',bpm=190,meter=3,chef=('vln','hn'),bois='organ',coul={'wood':'....o...o...'}),
 bonbons=B('bonbons',3,'C5!:.5 F5:.5 Ab5!:.5 F5:.5 C6!:1 Ab5:1 | F5:.5 Ab5:.5 G5:.5 F5:.5 C5:1 r:1 | E5:.5 G5:.5 Bb5:.5 G5:.5 C6!:1 Bb5:1 | Ab5:.5 G5:.5 F5:.5 G5:.5 Ab5:1 r:1 | C5!:.5 F5:.5 Ab5!:.5 F5:.5 C6!:1 Ab5:1 | Db5:.5 F5:.5 Bb5:.5 F5:.5 Db6!:1 Bb5:1 | C6:.5 Bb5:.5 G5:.5 E5:.5 C5:1 E5:1 | F5:1 Ab5:.5 G5:.5 F5:1 r:1','Fm | Fm | C7 | Fm | Fm | Bbm | C7 | Fm',bpm=156,chef=('tpt_st','cl_st'),bois='xylo',coul={'wood':'..x...x...x...xx'}),
 ville=B('ville',-2,'C5!:1.5 F#5:.5 G5!:1 Eb5:1 | C5:1.5 F#5:.5 G5:2 | Ab5!:1.5 G5:.5 F5:1 C5:1 | B4:1 D5:1 G5:2 | C5!:1.5 F#5:.5 G5:1 C6!:1 | C6:1 Ab5:1 F5:2 | Db5:1 F5:1 Ab5:1 F5:1 | D5:1 B4:1 G4:2','Cm | Cm | Fm | G | Cm | Fm | Db | G7',bpm=152,chef=('tpt','tbn'),bois='organ',coul={'gong':'x...............'},
   heros=('C4!:.5 G4:.5 C5!:1 Bb4:.5 Ab4:.5 G4:1 | Ab4!:.5 C5:.5 F5!:1 Eb5:.5 D5:.5 C5:1 | C5!:.5 Eb5:.5 G5!:1 F5:.5 Eb5:.5 C5:1 | B4:.5 C5:.5 D5!:2 G4:1 | C5!:.5 G5:.5 C6!:1 Bb5:.5 Ab5:.5 G5:1 | Ab4!:.5 C5:.5 F5!:1 Eb5:.5 D5:.5 C5:1 | Eb5!:.5 G5:.5 C6!:1 Bb5:.5 Ab5:.5 F5:1 | D5:1 B4:1 C5:2','Cm | Fm | Cm | G | Cm | Fm | Ab Fm | G Cm')),
)
if __name__=='__main__':
    for n in sys.argv[1:]: BOSS[n]().rendre(lufs=-16)
