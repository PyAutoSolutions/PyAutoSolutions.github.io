import numpy as np,wave
SR=44100;D=39.0;N=int(SR*D);L=np.zeros(N+SR*2);Rr=np.zeros(N+SR*2);rg=np.random.default_rng(3)
def put(x,t,g=1,pan=0):
    i=int(t*SR)
    if i<0 or i>=N:return
    x=x[:len(L)-i];L[i:i+len(x)]+=x*g*(1-pan)**.5;Rr[i:i+len(x)]+=x*g*(1+pan)**.5
T=lambda d:np.arange(int(SR*d))/SR
f=lambda m:440*2**((m-69)/12)
t=T(.32);kick=np.sin(2*np.pi*(48*t+ (150-48)/28*(1-np.exp(-28*t))))*np.exp(-9*t)
t=T(.2);n=rg.standard_normal(len(t));clap=np.diff(n,prepend=0)*np.exp(-26*t)*.35
t=T(.05);hat=np.diff(np.diff(rg.standard_normal(len(t)),prepend=0),prepend=0)*np.exp(-90*t)*.12
def pluck(m,d=.5):
    t=T(d);w=sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(5+3*k)*t)/k for k in range(1,7));return w*(1-np.exp(-400*t))
def bass(m,d=.23):
    t=T(d);w=np.sin(2*np.pi*f(m)*t)+.45*np.sin(4*np.pi*f(m)*t)+.2*np.sin(6*np.pi*f(m)*t);return np.tanh(1.5*w)*np.minimum(1,(d-t)*40)*(1-np.exp(-300*t))
def whoosh(d=.55):
    t=T(d);n=rg.standard_normal(len(t));o=np.zeros_like(n);y=0
    a=.02+.35*(t/d)**2
    for i in range(len(n)): y+=a[i]*(n[i]-y);o[i]=y
    return o*np.sin(np.pi*(t/d)**1.6)
def pop(m=84):
    t=T(.12);return np.sin(2*np.pi*(f(m)*t+300*t*t))*np.exp(-38*t)
CH=[(57,[69,72,76]),(53,[69,72,77]),(48,[67,72,76]),(55,[67,71,74])]  # la menor, fa, do, sol
for b in range(int(D*2)):
    tt=b*.5;bar=b//4;root,ch=CH[bar%4]
    full=tt>=4 and tt<37
    if full or (tt<3 and b%2==0): put(kick,tt,.85)
    if full and b%2==1: put(clap,tt,.8)
    if tt>=2 and tt<37:
        for k in(0,.25): put(hat,tt+k,.6 if k else .35,.25)
    if full:
        for k in(0,.25): put(bass(root-12+(12 if k and b%4==3 else 0)),tt+k+(.0),.34)
    for j,k in enumerate((0,.125,.25,.375)):
        if tt<4 and j%2: continue
        if tt<37: put(pluck(ch[(b*4+j*2)%3]+(12 if j==3 else 0)),tt+k,.13 if tt<4 else .16,(-.4,.4,-.2,.2)[j])
W=whoosh()
for x in(4,6,10,14,18,22,26,30,34): put(W,x-.42,.75)
E_=[6.75+i*.09 for i in range(5)]+[7.95+i*.11 for i in range(5)]+[11.45+i*.13 for i in range(9)]+[15.25+i*.13 for i in range(8)]+[19.6,20.02,20.44]+[26.3+i*.09 for i in range(14)]+[34.5+i*.06 for i in range(10)]
for i,x in enumerate(E_): put(pop(79+(i*5)%12),x,.2,((i%3)-1)*.4)
t=T(.35);buzz=np.sign(np.sin(2*np.pi*110*t))*np.exp(-6*t)*.3
for x in(1.5,1.9,2.3,16.75,20.95): put(buzz,x,.35)
def bell(m):
    t=T(1.6);return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(2+k)*t)/k for k in(1,2.01,3.02))
for x,m in((8.95,88),(13.0,81),(30.4,76),(30.82,79),(31.24,84),(35.05,88)): put(bell(m),x,.17)
for m in(45,57,64,69,72,76): 
    t=T(2.2);put(np.sin(2*np.pi*f(m)*t)*np.exp(-1.6*t)+.3*np.sin(4*np.pi*f(m)*t)*np.exp(-2.5*t),36.95,.2)
put(kick,37,.9)
x=np.stack([L,Rr],1)[:N];x=np.tanh(x*1.15);x*=.84/abs(x).max();e=int(.5*SR);x[-e:]*=np.linspace(1,0,e)[:,None]
w=wave.open('musica.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
