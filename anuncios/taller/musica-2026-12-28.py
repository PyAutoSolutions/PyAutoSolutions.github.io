import numpy as np,wave,sys
SR=44100;D=33.0;N=int(SR*D);L=np.zeros(N+SR*2);Rr=np.zeros(N+SR*2);rg=np.random.default_rng(8)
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
CH=[(50,[69,74,77]),(58,[70,74,77]),(53,[69,72,77]),(60,[67,72,76])]  # re menor, si bemol, fa, do
B=60/112
i=0
while i*B<D:
    tt=i*B;ro,ch=CH[(i//4)%4];full=4.5<=tt<31.3;be=i%4
    if tt<4.3: put(kick,tt,.5+.3*(be==0));put(pop(72 if i%2 else 79),tt,.35);put(pop(72),tt+B/2,.2)  # reloj
    if full:
        put(kick,tt,.85)
        if be%2: put(clap,tt,.75)
        for k in range(4): put(hat,tt+k*B/4,(.3,.25,.65,.25)[k],.25)
        for k,g in((0,.36),(.75,.26),(1.5,.0)) : put(bass(ro-12 if ro>55 else ro),tt+k*B,g,0) if g else None
        for j,k in enumerate((0,.5,.75)): put(pluck(ch[(i+j)%3]+(12 if j==1 else 0),.45),tt+k*B,.17,(-.45,.45,0)[j])
        if be in(0,2):
            for n in ch: put(pluck(n-12,.7),tt+B/2,.07,.1)
    i+=1
W=whoosh()
for x in(4.5,7.2,13.1,19.2,23.4,28): put(W,x-.42,.8)
put(W,17.2,.6)
for i in range(50): put(pop(76+i//5),8.75+(i/50)**.8*1.35,.1,((i%5)-2)*.2)
for i in range(14): put(hat,14.05+i*1.35/14,1.6);put(pop(60),14.05+i*1.35/14,.1)
t=T(.35);buzz=np.sign(np.sin(2*np.pi*110*t))*np.exp(-6*t)*.3
for x in(3.0,3.2,21.1,21.3): put(buzz,x,.4)
def bell(m):
    t=T(1.6);return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-(2+k)*t)/k for k in(1,2.01,3.02))
for x,m in((.15,86),(1.9,86),(11.75,81),(11.9,86),(17.65,86),(17.8,93),(24.3,77),(24.9,81),(25.05,86),(29.3,89)): put(bell(m),x,.16)
put(kick,20.98,1);put(kick,21.7,1)
for m in(38,50,62,65,69,74):
    t=T(1.8);put(np.sin(2*np.pi*f(m)*t)*np.exp(-1.8*t),31.3,.2)
x=np.stack([L,Rr],1)[:N];x=np.tanh(x*1.15);x*=.84/abs(x).max();e=int(.4*SR);x[-e:]*=np.linspace(1,0,e)[:,None]
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes())
