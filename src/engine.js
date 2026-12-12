import {OrthographicCamera,Texture,LinearFilter,LinearMipmapLinearFilter,Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,BufferAttribute,SkinnedMesh,Skeleton,Bone,Vector3,Quaternion,Matrix4,MeshStandardMaterial,MeshDepthMaterial,RGBADepthPacking,Vector4,HemisphereLight,DirectionalLight,Mesh,Group,CylinderGeometry,BoxGeometry,SphereGeometry,TorusGeometry,CircleGeometry,ShadowMaterial,PCFShadowMap,Color,Box3,Raycaster,Vector2,SRGBColorSpace,ACESFilmicToneMapping,DoubleSide,PMREMGenerator} from "three";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
import {RIG} from "./rig.js";
import {unzlibSync} from "three/addons/libs/fflate.module.js";
import {aylantir} from "./kalit.mjs";
import {EX as EX1} from "./exercises.js";
import {EX2} from "./exercises2.js";
const EX={...EX1,...EX2};
const V=(a,b,c)=>Array.isArray(a)?new Vector3(...a):new Vector3(a,b,c),D=Math.PI/180,X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
const J={};for(const k in RIG.j)J[k]=V(RIG.j[k]);
const MUS={chest:1,fdelt:2,sdelt:3,rdelt:4,biceps:5,triceps:6,forearm:7,lats:8,traps:9,lowback:10,abs:11,glutes:12,quads:13,hams:14,calves:15,adductors:16};
/* ---------- geometry ---------- */
let geo,mats,uvs,weld,adj,posA=[],norA=[],rstA,vs,tex={};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
// Choklar ko‘rinmasin: bitta nuqtaning nusxalari bir xil normal oladi.
function normals(p,idx){const n=p.length/3,N=new Float32Array(n*3);for(let i=0;i<idx.length;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const k of [idx[i],idx[i+1],idx[i+2]]){const w=weld[k]*3;N[w]+=x;N[w+1]+=y;N[w+2]+=z;}}
 for(let i=0;i<n;i++){const w=weld[i]*3,l=w==i*3?Math.hypot(N[w],N[w+1],N[w+2])||1:1;for(let k=0;k<3;k++)N[i*3+k]=N[w+k]/l;}return N;}
function build(buf,mask){
 const n=RIG.n;let o=0;const t16=(T,k)=>{const a=new T(buf,o,k);o+=k*2;return a;},p16=t16(Int16Array,n*3),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=p16[i]*RIG.q+(i%3==1?1:0);
 uvs=t16(Uint16Array,n*2);weld=t16(Uint16Array,n);if(n%2)o+=2;const idx=t16(Uint16Array,RIG.ni);if(RIG.ni%2)o+=2;const si=new Uint8Array(buf,o,n*4);o+=n*4;const sw=new Uint8Array(buf,o,n*4);o+=n*4;
 const hv=new DataView(buf,o),po=pos.slice();for(let i=0;i<RIG.nh;i++){const k=hv.getUint16(i*8,true);for(let j=0;j<3;j++)po[k*3+j]=hv.getInt16(i*8+2+j*2,true)*RIG.q+(j==1?1:0);}
 mats=new Uint8Array(n);{let s=0;RIG.gr.forEach((c,m)=>{for(let i=s;i<s+c;i++)mats[idx[i]]=m;s+=c;});}
 rstA=[pos.slice(),po.slice()];adj=Array.from({length:n},()=>new Set());for(let i=0;i<idx.length;i+=3){const a=weld[idx[i]],b=weld[idx[i+1]],c=weld[idx[i+2]];adj[a].add(b).add(c);adj[b].add(a).add(c);adj[c].add(a).add(b);}adj=adj.map(s=>[...s]);
 relax(si,sw,pos);sample(mask);shorts(pos,po,normals(pos,idx));
 const A=(a,k,nrm)=>new BufferAttribute(a,k,nrm);posA=[A(pos,3),A(po,3)];norA=[A(normals(pos,idx),3),A(normals(po,idx),3)];
 geo=new BufferGeometry();for(const [k,a] of Object.entries({position:posA[0],normal:norA[0],uv:A(uvs,2,true),skinIndex:A(si,4),skinWeight:A(sw,4,true),aR:A(rstA[0],3),color:cavity(pos,norA[0].array)}))geo.setAttribute(k,a);
 geo.setIndex(A(idx,1));const g=RIG.gr,rest=g.slice(2).reduce((a,b)=>a+b);geo.addGroup(0,g[0],0);geo.addGroup(g[0],g[1],1);geo.addGroup(g[0]+g[1],rest,2);
}
// Bo‘g‘im atrofida suyaklar ta’siri yumshoq o‘tadi: son, yelka va tirsak burchaksiz bukiladi.
const HEM=.7665,WST=1.0826,TH=["thighL","thighR"].map(k=>RIG.bones.indexOf(k)),PV=RIG.bones.indexOf("pelvis"),SP=RIG.bones.indexOf("spine");
function relax(si,sw,pos){const n=RIG.n,B=RIG.bones.length;let W=new Float32Array(n*B);for(let i=0;i<n;i++)for(let k=0;k<4;k++)W[i*B+si[i*4+k]]+=sw[i*4+k]/255;
 // Shorti va uning ostidagi teri bitta tana bo‘lib bukiladi (bir xil UV = bir xil joy).
 const G=Array.from(weld),root=i=>{while(G[i]!=i)i=G[i];return i;},key=new Map();for(let i=0;i<n;i++)if(mats[i]<2){const k=uvs[i*2]*65536+uvs[i*2+1],j=key.get(k);if(j===undefined)key.set(k,i);else{const a=root(i),b=root(j);if(a!=b)G[Math.max(a,b)]=Math.min(a,b);}}
 for(let i=0;i<n;i++)G[i]=root(i);const A={};for(let i=0;i<n;i++)if(weld[i]==i&&mats[i]<2&&adj[i].length){const s=A[G[i]]||=new Set();for(const j of adj[i])s.add(G[j]);}
 const rep=Object.keys(A).map(Number),AD=rep.map(i=>[...A[i]]);
 for(let it=0;it<RELAX;it++){const o=W.slice();for(let r=0;r<rep.length;r++){const i=rep[r],a=AD[r],k=.5/a.length;for(let b=0;b<B;b++){let s=0;for(const j of a)s+=W[j*B+b];o[i*B+b]=W[i*B+b]*.5+s*k;}}W=o;}
 for(let i=0;i<n;i++){if(mats[i]>1)continue;const w=G[i]*B,l=[];if(w==i*B){const y=pos[i*3+1];if(y>.96){for(const b of TH){const d=W[w+b]*ss(.98,1.07,y);W[w+b]-=d;W[w+PV]+=d;}const T=W[w+PV]+W[w+SP],s=Math.max(W[w+SP],T*ss(.96,1.085,y));W[w+SP]=s;W[w+PV]=T-s;}}for(let b=0;b<B;b++)if(W[w+b]>.004)l.push([W[w+b],b]);l.sort((x,y)=>y[0]-x[0]);l.length=Math.min(4,l.length);const s=l.reduce((a,x)=>a+x[0],0);let u=255;for(let k=3;k>=0;k--){const q=l[k];if(!q){si[i*4+k]=0;sw[i*4+k]=0;continue;}const v=k?Math.round(q[0]/s*255):u;u-=v;si[i*4+k]=q[1];sw[i*4+k]=v;}}}
const RELAX=8;
// Har bir nuqtada 16 mushak chetigacha masofa (mm), atlas bo‘laklaridan.
function sample(img){const R=img.height/2,c=document.createElement("canvas");c.width=R*3;c.height=R*2;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(img,0,0);const d=g.getImageData(0,0,R*3,R*2).data,n=RIG.n;vs=new Float32Array(n*17);
 for(let i=0;i<n;i++){if(mats[i]>1)continue;const x=Math.min(R-1,uvs[i*2]/65535*R|0),y=Math.min(R-1,uvs[i*2+1]/65535*R|0);for(let m=0;m<16;m++){const t=m/3|0;vs[i*17+m+1]=(d[((y+(t/3|0)*R)*R*3+x+t%3*R)*4+m%3]-128)/127*16;}}}
// Shorti pastga qarab kengayadi, tanaga yopishmaydi.
function shorts(pos,po,N){const n=RIG.n;let e=new Float32Array(n*3);for(let i=0;i<n;i++)if(mats[i]==1){const f=.002+(1-ss(.767,.93,pos[i*3+1]))*.004;e[i*3]=N[i*3]*f;e[i*3+2]=N[i*3+2]*f;}
 for(let it=0;it<5;it++){const b=e.slice();for(let i=0;i<n;i++)if(mats[i]==1)for(let k=0;k<3;k+=2){let s=b[weld[i]*3+k]*2,c=2;for(const j of adj[weld[i]]){s+=b[j*3+k];c++;}e[i*3+k]=s/c;}}
 // Shorti ostidagi teri ichkariga tortiladi: bukilganda teshib chiqmaydi.
 for(let i=0;i<n;i++)if(!mats[i]){const y=pos[i*3+1],f=-.008*ss(HEM-.006,HEM+.012,y)*(1-ss(WST-.012,WST+.004,y));if(f<0&&N[i*3]!==undefined)for(let k=0;k<3;k++)e[i*3+k]=N[i*3+k]*f*(Math.abs(pos[i*3])<.26?1:0);}
 for(let i=0;i<n*3;i++){pos[i]+=e[i];po[i]+=e[i];}}
// Chuqurchalardagi yumshoq soya.
function cavity(P,N){const n=RIG.n,col=new Float32Array(n*3);let cav=new Float32Array(n);
 for(let i=0;i<n;i++){let x=0,y=0,z=0,e=0;for(const j of adj[weld[i]]){const a=P[j*3]-P[i*3],b=P[j*3+1]-P[i*3+1],c=P[j*3+2]-P[i*3+2];x+=a;y+=b;z+=c;e+=Math.hypot(a,b,c);}cav[i]=e?(x*N[i*3]+y*N[i*3+1]+z*N[i*3+2])/e:0;}
 const bl=a=>{const b=new Float32Array(n);for(let i=0;i<n;i++){let s=a[weld[i]]*2,c=2;for(const j of adj[weld[i]]){s+=a[j];c++;}b[i]=s/c;}return b;};
 cav=bl(cav);const wide=bl(bl(bl(cav)));for(let i=0;i<n;i++){const k=mats[i]>1?1:1-Math.max(-.06,Math.min(.5,cav[i]*1.2+wide[i]*2.6));col[i*3]=k;col[i*3+1]=k*(k<1?.78+.22*k:1);col[i*3+2]=k*(k<1?.74+.26*k:1);}return new BufferAttribute(col,3);}
// Ishlayotgan mushak shishishi uchun nuqta niqobi.
export function paint(lv){const n=RIG.n,a=new Float32Array(n),on=Object.keys(lv).filter(k=>lv[k]==1).map(k=>MUS[k]);for(let i=0;i<n;i++)if(mats[i]<2){let m=-99;for(const k of on)m=Math.max(m,vs[i*17+k]);a[i]=ss(0,15.5,m);}return new BufferAttribute(a,1);}
const U={uT:{value:0},uMask:{value:null},uFib:{value:null},uP:{value:[...Array(6)].map(()=>new Vector3())},uS:{value:[...Array(6)].map(()=>new Vector3())}};
// Dual kvaternion: bo‘g‘im bukilganda hajm yo‘qolmaydi (chiziqli usul bilan aralash).
const DQ={uDR:{value:RIG.bones.map(()=>new Vector4())},uDT:{value:RIG.bones.map(()=>new Vector4())},uBr:{value:0},uBc:{value:J.chest}};
const DQH=`#define NB ${RIG.bones.length}
uniform vec4 uDR[NB],uDT[NB];uniform float uBr;uniform vec3 uBc;vec4 gDr,gDt;
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void dqInit(){ivec4 k=ivec4(skinIndex);vec4 w=skinWeight,a=uDR[k.x];gDr=w.x*a;gDt=w.x*uDT[k.x];float s;
 s=dot(a,uDR[k.y])<0.?-w.y:w.y;gDr+=s*uDR[k.y];gDt+=s*uDT[k.y];s=dot(a,uDR[k.z])<0.?-w.z:w.z;gDr+=s*uDR[k.z];gDt+=s*uDT[k.z];s=dot(a,uDR[k.w])<0.?-w.w:w.w;gDr+=s*uDR[k.w];gDt+=s*uDT[k.w];float l=1./length(gDr);gDr*=l;gDt*=l;}
vec3 dqPos(vec3 p){return qrot(gDr,p)+2.*(gDr.w*gDt.xyz-gDt.w*gDr.xyz+cross(gDr.xyz,gDt.xyz));}
`;
const DQV=s=>{Object.assign(s.uniforms,DQ);s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\n"+DQH)
 .replace("#include <skinning_vertex>",`{dqInit();ivec4 k=ivec4(skinIndex);float c=dot(vec4(equal(k,ivec4(2))),skinWeight);transformed.xz+=(transformed.xz-uBc.xz)*vec2(.5,1.)*uBr*c;}
#include <skinning_vertex>
transformed=mix(transformed,dqPos((bindMatrix*vec4(BT,1.)).xyz),.75);`.replace("BT","gBT").replace("#include <skinning_vertex>","vec3 gBT=transformed;\n#include <skinning_vertex>"));};
export function setMuscles(lv){U.uP.value.forEach(v=>v.set(0,0,0));U.uS.value.forEach(v=>v.set(0,0,0));for(const k in lv){const m=MUS[k]-1;(lv[k]==1?U.uP:U.uS).value[m/3|0].setComponent(m%3,1);}}
const GL=`
varying vec3 vR;varying float vM;uniform float uT;uniform sampler2D uMask,uFib;uniform vec3 uP[6],uS[6];float gRough,gOn,gFib;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float pk(vec3 s,vec3 u){vec3 a=mix(vec3(-1.),s,u);return max(a.x,max(a.y,a.z));}
// Tanlangan mushaklar chetigacha masofa, mm: (asosiy, yordamchi)
vec2 field(vec2 uv){vec2 r=vec2(-1.),q=clamp(uv,.001,.999);for(int i=0;i<6;i++){vec3 s=texture2D(uMask,(q+vec2(float(i%3),float(i/3)))/vec2(3.,2.)).rgb-.50196;r=max(r,vec2(pk(s,uP[i]),pk(s,uS[i])));}return r*32.;}
`;
const PAINT=k=>`#include <color_fragment>
 {gRough=${k?".86":".56"};vec3 base=diffuseColor.rgb;
 ${k?`vec3 c=vec3(.020,.027,.033);float fw=length(fwidth(vR));c*=.85+.3*nz(vR*vec3(60.,20.,60.));float bd=smoothstep(1.050,1.052,vR.y);c=mix(c,vec3(.045,.058,.068)*(.8+.35*sin(vR.y*1400.)*(1.-smoothstep(.0006,.002,fw))),bd);c*=1.-.45*smoothstep(.0022,.0,abs(vR.y-1.051));c*=1.+.8*smoothstep(.0016,.0,abs(vR.y-.785));base=c*vColor.rgb;`
 :`base=mix(vec3(dot(base,vec3(.3,.55,.15))),base,1.06)*vec3(.70,.61,.56);`}
 vec2 f=field(vMapUv);float w=.5+.5*length(fwidth(vR))*1000.;float p=smoothstep(-w,w,f.x),s=smoothstep(-w,w,f.y)*(1.-p);gOn=max(p,s);
 vec3 d=texture2D(uFib,vMapUv).rgb;gFib=d.r;float in_=max(f.x*p,f.y*s);float sh=dot(vColor.rgb,vec3(.34))*(.55+.5*smoothstep(0.,11.,in_))*(.60+.62*d.r)*(1.-.6*d.g);
 vec3 A=mix(vec3(.34,.012,.011),vec3(.58,.016,.012),uT)*sh,B=vec3(.66,.155,.014)*sh;
 base=mix(base,B,s*.90);base=mix(base,A,p*.96);gRough=mix(gRough,.44,gOn);diffuseColor.rgb=base;}`;
const BUMP=`#include <normal_fragment_maps>
 {float h=gFib*gOn*.0009;vec2 dh=vec2(dFdx(h),dFdy(h))*(1.-smoothstep(.0012,.004,length(fwidth(vR))));vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1)*faceDirection;normal=normalize(abs(det)*normal-sign(det)*(dh.x*R1+dh.y*R2));}`;
function skinMat(k){const m=new MeshStandardMaterial({vertexColors:true,map:tex.skin,normalMap:tex.normal,roughness:.6,metalness:0});const q=k?.4:1.55;m.normalScale.set(q,q*NY);m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
 DQV(sh);sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float aM;attribute vec3 aR;varying vec3 vR;varying float vM;uniform float uT;").replace("#include <begin_vertex>","#include <begin_vertex>\nvM=aM;vR=aR;transformed+=normal*aM*(.0005+.0050*uT);");
 sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\n"+GL).replace("#include <color_fragment>",PAINT(k)).replace("#include <roughnessmap_fragment>","float roughnessFactor=gRough;").replace("#include <normal_fragment_maps>",BUMP)
  .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>\n{float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=diffuseColor.rgb*(vec3(${k?"0.":".050,.016,.009"})+fr*.20);}`);};m.customProgramCacheKey=()=>"s"+k;return m;}
const NY=1;
const partMat=()=>{const m=new MeshStandardMaterial({map:tex.parts,alphaTest:.3,alphaToCoverage:true,side:DoubleSide,roughness:.62});m.onBeforeCompile=DQV;m.customProgramCacheKey=()=>"dqp";return m;};
const depthMat=()=>{const m=new MeshDepthMaterial({depthPacking:RGBADepthPacking});m.onBeforeCompile=DQV;m.customProgramCacheKey=()=>"dqd";return m;};
/* ---------- poser ---------- */
const basis=(a,b)=>{const x=a.clone().normalize(),z=x.clone().cross(b).normalize(),y=z.clone().cross(x);return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));};
const align=(ra,rb,a,b)=>basis(a,b).multiply(basis(ra,rb).invert());
const perp=(v,d)=>v.clone().addScaledVector(d,-v.dot(d));
const REST={};for(const s of "LR"){
 const u=J["farm"+s].clone().sub(J["uarm"+s]),f=J["hand"+s].clone().sub(J["farm"+s]),G=RIG.grip[s];
 const th=J["shin"+s].clone().sub(J["thigh"+s]),sh=J["foot"+s].clone().sub(J["shin"+s]);
 REST[s]={ul:u.length(),fl:f.length(),u:u.normalize(),f:f.normalize(),tl:th.length(),sl:sh.length(),th:th.normalize(),sh:sh.normalize(),
  gc:V(G.c).sub(J["hand"+s]),ga:V(G.axis),gp:V(G.palm)};
 REST[s].e=perp(REST[s].f,REST[s].u).negate().normalize();REST[s].gd=perp(V(G.dir),REST[s].ga).normalize();}
const slerpV=(a,b,t)=>{a=a.clone().normalize();b=b.clone().normalize();const d=Math.min(1,Math.max(-1,a.dot(b)));if(d>.9995)return a.lerp(b,t).normalize();const w=Math.acos(d),s=Math.sin(w);return a.multiplyScalar(Math.sin((1-t)*w)/s).addScaledVector(b,Math.sin(t*w)/s).normalize();};
const DIRK={u:1,f:1,th:1,sh:1,pole:1,knee:1,g:1,kneeR:1};
const neutral=f=>X.clone().cross(f).normalize();
const gripOf=(g,f)=>g=="o"?V(1,0,0):g=="u"?V(-1,0,0):g=="n"||!g?neutral(f):V(g);
function mix(a,b,t,k){if(b===undefined)return a;if(a===undefined){if(typeof b!="number")return b;a=0;}if(typeof a=="number")return a+(b-a)*t;if(Array.isArray(a)&&Array.isArray(b))return DIRK[k]?slerpV(V(a),V(b),t).toArray():a.map((x,i)=>x+(b[i]-x)*t);return a;}
const FOOT={x:.15,y:.076,z:-.02,yaw:12,pit:0};
function mixPose(A,B,t0,at){const o={};for(const k of new Set([...Object.keys(A),...Object.keys(B)])){const a=A[k],b=B[k],t=at&&LAG[k]?at(LAG[k]):t0;o[k]=a&&b&&typeof a=="object"&&!Array.isArray(a)?mixPose(k.startsWith("foot")?{...FOOT,...a}:a,k.startsWith("foot")?{...FOOT,...b}:b,t):k=="g"&&a!==b&&b!==undefined?{a,b,t}:mix(a,b,t,k);}return o;}
const mir=v=>V(-v.x,v.y,v.z);
// Bo‘g‘im to‘liq yozilishga yaqinlashganda sakramaydi: uzunlik yumshoq chegaralanadi.
function ik(o,target,l1,l2,pole,s=.012){const d=target.clone().sub(o);let L=d.length();const m=(l1+l2)*.9992,k0=m-s;if(L>k0){const n=m-s*Math.exp(-(L-k0)/s);d.multiplyScalar(n/L);L=n;}const dir=d.clone().normalize(),a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a)),e=perp(pole,dir).normalize();
 const k=o.clone().addScaledVector(dir,a).addScaledVector(e,h);return{k,end:o.clone().add(d)};}
export class Body{
 constructor(material){this.b={};this.list=RIG.bones.map(n=>{const b=new Bone();this.b[n]=b;return b;});this.inv=RIG.bones.map(n=>{const r=J[n];return new Matrix4().makeTranslation(-r.x,-r.y,-r.z);});
  this.mesh=new SkinnedMesh(geo,material);this.mesh.frustumCulled=false;this.group=new Group();this.list.forEach(b=>this.group.add(b));this.group.add(this.mesh);this.mesh.bind(new Skeleton(this.list,this.inv),new Matrix4());this.mesh.customDepthMaterial=depthMat();this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.h={};}
 set(n,p,q){this.b[n].position.copy(p);this.b[n].quaternion.copy(q);}
 at(n,r){return (r.isVector3?r.clone():V(r)).sub(J[n]).applyQuaternion(this.b[n].quaternion).add(this.b[n].position);}
 pose(P,PR){
  const rx=a=>new Quaternion().setFromAxisAngle(X,a*D),yaw=new Quaternion().setFromAxisAngle(Y,(P.yaw||0)*D),q=a=>yaw.clone().multiply(rx(a));
  const pit=P.pit||0,be=P.bend||0,ty=a=>new Quaternion().setFromAxisAngle(Y,a*D),tw=P.tw||0;this.set("pelvis",V(P.pel),q(pit));this.set("spine",this.at("pelvis",J.spine),q(pit+be*.45).multiply(ty(tw*.4)));this.set("chest",this.at("spine",J.chest),q(pit+be).multiply(ty(tw)));DQ.uBr.value=P.br||0;
  const hd=P.head||0;this.set("neck",this.at("chest",J.neck),q(pit+be+hd*.5).multiply(ty(tw*.6)));this.set("head",this.at("neck",J.head),q(pit+be+hd).multiply(ty(tw*.35)));
  for(const s of "LR"){const sg=s=="L"?1:-1,m=v=>sg>0?V(v):mir(V(v));this.leg(s,s=="R"&&P.legR?{...P,...P.legR}:P,m);this.arm(s,s=="R"&&P.R?{...P,...P.R}:s=="R"&&PR?{...P,...PR}:P,m);}
  this.list.forEach((b,i)=>{const q=b.quaternion,r=DQ.uDR.value[i],d=DQ.uDT.value[i],t=J[RIG.bones[i]].clone().applyQuaternion(q).negate().add(b.position);r.set(q.x,q.y,q.z,q.w);
   d.set(.5*(t.x*q.w+t.y*q.z-t.z*q.y),.5*(t.y*q.w+t.z*q.x-t.x*q.z),.5*(t.z*q.w+t.x*q.y-t.y*q.x),-.5*(t.x*q.x+t.y*q.y+t.z*q.z));});
  this.group.updateMatrixWorld(true);}
 leg(s,P,m){const R=REST[s],ft=(s=="R"&&P.footR)||P.foot||{},hip=this.at("pelvis",J["thigh"+s]);let kn,an,pole=m(P.knee||[.25,0,1]);
  if(s=="R"&&P.kneeR)pole=V(P.kneeR);
  if(P.th){const a=m(P.th).normalize(),b=m(P.sh).normalize();kn=hip.clone().addScaledVector(a,R.tl);an=kn.clone().addScaledVector(b,R.sl);if(a.dot(b)<.99)pole=perp(b,a).negate();}
  else{const r=ik(hip,m([ft.x??.15,ft.y??.076,ft.z??-.02]),R.tl,R.sl,pole,.005);kn=r.k;an=r.end;}
  const t=kn.clone().sub(hip).normalize(),h=an.clone().sub(kn).normalize();
  this.set("thigh"+s,hip,align(R.th,Z,t,perp(pole,t)));this.set("shin"+s,kn,align(R.sh,Z,h,perp(pole,h).lengthSq()>1e-4?perp(pole,h):perp(t.clone(),h)));
  let fq;if(P.th&&!P.footAbs)fq=this.b["shin"+s].quaternion.clone().multiply(new Quaternion().setFromAxisAngle(X,(ft.pit||0)*D));
  else fq=new Quaternion().setFromAxisAngle(Y,(s=="L"?1:-1)*((ft.yaw??12)-14)*D).premultiply(new Quaternion().setFromAxisAngle(X,(ft.pit||0)*D));
  this.set("foot"+s,an,fq);}
 arm(s,P,m){if(P.arm){const q=this.b.chest.quaternion,o=this.b.chest.position;for(const [k,p,r] of P.arm[s])this.set(k,p.clone().applyQuaternion(q).add(o),q.clone().multiply(r));const h=P.arm["h"+s],a=v=>v.clone().applyQuaternion(q);this.h[s]={p:a(h.p).add(o),g:a(h.g),f:a(h.f),kn:a(h.kn).add(o)};return;}
  const R=REST[s],chest=this.b.chest;let u,f,G,kn,wr,hq,sh;const sg0=s=="L"?1:-1;const cq=chest.quaternion;
  const gripv=fd=>{const g=P.g;let v;if(g&&g.b!==undefined){const ff=s=="L"?fd:mir(fd);v=slerpV(gripOf(g.a,ff),gripOf(g.b,ff),g.t);}else v=gripOf(g,s=="L"?fd:mir(fd));if(s=="R")v=mir(v);return perp(v,fd).normalize();};
  const handQ=fd=>{if(P.hq)return P.hq[s].clone();const g=gripv(fd),w=P.wr||0;return align(R.gd,R.ga,w?fd.clone().applyAxisAngle(sg0>0?g:g.clone(),w*sg0*D):fd,g);};
  const place=lift=>{const sg=s=="L"?1:-1;const cl=cq.clone().multiply(new Quaternion().setFromAxisAngle(Z,sg*lift*D)).multiply(new Quaternion().setFromAxisAngle(Y,-sg*(P.pro||0)*D));this.set("clav"+s,this.at("chest",J["clav"+s]),cl);return this.at("clav"+s,J["uarm"+s]);};
  const solve=()=>{
   if(P.u){u=m(P.u).normalize();f=m(P.f).normalize();kn=sh.clone().addScaledVector(u,R.ul);wr=kn.clone().addScaledVector(f,R.fl);hq=handQ(f);}
   else{let tg=P.handC?(()=>{const v=m(P.handC);return this.at("chest",v);})():m(P.hand);const pole=m(P.pole||[.6,-1,-.3]);{const r=ik(sh,tg,R.ul,R.fl,pole);f=r.end.sub(r.k).normalize();}
    for(let i=0;i<24;i++){hq=handQ(f);const w=tg.clone().sub(R.gc.clone().applyQuaternion(hq)),r=ik(sh,w,R.ul,R.fl,pole);kn=r.k;wr=r.end;u=kn.clone().sub(sh).normalize();const n=wr.clone().sub(kn).normalize(),d=n.distanceToSquared(f);f=f.lerp(n,.45).normalize();if(d<1e-8)break;}
    this.poleW=pole;}};
  sh=place(0);solve();const down=V(0,-1,0).applyQuaternion(cq),el=Math.acos(Math.max(-1,Math.min(1,u.dot(down))))/D;const bk=Math.max(0,-u.dot(Z.clone().applyQuaternion(cq)));sh=place(Math.max(0,el-50)*.26*(1-Math.min(1,bk*1.3))+(P.shrug||0));solve();
  let e=perp(f,u).negate();if(e.lengthSq()<.004)e=perp(P.u?(P.pole?m(P.pole):V(0,-.2,-1)):m(P.pole||[.6,-1,-.3]),u);
  const uq=align(R.u,R.e,u,e.clone().normalize());this.set("uarm"+s,sh,uq);
  this.set("shld"+s,sh,this.b["clav"+s].quaternion.clone().slerp(uq,.55));
  const hinge=u.clone().cross(e),fe=hinge.clone().cross(f).negate();
  const rh=R.u.clone().cross(R.e),rfe=rh.clone().cross(R.f).negate();
  const fq=align(R.f,rfe,f,fe),f2=align(R.f,perp(R.ga,R.f),f,perp(gripv(f),f));
  this.set("farm"+s,kn,fq.clone().slerp(f2,.2));const tw=kn.clone().addScaledVector(f,R.fl*.5);this.set("twist"+s,tw,fq.clone().slerp(f2,.7));this.set("hand"+s,wr,hq);
  this.h[s]={p:wr.clone().add(R.gc.clone().applyQuaternion(hq)),g:gripv(f),f:f.clone(),kn:kn.clone()};}
}
/* ---------- equipment ---------- */
const M={steel:new MeshStandardMaterial({color:"#aab4ba",metalness:.75,roughness:.32}),frame:new MeshStandardMaterial({color:"#48565f",metalness:.3,roughness:.5}),pad:new MeshStandardMaterial({color:"#20292f",roughness:.75}),rub:new MeshStandardMaterial({color:"#151b1f",roughness:.65}),plate:new MeshStandardMaterial({color:"#39434a",roughness:.55}),cable:new MeshStandardMaterial({color:"#0c1013",roughness:.6}),rope:new MeshStandardMaterial({color:"#1d252a",roughness:.95}),mat:new MeshStandardMaterial({color:"#3a4a53",roughness:.95}),wall:new MeshStandardMaterial({color:"#b9c3c8",roughness:.9}),wood:new MeshStandardMaterial({color:"#b08a5c",roughness:.8})};
const sh=m=>{m.castShadow=true;m.receiveShadow=true;return m;};
const cylG=new CylinderGeometry(1,1,1,56),thinG=new CylinderGeometry(1,1,1,12);
function rod(r,mat,thin){const m=sh(new Mesh(thin?thinG:cylG,mat));m.userData.r=r;return m;}
function span(m,a,b){const d=b.clone().sub(a),L=d.length()||1e-4;m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(Y,d.divideScalar(L));m.scale.set(m.userData.r,L,m.userData.r);return m;}
const R=(a,b,r=.025,mat=M.frame)=>span(rod(r,mat),V(a),V(b));
const B=(c,s,rot=[0,0,0],mat=M.pad)=>{const m=sh(new Mesh(roundBox(...s),mat));m.position.set(...c);m.rotation.set(rot[0]*D,rot[1]*D,rot[2]*D);return m;};
function roundBox(w,h,d){const r=Math.min(Math.min(w,h,d)*.28,.028),g=new BoxGeometry(w,h,d,6,6,6),p=g.attributes.position,v=new Vector3(),c=new Vector3(),hs=[w/2-r,h/2-r,d/2-r];
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=x=>x;c.set(...["x","y","z"].map((a,j)=>Math.max(-hs[j],Math.min(hs[j],v[a]))));const q=v.clone().sub(c);if(q.lengthSq()>1e-9){q.normalize().multiplyScalar(r);}p.setXYZ(i,c.x+q.x,c.y+q.y,c.z+q.z);}g.computeVertexNormals();return g;}
function barbell(len=1.9,pl=[[.2,.035]],mat=M.plate){const g=new Group();const a=rod(.014,M.steel);span(a,V(-len/2,0,0),V(len/2,0,0));g.add(a);for(const s of [-1,1]){const sl=rod(.024,M.steel);span(sl,V(s*(len/2-.34),0,0),V(s*len/2,0,0));g.add(sl);let x=len/2-.31;for(const [r,w] of pl){const p=rod(r,mat);span(p,V(s*x,0,0),V(s*(x+w),0,0));g.add(p);const q=rod(r*.42,M.steel);span(q,V(s*(x-.004),0,0),V(s*(x+w+.004),0,0));g.add(q);x+=w+.008;}}return g;}
function dumbbell(){const g=new Group(),a=rod(.016,M.steel);span(a,V(0,-.08,0),V(0,.08,0));g.add(a);for(const s of [-1,1]){const p=sh(new Mesh(new CylinderGeometry(.058,.058,.08,6),M.rub));p.position.y=s*.115;g.add(p);const q=rod(.05,M.steel);span(q,V(0,s*.072,0),V(0,s*.078,0));g.add(q);}return g;}
const place=(o,p,d,from=Y)=>{o.position.copy(p);o.quaternion.setFromUnitVectors(from,d.clone().normalize());};
/* prop kinds: static builders return meshes; dynamic ones get update(body,t) */
const mid=b=>b.h.L.p.clone().add(b.h.R.p).multiplyScalar(.5);
const K={
 flat:(z0=-.45,z1=.75,y=.44)=>[B([0,y-.04,(z0+z1)/2],[.3,.08,z1-z0]),R([0,y-.08,z0+.15],[0,.03,z0+.15],.03),R([0,y-.08,z1-.15],[0,.03,z1-.15],.03),R([-.25,.03,z0+.15],[.25,.03,z0+.15],.028),R([-.25,.03,z1-.15],[.25,.03,z1-.15],.028),R([0,.05,z0+.15],[0,.05,z1-.15],.028)],
 seat:(y=.48,z=0,back=0,bl=.75,w=.36)=>{const a=[B([0,y-.04,z+.06],[w,.08,.4]),R([0,y-.08,z+.05],[0,.03,z+.05],.035),R([-.26,.03,z+.28],[.26,.03,z+.28],.028),R([0,.03,z-.35],[0,.03,z+.28],.028),R([-.26,.03,z-.35],[.26,.03,z-.35],.028)];
  if(back!==null){const t=back*D,L=bl,o=[y+.02,z-.15],c=[o[0]+Math.cos(t)*L/2,o[1]-Math.sin(t)*L/2];a.push(B([0,c[0],c[1]-.035],[.3,L,.07],[-back,0,0]));a.push(R([0,c[0],c[1]-.08],[0,.04,z-.35],.026));}return a;},
 tower:(x,z,h=2.15,yaw=0)=>[R([x-.16,.02,z],[x-.16,h,z],.026),R([x+.16,.02,z],[x+.16,h,z],.026),R([x-.16,h,z],[x+.16,h,z],.026),B([x,.03,z],[.46,.05,.42],[0,0,0],M.frame)],
 smith:(z=0,w=.62)=>[-1,1].flatMap(s=>[R([s*w,.02,z],[s*w,2.2,z],.018,M.steel),R([s*w,.02,z-.14],[s*w,2.2,z-.14],.032),R([s*w,.03,z-.4],[s*w,.03,z+.45],.032),R([s*w,2.2,z-.14],[s*w,2.2,z],.02)]).concat([R([-w,2.2,z-.14],[w,2.2,z-.14],.03)]),
 mat:(z0=-.75,z1=1.05)=>[B([0,.008,(z0+z1)/2],[.66,.016,z1-z0],[0,0,0],M.mat)],
 wall:(z)=>[B([0,.95,z],[1.15,1.9,.06],[0,0,0],M.wall)],
 box:(y,z,d=.42,w=.6)=>[B([0,y/2,z],[w,y,d],[0,0,0],M.wood)],
 cross:(z,y=.44)=>[B([0,y-.05,z],[1.15,.1,.32]),R([-.4,y-.1,z],[-.4,.03,z],.03),R([.4,y-.1,z],[.4,.03,z],.03),R([-.4,.03,z-.2],[-.4,.03,z+.2],.026),R([.4,.03,z-.2],[.4,.03,z+.2],.026)],
 rods:(...a)=>a.map(r=>R(...r)),boxes:(...a)=>a.map(b=>B(...b)),
};
const DY={
 on:(bone,pt,size,rot=[0,0,0],mat)=>{const m=B([0,0,0],size,[0,0,0],M[mat||"pad"]),r=m.quaternion.clone().setFromAxisAngle(X,rot[0]*D);return{o:[m],up:b=>{m.position.copy(b.at(bone,pt));m.quaternion.copy(b.b[bone].quaternion).multiply(r);}};},
 barOn:(bone,pt,len,pl)=>{const g=barbell(len,pl);return{o:[g],up:b=>{g.position.copy(b.at(bone,pt));g.quaternion.identity();}};},
 tbar:(piv)=>{const a=rod(.02,M.steel),h=rod(.014,M.steel),p=rod(.2,M.plate),q=rod(.2,M.plate),k=rod(.05,M.frame);span(k,V(piv).add(V(-.05,0,0)),V(piv).add(V(.05,0,0)));return{o:[a,h,p,q,k],up:b=>{const m=mid(b),pv=V(piv),d=m.clone().sub(pv).normalize(),e=m.clone().addScaledVector(d,.42);span(a,pv,e);const c=m.clone().addScaledVector(d,.2);span(p,c,c.clone().addScaledVector(d,.04));span(q,c.clone().addScaledVector(d,.05),c.clone().addScaledVector(d,.09));span(h,b.h.L.p.clone(),b.h.R.p.clone());}};},
 cableFoot:(pul)=>{const c=rod(.005,M.cable,1),pu=rod(.05,M.rub),k=rod(.062,M.rub),p=V(pul);span(pu,p.clone().add(V(-.018,0,0)),p.clone().add(V(.018,0,0)));return{o:[c,pu,k],up:b=>{const a=b.at("shinL",[J.footL.x,J.footL.y+.07,J.footL.z]),d=b.b.shinL.position.clone().sub(a).normalize();span(k,a.clone().addScaledVector(d,-.025),a.clone().addScaledVector(d,.025));span(c,a,p);}};},
 bar:(len,pl,off)=>{const g=barbell(len,pl);return{o:[g],up:b=>{const p=mid(b);if(off)p.add(V(off));place(g,p,b.h.L.p.clone().sub(b.h.R.p),X);}};},
 barBack:(len,pl)=>{const g=barbell(len,pl);return{o:[g],up:b=>{g.position.copy(b.at("chest",[0,1.462,-.095]));g.quaternion.identity();}};},
 dbs:(who="LR")=>{const gs=[...who].map(()=>dumbbell());return{o:gs,up:b=>[...who].forEach((s,i)=>place(gs[i],b.h[s].p,b.h[s].g))};},
 oneDb:(dy=0,vert=1)=>{const g=dumbbell();g.scale.setScalar(1.35);return{o:[g],up:b=>{const p=mid(b);const d=b.h.L.f.clone().add(b.h.R.f).normalize();place(g,p.addScaledVector(vert?Y:d,dy),vert?Y:d);}};},
 cable:(pul,kind="bar",w=.5)=>{const c=rod(.005,M.cable,1),pu=rod(.05,M.rub),p=V(pul),o=[c,pu];span(pu,p.clone().add(V(-.018,0,0)),p.clone().add(V(.018,0,0)));let h=null,e=[];
  if(kind=="bar"){h=rod(.014,M.steel);o.push(h);}if(kind=="rope"||kind=="v"){e=[rod(kind=="v"?.013:.013,kind=="v"?M.steel:M.rope),rod(.013,kind=="v"?M.steel:M.rope),rod(.02,M.rub),rod(.02,M.rub)];o.push(...e);}
  return{o,up:b=>{const m=mid(b),L=b.h.L,Rr=b.h.R;const dir=p.clone().sub(m).normalize();
   if(kind=="bar"){const ax=L.p.clone().sub(Rr.p).normalize();span(h,m.clone().addScaledVector(ax,-w/2),m.clone().addScaledVector(ax,w/2));span(c,m,p);}
   else{const k=m.clone().addScaledVector(dir,.17);span(c,k,p);[L,Rr].forEach((H,i)=>{const s=H.g;span(e[i],k,H.p);span(e[2+i],H.p.clone().addScaledVector(s,-.07),H.p.clone().addScaledVector(s,.09));});}}};},
 kb:()=>{const g=new Group(),b=sh(new Mesh(new SphereGeometry(.098,28,20),M.rub)),h=sh(new Mesh(new TorusGeometry(.062,.015,10,24,Math.PI),M.steel));b.position.y=-.165;h.position.y=-.075;h.scale.y=1.25;g.add(b,h);return{o:[g],up:b=>{const p=mid(b),d=b.h.L.f.clone().add(b.h.R.f).normalize();g.position.copy(p);g.quaternion.copy(basis(X,d.clone().negate()));}};},
 cable1:(who,pul)=>{const c=rod(.005,M.cable,1),pu=rod(.05,M.rub),h=rod(.017,M.rub),a=rod(.006,M.steel,1),a2=rod(.006,M.steel,1),p=V(pul);span(pu,p.clone().add(V(0,0,-.018)),p.clone().add(V(0,0,.018)));
  return{o:[c,pu,h,a,a2],up:b=>{const H=b.h[who],d=p.clone().sub(H.p).normalize(),k=H.p.clone().addScaledVector(d,.14),x=H.p.clone().addScaledVector(H.g,-.065),y=H.p.clone().addScaledVector(H.g,.065);span(h,x,y);span(a,x,k);span(a2,y,k);span(c,k,p);}};},
 stack:(x,z,a=.35,h=.5,yaw=0)=>{const pl=[];for(let i=0;i<9;i++)pl.push(B([x,.12+i*.052,z],[.24,.046,.14],[0,0,0],M.rub));return{o:pl,up:(b,t)=>pl.forEach((p,i)=>p.position.y=.12+i*.052+(i>4?t*a:0))};},
 lever:(piv,at="h",opt={})=>{const r=[],o=[];for(const s of "LR"){const a=rod(.022,M.frame),h=rod(.018,M.rub),k=rod(.022,M.frame);r.push([s,a,h,k]);o.push(a,h,k);}
  return{o,up:b=>r.forEach(([s,a,h,k])=>{const H=b.h[s],sg=s=="L"?1:-1,e=H.p.clone().addScaledVector(H.g,(opt.e??.1)),pv=V(piv[0]*sg,piv[1],piv[2]),el=opt.el?V(opt.el[0]*sg+(opt.fx?0:e.x),opt.el[1]+e.y,opt.el[2]+e.z):e;span(h,H.p.clone().addScaledVector(H.g,-.08),e);span(k,e,el);span(a,el,pv);})};},
 roller:(piv,off=.07,front=1)=>{const g=rod(.055,M.pad),a=rod(.02,M.frame),c=rod(.016,M.steel);return{o:[g,a,c],up:b=>{const l=b.b.footL.position,r=b.b.footR.position,m=l.clone().add(r).multiplyScalar(.5),k=b.b.shinL.position.clone().add(b.b.shinR.position).multiplyScalar(.5);const s=m.clone().sub(k).normalize();const n=X.clone().cross(s).normalize().multiplyScalar(-front*(off+.04));const p=m.clone().addScaledVector(s,-.05).add(n);span(g,p.clone().add(V(-.27,0,0)),p.clone().add(V(.27,0,0)));const q=p.clone().setX(.31),pv=V(.31,piv[1],piv[2]);span(c,p.clone().setX(.25),q);span(a,q,pv);}};},
 sled:()=>{const pl=B([0,0,0],[.62,.04,.5],[0,0,0],M.frame),ds=[rod(.2,M.plate),rod(.2,M.plate),rod(.022,M.steel)],o=[pl,...ds];const d=V(0,.7071,.7071);return{o,up:b=>{const m=b.b.footL.position.clone().add(b.b.footR.position).multiplyScalar(.5).addScaledVector(d,.1).add(V(0,.04,-.04));pl.position.copy(m);pl.quaternion.setFromUnitVectors(Y,d);const c=m.clone().addScaledVector(d,.09);span(ds[2],c.clone().setX(-.5),c.clone().setX(.5));span(ds[0],c.clone().setX(.38),c.clone().setX(.44));span(ds[1],c.clone().setX(-.44),c.clone().setX(-.38));}};},
};
/* ---------- scenes ---------- */
let R3,scene,cam,body,props=new Group(),cache={},cur=null,floor;
function init(){
 R3=new WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:"low-power"});R3.outputColorSpace=SRGBColorSpace;R3.toneMapping=ACESFilmicToneMapping;R3.toneMappingExposure=1.12;R3.shadowMap.enabled=true;R3.shadowMap.type=PCFShadowMap;R3.setClearColor(0,0);
 scene=new Scene();cam=new PerspectiveCamera(28,1,.1,20);scene.add(new HemisphereLight("#f4f8ff","#6e625b",.6));
 const k=new DirectionalLight("#fff6ea",2.6);k.position.set(1.8,4,2.6);k.castShadow=true;k.shadow.mapSize.set(1024,1024);k.shadow.radius=5;k.shadow.bias=-.0006;k.shadow.normalBias=.012;Object.assign(k.shadow.camera,{left:-1.7,right:1.7,top:2.2,bottom:-1.4,near:.5,far:9});scene.add(k);scene.keyLight=k;
 const r=new DirectionalLight("#bcd6ff",1.5);r.position.set(-2.5,2.4,-2.5);scene.add(r);scene.rim=r;
 const pm=new PMREMGenerator(R3);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.36;pm.dispose();floor=new Mesh(new CircleGeometry(3,40),new ShadowMaterial({opacity:.28}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 body=new Body([skinMat(0),skinMat(1),partMat()]);scene.add(body.group,props);
}
const mj=x=>x*x*x*(10-15*x+6*x*x);
// Bo‘g‘imlar baravar emas, ketma-ket ishlaydi: kurak oldin, gavda va bosh salgina keyin (soniya).
const LAG={shrug:-.07,pro:-.07,tw:.03,pit:.05,bend:.07,wr:.06,head:.15};
// Ko‘tarishda o‘rtada og‘irlashadi, tushirishda tezlik bir tekis.
const lift=x=>mj(x)-.04*Math.sin(4*Math.PI*x)*Math.sin(Math.PI*x)**2,lower=x=>.55*mj(x)+.45*x*x*(3-2*x);
const rnd=n=>{const x=Math.sin(n*127.1+3.7)*43758.5;return x-Math.floor(x);};
// Sur’at: kuch bilan ko‘tarish tez, tushirish sekin. ecc = A dan B ga tushirish, alt = chap-o‘ng navbat.
export function phase(id,sec){const E=EX[id];if(E.cyc)return{t:sec/E.cyc%1,k:"hold",T:E.cyc};const h0=.35,h1=.45,a=E.hold?1.6:E.swing?1.0:E.ecc?1.9:1.15,b=E.hold?1.6:E.swing?1.0:E.ecc?1.15:1.95,T=a+b+h0+h1;let s=(sec%T+T)%T;
 const up=E.ecc?"in":"out",dn=E.ecc?"out":"in",k=E.hold?"hold":E.swing||E.alt?"alt":null,plain=E.hold||E.swing,f=plain?mj:E.ecc?lower:lift,g=plain?mj:E.ecc?lift:lower,m=plain||E.alt?1:1-.018*rnd(Math.floor(sec/T));
 if(s<a)return{t:m*f(s/a),k:k||up,T};s-=a;if(s<h1)return{t:m,k:k||(E.ecc?"in":"top"),T};s-=h1;if(s<b)return{t:m*(1-g(s/b)),k:k||dn,T};return{t:0,k:k||dn,T};}
// Tirik harakat: nafas, muvozanat, zo‘riqish titrog‘i va og‘irlikka qarshi gavda.
const wob=(s,a,b)=>Math.sin(s*a)*.6+Math.sin(s*b+1.3)*.4;
function alive(P,E,id,t,s,at){
 const lung=E.hold||E.cyc?.5+.5*Math.sin(s*2.1):E.alt?.5+.5*Math.sin(s*1.9):E.ecc?at(.12):1-at(.12);P.br=.004+.020*lung;P.shrug=(P.shrug||0)+1.1*lung;
 const v=E.cyc||E.hold?0:(at(-.04)-at(.04))*(E.ecc?-1:1),eff=E.hold?.35+.65*t:Math.max(0,Math.min(1,v*9))*Math.sin(Math.PI*Math.min(1,Math.max(0,t))),q=eff*(E.hold?1:.8);
 P.bend=(P.bend||0)+(E.hold?q*.07*wob(s,23,31):0);P.head=(P.head||0)+.5*wob(s,.9,1.7);
 const low=f=>!f||f.y===undefined||f.y<.1,stand=!E.cyc&&!P.th&&P.pel[1]>.8&&low(E.A.foot)&&low(E.B.foot)&&Math.abs(P.pit||0)<60;
 if(stand){const w=P.footR||P.legR?.5:1;P.pel=[P.pel[0]+.0035*w*wob(s,.83,1.37),P.pel[1]-.0015*lung,P.pel[2]+.0045*w*wob(s,.61,1.13)];
  const A=E.A,B=E.B,still=(A.pit||0)==(B.pit||0)&&(A.bend||0)==(B.bend||0)&&Math.abs(A.pel[1]-B.pel[1])<.01;
  if(still&&!E.alt){P.bend-=1.5*Math.sin(Math.PI*Math.min(1,t));P.pel[2]+=.004*Math.sin(Math.PI*Math.min(1,t));}}
}
function entry(id){if(cache[id])return cache[id];const E=EX[id],st=[],dy=[];for(const [k,...a] of E.props||[]){if(K[k])st.push(...K[k](...a));else dy.push(DY[k](...a));}
 const lv={};(E.s||[]).forEach(m=>lv[m]=.5);E.p.forEach(m=>lv[m]=1);const g=new Group();[...st,...dy.flatMap(d=>d.o)].forEach(o=>g.add(o));
 const c=cache[id]={E,id,dy,g,lv,col:null,pts:[],dbs:(E.props||[]).some(p=>p[0]=="dbs"&&(p[1]||"LR")=="LR")};
 // Kaft polda yoki tutqichda tekis qoladi.
 if(E.A.wr&&E.A.hand&&!E.alt&&!E.fn&&String(E.A.hand)==String(E.B.hand)&&E.A.wr==E.B.wr){poseEx(c,0);c.hq={L:body.b.handL.quaternion.clone(),R:body.b.handR.quaternion.clone()};}
 if(E.A.handC&&!E.A.R&&!E.alt&&!E.fn&&String(E.A.handC)==String(E.B.handC)&&String(E.A.g)==String(E.B.g)&&String(E.A.pole)==String(E.B.pole)){poseEx(c,0);const q=body.b.chest.quaternion.clone().invert(),o=body.b.chest.position,r={};
  for(const s of "LR"){r[s]=["clav","shld","uarm","farm","twist","hand"].map(k=>[k+s,body.b[k+s].position.clone().sub(o).applyQuaternion(q),q.clone().multiply(body.b[k+s].quaternion)]);const h=body.h[s],a=v=>v.clone().applyQuaternion(q);r["h"+s]={p:a(h.p.clone().sub(o)),g:a(h.g),f:a(h.f),kn:a(h.kn.clone().sub(o))};}c.arm=r;}
 for(const t of [0,.5,1]){poseEx(c,t);for(const b of body.list)c.pts.push(b.position.clone());c.pts.push(body.at("head",J.headTop).clone(),body.h.L.p,body.h.R.p,body.at("footL",J.toeL),body.at("footR",J.toeR));}
 const bp=(E.props||[]).find(p=>(p[0]=="bar"||p[0]=="barBack")&&p[1]>=1.4);if(bp)for(const t of [0,1]){poseEx(c,t);const o=c.dy.find(d=>d.o[0].isGroup).o[0].position;for(const q of [-1,1])c.pts.push(o.clone().add(V(q*(bp[1]/2-.16),0,0)));}
 for(const p of E.fit||[])c.pts.push(V(p));return c;}
function poseEx(c,t,t2,sec){const E=c.E,live=sec!==undefined&&!E.cyc&&!E.alt,id=c.id,at=live?l=>phase(id,sec-l+60).t:()=>t;if(live)t=at(0);
 const P=mixPose(E.A,E.B,t,live&&!E.fn?at:null);if(E.fn)Object.assign(P,E.fn(t));if(c.hq)P.hq=c.hq;if(c.arm)P.arm=c.arm;let PR=null;if(E.alt){const Q=mixPose(E.A,E.B,t2??0);PR={u:Q.u,f:Q.f,g:Q.g};}
 else if(live&&c.dbs&&!E.A.R&&!E.fn){const Q=mixPose(E.A,E.B,at(.035));PR={};for(const k of ["u","f","g","hand","handC"])if(Q[k]!==undefined)PR[k]=Q[k];}
 if(sec!==undefined)alive(P,E,id,t,sec,at);body.pose(P,PR);c.dy.forEach(d=>d.up(body,E.alt?0:t));}
function hands(o){geo.setAttribute('position',posA[o?1:0]);geo.setAttribute('normal',norA[o?1:0]);}
const wantGeo=lv=>{const k=JSON.stringify(lv);return cache["#"+k]||(cache["#"+k]=paint(lv));};
function show(g){if(cur!==g){props.clear();if(g)props.add(g);cur=g;}}
function frame(pts,az,el,asp,pad=1.1){ // fit by projection
 const d=V(Math.sin(az*D)*Math.cos(el*D),Math.sin(el*D),Math.cos(az*D)*Math.cos(el*D)),r=V(Math.cos(az*D),0,-Math.sin(az*D)),u=d.clone().cross(r);let a=[9,-9,9,-9,-9];
 for(const p of pts){const x=p.dot(r),y=p.dot(u);a=[Math.min(a[0],x),Math.max(a[1],x),Math.min(a[2],y),Math.max(a[3],y),Math.max(a[4],p.dot(d))];}
 const w=(a[1]-a[0]+.3)*pad,h=(a[3]-a[2]+.26)*pad,tf=Math.tan(cam.fov*D/2),dist=Math.max(h/2/tf,w/2/tf/asp)+.35,md=pts.reduce((s,p)=>s+p.dot(d),0)/pts.length;
 const t=r.clone().multiplyScalar((a[0]+a[1])/2).addScaledVector(u,(a[2]+a[3])/2).addScaledVector(d,md);cam.aspect=asp;cam.position.copy(t).addScaledVector(d,dist);cam.up.set(0,1,0);cam.lookAt(t);cam.updateProjectionMatrix();cam.updateMatrixWorld();}
function blit(cv,w,h){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}const x=cv.getContext("2d");x.clearRect(0,0,w,h);x.drawImage(R3.domElement,0,0,w,h);}
function size(w,h){const s=R3.getSize(new Vector2());if(s.x!==w||s.y!==h)R3.setSize(w,h,false);}
// Asosiy yorug‘lik kamera bilan birga buriladi: mushak doim yoritilgan tomonda.
function aim(az){const a=(az+24)*D;scene.keyLight.position.set(Math.sin(a)*3.2,3.6,Math.cos(a)*3.2);scene.rim.position.set(Math.sin(a+2.5)*3,2.4,Math.cos(a+2.5)*3);}
export function draw(cv,id,t,o={}){const c=entry(id),E=c.E;show(c.g);hands(E.open);geo.setAttribute("aM",c.col||(c.col=wantGeo(c.lv)));setMuscles(c.lv);U.uT.value=E.hold?.8:E.ecc?1-.75*t:.25+.75*t;poseEx(c,t,o.t2,o.sec);aim(o.az??E.az??35);const w=o.w||cv.width,h=o.h||cv.height;size(w,h);frame(c.pts,(o.az??E.az??35),o.el??E.el??10,w/h,o.pad);floor.visible=true;R3.render(scene,cam);blit(cv,w,h);}
const STAND={pel:[0,.938,-.05],u:[.36,-1,0],f:[.22,-1,.24],g:"n",foot:{x:.17,yaw:16}},BP=[V(-.36,0,0),V(.36,0,0),V(0,1.76,0)];
export function drawBody(cv,levels,az,o={}){show(null);hands(1);setMuscles(levels);geo.setAttribute("aM",wantGeo(levels));U.uT.value=.7;body.pose(STAND);aim(az);const w=o.w||cv.width,h=o.h||cv.height;size(w,h);frame(o.pts||BP,az,o.el??4,w/h,o.pad??.95);floor.visible=false;R3.render(scene,cam);blit(cv,w,h);}
export function pick(az,nx,ny,asp){hands(1);body.pose(STAND);frame(BP,az,4,asp,.95);body.mesh.skeleton.update();body.mesh.computeBoundingSphere();body.mesh.computeBoundingBox();const r=new Raycaster();r.setFromCamera(new Vector2(nx,ny),cam);const h=r.intersectObject(body.mesh)[0];if(!h)return null;const f=[h.face.a,h.face.b,h.face.c];if(mats[f[0]]>1)return null;let b=0,q=0;for(let m=1;m<17;m++){const v=f.reduce((s,i)=>s+vs[i*17+m],0)/3;if(v>b){b=v;q=m;}}return q?Object.keys(MUS)[q-1]:null;}
export const musclesOf=id=>({p:EX[id].p,s:EX[id].s});
const pic=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error("rasm "+u));i.src=u;});
export async function ready(url){const dir=url.replace(/[^/]*$/,""),v=(url.match(/\?.*$/)||[""])[0],get=async()=>{const b=await fetch(url);if(!b.ok)throw Error("model "+b.status);return unzlibSync(aylantir(new Uint8Array(await b.arrayBuffer()))).buffer;};
 const [buf,...im]=await Promise.all([get(),...["mask","fibre","skin","normal","parts"].map(n=>pic(dir+"tex/"+n+".webp"+v))]);
 ["mask","fibre","skin","normal","parts"].forEach((n,i)=>{const t=tex[n]=new Texture(im[i]);t.flipY=false;t.anisotropy=n=="mask"?1:4;if(n=="mask"){t.generateMipmaps=false;t.minFilter=LinearFilter;}else t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;if(n=="skin"||n=="parts")t.colorSpace=SRGBColorSpace;t.needsUpdate=true;});
 U.uMask.value=tex.mask;U.uFib.value=tex.fibre;build(buf,im[0]);init();}
export const vec=p=>V(p);
export {EX};

// Sinov uchun: berilgan vaqtda bo‘g‘imlar joyi.
export function probe(id,sec){const c=entry(id),a=phase(id,sec),b=phase(id,sec+a.T/2);poseEx(c,a.t,b.t,sec);return{T:a.T,t:a.t,j:Object.fromEntries(body.list.map(x=>[x.name||RIG.bones[body.list.indexOf(x)],x.position.toArray()])),h:[body.h.L.p.toArray(),body.h.R.p.toArray()]};}
