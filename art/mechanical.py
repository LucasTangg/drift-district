"""Engine installations, ancillaries and removable hard parts, in chassis coordinates."""
from mesh import *

def build_engine(m):
    if m.low:return
    y=clamp(m.ax-.062,m.cowl+.412,m.f-.66)
    R=m.f-.293
    layout=m.s['layout']
    trans=m.id=='evo9'
    # Top of the assembly respects the lower bonnets of the roadsters and rotaries.
    z=min(m.height(y+.304)-.062,m.belt-.09,.757)
    if m.id in ('fd','na','supra'):z-=.023
    m.meta.update(motorY=y,motorZ=z,transverse=trans)
    w=m.w
    m.select('Powertrain')
    m.box('interior',(0,y,.351),(2*(w-.268),1.23,.189),.053)
    m.box('trim',(0,m.cowl+.062,.527),(w*1.56,.063,.27),.027)
    for s in [-1,1]:
        x=s*min(w*.604,w-.404)
        m.box('paint',(x,y,.468),(.192,1.063,.229),.058)
        # Strut towers, bolt circle, centre cap, service fasteners.
        top=min(m.height(m.ax)-.092,z-.035)
        def tower(X):return (x,m.ax,top+X)
        m.lathe('paint',tower(0),(0,0,1),[(-.156,.138),(-.062,.128),(-.02,.124),(.002,.101),(.005,.06)],34)
        m.cyl('steel',tower(.001),tower(.014),.084,26)
        m.cyl('trim',tower(.013),tower(.023),.043,28)
        m.cyl('alloy',tower(.023),tower(.034),.016,6)
        if m.fine:
            for j in range(3):
                v=vec((.063*cos(j*2*pi/3),.063*sin(j*2*pi/3),0))
                m.cyl('chrome',v+vec(tower(.013)),v+vec(tower(.025)),.011,6)
            for j in range(8):
                a=m.cowl+.106+.128*j
                m.cyl('steel',(x+s*.073,a,.552),(x+s*.073,a,.579),.012,6)
            m.path('trim',[(x-.084*s,m.cowl+.035,.599),(x-.098*s,y-.12,.617),(x-.117*s,y+.015,.633),(x-.125*s,R,.493)],.011)
    # Radiator tank, cap, fins and flexible coolant hoses.
    rad=min(z-.04,m.height(R)-.098)
    m.box('steel',(0,R,.435),(.924,.079,.257),.022)
    m.box('alloy',(0,R,rad),(.948,.085,.042),.014)
    m.cyl('trim',(.236,R,rad),(.236,R,rad+.025),.029,28)
    m.cyl('amber',(.236,R,rad+.024),(.236,R,rad+.027),.018,22)
    if m.fine:
        for j in range(31):
            m.box('grille',(-.42+j*.028,R-.043,rad-.109),(.009,.008,.182))
        for i in range(2):
            x=-.212+i*.424
            m.lathe('black',(x,R-.065,rad-.124),(0,-1,0),[(-.024,.127),(.009,.127),(.009,.118),(-.024,.118)],29)
            for j in range(6):
                a=j*pi/3
                m.box('trim',(x+cos(a)*.057,R-.055,rad-.124+sin(a)*.057),(.11,.018,.034),.003,(0,-a,.1))
        m.path('rubber',[(.096,R-.019,rad),(.076,R-.131,rad+.003),(.171,y+.326,z-.086),(.145,y+.232,z-.11)],.027,13)
    # Battery, fluid reservoirs and ignition harnesses.
    a=y-.326
    m.box('black',(-.43,a,z-.142),(.208,.262,.202),.01)
    m.box('trim',(-.43,a,z-.033),(.22,.268,.023),.009)
    m.box('white',(-.43,a,z-.019),(.116,.069,.006))
    for s in [-1,1]:
        x=-.43+s*.061
        m.box('red' if s<0 else 'steel',(x,a-.085,z-.012),(.042,.034,.022),.006)
        m.path('rubber',[(x,a-.077,z-.009),(x,a-.118,z-.006),(-.382,a-.147,z-.047),(-.364,y-.192,z-.117)],.009)
    for i in range(2):
        x=.373+i*.114
        m.cyl('white',(x,a-.051,.503),(x,a-.051,z-.054),.045,22,.058)
        m.cyl('trim' if i else 'amber',(x,a-.051,z-.054),(x,a-.051,z-.032),.047,22)
    if m.fine:
        for j in range(3):
            m.path('steel',[(.389,a-.024,z-.119),(.33,a-.084,z-.071-j*.025),(.23,a-.107,z-.023-j*.021),(-.22,a-.107,z-.023-j*.021),(-.32,a-.082,z-.223)],.004)
    if m.fine:
        # Fan shroud, timing cover, expansion tank and accessible fasteners.
        m.box('trim',(0,R-.101,rad-.123),(.622,.124,.206),.031)
        m.box('steel',(0,R-.096,rad-.022),(.721,.083,.021),.009)
        for i in range(14):
            m.box('trim',(-.212+.032*i,R-.101,rad-.01),(.013,.061,.006))
        for s in (-1,1):
            m.path('rubber',[(s*.238,R-.093,rad-.065),(s*.237,R-.206,rad-.071),(s*.214,y+.322,z-.132),(s*.162,y+.194,z-.163)],.026,12)
            m.box('steel',(s*.235,y,.438),(.178,.173,.139),.025)
            m.box('trim',(s*.269,y+.253,.434),(.179,.206,.057),.018)
            for j in range(4):
                u=(j-1.5)*.031
                m.path('rubber',[(s*.321,a-.098,z-.116+u),(s*.338,a+.076,z-.117+u),(s*.35,y+.02,z-.139+u),(s*.357,y+.235,z-.114+u)],.006)
        m.box('white',(.446,R-.129,rad-.092),(.132,.171,.156),.022)
        m.cyl('trim',(.446,R-.117,rad-.019),(.446,R-.117,rad+.012),.038,18)
        m.path('trim',[(.42,R-.146,rad-.002),(.386,R-.065,rad+.018),(.281,R-.054,rad+.015),(.239,R-.021,rad+.019)],.007)
    # The same car can take a visually different long block when swapped.
    variants=[layout]
    if m.fine and m.s['drive']!='AWD' and m.id not in ('350z','mustang'):
        variants=list(dict.fromkeys([layout,'I4','V8']+(['I6'] if m.s['length']>4.3 else [])))
    for kind in variants:
        m.select('Engine '+kind)
        rotor=kind=='two-rotor';flat=kind=='flat-four';vshape=kind in ['V6','V8']
        count={'V6':3,'V8':4,'I4':4,'I6':6,'two-rotor':2,'flat-four':2}[kind]
        length=.627 if count==6 else .398 if rotor else .506 if vshape else .462
        def P(x,l,h):return (l,y-x,z+h) if trans else (x,y+l,z+h)
        def block(mat,x,l,h,dx,dl,dz,r=.008):
            m.box(mat,P(x,l,h),(dl,dx,dz) if trans else (dx,dl,dz),r if m.fine else 0)
        def roundbar(mat,a,b,r,n=14):
            m.cyl(mat,P(*a),P(*b),r,n)
        block('steel',0,0,-.153,.388 if vshape else .275,length+.04,.238,.032)
        if rotor:
            for j in [-1,1]:
                roundbar('alloy',(0,j*.081-.072,-.139),(0,j*.081+.061,-.139),.157,38)
            block('black',0,0,-.034,.312,.328,.073,.021)
            for i in range(3):
                u=-.105+.105*i
                m.path('alloy',[P(-.255,u,-.146),P(-.237,u,-.037),P(-.181,u,-.002),P(-.119,u,.004),P(-.072,u,.001)],.033,15)
            block('red',.112,0,.003,.079,.231,.029,.014)
        elif flat:
            for j in (-1,1):
                block('alloy',j*.225,0,-.152,.232,.374,.211,.037)
                block('red',j*.189,0,-.055,.125,.358,.067,.022)
                for u in [-.09,.09]:
                    m.path('red',[P(j*.216,u,-.107),P(j*.192,u,-.004),P(j*.097,u,.017),P(0,u,-.031)],.034,15)
            block('alloy',0,-.245,-.013,.456,.204,.056,.012)
            if m.fine:
                for j in range(28):block('trim',j*.014-.189,-.245,.017,.006,.161,.005,0)
        else:
            banks=(-1,1) if vshape else (0,)
            cover='red' if m.id in ('s13','s15','180sx','r32','r34','evo9','s2000','na') else 'alloy' if m.id in ('350z','ae86','supra','e36') else 'dash'
            for bank in banks:
                x=bank*.175
                width=.157 if vshape else .291
                block('alloy',x,0,-.082,width+.021,length+.024,.088,.024)
                block(cover,x,0,-.032,width,length,.083,.033)
                block('trim',x,0,.012,width*.434,length*.976,.014,.006)
                for side in (-1,1):
                    block(cover,x+side*width*.357,0,.006,width*.181,length*.93,.023,.011)
                for i in range(count):
                    off=(i/(count-1)-.5)*length*.794
                    if m.fine:
                        for side in (-1,1):
                            u=x+side*width*.357
                            roundbar('chrome',(u,off,.015),(u,off,.025),.008,6)
                        block('black',x,off,.019,.049,.045,.022,.003)
                        m.path('rubber',[P(x,off,.024),P(x+.038,off+.012,.028),P(x+.04,.377*length,.024)],.005)
                    for side in ([bank] if bank else [-1,1]):
                        reach=width*.5
                        m.path('chrome' if side<0 else 'steel',[P(x+reach*side*.82,off,-.073),P(x+reach*side*1.19,off,-.054),P(x+side*(reach+.082),off,-.041),P(x+side*(reach+.128),off,-.08),P(x+side*(reach+.153),off,-.171)],.031,14)
            cap=.185 if vshape else .099
            roundbar('black',(cap,length*.321,.016),(cap,length*.321,.044),.029,26)
            if vshape:
                block('trim',0,0,-.003,.162,length*.864,.065,.024)
                for j in range(count*2):
                    side=(-1)**j
                    off=length*(j/(count*2)-.5)*.637
                    m.path('alloy',[P(side*.115,off,-.049),P(side*.089,off,.021),P(side*.065,off,.027),P(0,off,.014)],.021,12)
            if m.fine:
                # Alternator and accessory drive.
                for x,h,r0 in [(-.113,-.145,.057),(.013,-.173,.074),(.116,-.086,.05)]:
                    roundbar('steel',(x,length*.487,h),(x,length*.56,h),r0)
                    roundbar('rubber',(x,length*.55,h),(x,length*.588,h),r0*.896)
                    roundbar('alloy',(x,length*.581,h),(x,length*.594,h),r0*.467)
        if m.fine:
            # Visible accessory belt and alternating crank/tensioner pulleys.
            if rotor or flat:
                for i in range(3):
                    x=(i-1)*.092
                    roundbar('trim',(x,.17,-.095),(x,.243,-.095),.045,26)
                    roundbar('steel',(x,.242,-.095),(x,.255,-.095),.027,18)
            else:
                depth=length*.566
                m.path('rubber',[P(x,depth,h) for x,h in [(-.152,-.112),(-.144,-.18),(-.019,-.235),(.057,-.229),(.151,-.111),(.146,-.053),(.116,-.042),(-.11,-.096),(-.152,-.112)]],.009,8)
    # These groups follow the actual selected modifications.
    m.select('Shock brace')
    for s in [-1,1]:
        m.cyl('chrome',(w*.63*s,m.ax,top+.021),(w*.489*s,m.ax-.152,z+.046),.017,16)
    m.cyl('alloy',(-w*.495,m.ax-.152,z+.046),(w*.495,m.ax-.152,z+.046),.018,26)
    m.select('Air box')
    m.box('trim',(-.39,y+.277,rad-.03),(.224,.273,.172),.033)
    for i in range(7):m.box('black',(-.39,y+.182+i*.03,rad+.058),(.208,.012,.011))
    m.select('Intake')
    m.pivots['Intake']=(-.411,y+.25,rad)
    m.path('trim',[(-.414,y+.245,rad+.005),(-.397,y+.179,rad+.036),(-.326,y+.142,z-.029),(-.245,y+.104,z-.057)],.037,16)
    m.cyl('red',(-.437,y+.352,rad-.009),(-.414,y+.245,rad+.005),.087,38,.049)
    for i in range(4):
        a=i/4
        m.cyl('steel',(-.437+.023*a,y+.352-.107*a,rad-.009+.014*a),(-.437+.023*a,y+.345-.107*a,rad-.009+.014*a),.088-.038*a,28)
    m.select('Turbo')
    turboZ=rad+.004-(.021 if m.id=='ae86' else 0)
    m.meta['turboPivot']=[.368,turboZ,-y-.167]
    m.pivots['Turbo']=(.368,y+.167,turboZ)
    axis=(0,1,0);p=(.368,y+.167,turboZ)
    m.lathe('alloy',p,axis,[(.037*sin(t*2*pi),.065+.036*cos(t*2*pi)) for t in seq(m.q(16,7))],36)
    m.cyl('steel',p,(p[0],p[1]+.06,p[2]),.049,24)
    m.cyl('black',(p[0],p[1]+.06,p[2]),(p[0],p[1]+.069,p[2]),.036,24)
    if m.fine:
        for j in range(8):
            a=j*pi/4
            m.cyl('chrome',(p[0],p[1]+.069,p[2]),(p[0]+.033*cos(a),p[1]+.072,p[2]+.033*sin(a)),.0025,5)
    m.select('Cooler')
    m.pivots['Cooler']=(0,R-.082,rad-.068)
    m.box('alloy',(0,R-.082,rad-.068),(.673,.074,.144),.014)
    for j in range(12):m.box('steel',(0,R-.082,rad-.134+j*.0116),(.637,.079,.005))
    m.select('Plumbing')
    for s in (-1,1):
        m.path('alloy',[(s*.143,y+.099,z-.096),(s*.245,y+.186,z-.042),(s*.304,y+.303,z-.022),(s*.296,y+.379,rad-.018),(s*.277,R-.086,rad-.054)],.031,18)
        m.cyl('black',(s*.301,y+.313,z-.021),(s*.299,y+.361,rad-.012),.034,16)
