"""MakeHuman tanasini Z-Anatomy holatiga keltirish va teri nuqtalariga mushak yorlig'i berish."""
import sys,pickle,re;sys.path.insert(0,'tools')
import numpy as np
from mh import body
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix,diags
V,VT,F,FT,G,sk,W,J=body();B=[i for i,g in enumerate(G) if g=='body'];Q=np.array([F[i] if len(F[i])==4 else F[i]+F[i][:1] for i in B]);used=np.unique(Q)
minY=-0  # asl birlik: dm
Z=pickle.load(open('zm.pkl','rb'));cv=lambda c:np.stack([c[:,0],c[:,2],-c[:,1]],1)*10
Z={k:(cv(c),t) for k,(c,t) in Z.items()}
b=lambda n:Z[n+'.l'][0]
def end(c,top,f=.06):
    y=c[:,1];lo,hi=y.min(),y.max();m=y>hi-(hi-lo)*f if top else y<lo+(hi-lo)*f;return (c[m].min(0)+c[m].max(0))/2
zj=dict(sh=end(b('Humerus'),1,.10),el=end(b('Humerus'),0),wr=end(b('Radius'),0),kn=end(b('Femur'),0),an=end(b('Tibia'),0,.08))
fe=b('Femur');t=fe[fe[:,1]>fe[:,1].max()-.9];t=t[t[:,0]<t[:,0].min()+.45];zj['hip']=(t.min(0)+t.max(0))/2
oc=Z['Occipital bone'][0];cl=b('Clavicle');zj['neck']=np.array([0,cl[:,1].max()+.1,-.25]);zj['head']=np.array([0,oc[:,1].min()+.25,0.1])
hb=b('Hip bone');print({k:v.round(2) for k,v in zj.items()})
h=lambda n:J(sk['bones'][n]['head']);ta=lambda n:J(sk['bones'][n]['tail'])
mj=dict(sh=h('upperarm01.L'),el=h('lowerarm01.L'),wr=h('wrist.L'),hip=h('upperleg01.L'),kn=h('lowerleg01.L'),an=h('foot.L'),neck=h('neck01'),head=h('head'));print({k:v.round(2) for k,v in mj.items()})
# suyak og'irliklari
n=len(V);grp=['trunk','clav','uarm','farm','hand','thigh','shin','foot','neck','head'];w=np.zeros((n,len(grp)))
def gi(k):
    if re.match('finger|meta|wrist',k):return 4
    if k.startswith('upperarm'):return 2
    if k.startswith('lowerarm'):return 3
    if re.match('clavicle|shoulder',k):return 1
    if k.startswith('upperleg'):return 5
    if k.startswith('lowerleg'):return 6
    if re.match('foot|toe',k):return 7
    if k.startswith('neck'):return 8
    if re.match('root|spine|pelvis|breast',k):return 0
    return 9
for k,L in W.items():
    for i,x in L:w[int(i),gi(k)]+=x
w/=np.maximum(w.sum(1,keepdims=True),1e-9)
sg=np.where(V[:,0]>=0,1.,-1.);P=V.copy();P[:,0]*=sg
def frame(a,b,ref):
    x=b-a;L=np.linalg.norm(x);x=x/L;z=ref-x*(ref@x);z/=np.linalg.norm(z);return np.stack([x,np.cross(z,x),z],1),L
def seg(a,b,c,d,r1,r2,rad):
    A,L=frame(a,b,r1);Bf,M=frame(c,d,r2);S=np.diag([M/L,rad,rad]);T=Bf@S@A.T;return lambda p:(p-a)@T.T+c
fwd=np.array([0,0,1.])
# tirsak tekisligi: bilakning bukilish tomoni MH da oldinga qaragan
el_m=mj['wr']-mj['el'];
X={}
sy=(zj['sh'][1]-zj['hip'][1])/(mj['sh'][1]-mj['hip'][1]);sx=np.interp(0,[0],[1]);
def trunk(p):
    y=p[:,1];f=np.clip((y-mj['hip'][1])/(mj['sh'][1]-mj['hip'][1]),-.3,1.4);wx=(1-np.clip(f,0,1))*zj['hip'][0]/mj['hip'][0]+np.clip(f,0,1)*zj['sh'][0]/mj['sh'][0]
    wx=np.clip(wx,.75,1.1);zc=(1-f)*zj['hip'][2]+f*zj['sh'][2]-((1-f)*mj['hip'][2]+f*mj['sh'][2])*.9
    return np.stack([p[:,0]*wx,(y-mj['hip'][1])*sy+zj['hip'][1],p[:,2]*.9+zc],1)
X[0]=trunk;X[1]=trunk
X[2]=seg(mj['sh'],mj['el'],zj['sh'],zj['el'],el_m,fwd,.85)
X[3]=seg(mj['el'],mj['wr'],zj['el'],zj['wr'],np.cross(mj['el']-mj['sh'],el_m),np.array([-1.,0,0.]),.9)
X[4]=X[3];X[5]=seg(mj['hip'],mj['kn'],zj['hip'],zj['kn'],fwd,np.array([np.sin(.5),0,np.cos(.5)]),.95);X[6]=seg(mj['kn'],mj['an'],zj['kn'],zj['an'],fwd,np.array([np.sin(.25),0,np.cos(.25)]),.95);X[7]=X[6]
X[8]=trunk;X[9]=trunk

# har kesimda markaz va kenglikni atlasdagi mushaklarga tenglashtirish
def fitseg(i,f,c,d,rx):
    u=(d-c);Ln=np.linalg.norm(u);u=u/Ln;e1=np.cross(u,fwd);e1/=np.linalg.norm(e1);e2=np.cross(e1,u)
    zs=np.concatenate([Z[k][0] for k in Z if re.search(rx,k)]);loc=lambda p:(((p-c)@u)/Ln,(p-c)@e1,(p-c)@e2)
    vt=f(P)[w[:,i]>.55];A=loc(vt);Bz=loc(zs);T_=np.linspace(.08,.92,9);K=[]
    for t in T_:
        r=[]
        for Q_ in(A,Bz):
            m=abs(Q_[0]-t)<.07
            for j in(1,2):lo,hi=np.percentile(Q_[j][m],[2,98]);r+=[(lo+hi)/2,(hi-lo)/2]
        K.append(r)
    K=np.array(K);from_=K[:,:4];to=K[:,4:]
    def g(p):
        q=f(p);t,a,b_=loc(q);t=np.asarray(t);I_=lambda M,j:np.interp(t,T_,M[:,j]);a2=(a-I_(from_,0))*np.clip(I_(to,1)/I_(from_,1),.5,1.6)+I_(to,0);b2=(b_-I_(from_,2))*np.clip(I_(to,3)/I_(from_,3),.5,1.6)+I_(to,2)
        return q+(a2-a)[:,None]*e1+(b2-b_)[:,None]*e2
    return g
X[5]=fitseg(5,X[5],zj['hip'],zj['kn'],'^(Rectus fem|Vastus|Long head of biceps fem|Short head of biceps fem|Semi(t|m)|Adductor|Gracilis|Sartor)')
X[6]=fitseg(6,X[6],zj['kn'],zj['an'],'gastroc|Soleus|Tibialis|Fibularis (l|b)|^Extensor digitorum longus|Calcaneal')
X[2]=fitseg(2,X[2],zj['sh'],zj['el'],'biceps brachii|triceps brachii|Brachialis|deltoid')
X[3]=fitseg(3,X[3],zj['el'],zj['wr'],'Brachiorad|carpi|^Extensor digitorum\\.l|digitorum (sup|prof)|of flexor dig|Palmaris|Superficial head of pron')
D=sum(w[:,[i]]*X[i](P) for i in range(10))

OUT=re.compile('bursa|fascia|region|sheath|nodes|sheath')
def samp(c,t,m):
    a,b_,d=c[t[:,0]],c[t[:,1]],c[t[:,2]];nn=np.cross(b_-a,d-a);ar=np.linalg.norm(nn,axis=1);k=np.random.choice(len(t),m,p=ar/ar.sum());r=np.random.rand(m,2);r=np.where(r.sum(1,keepdims=True)>1,1-r,r);return a[k]+(b_-a)[k]*r[:,:1]+(d-a)[k]*r[:,1:],nn[k]/np.maximum(ar[k][:,None],1e-12)
def area(c,t):return np.linalg.norm(np.cross(c[t[:,1]]-c[t[:,0]],c[t[:,2]]-c[t[:,0]]),axis=1).sum()/2
names=[k for k in Z if not OUT.search(k)];np.random.seed(1);SP=[];SN=[];SI=[]
for i,k in enumerate(names):
    c,t=Z[k];cc=c.mean(0);p,nn=samp(c,t,int(area(c,t)*2600)+500)
    SP.append(p);SN.append(nn);SI.append(np.full(len(p),i))
SP=np.concatenate(SP);SN=np.concatenate(SN);SI=np.concatenate(SI)
T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]);T=T[(sg[T]>=0).all(1)]
def normals(D):
    N=np.zeros_like(D);f=np.cross(D[T[:,1]]-D[T[:,0]],D[T[:,2]]-D[T[:,0]])
    for k in range(3):np.add.at(N,T[:,k],f)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)).tocsr();A.data[:]=1;dg=np.maximum(np.asarray(A.sum(1)).ravel(),1);L=diags(1/dg)@A
act=np.unique(T);tree=cKDTree(np.concatenate([SP,SN*.6],1));free=((w[:,4]+w[:,7]+w[:,9])<.4)
for it in range(26):
    N=normals(D);d,j=tree.query(np.concatenate([D[act],N[act]*.6],1));tg=SP[j]+N[act]*.05;dv=np.zeros_like(D);ok=(d<1.6)&free[act];conf=np.zeros(n);conf[act[ok]]=1
    # faqat normal bo'ylab siljish: nuqtalar yuzada sirpanib ketmasin
    r=tg-D[act];r=(r*N[act]).sum(1,keepdims=True)*N[act]*.85+r*.15;dv[act[ok]]=r[ok]
    k=[60,40,24,14,8,5][min(5,it//5)];c=conf.copy()
    for _ in range(k):dv=L@dv;c=L@c
    dv/=np.maximum(c,.15)[:,None];m=np.abs(V[:,0])<1e-3;dv[m,0]=0;D=D+dv*.7
    if it%5==0:print(it,'masofa',np.median(d[ok]).round(3),np.percentile(d[ok],90).round(3))
pickle.dump(dict(SP=SP,SN=SN,SI=SI,names=names),open('zs.pkl','wb'))
pickle.dump(dict(D=D,w=w,sg=sg,Q=Q,used=used,zj=zj,mj=mj),open('reg0.pkl','wb'))
# ko'rish
from PIL import Image
GR=[('chest','pectoralis major',(220,60,50)),('fdelt','Clavicular part of delt',(240,160,60)),('sdelt','Acromial',(250,200,60)),('rdelt','Scapular spinal',(200,130,40)),('biceps','biceps brachii|Brachialis',(60,120,220)),('triceps','triceps brachii',(40,170,170)),('lats','Latissimus|Teres major',(130,80,200)),('traps','trapezius',(60,170,80)),('abs','Rectus abd|External abd',(230,110,150)),('glutes','Gluteus',(150,90,50)),('quads','Rectus fem|Vastus',(90,150,250)),('hams','Biceps fem|biceps fem|Semit|Semim',(200,80,200)),('calves','gastroc|Soleus',(250,120,90)),('add','Adductor|Gracilis',(110,200,60))]
def splat(items,back,S=55,H=1000,Wd=420):
    im=np.full((H,Wd,3),235,np.uint8);zb=np.full((H,Wd),-1e9)
    for p,col in items:
        z=p[:,2]*(-1 if back else 1);x=(p[:,0]*(-1 if back else 1)*S+(Wd-60 if back else 60)).astype(int);y=(H-40-p[:,1]*S).astype(int);ok=(x>=0)&(x<Wd)&(y>=0)&(y<H);x,y,z=x[ok],y[ok],z[ok];o=np.argsort(z);x,y,z=x[o],y[o],z[o];m=z>zb[y,x];
        zb[y[m],x[m]]=z[m];sh=np.clip(.75+z[m]*.12,.45,1.15)[:,None];im[y[m],x[m]]=np.clip(np.array(col)*sh,0,255)
    return im
items=[(samp(c,t,90000)[0],next((g[2] for g in GR if re.search(g[1],k)),(170,150,140))) for k,(c,t) in Z.items() if not re.search('bursa|fascia|region|sheath|nodes',k)]
T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]);T=T[(sg[T]>0).all(1)];sk_=[(samp(D,T,900000)[0],(205,170,140))]
Image.fromarray(np.concatenate([splat(items,0),splat(sk_,0),splat(items,1),splat(sk_,1)],1)).save('reg0.png')
