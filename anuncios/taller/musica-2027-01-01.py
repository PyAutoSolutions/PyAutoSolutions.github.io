# chachachá original en sol mayor, 120 golpes por minuto (compás = 2 s): flauta, piano, violines, güiro y congas
import numpy as np,wave,sys
SR=44100;D=38.0;N=int(SR*D);L=np.zeros(N+SR*3);Rr=np.zeros(N+SR*3);rg=np.random.default_rng(101)
def put(x,t,g=1,pan=0):
    i=int(t*SR)
    if i<0 or i>=N:return
    x=x[:len(L)-i];L[i:i+len(x)]+=x*g*(1-pan)**.5;Rr[i:i+len(x)]+=x*g*(1+pan)**.5
T=lambda d:np.arange(int(SR*d))/SR
f=lambda m:440*2**((m-69)/12)
def hp(n,k=2):
    for _ in range(k): n=np.diff(n,prepend=0)*.6
    return n
C={}
def memo(fn):
    def w(*a):
        k=(fn.__name__,)+a
        if k not in C:C[k]=fn(*a)
        return C[k]
    return w
@memo
def piano(m,d):
    t=T(d);w=0
    for k in range(1,13):
        fr=f(m)*k*(1+.0003*k*k)**.5
        if fr>14000:break
        for de in(-.0006,.0006): w=w+np.sin(2*np.pi*fr*(1+de)*t+k)*np.exp(-(2.2+.5*k)*t)/k**1.15*abs(np.sin(np.pi*k*.13))
    return (w+hp(rg.standard_normal(len(t)),1)*np.exp(-200*t)*.1)*np.minimum(1,t*700)*np.minimum(1,(d-t)*30)
@memo
def flauta(m,d):
    t=T(d);vib=.16*np.sin(2*np.pi*5.4*t)*np.minimum(1,t*3);ba=-.5*np.exp(-45*t);ph=2*np.pi*np.cumsum(f(1.0*m)*2**((vib+ba)/12))/SR
    so=np.convolve(rg.standard_normal(len(t)),np.ones(5)/5,'same')
    return (np.sin(ph)+.32*np.sin(2*ph+.3)+.13*np.sin(3*ph)+.04*np.sin(4*ph)+so*(.05+.35*np.exp(-40*t)))*np.minimum(1,t*45)*np.minimum(1,(d-t)*22)*(1+.1*np.sin(2*np.pi*5.4*t))
@memo
def cuerdas(m,d):
    t=T(d);w=0
    for de in(-.07,0,.08):
        ph=2*np.pi*np.cumsum(f(m+de)*2**(.1*np.sin(2*np.pi*(5.3+de*4)*t)/12))/SR
        for k in range(1,11):
            if f(m)*k>11000:break
            w=w+np.sin(k*ph+k*de*30)/k**1.3
    return w*np.minimum(1,t*22)*np.minimum(1,(d-t)*14)*.33
@memo
def bajo(m,d):
    t=T(d);w=sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(1.6+1.7*k)*t)*a for k,a in((1,1),(2,.5),(3,.25),(4,.1)));return np.tanh(1.5*w)*np.minimum(1,t*300)*np.minimum(1,(d-t)*25)
def conga(m,q,ta=0):
    t=T(.35);return np.sin(2*np.pi*(f(m)*t+.9*(1-np.exp(-60*t))))*np.exp(-q*t)+hp(rg.standard_normal(len(t)),1)*np.exp(-90*t)*(.3+ta)
TU=conga(50,11);AB=conga(57,14);TAP=conga(62,38,1);SE=conga(60,50,.3)
def guiro(d,r):
    t=T(d);tr=(np.sin(2*np.pi*(r*t+20*t*t))>.55)*1.;n=hp(rg.standard_normal(len(t)),2);return n*np.convolve(tr,np.ones(50)/50,'same')*np.sin(np.pi*np.minimum(1,t/d))**.5
GL=guiro(.36,62);GC=guiro(.1,80)
def cencerro(g=1):
    t=T(.25);return (np.sign(np.sin(2*np.pi*562*t))+np.sign(np.sin(2*np.pi*845*t)))*np.exp(-22*t)*.35
CE=cencerro()
def timbal(m):
    t=T(.3);return np.sin(2*np.pi*(f(m)*t+.5*(1-np.exp(-50*t))))*np.exp(-13*t)+hp(rg.standard_normal(len(t)),1)*np.exp(-45*t)*.5
AC={'G':(43,[55,59,62,67]),'C':(48,[55,60,64,67]),'D7':(50,[54,60,62,66]),'Em':(40,[55,59,64,67]),'Am':(45,[57,60,64,69])}
b=.5
def compas(z,a,a2=None,g=1,per=1,pi=1):
    a2=a2 or a;ro,ch=AC[a];r2,c2=AC[a2]
    for u,m,d in((0,ro,.7),(1.5,ro+7 if ro<45 else ro-5,.45),(2,r2,.7),(3,r2+7 if r2<45 else r2-5,.45),(3.5,r2,.2)): put(bajo(m,d),z+u*b,.55*g)
    if pi: # montuno
        for u,i in((0,(0,2)),(.5,(1,)),(1,(3,)),(1.5,(0,2)),(2,(1,)),(2.5,(3,)),(3,(0,2)),(3.5,(1,))):
            c=ch if u<2 else c2
            for k in i:
                put(piano(c[k]+12,.3),z+u*b,.13*g*pi,-.35);put(piano(c[k]+24,.3),z+u*b,.08*g*pi,-.2)
    if per:
        for u in range(4):
            if u%2==0: put(GL,z+u*b,.5*per,.4)
            else: put(GC,z+u*b,.55*per,.4);put(GC,z+(u+.5)*b,.55*per,.4)
            put(CE,z+u*b,(.13 if u%2==0 else .09)*per,.25)
        for u,x,q in((0,SE,.25),(.5,SE,.18),(1,TAP,.5),(1.5,SE,.2),(2,SE,.25),(2.5,SE,.18),(3,AB,.55),(3.5,AB,.6)): put(x,z+u*b,q*per,-.3)
        put(TU,z+1.5*b,.3*per,-.3)
def chas(z,a,g=1): # «cha, cha, chá»: golpes 4, 4 y medio, 1
    for u,q in((3,.8),(3.5,.8),(4,1)):
        for m in AC[a][1]: put(cuerdas(m+12,.2 if u<4 else .32),z+u*b,.09*g*q,.3)
        put(timbal(62 if u<4 else 57),z+u*b,.3*g*q,.1)
def mel(z,notas,g=1,oc=0): # (golpe, nota, golpes)
    for u,m,d in notas: put(flauta(m+oc,d*b*.93),z+u*b,.2*g,.08)
def cama(z,a,d,g=1):
    for i,m in enumerate(AC[a][1]): put(cuerdas(m+12,d),z,.045*g,-.5+.33*i)
M=[[(0,74,.5),(.5,76,.5),(1,79,1),(2.5,78,.5),(3,79,.5),(3.5,83,.5)],[(0,81,1),(1.5,79,.5),(2,76,1),(3,74,.5),(3.5,76,.5)],[(0,78,.5),(.5,79,.5),(1,81,1),(2.5,84,.5),(3,83,.5),(3.5,81,.5)],[(0,79,1.5),(2,86,.5),(2.5,83,.5),(3,79,1)]]
M2=[[(0,88,1),(1,86,.5),(1.5,84,.5),(2,83,1),(3,79,1)],[(0,81,.5),(.5,83,.5),(1,84,1),(2,81,1),(3,78,1)],[(0,79,.5),(.5,83,.5),(1,86,1.5),(3,84,.5),(3.5,83,.5)],[(0,81,1),(1.5,78,.5),(2,81,.5),(2.5,84,.5),(3,86,1)]]
# 1 (0 a 5): piano solo y luego la percusión
compas(0,'G',None,.9,.35);compas(2,'C','D7',1,1);mel(0,[(0,79,.5),(.5,83,.5),(1,86,1),(2.5,83,.5),(3,79,.5)],.8)
mel(3,[(0,84,.25),(.25,83,.25),(.5,81,.25),(.75,79,.25),(1,78,1)],.7)
for u in(0,.5,1,1.25,1.5,1.75): put(timbal(57+int(u*4)),4+u*b,.35)
for m in AC['D7'][1]: put(piano(m+12,.8),4,.13)
put(bajo(38,.8),4,.55)
# 2 (5 a 13): cuatro compases
for i,(a,c) in enumerate((('G',0),('C','Am'),('D7',0),('G','D7'))):
    z=5+2*i;compas(z,a,c or None);mel(z,M[i],1);cama(z,a,1.0);cama(z+1,c or a,.95)
    if i in(1,3): chas(z-.0,a if not c else c,.8)
# 3 (13 a 19): corre
for i,(a,c) in enumerate((('Em',0),('C','D7'),('G','D7'))):
    z=13+2*i;compas(z,a,c or None,1.05);mel(z,[M2[0],M2[1],M2[3]][i],.95)
    for u in np.arange(0,4,.5): put(GC,z+u*b+.125,.3,.5);put(SE,z+u*b+.25,.25,-.4)
    if i: chas(z,c,.7)
# 4 (19 a 27): arrullo mientras duerme y luego despierta
compas(19,'Em',None,.6,.25,.6);cama(19,'Em',1.9,1.5);mel(19,[(0,76,2),(2.5,79,1.5)],.6);put(bajo(45,.5),21,.5);cama(21,'Am',.6,1.3)
for k in range(8): put(timbal(55+k),21.5+k*.1875,.18+.03*k)
for i,(a,c) in enumerate((('C','D7'),('G','C'))):
    z=23+2*i;compas(z,a,c);mel(z,[M2[1],M2[2]][i],1);cama(z,a,1);cama(z+1,c,.95)
chas(23,'G',1)
# 5 (27 a 32)
for i,(a,c) in enumerate((('G',0),('C','Am'))):
    z=27+2*i;compas(z,a,c or None,1.05);mel(z,M[i],1,0);mel(z,M[i],.35,12);chas(z,a,.8)
compas(31,'D7',None,.9);mel(31,[(0,78,.5),(.5,81,.5),(1,84,1)],.9)
# 6 (32 a 38)
for i,(a,c) in enumerate((('C','D7'),('G','D7'))):
    z=32+2*i;compas(z,a,c);mel(z,[M2[0],M[2]][i],1);cama(z,a,1);cama(z+1,c,.95)
chas(34,'G',1.1)
for u,q in((0,.9),(1,.75),(1.5,.75),(2,1.1)):
    x=36+u*b;la=u==2
    for m in(55,59,62,67,71,74): put(piano(m,1.5 if la else .3),x,.15*q);put(cuerdas(m+12,.9 if la else .2),x,.04*q,.3)
    put(bajo(43,1.2 if la else .3),x,.6*q);put(timbal(55),x,.5*q);put(CE,x,.15);put(flauta(91 if la else 86,.8 if la else .2),x,.13*q)
# efectos
def espuma():
    t=T(1.1);n=rg.standard_normal(len(t));n=np.convolve(n,np.ones(9)/9,'same')-np.convolve(n,np.ones(60)/60,'same');return n*np.sin(np.pi*t/1.1)**2*1.6
def burbuja(m):
    t=T(.1);return np.sin(2*np.pi*(f(m)*t+1500*t*t))*np.exp(-36*t)*np.minimum(1,t*400)
ES=espuma()
for x in(5,13,19,27,32):
    put(ES,x-.55,.6)
    for k in range(9): put(burbuja(70+(k*5)%17),x-.45+k*.1,.16,-.7+.17*k)
def splash():
    t=T(.8);n=rg.standard_normal(len(t));return (np.convolve(n,np.ones(14)/14,'same')*2.2*np.exp(-5*t)+np.sin(2*np.pi*(90*t-30*t*t))*np.exp(-9*t)*.8)*np.minimum(1,t*120)
put(splash(),2.2,.85)
def guau(m,d=.17): # ladrido de juguete: diente de sierra con dos formantes
    t=T(d);fr=f(m)*(1+.5*np.sin(np.pi*np.minimum(1,t/d*1.1)));ph=2*np.pi*np.cumsum(fr)/SR;w=0
    for k in range(1,22):
        h=fr*k;w=w+np.sin(k*ph)/k**.6*(np.exp(-((h-850)/260)**2)+.7*np.exp(-((h-1500)/350)**2)+.12)*(h<9000)
    return (w+.25*hp(rg.standard_normal(len(t)),1))*np.minimum(1,t*120)*np.minimum(1,(d-t)*22)*.42
for x,m,p in((1.0,60,-.2),(1.25,60,-.2),(3.0,55,.4),(3.25,55,.4),(6.6,64,-.5),(7.4,58,.5),(9.05,60,0),(9.9,55,-.5),(10.1,66,0),(14,60,-.3),(14.25,60,-.3),(21.8,67,-.4),(25.5,67,.4),(25.75,67,.4),(28.5,55,-.6),(28.75,60,-.2),(29,67,.2),(29.25,64,.6),(35,60,0),(35.25,60,0)): put(guau(m),x,.3,p)
def toing():
    t=T(.4);return np.sin(2*np.pi*(180*t+30*np.sin(2*np.pi*9*t)/9))*np.exp(-9*t)
put(toing(),8.15,.5)
def pop_(m):
    t=T(.12);return np.sin(2*np.pi*(f(m)*t+300*t*t))*np.exp(-38*t)
for i in range(6): put(pop_(67+[0,2,4,7,9,12][i]),5.3+i*.07,.25)
for x,m in((.55,72),(2.8,67),(15.35,76),(19.95,65),(21.55,69),(23.15,74),(24.75,79),(27.6,67),(27.9,71),(28.35,74),(28.47,79)): put(pop_(m),x,.4)
def camp(m,d=.9):
    t=T(d);return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(5+2*k)*t)*a for k,a in((1,1),(2.76,.45),(5.4,.2)))
for i,m in enumerate((86,91)): put(camp(m),15.75+i*.14,.16)
for i,m in enumerate((79,83,86,91)): put(camp(m),25.35+i*.07,.12)
for i in range(10): put(burbuja(74+i),33.15+i*.08,.35,-.4+.08*i)
x=np.stack([L,Rr],1)[:N];x=np.tanh(x*1.1/np.percentile(abs(x),99.7)*.9);x*=.66/abs(x).max();q=int(.6*SR);x[-q:]*=np.linspace(1,0,q)[:,None]
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
