import sys,pickle,re,os;OUT=os.environ.get('OUT','build/tex/');sys.path.insert(0,'tools')
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy import ndimage as nd
L=pickle.load(open('lab.pkl','rb'));R,M,lab,sdf,qn,p,head,names=[L[k] for k in('R','M','lab','sdf','qn','p','head','names')]
IDS=['chest','fdelt','sdelt','rdelt','biceps','triceps','forearm','lats','traps','lowback','abs','glutes','quads','hams','calves','adductors'];I=lambda m:IDS.index(m)+1
fi=nd.distance_transform_edt(~M,return_distances=False,return_indices=True)
def img(v):a=np.zeros((R,R)+v.shape[1:],np.float32);a[M]=v;return a[fi[0],fi[1]]
# 1) chegaralar: har mushakka bitta kanal, 128 = chegara, ±16 mm
out=np.zeros((R*2,R*3,3),np.uint8)
for m in range(1,17):
    k=m-1;t=k//3;a=np.clip(img(sdf[:,m])/.16*127+128,0,255);out[(t//3)*R:(t//3+1)*R,(t%3)*R:(t%3+1)*R,k%3]=a
Image.fromarray(out).save(OUT+'mask.webp',lossless=True,quality=90,method=6)
# 2) tolalar va boshlar orasidagi ariqcha
T3=cKDTree(qn);dd,nn=T3.query(qn,k=40);gw=np.exp(-(dd/.06)**2);uh=np.unique(head);hid=np.searchsorted(uh,head)
for it in range(3):
    S=np.zeros((len(hid),len(uh)),np.float32)
    for k in range(40):np.add.at(S,(np.arange(len(hid)),hid[nn[:,k]]),gw[:,k])
    hid=S.argmax(1)
hn=[('RECTUS' if u==1000 else names[u]) for u in uh];same=lab[nn]==lab[:,None];diff=(hid[nn]!=hid[:,None])&same;gd=np.where(diff,dd,9).min(1);groove=np.exp(-(gd/.045)**2)*(lab>0)*(~np.isin(lab,[I('forearm'),I('lowback')])+.6*np.isin(lab,[I('forearm'),I('lowback')]))
groove=(groove[nn]*gw).sum(1)/gw.sum(1)
print({h:int((hid==i).sum()) for i,h in enumerate(hn) if (hid==i).sum()>150})
CV={'chest':(2.05,12.9,.3),'lats':(1.95,13.3,-.2),'traps':(1.85,14.1,-.5),'glutes':(1.6,7.3,-.3),'fdelt':(2.15,11.9,-.1),'sdelt':(2.2,11.9,-.2),'rdelt':(2.1,11.9,-.3)}
ph=np.zeros(len(p))
for m in range(1,17):
    s=lab==m;q=p[s];n=IDS[m-1]
    if n in CV:
        c=np.array(CV[n]);e=q-c;pc=np.linalg.svd((q-q.mean(0))[::7],full_matrices=False)[2];a,b=e@pc[0],e@pc[1]
        mean=np.array([a.mean(),b.mean()]);t0=np.arctan2(mean[1],mean[0]);ph[s]=((np.arctan2(b,a)-t0+np.pi)%(2*np.pi)-np.pi)*np.median(np.hypot(a,b))*1.0
    else:
        for h in np.unique(hid[s]):
            u=s&(hid==h);q=p[u]
            if len(q)<40:continue
            c=q.mean(0);ax=np.linalg.svd((q-c)[::3],full_matrices=False)[2][0]
            if n=='abs':ax=np.array([0,1.,0]) if hn[h]=='RECTUS' else np.array([-.62,-.75,.1])
            ax/=np.linalg.norm(ax);e1=np.cross(ax,[0,0,1.]);e1/=np.linalg.norm(e1);e2=np.cross(ax,e1);x=(q-c)@e1;y=(q-c)@e2
            if n=='abs' and hn[h]!='RECTUS':ph[u]=x
            else:
                sg=np.sign((L['n'][u]@e2).mean());o=c-.35*sg*e2;an=np.arctan2((q-o)@e1,((q-o)@e2)*sg);t=(q-c)@ax;k=12;ed=np.linspace(t.min(),t.max()+1e-6,k+1);ce=(ed[1:]+ed[:-1])/2;lo=np.zeros(k);hi=np.zeros(k)
                for j in range(k):
                    w_=an[(t>=ed[j])&(t<ed[j+1])];lo[j],hi[j]=np.percentile(w_,[4,96]) if len(w_)>8 else (np.nan,np.nan)
                ok=~np.isnan(lo)
                if not ok.any():continue
                lo=np.interp(ce,ce[ok],lo[ok]);hi=np.interp(ce,ce[ok],hi[ok]);lo,hi=[nd.gaussian_filter1d(v,1,mode='nearest') for v in(lo,hi)];wd=np.median(hi-lo)*np.median(np.linalg.norm((q-o)-((q-o)@ax)[:,None]*ax,axis=1));ph[u]=(an-np.interp(t,ce,lo))/np.maximum(np.interp(t,ce,hi-lo),.05)*wd
rng=np.random.default_rng(3);N1=rng.random(8192)
def n1(x):i=np.floor(x).astype(int);f=x-i;f=f*f*(3-2*f);return N1[i%8192]*(1-f)+N1[(i+1)%8192]*f
Rd=1024
def up(v):return np.asarray(Image.fromarray(img(v).astype(np.float32)).resize((Rd,Rd),Image.BICUBIC))
# fazani kattalashtirganda uzilishlar xira bo'lib qoladi, shuning uchun shovqinni kattalashtirilgan fazadan olamiz
P=up(ph);A=up(p[:,1]);f=n1(P/.048+500)*.55+n1(P/.021+900)*.45;f=f*(.8+.2*n1(A/.5+50));f=np.clip((f-.5)*1.9+.5,0,1);g=np.clip(nd.gaussian_filter(up(groove),1.6)*1.15,0,1)
Image.fromarray(np.stack([f*255,g*255,np.zeros_like(f)],-1).astype(np.uint8)).save(OUT+'fibre.webp',quality=72,method=6)
# 3) teri va relyef
D='dl/mhs/x/skins/young_caucasian_male/young_lightskinned_male_diffuse.png'
Image.open(D).convert('RGB').resize((1536,1536),Image.LANCZOS).save(OUT+'skin.webp',quality=82,method=6)
n=np.asarray(Image.open('dl/sk/x/skins/mindfront_aksel_skin/Aksel_Skin_NRM.png').convert('RGB').resize((1280,1280),Image.LANCZOS)).astype(np.float32)
hw=nd.gaussian_filter(img(np.clip(L['head_w']*1.6-.25,0,1)),4);hw=np.asarray(Image.fromarray(hw.astype(np.float32)).resize((1280,1280),Image.BICUBIC))[...,None];n=n*(1-hw)+np.array([128,128,255.])*hw
if os.environ.get('CG'):
    # Aksel xaritasidan faqat teri mayda donadorligi, mushak relyefi esa yangi gavdadan
    lo=nd.gaussian_filter(n,(9,9,0))-np.array([128,128,255.]);n=n-lo*.4;rel=np.load('cgn.npy');n[...,:2]+=rel*127/1.55*1.5
Image.fromarray(n.clip(0,255).astype(np.uint8)).save(OUT+'normal.webp',quality=86,method=6)
