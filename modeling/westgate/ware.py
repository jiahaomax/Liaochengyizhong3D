"""Material layers shared by the two exposed elevations of the guard house.
The glaze, deposit and wear fields drive colour, roughness and normal together.
All noise wraps by construction. Lengths are pre-fit gate metres.
"""
from kit import np

styles={
    'slip':('bdccda',.54,0,1.13,.41),
    'pointing':('b3bac1',.86,0,.74,.43),
    'limewash':('fcfcf6',.81,0,1.27,.25),
    'bottle':('476b55',.286,0,.91,.34),
    'mossGlaze':('81937f',.425,0,.86,.34),
    'ridgeGlaze':('889d8d',.37,0,.96,.31),
    'drip':('44644d',.445,0,.69,.27),
    'lacquer':('b44338',.328,0,.79,.35),
    'oxblood':('632e28',.54,0,1.3,.29),
    'painted':('284146',.56,0,1.05,.27),
    'brushed':('c6cbcf',.315,.67,.55,.21),
    'foldSteel':('b5a591',.242,.78,.83,.167),
    'oxide':('58615f',.375,.36,.72,.24),
    'fresh':('a2ac50',.81),
    'gasket':('1e2221',.78),
    'oldBrass':('d5ab69',.306,.72,.69,.28),
    'patina':('6f7979',.347,.62,.66,.27),
    'copper':('855345',.318,.65,.71,.25),
    'redFoil':('b6523b',.41,.28),
    'polished':('fad379',.262,.36,.58,.126),
    'wine':('71231f',.285,.12,.55,.16),
    'etch':('241916',.72),
    'foil':('ffcb66',.31,.32),
    'ivory':('f6efda',.61),
    'scarlet':('ff4738',.51,.06),
    'maroon':('791519',.64),
    'sealBlue':('163566',.66),
    'grille':('763933',.5,.24),
    'deskEdge':('654333',.43),
    'laminate':('b78559',.47,0,1.35,.18),
    'plasterWarm':('f9f3e4',.85),
    'linen':('ded8c4',.82),
    'guardWest':('32403d',.145,.05,1.17,.11),
    'guardSouth':('273633',.178,.05,1.17,.11)
}

def fire(m,noise,save,rgb):
    base,r,_,_,_=styles[m]
    rng=np.random.default_rng(281+sum(ord(c)*(i+1) for i,c in enumerate(m)))
    n=512 if m in ('lacquer','bottle','guardWest','guardSouth') else 384 if m in ('mossGlaze','slip','oldBrass') else 256
    def field(nx,ny=None):return noise(rng,n,nx,ny)
    grain=rng.standard_normal((n,n)).astype(np.float32)
    stone=field(71)+.52*field(166)+.23*grain
    pools=field(4)+field(13)*.53+field(32)*.32
    runoff=field(32,5)*.68+field(91,12)*.43+field(137,22)*.17
    sat=lambda v:np.clip(v,0,1)
    col=rgb(base)
    def stain(mass,tint,alpha):
        a=sat(alpha)[:,:,None]
        return (1-a)*mass+a*rgb(tint)
    if m in ('bottle','mossGlaze','ridgeGlaze','drip'):
        # Uneven thickness, mineral bloom and eroded patches of exposed clay.
        wav=field(17)+.42*field(62)
        glaze=field(6)*.084+stone*.053+pools*.07
        crystal=sat((stone*.42+wav*.31+pools*.61-1.12)*1.24)
        scale=sat((stone*.28+pools+.45*grain-1.77)*2)
        pin=sat((stone*.66+grain*.73-2.34)*3)
        dust=sat((field(5)+.66*stone-1.23)*.58)
        c=stain(col*(1+glaze[:,:,None]),'c5c5a9',crystal*.72+scale*.49)
        c=stain(c,'72563b',pin*dust*.95)
        a=r+.057*wav+.21*crystal+.29*scale+.27*pin+grain*.024
        h=wav*.96+stone*.23+crystal*.28-pin*.47+grain*.041+scale*.19
    elif m=='wine':
        # Thin lacquer over a dark mounting board. Slight horizontal abrasion.
        polish=field(8,251)*.47+.28*stone+.33*grain
        scuff=sat((polish+runoff*.27-1.17)*1.5)
        c=col*(1+(.055*pools+.036*polish+.06*scuff)[:,:,None])
        a=r+.027*polish+.06*scuff+.021*runoff
        h=.16*polish+.025*grain
    elif m=='laminate':
        u,v=np.meshgrid(np.arange(n)/n,np.arange(n)/n)
        ring=np.sin((u*52+field(4,2)*.34+field(8,2)*.15)*2*np.pi)
        w=field(169,6)*.36+field(38,3)*.52+ring*.23+grain*.12
        c=col*(1+(.116*w+.025*stone)[:,:,None])
        h=w*.38+grain*.02
        a=r+.024*w+.023*grain
    elif m in ('lacquer','painted','oxblood'):
        # Longitudinal paint ridges, warm undercoat and sparse chips, not white noise.
        brush=.7*field(97,4)+.31*field(261,11)+.22*field(333,46)
        sun=field(19,3)+.34*runoff+.16*stone
        split=sat((brush+sun*.63+.51*stone-2.04)*3.4)
        chips=sat((stone*.42+pools*.37+grain*.23+runoff*.6-2.03)*3.)
        bloom=sat((sun*.68+pools*.39+stone*.37-.83)*.76)
        c=col*(1+(.059*sun+.035*brush+.032*stone+.023*pools)[:,:,None])
        c=stain(c,'dfab86' if m!='painted' else '92a28d',.27*bloom+.35*split)
        c=stain(c,'674431',chips*.69)
        a=r+.055*brush+.181*chips+.146*bloom+.089*split+.021*grain
        h=brush*.23+runoff*.26+stone*.08+grain*.035-chips*.61-.29*split
    elif m in ('guardWest','guardSouth'):
        # Window streaks stay subdued. Their reflection is computed at runtime.
        film=sat((runoff+.42*stone+pools*.28-.97)*.73)
        c=stain(col*(1+.04*pools[:,:,None]),'a7b3a5',film*.088)
        a=r+.128*film+.014*stone+grain*.009
        h=runoff*.065+stone*.013+film*.02+field(4)*.45
    elif m in ('slip','pointing','limewash'):
        scale=.32 if m=='slip' else .54 if m=='limewash' else 1.
        pits=sat((-grain-.51*stone-1.54)*1.12)
        soiled=sat((runoff+.31*stone+.55*pools-.4)*.52)
        g=scale*(.043*stone+.037*grain+.031*pools-.076*pits)
        c=stain(col*(1+g[:,:,None]),'927f64',soiled*scale*.21)
        h=scale*(.236*stone+.163*grain+.21*runoff-.27*pits)
        a=r+scale*(.067*stone+.057*grain+.076*soiled)
    else:
        # Hairline brushed metal and fingers of patina at a finer scale.
        polishing=field(13,384)
        patina=sat((pools*.79+runoff*.58+stone*.27-.86)*.71)
        scratch=sat((field(6,483)+.6*stone-2.33)*3)
        c=stain(col*(1+(.053*polishing+.032*stone+.042*pools+.062*scratch)[:,:,None]),'685b42',patina*.36)
        a=r+.049*polishing+.09*patina+.12*scratch+grain*.025
        h=.178*polishing+.101*stone+.073*grain+.24*scratch
    save(m,c)
    dx,dy=[.5*(np.roll(h,1,i)-np.roll(h,-1,i)) for i in (1,0)]
    normal=np.stack([dx,dy,np.ones_like(dx)],2)
    save(m+'_n',.5+.5*normal/np.linalg.norm(normal,axis=2,keepdims=True),linear=True)
    save(m+'_r',np.clip(a,.112,.985),linear=True)
