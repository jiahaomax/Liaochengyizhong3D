"""Sweep concave roof courses between eave and ridge rings."""
from kit import *
def cover(idx,outer,inner):
    upper=idx==1
    n=len(outer)
    for j in range(n):
        o,p=Vector(outer[j]),Vector(outer[(j+1)%n])
        u,v=Vector(inner[j]),Vector(inner[(j+1)%n])
        def pt(a,q):
            start=o.lerp(p,a);end=u.lerp(v,a)
            x=start.lerp(end,q)
            x.z=start.z+(end.z-start.z)*(.39*q+.61*q**(3 if upper else 2.2))
            x.z+=(.335 if upper else .085)*abs(2*a-1)**(3 if upper else 6)*(1-q)**3
            return x
        steps=12 if upper else 7
        width=(p-o).length
        count=round(width/(.133 if upper else .145))
        vs=[tuple(pt(a/count,k/steps)) for k in range(steps+1) for a in range(count+1)]
        f=[]
        for k in range(steps):
            for a in range(count):
                i=k*(count+1)+a
                f.append((i,i+1,i+count+2,i+count+1))
        geo('jade',vs,f)
        import pantiles
        pantiles.tiles(idx,pt,steps,count,o,p)
    geo('jade',inner,[tuple(range(n))])
    if not upper:geo('jade',outer,[tuple(reversed(range(n)))])
