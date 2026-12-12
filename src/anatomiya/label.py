"""Teri xaritasining (UV) har bir nuqtasiga haqiqiy mushak yorlig'i va chegaragacha masofa."""
import sys,pickle,re;sys.path.insert(0,'tools')
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from mh import body
V,VT,F,FT,G,sk,W,J=body();r=pickle.load(open('reg0.pkl','rb'));z=pickle.load(open('zs.pkl','rb'));D,w,sg=r['D'],r['w'],r['sg']
IDS=['chest','fdelt','sdelt','rdelt','biceps','triceps','forearm','lats','traps','lowback','abs','glutes','quads','hams','calves','adductors']
RX=[('chest','pectoralis major'),('fdelt','Clavicular part of delt'),('sdelt','Acromial'),('rdelt','Scapular spinal'),('biceps','biceps brachii|Brachialis|Coracobr'),('triceps','triceps brachii'),('forearm','Brachiorad|carpi|^Extensor digitorum\.l|^Extensor digiti minimi|digitorum (sup|prof)|of flexor dig|pronator|Palmaris|Pronator'),('lats','Latissimus|Teres major'),('traps','trapezius'),('lowback','Longissimus t|Iliocostalis (l|t)|Multifidus l|Spinalis'),('abs','Rectus abd|External abd|Internal abd'),('glutes','Gluteus m'),('quads','Rectus fem|Vastus'),('hams','[Bb]iceps fem|Semit|Semim'),('calves','gastroc|Soleus'),('adductors','Adductor|Gracilis')]
names=z['names'];gid=np.array([next((IDS.index(a)+1 for a,b in RX if re.search(b,k)),0) for k in names]);skip=np.array([bool(re.search('Sartorius|fascia|Iliotibial|tract|Interpect|of foot|Platysma',k)) for k in names])
ok=~skip[z['SI']];SP,SN,SI=z['SP'][ok],z['SN'][ok],z['SI'][ok]

bv=np.unique(np.concatenate([F[i] for i,g in enumerate(G) if g=='body']));lf=bv[V[bv,0]>=-1e-4];rt=bv[V[bv,0]<-1e-4];mt=lf[cKDTree(V[lf]).query(V[rt]*[-1,1,1])[1]];print('simmetriya xatosi',np.abs(V[mt]*[-1,1,1]-V[rt]).max());D[rt]=D[mt];w[rt]=w[mt]
R=int(sys.argv[1]);B=[i for i,g in enumerate(G) if g=='body']
pos=np.full((R,R,3),np.nan);nor=np.zeros((R,R,3));wt=np.zeros((R,R,3),np.float32);tri=np.full((R,R,3),-1,np.int32)
T=[];TU=[]
for i in B:
    f,t=F[i],FT[i]
    for k in range(1,len(f)-1):T.append([f[0],f[k],f[k+1]]);TU.append([t[0],t[k],t[k+1]])
T=np.array(T);TU=np.array(TU);UV=np.stack([VT[:,0]*R,(1-VT[:,1])*R],1)
for a,b in zip(T,TU):
    p=UV[b];x0,y0=np.floor(p.min(0)-.5).astype(int);x1,y1=np.ceil(p.max(0)+.5).astype(int);x0=max(x0,0);y0=max(y0,0);x1=min(x1,R-1);y1=min(y1,R-1)
    gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));q=np.stack([gx+.5,gy+.5],-1)-p[0];e1,e2=p[1]-p[0],p[2]-p[0];d=e1[0]*e2[1]-e1[1]*e2[0]
    if abs(d)<1e-9:continue
    u=(q[...,0]*e2[1]-q[...,1]*e2[0])/d;v=(e1[0]*q[...,1]-e1[1]*q[...,0])/d;tol=.9/np.sqrt(abs(d));m=(u>-tol)&(v>-tol)&(u+v<1+tol)
    inn=(u>=0)&(v>=0)&(u+v<=1);m&=inn|(tri[gy,gx,0]<0);yy,xx=gy[m],gx[m];tri[yy,xx]=a;wt[yy,xx]=np.stack([1-u[m]-v[m],u[m],v[m]],1)
M=tri[...,0]>=0;ti,tw=tri[M],wt[M][...,None];at=lambda A:(A[ti]*tw).sum(1)
Nf=lambda X:(lambda f,N:[np.add.at(N,T[:,k],f) for k in range(3)] and N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9))(np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]),np.zeros_like(X))
Dm=D.copy();Dm[:,0]*=sg;ND=Nf(Dm);ND[:,0]*=sg
p,n=at(D),at(ND);n/=np.linalg.norm(n,axis=1,keepdims=True);wv=at(w);vm=V.copy();vm[:,0]*=sg;pv=at(vm)
tree=cKDTree(np.concatenate([SP,SN*.5],1));d,j=tree.query(np.concatenate([p+n*.03,n*.5],1),k=10)
g=gid[SI[j]];hd=SI[j];vote=np.zeros((len(p),17),np.float32);we=np.exp(-(d-d[:,:1])/.06)
for k in range(10):vote[np.arange(len(p)),g[:,k]]+=we[:,k]
arm=wv[:,2]+wv[:,3]*1.;leg=wv[:,5]+wv[:,6];id_=lambda *a:[IDS.index(x)+1 for x in a]
def ban(mask,ids):vote[np.ix_(np.where(mask)[0],ids)]=0
ban(arm>.5,id_('lats','traps','lowback','abs','glutes','quads','hams','calves','adductors'));ban((arm<.25),id_('biceps','triceps','forearm'));ban(leg>.35,id_('lats','traps','lowback','chest','forearm'));ban(wv[:,6]>.6,id_('glutes','adductors'));ban(arm>.85,id_('chest'))
vote[:,0]+=1e-6;lab=vote.argmax(1);head=hd[:,0].copy()
# bosh, kaft va oyoq panjasi bo'sh
lab[(wv[:,4]+wv[:,7]+wv[:,9])>.5]=0
# to'g'ri qorin mushagi va bel ustuni: ustidagi payli parda ostidan
def under(rx,h):
    s=np.isin(z['SI'],[i for i,k in enumerate(names) if re.search(rx,k)]);return cKDTree(z['SP'][s]).query(p-n*.0,distance_upper_bound=h)[0]<h
ra=under('^Rectus abd',.22)&(lab==11);head[ra]=1000
lb=(under('Longissimus t|Iliocostalis l',.22)&(p[:,1]<11.9)&(p[:,0]<.80-.17*(p[:,1]-9.4)))&np.isin(lab,[8,0,12,10])&(p[:,1]>9.2);lab[lb]=10;lab[(lab==10)&~lb&(p[:,1]>11.9)]=8
nr=at(Nf(V));lab[(lab==9)&(nr[:,2]>.15)&(p[:,1]>13.6)&(nr[:,1]<.75)]=0
# silliqlash: 3D qo'shnilar ovozi
rt_=cKDTree(pv*1.0);side=V[ti[:,0],0]>=0;qn=at(V);T3=cKDTree(qn);dd,nn=T3.query(qn,k=90);gw=np.exp(-(dd/.12)**2)
soft=np.zeros((len(lab),17),np.float32);np.add.at(soft,(np.arange(len(lab)),lab),1)
for it in range(5):
    soft=np.einsum('ijk,ij->ik',soft[nn],gw/gw.sum(1,keepdims=True))
    if it<4:
        h=np.zeros_like(soft);h[np.arange(len(lab)),soft.argmax(1)]=1;soft=h
lab=soft.argmax(1)
# masofa maydoni (dm)
sdf=np.zeros((len(lab),17),np.float32)
for m in range(1,17):
    a=lab==m
    if not a.any():print('YOQ',m);continue
    sdf[:,m]=cKDTree(qn[~a]).query(qn,distance_upper_bound=.4)[0].clip(0,.4)*a-cKDTree(qn[a]).query(qn,distance_upper_bound=.4)[0].clip(0,.4)*~a
for _ in range(2):sdf=np.einsum('ijk,ij->ik',sdf[nn],gw/gw.sum(1,keepdims=True))
print({IDS[m-1]:int((lab==m).sum()) for m in range(1,17)})
pickle.dump(dict(head_w=wv[:,9]+.5*wv[:,8],sdf=sdf,qn=qn,R=R,M=M,lab=lab,head=head,p=p,n=n,pv=pv,ti=ti,tw=tw[...,0],d=d[:,0],names=names),open('lab.pkl','wb'))
COL=np.array([(205,180,160),(220,60,50),(240,160,60),(250,210,60),(200,130,40),(60,120,220),(40,170,170),(120,160,120),(130,80,200),(60,170,80),(200,60,120),(230,110,150),(150,90,50),(90,150,250),(200,80,200),(250,120,90),(110,200,60)],float)
im=np.full((R,R,3),255,np.uint8);im[M]=COL[lab];Image.fromarray(im).save('lab_uv.png')
# 3D ko'rinish
NV=Nf(V);pf=at(V);nf=at(NV)
def view(back,S=66,H=1180,Wd=780):
    im=np.full((H,Wd,3),240,np.uint8);s=-1 if back else 1;x=(pf[:,0]*s*S+Wd/2).astype(int);y=(H/2-20-(pf[:,1]+.2)*S).astype(int);zz=pf[:,2]*s;m=(nf[:,2]*s>0)&(x>=1)&(x<Wd-1)&(y>=1)&(y<H-1);o=np.where(m)[0];o=o[np.argsort(zz[o])];sh=(.55+.5*np.clip(nf[:,2]*s*.8+nf[:,1]*.35,0,1))[:,None]
    c=np.clip(COL[lab]*sh,0,255)
    for dx in(0,1):
        for dy in(0,1):im[y[o]+dy,x[o]+dx]=c[o]
    return im
Image.fromarray(np.concatenate([view(0),view(1)],1)).save('lab_3d.png')
