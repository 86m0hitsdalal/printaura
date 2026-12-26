// PrintAura 3D particle hero (Forge + Ink themes)
const THREE_URL='https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
let THREE,R,scene,cam,grp,pts,mat,canvas,host,io,raf=0,ready=false,visible=true;
let N=7000,T={},curK='cloud',order=['key','plate','case'],idx=0,mixT=9,mixDur=2.4,holdT=0,mode='forge',onStep=null,manualUntil=0;
let rx=.15,ry=0,vx=0,vy=0,drag=false,lx=0,ly=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAL={forge:{c:['#3fd8ff','#eafcff','#8a9cff'],size:2.2,ink:0,swirl:1.2},ink:{c:['#17140f','#3a3128','#b5532f'],size:2,ink:1,swirl:1.4},os:{c:['#ffd6f5','#ffffff','#b9a8ff'],size:2.1,ink:0,swirl:1.1},space:{c:['#ffe2c6','#ffffff','#ffb38a'],size:2.1,ink:0,swirl:1.1}};
const VS=`attribute vec3 aStart;attribute vec3 aEnd;attribute float aRnd;
uniform float uMix,uTime,uSize,uPix,uSwirl;varying float vA;varying vec3 vP;
void main(){float d=aRnd*.35;float e=clamp((uMix-d)/.65,0.,1.);e=e*e*(3.-2.*e);
vec3 p=mix(aStart,aEnd,e);float mid=sin(e*3.14159);
p+=vec3(sin(uTime*1.3+aRnd*40.),cos(uTime*1.1+aRnd*31.),sin(uTime*.9+aRnd*23.))*(mid*uSwirl*16.+.28);
vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
gl_PointSize=uSize*uPix*(160./-mv.z)*(.55+aRnd*.9);vA=.55+.45*sin(uTime*2.2+aRnd*60.);vP=p;}`;
const FS=`uniform vec3 uC1,uC2,uC3;uniform float uInk;varying float vA;varying vec3 vP;
void main(){vec2 c=gl_PointCoord-.5;float r=length(c);if(r>.5)discard;float a=uInk>.5?smoothstep(.5,.3,r):smoothstep(.5,0.,r);
float t=clamp((vP.x+45.)/90.,0.,1.);vec3 col=mix(mix(uC1,uC2,t),uC3,clamp(vP.y/40.+.5,0.,1.)*.6);
gl_FragColor=vec4(col*(uInk>.5?1.:1.25),a*vA*(uInk>.5?.75:1.));}`;

function cloud(r){const a=new Float32Array(N*3);for(let i=0;i<N;i++){const u=Math.random()*2-1,t=Math.random()*6.2832,rad=r*Math.cbrt(Math.random()),s=Math.sqrt(1-u*u);a[i*3]=rad*s*Math.cos(t)*1.4;a[i*3+1]=rad*s*Math.sin(t)*.8;a[i*3+2]=rad*u}return a}

async function init(base){
  THREE=await import(THREE_URL);
  canvas=document.createElement('canvas');canvas.className='fxc';
  try{R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){return false}
  if(!R.getContext())return false;
  R.setPixelRatio(Math.min(devicePixelRatio,2));
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(30,1,1,2000);cam.position.z=170;
  grp=new THREE.Group();scene.add(grp);
  T.cloud=cloud(70);
  const buf=await fetch(base+'fx-pts.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
  const all=new Int16Array(buf);N=all.length/9;
  ['key','plate','case'].forEach((k,j)=>{const a=new Float32Array(N*3);for(let i=0;i<N*3;i++)a[i]=all[j*N*3+i]/100;T[k]=a});
  T.cloud=cloud(70);
  const g=new THREE.BufferGeometry(),rnd=new Float32Array(N);for(let i=0;i<N;i++)rnd[i]=Math.random();
  g.setAttribute('position',new THREE.BufferAttribute(T.cloud.slice(),3));
  g.setAttribute('aStart',new THREE.BufferAttribute(T.cloud.slice(),3));
  g.setAttribute('aEnd',new THREE.BufferAttribute(T.cloud.slice(),3));
  g.setAttribute('aRnd',new THREE.BufferAttribute(rnd,1));
  mat=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,
    uniforms:{uMix:{value:1},uTime:{value:0},uSize:{value:2},uPix:{value:R.getPixelRatio()},uSwirl:{value:1},uC1:{value:new THREE.Color()},uC2:{value:new THREE.Color()},uC3:{value:new THREE.Color()},uInk:{value:0}}});
  pts=new THREE.Points(g,mat);pts.frustumCulled=false;grp.add(pts);
  canvas.addEventListener('pointerdown',e=>{drag=true;loop();lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;vy=(e.clientX-lx)*.012;vx=(e.clientY-ly)*.008;ry+=vy;rx+=vx;lx=e.clientX;ly=e.clientY});
  const up=()=>drag=false;canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  io=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)loop()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)loop()});
  ready=true;return true;
}
function setMode(m){
  mode=m;const p=PAL[m];mat.uniforms.uC1.value.set(p.c[0]);mat.uniforms.uC2.value.set(p.c[1]);mat.uniforms.uC3.value.set(p.c[2]);
  mat.uniforms.uSize.value=p.size;mat.uniforms.uInk.value=p.ink;mat.blending=p.ink?THREE.NormalBlending:THREE.AdditiveBlending;mat.needsUpdate=true;
}
function morph(k,swirl,dur){
  const g=pts.geometry;g.attributes.aStart.array.set(T[curK]);g.attributes.aEnd.array.set(T[k]);
  g.attributes.aStart.needsUpdate=g.attributes.aEnd.needsUpdate=true;curK=k;
  mat.uniforms.uSwirl.value=swirl;mixDur=dur;mixT=0;mat.uniforms.uMix.value=0;
}
function next(i){
  idx=(i+order.length)%order.length;
  if(reduce){morph(order[idx],0,.01)}else{morph(order[idx],PAL[mode].swirl,mode==='ink'?3:2.6)}
  holdT=0;onStep&&onStep(idx);
}
function size(){
  if(!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  R.setSize(w,h,false);cam.aspect=w/h;cam.position.z=Math.max(165,64/(Math.tan(Math.PI/12)*(w/h)));cam.updateProjectionMatrix();
}
let last=0,tt=0;
function loop(){
  if(raf||!ready)return;
  raf=requestAnimationFrame(function f(now){
    raf=0;if(!host||!host.isConnected||!visible||document.hidden){last=0;return}
    const dt=last?Math.min((now-last)/1000,.05):.016;last=now;tt+=dt;
    mat.uniforms.uTime.value=reduce?0:tt;
    if(mixT<mixDur){mixT+=dt;mat.uniforms.uMix.value=Math.min(1,mixT/mixDur)}
    else if(!reduce){holdT+=dt;if(holdT>(mode==='ink'?4.2:3.4)&&performance.now()>manualUntil)next(idx+1)}
    if(!drag){vy*=.93;vx*=.9;ry+=vy+(reduce?0:dt*.35);rx+=vx;rx+=(.15-rx)*dt*1.5}
    grp.rotation.set(rx,ry,0);grp.position.y=reduce?0:Math.sin(tt*1.2)*1.2;
    R.render(scene,cam);
    if(reduce&&mixT>=mixDur&&!drag){return}
    loop();
  });
}
// public: attach into a container (call after every re-render)
export async function attach(el,m,base,cb){
  if(attach.fail)throw new Error('nogl');
  if(!ready){if(attach.busy)return attach.busy.then(()=>attach(el,m,base,cb));attach.busy=init(base);const ok=await attach.busy;attach.busy=null;if(!ok){attach.fail=true;}}
  if(attach.fail)throw new Error('nogl');
  onStep=cb;
  if(m!==mode||!attach.started){setMode(m);attach.started=true;morph('cloud',0,.01);setTimeout(()=>next(0),150)}
  if(canvas.parentNode!==el){el.appendChild(canvas)}
  host=el;io.disconnect();io.observe(el);size();
  if(!attach.ro){attach.ro=new ResizeObserver(()=>size());}
  attach.ro.disconnect();attach.ro.observe(el);
  onStep&&onStep(idx);loop();
}
export function go(i){if(!ready)return;manualUntil=performance.now()+6000;next(i)}
