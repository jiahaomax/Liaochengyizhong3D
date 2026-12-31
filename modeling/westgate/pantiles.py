"""Segmented fired tiles for the two roof tiers of the pavilion.
The underside, pan, half-round cover, rolled joint, drip and hip are independent.
"""
from kit import *

rng=random.Random(174)
def skin(m,rings,tints):
    n=len(rings[0])
    f=[]
    for k in range(1,len(rings)):
        for j in range(n-1):
            i=(k-1)*n+j
            f.append((i,i+n,i+n+1,i+1))
    geo(m,[tuple(p) for row in rings for p in row],f,[v for row in tints for v in row])

def end_disc(center,n,r,col):
    # Inset glaze face between two rounded beads with a dark ring.
    u=n.cross(Z).normalized();v=n.cross(u)
    q=[u*cos(i*pi/7)+v*sin(i*pi/7) for i in range(15)]
    rings=[];tints=[]
    for d,rad,t in [(-.045,.92,.36),(-.006,1,.69),(.001,1,.93),
                    (.005,.85,.97),(-.001,.76,.49),(.001,.69,.81),(-.003,.12,.63)]:
        rings.append([center+n*d+a*(r*rad) for a in q])
        tints.append([t*col]*len(q))
    # Circumference crossed with extrusion is outward.
    skin('drip',rings[::-1],tints[::-1])
    geo('drip',[tuple(p) for p in rings[-1][:-1]],[tuple(range(14))],col*.85)

def tiles(idx,pt,steps,count,o,p):
    upper=idx==1
    side=(p-o).normalized()
    out=side.cross(Z)
    for i in range(count):
        a=i/count
        e=pt(a,0);b=pt((i+1)/count,0)
        hip=i==0
        radius=.061 if hip else .038
        def normal(q):
            d=pt(a,min(1,q+.0005))-pt(a,max(0,q-.0005))
            return side.cross(d).normalized()
        # Lay a full ring of pans between each pair of projecting covers.
        sections=9 if upper else max(4,round((pt(a,1)-e).length/.22))
        varies=rng.uniform(.74,.985)
        for k in range(sections):
            base=k/sections
            height=1/sections
            u=(i+.5)/count
            # A shallow trough with a shadow line under each overlap.
            col=rng.uniform(.72,.98)
            rings=[];tints=[]
            for q,d,t in [(0,.001,.40),(.045,.017,1),(.87,.007,.89),(1,.003,.60)]:
                row=[];ts=[]
                for frac in (.09,.5,.91):
                    h=.026*(abs(frac-.5)/.5)**2
                    row.append(pt((i+frac)/count,base+q*height)+Z*(d+h))
                    ts.append(t*col*(1-.76*abs(frac-.5)))
                rings.append(row[::-1]);tints.append(ts[::-1])
            skin('mossGlaze',rings,tints)
            # Real convex joints; a fresh glaze reads differently from mineral deposits.
            col=rng.uniform(.72,1)*varies
            m='ridgeGlaze' if hip else rng.choice(['bottle']*13+['mossGlaze']*3+['ridgeGlaze'])
            rings=[];tints=[]
            for frac,lip,t in [(0,.96,.42),(.038,1.08,1),(.14,1,.932),(1,.988,.73)]:
                q=base+frac*height
                nn=normal(q)
                taper=max(.119,1-q*.955) if upper and not hip else 1
                r=radius*taper*lip
                c=pt(a,q)+nn*((.033 if hip else .014)*taper)
                ring=[];ts=[]
                for j in range(6):
                    angle=pi*j/5
                    ring.append(c+side*(r*cos(angle))+nn*(r*sin(angle)))
                    ts.append(col*t*(.52+.48*sin(angle)**.57))
                rings.append(ring);tints.append(ts)
            skin(m,rings,tints)
        # Round cover end and a shaped tongue under the valley.
        base=e+out*.038+Z*.003
        end_disc(base,out,radius*1.19,varies)
        mid=e.lerp(b,.5)
        profiles=[e.lerp(b,t)+out*.017-Z*h for t,h in [(.07,.002),(.27,.028),(.5,.042),(.73,.028),(.93,.002)]]
        verts=[tuple(v) for v in profiles]+[tuple(v-out*.032) for v in profiles]
        geo('drip',verts,[(0,1,2,3,4),(9,8,7,6,5)]+[(j+1,j,j+5,j+6) for j in range(4)],varies*.97)
        # Drip edge is cut directly into the tongue, without a second metal bead.
        # Continuous dark fascia. The upper eave lifts, carrying each timber with it.
        lower=lambda v:v-Z*((.141 if upper else .044)+(.12 if upper else 1.)*(v.z-o.z))
        loc=[e,lower(e),lower(b),b]
        geo('painted' if upper else 'pointing',[tuple(v-out*.047) for v in loc],[(0,1,2,3)],.51)
        if upper:
            for off,depth,m,r in [(0,.021,'ink',.024),(.021,.021,'ridgeGlaze',.007),(.055,.026,'painted',.019),(.088,.018,'oxblood',.015)]:
                rod(m,lower(e)-out*depth+Z*off,lower(b)-out*depth+Z*off,r,8,.72,ends=False)
            # An open fan of timbers converges at the ring beam.
            inner=pt((i+.5)/count,.30)
            tip=lower(mid)-out*.069+Z*.024
            heel=inner-Z*(.201+.28*max(0,inner.z-o.z))
            rod('oxblood',heel,tip,.042,12,.75,.034)
            rod('painted',tip,tip+out*.007,.033,12,.71)
            rod('limewash',tip+out*.007,tip+out*.009,.013,12,.63)
            for k in range(3):
                def soff(at,t):
                    a=lower(pt(at,0))+Z*.062
                    b=pt(at,.36)-Z*.166
                    return tuple(a.lerp(b,t))
                geo('painted',[soff(q,t) for q,t in [(a,k/3),(a,(k+1)/3),((i+1)/count,(k+1)/3),((i+1)/count,k/3)]],
                    [(0,1,2,3)],[.62-.103*k,.51-.103*k,.51-.103*k,.62-.103*k])
        else:
            rod('pointing',e-out*.043-Z*.03,b-out*.043-Z*.03,.013,8,.54,ends=False)
    # Curved hip and weathered pale ridge strip visible in P05.
    for j in range(steps):
        a=pt(0,j/steps);b=pt(0,(j+1)/steps)
        for offset,r,m,t in [(.078,.048,'bottle',.82),(.119,.014,'ridgeGlaze',1)]:
            rod(m,a+Z*offset,b+Z*offset,r,14,t)
    if not upper:
        for j in range(count):
            for m,r,h in [('bottle',.061,.03),('ridgeGlaze',.021,.082)]:
                rod(m,pt(j/count,1)+Z*h,pt((j+1)/count,1)+Z*h,r,14,rng.uniform(.7,.95))
    # Lifted terminal follows the hip, keeping the outer silhouette dark.
    a=pt(0,0)
    d=a-pt(0,.28);d.z=0;d.normalize()
    # A narrow curled return, following the silhouette in photo A.
    for sign in (-1,1):
        lateral=Z.cross(d)*(.017*sign)
        last=a+Z*.067+lateral
        for i in range(18):
            q=(i+1)/18
            cur=a+lateral+d*(.105*sin(q*2.03)) + Z*(.067+.189*q*q)
            rod('bottle',last,cur,.034-.021*i/18,12,.66,.034-.021*q)
            last=cur
        last=a+Z*.115+lateral
        for i in range(28):
            angle=i*pi/19
            r=.059-.00145*i
            cur=a+lateral-d*(.025+r*sin(angle))+Z*(.172-r*cos(angle))
            rod('drip',last,cur,.011,8,.93)
            last=cur
