"""Minimal .blend o'quvchi (SDNA): hech qanday ichki skriptni ishga tushirmaydi."""
import struct,re,numpy as np
class Blend:
    def __init__(s,path):
        d=s.d=open(path,'rb').read();assert d[:7]==b'BLENDER' and d[7:8]==b'-' and d[8:9]==b'v'
        s.blocks={};s.multi={};s.codes={};o=12;s.list=[]
        while o<len(d):
            c,sz,ptr,sdna,n=struct.unpack_from('<4siQii',d,o);b=(c.rstrip(b'\0').decode('latin1'),o+24,sz,ptr,sdna,n);s.list.append(b)
            if c==b'ENDB':break
            s.blocks[ptr]=b;s.multi.setdefault(ptr,[]).append(b);s.codes.setdefault(b[0],[]).append(b);o+=24+sz
        s.dna()
    def dna(s):
        b=s.codes['DNA1'][0];o=b[1];d=s.d;al=lambda o:(o-b[1]+3)//4*4+b[1]
        def names(tag,o):
            assert d[o:o+4]==tag,(tag,d[o:o+4]);n=struct.unpack_from('<i',d,o+4)[0];o+=8;r=[]
            for _ in range(n):
                e=d.index(b'\0',o);r.append(d[o:e].decode());o=e+1
            return r,al(o)
        assert d[o:o+4]==b'SDNA';N,o=names(b'NAME',o+4);T,o=names(b'TYPE',o);assert d[o:o+4]==b'TLEN'
        L=struct.unpack_from('<%dh'%len(T),d,o+4);L=[x&0xffff for x in L];o=al(o+4+2*len(T));assert d[o:o+4]==b'STRC';n=struct.unpack_from('<i',d,o+4)[0];o+=8
        s.S=[];s.by={}
        for i in range(n):
            t,k=struct.unpack_from('<hh',d,o);o+=4;f={};off=0
            for _ in range(k):
                a,m=struct.unpack_from('<hh',d,o);o+=4;nm=N[m];cnt=1
                for x in re.findall(r'\[(\d+)\]',nm):cnt*=int(x)
                ptr=nm.startswith('*') or nm.startswith('(*');sz=8 if ptr else L[a];key=re.sub(r'[\*\(\)]|\[\d+\]','',nm);f[key]=(T[a],off,cnt,ptr,sz);off+=sz*cnt
            s.S.append((T[t],L[t],f));s.by[T[t]]=i
    def get(s,typ,o,key):
        t,_,f=s.S[s.by[typ]]
        ks=key.split('.');T,off,c,p,sz=f[ks[0]];o+=off
        if len(ks)>1:return s.get(T,o,'.'.join(ks[1:]))
        if p:r=struct.unpack_from('<%dQ'%c,s.d,o)
        elif T=='char':return s.d[o:o+c].split(b'\0')[0].decode('utf8','replace') if c>1 else s.d[o]
        elif T in('float','int','short','int64_t','uint64_t','int8_t','ushort'):r=struct.unpack_from('<%d%s'%(c,{'float':'f','int':'i','short':'h','int64_t':'q','uint64_t':'Q','int8_t':'b','ushort':'H'}[T]),s.d,o)
        else:return o
        return r[0] if c==1 else r
    def arr(s,ptr,typ):
        b=s.blocks[ptr];size=s.S[s.by[typ]][1];return b,size
    def near(s,ptr,after):
        """Bir xil eski manzil qayta ishlatilgan bo'lsa, egasidan keyingi birinchi blok olinadi."""
        L=s.multi.get(ptr)
        if not L:return None
        for b in L:
            if b[1]>after:return b
        return L[-1]
