# ska original en re mayor, 144 golpes por minuto (compás = 5/3 s): metales, órgano, guitarra, bajo caminante y batería; se frena como cinta cuando se va el internet
import numpy as np,wave,sys
SR=44100;D=38.33;N=int(SR*D);L=np.zeros(N+SR*3);Rr=np.zeros(N+SR*3);rg=np.random.default_rng(202)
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
def metal(m,d,br):
    t=T(d);env=np.minimum(1,t*60)*np.minimum(1,(d-t)*30);w=0;lo=-.5*np.exp(-30*t)
    for c in(-.06,.07):
        ph=2*np.pi*np.cumsum(f(m+c)*2**((lo+.12*np.sin(2*np.pi*5.5*t)*np.minimum(1,t*3))/12))/SR
        for k in range(1,13):
            if f(m)*k>12000:break
            w=w+np.sin(k*ph+c*20*k)*np.exp(-k*(.42-.24*br*np.exp(-2*t)))/k**.25
    return np.tanh(w*env*.5)
@memo
def organo(m,d):
    t=T(d);return sum(a*np.sin(2*np.pi*f(m)*k*t+k) for k,a in((1,1),(2,.7),(3,.5),(4,.3),(6,.15),(8,.12)))*np.minimum(1,t*400)*np.minimum(1,(d-t)*60)*(1+.15*np.sin(2*np.pi*6.5*t))*.5
@memo
def guit(m,d):
    n=int(SR/f(m));b=rg.uniform(-1,1,n);b=(b+np.roll(b,1))/2;o=np.zeros(int(SR*d))
    for i in range(0,len(o),n):
        k=min(n,len(o)-i);o[i:i+k]=b[:k];b=.986*(b+np.roll(b,1))/2
    t=T(d);return hp(o,1)[:len(t)]*2*np.minimum(1,(d-t)*80)
@memo
def bajo(m,d):
    t=T(d);w=sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(1.2+1.5*k)*t)*a for k,a in((1,1),(2,.55),(3,.3),(4,.12)));return np.tanh(1.6*w)*np.minimum(1,t*300)*np.minimum(1,(d-t)*30)
t=T(.3);KI=np.sin(2*np.pi*(50*t+3.4*(1-np.exp(-34*t))))*np.exp(-11*t)+hp(rg.standard_normal(len(t)),1)*np.exp(-300*t)*.3
t=T(.22);CA=hp(rg.standard_normal(len(t)),1)*np.exp(-20*t)*.9+np.sin(2*np.pi*(195*t+.5*(1-np.exp(-60*t))))*np.exp(-22*t)*.7
t=T(.06);HC=hp(rg.standard_normal(len(t)),3)*np.exp(-75*t)
t=T(.22);HA=hp(rg.standard_normal(len(t)),3)*np.exp(-14*t)*np.minimum(1,(.22-t)*40)
t=T(1.6);PL=hp(rg.standard_normal(len(t)),2)*np.exp(-3*t)
def tom(m):
    t=T(.3);return np.sin(2*np.pi*(f(m)*t+1.1*(1-np.exp(-40*t))))*np.exp(-10*t)+hp(rg.standard_normal(len(t)),1)*np.exp(-60*t)*.3
B=5/12;BAR=4*B
AC={'D':(38,[66,69,74]),'F#':(42,[66,70,73]),'Bm':(35,[66,71,74]),'G':(43,[67,71,74]),'A':(45,[64,69,73]),'Em':(40,[67,71,76])}
NB={'D':(0,4,7,9),'G':(0,4,7,9),'A':(0,4,7,4),'F#':(0,4,7,4),'Bm':(0,3,7,5),'Em':(0,3,7,5)}
def compas(n,a,a2=None,g=1,bat=1,sk=1,ba=1):
    z=n*BAR;a2=a2 or a
    for u in range(4):
        c=a if u<2 else a2;ro,ch=AC[c];i=NB[c][u if a==a2 else u%2*2]
        if ro+i>50:i-=12
        if ba: put(bajo(ro+i,B*.92),z+u*B,.3*g*ba)
        for m in ch:
            if sk: put(organo(m,.09),z+(u+.5)*B,.12*g*sk,.35);put(guit(m,.1),z+(u+.5)*B,.24*g*sk,-.4)
        if bat:
            put(HC,z+u*B,.5*bat,.25);put(HA,z+(u+.5)*B,.42*bat,.25)
            if u%2: put(CA,z+u*B,.55*bat)
            put(KI,z+u*B,(.75 if u%2==0 else .35)*bat)
def mel(n,ns,g=1,arm=1):
    for u,m,d in ns:
        x=n*BAR+u*B;q=round(d*B*.9,3);put(metal(m,q,1),x,.27*g,.1)
        if arm: put(metal(m-12,q,.6),x,.17*g,-.3)
def golpe(x,a,d=.18,g=1):
    for m in AC[a][1]: put(metal(m,d,1),x,.12*g,.2);put(metal(m-12,d,.8),x,.09*g,-.25)
    put(CA,x,.4*g);put(KI,x,.6*g)
M=[[(0,74,.5),(.5,78,.5),(1,81,1),(2.5,79,.5),(3,78,.5),(3.5,76,.5)],
   [(0,78,1),(1.5,73,.5),(2,70,.5),(2.5,73,.5),(3,78,1)],
   [(0,74,.5),(1,78,.5),(1.5,76,.5),(2,74,1),(3.5,71,.5)],
   [(0,79,.5),(.5,78,.5),(1,74,1),(2,76,.5),(2.5,73,.5),(3,69,1)],
   [(0,74,1),(1.5,81,.5),(2,86,1.5)]]
# 1: va bien y de pronto se frena
golpe(0,'D',.25);compas(0,'D');mel(0,[(.5,74,.5),(1,78,.5),(1.5,81,.5),(2,83,.5),(2.5,81,.5),(3,78,1)]);compas(1,'G','A');mel(1,[(0,79,.5),(.5,78,.5),(1,76,2)])
ST=5*B;i0=int(ST*SR);q=np.arange(int(.62*SR))/SR;pos=ST+.0+(q-q**2/(2*.62));pos=pos*SR
for ch in(L,Rr):
    s=np.interp(pos,np.arange(len(ch)),ch);ch[i0:]=0;ch[i0:i0+len(s)]=s*np.minimum(1,(.62-q)*12)
def pip(m,d=.09):
    t=T(d);return np.sign(np.sin(2*np.pi*f(m)*t))*np.minimum(1,t*900)*np.minimum(1,(d-t)*200)*.5
for k in range(3): put(pip(57-k*3,.13),ST+.62+k*.17,.16)
put(metal(55,.3,.1),3.3,.12);put(metal(54,.3,.1),3.62,.12);put(metal(53,.55,.1),3.95,.13) # trombón triste
for k,m in enumerate((60,60,57,57,53,53)): put(tom(m),4.375+k*B/4,.45+.03*k,-.4+.16*k)
# 2
compas(3,'D',None,1,1,1);mel(3,[(0,74,.5),(.5,74,.5),(1,78,1)],.8);golpe(6.25,'A',.3);put(PL,6.25,.25)
for n,a,c,m in((4,'F#',0,1),(5,'Bm',0,2),(6,'G','A',3),(7,'D',0,4)): compas(n,a,c or None);mel(n,M[m],.85)
# 3: más aire y luego sube
compas(8,'G',None,.9,.5,1);compas(9,'D',None,.95,.7,1);compas(10,'Em','G');compas(11,'A')
mel(8,[(1.5,74,.5),(2,79,.5),(2.5,83,1.5)],.7);mel(9,[(0,81,1.5),(1.5,78,.5),(2,74,2)],.7);mel(10,[(0,76,.5),(.5,79,.5),(1,83,1),(2,81,.5),(2.5,79,.5),(3,78,.5),(3.5,79,.5)],.8);mel(11,[(0,81,1.5),(2,85,.5),(2.5,83,.5),(3,81,1)],.85)
# 4
for n,a,c,m in((12,'D',0,0),(13,'F#',0,1),(14,'Bm',0,2),(15,'G','A',3),(16,'D','A',4)): compas(n,a,c or None);mel(n,M[m],.85 if n!=13 else .5)
# 5
for n,a,c in((17,'G',0),(18,'D','Bm'),(19,'Em','A')): compas(n,a,c or None,1.05,1.05)
mel(17,[(0,83,.5),(.5,83,.5),(1,79,.5),(1.5,83,.5),(2,86,1),(3,83,1)],.9);mel(18,[(0,81,.5),(.5,81,.5),(1,78,.5),(1.5,81,.5),(2,83,1),(3,78,1)],.9);mel(19,[(0,79,1),(1,76,.5),(1.5,79,.5),(2,81,.5),(2.5,83,.5),(3,85,1)],.95)
# 6
compas(20,'D',None,1.05,1.05);compas(21,'G','A',1.05,1.05);mel(20,M[0],1);mel(21,[(0,83,.5),(.5,81,.5),(1,79,1),(2,81,.5),(2.5,83,.5),(3,85,.5),(3.5,81,.5)],1)
for x,d in((22,.16),(22+.375,.16),(22.5,1.2)):
    golpe(x*BAR,'D',d,1.25);put(bajo(38,min(d*2,1.1)),x*BAR,.6);put(metal(86 if d>1 else 81,d,1),x*BAR,.17)
put(PL,22.5*BAR,.45);put(KI,22.5*BAR,.5)
# efectos
def corti(up):
    t=T(.45);e=np.sin(2*np.pi*(34*t+(26 if up else 20)*t*t))>.2;n=hp(rg.standard_normal(len(t)),1);return n*np.convolve(e*1.,np.ones(90)/90,'same')*np.sin(np.pi*t/.45)**.5*(1-.4*t/.45 if up else .4+.6*t/.45)
def metalazo():
    t=T(.5);return sum(np.sin(2*np.pi*a*t+a)*np.exp(-q*t) for a,q in((92,9),(213,14),(347,17),(561,22),(903,28)))*.4+hp(rg.standard_normal(len(t)),1)*np.exp(-28*t)
BJ,SU,MZ=corti(0),corti(1),metalazo()
for x in(3*BAR,8*BAR,12*BAR,17*BAR,20*BAR): put(BJ,x-.55,.42);put(MZ,x-.12,.5);put(SU,x+.08,.34)
def bip():
    t=T(.13);return (np.sin(2*np.pi*1760*t)+.3*np.sin(2*np.pi*3520*t))*np.minimum(1,t*500)*np.minimum(1,(.13-t)*60)
def camp(m,d=.7):
    t=T(d);return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(5+2*k)*t)*a for k,a in((1,1),(2.76,.45),(5.4,.2)))
for i in range(4): put(bip(),7.5+i*1.25,.3);put(camp(93),7.5+i*1.25+.38,.14,.4)
def pop_(m,d=.12):
    t=T(d);return np.sin(2*np.pi*(f(m)*t+300*t*t))*np.exp(-34*t)
for x,m in((2.45,64),(3.3,69),(5.9,67),(14.13,71),(20.5,67),(20.75,71),(20.9,74),(23.15,62),(25,76),(28.9,67),(29.3,71),(29.65,74),(29.77,78)): put(pop_(m),x,.35)
def fiu(d=.5,a=500,b=1500):
    t=T(d);fr=a+(b-a)*(t/d);return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.sin(np.pi*t/d)**1.5
def aire(d=.9):
    t=T(d);n=rg.standard_normal(len(t));return (np.convolve(n,np.ones(6)/6,'same')-np.convolve(n,np.ones(40)/40,'same'))*np.sin(np.pi*t/d)**2
for i in range(3): put(camp(81+[0,5,9][i],.5),14.4+i*.14,.2)
AI=aire();LA=[35*B+.6+i*B*1.5 for i in range(4)]
for i,x in enumerate(LA): put(AI,x,.15,-.4);put(fiu(.45,500+80*i,1100+120*i),x,.07,-.3);put(pop_(50),x+1.48,.55,.2);put(camp(86+[0,2,4,7][i],.6),x+1.5,.17,.3)
put(fiu(.3,1900,700),6.2-.3,.08)
t=T(.05);CL=hp(rg.standard_normal(len(t)),1)*np.exp(-120*t)
put(CL,22.5,.9,-.3);put(CL,22.5+B*1.5,.9,.3);put(fiu(.55,400,1200),22.8,.13,-.1);put(pop_(48,.2),23.4,.6,-.3)
for k in range(2): put(pip(49,.1),22.5+B*1.5+.05+k*.13,.14,.3)
for k in range(3): put(camp(98,.5),25+k*.12,.13,.3)
for i in range(10): put(pop_(62+[0,2,4,7,9,12,14,16,19,24][i]),20*BAR+.55+i*B/4+.42,.38,-.4+.08*i)
x=np.stack([L,Rr],1)[:N];x=np.tanh(x*1.1/np.percentile(abs(x),99.7)*.9);x*=.66/abs(x).max();q=int(.5*SR);x[-q:]*=np.linspace(1,0,q)[:,None]
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
