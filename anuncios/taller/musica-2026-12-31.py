# son huapango original en re mayor, compás de 6/8 con cambios a 3/4, compás = 1.2 s
import numpy as np,wave,sys
SR=44100;D=37.2;N=int(SR*D);L=np.zeros(N+SR*3);Rr=np.zeros(N+SR*3);rg=np.random.default_rng(31)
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
def cuerda(m,d,br):  # cuerda pulsada, por suma de parciales
    t=T(d);w=0
    for k in range(1,16):
        fr=f(m)*k*(1+.00012*k*k)
        if fr>15000:break
        w=w+np.sin(2*np.pi*fr*t+k*1.3)*np.exp(-(1.6+.55*k*(2-br))*t)*abs(np.sin(np.pi*k*.19))/k**(1.25-.5*br)
    return (w+hp(rg.standard_normal(len(t)),1)*np.exp(-260*t)*.25*br)*np.minimum(1,t*900)*np.minimum(1,(d-t)*25)
@memo
def violin(m,d):
    t=T(d);vib=.22*np.sin(2*np.pi*5.8*t)*np.minimum(1,t*3.5);ph=2*np.pi*np.cumsum(f(1.0*m)*2**(vib/12))/SR;w=0
    for k in range(1,15):
        if f(m)*k>14000:break
        fo=1+1.1*np.exp(-((f(m)*k-1100)/500)**2)+.9*np.exp(-((f(m)*k-2900)/700)**2)
        w=w+np.sin(k*ph+k*.4)*fo/k**1.15
    return (w+hp(rg.standard_normal(len(t)),1)*.05)*np.minimum(1,t*28)*np.minimum(1,(d-t)*18)*.4
@memo
def guitarron(m,d):
    t=T(d);w=sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(2.4+1.9*k)*t)*a for k,a in((1,1),(2,.6),(3,.3),(4,.15)));return np.tanh(1.5*w)*np.minimum(1,t*350)*np.minimum(1,(d-t)*25)
def golpe(m,q,r):
    t=T(.25);return np.sin(2*np.pi*(f(m)*t+1.2*(1-np.exp(-55*t))))*np.exp(-q*t)+hp(rg.standard_normal(len(t)),1)*np.exp(-70*t)*r
TA=golpe(38,17,.35);PU=golpe(57,34,.8);PL=golpe(64,48,.6)   # zapateado: tacón, planta, punta
t=T(.09);SH=hp(rg.standard_normal(len(t)))*np.sin(np.pi*t/.09)**2
def palma():
    t=T(.12);n=hp(rg.standard_normal(len(t)),1);return n*(np.exp(-70*t)+.7*np.exp(-60*abs(t-.012)))
PA=palma()
def rasg(ch,t,g,up=0,ap=0):  # rasgueo de jarana
    for i,m in enumerate(ch[::-1] if up else ch): put(cuerda(m,.13 if ap else .5,.95),t+i*.009,g,.3-.12*i)
e=.2;BA=1.2
AC={'D':(38,[57,62,66,69,74]),'G':(43,[59,62,67,71,74]),'A':(45,[57,61,64,69,73]),'A7':(40,[57,61,67,69,73]),'Bm':(47,[59,62,66,71,74]),'Em':(40,[59,64,67,71,76])}
def base(z,a,tres=0,g=1,zap=1):
    ro,ch=AC[a]
    if tres: gol=((0,0),(.4,0),(.8,0));bj=((0,ro),(.4,ro+7),(.8,ro+(12 if ro<41 else 0)))
    else: gol=((0,0),(.6,0));bj=((0,ro),(.6,ro+7 if ro<45 else ro-5))
    for u,m in bj: put(guitarron(m,.5),z+u,.62*g)
    for k in range(6):
        u=k*e;ac=(k%2==0) if tres else (k%3==0);ap=(k in(1,4)) and not tres
        rasg(ch,z+u,(.085 if ac else .05)*g,k%2,ap);put(SH,z+u,.5 if ac else .28,.45)
        if zap: put(TA if ac else (PU if k%2 else PL),z+u,(.62 if ac else .3)*g,-.25+.1*(k%3))
def arpa(z,a,g=1,seq=(0,2,3,4,3,2)):
    ch=AC[a][1]
    for k,i in enumerate(seq): put(cuerda(ch[i]+12,.9,.55),z+k*e,.12*g,-.45+.12*k)
def canta(z,notas,g=1,ter=1):  # (corchea, nota, corcheas); segunda voz en tercera de re mayor
    esc=[2,4,6,7,9,11,13]
    for u,m,d in notas:
        put(violin(m,d*e*.96),z+u*e,.15*g,-.2)
        if ter:
            q=m-3 if (m-3)%12 in[x%12 for x in esc] else m-4
            put(violin(q,d*e*.96),z+u*e,.09*g,.35)
# 1 (0 a 4.8): arpa sola, luego entra el zapateado
for b,a in enumerate(('D','D','G','A7')):
    z=b*BA;arpa(z,a,1.3,(0,1,2,3,4,3) if b<3 else (0,1,2,3,3,4));put(guitarron(AC[a][0],1),z,.6)
    if b: put(PA,z,.4,.3);put(PA,z+.6,.4,-.3)
    if b>1: base(z,a,0,.7)
canta(1.2,[(3,74,1),(4,76,1),(5,78,1)],.8,0);canta(2.4,[(0,79,2),(2,78,1),(3,76,2),(5,74,1)],.8,0);canta(3.6,[(0,73,3),(3,76,3)],.8)
# 2 (4.8 a 13.2)
A2=['D','A7','D','G','A7','D','G']
for b,a in enumerate(A2): base(4.8+b*BA,a,b%2);arpa(4.8+b*BA,a,.8)
M=[[(0,78,1),(1,78,1),(2,79,1),(3,81,2),(5,78,1)],[(0,76,2),(2,79,2),(4,76,2)],[(0,74,1),(1,76,1),(2,78,1),(3,81,3)],[(0,83,2),(2,81,2),(4,79,2)],[(0,76,1),(1,78,1),(2,79,1),(3,76,2),(5,73,1)],[(0,74,3),(3,78,1),(4,81,1),(5,86,1)],[(0,83,2),(2,79,2),(4,81,2)]]
for b,m in enumerate(M):
    if b>2: canta(4.8+b*BA,m,.85)
# 3 (13.2 a 19.2): se va apagando con el descuento
for b,a in enumerate(('Bm','G','Em','A7','A7')):
    z=13.2+b*BA;base(z,a,0,(.9,.8,.7,.55,.8)[b],b!=3);arpa(z,a,1.1,(4,3,2,1,2,3))
canta(13.2,[(0,78,3),(3,74,3)],.8);canta(14.4,[(0,79,3),(3,74,3)],.75);canta(15.6,[(0,76,2),(2,79,1),(3,76,3)],.7);canta(16.8,[(0,73,2),(2,70,1),(3,69,3)],.7,0)
for k in range(6): put(PU,18+k*e,.3+.07*k);put(cuerda(69+[0,2,4,5,7,9][k],.5,.9),18+k*e,.18,.2)
# 4 (19.2 a 26.4) y 5 (26.4 a 31.2): son completo
A4=['D','A7','D','G','A7','D','D','G','A7','Bm'];M4=M[:6]+[M[2],M[3],M[4],[(0,78,1),(1,76,1),(2,74,1),(3,73,1),(4,76,1),(5,79,1)]]
for b,a in enumerate(A4):
    z=19.2+b*BA;base(z,a,b%2,1.05);arpa(z,a,.7);canta(z,M4[b],1)
    for u in((.4,.8) if b%2 else (.2,.8)): put(PA,z+u,.4,.3-.6*(b%2))
# 6 (31.2 a 37.2): cierre
for b,a in enumerate(('G','A7','D')): base(31.2+b*BA,a,b%2,1);arpa(31.2+b*BA,a,.9)
canta(31.2,[(0,79,1),(1,81,1),(2,83,1),(3,86,2),(5,83,1)],1);canta(32.4,[(0,81,2),(2,79,2),(4,76,2)],1);canta(33.6,[(0,78,1),(1,79,1),(2,81,1),(3,86,3)],1)
for x,g in((34.8,1),(35.2,.8),(35.6,1.15)):
    lar=x>35.5;put(TA,x,.9*g);put(PA,x,.5*g);put(guitarron(38,1.5 if lar else .35),x,.75*g)
    for i,m in enumerate((50,57,62,66,69,74,78)): put(cuerda(m,1.5 if lar else .3,.9),x+i*.012,.12*g,-.3+.1*i)
    for m,q in((86,.15),(81,.1),(78,.09)): put(violin(m,1.3 if lar else .25),x,q*g,.2)
# efectos
def rodillo():
    t=T(1);n=np.convolve(rg.standard_normal(len(t)),np.ones(22)/22,'same')*3;return n*np.sin(np.pi*t)**2*(.65+.35*np.sin(2*np.pi*(7*t+3*t*t)))
RO=rodillo()
for x in(4.8,13.2,19.2,26.4,31.2): put(RO,x-.5,.5)
def pop_(m):
    t=T(.12);return np.sin(2*np.pi*(f(m)*t+300*t*t))*np.exp(-38*t)
def camp(m,d=.8):
    t=T(d);return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(5+2*k)*t)*a for k,a in((1,1),(2.76,.45),(5.4,.2)))
for x,m in((.6,66),(1.4,74),(2.1,78),(5.25,66),(10.9,74),(23.05,76),(34.25,78)): put(pop_(m),x,.42)
def corte():
    t=T(.16);return hp(rg.standard_normal(len(t)),2)*np.exp(-28*t)
for i,x in enumerate((6.3,7.2,8.1)): put(corte(),x,.9);put(PU,x,.6);put(camp(81-2*i),x+.66,.13)
for i,m in enumerate((86,90,93)): put(camp(m),8.8+i*.08,.14)
for i in range(4): put(pop_(69+2*i),13.85+i*.08,.3)
for i,x in enumerate((15.1,16.2,17.3)):
    put(pop_(64-4*i),x,.45);t=T(.5);put(np.sin(2*np.pi*(300-60*i)*(t-.7*t*t))*np.sin(np.pi*t/.5)**2,x,.13)
for i in range(3):
    for j in range(4+i): put(PL,20.32+i*.4+j*.07,.3,-.4+.3*i)
for j in range(7): put(PL,22.42+j*.13,.4,.4);put(pop_(69+[0,2,4,5,7,9,12][j]),22.42+j*.13,.25,.4)
for i in range(3): put(pop_(72+3*i),23.6+i*.14,.3)
for i,x in enumerate((27.15,27.45,27.8)): put(TA,x,.5);put(camp(86+i*2),x,.1)
for i in range(10): put(pop_(72+i),32.15+i*.055,.18);put(PL,32.7+i*.055,.3)
x=np.stack([L,Rr],1)[:N];x=np.tanh(x*1.15/np.percentile(abs(x),99.7)*.9);x*=.66/abs(x).max();q=int(.5*SR);x[-q:]*=np.linspace(1,0,q)[:,None]
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
