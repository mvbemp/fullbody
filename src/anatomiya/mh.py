import json,numpy as np
R='mh/'
def obj(path):
    V=[];VT=[];F=[];FT=[];G=[];g=''
    for l in open(path):
        p=l.split()
        if not p:continue
        if p[0]=='v':V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt':VT.append([float(x) for x in p[1:3]])
        elif p[0]=='g':g=p[1]
        elif p[0]=='f':
            q=[x.split('/') for x in p[1:]];F.append([int(x[0])-1 for x in q]);FT.append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in q]);G.append(g)
    return np.array(V),np.array(VT),F,FT,G
def body(plain=False):
    V,VT,F,FT,G=obj(R+'base.obj')
    for f,w in [("caucasian-male-young.target",1),("universal-male-young-maxmuscle-averageweight.target",.92),("universal-male-young-maxmuscle-minweight.target",.46),("male-young-maxmuscle-averageweight-idealproportions.target",.8)]:
        for l in open(R+f):
            if l[0]=='#' or not l.strip():continue
            p=l.split();V[int(p[0])]+=w*np.array([float(x) for x in p[1:4]])
    import os
    if not plain and os.environ.get('CG'):
        for k,d in json.load(open('cgd.json')).items():V[int(k)]+=np.array(d)
    sk=json.load(open(R+'default.mhskel'));W=json.load(open(R+'default_weights.mhw'))['weights']
    J=lambda n:V[sk['joints'][n]].mean(0)
    return V,VT,F,FT,G,sk,W,J
