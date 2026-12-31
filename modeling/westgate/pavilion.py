"""West gate study. Author in the original gate coordinates, then place in westgate_build.py.
P05/P06: continuous corner return, dark transom, thin glazed masonry.
V4/03 gives the plaque outlines. The owner confirmed the entry and sightlines.
"""
from kit import *

x,y=B['x'],B['y']
rng=random.Random(50106)
# Horizontal stations are northings on the west face, eastings on the return.
WEST=[(y,11.465,.781,2.13),(11.903,13.099,.781,2.13),(13.51,16.64,1.846,2.201)]
SOUTH=[(x,11.044,.781,2.13),(*B['door'],.071,2.13),(12.311,14.662,.781,2.13)]

def face(side):
    # Projection towards street is positive. u increases to viewer's right.
    if side:return Vector((0,y,0)),Vector((1,0,0)),Vector((0,-1,0))
    return Vector((x,0,0)),Vector((0,-1,0)),Vector((-1,0,0))

def fillet(m,origin,right,out,w,h,depth,b=0.,t=1.,back=1.):
    """A rectangular extrusion with a two-segment rolled lip, not a shader line."""
    p=Vector(origin)
    b=min(b,w*.36,h*.36,depth*.85)
    rings=[(-depth,0,back)]
    if b:rings.extend([(-b,0,.90),(-b*.293,b*.293,.97)])
    rings.append((0,b,1.))
    v=[];f=[(3,2,1,0)];ts=[]
    for j,(z,r,l) in enumerate(rings):
        for u,k in sq:
            v.append(tuple(p+out*z+right*(u*(w*.5-r))+Z*(k*(h*.5-r))))
            a=t if not isinstance(t,list) else t[len(v)%4-1]
            ts.append(tuple(l*i for i in a) if isinstance(a,tuple) else l*a)
        if j:
            for k in range(4):
                s=(j-1)*4+k;q=(j-1)*4+(k+1)%4
                f.append((s,q,q+4,s+4))
    f.append(tuple(range(len(v)-4,len(v))))
    geo(m,v,f,ts)

def wall(side,openings,start,end):
    o,u,n=face(side)
    def at(a,z,d):return o+u*(a if side else -a)+Z*z+n*d
    def piece(m,a,b,lo,hi,d,depth,bevel=0,t=1.,back=1.):
        if b-a<.001 or hi-lo<.001:return
        fillet(m,at((a+b)/2,(hi+lo)/2,d),u,n,b-a,hi-lo,depth,bevel,t,back)
    def spans(a,b,low,high):
        # Cut every leaf, including the backing, at the same rough openings.
        for l,r,s,t in openings:
            if l>=b or r<=a or low>=t or high<=s:continue
            if a<l:yield a,l
            a=max(a,r)
        if a<b:yield a,b
    levels=sorted({0,2.325,*[h for bay in openings for h in bay[2:]]})
    for a,b in zip(levels,levels[1:]):
        for l,r in spans(start,end,a,b):
            piece('pointing',l,r,a,b,-.0075,.129,t=.9)
    # Each tile has a free top edge. Mortar returns at the corners and reveals.
    course=.071
    pitch=.17
    for j in range(33):
        lo=round(j*course,5)
        # Course-aligned reveals avoid splitting tiles far away from a window.
        cut=[lo,round((j+1)*course,5)]
        for l,h in zip(cut,cut[1:]):
            for a,b in spans(start,end,l,h):
                s=start-(j%2)*pitch*.5
                while s<b-.001:
                    aa,bb=max(s,a),min(s+pitch,b)
                    if bb>aa+.01:
                        fade=1-.23*math.exp(-lo/.19)-.18*max(0,(lo-1.99)/.32)
                        tint=fade*rng.uniform(.958,1.005)
                        dark=rng.uniform(.85,.95)
                        piece('slip',aa+.0022,bb-.0022,l+.002,h-.002,
                              rng.uniform(.0018,.0036),.014,.0016,[dark*tint,dark*tint,tint,tint],.58)
                    s+=pitch
    for i,(l,r,s,t) in enumerate(openings):
        sash(side,l,r,s,t,at,u,n,i)
    # Narrow plaster contact line against the soffit.
    piece('pointing',start,end,2.257,2.302,.015,.045,.003,.56)

def sash(side,l,r,b,t,at,u,n,index):
    z=(b+t)*.5;h=t-b;c=(r+l)*.5;w=r-l
    entry=side and index==1
    fan=(not side and index==2)
    finish='guardSouth' if side else 'guardWest'
    def rect(m,a,z,d,L,H,D,rad=.001,tone=1.):
        fillet(m,at(a,z,d),u,n,L,H,D,rad,tone,.56)
    for e in (-1,1):
        rect('pointing',c+e*(w/2-.008),z,.008,.017,h,.146,.001,.72)
        rect('gasket',c+e*(w/2-.018),z,.008,.011,h,.075,.002)
        rect('oxide',c+e*(w/2-.038),z,.013,.033,h,.079,.003)
        rect('oxide',c,z+e*(h/2-.021),.011,w-.094,.04,.082,.003)
    if not entry:
        rect('oxide',c,b-.009,.043,w+.025,.027,.158,.004,.95)
        rect('gasket',c,b-.021,.032,w+.023,.006,.074)
        rect('silver',c,b+.002,.0435,w+.014,.004,.008,.001,.65)
    cut=t-(.37 if not entry else .302)
    leaves=1 if entry or w<.55 else 3 if w>2.1 else 2
    lanes=[(b+.039,t-.039,5)] if fan else [(cut+.021,t-.039,leaves),(b+.039,cut-.021,leaves)]
    if not fan:rect('oxide',c,cut,.009,w-.098,.042,.088,.003)
    for low,high,num in lanes:
        width=(w-.104)/num
        for k in range(num):
            centre=l+.052+width*(k+.5)
            mid=(low+high)*.5
            length=high-low
            offset=-.011-(k%2)*.019
            opening=length>.67
            inset=.026 if opening else .012
            # Stepped extrusions, a recessed seal and separate sliding leaves.
            for sign in (-1,1):
                if opening:
                    rect('oxide',centre+sign*(width-inset)*.5,mid,offset+.014,
                         inset-.001,length,.038,.002)
                    rect('oxide',centre,mid+sign*(length-inset)*.5,offset+.014,
                         width-2*inset,inset,.038,.002)
                rect('gasket',centre+sign*(width*.5-inset+.003),mid,offset+.006,
                     .009,length-inset,.023,.001)
                rect('gasket',centre,mid+sign*(length*.5-inset+.003),offset+.006,
                     width-.006,.009,.022,.001)
            if not opening and k:
                rect('oxide',centre-width*.5,mid,-.001,.024,length,.054,.002)
            tone=rng.uniform(.69,.93)
            # The lower pane is slightly lighter from ground bounce.
            rect(finish,centre,mid,offset,width-2*inset+.003,length-2*inset+.004,.008,0,
                 [tone,tone,.42*tone,.42*tone])
            if opening and entry:
                a=centre+width*.5-.091
                for level in (.31,1.61):
                    post('brushed',l+.055,y-.007,level,.093,.009,12)
                    rect('oxide',l+.079,level+.046,.011,.052,.062,.023,.002)
                for level in (.88,1.283):
                    rod('brushed',at(a,level,.001),at(a,level,.073),.013,16)
                rod('brushed',at(a,.82,.073),at(a,1.34,.073),.0125,20)
                rect('oxide',centre,low+.105,offset+.014,width-.041,.116,.03,.002,.77)
            if opening and not entry:
                for e in (-1,1):
                    rect('gasket',centre+e*width*.29,b+.02,.014,.03,.004,.005)
    if not entry and not fan:
        rect('brushed',c,b+.047,.004,w-.112,.004,.004,.001,.66)
    if entry:rect('brushed',c,b+.007,.051,w,.017,.185,.003,.76)

def enclosure():
    # Eight separate open bays. Rails disappear into the round painted posts.
    layer('14_Enclosure')
    for i in range(8):
        angle=i*pi/4
        n=Vector((cos(angle),sin(angle),0))
        u=Z.cross(n)
        center=Vector((B['cx'],B['cy'],0))+n*(1.96*cos(pi/8)-.007)
        def bar(m,z,offset,d,w,h,t=1.,inset=0.):
            p=center+u*offset+n*inset
            box(m,p.x,p.y,z,d,w,h,t,angle)
        for sign in (-1,1):
            bar('oxblood',3.834,.638*sign,.047,.032,1.13)
        for z in (3.29,4.38):
            bar('oxblood',z,0,.055,1.35,.039)
            bar('grille',z+.022,0,.057,1.35,.007)
        for k in range(-9,10):
            bar('grille',3.835,k*.063,.007,.007,1.061,.93)
        for k in range(-8,9):
            bar('grille',3.835+.061*k,0,.006,1.265,.006,.87,-.005)

def duty():
    # Only the visible shell is resolved. A removable plain desk and seat give
    # a depth cue through the windows, with no claim about actual furnishings.
    layer('10_Duty')
    a=x+.139;b=x+B['width']-.118
    c=y+.14;d=y+B['depth']-.129
    def receiver(origin,right,up,W,H,nu,nv,light):
        vs=[];fs=[];ts=[]
        for j in range(nv+1):
            for i in range(nu+1):
                p=origin+right*(W*i/nu)+up*(H*j/nv)
                vs.append(tuple(p));ts.append(light(*p))
                if i and j:
                    offset=len(vs)-nu-3
                    fs.append((offset,offset+1,offset+nu+2,offset+nu+1))
        geo('plasterWarm',vs,fs,ts)
    X=Vector((1,0,0));Y=Vector((0,1,0))
    # Continuous wall shading catches the fall-off from the two windows.
    # Clockwise around the room when seen from above, facing inward.
    def skylight(x,y,z):
        west=math.exp(-((y-11.78)/2.64)**2-((z-1.47)/1.46)**2)
        south=math.exp(-((x-12.74)/2.2)**2-((z-1.33)/1.66)**2)
        return min(.88,.24+.39*west+.24*south)
    receiver(Vector((b-.016,d-.018,.03)),-Y,Z,d-c-.018,2.22,32,14,skylight)
    receiver(Vector((a,d-.018,.03)),X,Z,b-a-.016,2.22,24,14,skylight)
    for j in range(10):
        for i in range(7):
            l=a+(b-a)*i/7+.001;r=a+(b-a)*(i+1)/7-.001
            lo=c+(d-c)*j/10+.001;hi=c+(d-c)*(j+1)/10-.001
            receiver(Vector((l,lo,.022)),X,Y,r-l,hi-lo,7,7,
                     lambda x,y,z:.57+.18*math.exp(-((y-11.95)/1.9)**2)+.016*((i+j)%3))
    # Plaster over the blind returns, with a skirting and a recessed ceiling.
    slab('limewash',a,b,c,d,2.276,.028,.66)
    for z,h,m,t in [(2.266,2.251,'linen',.86),(.115,.095,'ash',.68),(2.244,.052,'pointing',.69)]:
        slab(m,a,b,d-(.03 if m!='linen' else .013),d,z,h,t)
        slab(m,b-(.03 if m!='linen' else .013),b,c,d,z,h,t)
    for l,r in ((a,B['door'][0]),(B['door'][1],b)):
        slab('ash',l,r,c-.015,c+.017,.115,.094,.75)
    slab('ash',a-.015,a+.015,c,d,.115,.094,.75)
    # Sill returns into the room, including the shallow corner bay.
    for l,r,lo,hi in WEST:
        slab('pointing',x+.041,x+.197,l,r,lo-.002,.03,.91)
    for l,r,lo,hi in SOUTH:
        if lo>.1:slab('pointing',l,r,y+.049,y+.19,lo-.002,.03,.91)
    # A single worktop, separate edge band, recessed pedestal and framed chair.
    layer('10_Furniture')
    q=a+.485;v=12.15
    fillet('laminate',(q-.379,v,.748),Vector((0,-1,0)),Vector((-1,0,0)),2.17,.041,.756,.007)
    box('deskEdge',q,v,.716,.749,2.146,.026)
    box('deskEdge',q-.296,v,.484,.027,2.046,.445,.85)
    for k in (-1,1):
        box('laminate',q,v+k*1.004,.366,.694,.044,.677,.87)
        box('deskEdge',q,v+k*1.004,.052,.696,.047,.058,.74)
    # A plain seat pulled back far enough for the top rail to clear the sill.
    p=q+.82;v+=.317
    for j in (-1,1):
        for i in (-1,1):
            rod('frame',(p+.224*i,v+.221*j,.025),(p+.19*i,v+.189*j,.445),.013,12)
        rod('frame',(p+.19,v+.189*j,.422),(p+.282,v+.189*j,1.059),.013,12)
        rod('frame',(p-.16,v+.189*j,.392),(p+.16,v+.189*j,.392),.011,12)
    fillet('painted',(p,v-.234,.46),X,-Y,.468,.067,.467,.016)
    for t in range(4):
        z=.805+t*.071
        fillet('painted',(p+.217+t*.012,v,z),-Y,-X,.471,.073,.051,.005,.97)
    rod('frame',(p+.287,v-.223,1.058),(p+.287,v+.223,1.058),.014,16)

def columns():
    layer('10_Posts')
    def column(x,y,low,high,r):
        # Smooth continuous cylinder with cylindrical UV, light falloff at cap and shoe.
        levels=[(0,.947,.47),(.008,.989,.58),(.035,1,.72),(.13,1,.88),(.32,.999,.97),
                (.63,.992,1),(1.13,.989,1),(high-low-.37,.98,.96),(high-low-.12,.972,.67),(high-low,.97,.39)]
        v=[];f=[];ts=[];uv=[];N=56
        offset=rng.random()
        for k,(dz,R,t) in enumerate(levels):
            for i in range(N+1):
                angle=i*2*pi/N
                v.append((x+r*R*cos(angle),y+r*R*sin(angle),low+dz))
                ts.append(t*(.96+.04*sin(angle*3+offset*4)))
                uv.append((offset+i/N,dz/1.54+offset))
                if i and k:
                    a=len(v)-N-3;f.append((a,a+1,a+N+2,a+N+1))
        geo('lacquer',v,f,ts,uv)
    for a in (x,x+B['width']):
        column(a,9.24,-.006,2.337,.127)
        post('pointing',a,9.24,-.009,.021,.133,48,.62)
        post('oxblood',a,9.24,2.257,.036,.141,48,.6)
    for i in range(8):
        a=(i+.5)*pi/4
        column(B['cx']+1.96*cos(a),B['cy']+1.96*sin(a),3.196,4.696,.112)

def masonry(include_plaques=True):
    layer('10_Gatehouse')
    wall(False,WEST,y,y+B['depth'])
    wall(True,SOUTH,x,x+B['width'])
    # Retain the blind elevations. Only the photographed faces are opened.
    slab('brick',x+.129,x+B['width'],y+B['depth']-.125,y+B['depth'],2.316,2.32)
    slab('brick',x+B['width']-.114,x+B['width'],y+.133,y+B['depth']-.126,2.316,2.32)
    slab('pointing',x+.137,x+B['width']-.123,y+.137,y+B['depth']-.13,.015,.025)
    columns()
    enclosure()
    duty()
    if not include_plaques:
        return
    import plaques
    plaques.install()
    # A small red-on-light wall plate. No invented wording.
    fillet('brushed',Vector((x-.019,11.685,1.484)),Vector((0,-1,0)),Vector((-1,0,0)),
           .359,.193,.02,.003,.94)
    for z in (1.405,1.565):
        box('copper',x-.021,11.685,z,.003,.322,.0035,.83)
    for j in (-1,1):
        for i in (-1,1):
            pt=Vector((x-.019,11.685+i*.166,1.484+j*.081))
            rod('oxide',pt,pt-Vector((.003,0,0)),.004,10,.72)

def soffit(cx,cy,w,d,z):
    # The front edge is fluted in both photos. The underside grades toward the wall.
    layer('11_Soffit')
    for i in range(4):
        direction=i*pi/2
        u=Vector((cos(direction),sin(direction),0))
        n=u.cross(Z)
        L,D=(w,d) if i%2==0 else (d,w)
        o=Vector((cx,cy,z))+n*(D*.5-.043)
        count=round(L/.039)
        for k in range(count):
            a=L*((k+.5)/count-.5)
            fillet('limewash',o+u*a-Z*.079,u,n,L/count-.00036,.124,.041,.0018,1. if k%2 else .95,.74)
        for level,H,depth,m,t in [(-.014,.024,.012,'pointing',.62),(-.154,.018,.005,'limewash',.89),(-.176,.023,-.031,'limewash',.68)]:
            fillet(m,o+Z*level+n*depth,u,n,L-.071,H,.089,.003,t,.73)
    # Subdivided receiver for actual ray-cast occlusion gradients.
    a,b=40,58
    verts=[(cx+(i/a-.5)*(w-.124),cy+(j/b-.5)*(d-.124),z-.177) for j in range(b+1) for i in range(a+1)]
    f=[]
    for j in range(b):
        for i in range(a):
            k=j*(a+1)+i;f.append((k,k+a+1,k+a+2,k+1))
    geo('limewash',verts,f,.86)
    slab('pointing',cx-w/2+.068,cx+w/2-.068,cy-d/2+.068,cy+d/2-.068,z-.022,.146)
