# Les neuf autres mondes. Chacun a son ton, son rythme et ses instruments ; tous partent du même geste, trois sauts vers le haut.
from moteur import *
J='|'.join
def danger(M,al,n,ost='vln_sp',ost2='vla_sp',cuivres=True,grille=None,petit=None,basse='cb_sp',lo=57):
    """la piste du danger : cordes piquées, tambours et cuivres courts, sur les accords du morceau"""
    T=M.meter; o,o2,st,g=dict([(4,('0! 0 1 0 2! 0 1 0','0! 0 0 0 1! 0 0 0 2! 0 0 0 1! 0 0 0','0+1+2! . . 0+1+2 . . 0+1+2 .',{'taiko':'X..x..x.X..x..x.','sn':'....X..o....X.oo','kick':'X.....x.X.......','tomL':'..........x...x.'})),
        (3,('0! 1 2 1 2 1','0! 0 0 0 1! 0 0 0 2! 0 0 0','0+1+2! . . . 0+1+2 .',{'taiko':'X...x..xx...','sn':'....X...X.oo','kick':'X.......x...'})),
        (6,('0! 1 2 1! 2 1','0! 0 1 1 2 2 1! 1 0 0 2 2','0+1+2! . . . . 0+1+2 . . 0+1+2 . . .',{'taiko':'X.x.x.X.x.x.','sn':'......X...oo','kick':'X.....x.....'}))])[T]
    pas=1. if T==6 else .5; p2=.5 if T==6 else .25
    M.motif(0,al,o,ost,lo,lo+15,3,role='f_spic',v=.7,pan=-.25,pas=pas,d=pas*.6); M.motif(0,al,o2,ost2,50,62,3,role='f_spic',v=.6,pan=.25,pas=p2,d=p2*.8)
    pb={4:'R! R . R R . R >',3:'R! R . R 5 >',6:'R! . R R! . >'}[T]; M.basse(0,al,pb,basse,role='f_basse',v=.8,pas=pas); M.basse(0,al,pb,'vc_sp',role='f_basse',v=.75,lo=43,pas=pas)
    M.tambour(0,n,grille or g,role='f_tamb',v=.85,pan={'tomL':.3},pas=p2); M.tambour(0,n,petit or {'tamb':{4:'x.x.X.x.x.x.X.x.',3:'x.x.X.x.X.x.',6:'x.x.x.X.x.x.'}[T]},role='f_petit',pan={'tamb':.35},pas=p2)
    if cuivres: M.motif(0,al,st,'hn_st',53,69,3,role='f_cuiv',v=.75,pan=-.25,d=pas*.8,pas=pas if T!=6 else .5); M.motif(0,al,st,'tbn_st',41,55,2,role='f_cuiv',v=.8,pan=.25,d=pas*.8,pas=pas if T!=6 else .5)
    for i in range(0,n,8): M.frap('f_cymb','crash',i*T,.6,.2)
def volcans():
    M=Morceau('volcans',124,4,tonique=9,seed=21)
    A1='A4!:.5 E5:.5 A5!:1 G5:.5 F5:.5 E5:1 | F5:.5 E5:.5 D5:1 C5:.5 D5:.5 E5:1 | F5!:.5 A5:.5 C6!:1 B5:.5 A5:.5 G#5:1 | A5:.5 G#5:.5 E5:3'; A2='A4!:.5 E5:.5 A5!:1 G5:.5 F5:.5 E5:1 | F5:.5 E5:.5 D5:1 C5:.5 D5:.5 E5:1 | C5:.5 D5:.5 E5:1 F5:1 D5:1 | E5:1 B4:1 A4:2'
    CA=J(['Am | Dm Am | F E | E7','Am | Dm Am | F Dm | E Am']); A_=J([A1,A2])
    B='A4:1.5 C5:.5 F5:2 | E5:1 D5:.5 C5:1.5 G4:1 | F5:1.5 E5:.5 D5:1 A4:1 | C5:3 A4:1 | Bb4:1.5 D5:.5 F5:1 Bb5:1 | A5:1.5 G5:.5 F5:2 | E5:1.5 F5:.5 G#5:1 B5:1 | E5:4'; CB='F | C | Dm | Am | Bb | F | E | E7'
    CC='Am | Am | Bb | Am | Am | Am | Bb | E'; C='r:4 | A4:1 r:.5 E5:.5 D5:.5 C5:.5 A4:1 | r:4 | A4:1 r:.5 D5:.5 C5:.5 Bb4:.5 A4:1 | r:4 | A4:1 r:.5 E5:.5 G5:.5 E5:.5 A5:1 | r:4 | G#5:1 E5:1 B4:2'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(B,CB,' B'))]
    g={'taiko':'X..x..x.x..x....','log':'..x..x....x..x..','logh':'....x..x......x.','tomL':'............x.x.'}
    def feu(t,pr,n,fort): 
        M.basse(t,pr,'R! . R 5 . R > .' if not fort else 'R! R . R 5 . R >','cb_pz' if not fort else 'cb_sp',v=.8); M.basse(t,pr,'R! . . 5 . . R .','bsn_st',v=.7,lo=43,g=-3); M.tambour(t,n,g,v=.72 if not fort else .85,pan={'log':-.35,'logh':.35,'tomL':.2}); M.tambour(t,n,{'cabasa':'x.o.x.oox.o.x.oo'},role='petit',pan={'cabasa':.4})
    t=M.section(4); feu(t,'Am | Am | Bb | Am',4,False); M.motif(t,'Am | Am | Bb | Am','0 . 1 0 . 2 1 .','marim',57,69,3,role='rythme',v=.6,pan=.25,d=.6)
    t=M.section(8); feu(t,CA,8,False); M.cale(t,A_,'hn',v=.72,pan=-.1); M.motif(t,CA,'0 . 1 0 . 2 1 .','marim',57,72,3,role='rythme',v=.6,pan=.25,d=.6); M.tapis(t,CA,'vc',48,64,3,v=.45); M.cale(t,A_,'marim',v=.5,role='mel2',tr=0,pan=.2,g=-2)
    t=M.section(8); feu(t,CA,8,True); M.cale(t,A_,'tpt',v=.7,pan=.1); M.cale(t,A_,'vln',v=.7,pan=-.25,g=-2); M.cale(t,A_,'tbn',v=.65,role='mel2',tr=-12); M.motif(t,CA,'0 1 2 1 0 1 2 1','vla_sp',55,69,3,role='rythme',v=.55,pan=.25,d=.3); M.tapis(t,CA,'vla',55,70,3,v=.45); M.frap('cymb','crash',t,.6,.2)
    t=M.section(8); feu(t,CB,8,False); M.cale(t,B,'vc',v=.75,pan=.1); M.cale(t+16,J(B.split('|')[4:]),'vln',v=.7,pan=-.2); M.tapis(t,CB,'vln',57,74,3,v=.45,pan=-.2); M.motif(t,CB,'0 1 2 3 2 1 2 1','harp',50,66,3,v=.55,pan=-.35,d=1.2); M.montee(t+32,v=.7); M.fill(t+30,2,'tomH . tomH tomH tomL . tomL tomL')
    t=M.section(8); feu(t,CC,8,True); M.cale(t,C,'cl_st',v=.8,pan=.25); M.cale(t,C,'tpt_mu',v=.6,role='mel2',pan=-.2); M.motif(t,CC,'0! . 0 0 . 1 0 .','tbn_st',43,57,2,role='rythme',v=.75,pan=.2,d=.4); M.tapis(t,CC,'cb_tr',36,52,2,v=.5,role='ambi',g=6); M.motif(t,CC,'0 . 1 0 . 2 1 .','marim',57,69,3,role='rythme',v=.6,pan=-.25,d=.6); M.fill(t+30,2,'tomH tomH tomL tomH tomH tomL tomL tomL')
    t=M.section(8); feu(t,CA,8,True); M.cale(t,A_,'hn',v=.85,pan=-.15); M.cale(t,A_,'vln',v=.85,pan=.2); M.cale(t,A_,'tbn',v=.75,role='mel2',tr=-12); M.tapis(t,CA,'vla_tr',57,74,3,v=.5); M.motif(t,CA,'0 1 2 1 0 1 2 1','vla_sp',55,69,3,role='rythme',v=.6,pan=.3,d=.3); M.frap('cymb','crash',t,.7,-.2); M.frap('ambi','gong',t,.7)
    danger(M,J(['Am | Am | Bb | Am',CA,CA,CB,CC,CA]),44); return M
def espace():
    M=Morceau('espace',138,3,tonique=4,seed=31)
    A_='B4:2 E5:1 | F#5:2 D#5:1 | E5:2 G#5:1 | B5:2 D#5:1 | C#6:2 A5:1 | B5:2 G#5:1 | F#5:1 G#5:1 A#5:1 | B5:3 | B4:2 E5:1 | F#5:2 B5:1 | G#5:2 C#6:1 | E6:2 C6:1 | C#6:2 A5:1 | B5:1 A5:1 F#5:1 | E5:3 | r:3'
    CA='E | B/D# | C#m | G#m | A | E/G# | F#7 | B | E | B | C#m | C | A | B7 | E | E'
    B='C#6:3 | B5:2 F#5:1 | G#5:2 D#5:1 | E5:3 | A5:2 C#6:1 | D#6:2 B5:1 | G#5:3 | B5:2 D6:1 | C#6:3 | C6:2 A5:1 | B5:2 G#5:1 | F5:2 G#5:1 | A5:2 F#5:1 | D#5:1 F#5:1 A5:1 | G#5:3 | B5:3'
    CB='A | B | G#m | C#m | A | B | E | E7 | A | Am | E/G# | C#7 | F#m | B7 | E | B'
    CC='C | C | D | D | E | E | E | E | C | C | D | D | F#m | A | Bsus4 | B'; C='G5:3 | E5:2 G5:1 | A5:3 | F#5:3 | G#5:2 B5:1 | E6:3 | r:3 | r:3 | G5:3 | E5:2 C6:1 | A5:3 | D6:3 | C#6:3 | A5:2 C#6:1 | B5:3 | D#6:3'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(B,CB,' B'),(C,CC,' C'))]
    def valse(t,pr,v=.5,basse='cb_pz'): 
        M.basse(t,pr,'R . . . . .',basse,v=.65,d=1.6); M.motif(t,pr,'. . 0+1+2 . 0+1+2 .','vla_pz',57,72,3,role='rythme',v=v,pan=.25,d=.5)
    et=lambda t,pr,v=.45: (M.motif(t,pr,'0 1 2 3 4 5 4 3 2 1 2 3','vibes',56,72,3,v=v,pan=.3,d=1.8,pas=.25), M.motif(t,pr,'5 . . 3 . .','glock',76,88,3,role='brille',v=.35,pan=-.35,d=2))
    t=M.section(16); valse(t,CA,.42); M.cale(t,A_,'fl',v=.6,pan=.05); et(t,CA,.4); M.tapis(t,CA,'vln',59,76,3,v=.35,pan=-.2)
    t=M.section(16); valse(t,CA); M.cale(t,A_,'vln',v=.72,pan=-.2); M.cale(t,A_,'hn',v=.6,role='mel2',pan=.1,tr=-12); et(t,CA); M.tapis(t,CA,'vla',52,69,3,v=.42,pan=.2); M.tambour(t,16,{'bds':'x...........','tri':'........o...'},role='petit',v=.6)
    t=M.section(16); valse(t,CB); M.cale(t,B,'hn',v=.72,pan=-.1); M.cale(t+24,J(B.split('|')[8:]),'vln',v=.75,pan=-.25); M.motif(t,CB,'0 1 2 3 4 3','harp',50,66,3,v=.55,pan=-.35,d=1.5); M.tapis(t,CB,'vln',57,74,3,v=.45,pan=.1); M.tapis(t,CB,'vc',45,60,2,v=.45,pan=.25); M.gliss(t+48,1.5,'E4','B6',LYD,v=.45); M.montee(t+48,v=.5)
    t=M.section(16); M.cale(t,C,'chime',v=.55,role='mel',pan=.1); M.cale(t,C,'arec',v=.5,role='mel2',pan=-.15); et(t,CC,.5); M.tapis(t,CC,'vln',62,79,3,v=.38,pan=-.25); M.tapis(t,CC,'vla',50,65,2,v=.4,pan=.25); M.basse(t,CC,'R - - - - -','cb',v=.45); M.montee(t+48,v=.7)
    t=M.section(16); valse(t,CA,.55); M.cale(t,A_,'vln',v=.85,pan=-.2); M.cale(t,A_,'tpt',v=.5,g=-5,pan=.1); M.cale(t,A_,'fl',v=.6,role='mel2',pan=.25,tr=0); M.tapis(t,CA,'hn',50,66,3,v=.45,pan=-.25); M.motif(t,CA,'0 1 2 3 4 5 6 5 4 3 2 1','harp',50,66,3,v=.55,pan=-.35,d=1.4,pas=.25); et(t,CA,.4); M.tambour(t,16,{'bds':'x...........','tamb':'....o...o...'},role='petit',v=.7); M.frap('cymb','splash',t,.6)
    danger(M,J([CA,CA,CB,CC,CA]),80); return M
def sous_terre():
    M=Morceau('sous_terre',100,4,tonique=7,swing=.28,seed=41)
    A_='G3!:.5 r:.5 D4:.5 r:.5 G4!:.5 F#4:.5 D4:1 | Bb3:.5 r:.5 D4:.5 r:.5 Bb3:.5 A3:.5 G3:1 | C4:.5 r:.5 Eb4:.5 r:.5 G4!:.5 F4:.5 Eb4:1 | D4:.5 Eb4:.5 D4:.5 C4:.5 A3:1 F#3:1 | G3!:.5 r:.5 D4:.5 r:.5 G4!:.5 F#4:.5 D4:1 | Bb4:.5 A4:.5 G4:.5 F4:.5 D4:1 G4:1 | Eb4:.5 G4:.5 Bb4:1 A4:.5 F#4:.5 D4:1 | G4:1 r:.5 D4:.5 G3:1 r:1'
    CA='Gm | Gm | Cm | D | Gm | Gm | Eb D | Gm'
    B='G4:1 Bb4:1 Eb5:2 | D5:1.5 C5:.5 Bb4:2 | C5:1 Eb5:1 G5:2 | D5:3 Bb4:1 | C5:1 Eb5:1 Ab5:2 | G5:1.5 F5:.5 Eb5:2 | C5:1 F5:1 A5:2 | F#5:2 D5:2'; CB='Eb | Bb | Cm | Gm | Ab | Eb | F | D7'
    CC='Gm | Gm | Gm | Gm | Cm | Cm | Ab | D7'; C='r:2 D5:.5 r:.5 Bb4:.5 A4:.5 | G4:1 r:3 | r:2 D5:.5 r:.5 F5:.5 D5:.5 | G5:1 r:3 | r:2 G4:.5 r:.5 Eb4:.5 D4:.5 | C4:1 r:3 | Ab4:.5 C5:.5 Eb5:.5 r:.5 Eb5:.5 C5:.5 Ab4:1 | F#4:1 A4:1 D5:1 r:1'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(B,CB,' B'))]
    pic={'anvil':'....x.......x...'}; pas_={'wood':'x...o...x.o.o...','log':'..x...x...x...x.'}
    def mine(t,pr,n,k=1.): M.basse(t,pr,'R . 5 . R . 5 >','cb_pz',v=.7); M.tambour(t,n,pas_,role='petit',v=.75*k,pan={'wood':.35,'log':-.35}); M.tambour(t,n,pic,role='petit',v=.55,g=-4,pan={'anvil':.2}); M.tambour(t,n,{'bds':'x.......x.......'},v=.7*k)
    t=M.section(8); mine(t,CA,8,.8); M.cale(t,A_,'bsn_st',v=.8,pan=.1); M.motif(t,CA,'. 0+1 . 1+2 . 0+1 . 1+2','vla_pz',55,70,3,role='rythme',v=.45,pan=-.25,d=.3)
    t=M.section(8); mine(t,CA,8); M.cale(t,A_,'marim',v=.75,tr=12,pan=.15); M.cale(t,A_,'cl_st',v=.7,tr=12,pan=-.15); M.cale(t,A_,'vc_pz',v=.65,role='mel2'); M.motif(t,CA,'. 0+1+2 . 0+1+2 . 0+1+2 . 0+1+2','hpsi',55,70,3,role='rythme',v=.45,pan=-.3,d=.3); M.tapis(t,CA,'vla',50,66,3,v=.35)
    t=M.section(8); M.cale(t,B,'ocar',v=.6,pan=.1); M.cale(t,B,'vibes',v=.55,role='mel2',pan=-.25); M.motif(t,CB,'0 1 2 3 4 3 2 1','harp',50,66,3,v=.5,pan=-.35,d=1.4); M.motif(t,CB,'. . 5 . . 4 . 3','glock',76,88,3,role='brille',v=.4,pan=.35,d=2); M.tapis(t,CB,'vln',57,74,3,v=.38,pan=-.2); M.tapis(t,CB,'vc',43,58,2,v=.42,pan=.2); M.basse(t,CB,'R - - 5 8 - 5 >','cb_pz',v=.6)
    t=M.section(8); mine(t,CC,8,.9); M.cale(t,C,'cl_st',v=.75,pan=-.25); M.cale(t,'G3:.5 r:.5 G3:.5 Bb3:.5 r:2 | r:.5 D4:.5 Bb3:.5 A3:.5 G3:1 r:1 | G3:.5 r:.5 G3:.5 Bb3:.5 r:2 | r:.5 D4:.5 F4:.5 D4:.5 G3:1 r:1 | C3:.5 r:.5 C3:.5 Eb3:.5 r:2 | r:.5 G3:.5 Eb3:.5 D3:.5 C3:1 r:1 | r:4 | r:4','bsn_st',v=.8,role='mel2',pan=.25); M.motif(t,CC,'. 0+1 . 1+2 . 0+1 . 1+2','vln_pz',62,77,3,role='rythme',v=.45,pan=.3,d=.3); M.tapis(t,CC,'vla_tr',52,67,2,v=.35); M.montee(t+32,v=.5)
    t=M.section(8); mine(t,CA,8); M.cale(t,A_,'hn_st',v=.75,pan=-.2); M.cale(t,A_,'marim',v=.75,tr=12,pan=.2); M.cale(t,A_,'xylo',v=.45,tr=24,role='brille',pan=.3); M.cale(t,A_,'bsn_st',v=.8,role='mel2'); M.cale(t,'r:4 | D5:2 Bb4:2 | r:4 | F#4:2 A4:2 | r:4 | D5:2 F5:2 | Eb5:2 D5:2 | Bb4:3 r:1','vln',v=.55,role='contre',pan=-.3); M.motif(t,CA,'. 0+1+2 . 0+1+2 . 0+1+2 . 0+1+2','hpsi',55,70,3,role='rythme',v=.5,pan=-.3,d=.3); M.tambour(t,8,{'tamb':'....x.......x...'},role='petit',v=.6)
    danger(M,J([CA,CA,CB,CC,CA]),40); return M
def mer():
    M=Morceau('mer',318,6,tonique=5,seed=51)   # croches : 110 noires pointées à la minute
    A_='C5:2 F5:1 A5!:2 G5:1 | F5:2 D5:1 Bb4:3 | C5:2 E5:1 G5!:2 Bb5:1 | A5:3 F5:2 r:1 | D5:2 F5:1 A5!:2 F5:1 | G5:2 F5:1 D5:3 | E5:2 G5:1 C5:2 E5:1 | F5:5 r:1'; CA='F | Bb | C7 | F | Dm | Gm | C | F'
    B='A5:4 F5:2 | E5:4 C5:2 | D5:2 F5:1 Bb5:2 A5:1 | F5:5 C5:1 | Bb4:2 D5:1 G5:2 A5:1 | F5:4 D5:2 | D5:2 F5:1 Bb5:3 | G5:3 E5:3'; CB='Dm | Am | Bb | F | Gm | Dm | Bb | C'
    C='r:3 A5:3 | C6:3 E5:3 | r:3 F5:3 | A5:3 C5:3 | r:3 D5:3 | F5:3 Bb5:3 | A5:3 G5:3 | E5:6'; CC='FM7 | C/E | Dm7 | F/C | Bb | Bb | F/C | C'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(B,CB,' B'),(C,CC,' C'))]
    def gigue(t,pr,n,fort=False):
        M.basse(t,pr,'R! . . 5 . >' if fort else 'R . . 5 . .','cb_pz',v=.72,pas=1.); M.motif(t,pr,'. . 0+1+2 . . 0+1+2' if not fort else '. 0+1+2 0+1+2 . 0+1+2 0+1+2','strum',55,72,3,role='rythme',v=.55,pan=.3,d=.7,pas=1.)
        M.tambour(t,n,{'frame':'X...x.x...x.','bds':'x.....o.....'},v=.7,pas=.5); M.tambour(t,n,{'shk':'x.o.o.x.o.o.','tamb':'......x.....'},role='petit',pas=.5,pan={'shk':-.35,'tamb':.35})
    def vagues(n,t0):
        for i in range(0,n,4): M.frap('ambi','ocean',t0+i*6,.6,-.3 if i%8 else .3,h=0)
    t=M.section(8); gigue(t,CA,8); M.cale(t,A_,'harmo',v=.65,pan=.05); M.tapis(t,CA,'vc',48,64,3,v=.4); vagues(8,t)
    t=M.section(8); gigue(t,CA,8,True); M.cale(t,A_,'rec',v=.7,tr=0,pan=.15,g=-2); M.cale(t,A_,'vln',v=.7,pan=-.2); M.motif(t,CA,'0 1 2 3 2 1','harp',53,69,3,v=.5,pan=-.35,pas=1.,d=2); M.tapis(t,CA,'vla',53,69,3,v=.42); M.cale(t,'A4:6 | F4:3 G4:3 | E4:3 G4:3 | F4:3 A4:3 | F4:6 | G4:3 Bb4:3 | C5:3 Bb4:3 | A4:5 r:1','hn',v=.5,role='contre',pan=-.25)
    t=M.section(8); gigue(t,CB,8); M.cale(t,B,'ob',v=.65,pan=.1); M.cale(t+24,J(B.split('|')[4:]),'harmv',v=.6,pan=-.15,g=-2); M.tapis(t,CB,'vln',57,74,3,v=.42,pan=-.2); M.motif(t,CB,'0 1 2 3 2 1','harp',50,66,3,v=.52,pan=-.35,pas=1.,d=2); M.montee(t+48,v=.5); vagues(8,t)
    t=M.section(8); M.cale(t,C,'vibes',v=.6,pan=-.15); M.cale(t,C,'arec',v=.5,role='mel2',pan=.15); M.motif(t,CC,'0 1 2 3 4 5 4 3 2 3 2 1','harp',50,66,3,v=.5,pan=-.3,pas=.5,d=2.5); M.motif(t,CC,'5 . . 4 . 3','glock',77,89,3,role='brille',v=.35,pan=.35,pas=1.,d=3); M.tapis(t,CC,'vln',60,77,3,v=.38,pan=-.2); M.tapis(t,CC,'vla',48,64,2,v=.4,pan=.2); M.basse(t,CC,'R - - - - -','cb',v=.45,pas=1.); vagues(8,t); M.montee(t+48,v=.7)
    t=M.section(8); gigue(t,CA,8,True); M.cale(t,A_,'vln',v=.82,pan=-.2); M.cale(t,A_,'harmo',v=.7,pan=.2,g=-1); M.cale(t,A_,'fl',v=.55,role='mel2',tr=12,pan=.25); M.cale(t,A_,'hn',v=.6,role='mel2',tr=-12,pan=-.1); M.motif(t,CA,'0 1 2 3 2 1','harp',53,69,3,v=.55,pan=-.35,pas=1.,d=2); M.tapis(t,CA,'vla',53,69,3,v=.48); M.frap('cymb','splash',t,.6)
    t=M.section(8); gigue(t,CB,8,True); M.cale(t,B,'hn',v=.72,pan=-.15); M.cale(t,B,'vln',v=.7,pan=.2); M.cale(t,'r:3 D5:2 E5:1 | C5:3 r:3 | r:3 F5:2 G5:1 | A5:3 r:3 | r:3 D5:2 C5:1 | A4:3 r:3 | r:3 D5:2 F5:1 | E5:3 C5:3','rec',v=.6,tr=12,role='contre',pan=.35); M.motif(t,CB,'0 1 2 3 2 1','harp',50,66,3,v=.52,pan=-.35,pas=1.,d=2); M.tapis(t,CB,'vla',53,69,3,v=.45); M.fill(t+45,3,'tomH tomH tomH tomL tomL tomL')
    t=M.section(8); gigue(t,CA,8,True); M.cale(t,A_,'harmo',v=.75,pan=.05); M.cale(t,A_,'rec',v=.7,pan=.25,g=-2); M.cale(t,A_,'glock',v=.45,tr=12,role='brille',pan=.3); M.motif(t,CA,'0 1 2 3 2 1','harp',53,69,3,v=.55,pan=-.35,pas=1.,d=2); M.tapis(t,CA,'vln',57,74,3,v=.45,pan=-.2); M.tambour(t,8,{'clap':'......x.....'},v=.5,pas=.5)
    danger(M,J([CA,CA,CB,CC,CA,CB,CA]),56); return M
def glace():
    M=Morceau('glace',126,4,tonique=7,seed=61)
    A1='D5!:.5 G5:.5 B5!:1 A5:.5 G5:.5 D5:1 | A5:1.5 F#5:.5 D5:2 | E5:.5 G5:.5 B5:1 G5:.5 E5:.5 B4:1 | F#5:1.5 D5:.5 B4:2 | E5:.5 G5:.5 C6!:1 B5:.5 A5:.5 G5:1 | D5:.5 G5:.5 B5:1 A5:.5 G5:.5 D5:1 | C5:.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1 '
    A_=J([A1,'D5:1 F#5:1 A5:2 ']); A2=J(['|'.join(A1.split('|')[:6]),'C5:.5 E5:.5 A5:1 F#5:1 D5:1 | G5:3 r:1']); CA='G | D | Em | Bm | C | G | Am | D'; CA2='G | D | Em | Bm | C | G | Am D | G'
    B='E5:2 B5:2 | G5:3 E5:1 | D5:1.5 G5:.5 B5:2 | A5:3 F#5:1 | G5:2 B5:1 E6:1 | C6:2 G5:2 | A5:2 C6:1 E6:1 | D#6:2 B5:2'; CB='Em | C | G | D | Em | C | Am | B'
    C='B5:.5 r:.5 G5:.5 r:.5 D5:.5 r:1.5 | r:4 | A5:.5 r:.5 F5:.5 r:.5 C5:.5 r:1.5 | r:4 | B5:.5 r:.5 G5:.5 r:.5 E5:.5 r:1.5 | r:4 | C6:.5 r:.5 A5:.5 r:.5 E5:.5 r:1.5 | F#5:1 A5:1 D6:2'; CC='G | G | F | F | Em | Em | Am | D7'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(A2,CA2,' A2'),(B,CB,' B'))]
    gr={'bells':'x.o.x.o.x.o.x.o.'}
    def patin(t,pr,n,v=.5): M.basse(t,pr,'R . . . 5 . 8 >','cb_pz',v=.62); M.motif(t,pr,'0 1 2 1 3 2 1 2','vln_pz',62,77,3,role='rythme',v=v,pan=.25,d=.4); M.tambour(t,n,gr,role='petit',v=.7,pan={'bells':-.3})
    ar=lambda t,pr,v=.45: M.motif(t,pr,'0 1 2 3 4 5 4 3 5 4 3 2 1 2 3 1','piano',62,77,3,v=v,pan=-.25,d=.5,pas=.25)
    t=M.section(8); patin(t,CA,8,.42); M.cale(t,A_,'glock',v=.55,tr=12,pan=.1); M.cale(t,A_,'piano',v=.6,pan=-.05); M.tapis(t,CA,'vla',55,71,3,v=.35)
    t=M.section(8); patin(t,CA2,8); M.cale(t,A2,'fl',v=.66,pan=.1); M.cale(t,A2,'cl',v=.55,role='mel2',tr=-12,pan=-.2); ar(t,CA2); M.tapis(t,CA2,'vln',57,74,3,v=.4,pan=-.2); M.tambour(t,8,{'bds':'x.......o.......','tamb':'....o.......o...'},role='petit',v=.7)
    t=M.section(8); M.cale(t,B,'vln',v=.72,pan=-.2); M.cale(t,B,'ob',v=.55,g=-3,pan=.15); ar(t,CB,.5); M.tapis(t,CB,'vc',45,62,3,v=.45,pan=.2); M.basse(t,CB,'R - - 5 8 - 5 >','cb_pz',v=.62); M.tambour(t,8,gr,role='petit',v=.6,pan={'bells':-.3}); M.cale(t,'r:4 | r:2 G4:1 C5:1 | r:4 | r:2 A4:1 D5:1 | r:4 | r:2 E4:1 G4:1 | r:4 | F#4:2 A4:2','hn',v=.5,role='contre',pan=.3); M.montee(t+32,v=.45)
    t=M.section(8); M.cale(t,C,'chime',v=.6,pan=.1); M.cale(t,'r:4 | B4:.5 r:.5 G4:.5 r:.5 D4:.5 r:1.5 | r:4 | A4:.5 r:.5 F4:.5 r:.5 C4:.5 r:1.5 | r:4 | B4:.5 r:.5 G4:.5 r:.5 E4:.5 r:1.5 | r:4 | r:4','cl_st',v=.65,role='mel',pan=-.25); M.motif(t,CC,'. 0 . 1 . 2 . 1','vln_pz',64,79,3,role='rythme',v=.45,pan=.3,d=.3); M.tapis(t,CC,'vln_tr',64,81,3,v=.3,pan=-.1); M.basse(t,CC,'R . . . . . . .','cb_pz',v=.6); M.tambour(t,8,{'bells':'o...o...o...o...','tri':'x...............'},role='petit',v=.7); M.gliss(t+32,1.5,'D4','D7',MAJ,v=.45); M.montee(t+32,v=.6)
    t=M.section(8); patin(t,CA2,8,.55); M.cale(t,A2,'vln',v=.82,pan=-.2); M.cale(t,A2,'tpt',v=.5,g=-5,pan=.1); M.cale(t,A2,'glock',v=.5,tr=12,role='brille',pan=.3); M.cale(t,A2,'hn',v=.6,tr=-12,role='mel2'); ar(t,CA2,.5); M.tapis(t,CA2,'vla',52,69,3,v=.48); M.tambour(t,8,{'bds':'x.......x.......','tamb':'....x.......x...'},role='petit',v=.8); M.frap('cymb','splash',t,.6)
    danger(M,J([CA,CA2,CB,CC,CA2]),40); return M
def jungle():
    M=Morceau('jungle',116,4,tonique=0,seed=71)
    A_='G4!:.5 C5:.5 r:.5 E5!:1 D5:.5 C5:.5 r:.5 | G4:.5 C5:.5 r:.5 E5:.5 G5!:1.5 r:.5 | A5!:.5 G5:.5 F5:.5 A5:1 G5:.5 F5:1 | E5:1 C5:.5 D5:.5 E5:1.5 r:.5 | D5!:.5 F5:.5 r:.5 Bb5!:1 A5:.5 F5:1 | A5:.5 F5:.5 r:.5 C5:1 D5:.5 F5:1 | G5:.5 F5:.5 D5:.5 B4:1 D5:.5 G5:1 | E5:.5 D5:.5 C5:2 r:1'; CA='C | C | F | C | Bb | F | G | C'
    B='E5:1.5 C5:.5 A4:1 E5:1 | F5:1.5 E5:.5 C5:2 | G5:1.5 E5:.5 C5:1 E5:1 | D5:3 B4:1 | C5:1.5 E5:.5 A5:2 | A5:.5 F5:1 C5:.5 A4:2 | D5:.5 F5:.5 A5:1 F5:.5 D5:1.5 | G5:3 r:1'; CB='Am | F | C | G | Am | F | Dm | G'
    CC='C | C | Bb | Bb | C | C | Bb | G'; C='C5:.5 C5:.5 r:.5 G4:.5 r:2 | r:2 C5:.5 D5:.5 E5:.5 G5:.5 | F5:.5 F5:.5 r:.5 D5:.5 r:2 | r:2 Bb4:.5 C5:.5 D5:.5 F5:.5 | C5:.5 C5:.5 r:.5 G4:.5 r:2 | r:2 C5:.5 D5:.5 E5:.5 G5:.5 | Bb5:.5 A5:.5 F5:.5 D5:.5 F5:1 r:1 | B4:.5 D5:.5 G5:1 r:2'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(B,CB,' B'))]
    g={'conga':'x..x..x...x.x...','congal':'....x......x..x.','bongo':'..x..xx...x..x.x','log':'x.......x..x....'}; pl={'shk':'xoxoxoxoxoxoxoxo','claves':'x..x..x...x.x...'}
    def danse(t,pr,n,k=1.): M.basse(t,pr,'R! . . 5 . R . .','cb_pz',v=.75); M.tambour(t,n,g,v=.75*k,pan={'conga':-.2,'congal':-.3,'bongo':.35,'log':.1}); M.tambour(t,n,pl,role='petit',v=.65*k,pan={'shk':.4,'claves':-.4})
    ma=lambda t,pr,v=.55: (M.motif(t,pr,'0! 2 1 2 0! 2 1 2 0! 2 1 2 0! 2 3 2','marim',55,70,3,role='rythme',v=v,pan=.3,pas=.25,d=.4), M.motif(t,pr,'0! . . 1 . . 2 . . . 1 . 2 . . .','balaf',62,77,3,role='arp',v=v+.1,pan=-.3,pas=.25,d=.5))
    t=M.section(4); danse(t,'C | C | C | C',4,.85); ma(t,'C | C | C | C',.5)
    t=M.section(8); danse(t,CA,8); ma(t,CA); M.cale(t,A_,'ocar',v=.65,pan=.05); M.cale(t,A_,'kalim',v=.5,role='mel2',pan=-.2)
    t=M.section(8); danse(t,CA,8); ma(t,CA); M.cale(t,A_,'rec',v=.65,tr=12,pan=.15,g=-3); M.cale(t,A_,'cl_st',v=.75,pan=-.1); M.tapis(t,CA,'vla',55,71,3,v=.42); M.motif(t,CA,'0+1+2! . . 0+1+2 . . 0+1+2 .','strum',57,74,3,role='contre',v=.6,pan=.35,d=.5)
    t=M.section(8); danse(t,CB,8,.8); M.cale(t,B,'vln',v=.7,pan=-.2); M.cale(t,B,'fl',v=.6,pan=.15,g=-3); M.tapis(t,CB,'vc',48,64,3,v=.45,pan=.15); ma(t,CB,.48); M.cale(t,'r:4 | r:2 A4:1 C5:1 | r:4 | r:2 G4:1 B4:1 | r:4 | r:2 F4:1 A4:1 | r:4 | B4:2 D5:2','hn',v=.5,role='contre',pan=-.3); M.montee(t+32,v=.5); M.fill(t+30,2,'bongo bongo conga conga bongo conga congal congal')
    t=M.section(8); danse(t,CC,8,1.1); M.tambour(t,8,{'taiko':'X.....x...x.....','clap':'....x.......x...'},v=.7); M.cale(t,C,'marim',v=.8,pan=.15); M.cale(t,C,'ocar',v=.6,pan=-.15); M.cale(t,'r:2 E5:.5 r:.5 G5:.5 r:.5 | G5:.5 r:3.5 | r:2 D5:.5 r:.5 F5:.5 r:.5 | F5:.5 r:3.5 | r:2 E5:.5 r:.5 G5:.5 r:.5 | G5:.5 r:3.5 | r:4 | r:2 G5:.5 F5:.5 D5:.5 B4:.5','rec',v=.6,role='mel2',tr=12,pan=.35); M.motif(t,CC,'0! 2 1 2 0! 2 1 2','balaf',60,75,3,role='rythme',v=.55,pan=-.3,pas=.25,d=.4)
    t=M.section(8); danse(t,CA,8,1.05); ma(t,CA,.6); M.cale(t,A_,'vln',v=.8,pan=-.2); M.cale(t,A_,'ocar',v=.65,pan=.1); M.cale(t,A_,'tpt_st',v=.6,role='mel2',pan=.25); M.tapis(t,CA,'vla',55,71,3,v=.48); M.motif(t,CA,'0+1+2! . . 0+1+2 . . 0+1+2 .','strum',57,74,3,role='contre',v=.65,pan=.35,d=.5); M.frap('cymb','splash',t,.6)
    danger(M,J(['C | C | C | C',CA,CA,CB,CC,CA]),44,grille={'taiko':'X..x..x.X..x..x.','tomL':'....x..x....x.xx','tomH':'..x..x....x..x..','kick':'X.....x.X.......'}); return M
def chateau():
    M=Morceau('chateau',150,3,tonique=2,seed=81)
    A_='D5!:1 A4:1 D5:1 | F5:2 E5:1 | D5:1 Bb4:1 G4:1 | A4:2 C#5:1 | D5!:1 F5:1 A5:1 | Bb5:2 F5:1 | G5:1 Eb5:1 Bb4:1 | A4:3 | D5!:1 A4:1 D5:1 | F5:2 A5:1 | G5:1 Bb5:1 G5:1 | E5:2 C5:1 | F5:1 A5:1 F5:1 | D5:2 Bb4:1 | C#5:1 E5:1 C#5:1 | D5:2 r:1'; CA='Dm | Dm | Gm | A | Dm | Bb | Eb | A7 | Dm | Dm | Gm | C | F | Bb | A7 | Dm'
    B='F5:2 D5:1 | C5:2 A4:1 | Bb4:1 D5:1 G5:1 | F5:3 | G5:2 Eb5:1 | D5:2 F5:1 | E5:1 G5:1 Bb5:1 | A5:3 | D5:1 F5:1 Bb5:1 | A5:2 F5:1 | G5:1 D5:1 Bb4:1 | A4:3 | Bb4:1 D5:1 G5:1 | F5:1 D5:1 A4:1 | E5:2 C#5:1 | A4:3'; CB='Bb | F | Gm | Dm | Eb | Bb | C7 | F | Bb | F | Gm | Dm | Gm | Dm | A | A7'
    CC='Dm | C#dim7 | Dm | C#dim7 | Gm | F#dim7 | Gm | A7 | Dm | C#dim7 | Dm | C#dim7 | Eb | Eb | A7 | A7'; C='A5:2 r:1 | Bb5:1 G5:1 E5:1 | A5:2 r:1 | r:3 | D6:2 r:1 | C6:1 A5:1 F#5:1 | Bb5:2 r:1 | r:3 | F5:2 r:1 | G5:1 E5:1 C#5:1 | D5:2 r:1 | r:3 | Eb5:1 G5:1 Bb5:1 | Bb5:1 G5:1 Eb5:1 | C#5:1 E5:1 G5:1 | A5:2 r:1'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(B,CB,' B'),(C,CC,' C'))]
    def valse(t,pr,n,ins2='vla_pz'): M.basse(t,pr,'R . . . . .','cb_pz',v=.7,d=1); M.motif(t,pr,'. . 0+1+2 . 0+1+2 .',ins2,55,71,3,role='rythme',v=.5,pan=.25,d=.35); M.tambour(t,n,{'wood':'....o...o...'},role='petit',v=.6,pan={'wood':.4})
    t=M.section(16); valse(t,CA,16); M.cale(t,A_,'hpsi',v=.7,pan=-.05); M.cale(t,A_,'glock',v=.45,tr=12,role='brille',pan=.3); M.tapis(t,CA,'vla_tr',52,68,2,v=.3)
    t=M.section(16); valse(t,CA,16,'hpsi'); M.cale(t,A_,'cl',v=.7,pan=.1); M.cale(t,A_,'vln_pz',v=.65,pan=-.2); M.cale(t,'D3:2 r:1 | r:1 A3:1 F3:1 | G3:2 r:1 | r:1 E3:1 C#3:1 | D3:2 r:1 | r:1 D3:1 F3:1 | Eb3:2 r:1 | E3:1 C#3:1 A2:1 | D3:2 r:1 | r:1 A3:1 F3:1 | G3:2 r:1 | r:1 G3:1 E3:1 | F3:2 r:1 | D3:1 F3:1 Bb3:1 | A3:1 G3:1 E3:1 | D3:2 r:1','bsn_st',v=.75,role='contre',pan=.3,g=0); M.tapis(t,CA,'vln',57,74,3,v=.38,pan=-.2); M.tambour(t,16,{'bds':'x...........','tamb':'....o...o...'},role='petit',v=.65)
    t=M.section(16); valse(t,CB,16); M.cale(t,B,'vln',v=.72,pan=-.2); M.cale(t,B,'organq',v=.5,role='mel2',pan=.1); M.tapis(t,CB,'vc',48,64,3,v=.45,pan=.2); M.motif(t,CB,'0 1 2 3 2 1','hpsi',55,71,3,v=.5,pan=-.3,d=.6); M.montee(t+48,v=.55)
    t=M.section(16); M.cale(t,C,'chime',v=.6,pan=.1); M.cale(t,C,'cl_st',v=.65,role='mel2',tr=-12,pan=-.25); M.tapis(t,CC,'vln_tr',60,77,3,v=.38,pan=-.15); M.tapis(t,CC,'organq',45,62,3,v=.4,role='contre',pan=.1); M.basse(t,CC,'R . . . 5 .','cb_pz',v=.65,d=.8); M.motif(t,CC,'2 1 0 1 2 1 0 1 2 1 0 1','vla_sp',55,71,3,role='rythme',v=.4,pan=.3,pas=.25,d=.2); M.frap('ambi','gong',t,.6); M.montee(t+48,v=.7); M.gliss(t+48,1.5,'D4','A6',(0,2,3,5,7,8,11),v=.5)
    t=M.section(16); valse(t,CA,16); M.cale(t,A_,'vln',v=.85,pan=-.2); M.cale(t,A_,'hpsi',v=.75,pan=.1,g=-2); M.cale(t,A_,'hn',v=.65,role='mel2',tr=-12); M.cale(t,A_,'xylo',v=.5,tr=12,role='brille',pan=.3); M.tapis(t,CA,'organ',48,65,3,v=.4,pan=.1); M.tapis(t,CA,'vla',52,69,2,v=.45,pan=.25); M.tambour(t,16,{'bds':'x...........','tamb':'....x...x...'},role='petit',v=.8); M.frap('cymb','crash',t,.5)
    danger(M,J([CA,CA,CB,CC,CA]),80); return M
def bonbons():
    M=Morceau('bonbons',138,4,tonique=5,seed=91)
    A_='C5!:.5 F5:.5 A5!:.5 F5:.5 C6!:1 A5:1 | F5:.5 A5:.5 G5:.5 F5:.5 C5:1 r:1 | E5:.5 G5:.5 Bb5:.5 G5:.5 C6!:1 Bb5:1 | A5:.5 G5:.5 F5:.5 G5:.5 A5:1 r:1 | C5!:.5 F5:.5 A5!:.5 F5:.5 C6!:1 A5:1 | D5:.5 F5:.5 Bb5:.5 F5:.5 D6!:1 Bb5:1 | C6:.5 Bb5:.5 G5:.5 E5:.5 C5:1 E5:1 | F5:1 A5:.5 G5:.5 F5:1 r:1'; CA='F | F | C7 | F | F | Bb | C7 | F'
    B='A5:1.5 F5:.5 D5:1 F5:1 | E5:1.5 C#5:.5 A4:2 | D5:.5 E5:.5 F5:1 A5:1 D6:1 | D6:1 Bb5:1 F5:2 | G5:1.5 Bb5:.5 D6:1 Bb5:1 | A5:1.5 F5:.5 C5:2 | B4:.5 D5:.5 G5:1 F5:.5 D5:.5 B4:1 | C5:1 E5:1 G5:1 r:1'; CB='Dm | A | Dm | Bb | Gm | F | G7 | C7'
    CC='F | D7 | Gm | C7 | F | D7 | G7 | C7'; C='r:1 A5:.5 A5:.5 C6:1 A5:1 | r:1 F#5:.5 F#5:.5 A5:1 D6:1 | r:1 Bb5:.5 Bb5:.5 D6:1 Bb5:1 | r:1 G5:.5 G5:.5 Bb5:1 E5:1 | r:1 A5:.5 A5:.5 C6:1 A5:1 | r:1 F#5:.5 F#5:.5 A5:1 C6:1 | B5:.5 A5:.5 G5:.5 F5:.5 D5:1 G5:1 | C5:.5 D5:.5 E5:.5 F5:.5 G5:.5 A5:.5 Bb5:1'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(B,CB,' B'),(C,CC,' C'))]
    def polka(t,pr,n,tuba=True,k=1.):
        M.basse(t,pr,'R . 5 . R . 5 .',('tuba_st' if tuba else 'cb_pz'),v=.72,d=.6); M.basse(t,pr,'R . 5 . R . 5 .','cb_pz',v=.6,g=-3)
        M.motif(t,pr,'. 0+1+2 . 0+1+2 . 0+1+2 . 0+1+2','strum',57,74,3,role='rythme',v=.55*k,pan=.3,d=.35); M.motif(t,pr,'. 0+1+2 . 0+1+2 . 0+1+2 . 0+1+2','vln_pz',62,77,3,role='rythme',v=.5*k,pan=-.3,d=.3)
        M.tambour(t,n,{'bds':'x...o...x...o...','wood':'..x...x...x...xx'},role='petit',v=.7*k,pan={'wood':.35}); M.tambour(t,n,{'sng':'....o.......o.oo'},v=.55*k)
    t=M.section(8); polka(t,CA,8,True,.85); M.cale(t,A_,'xylo',v=.65,pan=.05); M.cale(t,A_,'cl_st',v=.6,role='mel2',pan=-.2)
    t=M.section(8); polka(t,CA,8); M.cale(t,A_,'picc',v=.6,tr=12,role='mel2',pan=.25); M.cale(t,A_,'fl_st',v=.7,pan=.1); M.cale(t,A_,'vln_pz',v=.75,pan=-.15); M.cale(t,'A4:2 C5:2 | A4:3 r:1 | G4:2 Bb4:2 | C5:3 r:1 | A4:2 C5:2 | Bb4:2 D5:2 | E5:2 Bb4:2 | A4:3 r:1','cl',v=.5,role='contre',pan=-.3); M.tambour(t,8,{'tamb':'....x.......x...'},role='petit',v=.6)
    t=M.section(8); polka(t,CB,8,False,.9); M.cale(t,B,'vln',v=.72,pan=-.2); M.cale(t,B,'ob',v=.6,g=-2,pan=.15); M.tapis(t,CB,'vla',55,71,3,v=.42); M.motif(t,CB,'0 1 2 3 4 3 2 1','harp',53,69,3,v=.5,pan=-.35,d=1.); M.montee(t+32,v=.45)
    t=M.section(8); polka(t,CC,8); M.cale(t,C,'xylo',v=.65,pan=.2); M.cale(t,C,'tpt_mu',v=.6,pan=-.1,g=-2); M.cale(t,'F4:.5 r:.5 r:3 | F#4:.5 r:3.5 | G4:.5 r:3.5 | E4:.5 r:3.5 | F4:.5 r:3.5 | F#4:.5 r:3.5 | r:4 | r:4','bsn_st',v=.8,role='contre'); M.tambour(t,8,{'clap':'....x.......x.x.'},v=.6); M.motif(t,CC,'0 . . 1 . . 2 .','glock',77,89,3,role='brille',v=.4,pan=.35,d=1.); M.fill(t+30,2,'tomH . tomH . tomL . tomL tomL')
    t=M.section(8); polka(t,CA,8,True,1.1); M.cale(t,A_,'vln',v=.8,pan=-.2); M.cale(t,A_,'xylo',v=.65,pan=.2,g=-2); M.cale(t,A_,'tpt_st',v=.65,role='mel2',pan=.1); M.cale(t,A_,'picc',v=.55,tr=12,role='brille',pan=.3,g=2); M.cale(t,'A4:2 C5:2 | A4:3 r:1 | G4:2 Bb4:2 | C5:3 r:1 | A4:2 C5:2 | Bb4:2 D5:2 | E5:2 Bb4:2 | A4:3 r:1','hn',v=.55,role='contre',pan=-.3); M.tapis(t,CA,'vla',55,71,3,v=.42); M.tambour(t,8,{'tamb':'....x.......x...','clap':'....o.......o...'},role='petit',v=.7); M.frap('cymb','crash',t,.5)
    danger(M,J([CA,CA,CB,CC,CA]),40); return M
def ville():
    M=Morceau('ville',118,4,tonique=0,swing=.30,seed=101)
    A_='C4!:.5 Eb4:.5 G4:.5 Bb4!:1 G4:.5 F4:.5 Eb4:.5 | C4:1 r:.5 G3:.5 C4:1 r:1 | F4!:.5 Ab4:.5 C5:.5 Eb5!:1 C5:.5 Ab4:.5 F4:.5 | G4:1 r:.5 Eb4:.5 C4:1 r:1 | Ab4!:.5 C5:.5 Eb5:.5 Gb5!:1 Eb5:.5 C5:.5 Ab4:.5 | B4:.5 D5:.5 F5:.5 D5:1 B4:.5 G4:1 | C5:.5 Bb4:.5 G4:.5 Eb4:1 F4:.5 F#4:.5 G4:.5 | C4:1 r:3'; CA='Cm7 | Cm7 | Fm7 | Cm7 | Ab7 | G7 | Cm7 | Cm7'
    B='C5:1.5 Ab4:.5 F4:1 C5:1 | D5:1.5 Bb4:.5 F4:2 | Bb4:1 G4:.5 Bb4:.5 Eb5:2 | C5:1.5 Bb4:.5 Ab4:1 G4:1 | F4:.5 Ab4:.5 C5:1 D5:1 Ab4:1 | G4:.5 B4:.5 D5:1 F5:2 | Eb5:1.5 D5:.5 C5:2 | Bb4:1 G4:1 E4:2'; CB='Fm7 | Bb7 | EbM7 | AbM7 | Dm7b5 | G7 | Cm7 | C7'
    CC='Cm7 | F7 | Cm7 | F7 | Ab7 | Ab7 | Dm7b5 | G7'; C='r:1 G4:.5 Bb4:.5 C5:.5 Bb4:.5 G4:.5 F#4:.5 | F4:1 r:.5 Eb4:.5 F4:.5 A4:.5 C5:1 | r:1 Eb5:.5 D5:.5 C5:.5 Bb4:.5 G4:1 | A4:.5 C5:.5 Eb5:1 D5:.5 C5:.5 A4:1 | Gb4:.5 Ab4:.5 C5:.5 Eb5:.5 r:.5 Gb5:.5 Eb5:.5 C5:.5 | Ab4:2 r:2 | F4:.5 Ab4:.5 C5:.5 D5:.5 F5:1 D5:1 | B4:.5 D5:.5 F5:.5 Ab5:.5 G5:1 r:1'
    [M.verifie(0,*x) for x in ((A_,CA,' A'),(B,CB,' B'))]
    def swing(t,pr,n,k=1.,frappe=True):
        P_=prog(pr,4)[0]   # contrebasse qui marche : une note par temps
        for i,(tt,dd,c) in enumerate(P_):
            b,pcs,r=chord(c); lo=31+((b-31)%12); nx=31+((chord(P_[(i+1)%len(P_)][2])[0]-31)%12); f=lambda j: lo+((pcs[j]-r)%12); W=[lo,f(1),f(2),nx+1 if nx<lo+6 else nx-1] if i%2==0 else [lo,f(2),f(3) if len(pcs)>3 else lo+12,nx-1 if nx>29 else nx+1]
            for q in range(4): M.note('basse','cb_pz',t+tt+q,W[q],.95,.72 if q%2==0 else .66)
        M.tambour(t,n,{'hat':'x...x.x.x...x.x.','cabasa':'....o.......o...'},role='petit',v=.75*k,pan={'hat':.3,'cabasa':-.3}); M.tambour(t,n,{'bds':'x.........x.....','sng':'....o.......o..o'},v=.6*k)
        if frappe: M.motif(t,pr,'. . . 0+1+2 . . 0+1+2 .' ,'piano',55,72,4,role='rythme',v=.5*k,pan=-.3,d=.3)
        M.frap
    t=M.section(8); swing(t,CA,8,.85); M.cale(t,A_,'vc_pz',v=.7,pan=.1); M.cale(t,A_,'sax',v=.65,pan=-.1); M.motif(t,CA,'. . . . . . . 0+2','vibes',62,79,4,role='arp',v=.5,pan=.3,d=1.5)
    t=M.section(8); swing(t,CA,8); M.cale(t,A_,'tpt_mu',v=.7,tr=12,pan=.15); M.cale(t,A_,'sax',v=.7,pan=-.15); M.motif(t,CA,'. . . 0+1+2! . . . 0+1+2','tbn_st',46,62,3,role='contre',v=.7,pan=.3,d=.35); M.tapis(t,CA,'vln',58,75,3,v=.35,pan=-.2)
    t=M.section(8); swing(t,CB,8,.9); M.cale(t,B,'saxv',v=.72,pan=-.05); M.tapis(t,CB,'vln',58,75,4,v=.42,pan=-.1); M.tapis(t,CB,'vla',50,66,2,v=.4,pan=.25); M.motif(t,CB,'0 1 2 3 4 3 2 1','vibes',58,74,4,v=.48,pan=.3,d=1.3); M.montee(t+32,v=.45)
    t=M.section(8); swing(t,CC,8); M.cale(t,C,'tpt_mu',v=.7,tr=0,pan=.15); M.cale(t,C,'cl',v=.55,role='mel2',tr=12,pan=-.25); M.motif(t,CC,'0+1+2! . . 0+1+2 . . . .','tpt_st',62,79,3,role='contre',v=.6,pan=.25,d=.3); M.motif(t,CC,'0+1! . . 0+1 . . . .','tbn_st',46,62,3,role='contre',v=.7,pan=.35,d=.3); M.tambour(t,8,{'clap':'....x.......x...'},v=.5); M.fill(t+30,2,'tomH . tomH tomH tomL . tomL tomL')
    t=M.section(8); swing(t,CA,8,1.1); M.cale(t,A_,'sax',v=.8,pan=-.15); M.cale(t,A_,'tpt',v=.75,tr=12,pan=.15,g=-1); M.cale(t,A_,'tbn',v=.7,role='mel2',pan=.05); M.tapis(t,CA,'vln',60,77,3,v=.48,pan=-.2); M.motif(t,CA,'. . . 0+1+2! . . . 0+1+2','hn_st',50,67,3,role='contre',v=.7,pan=-.3,d=.35); M.tambour(t,8,{'tamb':'....x.......x...'},role='petit',v=.7); M.frap('cymb','crash',t,.5)
    danger(M,J([CA,CA,CB,CC,CA]),40); return M
T=dict(volcans=volcans,espace=espace,sous_terre=sous_terre,mer=mer,glace=glace,jungle=jungle,chateau=chateau,bonbons=bonbons,ville=ville)
if __name__=='__main__':
    for n in sys.argv[1:]: T[n]().rendre()
