"""Small section metalwork, edging and painted joints at the pavilion."""
from kit import *
from pavilion import fillet
X=Vector((1,0,0)); Y=Vector((0,1,0))

def tube(a,b,r,mat='foldSteel',t=1.,aspect=1.):
    # Lobed highlights along a strap with rolled corners, plus the flat web.
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=X if abs(axis.x)<.9 else Y
    v=axis.cross(u).normalized();u=v.cross(axis)
    dirs=[]
    for i,(x,y) in enumerate(sq):
        for j in range(2):
            angle=pi*(1+i*.5+j*.5)
            dirs.append(u*(.65*x+.35*cos(angle))*aspect*r+v*(.65*y+.35*sin(angle))*r)
    n=len(dirs)
    verts=[tuple(p+d*c) for p,c in [(a,1),(b,1)] for d in dirs]
    fs=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for i in range(n) for k in range(1)]
    fs.extend([tuple(reversed(range(n))),tuple(range(n,2*n))])
    geo(mat,verts,fs,[t*c for c in (.79,.96) for i in range(n)])

def accordion(x,lo,hi):
    # P06 + original gate photo: gathered frames near the drive end,
    # partly open diamonds on the guard-house end. No change to the route.
    if hi>5:
        stations=[lo+j*.054 for j in range(18)]+[lo+.918+j*(hi-lo-.918)/7 for j in range(8)]
    else:stations=[lo+i*(hi-lo)/8 for i in range(9)]
    for i,y in enumerate(stations):
        for side in (-1,1):
            p=x+.117*side
            tube((p,y,.073),(p,y,1.035),.0168)
            # Narrow radiused shoulder before the top rail.
            prev=Vector((p,y,1.035))
            for k in range(1,6):
                a=k*pi/10
                cur=Vector((p-side*.037*(1-cos(a)),y,1.035+.037*sin(a)))
                rod('foldSteel',prev,cur,.0169,10,.94)
                prev=cur
            if i+1<len(stations):
                other=stations[i+1]
                for h in (.199,.458,.717):
                    for sign in (-1,1):
                        p2=p-side*(.027+.007*sign)
                        tube((p2,y,h+(.241 if sign<0 else 0)),(p2,other,h+(.241 if sign>0 else 0)),.0092,'foldSteel',.81,.43)
                    center=Vector((p-side*.015,(y+other)/2,h+.1205))
                    rod('brushed',center,center+X*(side*.008),.012,8)
                for z in (.193,.455,.721,.964):
                    rod('oxide',(p,y,z),(p+side*.019,y,z),.013,8)
                    rod('brushed',(p+side*.019,y,z),(p+side*.022,y,z),.008,8)
            if i%2==0 or i==len(stations)-1:
                rod('gasket',(p-.018,y,.055),(p+.018,y,.055),.06,24)
                rod('oxide',(p-.021,y,.055),(p+.021,y,.055),.038,20)
                rod('brushed',(p-.023,y,.055),(p+.023,y,.055),.014,16)
                tube((p,y,.081),(p,y,.161),.025,'oxide')
        tube((x-.081,y,1.072),(x+.081,y,1.072),.017)
        tube((x-.118,y,.163),(x+.118,y,.163),.012,'oxide')
    a=lo if hi>5 else hi
    for side in (-1,1):
        p=Vector((x+.165*side,a,.578))
        right=Y*side;n=X*side
        fillet('foldSteel',p,right,n,.19,1.057,.165,.017)
        for z,h,m in [(.512,.691,'limewash'),(.924,.127,'gasket'),(1.031,.054,'oxide')]:
            fillet(m,Vector((p.x,a,z))+n*.002,right,n,.132,h,.008,.003,.95)
        for d in (-1,1):
            tube((p.x,a+d*.078,.086),(p.x,a+d*.078,1.084),.011)
            fillet('amber',Vector((p.x,a+d*.069,.19))+n*.013,right,n,.013,.102,.006,.001)
        for z in (.823,.843):
            fillet('redFoil',Vector((p.x,a,z))+n*.003,right,n,.121,.009,.004,.0006,.69)
        rod('gasket',(p.x,a,.057),(p.x-side*.04,a,.057),.064,20)
        rod('brushed',(p.x,a,.057),(p.x+side*.004,a,.057),.016,16)
    box('oxide',x,a,.111,.334,.2,.04)

def bracket(o,u,v):
    # Expose the shaped ends of the horizontal members. Thin blue-green
    # bands are visible on the return in A, but their painted motifs are unreadable.
    for level,(span,rise) in enumerate([(.187,0),(.292,.061),(.403,.123)]):
        center=o+Z*rise+u*(.047*level)
        pts=[(-span*.5,.038),(span*.5,.038),(span*.494,.016),(.42*span,.012),(.38*span,-.009),
             (.26*span,-.025),(.20*span,-.038),(-.2*span,-.038),(-.26*span,-.025),
             (-.38*span,-.009),(-.42*span,.012),(-span*.494,.016)]
        for a,b in [(u,v),(v,-u)]:
            half=.077
            verts=[tuple(center+a*t+b*s+Z*h) for t in (-half,half) for s,h in pts]
            n=len(pts)
            faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
            faces.extend((i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n))
            geo('painted',verts,faces,.89)
            for i in range(n):
                if i==0:continue
                rod('stripe',Vector(verts[n+i])+a*.001,Vector(verts[n+(i+1)%n])+a*.001,.0025,6,.73)
            for sign in (-1,1):
                fillet('blue',center+b*(sign*span*.498)+Z*.023,-a*sign,b*sign,.113,.025,.012,.002)
    for j in (-1,1):
        p=o+u*.14+v*(.168*j)
        rod('painted',p-Z*.056,p+Z*.102,.027,8,.8,.038)
        rod('stripe',p-Z*.059,p-Z*.045,.026,8,.8,.029)
