import fs from "fs";
const D="../mh/", rd=f=>fs.readFileSync(D+f,"utf8");
const V=[],faces=[];let g="";
for(const l of rd("base.obj").split("\n")){const p=l.trim().split(/\s+/);
 if(p[0]=="v")V.push([+p[1],+p[2],+p[3]]);else if(p[0]=="g")g=p[1];else if(p[0]=="f")faces.push([g,p.slice(1).map(x=>parseInt(x)-1)]);}
for(const [f,w] of [["caucasian-male-young.target",1],["universal-male-young-maxmuscle-averageweight.target",.72],["universal-male-young-maxmuscle-minweight.target",.38],["male-young-maxmuscle-averageweight-idealproportions.target",.8]])
 for(const l of rd(f).split("\n")){if(!l||l[0]=="#")continue;const p=l.trim().split(/\s+/);const v=V[+p[0]];for(let i=0;i<3;i++)v[i]+=w*+p[i+1];}
const sk=JSON.parse(rd("default.mhskel")),W=JSON.parse(rd("default_weights.mhw")).weights;
const J=n=>{const a=sk.joints[n],m=[0,0,0];for(const i of a)for(let k=0;k<3;k++)m[k]+=V[i][k]/a.length;return m};
const head=b=>J(sk.bones[b].head),tail=b=>J(sk.bones[b].tail);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/Math.hypot(...a));
const rot=(p,o,ax,t)=>{const v=sub(p,o),c=Math.cos(t),s=Math.sin(t);return add(o,add(add(mul(v,c),mul(cross(ax,v),s)),mul(ax,dot(ax,v)*(1-c))))};
/* --- vertex weights --- */
const vw=V.map(()=>({}));for(const b in W)for(const [i,w] of W[b])vw[i][b]=w;
/* --- bake the grip --- */
const grip={};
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
for(const [gr,f] of faces){const y=cy(f),arm=isArm(f);
 if(gr=="body"){if(!arm&&((y<waist-.45&&y>hem+.5)||y<shoeTop-.1))continue;F.push([0,f]);}
 else if(gr=="helper-tights"&&!arm&&!f.some(i=>Math.abs(V[i][0])>2.9&&V[i][1]>hem-1)){if(y<waist&&y>hem)F.push([1,f]);else if(y<shoeTop)F.push([2,f]);}
 else if(/helper-[lr]-eye$/.test(gr))F.push([3,f]);}
/* --- output verts (split by material) --- */
const OR=[],id=new Map(),P=[],I=[],M=[],SI=[],SW=[];
for(const [m,f] of F){const q=f.map(i=>{const k=i+"_"+m;if(!id.has(k)){id.set(k,P.length);P.push(V[i]);OR.push(i);M.push(m);
  const a={};for(const b in vw[i])a[map[b]]=(a[map[b]]||0)+vw[i][b];let l=Object.entries(a).sort((x,y)=>y[1]-x[1]).slice(0,4);const t=l.reduce((s,x)=>s+x[1],0)||1;if(!l.length)l=[["pelvis",1]];
  while(l.length<4)l.push(["pelvis",0]);SI.push(l.map(x=>bones.indexOf(x[0])));const w=l.map(x=>Math.round(x[1]/t*255));w[0]+=255-w.reduce((a,b)=>a+b);SW.push(w);}return id.get(k)});
 I.push(q[0],q[1],q[2]);if(q.length>3)I.push(q[0],q[2],q[3]);}
function classify(){
 // 1 chest 2 fdelt 3 sdelt 4 rdelt 5 biceps 6 triceps 7 forearm 8 lats 9 traps 10 lowback 11 abs 12 glutes 13 quads 14 hams 15 calves 16 adductors
 const T=P.map(tr),jj={};for(const k in jp)jj[k]=tr(jp[k]);const N=T.map(()=>[0,0,0]);
 for(let i=0;i<I.length;i+=3){const [a,b,c]=[I[i],I[i+1],I[i+2]],nn=cross(sub(T[b],T[a]),sub(T[c],T[a]));for(const k of [a,b,c])N[k]=add(N[k],nn);}
 const eyeC={};for(const s of "LR"){const e=T.filter((p,i)=>M[i]==3&&(p[0]>0)==(s=="L"));eyeC[s]=[0,1,2].map(k=>e.reduce((a,p)=>a+p[k],0)/e.length);}
 const hd=T.filter((p,i)=>p[1]>1.6);console.log("eye",eyeC.L,"headtop",Math.max(...hd.map(p=>p[1])),"z",Math.min(...hd.map(p=>p[2])),Math.max(...hd.map(p=>p[2])));
 return T.map((p,i)=>{const nn=norm(N[i].some(x=>x)?N[i]:[0,1,0]),s=p[0]>=0?"L":"R",ax=Math.abs(p[0]),y=p[1],nx=nn[0]*(s=="L"?1:-1);
  if(M[i]==3){const c=eyeC[s];return Math.hypot(p[0]-c[0],p[1]-c[1])<.0068&&p[2]>c[2]?19:0;}
  if(M[i]>=2)return 0;
  if((SI[i].reduce((a,b,k)=>a+(bones[b]=="head"?SW[i][k]:0),0))>120){const z=p[2],hl=1.617+Math.min(1,Math.max(0,(z+.015)/.135))*.108;if(y>hl&&!(ax>.074&&y<1.70&&z<.06&&z>-.01))return 17;
   if(z>.115&&y>eyeC.L[1]+.016&&y<eyeC.L[1]+.0285&&ax>.014&&ax<.052)return 18;return 0;}
  const bw={};SI[i].forEach((b,k)=>bw[bones[b].replace(/[LR]$/,"")]=(bw[bones[b].replace(/[LR]$/,"")]||0)+SW[i][k]/255);
  const g=b=>bw[b]||0,arm=g("uarm")+g("shld");
  if(g("hand")>.5||g("foot")>.6||g("head")>.4||g("neck")>.75)return 0;
  if(g("farm")+g("twist")>.5)return 7;
  const A=jj["uarm"+s],B=jj["farm"+s],u=norm(sub(B,A)),L=Math.hypot(...sub(B,A)),t=dot(sub(p,A),u)/L,f=sub(jj["hand"+s],B),b=norm(sub(f,mul(u,dot(f,u))));
  const lat=norm(sub([s=="L"?1:-1,.6,0],mul(u,dot([s=="L"?1:-1,.6,0],u))));
  if(arm>.45){const side=dot(nn,lat),fr=nn[2];
   if(t<.34+.24*Math.max(0,side)&&side>-.45)return fr>.62?2:fr<-.55?4:3;
   return dot(nn,b)>-.05?5:6;}
  const thigh=g("thigh"),shin=g("shin");
  if(shin>.5){const t2=(jj["shin"+s][1]-y)/(jj["shin"+s][1]-jj["foot"+s][1]);return t2>.1&&t2<.72&&(nn[2]<.1||nx>.75)?15:t2<.02&&nn[2]>0?13:0;}
  if(y<.80||thigh>.6){if(nn[2]<-.05&&y>.845)return 12;if(nx<-.55&&y>.62)return 16;return nn[2]>-.12?13:14;}
  if(y<1.06&&nn[2]<-.1&&ax>.012&&y<1.02)return 12;
  if(y<1.0&&nx>.5)return 12;
  if(nn[2]>.12&&y>1.215&&y<1.425&&ax<.215&&!(nx>.82))return 1;
  if(y>=1.40&&nn[2]>.35)return 0;
  if(nn[2]>.25||(nx>.2&&nn[2]>.12&&y<1.2))return y>.9&&y<1.24?11:0;
  if(y>1.40||(nn[2]<-.2&&y>1.2&&ax<.02+(y-1.2)*.62))return 9;
  if(y>1.085&&(nn[2]<.2))return ax<.035&&y<1.2?10:8;
  return ax<.11&&nn[2]<0?10:11;});}
{ // straight hem, waistband and shoe collar: snap open edges onto a plane
 const ec=new Map();for(let i=0;i<I.length;i+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){const x=I[i+a],y=I[i+b],k=x<y?x+"_"+y:y+"_"+x;ec.set(k,(ec.get(k)||0)+1);}
 const bd=new Set();for(const [k,v] of ec)if(v==1)k.split("_").forEach(i=>bd.add(+i));
 for(const i of bd){const m=M[i];if(m==1||m==2){P[i]=[...P[i]];const y=P[i][1];if(m==2)P[i][1]=shoeTop;else P[i][1]=Math.abs(y-hem)<Math.abs(y-waist)?hem:waist;}}
}
{ // lift the shorts 5 mm off the skin
 const N=P.map(()=>[0,0,0]);for(let i=0;i<I.length;i+=3){const [a,b,d]=[I[i],I[i+1],I[i+2]],nn=cross(sub(P[b],P[a]),sub(P[d],P[a]));for(const k of [a,b,d])N[k]=add(N[k],nn);}
 P.forEach((p,i)=>{if(M[i]==1){const n=norm(N[i]);P[i]=add(p,mul([n[0],0,n[2]],.055));}});}
/* scale: decimetre -> metre; floor at 0 */
const minY=Math.min(...P.map(p=>p[1])),S=.1,tr=p=>[p[0]*S,(p[1]-minY)*S,p[2]*S];
const Q=32767/1.2,n=P.length,buf=Buffer.alloc(n*(6+4+4+1)+(n%2?1:0)+I.length*2);let o=0;
for(const p of P){const t=tr(p);t[1]-=1;for(const x of t){buf.writeInt16LE(Math.round(x*Q),o);o+=2;}}
for(const s of SI)for(const x of s)buf[o++]=x;for(const s of SW)for(const x of s)buf[o++]=x;const MU=classify();for(let i=0;i<n;i++)buf[o++]=M[i]|(MU[i]<<2);if(n%2)o++;
for(const i of I){buf.writeUInt16LE(i,o);o+=2;}
const hv=[];P.forEach((p,i)=>{if(VO.has(OR[i]))hv.push(i);});const hb=Buffer.alloc(hv.length*8);hv.forEach((i,k)=>{hb.writeUInt16LE(i,k*8);const t=tr(VO.get(OR[i]));t[1]-=1;t.forEach((x,j)=>hb.writeInt16LE(Math.round(x*Q),k*8+2+j*2));});
fs.writeFileSync("body.bin",Buffer.concat([buf,hb]));
const r4=a=>a.map(x=>+x.toFixed(4)),jo={};for(const k in jp)jo[k]=r4(tr(jp[k]));
const gr={};for(const s of "LR")gr[s]={c:r4(tr(grip[s].c)),axis:r4(grip[s].axis),palm:r4(grip[s].palm),dir:r4(grip[s].dir)};
fs.writeFileSync("rig.js","export const RIG="+JSON.stringify({n,ni:I.length,nh:hv.length,q:+(1/Q).toPrecision(8),bones,j:jo,grip:gr})+";\n");
console.log(n,I.length/3,buf.length,jo,gr);
