import sys,re,pickle;sys.path.insert(0,sys.argv[1])
from blend import Blend
import numpy as np
B=Blend(sys.argv[2]);F=B.S[B.by['Object']][2];MK='obmat' if 'obmat' in F else 'object_to_world'
def mesh(me):
    g=lambda k:B.get('Mesh',me[1],k)
    nv,nl,np_=g('totvert'),g('totloop'),g('totpoly');n=g('vdata.totlayer');o=B.near(g('vdata.layers'),me[1])[1];cl=B.S[B.by['CustomDataLayer']][1]
    co=None
    for i in range(n):
        t=B.get('CustomDataLayer',o+i*cl,'type');nm=B.get('CustomDataLayer',o+i*cl,'name');d=B.get('CustomDataLayer',o+i*cl,'data')
        if t==0 and d in B.blocks:
            b=B.near(d,me[1]);st=b[2]//nv;co=np.frombuffer(B.d[b[1]:b[1]+st*nv],np.uint8).reshape(nv,st)[:,:12].copy().view('<f4').reshape(nv,3)
        if t==48 and nm=='position' and d in B.blocks:
            b=B.near(d,me[1]);co=np.frombuffer(B.d[b[1]:b[1]+12*nv],'<f4').reshape(nv,3)
    def lay(key,typ,cnt):
        n=g(key+'.totlayer');o=B.near(g(key+'.layers'),me[1])[1]
        for i in range(n):
            if B.get('CustomDataLayer',o+i*cl,'type')==typ:
                d=B.get('CustomDataLayer',o+i*cl,'data')
                if d in B.blocks:
                    b=B.near(d,me[1]);st=b[2]//cnt;return np.frombuffer(B.d[b[1]:b[1]+st*cnt],np.uint8).reshape(cnt,st)
    P=lay('pdata',25,np_)[:,:8].copy().view('<i4');L=lay('ldata',26,nl)[:,:4].copy().view('<i4')[:,0]
    T=[]
    for s,c in P:
        q=L[s:s+c]
        for k in range(1,c-1):T.append((q[0],q[k],q[k+1]))
    return co.astype(float),np.array(T)
out={};names=[]
for b in B.codes['OB']:
    g=lambda k:B.get('Object',b[1],k)
    if g('type')!=1:continue
    nm=g('id.name')[2:];names.append(nm)
    if re.search(sys.argv[4],nm,re.I) and (re.search(r'\.l$',nm) or '.' not in nm) :
        me=B.blocks.get(g('data'))
        if not me or B.get('Mesh',me[1],'totpoly')<60:continue
        try:co,T=mesh(me)
        except Exception as e:print('ERR',nm,repr(e));continue
        M=np.array(g(MK)).reshape(4,4).T;co=co@M[:3,:3].T+M[:3,3];out[nm]=(co,T)
pickle.dump(out,open(sys.argv[3],'wb'));open(sys.argv[3]+'.names','w').write('\n'.join(sorted(names)))
for k,(c,t) in sorted(out.items()):print(k,len(c),c.min(0).round(3),c.max(0).round(3))
