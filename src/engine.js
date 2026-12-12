import {OrthographicCamera,CanvasTexture,LinearFilter,LinearMipmapLinearFilter,Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,BufferAttribute,SkinnedMesh,Skeleton,Bone,Vector3,Quaternion,Matrix4,MeshStandardMaterial,HemisphereLight,DirectionalLight,Mesh,Group,CylinderGeometry,BoxGeometry,SphereGeometry,TorusGeometry,CircleGeometry,ShadowMaterial,PCFShadowMap,Color,Box3,Raycaster,Vector2,SRGBColorSpace,ACESFilmicToneMapping,DoubleSide} from "three";
import {RIG} from "./rig.js";
import {EX as EX1} from "./exercises.js";
import {EX2} from "./exercises2.js";
const EX={...EX1,...EX2};
import {FRONT,BACK,ARM} from "./muscles.js";
const V=(a,b,c)=>Array.isArray(a)?new Vector3(...a):new Vector3(a,b,c),D=Math.PI/180,X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
const J={};for(const k in RIG.j)J[k]=V(RIG.j[k]);
const MUS={chest:1,fdelt:2,sdelt:3,rdelt:4,biceps:5,triceps:6,forearm:7,lats:8,traps:9,lowback:10,abs:11,glutes:12,quads:13,hams:14,calves:15,adductors:16};
/* ---------- geometry ---------- */
let geo,ids,mats,adj,posA=[],norA=[];
function build(buf){
 const n=RIG.n,p16=new Int16Array(buf,0,n*3),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=p16[i]*RIG.q+(i%3==1?1:0);
 let o=n*6;const si=new Uint8Array(buf,o,n*4);o+=n*4;const sw=new Uint8Array(buf,o,n*4);o+=n*4;const mb=new Uint8Array(buf,o,n);o+=n+(n%2);const idx=new Uint16Array(buf,o,RIG.ni);o+=RIG.ni*2;const hv=new DataView(buf,o),po=pos.slice();for(let i=0;i<RIG.nh;i++){const k=hv.getUint16(i*8,true);for(let j=0;j<3;j++)po[k*3+j]=hv.getInt16(i*8+2+j*2,true)*RIG.q+(j==1?1:0);}
 geo=new BufferGeometry();geo.setAttribute("position",new BufferAttribute(pos,3));geo.setAttribute("skinIndex",new BufferAttribute(si,4));geo.setAttribute("skinWeight",new BufferAttribute(sw,4,true));geo.setIndex(new BufferAttribute(idx,1));
 geo.computeVertexNormals();posA=[geo.attributes.position,new BufferAttribute(po,3)];const g2=new BufferGeometry();g2.setAttribute('position',posA[1]);g2.setIndex(new BufferAttribute(idx,1));g2.computeVertexNormals();norA=[geo.attributes.normal,g2.attributes.normal];ids=mb.map(x=>x>>2);mats=mb.map(x=>x&3);
 adj=Array.from({length:n},()=>new Set());for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2];adj[a].add(b).add(c);adj[b].add(a).add(c);adj[c].add(a).add(b);}adj=adj.map(s=>[...s]);
}
const SKIN=new Color("#cdb5a3"),HAIR=new Color("#2a211c"),BASE=[SKIN,new Color("#20282d"),new Color("#e9ecec"),new Color("#f3f1ee")];
// Asosiy rang bir marta hisoblanadi: teri, soch, kiyim va mushak oralig‘idagi soyalar.
function baseColor(){
 const n=RIG.n,P=posA[0].array,N=norA[0].array,col=new Float32Array(n*3);let cav=new Float32Array(n);
 for(let i=0;i<n;i++){let x=0,y=0,z=0,e=0;const q=adj[i];for(const j of q){const a=P[j*3]-P[i*3],b=P[j*3+1]-P[i*3+1],c=P[j*3+2]-P[i*3+2];x+=a;y+=b;z+=c;e+=Math.hypot(a,b,c);}cav[i]=e?(x*N[i*3]+y*N[i*3+1]+z*N[i*3+2])/e:0;}
 const bl=a=>{const b=new Float32Array(n);for(let i=0;i<n;i++){let s=a[i]*2,c=2;for(const j of adj[i]){s+=a[j];c++;}b[i]=s/c;}return b;};
 cav=bl(cav);const wide=bl(bl(bl(cav)));const hair=bl(bl(Float32Array.from(ids,x=>x==17?1:0))),brow=Float32Array.from(ids,x=>x==18?1:0),c=new Color();
 for(let i=0;i<n;i++){c.copy(BASE[mats[i]]);if(mats[i]==0){c.lerp(HAIR,Math.min(1,hair[i]*1.15)*.93);c.lerp(HAIR,brow[i]*.6);}if(ids[i]==19)c.set("#33251c");
  const k=mats[i]==3?1:1-Math.max(-.10,Math.min(.5,cav[i]*1.7+wide[i]*3.2));col[i*3]=c.r*k;col[i*3+1]=c.g*k*(k<1?.7+.3*k:1);col[i*3+2]=c.b*k*(k<1?.66+.34*k:1);}
 return new BufferAttribute(col,3);
}
export function paint(levels){ // levels: {muscle:1|.5} -> (asosiy, yordamchi) niqob
 const n=RIG.n,lv=new Float32Array(20);for(const k in levels)lv[MUS[k]]=levels[k];
 const ch=w=>{let a=Float32Array.from(ids,i=>w(lv[i])?1:0);for(let it=0;it<2;it++){const b=new Float32Array(n);for(let i=0;i<n;i++){let s=a[i]*2,c=2;for(const j of adj[i]){s+=a[j];c++;}b[i]=s/c;}a=b;}return a.map(x=>{x=Math.min(1,Math.max(0,(x-.12)/.5));return x*x*(3-2*x);});};
 const p=ch(x=>x==1),s=ch(x=>x==.5),m=new Float32Array(n*3);for(let i=0;i<n;i++){const k=mats[i]>1?0:1;m[i*3]=p[i]*k;m[i*3+1]=mats[i]>1?1:0;m[i*3+2]=mats[i]==1?1:0;}return new BufferAttribute(m,3);
}
/* ---------- mushak atlasi ---------- */
const PW=768,AW=2048,AH=2048,X0=-.02,XS=.60,YS=1.6,AT0=-.4,ATS=1.5,px=(x,k)=>k==2?PW*2+(x+90)/360*(AW-PW*2):(x-X0)/XS*PW+(k?PW:0),py=(y,k)=>k==2?(y-AT0)/ATS*AH/2:AH-y/YS*AH;
// Qo‘l bo‘lagi: [burchak, ulush, masofa]
const SH=J.uarmL,EU=J.farmL.clone().sub(SH),EL=EU.length();EU.divideScalar(EL);const EF=Z.clone().addScaledVector(EU,-EU.z).normalize(),EO=EF.clone().cross(EU).multiplyScalar(EF.clone().cross(EU).x>0?1:-1).normalize();
const armUV=p=>{const q=V(Math.abs(p.x),p.y,p.z).sub(SH),t=q.dot(EU),a=q.dot(EF),b=q.dot(EO);let f=Math.atan2(b,a)/D;if(f<-90)f+=360;return[f,t/EL,Math.hypot(a,b)];};
let atlas,ax,heads,aKey;
function curve(p,k){const q=p.map(([x,y])=>[px(x,k),py(y,k)]),n=q.length,r=new Path2D();r.moveTo(...q[0]);for(let i=0;i<n;i++){const a=q[(i+n-1)%n],b=q[i],c=q[(i+1)%n],d=q[(i+2)%n],s=.155;r.bezierCurveTo(b[0]+(c[0]-a[0])*s,b[1]+(c[1]-a[1])*s,c[0]-(d[0]-b[0])*s,c[1]-(d[1]-b[1])*s,c[0],c[1]);}r.closePath();return r;}
// Tolalar: mushak ichida yo‘nalish bo‘ylab yoki bog‘lanish nuqtasiga yig‘iladigan ingichka chiziqlar.
function fibres(dir,p,k){const r=new Path2D(),q=p.map(([x,y])=>[px(x,k),py(y,k)]),xs=q.map(v=>v[0]),ys=q.map(v=>v[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,R0=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
 if(Array.isArray(dir)){const o=[px(dir[0],k),py(dir[1],k)],L=Math.max(...q.map(v=>Math.hypot(v[0]-o[0],v[1]-o[1])))+20,n=Math.max(24,Math.round(L*Math.PI*2/16));for(let i=0;i<n;i++){const a=i/n*Math.PI*2;r.moveTo(...o);r.lineTo(o[0]+Math.cos(a)*L,o[1]+Math.sin(a)*L);}}
 else{const a=-dir*D,c=Math.cos(a),s=Math.sin(a);for(let d=-R0;d<R0;d+=8){r.moveTo(cx-s*d-c*R0,cy+c*d-s*R0);r.lineTo(cx-s*d+c*R0,cy+c*d+s*R0);}}return r;}
export function setMuscles(lv){const key=JSON.stringify(lv);if(key===aKey)return;aKey=key;
 if(!ax){const c=document.createElement("canvas");c.width=AW;c.height=AH;ax=c.getContext("2d",{willReadFrequently:false});atlas=new CanvasTexture(c);atlas.minFilter=LinearMipmapLinearFilter;atlas.magFilter=LinearFilter;atlas.anisotropy=4;U.uA.value=atlas;
  heads=[...FRONT.map(h=>[...h,0]),...BACK.map(h=>[...h,1]),...ARM.map(h=>[...h,2])].map(([m,f,p,k])=>({m,k,o:curve(p,k),f:fibres(f,p,k)}));}
 ax.globalCompositeOperation="source-over";ax.fillStyle="#000";ax.fillRect(0,0,AW,AH);ax.globalCompositeOperation="lighter";
 for(const h of heads){const v=h.m&&lv[h.m];ax.save();ax.beginPath();ax.rect(h.k*PW,0,h.k==2?AW-PW*2:PW,AH);ax.clip();
  if(v){ax.fillStyle=v==1?"#f00":"#0f0";ax.fill(h.o);}
  ax.save();ax.clip(h.o);ax.strokeStyle=v?"rgba(0,0,255,.42)":"rgba(0,0,255,.10)";ax.lineWidth=2;ax.stroke(h.f);ax.restore();
  ax.strokeStyle=v?"rgba(0,0,255,.95)":"rgba(0,0,255,.50)";ax.lineWidth=v?4:3;ax.stroke(h.o);ax.restore();}
 atlas.needsUpdate=true;}
const muscleAt=(p,back)=>{setMuscles(aKey?JSON.parse(aKey):{});const hit=(k,x,y)=>heads.find(h=>h.m&&h.k==k&&ax.isPointInPath(h.o,px(x,k),py(y,k))),a=armUV(p);const h=(a[2]<.085&&a[1]>-.4?hit(2,a[0],a[1]):null)||(a[2]<.072&&a[1]>.17&&a[1]<.94?null:hit(back,Math.abs(p.x),p.y));return h?h.m:null;};
const U={uT:{value:0},uA:{value:null},uS:{value:SH},uE:{value:EU},uF:{value:EF},uO:{value:EO}};
function skinMat(){const m=new MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:0});m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
 sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec3 aM;varying vec3 vM,vR,vRn;uniform float uT;").replace("#include <begin_vertex>","#include <begin_vertex>\nvM=aM;vR=position;vRn=normal;transformed+=normal*aM.x*(1.-aM.z)*(.001+.0075*uT);");
 sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vM,vR,vRn;uniform float uT;uniform sampler2D uA;uniform vec3 uS,uE,uF,uO;").replace("#include <color_fragment>",`#include <color_fragment>
 {vec2 q=vec2((abs(vR.x)+.02)/.60*.375,vR.y/1.6);float w=smoothstep(-.10,.10,normalize(vRn).z);
 vec3 a=mix(texture2D(uA,q+vec2(.375,0.)).rgb,texture2D(uA,q).rgb,w)*(1.-vM.y);
 vec3 h=vec3(abs(vR.x),vR.yz)-uS;float ht=dot(h,uE)/${EL.toFixed(5)},ha=dot(h,uF),ho=dot(h,uO),hr=length(vec2(ha,ho)),hf=degrees(atan(ho,ha));if(hf<-90.)hf+=360.;
 vec2 hq=vec2(.75+(hf+90.)/360.*.25,1.-(ht+.4)/1.5*.5),gx=dFdx(hq),gy=dFdy(hq);if(abs(gx.x)>.05)gx.x=0.;if(abs(gy.x)>.05)gy.x=0.;
 a*=1.-smoothstep(.16,.18,ht)*(1.-smoothstep(.93,.95,ht))*(1.-smoothstep(.070,.074,hr));
 if(ht>-.38&&ht<1.05&&hr<.085)a=max(a,textureGrad(uA,hq,gx,gy).rgb);
 float p=smoothstep(.38,.62,a.r),s=smoothstep(.38,.62,a.g)*(1.-p),on=max(p,s);
 float shade=clamp(dot(diffuseColor.rgb,vec3(.35,.5,.15))*2.05,.55,1.08);shade=mix(shade,.95,vM.z);
 vec3 P=mix(vec3(.64,.030,.022),vec3(.86,.022,.014),uT)*shade,S=vec3(.90,.30,.10)*shade;
 diffuseColor.rgb=mix(diffuseColor.rgb,S,s*.92);diffuseColor.rgb=mix(diffuseColor.rgb,P,p);
 float l=a.b*mix(1.-vM.z,1.,on);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.60,.50,.45),vec3(.34,.16,.16),on),clamp(l,0.,1.));}`);};return m;}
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
function mixPose(A,B,t){const o={};for(const k of new Set([...Object.keys(A),...Object.keys(B)])){const a=A[k],b=B[k];o[k]=a&&b&&typeof a=="object"&&!Array.isArray(a)?mixPose(a,b,t):k=="g"&&a!==b&&b!==undefined?{a,b,t}:mix(a,b,t,k);}return o;}
const mir=v=>V(-v.x,v.y,v.z);
function ik(o,target,l1,l2,pole){const d=target.clone().sub(o);let L=d.length();const m=(l1+l2)*.9985;if(L>m){d.multiplyScalar(m/L);L=m;}const dir=d.clone().normalize(),a=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-a*a)),e=perp(pole,dir).normalize();
 const k=o.clone().addScaledVector(dir,a).addScaledVector(e,h);return{k,end:o.clone().add(d)};}
export class Body{
 constructor(material){this.b={};this.list=RIG.bones.map(n=>{const b=new Bone();this.b[n]=b;return b;});this.inv=RIG.bones.map(n=>{const r=J[n];return new Matrix4().makeTranslation(-r.x,-r.y,-r.z);});
  this.mesh=new SkinnedMesh(geo,material);this.mesh.frustumCulled=false;this.group=new Group();this.list.forEach(b=>this.group.add(b));this.group.add(this.mesh);this.mesh.bind(new Skeleton(this.list,this.inv),new Matrix4());this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.h={};}
 set(n,p,q){this.b[n].position.copy(p);this.b[n].quaternion.copy(q);}
 at(n,r){return (r.isVector3?r.clone():V(r)).sub(J[n]).applyQuaternion(this.b[n].quaternion).add(this.b[n].position);}
 pose(P,PR){
  const rx=a=>new Quaternion().setFromAxisAngle(X,a*D),yaw=new Quaternion().setFromAxisAngle(Y,(P.yaw||0)*D),q=a=>yaw.clone().multiply(rx(a));
  const pit=P.pit||0,be=P.bend||0,ty=a=>new Quaternion().setFromAxisAngle(Y,a*D),tw=P.tw||0;this.set("pelvis",V(P.pel),q(pit));this.set("spine",this.at("pelvis",J.spine),q(pit+be*.45).multiply(ty(tw*.4)));this.set("chest",this.at("spine",J.chest),q(pit+be).multiply(ty(tw)));this.b.chest.scale.set(1+(P.br||0)*.5,1,1+(P.br||0));
  const hd=P.head||0;this.set("neck",this.at("chest",J.neck),q(pit+be+hd*.5).multiply(ty(tw*.6)));this.set("head",this.at("neck",J.head),q(pit+be+hd).multiply(ty(tw*.35)));
  for(const s of "LR"){const sg=s=="L"?1:-1,m=v=>sg>0?V(v):mir(V(v));this.leg(s,s=="R"&&P.legR?{...P,...P.legR}:P,m);this.arm(s,s=="R"&&P.R?{...P,...P.R}:s=="R"&&PR?{...P,...PR}:P,m);}
  this.group.updateMatrixWorld(true);}
 leg(s,P,m){const R=REST[s],ft=(s=="R"&&P.footR)||P.foot||{},hip=this.at("pelvis",J["thigh"+s]);let kn,an,pole=m(P.knee||[.25,0,1]);
  if(s=="R"&&P.kneeR)pole=V(P.kneeR);
  if(P.th){const a=m(P.th).normalize(),b=m(P.sh).normalize();kn=hip.clone().addScaledVector(a,R.tl);an=kn.clone().addScaledVector(b,R.sl);if(a.dot(b)<.99)pole=perp(b,a).negate();}
  else{const r=ik(hip,m([ft.x??.15,ft.y??.076,ft.z??-.02]),R.tl,R.sl,pole);kn=r.k;an=r.end;}
  const t=kn.clone().sub(hip).normalize(),h=an.clone().sub(kn).normalize();
  this.set("thigh"+s,hip,align(R.th,Z,t,perp(pole,t)));this.set("shin"+s,kn,align(R.sh,Z,h,perp(pole,h).lengthSq()>1e-4?perp(pole,h):perp(t.clone(),h)));
  let fq;if(P.th&&!P.footAbs)fq=this.b["shin"+s].quaternion.clone().multiply(new Quaternion().setFromAxisAngle(X,(ft.pit||0)*D));
  else fq=new Quaternion().setFromAxisAngle(Y,(s=="L"?1:-1)*((ft.yaw??12)-14)*D).premultiply(new Quaternion().setFromAxisAngle(X,(ft.pit||0)*D));
  this.set("foot"+s,an,fq);}
 arm(s,P,m){const R=REST[s],chest=this.b.chest;let u,f,G,kn,wr,hq,sh;const sg0=s=="L"?1:-1;const cq=chest.quaternion;
  const gripv=fd=>{const g=P.g;let v;if(g&&g.b!==undefined){const ff=s=="L"?fd:mir(fd);v=slerpV(gripOf(g.a,ff),gripOf(g.b,ff),g.t);}else v=gripOf(g,s=="L"?fd:mir(fd));if(s=="R")v=mir(v);return perp(v,fd).normalize();};
  const handQ=fd=>{const g=gripv(fd),w=P.wr||0;return align(R.gd,R.ga,w?fd.clone().applyAxisAngle(sg0>0?g:g.clone(),w*sg0*D):fd,g);};
  const place=lift=>{const sg=s=="L"?1:-1;const cl=cq.clone().multiply(new Quaternion().setFromAxisAngle(Z,sg*lift*D)).multiply(new Quaternion().setFromAxisAngle(Y,-sg*(P.pro||0)*D));this.set("clav"+s,this.at("chest",J["clav"+s]),cl);return this.at("clav"+s,J["uarm"+s]);};
  const solve=()=>{
   if(P.u){u=m(P.u).normalize();f=m(P.f).normalize();kn=sh.clone().addScaledVector(u,R.ul);wr=kn.clone().addScaledVector(f,R.fl);hq=handQ(f);}
   else{let tg=P.handC?(()=>{const v=m(P.handC);return this.at("chest",v);})():m(P.hand);const pole=m(P.pole||[.6,-1,-.3]);f=tg.clone().sub(sh).normalize();
    for(let i=0;i<6;i++){hq=handQ(f);const w=tg.clone().sub(R.gc.clone().applyQuaternion(hq)),r=ik(sh,w,R.ul,R.fl,pole);kn=r.k;wr=r.end;u=kn.clone().sub(sh).normalize();f=wr.clone().sub(kn).normalize();}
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
const cylG=new CylinderGeometry(1,1,1,20),thinG=new CylinderGeometry(1,1,1,8);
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
 scene=new Scene();cam=new PerspectiveCamera(28,1,.1,20);scene.add(new HemisphereLight("#ffffff","#5d6a72",1.5));
 const k=new DirectionalLight("#fff6ea",2.6);k.position.set(1.8,4,2.6);k.castShadow=true;k.shadow.mapSize.set(1024,1024);k.shadow.radius=5;k.shadow.bias=-.0006;k.shadow.normalBias=.012;Object.assign(k.shadow.camera,{left:-1.7,right:1.7,top:2.2,bottom:-1.4,near:.5,far:9});scene.add(k);scene.keyLight=k;
 const r=new DirectionalLight("#bcd6ff",1.5);r.position.set(-2.5,2.4,-2.5);scene.add(r);scene.rim=r;
 floor=new Mesh(new CircleGeometry(3,40),new ShadowMaterial({opacity:.28}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 geo.setAttribute("color",baseColor());body=new Body(skinMat());scene.add(body.group,props);
}
const mj=x=>x*x*x*(10-15*x+6*x*x);
// Sur’at: kuch bilan ko‘tarish tez, tushirish sekin. ecc = A dan B ga tushirish, alt = chap-o‘ng navbat.
export function phase(id,sec){const E=EX[id];if(E.cyc)return{t:sec/E.cyc%1,k:"hold",T:E.cyc};const h0=.35,h1=.45,a=E.hold?1.6:E.swing?1.0:E.ecc?1.9:1.1,b=E.hold?1.6:E.swing?1.0:E.ecc?1.1:1.9,T=a+b+h0+h1;let s=sec%T;
 const up=E.ecc?"in":"out",dn=E.ecc?"out":"in",k=E.hold?"hold":E.swing||E.alt?"alt":null;
 if(s<a)return{t:mj(s/a),k:k||up,T};s-=a;if(s<h1)return{t:1,k:k||(E.ecc?"in":"top"),T};s-=h1;if(s<b)return{t:1-mj(s/b),k:k||dn,T};return{t:0,k:k||dn,T};}
function entry(id){if(cache[id])return cache[id];const E=EX[id],st=[],dy=[];for(const [k,...a] of E.props||[]){if(K[k])st.push(...K[k](...a));else dy.push(DY[k](...a));}
 const lv={};(E.s||[]).forEach(m=>lv[m]=.5);E.p.forEach(m=>lv[m]=1);const g=new Group();[...st,...dy.flatMap(d=>d.o)].forEach(o=>g.add(o));
 const c=cache[id]={E,dy,g,lv,col:null,pts:[]};
 for(const t of [0,.5,1]){poseEx(c,t);for(const b of body.list)c.pts.push(b.position.clone());c.pts.push(body.at("head",J.headTop).clone(),body.h.L.p,body.h.R.p,body.at("footL",J.toeL),body.at("footR",J.toeR));}
 const bp=(E.props||[]).find(p=>(p[0]=="bar"||p[0]=="barBack")&&p[1]>=1.4);if(bp)for(const t of [0,1]){poseEx(c,t);const o=c.dy.find(d=>d.o[0].isGroup).o[0].position;for(const q of [-1,1])c.pts.push(o.clone().add(V(q*(bp[1]/2-.16),0,0)));}
 for(const p of E.fit||[])c.pts.push(V(p));return c;}
function poseEx(c,t,t2){const E=c.E,P=mixPose(E.A,E.B,t);if(E.fn)Object.assign(P,E.fn(t));let PR=null;if(E.alt){const Q=mixPose(E.A,E.B,t2??0);PR={u:Q.u,f:Q.f,g:Q.g};}body.pose(P,PR);c.dy.forEach(d=>d.up(body,E.alt?0:t));}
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
export function draw(cv,id,t,o={}){const c=entry(id),E=c.E;show(c.g);hands(E.open);geo.setAttribute("aM",c.col||(c.col=wantGeo(c.lv)));c.br=Math.sin((o.sec||0)*1.65)*.012;setMuscles(c.lv);U.uT.value=E.hold?.8:E.ecc?1-.75*t:.25+.75*t;poseEx(c,t,o.t2);aim(o.az??E.az??35);const w=o.w||cv.width,h=o.h||cv.height;size(w,h);frame(c.pts,(o.az??E.az??35),o.el??E.el??10,w/h,o.pad);floor.visible=true;R3.render(scene,cam);blit(cv,w,h);}
const STAND={pel:[0,.938,-.05],u:[.36,-1,0],f:[.22,-1,.24],g:"n",foot:{x:.17,yaw:16}},BP=[V(-.36,0,0),V(.36,0,0),V(0,1.76,0)];
export function drawBody(cv,levels,az,o={}){show(null);hands(1);setMuscles(levels);geo.setAttribute("aM",wantGeo(levels));U.uT.value=.7;body.pose(STAND);aim(az);const w=o.w||cv.width,h=o.h||cv.height;size(w,h);frame(o.pts||BP,az,o.el??4,w/h,o.pad??.95);floor.visible=false;R3.render(scene,cam);blit(cv,w,h);}
export function pick(az,nx,ny,asp){hands(1);body.pose(STAND);frame(BP,az,4,asp,.95);body.mesh.skeleton.update();body.mesh.computeBoundingSphere();body.mesh.computeBoundingBox();const r=new Raycaster();r.setFromCamera(new Vector2(nx,ny),cam);const h=r.intersectObject(body.mesh)[0];if(!h)return null;const P=posA[1].array,N=norA[1].array,f=[h.face.a,h.face.b,h.face.c],av=(A,k)=>f.reduce((s,i)=>s+A[i*3+k],0)/3;if(av(P,1)<.1)return null;return muscleAt(V(av(P,0),av(P,1),av(P,2)),av(N,2)<0?1:0);}
export const musclesOf=id=>({p:EX[id].p,s:EX[id].s});
export async function ready(url){const b=await fetch(url);if(!b.ok)throw Error("model "+b.status);build(await b.arrayBuffer());init();}
export const vec=p=>V(p);
export {EX};

export function restView(cv,back,x0,x1,y0,y1,map){show(null);body.group.visible=false;hands(1);if(map)geo.setAttribute('aM',wantGeo(JSON.parse(aKey)));const m=new Mesh(geo,map?body.mesh.material:new MeshStandardMaterial({color:"#b9a596",roughness:.6}));scene.add(m);floor.visible=false;
 const c=new OrthographicCamera(x0,x1,y1,y0,.1,10);c.position.set(0,0,back?-4:4);if(back){c.left=-x1;c.right=-x0;}c.lookAt(0,0,0);c.updateProjectionMatrix();const L=new DirectionalLight("#fff",3);L.position.set(back?-1:1,3,back?-1:1);scene.add(L);size(cv.width,cv.height);R3.shadowMap.enabled=false;R3.render(scene,c);R3.shadowMap.enabled=true;scene.remove(m,L);body.group.visible=true;blit(cv,cv.width,cv.height);}
