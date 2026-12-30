# mambo original en fa mayor, 120 golpes por minuto
import numpy as np,wave,sys
SR=44100;D=38.0;N=int(SR*D);L=np.zeros(N+SR*3);Rr=np.zeros(N+SR*3);rg=np.random.default_rng(30)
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
    t=T(d+.25);w=0
    for k in range(1,9): w=w+np.sin(2*np.pi*f(m)*k*(1+.0004*k*k)*t+k*.7)*np.exp(-(2.2+.9*k)*t)/k**1.05
    return w*np.minimum(1,t*500)*np.where(t<d,1,np.exp(-22*(t-d)))
@memo
def metal(m,d,ab):
    t=T(d);w=0;env=np.minimum(1,t*45)*np.minimum(1,(d-t)*28)
    for c in(-.07,0,.08):
        for k in range(1,12): w=w+np.sin(2*np.pi*f(m+c)*k*t+c*40*k+.02*k*np.sin(2*np.pi*5.5*t))*np.exp(-k*(.34-.2*ab*env*np.exp(-1.5*t)))/k**.35
    return w*env*.3
@memo
def bajo(m,d):
    t=T(d);w=np.sin(2*np.pi*f(m)*t)+.45*np.sin(4*np.pi*f(m)*t)*np.exp(-5*t)+.2*np.sin(6*np.pi*f(m)*t)*np.exp(-9*t);return np.tanh(1.5*w)*np.exp(-1.6*t)*np.minimum(1,(d-t)*30)*np.minimum(1,t*300)
def conga(m,d=.3,s=0):
    t=T(d);return np.sin(2*np.pi*(f(m)*t+1.4*(1-np.exp(-60*t))))*np.exp(-(12+s*18)*t)+rg.standard_normal(len(t))*np.exp(-(160-s*90)*t)*(.2+.5*s)
CO,CA,CS=conga(53,.4),conga(58),conga(62,.15,1)
def camp(a,d=.22):
    t=T(d);return (np.sign(np.sin(2*np.pi*a*t))+.7*np.sign(np.sin(2*np.pi*a*1.51*t)))*np.exp(-20*t)*.3
CB1,CB2=camp(540),camp(790,.14)
t=T(.09);CLV=np.sin(2*np.pi*2450*t)*np.exp(-55*t)
t=T(.07);SH=hp(rg.standard_normal(len(t)))*np.sin(np.pi*t/.07)**2
t=T(.3);K=np.sin(2*np.pi*(48*t+3.6*(1-np.exp(-32*t))))*np.exp(-10*t)
def timbal(m):
    t=T(.35);return np.sin(2*np.pi*(f(m)*t+.8*(1-np.exp(-50*t))))*np.exp(-11*t)+hp(rg.standard_normal(len(t)),1)*np.exp(-26*t)*.7
TB=[timbal(m) for m in(67,64,60,57)]
def plat(d=1.6):
    t=T(d);return hp(rg.standard_normal(len(t)),3)*np.exp(-3*t)
PL=plat()
B=.5
# fa, si bemol, do7, fa / re menor, sol menor, do7, fa
AC=[(41,[69,72,77]),(46,[70,74,77]),(48,[70,72,76]),(41,[69,72,77]),(38,[69,74,77]),(43,[70,74,79]),(48,[70,72,76]),(41,[69,72,77])]
MON=[0,1,1.5,2.5,3,3.5]            # tumbao de piano
TOP=[2,0,1,2,0,1]
def ritmo(a,b,full=1):
    q=a
    while q<b-1e-6:
        k=int(round((q%2)/.25)) # corcheas dentro del compás
        put(SH,q,.5 if k%2==0 else .32,.5)
        c=[CS,None,CS,CS,None,CS,CO,CO][k%8]
        if k%8==2 or k%8==3: c=CA if k%8==3 else CS
        if c is not None: put(c,q,.42,-.35)
        if full:
            if k%2==0: put(CB1 if k%4==0 else CB2,q,.3 if k%4==0 else .2,.25)
        q+=.25
    for z in np.arange(np.ceil(a/4)*4-4,b,4):  # clave 2-3
        for u in(.5,1,2,2.75,3.5):
            if a<=z+u<b-1e-6: put(CLV,z+u,.3,-.5)
def armonia(a,b,g=1,off=8):
    z=a
    while z<b-1e-6:
        ro,ch=AC[int((z-off)//2)%8]
        for u,iv in((0,0),(.75,7),(1.5,12)):
            if z+u<b: put(bajo(ro+iv if ro+iv<54 else ro+iv-12,.55),z+u,.5*g)
        for u,n in zip(MON,TOP):
            x=z+u*B
            if x<b:
                put(piano(ch[n],.2),x,.12*g,.2);put(piano(ch[n]+12,.2),x,.09*g,.35);put(piano(ch[(n+1)%3]-12,.2),x+.0,.07*g,-.1)
        z+=2
# 1: la cuesta. Bajo que sube y platillo de suspenso
for i,(x,m) in enumerate(((0,41),(.5,45),(1.25,46),(2.0,48),(2.75,50),(3.5,52))):
    put(bajo(m,.45),x,.6);put(piano(m+24,.3),x,.16);put(piano(m+31,.3),x+.25,.1,.3)
    if i>1: put(K,x,.7);put(TB[3],x,.25)
q=0
while q<3.9: put(SH,q,.4,.4);put(CLV,q,.18,-.4) if (q*2)%1==0 else None;q+=.25
for j,(m,x) in enumerate(((68,4.0),(67,4.22),(66,4.44))): put(metal(m,.2 if j<2 else .5,1),x,.12);put(metal(m-12,.2 if j<2 else .5,1),x,.1)
# 2: percusión y un piano que pregunta
ritmo(5,8,0)
for x in(5,5.5,6,6.5,7,7.5): put(K,x,.5)
for x,m in((5.25,65),(5.5,69),(5.75,72),(6.25,65),(6.5,70),(6.75,74),(7.25,64),(7.5,70)): put(piano(m,.25),x,.17);put(piano(m+12,.25),x,.1,.3)
for i,x in enumerate((7.5,7.625,7.75,7.875)): put(TB[i],x,.45,(-.3+i*.2))
# 3 y 4: mambo completo
def mambo(a,b):
    ritmo(a,b);armonia(a,b)
    for x in np.arange(a,b,B): put(K,x,.5 if (x*2)%2==0 else .28)
mambo(8,20.5)
# metales: preguntas y respuestas
FR=[[(0,77,.2),(.5,77,.12),(.75,81,.3)],[(0,82,.2),(.5,81,.12),(.75,77,.3)],[(0,79,.2),(.5,76,.12),(.75,72,.25),(1.25,76,.2)],[(0,77,.5)],
    [(0,81,.2),(.5,81,.12),(.75,77,.3)],[(0,79,.2),(.5,82,.12),(.75,79,.3)],[(0,76,.2),(.25,79,.12),(.5,82,.2),(1,84,.3)],[(0,81,.12),(.25,77,.4)]]
def frase(z,k,g=1):
    for u,m,d in FR[k%8]:
        put(metal(m,d,1),z+u,.12*g,-.15);put(metal(m-4 if k%4!=2 else m-3,d,1),z+u,.07*g,.35);put(metal(m-12,d,1),z+u,.08*g,.1)
for z in(12,14,16,18): frase(z,int((z-8)/2))
# semana 5: corte
ch=[65,68,71,74]
for m in ch: put(metal(m,.5,1),20.5,.08);put(piano(m-12,1.2),20.5,.14)
put(PL,20.5,.35);put(K,20.5,.8)
for x in np.arange(21,23,.5): put(bajo(36 if x%1 else 41,.4),x,.5);put(CLV,x,.3,-.4);put(SH,x+.25,.4,.4)
for i,x in enumerate(np.arange(23,24,.125)): put(TB[(3-i//2)%4],x,.22+.04*i,(-1)**i*.3);put(bajo(41+i,.12),x,.35)
# 5 y 6: triunfo
put(PL,24,.5);mambo(24,36)
for z in range(24,36,2): frase(z,int((z-24)/2)%8 if z<32 else [4,5][int((z-32)/2)],1.1 if z<28 else .8)
# cierre
for x,g in((36,1),(36.25,.8),(36.75,1.1)):
    for m in(65,69,72,77,81): put(metal(m,.14 if x<36.7 else .9,1),x,.08*g)
    for m in(41,53,65,69,72): put(piano(m,.2 if x<36.7 else 1.4),x,.13*g)
    put(K,x,.9);put(bajo(41,.3 if x<36.7 else 1.1),x,.6)
put(PL,36.75,.5)
# efectos
def moneda(m=88,d=.7):
    t=T(d);return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(6+2*k)*t)*a for k,a in((1,1),(2.76,.5),(5.4,.25)))
MO=[moneda(m) for m in(84,86,88,89,91,93,96)]
def volado(d=.95):  # moneda que gira en el aire
    t=T(d);w=np.zeros(len(t))
    for i in range(9):
        a=int(d*SR*(i/9)**.8);x=MO[min(6,i//2+2)][:len(w)-a];w[a:a+len(x)]+=x*(.2+.05*i)
    n=hp(rg.standard_normal(len(t)),1)*np.sin(np.pi*t/d)**2*.3;return w+n
V=volado()
for i,x in enumerate((5,8,16,24,27.5,32.5)): put(V,x-.5,.26,(-.2 if i%2 else .2))
def sube(d=.35,s=1):
    t=T(d);return np.sin(2*np.pi*(320*t+s*650*t*t))*np.sin(np.pi*t/d)*.6
for x in(.75,1.5,2.25,3.0,24.55,25.2,25.85): put(sube(),x,.2)
for i in range(3): put(MO[2+i],25.05+i*.65,.22)
def hoja():
    t=T(.3);return hp(rg.standard_normal(len(t)),1)*np.sin(np.pi*t/.3)**3
for x in(6.15,6.55,6.9): put(hoja(),x,.45,.2)
for i in range(5): put(TB[i%4],8.9+i*.1,.16);put(MO[i],10.5+i*.07,.13)
for x in(9.5,9.7,9.9,10.1): put(MO[5],x,.1)
def pop_(m):
    t=T(.12);return np.sin(2*np.pi*(f(m)*t+300*t*t))*np.exp(-38*t)
for x in(12.8,13.3,18.75): put(pop_(74),x,.4)
for x in(14.35,19.8): put(CLV,x,.5);put(pop_(66),x,.3)
put(MO[4],14.5,.22);put(MO[6],14.6,.22)
for i in range(13): put(MO[i%7],17.05+i*.06,.09,-.5+i/13);put(pop_(70+i),18.08+i*.13,.16)
t=T(.4);z=np.sign(np.sin(2*np.pi*98*t))*np.exp(-6*t)*.3
for x in(4.0,21.05): put(z,x,.4)
for x in(26.35,26.45,26.55): put(MO[6],x,.2)
for x in(28.1,28.4,28.8,28.95): put(TB[2],x,.25);put(MO[3],x+.03,.12)
for i in range(10): put(MO[i%7],33.15+i*.08,.17);put(pop_(76+i),33.7+i*.08,.14)
x=np.stack([L,Rr],1)[:N];x=np.tanh(x*1.05);x*=.6/abs(x).max();e=int(.6*SR);x[-e:]*=np.linspace(1,0,e)[:,None]
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
