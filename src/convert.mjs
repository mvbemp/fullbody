import fs from "fs";
const D="../mh/", rd=f=>fs.readFileSync(D+f,"utf8");
const V=[],VT=[],faces=[];let g="";
for(const l of rd("base.obj").split("\n")){const p=l.trim().split(/\s+/);
 if(p[0]=="v")V.push([+p[1],+p[2],+p[3]]);else if(p[0]=="vt")VT.push([+p[1],+p[2]]);else if(p[0]=="g")g=p[1];else if(p[0]=="f")faces.push([g,p.slice(1).map(x=>parseInt(x)-1),p.slice(1).map(x=>+x.split("/")[1]-1)]);}
for(const [f,w] of [["caucasian-male-young.target",1],["universal-male-young-maxmuscle-averageweight.target",.92],["universal-male-young-maxmuscle-minweight.target",.46],["male-young-maxmuscle-averageweight-idealproportions.target",.8]])
 for(const l of rd(f).split("\n")){if(!l||l[0]=="#")continue;const p=l.trim().split(/\s+/);const v=V[+p[0]];for(let i=0;i<3;i++)v[i]+=w*+p[i+1];}
const V0=V.map(v=>[...v]);{const d=JSON.parse(fs.readFileSync("../cgd.json","utf8"));for(const k in d)for(let i=0;i<3;i++)V[+k][i]+=d[k][i];}
const sk=JSON.parse(rd("default.mhskel")),W=JSON.parse(rd("default_weights.mhw")).weights;
const J=n=>{const a=sk.joints[n],m=[0,0,0];for(const i of a)for(let k=0;k<3;k++)m[k]+=V0[i][k]/a.length;return m};
const head=b=>J(sk.bones[b].head),tail=b=>J(sk.bones[b].tail);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/Math.hypot(...a));
const rot=(p,o,ax,t)=>{const v=sub(p,o),c=Math.cos(t),s=Math.sin(t);return add(o,add(add(mul(v,c),mul(cross(ax,v),s)),mul(ax,dot(ax,v)*(1-c))))};
/* --- vertex weights --- */
const vw=V.map(()=>({}));for(const b in W)for(const [i,w] of W[b])vw[i][b]=w;
/* --- bake the grip --- */
const grip={};
/* --- MakeHuman kiyim, soch, ko'z: tanaga moslash (.mhclo) --- */
const A="../dl/mhs/x/",EXTRA=[];
function wear(m,dir,name,flt){const ov=[],ot=[],of=[];
 for(const l of fs.readFileSync(A+dir+name+".obj","utf8").split("\n")){const p=l.trim().split(/\s+/);if(p[0]=="v")ov.push(1);else if(p[0]=="vt")ot.push([+p[1],+p[2]]);else if(p[0]=="f")of.push(p.slice(1).map(x=>x.split("/").map(y=>+y-1)));}
 const L=fs.readFileSync(A+dir+name+".mhclo","utf8").split("\n"),sc=[1,1,1];let on=false;const pos=[],wts=[];
 for(const l of L){const p=l.trim().split(/\s+/);const k=["x_scale","y_scale","z_scale"].indexOf(p[0]);if(k>=0)sc[k]=Math.abs(V[+p[1]][k]-V[+p[2]][k])/+p[3];
  if(p[0]=="verts"){on=true;continue;}if(!on||!/^\d+$/.test(p[0]))continue;if(pos.length>=ov.length)break;
  if(p.length==1){pos.push([...V[+p[0]]]);wts.push({...vw[+p[0]]});}
  else{const v=p.slice(0,3).map(Number),w=p.slice(3,6).map(Number),d=p.slice(6,9).map(Number);pos.push([0,1,2].map(k=>v.reduce((s,i,j)=>s+V[i][k]*w[j],0)+(d[k]||0)*sc[k]));const o={};v.forEach((i,j)=>{for(const b in vw[i])o[b]=(o[b]||0)+vw[i][b]*Math.max(0,w[j]);});wts.push(o);}}
 if(m==2){const lo=Math.min(...pos.map(p=>p[1])),top=minFoot+.75;for(const p of pos)if(p[1]<top)p[1]=minFoot+(p[1]-lo)*(top-minFoot)/(top-lo);}
 if(pos.length!=ov.length)throw Error(name+" "+pos.length+"/"+ov.length);const b0=V.length,t0=VT.length;pos.forEach((p,i)=>{V.push(p);vw.push(wts[i]);});VT.push(...ot);
 for(const f of of){const q=f.map(x=>x[0]);if(!flt||flt(q.map(i=>pos[i])))EXTRA.push([m,q.map(i=>i+b0),f.map(x=>x[1]+t0)]);}
 console.error(name,ov.length,of.length,"y",Math.min(...pos.map(p=>p[1])).toFixed(3),Math.max(...pos.map(p=>p[1])).toFixed(3));return pos;}
const HAIR=process.env.HAIR||"short01",minFoot=Math.min(...faces.filter(f=>f[0]=="helper-tights").flatMap(f=>f[1].map(i=>V[i][1])));
const SOCK=V[0]&&J(sk.bones["foot.L"].head)[1]+.42;wear(2,"clothes/shoes05/","shoes05",q=>q.reduce((s,p)=>s+p[1],0)/q.length<SOCK);wear(3,"eyes/low-poly/","low-poly");wear(4,"hair/"+HAIR+"/",HAIR);wear(5,"eyebrows/eyebrow012/","eyebrow012");wear(6,"eyelashes/eyelashes01/","eyelashes01");console.error("minFoot",minFoot);
for(const s of ["L","R"]){
 const hj={};for(const b in sk.bones)if(b.endsWith("."+s)&&/^finger|^meta|^wrist/.test(b))hj[b]=[head(b),tail(b)];
 const kI=hj["finger2-1."+s][0],kP=hj["finger5-1."+s][0],kM=hj["finger3-1."+s][0],wr=hj["wrist."+s][0];
 const dir=norm(sub(kM,wr));let across=sub(kP,kI);across=norm(sub(across,mul(dir,dot(across,dir))));let pn=norm(cross(dir,across));
 const tipDev=sub(hj["finger3-3."+s][1],kM);const th=sub(hj["finger1-3."+s][1],kM);
 if(dot(tipDev,pn)+dot(th,pn)*.5<0)pn=mul(pn,-1);
 // rotating dir about ax by +t must move toward pn
 let ax=across;if(dot(cross(ax,dir),pn)<0)ax=mul(ax,-1);
 const ang={2:[66,82,48],3:[70,84,48],4:[74,84,48],5:[78,82,46]};
 const xf={}; // bone -> list of [origin,axis,angle] applied from distal to proximal
 for(const f of [2,3,4,5]){let ops=[];for(let j=1;j<=3;j++){const b=`finger${f}-${j}.${s}`;ops=[[hj[b][0],ax,ang[f][j-1]*Math.PI/180],...ops];xf[b]=ops;}}
 {let ops=[];const tax=norm(add(mul(dir,.75),mul(ax,.35)));let sg=1;const t0=hj["finger1-1."+s][0],t3=hj["finger1-3."+s][1];
  if(dot(sub(rot(t3,t0,tax,.5),t3),pn)<0)sg=-1;
  const a=[38,18,30];const bax=norm(cross(sub(t3,t0),pn));
  for(let j=1;j<=3;j++){const b=`finger1-${j}.${s}`;ops=[[hj[b][0],j==1?tax:mul(across,0).map((_,i)=>ax[i]*.6+tax[i]*sg*.8),(j==1?sg:1)*a[j-1]*Math.PI/180],...ops];ops[0][1]=norm(ops[0][1]);xf[b]=ops;}}
 const out=[];
 for(let i=0;i<V.length;i++){let any=false;for(const b in vw[i])if(xf[b])any=true;if(!any)continue;
  let r=[0,0,0],tot=0;for(const b in vw[i]){const w=vw[i][b];let p=V[i];if(xf[b])for(const [o,a,t] of xf[b])p=rot(p,o,a,t);r=add(r,mul(p,w));tot+=w;}out.push([i,mul(r,1/tot)]);}
 grip[s]={c:add(add(kM,mul(pn,.27)),mul(dir,.06)),axis:mul(across,1),palm:pn,dir,wrist:wr};
 hj.out=out;grip[s].out=out;}
/* --- joints --- */
const bones=["pelvis","spine","chest","neck","head"],map={};
const set=(t,...a)=>a.forEach(b=>map[b]=t);
set("pelvis","root","pelvis.L","pelvis.R","spine05");set("spine","spine04","spine03");set("chest","spine02","spine01","breast.L","breast.R");set("neck","neck01","neck02","neck03");
const jp={pelvis:head("root"),spine:head("spine04"),chest:head("spine02"),neck:head("neck01"),head:head("head"),headTop:tail("head")};
for(const s of ["L","R"]){bones.push(...["clav","shld","uarm","farm","twist","hand","thigh","shin","foot"].map(b=>b+s));
 set("clav"+s,"clavicle."+s);set("shld"+s,"shoulder01."+s);set("uarm"+s,"upperarm01."+s,"upperarm02."+s);set("farm"+s,"lowerarm01."+s);set("twist"+s,"lowerarm02."+s);
 set("thigh"+s,"upperleg01."+s,"upperleg02."+s);set("shin"+s,"lowerleg01."+s,"lowerleg02."+s);
 for(const b in sk.bones){if(b.endsWith("."+s)){if(/^finger|^meta|^wrist/.test(b))map[b]="hand"+s;if(/^toe|^foot/.test(b))map[b]="foot"+s;}}
 Object.assign(jp,{["clav"+s]:head("clavicle."+s),["shld"+s]:head("upperarm01."+s),["uarm"+s]:head("upperarm01."+s),["farm"+s]:head("lowerarm01."+s),["twist"+s]:head("lowerarm02."+s),["hand"+s]:head("wrist."+s),
  ["thigh"+s]:head("upperleg01."+s),["shin"+s]:head("lowerleg01."+s),["foot"+s]:head("foot."+s),["toe"+s]:tail("foot."+s)});}
for(const b in sk.bones)if(!map[b])map[b]="head";
const VO=new Map();for(const s of ["L","R"])for(const [i,p] of grip[s].out){VO.set(i,V[i]);V[i]=p;}
/* --- choose faces --- */
const hipY=jp.thighL[1],kneeY=jp.shinL[1],ankY=jp.footL[1];
const waist=hipY+1.35,hem=hipY-(hipY-kneeY)*.42,shoeTop=ankY+.28;
const cy=f=>f.reduce((s,i)=>s+V[i][1],0)/f.length;
const isArm=f=>f.some(i=>Object.keys(vw[i]).some(b=>/arm|wrist|finger|meta/.test(b)&&vw[i][b]>.3));
const F=[];
const sockTop=jp.footL[1]+.42;
for(const [gr,f,t] of faces){const y=cy(f),arm=isArm(f);
 if(gr=="body"){if(!arm&&((y<waist-.4&&y>hem+.45)||y<sockTop-.12))continue;F.push([0,f,t]);}}
for(const [gr,f,t] of faces)if(gr=="body"&&!isArm(f)&&cy(f)<waist&&cy(f)>hem)F.push([1,f,t]);
F.push(...EXTRA);F.sort((a,b)=>a[0]-b[0]);
/* --- output verts (split by material and uv) --- */
const OR=[],id=new Map(),first=new Map(),WE=[],UVO=[],P=[],I=[],M=[],SI=[],SW=[],GR=[0,0,0,0,0,0,0];
for(const [m,f,t] of F){const q=f.map((i,j)=>{const k=i+"_"+m+"_"+t[j];if(!id.has(k)){id.set(k,P.length);const wk=i+"_"+m;if(!first.has(wk))first.set(wk,P.length);WE.push(first.get(wk));UVO.push(VT[t[j]]||[0,0]);P.push(V[i]);OR.push(i);M.push(m);
  const a={};for(const b in vw[i])a[map[b]]=(a[map[b]]||0)+vw[i][b];let l=Object.entries(a).sort((x,y)=>y[1]-x[1]).slice(0,4);const tt=l.reduce((s,x)=>s+x[1],0)||1;if(!l.length)l=[["pelvis",1]];
  while(l.length<4)l.push(["pelvis",0]);SI.push(l.map(x=>bones.indexOf(x[0])));const w=l.map(x=>Math.round(x[1]/tt*255));w[0]+=255-w.reduce((a,b)=>a+b);SW.push(w);}return id.get(k)});
 for(let k=2;k<q.length;k++){if(k==3&&q[3]==q[0])continue;I.push(q[0],q[k-1],q[k]);GR[m]+=3;}}
{const S=[];for(const [gr,f] of faces){if(gr!="helper-tights"||isArm(f))continue;const y=cy(f);if(y>waist+.6||y<hem-.6)continue;const q=f.map(i=>V[i]);if(q.length<4)q.push(q[0]);for(let a=0;a<=7;a++)for(let b=0;b<=7;b++){const u=a/7,v=b/7;S.push([0,1,2].map(k=>(q[0][k]*(1-u)+q[1][k]*u)*(1-v)+(q[3][k]*(1-u)+q[2][k]*u)*v));}}
 const done=new Map();P.forEach((p,i)=>{if(M[i]!=1)return;if(!done.has(WE[i])){let b=1e9,r=p;for(const s of S){const d=(s[0]-p[0])**2+(s[1]-p[1])**2+(s[2]-p[2])**2;if(d<b){b=d;r=s;}}done.set(WE[i],[...r]);}P[i]=done.get(WE[i]);});
 const ad={};for(let i=0;i<I.length;i+=3)if(M[I[i]]==1)for(const [a,b] of [[0,1],[1,2],[2,0]]){const x=WE[I[i+a]],y=WE[I[i+b]];(ad[x]=ad[x]||new Set()).add(y);(ad[y]=ad[y]||new Set()).add(x);}
 for(let it=0;it<6;it++){const nx={};for(const k in ad){const r=[0,0,0];for(const j of ad[k])for(let a=0;a<3;a++)r[a]+=P[j][a]/ad[k].size;nx[k]=P[k].map((x,a)=>x*.5+r[a]*.5);}for(const k in ad)done.set(+k,nx[k]);P.forEach((p,i)=>{if(M[i]==1)P[i]=done.get(WE[i]);});}}
{ // straight hem, waistband and shoe collar: snap open edges onto a plane
 const ec=new Map();for(let i=0;i<I.length;i+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){const x=WE[I[i+a]],y=WE[I[i+b]],k=x<y?x+"_"+y:y+"_"+x;ec.set(k,(ec.get(k)||0)+1);}
 const bd=new Set();for(const [k,v] of ec)if(v==1)k.split("_").forEach(i=>bd.add(+i));
 for(let i=0;i<P.length;i++){if(!bd.has(WE[i]))continue;const m=M[i];if(m==2&&P[i][1]>SOCK-.12){P[i]=[...P[i]];P[i][1]=SOCK;}if(m==1){P[i]=[...P[i]];const y=P[i][1];P[i][1]=Math.abs(y-hem)<Math.abs(y-waist)?hem:waist;}}
}
{ // lift the shorts 5 mm off the skin
 const N=P.map(()=>[0,0,0]);for(let i=0;i<I.length;i+=3){const [a,b,d]=[I[i],I[i+1],I[i+2]],nn=cross(sub(P[b],P[a]),sub(P[d],P[a]));for(const k of [a,b,d])N[WE[k]]=add(N[WE[k]],nn);}
 P.forEach((p,i)=>{if(M[i]==1){const n=norm(N[WE[i]]);P[i]=add(p,mul([n[0],0,n[2]],.055));}});}
/* scale: decimetre -> metre; floor at 0 */
const minY=minFoot,S=.1,tr=p=>[p[0]*S,(p[1]-minY)*S,p[2]*S];
const Q=32767/1.2,n=P.length,parts=[],i16=a=>parts.push(Buffer.from(Int16Array.from(a).buffer)),u16=a=>parts.push(Buffer.from(Uint16Array.from(a).buffer));
i16(P.flatMap(p=>{const t=tr(p);t[1]-=1;return t.map(x=>Math.round(x*Q));}));const TL={2:[0,0,.5],3:[0,.5,.25],4:[.5,0,.5],5:[.25,.5,.25],6:[.5,.5,.25]},uv=UVO.map(([u,v],i)=>{const t=TL[M[i]];u=Math.min(.998,Math.max(.002,u));v=1-Math.min(.998,Math.max(.002,v));return t?[t[0]+u*t[2],t[1]+v*t[2]]:[u,v];});u16(uv.flatMap(u=>u.map(x=>Math.round(Math.min(1,Math.max(0,x))*65535))));u16(WE);if(n%2)u16([0]);u16(I);if(I.length%2)u16([0]);
parts.push(Buffer.from(SI.flat()),Buffer.from(SW.flat()));const buf=Buffer.concat(parts);
const hv=[];P.forEach((p,i)=>{if(VO.has(OR[i]))hv.push(i);});const hb=Buffer.alloc(hv.length*8);hv.forEach((i,k)=>{hb.writeUInt16LE(i,k*8);const t=tr(VO.get(OR[i]));t[1]-=1;t.forEach((x,j)=>hb.writeInt16LE(Math.round(x*Q),k*8+2+j*2));});
{const{aylantir}=await import("./kalit.mjs"),z=(await import("zlib")).deflateSync(Buffer.concat([buf,hb]),{level:9});fs.writeFileSync("body.bin",aylantir(new Uint8Array(z)));}
const r4=a=>a.map(x=>+x.toFixed(4)),jo={};for(const k in jp)jo[k]=r4(tr(jp[k]));
const gr={};for(const s of "LR")gr[s]={c:r4(tr(grip[s].c)),axis:r4(grip[s].axis),palm:r4(grip[s].palm),dir:r4(grip[s].dir)};
fs.writeFileSync("rig.js","export const RIG="+JSON.stringify({n,gr:GR,ni:I.length,nh:hv.length,q:+(1/Q).toPrecision(8),bones,j:jo,grip:gr})+";\n");
console.log(n,I.length/3,buf.length,GR,"soleY",Math.min(...P.map(p=>tr(p)[1])));
