from kit import *

def facade():
    layer('13_Folding_gate')
    import gate_trim
    gate_trim.accordion(10.86,8.15,10.46)
    gate_trim.accordion(10.86,1.54,2.66)
    for i in range(3):
        rod('metal',(11.12,9.26,3.5+i*.081),(11.42,1.48,3.56+i*.076),.007,5)
    for u,v in [(11.12,9.26),(11.42,1.48)]:
        post('copper',u,v,2.617,1.246,.031,16)
        for i in range(3):
            post('oxide',u,v,3.487+i*.081,.02,.043,14)
        rod('brushed',(u,v,2.715),(u+.29,v,3.065),.009,10)
    for i in range(4):box('metal',11.3+i*.083,2.79,.004,.048,.26,.018)
def rafters():
    layer('14_Octagon')
    cx,cy=B['cx'],B['cy']
    for i in range(8):
        a=i*pi/4
        u=Vector((cos(a),sin(a),0));v=Vector((-sin(a),cos(a),0))
        def bar(m,d,o,z,length,width,h,t=1):
            p=Vector((cx,cy,0))+u*d+v*o
            box(m,p.x,p.y,z,width,length,h,t,a)
        bar('ink',1.775,0,4.73,1.6,.23,.472)
        for z,l,m in [(4.46,.06,'cedar'),(4.52,.048,'ink'),(4.56,.022,'celadon'),(4.84,.026,'gold'),(4.903,.081,'jade'),(4.955,.027,'gold'),(5.04,.11,'ink')]:
            bar(m,1.897,0,z,1.64,.093,l,.82)
        bar('painted',1.919,0,4.709,1.34,.047,.237,.88)
        for c in [-1,1]:
            bar('celadon',1.93,c*.595,4.699,.25,.05,.212,.66)
            bar('ink',1.957,c*.596,4.697,.19,.037,.152)
            for j in range(4):
                bar('gold',1.983,c*(.505+j*.046),4.697,.011,.012,.11 if j%2 else .074)
            for j in range(7):bar('ink',1.91,c*(.448+j*.038),4.474-j*j*.0021,.058,.112,.042)
        for d,m,w,h in [(1.94,'stripe',.312,.104),(1.957,'ink',.28,.089),(1.978,'celadon',.231,.073)]:
            pts=[tuple(Vector((cx,cy,4.7))+u*d+v*w*cos(k*pi/12)+Z*h*sin(k*pi/12)) for k in range(24)]
            geo(m,pts,[tuple(range(24))])
        for direction in (-1,1):
            for z in (4.588,4.802):
                bar('stripe',1.952,direction*.373,z,.306,.013,.009,.93)
            for z,m,d in [(4.43,'painted',1.778),(4.407,'stripe',1.782),(4.392,'painted',1.778)]:
                bar(m,d,0,z,1.48,.036,.012,.8)
        # 沿梁枋的两侧回纹。原工程 90_Artist 内的参数纹饰单独重建。
        for side in (-1,1):
            for sign in (-1,1):
                prev=None
                for j in range(13):
                    t=j/12
                    p=Vector((cx,cy,4.7))+u*1.987+v*(side*(.05+.323*t))+Z*sign*(.055*sin(t*2*pi)+.018)
                    if prev:rod('gold',prev,p,.006,5,ends=False)
                    prev=p
        a+=pi/8
        import gate_trim
        radial=Vector((cos(a),sin(a),0))
        gate_trim.bracket(Vector((cx,cy,4.94))+radial*2.077,radial,Z.cross(radial))
        for h,r,m in [(3.21,.126,'ink'),(3.25,.12,'oxblood'),(4.61,.129,'painted'),(4.68,.145,'blue'),(4.75,.157,'jade')]:
            post(m,cx+1.96*cos(a),cy+1.96*sin(a),h,.038,r,16)
    post('ink',cx,cy,B['peak']-.03,.15,.161)
    ball('jade',cx,cy,B['peak']+.136,.151,.151,.128,16)
    ball('ink',cx,cy,B['peak']+.294,.093,.093,.119,12)
    # Antique-painted ceiling with concentric octagons.
    for z,r,m in [(4.57,1.97,'ink'),(4.544,1.706,'oxblood'),(4.52,1.581,'painted'),(4.51,1.44,'jade'),(4.49,1.332,'painted')]:
        post(m,cx,cy,z,.092,r,8,.64)
