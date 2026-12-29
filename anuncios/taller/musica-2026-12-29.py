# cumbia original en la menor, 100 golpes por minuto
import numpy as np,wave,sys
SR=44100;D=34.8;N=int(SR*D);L=np.zeros(N+SR*3);Rr=np.zeros(N+SR*3);rg=np.random.default_rng(29)
def put(x,t,g=1,pan=0):
    i=int(t*SR)
    if i<0 or i>=N:return
    x=x[:len(L)-i];L[i:i+len(x)]+=x*g*(1-pan)**.5;Rr[i:i+len(x)]+=x*g*(1+pan)**.5
T=lambda d:np.arange(int(SR*d))/SR
f=lambda m:440*2**((m-69)/12)
def filtro(n,a):
    o=np.zeros_like(n);y=0
    for i in range(len(n)): y+=a*(n[i]-y);o[i]=y
    return o
t=T(.3);kick=np.sin(2*np.pi*(50*t+4*(1-np.exp(-30*t))))*np.exp(-10*t)
def guiro(d):
    t=T(d);n=rg.standard_normal(len(t));n=n-filtro(n,.35);return n*(.25+.75*(np.sin(2*np.pi*62*t)>0))*np.minimum(1,t*60)*np.exp(-3*t/d)*.22
gl,gc=guiro(.26),guiro(.1)
t=T(.16);cen=(np.sign(np.sin(2*np.pi*562*t))+np.sign(np.sin(2*np.pi*845*t)))*np.exp(-24*t)*.2
def tambor(m,d=.28):
    t=T(d);return (np.sin(2*np.pi*(f(m)*t+2.2*(1-np.exp(-40*t))))*np.exp(-13*t)+rg.standard_normal(len(t))*np.exp(-120*t)*.25)
def bajo(m,d=.42):
    t=T(d);w=np.sin(2*np.pi*f(m)*t)+.4*np.sin(4*np.pi*f(m)*t)+.15*np.sin(6*np.pi*f(m)*t);return np.tanh(1.6*w)*np.minimum(1,(d-t)*25)*(1-np.exp(-250*t))
def acord(m,d):  # lengüetas desafinadas, como acordeón
    t=T(d);w=0
    for c in(-.09,.09):
        for k in range(1,9): w=w+np.sin(2*np.pi*f(m+c)*k*t+k)/k**(1.1 if k%2 else 1.5)
    return w*np.minimum(1,t*70)*np.minimum(1,(d-t)*30)*(1+.08*np.sin(2*np.pi*5.5*t))*.4
B=.6
CH=[(45,[69,72,76]),(50,[69,74,77]),(43,[67,71,74]),(48,[67,72,76]),(45,[69,72,76]),(50,[69,74,77]),(40,[68,71,76]),(45,[69,72,76])]
MEL=[[(0,76,.4),(.75,76,.2),(1,77,.2),(1.5,76,.4),(2.5,72,.3),(3,69,.6)],[(0,74,.4),(.75,74,.2),(1,76,.2),(1.5,77,.4),(2.5,74,.3),(3,69,.6)],
[(0,71,.3),(.5,74,.3),(1,79,.5),(2,77,.3),(2.5,76,.3),(3,74,.6)],[(0,76,.4),(.75,74,.2),(1,72,.4),(2,76,.3),(2.5,79,.3),(3,76,.6)],
[(0,81,.4),(.75,81,.2),(1,79,.2),(1.5,76,.4),(2.5,72,.3),(3,76,.6)],[(0,77,.4),(.75,77,.2),(1,76,.2),(1.5,74,.4),(2.5,77,.3),(3,81,.6)],
[(0,80,.3),(.5,76,.3),(1,71,.4),(2,74,.3),(2.5,76,.3),(3,80,.6)],[(0,81,.5),(1,76,.3),(1.5,72,.3),(2,69,.8)]]
nb=int(D/(4*B))+1
for b in range(nb):
    ro,ch=CH[b%8];t0=b*4*B
    for q in range(4):
        x=t0+q*B
        if x>=33:break
        intro=x<4.8;fin=x>=32.4
        if not fin:
            put(gl if q%2==0 else gl*.8,x,.75,.35);put(gc,x+B/2,.6,.35);put(gc,x+B*.75,.7,.35)
            put(cen,x,.32 if q%2==0 else .2,-.35)
        if not intro and not fin:
            put(kick,x,.8 if q%2==0 else .55)
            for k in(.5,.75): put(tambor(57 if q%2 else 62),x+k*B,.34,-.2)
            if q in(1,3):
                for n in ch: put(acord(n-12,.16),x+B/2,.035,.4);put(acord(n-12,.16),x,.03,.4)
        elif intro: put(kick,x,.5 if q%2==0 else .25)
    if t0<32.4:
        for q,iv in((0,0),(2,7),(3,12)): put(bajo(ro+iv if ro+iv<56 else ro+iv-12),t0+q*B,.42)
    if t0>=2.4 and t0<32:
        for q,m,d in MEL[b%8]:
            if t0+q*B<32.3: put(acord(m,d),t0+q*B,.12,-.1);put(acord(m-12 if b%4==3 else m+12,d*.8),t0+q*B+.012,.03,.3)
# motor que pasa en cada cambio de escena y claxon
def motor(d=1.0):
    t=T(d);n=filtro(rg.standard_normal(len(t)),.08)*3;h=np.sign(np.sin(2*np.pi*(62*t+22*t*t)))*.12;return (n+h)*np.sin(np.pi*t/d)**2
M=motor()
def claxon(d):
    t=T(d);return sum(np.sin(2*np.pi*f(m)*k*t)/k for m in(69,73) for k in(1,2,3))*np.minimum(1,t*120)*np.minimum(1,(d-t)*60)*.3
for i,x in enumerate((4.8,7.2,14.4,20.4,25.2,30.0)): put(M,x-.5,.55,(-.4 if i%2 else .4))
put(claxon(.12),5.75,.16);put(claxon(.2),5.95,.16)
def pop(m):
    t=T(.12);return np.sin(2*np.pi*(f(m)*t+300*t*t))*np.exp(-38*t)
def camp(m):
    t=T(1.5);return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(2.2+k)*t)/k for k in(1,2.01,3.02))
for i in range(8): put(pop(76+i),9.95+i*.06+.25,.3)
for i,x in enumerate((11.25,11.75,12.2,12.8)): put(camp(81+[0,3,7,12][i]),x,.1)
for i in range(17): put(tambor(50),15.35+i*.045,.2)
for i in range(9): put(tambor(55+i),17.35+i*.1,.3)
t=T(.3);z=np.sign(np.sin(2*np.pi*104*t))*np.exp(-7*t)*.3
put(z,15.9,.45);put(z,16.1,.45)
for x,m in((1.0,88),(2.7,84),(18.35,84),(18.55,88),(22.05,88),(22.17,93),(23.65,93),(23.77,88),(25.8,76),(26.05,81),(26.4,84),(26.55,88),(31.7,93)): put(camp(m),x,.14)
for i in range(10): put(pop(72+i),30.95+i*.075,.3)
for m in(45,57,69,72,76,81): put(acord(m,1.3),32.4,.1);t=T(2);put(np.sin(2*np.pi*f(m)*t)*np.exp(-2*t),32.4,.1)
put(kick,32.4,1);put(cen,32.4,.5)
x=np.stack([L,Rr],1)[:N];x=np.tanh(x*1.2);x*=.86/abs(x).max();e=int(.5*SR);x[-e:]*=np.linspace(1,0,e)[:,None]
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
