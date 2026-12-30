import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function makeStage(canvas,W=canvas.width,H=canvas.height){
  const r=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(W,H,false);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,W/H,.03,900);
  const sun=new THREE.DirectionalLight(0xfff0d8,3.0);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.012;sun.shadow.radius=5;scene.add(sun,sun.target);
  const hemi=new THREE.HemisphereLight(0x9fdcff,0x8a6a48,.7);scene.add(hemi);const rim=new THREE.DirectionalLight(0xbfe4ff,1.1);scene.add(rim,rim.target);
  const comp=new EffectComposer(r,new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4}));comp.addPass(new RenderPass(scene,cam));
  const ao=new GTAOPass(scene,cam,W,H);ao.updateGtaoMaterial({radius:.16,distanceExponent:1.4,thickness:1.2,scale:1.15,samples:16});ao.blendIntensity=.85;const ov=ao.overrideVisibility.bind(ao);ao.overrideVisibility=()=>{ov();scene.traverse(o=>{if(o.userData.noAO){ao._visibilityCache.has(o)||ao._visibilityCache.set(o,o.visible);o.visible=false}})};comp.addPass(ao);
  comp.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec4 c=texture2D(tDiffuse,u);if(!(c.r+c.g+c.b<1e5))c=vec4(.5,.4,.3,1.);gl_FragColor=min(max(c,0.),vec4(40.));}'}));const bloom=new UnrealBloomPass(new THREE.Vector2(W/2,H/2),.22,.5,.95);comp.addPass(bloom);comp.addPass(new OutputPass());
  const pm=new THREE.PMREMGenerator(r);
  const env=(top,mid,gr)=>{const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:new THREE.Color(top)},b:{value:new THREE.Color(mid)},c:{value:new THREE.Color(gr)}},vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;uniform vec3 a,b,c;void main(){vec3 k=v.y>0.?mix(b,a,pow(v.y,.6)):mix(b,c,pow(min(-v.y*4.,1.),.6));k+=vec3(6.,5.4,4.4)*pow(max(dot(v,normalize(vec3(.5,.7,.5))),0.),120.);gl_FragColor=vec4(k,1.);}'})));const t=pm.fromScene(s,.02).texture;return t};
  const aim=(p,d,sz)=>{sun.target.position.copy(p);sun.position.copy(p).addScaledVector(d.clone().normalize(),30);const c=sun.shadow.camera;c.left=c.bottom=-sz;c.right=c.top=sz;c.near=1;c.far=70;c.updateProjectionMatrix();rim.target.position.copy(p);rim.position.copy(p).add(new THREE.Vector3(-d.x*8,5,-d.z*8-3))};
  return{r,scene,cam,sun,hemi,rim,comp,ao,bloom,env,aim,render:()=>comp.render()}}
