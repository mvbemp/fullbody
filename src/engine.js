import {Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,BufferAttribute,SkinnedMesh,Skeleton,Bone,Vector3,Quaternion,Matrix4,MeshStandardMaterial,HemisphereLight,DirectionalLight,Mesh,Group,CylinderGeometry,BoxGeometry,SphereGeometry,TorusGeometry,CircleGeometry,ShadowMaterial,PCFShadowMap,Color,Box3,Raycaster,Vector2,SRGBColorSpace,ACESFilmicToneMapping,DoubleSide} from "three";
import {RIG} from "./rig.js";
import {EX} from "./exercises.js";
const V=(a,b,c)=>Array.isArray(a)?new Vector3(...a):new Vector3(a,b,c),D=Math.PI/180,X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
const J={};for(const k in RIG.j)J[k]=V(RIG.j[k]);
const MUS={chest:1,fdelt:2,sdelt:3,rdelt:4,biceps:5,triceps:6,forearm:7,lats:8,traps:9,lowback:10,abs:11,glutes:12,quads:13,hams:14,calves:15,adductors:16};
/* ---------- geometry ---------- */
let geo,ids,mats,adj;
function build(buf){
 const n=RIG.n,p16=new Int16Array(buf,0,n*3),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=p16[i]*RIG.q+(i%3==1?1:0);
 let o=n*6;const si=new Uint8Array(buf,o,n*4);o+=n*4;const sw=new Uint8Array(buf,o,n*4);o+=n*4;const mb=new Uint8Array(buf,o,n);o+=n+(n%2);const idx=new Uint16Array(buf,o,RIG.ni);
 geo=new BufferGeometry();geo.setAttribute("position",new BufferAttribute(pos,3));geo.setAttribute("skinIndex",new BufferAttribute(si,4));geo.setAttribute("skinWeight",new BufferAttribute(sw,4,true));geo.setIndex(new BufferAttribute(idx,1));
 geo.computeVertexNormals();ids=mb.map(x=>x>>2);mats=mb.map(x=>x&3);
 adj=Array.from({length:n},()=>new Set());for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2];adj[a].add(b).add(c);adj[b].add(a).add(c);adj[c].add(a).add(b);}adj=adj.map(s=>[...s]);
}
const BASE=["#cfc8c0","#27343d","#1b252c","#f4f4f2"].map(c=>new Color(c)),PRI=new Color("#e2382b"),SEC=new Color("#eb9a83"),GRN=new Color("#2f9d63");
export function paint(levels){ // levels: {muscle:1|.5|-1}
 const n=RIG.n,lv=new Float32Array(17);for(const k in levels)lv[MUS[k]]=levels[k];
 const ch=w=>{let a=Float32Array.from(ids,i=>w(lv[i])?1:0);for(let it=0;it<2;it++){const b=new Float32Array(n);for(let i=0;i<n;i++){let s=a[i]*2,c=2;for(const j of adj[i]){s+=a[j];c++;}b[i]=s/c;}a=b;}return a.map(x=>{x=Math.min(1,Math.max(0,(x-.12)/.5));return x*x*(3-2*x);});};
 const p=ch(x=>x==1),s=ch(x=>x==.5),g=ch(x=>x==-1),col=new Float32Array(n*3),c=new Color();
 for(let i=0;i<n;i++){c.copy(BASE[mats[i]]);const k=mats[i]==1?.72:1;if(mats[i]<2){c.lerp(SEC,s[i]*k);c.lerp(GRN,g[i]*k);c.lerp(PRI,p[i]*k);}col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
 return new BufferAttribute(col,3);
}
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
const DIRK={u:1,f:1,th:1,sh:1,pole:1,knee:1,g:1};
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
  const pit=P.pit||0,be=P.bend||0;this.set("pelvis",V(P.pel),q(pit));this.set("spine",this.at("pelvis",J.spine),q(pit+be*.45));this.set("chest",this.at("spine",J.chest),q(pit+be));
  const hd=P.head||0;this.set("neck",this.at("chest",J.neck),q(pit+be+hd*.5));this.set("head",this.at("neck",J.head),q(pit+be+hd));
  for(const s of "LR"){const sg=s=="L"?1:-1,m=v=>sg>0?V(v):mir(V(v));this.leg(s,P,m);this.arm(s,s=="R"&&P.R?{...P,...P.R}:s=="R"&&PR?{...P,...PR}:P,m);}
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
 arm(s,P,m){const R=REST[s],chest=this.b.chest;let u,f,G,kn,wr,hq,sh;const cq=chest.quaternion;
  const gripv=fd=>{const g=P.g;let v;if(g&&g.b!==undefined){const ff=s=="L"?fd:mir(fd);v=slerpV(gripOf(g.a,ff),gripOf(g.b,ff),g.t);}else v=gripOf(g,s=="L"?fd:mir(fd));if(s=="R")v=mir(v);return perp(v,fd).normalize();};
  const handQ=fd=>{const g=gripv(fd);return align(R.gd,R.ga,fd,g);};
  const place=lift=>{const sg=s=="L"?1:-1;const cl=cq.clone().multiply(new Quaternion().setFromAxisAngle(Z,sg*lift*D)).multiply(new Quaternion().setFromAxisAngle(Y,-sg*(P.pro||0)*D));this.set("clav"+s,this.at("chest",J["clav"+s]),cl);return this.at("clav"+s,J["uarm"+s]);};
  const solve=()=>{
   if(P.u){u=m(P.u).normalize();f=m(P.f).normalize();kn=sh.clone().addScaledVector(u,R.ul);wr=kn.clone().addScaledVector(f,R.fl);hq=handQ(f);}
   else{let tg=P.handC?(()=>{const v=m(P.handC);return this.at("chest",v);})():m(P.hand);const pole=m(P.pole||[.6,-1,-.3]);f=tg.clone().sub(sh).normalize();
    for(let i=0;i<6;i++){hq=handQ(f);const w=tg.clone().sub(R.gc.clone().applyQuaternion(hq)),r=ik(sh,w,R.ul,R.fl,pole);kn=r.k;wr=r.end;u=kn.clone().sub(sh).normalize();f=wr.clone().sub(kn).normalize();}
    this.poleW=pole;}};
  sh=place(0);solve();const down=V(0,-1,0).applyQuaternion(cq),el=Math.acos(Math.max(-1,Math.min(1,u.dot(down))))/D;sh=place(Math.max(0,el-50)*.26+(P.shrug||0));solve();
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
const M={steel:new MeshStandardMaterial({color:"#aab4ba",metalness:.75,roughness:.32}),frame:new MeshStandardMaterial({color:"#48565f",metalness:.3,roughness:.5}),pad:new MeshStandardMaterial({color:"#20292f",roughness:.75}),rub:new MeshStandardMaterial({color:"#151b1f",roughness:.65}),plate:new MeshStandardMaterial({color:"#2b5fb3",roughness:.5}),cable:new MeshStandardMaterial({color:"#0c1013",roughness:.6}),rope:new MeshStandardMaterial({color:"#1d252a",roughness:.95})};
const sh=m=>{m.castShadow=true;m.receiveShadow=true;return m;};
const cylG=new CylinderGeometry(1,1,1,20),thinG=new CylinderGeometry(1,1,1,8);
function rod(r,mat,thin){const m=sh(new Mesh(thin?thinG:cylG,mat));m.userData.r=r;return m;}
function span(m,a,b){const d=b.clone().sub(a),L=d.length()||1e-4;m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(Y,d.divideScalar(L));m.scale.set(m.userData.r,L,m.userData.r);return m;}
const R=(a,b,r=.025,mat=M.frame)=>span(rod(r,mat),V(a),V(b));
const B=(c,s,rot=[0,0,0],mat=M.pad)=>{const m=sh(new Mesh(roundBox(...s),mat));m.position.set(...c);m.rotation.set(rot[0]*D,rot[1]*D,rot[2]*D);return m;};
function roundBox(w,h,d){const r=Math.min(w,h,d)*.28,g=new BoxGeometry(w,h,d,6,6,6),p=g.attributes.position,v=new Vector3(),c=new Vector3(),hs=[w/2-r,h/2-r,d/2-r];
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
 rods:(...a)=>a.map(r=>R(...r)),boxes:(...a)=>a.map(b=>B(...b)),
};
const DY={
 bar:(len,pl,off)=>{const g=barbell(len,pl);return{o:[g],up:b=>{const p=mid(b);if(off)p.add(V(off));place(g,p,b.h.L.p.clone().sub(b.h.R.p),X);}};},
 barBack:(len,pl)=>{const g=barbell(len,pl);return{o:[g],up:b=>{g.position.copy(b.at("chest",[0,1.462,-.095]));g.quaternion.identity();}};},
 dbs:(who="LR")=>{const gs=[...who].map(()=>dumbbell());return{o:gs,up:b=>[...who].forEach((s,i)=>place(gs[i],b.h[s].p,b.h[s].g))};},
 oneDb:(dy=0,vert=1)=>{const g=dumbbell();g.scale.setScalar(1.35);return{o:[g],up:b=>{const p=mid(b);const d=b.h.L.f.clone().add(b.h.R.f).normalize();place(g,p.addScaledVector(vert?Y:d,dy),vert?Y:d);}};},
 cable:(pul,kind="bar",w=.5)=>{const c=rod(.005,M.cable,1),pu=rod(.05,M.rub),p=V(pul),o=[c,pu];span(pu,p.clone().add(V(-.018,0,0)),p.clone().add(V(.018,0,0)));let h=null,e=[];
  if(kind=="bar"){h=rod(.014,M.steel);o.push(h);}if(kind=="rope"||kind=="v"){e=[rod(kind=="v"?.013:.013,kind=="v"?M.steel:M.rope),rod(.013,kind=="v"?M.steel:M.rope),rod(.02,M.rub),rod(.02,M.rub)];o.push(...e);}
  return{o,up:b=>{const m=mid(b),L=b.h.L,Rr=b.h.R;const dir=p.clone().sub(m).normalize();
   if(kind=="bar"){const ax=L.p.clone().sub(Rr.p).normalize();span(h,m.clone().addScaledVector(ax,-w/2),m.clone().addScaledVector(ax,w/2));span(c,m,p);}
   else{const k=m.clone().addScaledVector(dir,.17);span(c,k,p);[L,Rr].forEach((H,i)=>{const s=H.g;span(e[i],k,H.p);span(e[2+i],H.p.clone().addScaledVector(s,-.07),H.p.clone().addScaledVector(s,.09));});}}};},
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
 const r=new DirectionalLight("#bcd6ff",1.5);r.position.set(-2.5,2.4,-2.5);scene.add(r);
 floor=new Mesh(new CircleGeometry(3,40),new ShadowMaterial({opacity:.28}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 body=new Body(new MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0}));scene.add(body.group,props);
}
const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,CY=3.4;
export function phase(sec){const t=(sec%CY)/CY;return t<.06?0:t<.42?ease((t-.06)/.36):t<.5?1:t<.94?1-ease((t-.5)/.44):0;}
function entry(id){if(cache[id])return cache[id];const E=EX[id],st=[],dy=[];for(const [k,...a] of E.props||[]){if(K[k])st.push(...K[k](...a));else dy.push(DY[k](...a));}
 const lv={};(E.s||[]).forEach(m=>lv[m]=.5);E.p.forEach(m=>lv[m]=1);const g=new Group();g.add(...st,...dy.flatMap(d=>d.o));
 const c=cache[id]={E,dy,g,lv,col:null,pts:[]};
 for(const t of [0,.5,1]){poseEx(c,t);for(const b of body.list)c.pts.push(b.position.clone());c.pts.push(body.at("head",J.headTop).clone(),body.h.L.p,body.h.R.p,body.at("footL",J.toeL),body.at("footR",J.toeR));}
 const bp=(E.props||[]).find(p=>(p[0]=="bar"||p[0]=="barBack")&&p[1]>=1.4);if(bp)for(const t of [0,1]){poseEx(c,t);const o=c.dy.find(d=>d.o[0].isGroup).o[0].position;for(const q of [-1,1])c.pts.push(o.clone().add(V(q*(bp[1]/2-.16),0,0)));}
 for(const p of E.fit||[])c.pts.push(V(p));return c;}
function poseEx(c,t,t2){const E=c.E,P=mixPose(E.A,E.B,t);let PR=null;if(E.alt){const Q=mixPose(E.A,E.B,t2??0);PR={u:Q.u,f:Q.f,g:Q.g};}body.pose(P,PR);c.dy.forEach(d=>d.up(body,E.alt?0:t));}
const wantGeo=lv=>{const k=JSON.stringify(lv);return cache["#"+k]||(cache["#"+k]=paint(lv));};
function show(g){if(cur!==g){props.clear();if(g)props.add(g);cur=g;}}
function frame(pts,az,el,asp,pad=1.1){ // fit by projection
 const d=V(Math.sin(az*D)*Math.cos(el*D),Math.sin(el*D),Math.cos(az*D)*Math.cos(el*D)),r=V(Math.cos(az*D),0,-Math.sin(az*D)),u=d.clone().cross(r);let a=[9,-9,9,-9,-9];
 for(const p of pts){const x=p.dot(r),y=p.dot(u);a=[Math.min(a[0],x),Math.max(a[1],x),Math.min(a[2],y),Math.max(a[3],y),Math.max(a[4],p.dot(d))];}
 const w=(a[1]-a[0]+.3)*pad,h=(a[3]-a[2]+.26)*pad,tf=Math.tan(cam.fov*D/2),dist=Math.max(h/2/tf,w/2/tf/asp)+.35,md=pts.reduce((s,p)=>s+p.dot(d),0)/pts.length;
 const t=r.clone().multiplyScalar((a[0]+a[1])/2).addScaledVector(u,(a[2]+a[3])/2).addScaledVector(d,md);cam.aspect=asp;cam.position.copy(t).addScaledVector(d,dist);cam.up.set(0,1,0);cam.lookAt(t);cam.updateProjectionMatrix();cam.updateMatrixWorld();}
function blit(cv,w,h){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}const x=cv.getContext("2d");x.clearRect(0,0,w,h);x.drawImage(R3.domElement,0,0,w,h);}
function size(w,h){const s=R3.getSize(new Vector2());if(s.x!==w||s.y!==h)R3.setSize(w,h,false);}
export function draw(cv,id,t,o={}){const c=entry(id);show(c.g);geo.setAttribute("color",c.col||(c.col=wantGeo(c.lv)));poseEx(c,t,o.t2);const w=o.w||cv.width,h=o.h||cv.height;size(w,h);frame(c.pts,(o.az??c.E.az??35),o.el??c.E.el??10,w/h,o.pad);floor.visible=true;R3.render(scene,cam);blit(cv,w,h);}
const STAND={pel:[0,.938,-.05],u:[.42,-1,0],f:[.36,-1,.22],g:"n",foot:{x:.19,yaw:16}};
/* body map: muscles painted, returns picker */
export function drawBody(cv,levels,az,o={}){show(null);geo.setAttribute("color",wantGeo(levels));body.pose(STAND);const w=o.w||cv.width,h=o.h||cv.height;size(w,h);frame(o.pts||[V(-.42,0,0),V(.42,0,0),V(0,1.74,0)],az,o.el??4,w/h,o.pad??.93);floor.visible=false;R3.render(scene,cam);blit(cv,w,h);}
export function pick(az,nx,ny,asp){body.pose(STAND);frame([V(-.42,0,0),V(.42,0,0),V(0,1.74,0)],az,4,asp,.93);body.mesh.skeleton.update();body.mesh.computeBoundingSphere();body.mesh.computeBoundingBox();const r=new Raycaster();r.setFromCamera(new Vector2(nx,ny),cam);const h=r.intersectObject(body.mesh)[0];if(!h)return null;const n=[h.face.a,h.face.b,h.face.c].map(i=>ids[i]).find(x=>x);return Object.keys(MUS).find(k=>MUS[k]===n)||null;}
export const musclesOf=id=>({p:EX[id].p,s:EX[id].s});
export async function ready(url){const b=await fetch(url);if(!b.ok)throw Error("model "+b.status);build(await b.arrayBuffer());init();}
export const vec=p=>V(p);
export {EX};
