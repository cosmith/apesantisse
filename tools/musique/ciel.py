# Le Ciel. Ré majeur, 112 à la minute : le thème du jeu, trois sauts chacun plus haut que le précédent.
from moteur import *
A1='D4!:.5 A4:.5 D5!:1 C#5:.5 B4:.5 A4:1 | B4!:.5 D5:.5 G5!:1 F#5:.5 E5:.5 D5:1 | D5!:.5 F#5:.5 A5!:1 G5:.5 F#5:.5 E5:1 | C#5:.5 D5:.5 E5!:2 A4:1'
A2='D4!:.5 A4:.5 D5!:1 C#5:.5 B4:.5 A4:1 | B4!:.5 D5:.5 G5!:1 F#5:.5 E5:.5 D5:1 | D5!:.5 F#5:.5 B5!:1 A5:.5 G5:.5 F#5:1 | E5:1 C#5:1 D5:2'
CA1='D | G | D/F# Em | A'; CA2='D | G | Bm Em | A7 D'
B='F#5:1.5 E5:.5 D5:1 F#5:1 | B4:3 D5:1 | A5:1.5 G5:.5 F#5:1 D5:1 | E5:3 C#5:1 | D5:1.5 E5:.5 F#5:1 B5:1 | B5:1 A5:.5 G5:1.5 D5:1 | G5:1 F#5:.5 E5:1.5 B4:1 | C#5:1 D5:1 E5:2'
CB='Bm | G | D | A | Bm | G | Em | A'
CC='G | A/G | F#m7 | Bm7 | G | A | C | Asus4 A'
C='r:2 D5:.5 G5:.5 B5:1 | C#6:2 A5:2 | E5:1 A5:1 C#6:2 | B5:3 F#5:1 | D5:1 G5:1 B5:2 | C#6:1.5 B5:.5 A5:2 | G5:1.5 E5:.5 C5:1 G5:1 | A5:4'
def ciel():
    M=Morceau('ciel',112,4,tonique=2,seed=11)
    pz='R . 5 . 8 . 5 .'
    def leger(t,pr,n):   # contrebasse et altos pincés, deux pieds qui sautillent
        M.basse(t,pr,'R . . . 5 . . >','cb_pz',v=.62); M.motif(t,pr,'. 0+1 . 1+2 . 0+1 . 1+2','vla_pz',55,71,3,role='rythme',v=.45,pan=.25,d=.4)
        M.tambour(t,n,{'shk':'o.x.o.x.o.x.o.x.'},role='petit',pan={'shk':.3})
    def vif(t,pr,n):
        M.basse(t,pr,'R! . 8 . 5 . 8 >','cb_pz',v=.75); M.basse(t,pr,'R! . 8 . 5 . 8 >','vc_pz',v=.6,lo=43,g=-3); M.motif(t,pr,'. 0+1+2 . 0+1+2 . 0+1+2 . 0+1+2','vla_pz',55,72,3,role='rythme',v=.55,pan=.25,d=.4)
        M.tambour(t,n,{'bds':'x.....o.x.......','tamb':'....x.......x...','shk':'x.o.x.o.x.o.x.o.','clap':'............o...'},v=.7,pan={'tamb':-.3,'shk':.35})
    for q in (A1+'|'+A2,): M.verifie(0,q,CA1+'|'+CA2,' A')
    M.verifie(0,B,CB,' B'); M.verifie(0,C,CC,' C')
    # A : flûte et boîte à musique
    t=M.section(8); pr=CA1+'|'+CA2
    M.melo(t,A1+'|'+A2,'fl',v=.62,pan=.08); M.melo(t,A1+'|'+A2,'glock',role='brille',v=.4,tr=24,pan=-.3); leger(t,pr,8)
    M.motif(t,pr,'0 1 2 3 4 3 2 1','harp',50,66,3,role='arp',v=.42,pan=-.35,d=1.5); M.tapis(t+16,CA2,'vla',v=.38)
    # A' : les violons prennent le thème, les cors chantent dessous
    t=M.section(8); M.melo(t,A1+'|'+A2,'vln',v=.66,pan=-.2); M.melo(t,A1+'|'+A2,'ob',v=.5,pan=.15,g=-4); vif(t,pr,8)
    M.melo(t,'F#4:3 E4:1 | D4:2 B3:2 | F#4:2 G4:2 | E4:3 C#4:1 | F#4:3 A4:1 | G4:2 B4:2 | D4:2 G4:2 | E4:1 G4:1 F#4:2','hn',role='contre',v=.5,pan=-.3); M.tapis(t,pr,'vla',v=.45); M.motif(t,pr,'0 1 2 1 3 2 1 2','harp',50,66,3,v=.5,pan=-.35,d=1.2)
    M.frap('cymb','splash',t,.5,.2)
    # B : grande phrase chantée, le violoncelle répond
    t=M.section(8); M.melo(t,B,'ob',v=.66,pan=.12); M.melo(t+16,'|'.join(B.split('|')[4:]),'vln',v=.62,pan=-.2,g=-1)
    M.tapis(t,CB,'vln',57,74,3,v=.42,pan=-.2); M.tapis(t,CB,'vc',45,60,2,v=.45,pan=.2); M.basse(t,CB,'R - - 5 8 - 5 >','cb_pz',v=.65)
    M.motif(t,CB,'0 2 1 2 3 2 1 2','harp',52,68,3,v=.5,pan=-.35,d=1.4); M.melo(t,'r:4 | r:2 G4:1 B4:1 | r:4 | r:1 A4:1 C#5:1 E5:1 | r:4 | r:2 B4:1 D5:1 | r:4 | r:4','cl',role='contre',v=.5,pan=.35)
    M.tambour(t,8,{'tamb':'....o.......o...','shk':'o.o.o.o.o.o.o.o.'},role='petit',pan={'tamb':-.3}); M.montee(t+32,v=.55); M.gliss(t+32,1.,'D4','D6',MAJ)
    # C : on plane ; plus de basse, vibraphone et carillon
    t=M.section(8); M.melo(t,C,'arec',v=.6,pan=.1); M.melo(t,C,'vibes',role='brille',v=.5,pan=-.25); M.tapis(t,CC,'vln',60,77,3,v=.40,pan=-.15); M.tapis(t,CC,'vla',50,64,2,v=.40,pan=.2)
    M.motif(t,CC,'0 1 2 3 4 5 4 3 2 3 1 2 0 1 2 1','harp',50,66,3,v=.46,pan=-.3,d=1.6,pas=.25); M.motif(t,CC,'5 . . 4 . . 3 .','glock',74,86,3,role='brille',v=.35,pan=.35,d=2)
    M.basse(t+16,'G | A | C | A','R - - - 5 - - -','cb',v=.5); M.tambour(t+16,3,{'shk':'o.x.o.x.o.x.o.x.'},role='petit'); M.montee(t+32,v=.75); M.fill(t+30,2,'tomH . tomH tomH tomL . tomL tomL',v0=.35,v1=.8)
    # A'' : tout l'orchestre
    t=M.section(8); M.melo(t,A1+'|'+A2,'vln',v=.8,pan=-.2); M.melo(t,A1+'|'+A2,'tpt',v=.5,pan=.1,g=-5); M.melo(t,A1+'|'+A2,'fl',v=.6,tr=12,pan=.2,role='mel2',g=-3); M.melo(t,A1+'|'+A2,'hn',v=.62,tr=-12,role='mel2',pan=-.1); M.melo(t,A1+'|'+A2,'glock',role='brille',v=.5,tr=24,pan=.3); vif(t,pr,8)
    M.tapis(t,pr,'vla',v=.5); M.motif(t,pr,'0 1 2 3 4 3 2 1','harp',50,66,3,v=.55,pan=-.35,d=1.2); M.tapis(t,pr,'tbn',45,60,2,v=.35,pan=.25,g=-3); M.frap('cymb','crash',t,.55,-.2); M.frap('cymb','splash',t+16,.5,.2)
    # la piste du danger : cordes piquées, tambours, cuivres courts, sur les mêmes accords
    al='|'.join([pr,pr,CB,CC,pr]); N=40
    M.motif(0,al,'0! 0 1 0 2! 0 1 0','vln_sp',57,72,3,role='f_spic',v=.7,pan=-.25,pas=.5,d=.3); M.motif(0,al,'0! 0 0 0 1! 0 0 0 2! 0 0 0 1! 0 0 0','vla_sp',50,62,3,role='f_spic',v=.6,pan=.25,pas=.25,d=.2)
    M.basse(0,al,'R! R . R R . R >','cb_sp',role='f_basse',v=.8); M.basse(0,al,'R! R . R R . R >','vc_sp',role='f_basse',v=.75,lo=43)
    M.tambour(0,N,{'taiko':'X..x..x.X..x..x.','tomL':'..........x...x.','sn':'....X..o....X.oo','kick':'X.....x.X.......'},role='f_tamb',v=.85,pan={'tomL':.3}); M.tambour(0,N,{'tamb':'x.x.X.x.x.x.X.x.'},role='f_petit',pan={'tamb':.35})
    M.motif(0,al,'0+1+2! . . 0+1+2 . . 0+1+2 .','hn_st',53,69,3,role='f_cuiv',v=.75,pan=-.25,d=.4); M.motif(0,al,'0! . . 0 . . 0 .','tbn_st',41,53,2,role='f_cuiv',v=.8,pan=.25,d=.4)
    for i in range(0,N,8): M.frap('f_cymb','crash',i*4,.6,.2)
    return M
if __name__=='__main__': ciel().rendre()
