// 3D cartoon person: signed-distance body meshed with surface nets, skinned to a small skeleton, posed with 2-bone IK.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const {hypot,min,max,abs,sin,cos,PI,sqrt,atan2}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t, sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export {V,clamp,mix,sst};
// ---- sdf
const cap=(x,y,z,a,b,ra,rb)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];const h=clamp((px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz));return hypot(px-dx*h,py-dy*h,pz-dz*h)-mix(ra,rb,h)};
const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2];const k0=hypot(a,b,d),k1=hypot(a/r[0],b/r[1],d/r[2]);return k0<1e-6?-min(r[0],r[1],r[2]):k0*(k0-1)/k1};
const box=(x,y,z,c,h,r)=>{const a=abs(x-c[0])-h[0]+r,b=abs(y-c[1])-h[1]+r,d=abs(z-c[2])-h[2]+r;return hypot(max(a,0),max(b,0),max(d,0))+min(max(a,b,d),0)-r};
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}, smax=(a,b,k)=>-smin(-a,-b,k);
export const sdf={cap,ell,box,smin,smax};
export function mesh(f,lo,hi,s){
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s)+1),[nx,ny,nz]=n,G=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  // coarse pass skips cells far from the surface
  const C=4;for(let k=0;k<nz;k+=C)for(let j=0;j<ny;j+=C)for(let i=0;i<nx;i+=C){const d=f(lo[0]+(i+1.5)*s,lo[1]+(j+1.5)*s,lo[2]+(k+1.5)*s);const far=abs(d)>s*C*1.9;
    for(let c=k;c<min(k+C,nz);c++)for(let b=j;b<min(j+C,ny);b++)for(let a=i;a<min(i+C,nx);a++)G[id(a,b,c)]=far?d:f(lo[0]+a*s,lo[1]+b*s,lo[2]+c*s)}
  const I=new Int32Array(nx*ny*nz).fill(-1),P=[],T=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0,v=[];for(let c=0;c<8;c++){const g=G[id(i+(c&1),j+(c>>1&1),k+(c>>2))];v.push(g);if(g<0)m|=1<<c}
    if(m===0||m===255)continue;let x=0,y=0,z=0,q=0;for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b)){const c=a|b;if((v[a]<0)!==(v[c]<0)){const t=v[a]/(v[a]-v[c]);x+=(a&1)+(b===1?t:0);y+=(a>>1&1)+(b===2?t:0);z+=(a>>2)+(b===4?t:0);q++}}
    I[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/q)*s,lo[1]+(j+y/q)*s,lo[2]+(k+z/q)*s)}
  const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?T.push(a,b,c,a,c,d):T.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const g=G[id(i,j,k)]<0;
    if(g!==(G[id(i+1,j,k)]<0))quad(I[id(i,j-1,k-1)],I[id(i,j,k-1)],I[id(i,j,k)],I[id(i,j-1,k)],g);
    if(g!==(G[id(i,j+1,k)]<0))quad(I[id(i-1,j,k-1)],I[id(i-1,j,k)],I[id(i,j,k)],I[id(i,j,k-1)],g);
    if(g!==(G[id(i,j,k+1)]<0))quad(I[id(i-1,j-1,k)],I[id(i,j-1,k)],I[id(i,j,k)],I[id(i-1,j,k)],g)}
  const N=new Float32Array(P.length),e=s*.6;for(let q=0;q<P.length;q+=3){const x=P[q],y=P[q+1],z=P[q+2];const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=hypot(a,b,c)||1;N[q]=a/l;N[q+1]=b/l;N[q+2]=c/l}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('rest',new THREE.Float32BufferAttribute(P,3));g.setIndex(T);return g}
// ---- rest-space procedural shading
const NOISE=`varying vec3 vRest;float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.5+n3(p*2.1)*.27+n3(p*4.3)*.15+n3(p*8.7)*.08;}
`;
export function proc(mat,color='',bump='',uniforms={}){mat.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);
  s.vertexShader='attribute vec3 rest;varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;');
  s.fragmentShader=NOISE+Object.keys(uniforms).map(k=>`uniform ${uniforms[k].type} ${k};`).join('')+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec3 r=vRest;'+color+'}')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(bump?`{vec3 r=vRest;float e=.0012;float b0=${bump};r=vRest+dFdx(vRest);float bx=${bump};r=vRest+dFdy(vRest);float by=${bump};vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 R1=cross(dy,normal),R2=cross(normal,dx);float D=dot(dx,R1);vec3 gg=sign(D)*((bx-b0)*R1+(by-b0)*R2);vec3 nn=abs(D)*normal-gg;if(dot(nn,nn)>1e-24)normal=normalize(nn);}`:''))};mat.customProgramCacheKey=()=>color+bump;return mat}

const REST={hips:[0,.84,0],spine:[0,.96,0],chest:[0,1.12,0],neck:[0,1.33,-.005],head:[0,1.41,0]};
for(const [s,k] of[[1,'L'],[-1,'R']])Object.assign(REST,{['clav'+k]:[s*.04,1.29,0],['arm'+k]:[s*.165,1.285,0],['fore'+k]:[s*.335,1.115,0],['hand'+k]:[s*.495,.955,0],['thigh'+k]:[s*.085,.82,0],['shin'+k]:[s*.09,.45,.008],['foot'+k]:[s*.092,.09,0]});
const PAR={spine:'hips',chest:'spine',neck:'chest',head:'neck'};for(const k of'LR')Object.assign(PAR,{['clav'+k]:'chest',['arm'+k]:'clav'+k,['fore'+k]:'arm'+k,['hand'+k]:'fore'+k,['thigh'+k]:'hips',['shin'+k]:'thigh'+k,['foot'+k]:'shin'+k});
const ORDER=['hips','spine','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','thighL','shinL','footL','thighR','shinR','footR'];
const SEG={hips:[[0,.80,0],[0,.90,0],.14],spine:[[0,.93,0],[0,1.06,0],.14],chest:[[0,1.1,0],[0,1.27,0],.15],neck:[[0,1.33,0],[0,1.41,0],.06]};
for(const [s,k] of[[1,'L'],[-1,'R']]){const R=n=>REST[n+k];Object.assign(SEG,{['clav'+k]:[[s*.05,1.29,0],[s*.14,1.29,0],.07],['arm'+k]:[R('arm'),R('fore'),.062],['fore'+k]:[R('fore'),R('hand'),.05],['thigh'+k]:[R('thigh'),R('shin'),.08],['shin'+k]:[R('shin'),R('foot'),.06]})}
function skin(g,bones,pw=5){const P=g.attributes.position,n=P.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);
  const w=bones.map(b=>{const [a,c,r]=SEG[b];return [ORDER.indexOf(b),(r/max(cap(x,y,z,a,c,0,0),.004))**pw]}).sort((a,b)=>b[1]-a[1]).slice(0,4);const t=w.reduce((a,b)=>a+b[1],0);w.forEach((q,j)=>{si[i*4+j]=q[0];sw[i*4+j]=q[1]/t})}
  g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));return g}
function skinBy(g,fn){const P=g.attributes.position,n=P.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++)fn(P.getX(i),P.getY(i),P.getZ(i)).forEach(([b,w],j)=>{si[i*4+j]=ORDER.indexOf(b);sw[i*4+j]=w});g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));return g}
const sx=(f)=>(x,y,z)=>f(abs(x),y,z);
const cache={};const geo=(k,f)=>cache[k]??=f();

// ---- shapes (x mirrored)
const hoodie=(x0,y,z)=>{const x=abs(x0);let d=ell(x,y,z,[0,1.16,0],[.18,.2,.122]);d=smin(d,ell(x,y,z,[0,.97,.005],[.165,.16,.125]),.08);d=smin(d,cap(x,y,z,[.05,1.285,-.005],[.15,1.275,0],.072,.07),.06);
  d=smin(d,box(x,y,z,[0,.845,.002],[.158,.034,.127],.055),.03);
  let a=cap(x,y,z,[.165,1.27,0],[.335,1.115,0],.072,.06);a=smin(a,cap(x,y,z,[.335,1.115,0],[.468,.982,0],.06,.05),.03);
  const t=((x-.165)*.707-(y-1.285)*.707);a-=.0035*sin(t*95)*sst(.12,.2,t)*sst(.42,.3,t);a=smin(a,cap(x,y,z,[.462,.988,0],[.484,.966,0],.05,.048),.008);
  d=smin(d,a,.045);
  d+=.004*sin(y*60+x*14)*sst(1.05,.9,y)*(z>0?.8:.5);
  // hood + collar
  let h=ell(x,y,z,[0,1.315,-.085],[.125,.085,.075]);h=smin(h,cap(x,y,z,[.085,1.335,-.03],[.0,1.262,.098],.036,.02),.04);d=smin(d,h,.035);
  d=smax(d,-cap(x,y,z,[0,1.30,.01],[0,1.5,.02],.062,.09),.015);
  // pocket
  const pk=max(box(x,y,z,[0,.945,.13],[.1,.052,.03],.02),0);if(pk<.02)d=smin(d,box(x,y,z,[0,.945,.118],[.098-.35*max(0,y-.93),.05,.019],.012),.006);return d};
const pants=(x0,y,z)=>{const x=abs(x0);let d=ell(x,y,z,[0,.845,0],[.142,.09,.108]);let l=cap(x,y,z,[.082,.82,0],[.09,.45,.008],.083,.062);l=smin(l,cap(x,y,z,[.09,.45,.008],[.092,.2,0],.062,.05),.03);l+=.003*sin(y*80+z*20)*(sst(.52,.45,y)*sst(.36,.43,y)+sst(.36,.30,y)*1.3);
  d=smin(d,l,.05);d=smax(d,-(x-.012+max(0,y-.74)*5),.012);d=smax(d,.2-y,.01);return d};
const bootS=(x,y,z)=>{let d=cap(x,y,z,[0,.285,-.002],[0,.1,-.006],.072,.06);d=smin(d,cap(x,y,z,[0,.07,-.03],[0,.055,.125],.058,.052),.05);d=smin(d,ell(x,y,z,[0,.062,.125],[.06,.045,.07]),.03);d=smax(d,y-.295,.008);d=smax(d,.022-y,.004);d=smax(d,-cap(x,y,z,[0,.23,-.002],[0,.36,-.002],.06,.062),.004);d+=.0015*sin(y*140)*sst(.1,.13,y)*(z<.03?1:0);return d};
const soleS=(x,y,z)=>{const w=.058+.008*sst(-.03,.1,z)-.006*sst(.02,-.06,z);let d=max(hypot(max(abs(x)-w+.05,0),max(abs(z-.045)-.135+.05,0))-.05,abs(y-.017)-.017);d+=.004*(sin(z*170)>0?1:0)*(y<.012?1:0);return d-.003};
const sockS=(x,y,z)=>{let d=cap(x,y,z,[0,.26,0],[0,.09,-.004],.047,.043);d=smin(d,cap(x,y,z,[0,.05,-.035],[0,.034,.11],.043,.032),.05);d=smin(d,ell(x,y,z,[0,.032,.12],[.043,.028,.045]),.03);return smax(d,.006-y,.01)};
const face=(x0,y,z)=>{const x=abs(x0);let d=ell(x,y,z,[0,1.585,0],[.124,.142,.133]);d=smin(d,ell(x,y,z,[0,1.488,.03],[.088,.088,.094]),.06);d=smin(d,ell(x,y,z,[.05,1.53,.082],[.036,.03,.034]),.03);
  d=smin(d,cap(x,y,z,[.012,1.612,.122],[.07,1.608,.1],.014,.012),.03);d=smax(d,-(hypot(x-.046,y-1.572,z-.128)-.029),.02);
  let n=cap(x,y,z,[0,1.59,.128],[0,1.538,.156],.0115,.018);n=smin(n,hypot(x-.015,y-1.534,z-.142)-.0115,.012);d=smin(d,n,.018);
  let l=ell(x,y,z,[0,1.4935,.121],[.028,.0075,.012]);l=min(l,ell(x,y,z,[0,1.4825,.119],[.025,.008,.012]));d=smin(d,l,.006);
  d=smin(d,cap(x,y,z,[0,1.44,-.01],[0,1.30,-.01],.056,.062),.04);d=smin(d,ell(x,y,z,[.124,1.555,-.005],[.016,.035,.024]),.012);return d};
const beardS=(long)=>(x0,y,z)=>{const x=abs(x0);const top=1.508+.075*sst(.055,.105,x)-.02*sst(.02,.05,x)*sst(.09,.05,x);let j=smin(ell(x,y,z,[0,1.488,.03],[.088,.088,.094]),ell(x,y,z,[0,1.585,0],[.124,.142,.133]),.06);let d=smax(j-.013,y-top,.014);d=smax(d,-(z+.0+.4*(1.5-y)-.0),.02);
  d=smin(d,ell(x,y,z,[0,1.43-long*.05,.05],[.062,.045+long*.06,.058]),.03);d=smin(d,cap(x,y,z,[.004,1.512,.137],[.038,1.498,.12],.0095,.0075),.012);d=smax(d,-ell(x,y,z,[0,1.489,.135],[.033,.0145,.04]),.006);
  d+=.0022*sin(x0*230+sin(y*60)*2)*sin(y*70+x0*60);return d};
const hairS=(x0,y,z)=>{const x=abs(x0);let d=ell(x,y,z,[0,1.6,-.008],[.139,.152,.146]);d=smax(d,-ell(x,y,z,[.0,1.545,.15],[.1,.118,.105]),.02);d=smax(d,1.52-y-(z<0?.1:0),.03);
  let c=cap(x,y,z,[.03,1.735,.05],[.112,1.66,.075],.022,.026);c=smin(c,cap(x,y,z,[.112,1.66,.075],[.14,1.53,.05],.026,.033),.03);c=smin(c,cap(x,y,z,[.14,1.53,.05],[.142,1.36,.045],.033,.024),.03);
  let b=ell(x,y,z,[0,1.46,-.082],[.142,.175,.07]);b=smin(b,cap(x,y,z,[.12,1.55,-.02],[.128,1.35,-.02],.045,.03),.05);d=smin(d,smin(c,b,.04),.03);
  const ph=atan2(x0,z+.02);d+=.0038*sin(ph*30+sin(y*26+ph*3)*1.6)*sst(1.76,1.70,y)+.0025*sin(x0*120)*sst(1.70,1.76,y);return d};
const hairB=(x0,y,z)=>{const x=x0,py=y-1.60,l=hypot(x,py,z+.01)||1e-5,ux=x/l,uy=py/l,uz=(z+.01)/l;const a=atan2(ux,uz),e=Math.asin(clamp(uy,-1,1));const sp=max(0,sin(a*7+sin(e*4)*1.5)*.5+.5)*max(0,sin(e*9+a*2)*.5+.5);let d=l-(.146+.085*sp*sst(-.35,.3,uy+(uz<0?.35:0))+.012*sin(a*31+e*17));d=smax(d,-ell(abs(x),y,z,[0,1.535,.15],[.104,.112,.12]),.015);d=smax(d,1.5-y-(z<0?.08:0),.03);return d*.55};
function handS(curl,point=false,thumb=.5){const F=[];const len=[.030,.026,.022],base=[[.078,.026],[.084,.009],[.08,-.008],[.072,-.024]];base.forEach(([bx,bz],i)=>{const c=point&&i===0?.05:curl*(1+.08*i);let a=0,p=[bx,0,bz];const r=[.0105,.0098,.0088,.0075];const L=i===3?.8:i===1?1.08:1;for(let k=0;k<3;k++){a+=c*(k===0?.75:1);const q=[p[0]+cos(a)*len[k]*L,p[1]-sin(a)*len[k]*L,p[2]+(bz*.12)];F.push([p,q,r[k],r[k+1]]);p=q}});
  const T=[[.022,-.004,.03],[.05,-.012-.02*thumb,.055-.01*thumb],[.075,-.02-.03*thumb,.058-.022*thumb]];F.push([T[0],T[1],.0145,.012],[T[1],T[2],.012,.0095]);
  return (x,y,z)=>{let d=box(x,y,z,[.045,0,.001],[.042,.0135,.036],.0135);d=smin(d,cap(x,y,z,[-.03,0,0],[.02,0,0],.026,.026),.03);for(const f of F)d=smin(d,cap(x,y,z,...f),.007);return d}}
const HANDS={relax:[.42,false,.5],open:[.06,false,-.4],fist:[1.35,false,1.2],grip:[.95,false,.9],point:[1.4,true,1.1],hold:[.62,false,.2]};

const curlyS=(x,y,z)=>{const py=y-1.615,q=z+.012,l=hypot(x,py,q)||1e-5,uy=py/l,a=atan2(x,q),e=Math.asin(clamp(uy,-1,1));
  // thick curls on top, short on the sides and back
  const top=sst(.05,.55,uy);let d=l-(.134+.03*top+.012*top*max(0,q/l));
  const u=a*5.2+sin(e*6)*.9,v=e*6.4+sin(a*4)*.8;const w=(q0,q1)=>1-abs(sin(q0)*cos(q1));d-=(.003+.020*top)*(w(u*1.25+v*.35,v*.9)*.9+w(u*2.3-v*.6,v*1.9+u*.5)*.5-.75);
  d=smax(d,-ell(abs(x),y,z,[0,1.545,.155],[.1,.1+.012*sin(x*46),.115]),.016);d=smax(d,-ell(abs(x),y,z,[.142,1.545,.012],[.03,.045,.04]),.012);d=smax(d,(z<.02?1.505:1.56)-y,.02);return d*.6};
export function makeCharacter({badge=null,beard=null,hair='curly',headphones=null,skinColor=0xd79b72,hairColor=0x21120c,topColor=0x2b57d9,shoeColor=0x5b3418}={}){
  const lin=h=>new THREE.Color(h),glsl=(h,k=1)=>{const c=lin(h);return `vec3(${(c.r*k).toFixed(4)},${(c.g*k).toFixed(4)},${(c.b*k).toFixed(4)})`};
  if(!badge){const q=document.createElement('canvas');q.width=q.height=4;badge=new THREE.CanvasTexture(q)}const hasBadge=badge.image&&badge.image.width>4;
  const root=new THREE.Group(),bones={};for(const n of ORDER){const b=bones[n]=new THREE.Bone();b.name=n;const p=PAR[n]?REST[PAR[n]]:[0,0,0];b.position.set(REST[n][0]-p[0],REST[n][1]-p[1],REST[n][2]-p[2]);(PAR[n]?bones[PAR[n]]:root).add(b)}
  root.updateMatrixWorld(true);const skel=new THREE.Skeleton(ORDER.map(n=>bones[n]));
  const M={};const std=(o)=>new THREE.MeshPhysicalMaterial(o);
  M.skin=proc(std({color:skinColor,roughness:.52,sheen:.4,sheenRoughness:.5,sheenColor:new THREE.Color(0xff8866)}),`float lips=smoothstep(.034,.02,abs(r.x))*smoothstep(.016,.006,abs(r.y-1.488))*smoothstep(.1,.115,r.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.2,.16),lips*.75);
    float ck=smoothstep(.05,.0,length(vec3(abs(r.x)-.066,r.y-1.532,r.z-.1)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.78,.72),ck*.6);float ns=smoothstep(.03,.0,length(r-vec3(0,1.54,.155)));diffuseColor.rgb*=mix(vec3(1),vec3(1.04,.85,.8),ns);diffuseColor.rgb*=.94+.12*fbm(r*40.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),uSoot*smoothstep(.35,.6,fbm(r*14.)+uSoot*.25));`,'fbm(r*220.)*.0004',{uSoot:{type:'float',value:0}});
  const U={soot:{value:0,type:'float'}};
  const dirt=`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.03,.03),uSoot*smoothstep(.3,.62,fbm(r*9.+3.)+uSoot*.22));`;
  proc(M.skin,M.skinColor=`float lips=smoothstep(.034,.02,abs(r.x))*smoothstep(.016,.006,abs(r.y-1.488))*smoothstep(.1,.115,r.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.17,.14),lips*.75);float ck=smoothstep(.055,.0,length(vec3(abs(r.x)-.066,r.y-1.535,r.z-.1)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,.74,.68),ck*.6);float ns=smoothstep(.03,.0,length(r-vec3(0,1.54,.155)));diffuseColor.rgb*=mix(vec3(1),vec3(1.05,.82,.76),ns);diffuseColor.rgb*=.93+.13*fbm(r*40.);`+dirt,'fbm(r*220.)*.0004',{uSoot:U.soot});
  M.hoodie=proc(std({color:0xffffff,roughness:.86,sheen:.8,sheenRoughness:.6,sheenColor:lin(topColor).lerp(lin(0xffffff),.35)}),`vec3 c=mix(${glsl(topColor,.62)},${glsl(topColor,1.15)},smoothstep(.86,1.3,r.y));c*=.86+.28*fbm(r*26.);float rib=step(r.y,.872);float tt=(abs(r.x)-.165)*.707-(r.y-1.285)*.707;rib=max(rib,step(.418,tt)*step(.3,abs(r.x)));c=mix(c,c*(.72+.4*step(.5,fract((abs(r.x)>.3?r.z:atan(r.x,r.z)*.14)*110.))),rib);
    vec2 q=(r.xy-vec2(0.,1.135))/.056;float d=length(q);float on=step(.05,r.z)*${hasBadge?'1.':'0.'};c=mix(c,vec3(.75,.80,1.),on*smoothstep(1.12,1.08,d));c=mix(c,vec3(.008,.01,.035),on*smoothstep(1.02,.98,d));vec4 bt=texture2D(uBadge,q*.5*1.12+.5);if(d<.96&&on>.5)c=mix(c,pow(bt.rgb,vec3(1.6))*1.25,bt.a);diffuseColor.rgb=c;`+dirt,'fbm(r*150.)*.0009+fbm(r*22.)*.006',{uBadge:{type:'sampler2D',value:badge},uSoot:U.soot});
  M.jeans=proc(std({color:0xffffff,roughness:.82}),`vec3 c=mix(vec3(.018,.036,.09),vec3(.045,.09,.19),smoothstep(.35,.75,fbm(r*vec3(14.,7.,14.))));float fd=smoothstep(.09,.02,abs(abs(r.x)-.088))*smoothstep(-.02,.07,r.z);c=mix(c,vec3(.13,.21,.34),fd*.5*smoothstep(.25,.5,r.y)*smoothstep(.82,.6,r.y));c*=.8+.35*n3(r*vec3(900.,220.,900.));float seam=smoothstep(.0025,.0012,abs(r.z+.004))*step(.1,abs(r.x));c=mix(c,vec3(.6,.33,.1),seam*.7);c=mix(c,vec3(.02,.04,.1),step(r.y,.16)*.5);diffuseColor.rgb=c;`+dirt,'fbm(r*200.)*.0008+fbm(r*30.)*.005',{uSoot:U.soot});
  M.boot=proc(std({color:0xffffff,roughness:.62,clearcoat:.15,clearcoatRoughness:.5}),`vec3 c=mix(${glsl(shoeColor,.7)},${glsl(shoeColor,1.25)},fbm(r*28.));c=mix(c,${glsl(shoeColor,.45)},smoothstep(.268,.28,r.y)*.9);c=mix(c,c*.55,smoothstep(.05,.03,r.y));float st=smoothstep(.003,.001,abs(length(r.yz-vec2(.085,.085))-.05))*step(.03,abs(r.x));c=mix(c,vec3(.72,.55,.3),st*.8);diffuseColor.rgb=c;`,'fbm(r*90.)*.002');
  U.glow={value:0};M.sole=std({color:0x241a14,roughness:.8,emissive:new THREE.Color(0x7dff3a),emissiveIntensity:0});
  M.lace=std({color:0xe9d9b8,roughness:.8});M.sock=proc(std({color:0xffffff,roughness:.95}),`float s=step(.5,fract(r.y*16.));vec3 c=mix(vec3(.9,.88,.85),vec3(.95,.30,.06),s);c=mix(c,vec3(.95,.30,.06),smoothstep(.095,.1,r.z));diffuseColor.rgb=c*(.85+.2*fbm(r*60.));`,'fbm(r*160.)*.0015');
  M.hair=proc(std({color:0xffffff,roughness:.42,sheen:.6,sheenRoughness:.35,sheenColor:new THREE.Color(0xb06a40)}),`float ph=atan(r.x,r.z+.02);float s=sin(ph*30.+sin(r.y*26.+ph*3.)*1.6);vec3 c=mix(${glsl(hairColor,.7)},${glsl(hairColor,3.2)},.5-.5*s);c*=.7+.6*n3(vec3(ph*60.,r.y*8.,2.));diffuseColor.rgb=c;`+dirt,'n3(vec3(atan(r.x,r.z+.02)*70.,r.y*7.,1.))*.0025',{uSoot:U.soot});
  M.curl=proc(std({color:0xffffff,roughness:.62,sheen:.7,sheenRoughness:.45,sheenColor:lin(hairColor).lerp(lin(0xffc090),.45)}),`float a=atan(r.x,r.z+.012),l=length(r-vec3(0.,1.615,-.012));float w=sin(a*16.+sin(r.y*46.)*1.5+l*160.);vec3 c=mix(${glsl(hairColor,.8)},${glsl(hairColor,3.4)},smoothstep(-.5,1.,w)*.55+.45*smoothstep(.135,.19,l));c*=.8+.4*n3(r*90.);diffuseColor.rgb=c;`,'(sin(atan(r.x,r.z+.012)*16.+sin(r.y*46.)*1.5+length(r-vec3(0.,1.615,-.012))*160.)*.5+.5)*.0016+n3(r*150.)*.0012');
  M.beard=proc(std({color:0xffffff,roughness:.7}),`diffuseColor.rgb=mix(${glsl(hairColor,.7)},${glsl(hairColor,2.6)},n3(r*vec3(260.,70.,260.)));`,'n3(r*vec3(240.,60.,240.))*.003');
  const add=(g,m)=>{const o=new THREE.SkinnedMesh(g,m);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.bind(skel,new THREE.Matrix4());root.add(o);return o};
  const all=['hips','spine','chest','clavL','clavR','armL','armR','foreL','foreR'];
  const P={};
  P.hoodie=add(geo('hood',()=>skin(mesh(hoodie,[-.56,.79,-.2],[.56,1.44,.2],.0068),all)),M.hoodie);
  P.pants=add(geo('pants',()=>skin(mesh(pants,[-.18,.12,-.15],[.18,.95,.15],.0062),['hips','thighL','thighR','shinL','shinR'],7)),M.jeans);
  P.face=add(geo('face',()=>skinBy(mesh(face,[-.17,1.27,-.17],[.17,1.75,.2],.0042),(x,y,z)=>{const h=sst(1.36,1.46,y+z*.3);return[['head',h],['neck',1-h]]})),M.skin);
  P.beard=add(geo('beard'+(beard||0),()=>skinBy(mesh(beardS(beard||0),[-.15,1.26,-.05],[.15,1.62,.18],.0036),()=>[['head',1]])),M.beard);
  P.hair=add(geo('hair',()=>skinBy(mesh(hairS,[-.21,1.26,-.19],[.21,1.79,.17],.0044),(x,y,z)=>{const h=sst(1.28,1.5,y);return[['head',.45+.55*h],['chest',.55*(1-h)]]})),M.hair);
  P.hairB=add(geo('hairB',()=>skinBy(mesh(hairB,[-.27,1.36,-.27],[.27,1.87,.25],.0052),()=>[['head',1]])),M.hair);P.hairB.visible=false;P.beard.visible=beard!=null;
  P.curly=add(geo('curly',()=>skinBy(mesh(curlyS,[-.21,1.44,-.21],[.21,1.84,.21],.0036),()=>[['head',1]])),M.curl);
  const rigid=(g,m,b,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.position.set(x,y,z);bones[b].add(o);return o};
  // headphones
  const or=std({color:headphones??0xff5a12,roughness:.35,clearcoat:.8}),bk=std({color:0x17171c,roughness:.7});const hp=new THREE.Group();bones.head.add(hp);hp.position.set(0,.17,-.005);
  const band=new THREE.Mesh(new THREE.TorusGeometry(.176,.0125,14,60,PI),or);band.scale.set(1,1.08,1.7);hp.add(band);const pad=new THREE.Mesh(new THREE.TorusGeometry(.166,.009,12,50,PI*.7),bk);pad.rotation.z=PI*.15;pad.scale.set(1,1.08,2);hp.add(pad);
  for(const s of[1,-1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.056,.03,40),or);c.rotation.z=PI/2*-s;c.position.set(s*.187,-.02,.0);hp.add(c);const q=new THREE.Mesh(new THREE.TorusGeometry(.043,.018,16,40),bk);q.rotation.y=PI/2;q.position.set(s*.166,-.02,0);hp.add(q);const r=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.006,30),bk);r.rotation.z=PI/2;r.position.set(s*.203,-.02,0);hp.add(r)}
  hp.traverse(o=>{o.castShadow=true});
  for(const s of[1,-1]){const c=new THREE.CatmullRomCurve3([V(s*.03,.165,.112),V(s*.033,.145,.13),V(s*.035,.118,.136),V(s*.034,.09,.138)]);const m=rigid(new THREE.TubeGeometry(c,16,.0042,8),M.cord??=std({color:0xf2f2f7,roughness:.7}),'chest');const e=new THREE.Mesh(new THREE.CapsuleGeometry(.0062,.016,4,10),or);e.position.set(s*.034,.084,.138);m.add(e)}
  // eyes, lids, brows, mouth
  const E={};const white=std({color:0xf7f4ee,roughness:.15,clearcoat:1}),iris=std({color:0x4a2511,roughness:.2,clearcoat:1}),pup=std({color:0x050304,roughness:.1,clearcoat:1}),hl=new THREE.MeshBasicMaterial({color:0xffffff});
  for(const [s,k] of[[1,'L'],[-1,'R']]){const g=new THREE.Group();g.position.set(s*.046,1.572-1.41,.0985);bones.head.add(g);const ball=new THREE.Group();g.add(ball);const cp=(r,a,m)=>{const q=new THREE.Mesh(new THREE.SphereGeometry(r,40,20,0,PI*2,0,a),m);q.rotation.x=PI/2;return q};
    ball.add(new THREE.Mesh(new THREE.SphereGeometry(.0315,40,30),white),cp(.0321,.47,iris),cp(.0325,.24,pup));const h=cp(.0329,.10,hl);h.rotation.set(PI/2-.28,0,.24);ball.add(h);
    const lid=new THREE.Mesh(new THREE.SphereGeometry(.0342,40,20,0,PI*2,0,PI/2),M.lid??=std({color:skinColor,roughness:.55}));g.add(lid);const low=new THREE.Mesh(new THREE.SphereGeometry(.0338,40,20,0,PI*2,0,PI/2),M.lid);g.add(low);
    const cv=new THREE.CatmullRomCurve3([V(-s*.026,-.003,.0),V(-s*.006,.006,.006),V(s*.014,.006,.0),V(s*.032,-.004,-.014)]);const br=new THREE.Mesh(new THREE.TubeGeometry(cv,20,.0068,10),M.beard);const n=br.geometry.attributes.position;br.geometry.setAttribute('rest',n.clone());br.position.set(s*.048,1.622-1.41,.128);bones.head.add(br);E[k]={g,ball,lid,low,br,s}}
  const mo=new THREE.Group();mo.position.set(0,1.488-1.41,.1235);bones.head.add(mo);const inner=new THREE.Mesh(new THREE.SphereGeometry(1,30,20),std({color:0x2a0608,roughness:.6})),teeth=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),std({color:0xfffaf0,roughness:.3})),lipR=new THREE.Mesh(new THREE.TorusGeometry(1,.16,14,44),std({color:0x9a4a3c,roughness:.5}));mo.add(inner,teeth,lipR);
  const smile=new THREE.Mesh(new THREE.TorusGeometry(.03,.0032,10,30,PI*.62),std({color:0x3a0f0c,roughness:.6}));smile.geometry.rotateZ(PI+PI*.19);smile.position.set(0,.021,.008);mo.add(smile);
  const glasses=new THREE.Group();glasses.userData.gl=1;bones.head.add(glasses);const gm=std({color:0x050507,roughness:.08,clearcoat:1,metalness:.3});for(const s of[1,-1]){const l=new THREE.Mesh(new THREE.SphereGeometry(1,30,20),gm);l.scale.set(.048,.036,.012);l.position.set(s*.05,.158,.141);l.rotation.y=s*.28;glasses.add(l);const t=new THREE.Mesh(new THREE.CapsuleGeometry(.004,.12,4,8),gm);t.rotation.x=PI/2;t.position.set(s*.108,.17,.07);glasses.add(t)}const br=new THREE.Mesh(new THREE.CapsuleGeometry(.0045,.03,4,8),gm);br.rotation.z=PI/2;br.position.set(0,.166,.15);glasses.add(br);
  // hands
  const Hn={L:{},R:{}};for(const h in HANDS)for(const [s,k] of[[1,'L'],[-1,'R']]){const g=geo('h'+h+k,()=>{const q=mesh(handS(...HANDS[h]),[-.065,-.115,-.06],[.2,.05,.085],.0038);const m=new THREE.Matrix4().makeBasis(V(.7071,-.7071,0),V(.7071,.7071,0),V(0,0,1));q.applyMatrix4(m);if(s<0){q.scale(-1,1,1);const I=q.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}}
      return q});const o=rigid(g,M.skin,'hand'+k);o.scale.setScalar(1.12);o.visible=false;Hn[k][h]=o}
  // boots, soles, socks
  const Ft={L:{},R:{}};const lcG=(lo)=>{const g=new THREE.Group();for(let i=lo?0:3;i<(lo?3:7);i++){const y=.105+i*.026,z=.056+.012*max(0,2-i)*1.6+(i>3?(i-3)*.0035:0);for(const s of[1,-1]){const c=new THREE.CatmullRomCurve3([V(-s*.03,y-.009,z-.006),V(0,y,z+.007),V(s*.03,y+.009,z-.008)]);g.add(new THREE.Mesh(new THREE.TubeGeometry(c,10,.0032,8),M.lace))}}
    if(!lo)for(const s of[1,-1]){const c=new THREE.CatmullRomCurve3([V(0,.268,.072),V(s*.022,.284,.084),V(s*.046,.266,.082),V(s*.024,.254,.08),V(0,.268,.072)]);g.add(new THREE.Mesh(new THREE.TubeGeometry(c,24,.0032,8),M.lace))}g.traverse(o=>{o.castShadow=true});return g};
  for(const [sd,k] of[[1,'L'],[-1,'R']]){const bend=(n,f,lo,hi,h,m)=>{const g=geo(n+k,()=>{const q=mesh(f,lo,hi,h).clone();q.translate(sd*.092,0,0);return skinBy(q,(x,y,z)=>{const w=sst(.1,.17,y+max(0,-z)*.3);return[['shin'+k,w],['foot'+k,1-w]]})});return add(g,m)};
    const b=bend('boot',bootS,[-.09,0,-.11],[.09,.31,.21],.0045,M.boot),so=rigid(geo('sole',()=>mesh(soleS,[-.09,-.02,-.12],[.09,.05,.21],.004)),M.sole.clone(),'foot'+k,0,-.09,0),la=lcG(true),l2=lcG(false);la.position.y=-.09;bones['foot'+k].add(la);l2.position.set(0,-.45,-.008);bones['shin'+k].add(l2);
    const sk=bend('sock',sockS,[-.08,-.02,-.11],[.08,.31,.2],.0045,M.sock);sk.visible=false;Ft[k]={b,so,la,l2,sk}}
  const loose=()=>{const g=new THREE.Group();const b=new THREE.Mesh(geo('bootS',()=>mesh(bootS,[-.09,0,-.11],[.09,.31,.21],.0045)),M.boot);b.castShadow=b.receiveShadow=true;g.add(b,new THREE.Mesh(geo('sole'),M.sole.clone()),lcG(true),lcG(false));return g};
  // ---- posing
  const qA=new THREE.Quaternion(),mA=new THREE.Matrix4(),mB=new THREE.Matrix4();
  const basis=(m,d,p)=>{const x=d.clone().normalize(),z=p.clone().addScaledVector(x,-p.dot(x));if(z.lengthSq()<1e-8)z.set(x.y,-x.x,0);z.normalize();return m.makeBasis(x,z.clone().cross(x),z)};
  const W={};// root-space rotation and position of every bone
  const fk=(n,q)=>{const p=PAR[n];bones[n].quaternion.copy(q);if(p){W[n]={q:W[p].q.clone().multiply(q),p:bones[n].position.clone().applyQuaternion(W[p].q).add(W[p].p)}}else W[n]={q:q.clone(),p:bones[n].position.clone()}};
  const setW=(n,Q)=>fk(n,W[PAR[n]].q.clone().invert().multiply(Q));
  const lim=(a,b,c,tgt,pole)=>{const A=W[PAR[a]],o=bones[a].position.clone().applyQuaternion(A.q).add(A.p);const r0=V(...REST[b]).sub(V(...REST[a])),r1=V(...REST[c]).sub(V(...REST[b])),l0=r0.length(),l1=r1.length();const d=tgt.clone().sub(o);let L=d.length();const mx=(l0+l1)*.9985;if(L>mx){d.multiplyScalar(mx/L);L=mx}L=max(L,abs(l0-l1)+.02);const u=d.clone().normalize();const pp=pole.clone().addScaledVector(u,-pole.dot(u)).normalize();const ca=clamp((l0*l0+L*L-l1*l1)/(2*l0*L),-1,1),sa=sqrt(1-ca*ca);const mid=o.clone().addScaledVector(u,l0*ca).addScaledVector(pp,l0*sa);const D0=mid.clone().sub(o),D1=o.clone().addScaledVector(u,L).sub(mid);
    const rp=a[0]==='a'?V(0,0,-1):V(0,0,1);const Q=(r,D)=>new THREE.Quaternion().setFromRotationMatrix(basis(mA,D,pp).multiply(basis(mB,r,rp).transpose()));setW(a,Q(r0,D0));setW(b,Q(r1,D1))};
  const eu=(a)=>qA.clone().setFromEuler(new THREE.Euler(a[0],a[1],a[2],'YXZ'));
  function pose(p){
    root.position.set(...p.pos);root.quaternion.copy(eu([p.rot[0],p.yaw+p.rot[1],p.rot[2]]));
    bones.hips.position.set(p.hips[0],REST.hips[1]+p.hips[1],p.hips[2]);fk('hips',eu(p.hipsR));fk('spine',eu(p.spine));fk('chest',eu(p.chest));fk('neck',eu(p.head.map(v=>v*.35)));fk('head',eu(p.head.map(v=>v*.65)));
    for(const [s,k] of[[1,'L'],[-1,'R']]){const f=p['foot'+k];lim('thigh'+k,'shin'+k,'foot'+k,V(f[0],f[1],f[2]),V(s*(.12+(f[5]||0)),0,1).applyQuaternion(eu([0,p.hipsR[1]*.5+f[4]*.6,0])));setW('foot'+k,eu([f[3],f[4],0]));
      const h=p['hand'+k];fk('clav'+k,eu([0,0,s*clamp((h[1]-1.15)*.5,-.05,.35)]));let t=V(h[0],h[1],h[2]);if(p.armSpace==='chest')t=t.sub(V(...REST.chest)).applyQuaternion(W.chest.q).add(W.chest.p);const pl=V(h[3]??s*.5,h[4]??-.5,h[5]??-1);if(p.armSpace==='chest')pl.applyQuaternion(W.chest.q);lim('arm'+k,'fore'+k,'hand'+k,t,pl);
      const r=p['hrot'+k];if(r[3]>0){const Q=W['fore'+k].q.clone().slerp(eu(r).multiply(new THREE.Quaternion().setFromUnitVectors(V(s*.7071,-.7071,0),V(0,1,0))),r[3]);setW('hand'+k,Q)}else fk('hand'+k,new THREE.Quaternion());
      const hs=p['hs'+k];for(const n in Hn[k])Hn[k][n].visible=n===hs;
      const F=Ft[k],bt=p['boot'+k];F.b.visible=F.so.visible=F.la.visible=F.l2.visible=bt;F.sk.visible=!bt;F.so.material.emissiveIntensity=p['glow'+k]*2.2;
      const e=E[k],cl=clamp(p.blink);e.ball.rotation.set(-p.look[1],p.look[0],0);e.lid.rotation.x=mix(-.36-.48*p.wide,.42,cl);e.low.rotation.x=PI+mix(.42+.4*p.wide,.3,cl);e.br.position.y=.212+p.brow[0]*.02+(p.wide>.5?.006:0);e.br.rotation.z=s*p.brow[1]}
    const m=p.mouth;const op=m[0],wd=m[1];inner.scale.set(.011+.02*wd,.002+.026*op,.012);inner.visible=lipR.visible=op>.03;lipR.scale.set(.012+.021*wd,.003+.027*op,.018);lipR.position.z=.004;teeth.visible=op>.25&&m[2]>0;teeth.scale.set((.011+.02*wd)*.74,.0022+.003*op,.005);teeth.position.set(0,.018*op-.001,.0085);inner.position.y=lipR.position.y=-.012*op;teeth.position.y-=.012*op;smile.visible=op<=.03;smile.scale.set(1,m[3]??.4,1);smile.position.y=.004+.017*(m[3]??.4);
    U.soot.value=p.soot;P.hair.visible=hair==='long'&&!p.blast;P.curly.visible=hair==='curly'&&!p.blast;hp.visible=headphones!=null;P.hairB.visible=!!p.blast;glasses.visible=!!p.shades;hp.rotation.z=p.blast?.16:0;root.visible=p.vis!==false}
  return {root,bones,pose,mats:M,parts:P,feet:Ft,hp,face:mo,loose,hands:Hn}}
export const base=()=>({pos:[0,0,0],rot:[0,0,0],yaw:0,hips:[0,-.012,0],hipsR:[0,0,0],spine:[0,0,0],chest:[0,0,0],head:[0,0,0],footL:[.1,.09,0,0,.12],footR:[-.1,.09,0,0,-.12],handL:[.27,.84,.03],handR:[-.27,.84,.03],hrotL:[0,0,0,0],hrotR:[0,0,0,0],hsL:'relax',hsR:'relax',bootL:true,bootR:true,glowL:0,glowR:0,look:[0,0],blink:0,wide:0,brow:[0,0],mouth:[0,.6,0,.35],soot:0});
export const P=(o={},b=base())=>({...b,...o});
export function lerpP(a,b,t){const r={};for(const k in{...a,...b}){const x=a[k],y=b[k];if(typeof x==='number'&&typeof y==='number')r[k]=mix(x,y,t);else if(Array.isArray(x)&&Array.isArray(y))r[k]=y.map((v,i)=>typeof v==='number'?mix(x[i]??v,v,t):v);else r[k]=t<.5?(x??y):(y??x)}return r}
export const eio=t=>{t=clamp(t);return t*t*(3-2*t)},eo=t=>1-(1-clamp(t))**3,ei=t=>clamp(t)**3,back=t=>{t=clamp(t);const c=1.7;return 1+(c+1)*(t-1)**3+c*(t-1)**2};
// keys: [[time,pose,ease?],...]
export function track(keys,t){if(t<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++)if(t<keys[i][0]){const [a,p]=keys[i-1],[b,q,e]=keys[i];return lerpP(p,q,(e||eio)((t-a)/(b-a)))}return keys[keys.length-1][1]}
// running: phase in cycles, returns limb fields
export function run(ph,o={}){const s=o.stride??.34,f=(q)=>{const a=q*2*PI;const z=cos(a)*s,lift=max(0,-sin(a));return[z,.1+lift*.30*(1+.3*0)+.02*(z<0?1:0),(-sin(a)>0?.75*lift:0)-.25*(z>0?z/s:0)+(z<0?.5*(-z/s):0)]};const L=f(ph),R=f(ph+.5),a=ph*2*PI;
  return{hips:[0,-.05+.035*cos(a*2+.6),0],hipsR:[.12,.16*cos(a),0],spine:[.12,-.1*cos(a),0],chest:[.08,-.22*cos(a),0],head:[-.2,.12*cos(a),0],footL:[.07,L[1],L[0]-.04,L[2],0],footR:[-.07,R[1],R[0]-.04,R[2],0],armSpace:'chest',handL:[.21,1.10+.12*-cos(a),.10-.26*cos(a),.35,-.5,-1],handR:[-.21,1.10+.12*cos(a),.10+.26*cos(a),-.35,-.5,-1],hsL:'fist',hsR:'fist'}}
