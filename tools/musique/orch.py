from samp import *
V=['_v1','_v2','_v3','_v4','_v5']; P=VC+'Membranophones/Struck Membranophones/'; I=VC+'Idiophones/Struck Idiophones/'; A=VC+'Aerophones/Edge-blown Aerophones/'
DEF={
 'vln':   lambda: Inst(VS+'Strings/Violin Section/susVib',vel=V[:3],rel=.16,lag=.05),
 'vln_sp':lambda: Inst(VS+'Strings/Violin Section/Spic',vel=V[:3],rel=.06),
 'vln_pz':lambda: Inst(VS+'Strings/Violin Section/Pizz',vel=V[:3],rel=.2),
 'vln_tr':lambda: Inst(VS+'Strings/Violin Section/Trem',vel=V[:3],rel=.16,lag=.03),
 'vla':   lambda: Inst(VS+'Strings/Viola Section/susvib',vel=V[:3],rel=.16,lag=.05),
 'vla_sp':lambda: Inst(VS+'Strings/Viola Section/spic',vel=V[:3],rel=.06),
 'vla_pz':lambda: Inst(VS+'Strings/Viola Section/pizz',vel=V[:3],rel=.2),
 'vla_tr':lambda: Inst(VS+'Strings/Viola Section/trem',vel=V[:3],rel=.16,lag=.03),
 'vc':    lambda: Inst(VS+'Strings/Cello Section/susvib',vel=V[:3],rel=.18,lag=.05),
 'vc_sp': lambda: Inst(VS+'Strings/Cello Section/spic',vel=V[:3],rel=.07),
 'vc_pz': lambda: Inst(VS+'Strings/Cello Section/pizzT',vel=V[:3],rel=.25),
 'vc_tr': lambda: Inst(VS+'Strings/Cello Section/trem',vel=V[:3],rel=.16,lag=.03),
 'cb':    lambda: Inst(VS+'Strings/Solo Contrabass/SusVib',vel=V[:3],rel=.18,lag=.05),
 'cb_pz': lambda: Inst(VS+'Strings/Solo Contrabass/Pizz',vel=V[:3],rel=.3),
 'cb_sp': lambda: Inst(VS+'Strings/Solo Contrabass/Spic',vel=V[:3],rel=.1),
 'cb_tr': lambda: Inst(VS+'Strings/Solo Contrabass/Trem',vel=V[:3],rel=.16),
 'tpt':   lambda: Inst(VS+'Brass/Trumpet/susvib',vel=V[:3],rel=.09,lag=.02),
 'tpt_st':lambda: Inst(VS+'Brass/Trumpet/stac',vel=V[:3],rel=.06),
 'tpt_mu':lambda: Inst(VS+'Brass/Trumpet/straightM-sus',vel=V[:3],rel=.06),
 'hn':    lambda: Inst(VS+'Brass/F Horn/sus',vel=V[:3],rel=.12,lag=.03),
 'hn_st': lambda: Inst(VS+'Brass/F Horn/stac',vel=V[:3],rel=.08),
 'tbn':   lambda: Inst(VS+'Brass/Tenor Trombone/sus',vel=V[:3],rel=.1,lag=.02),
 'tbn_st':lambda: Inst(VS+'Brass/Tenor Trombone/stac',vel=V[:3],rel=.07),
 'tuba':  lambda: Inst(VS+'Brass/Tuba/sus',vel=V[:3],rel=.12,lag=.02),
 'tuba_st':lambda:Inst(VS+'Brass/Tuba/stac',vel=V[:3],rel=.08),
 'fl':    lambda: Inst(VS+'Woodwinds/Flute/susvib',vel=V[:3],rel=.1,lag=.03),
 'fl_st': lambda: Inst(VS+'Woodwinds/Flute/stac',vel=V[:3],rel=.07),
 'picc':  lambda: Inst(VS+'Woodwinds/Piccolo/Stac',rel=.07),
 'ob':    lambda: Inst(VS+'Woodwinds/Oboe/Vib',vel=['_v1','_v3'],rel=.09,lag=.02),
 'cl_st': lambda: Inst(VS+'Woodwinds/Clarinet/stac',vel=V[:3],rel=.07),
 'bsn':   lambda: Inst(VS+'Woodwinds/Bassoon/sus',vel=V[:3],rel=.09,lag=.02),
 'bsn_st':lambda: Inst(VS+'Woodwinds/Bassoon/stac',vel=V[:3],rel=.07),
 'harp':  lambda: Inst(VC+'Chordophones/Composite Chordophones/Concert Harp',rx=r'_([A-G]#?\d)_',vel=['_mf','_f'],rel=.6),
 'glock': lambda: Inst(I+'Glockenspiel',vel=['soft|quiet','medium','loud'],rel=.8),
 'xylo':  lambda: Inst(I+'Xylophone/Medium Mallets',vel=['_pp','_ff'],rel=.4),
 'marim': lambda: Inst(I+'Marimba',vel=['soft|quiet','med','loud'],rel=.5),
 'vibes': lambda: Inst(I+'Vibraphone/Soft Mallets',vel=['vl1|_v1','_v2','_v3'],rel=.9),
 'tbell': lambda: Inst(I+'Tubular Bells 1',vel=['_p+_','_f+_'],rel=1.2,octave=12,tune=False),
 'chime': lambda: Inst(I+'Hand Chimes',rel=.9),
 'ocar':  lambda: Inst(A+'Ocarina, Typical/Sustains/SusVib',rel=.08,lag=.02),
 'rec':   lambda: Inst(A+'Baroque Soprano Recorder/Staccato',rel=.07),
 'kalim': lambda: Inst(VC+'Idiophones/Plucked Idiophones/Kalimba, Tanzania',rx=r'_([A-G]#?\d)_',rel=.5),
 'hpsi':  lambda: Inst(VC+'Chordophones/Zithers/Harpsichord, Flemish/Sustains/Low',rx=r'_([A-G]#?\d)_',rel=.12),
 'organ': lambda: Inst(A+'Pipe Organ/Loud',rx=r'_([A-G]#?\d)\.',rel=.25),
 'piano': lambda: Inst(VC+'Chordophones/Zithers/Grand Piano, Steinway B/Sus',vel=['_vl1','_vl2','_vl3','_vl4'],rx=r'_([A-G]#?-?\d)_',rel=.25),
 'strum': lambda: Inst(VC+'Chordophones/Composite Chordophones/Strumstick/Finger',vel=['_vl1','_vl2','_vl3'],rx=r'_([A-G]#?\d)_',rel=.18),
 'sax':   lambda: Inst(VC+'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato',vel=['_vl1','_vl2','_vl3'],rx=r'_([A-G]#?\d)_',rel=.06),
 'glass': lambda: Inst(VC+'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Fast',rx=r'_([A-G]#?\d)_',rel=.35,frac=.4),
 'timp':  lambda: Inst(VS+'Percussion/Timpani',rx=r'(Timpani\d)',rel=.6) if False else None,
}
_I={}
def ins(n):
    if n not in _I: _I[n]=DEF[n]()
    return _I[n]
if __name__=='__main__':
    import sys, time
    for n in DEF:
        if n=='timp' or (len(sys.argv)>1 and n not in sys.argv[1:]): continue
        t=time.time()
        try: q=ins(n); cs=[z[3]['p'][2] for z in q.S if z[3]['p'] and z[3]['p'][1]==q.oc]; bad=[os.path.basename(z[0])+str(z[3]['p'][1:]) for z in q.S if z[3]['p'] and z[3]['p'][1]!=q.oc]; print(f"{n:8s} n={len(q.S):3d} layers={q.nv} octave={q.oc:+d} range={q.lo:.0f}-{q.hi:.0f} cents={np.min(cs):+.0f}..{np.max(cs):+.0f} attack={np.median([z[3]['o'] for z in q.S])/48:.0f}ms odd={len(bad)} {bad[:2]} {time.time()-t:.1f}s",flush=True)
        except Exception as e: print(n,'ERROR',repr(e)[:150],flush=True)
