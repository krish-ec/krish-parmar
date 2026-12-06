/* ABOUT — the Earth.
   Real NASA imagery (Blue Marble day, Black Marble night, elevation relief, ocean mask, cloud composite)
   lit by a physically-motivated shader: bump-mapped terrain, ocean sun-glint, cloud shadows, city lights on the
   night side, twilight scattering and a Rayleigh-style atmosphere, in linear light with filmic tone mapping. */
(function(){
window.initEarth=function(root,reduce){
const $$=s=>[...root.querySelectorAll(s)];
const TX=window.EARTH_TX;if(!TX)return;

/* Spin direction. 1 = reversed (scrolling DOWN now turns the surface leftwards, scrolling UP turns it back —
   the old version spun one way no matter which way you scrolled). Set to -1 to flip it the other way. */
const FLOW=1;

const cv=root.querySelector('#ea-gl');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'});
R.setClearColor(0x05061a,1);
R.setPixelRatio(Math.min(devicePixelRatio,1.75));
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(40,1,.1,400);C.position.z=6;

/* ---------- textures (fade the canvas in once they have all decoded) ---------- */
let pending=0;
const done=()=>{if(--pending===0)cv.classList.add('on')};
const aniso=Math.min(R.capabilities.getMaxAnisotropy(),8);
const tex=(k,repeat)=>{pending++;const t=new THREE.TextureLoader().load(TX[k],done,undefined,done);
  t.anisotropy=aniso;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
  if(repeat)t.wrapS=THREE.RepeatWrapping;return t};
const dayT=tex('day'),nightT=tex('night'),topoT=tex('topo',1),waterT=tex('water'),cloudT=tex('cloud',1);

const sun=new THREE.Vector3(1,.35,.6).normalize();

/* ---------- shared GLSL ---------- */
const VS=`varying vec2 vUv;varying vec3 vN,vW,vAx;
void main(){vUv=uv;mat3 m=mat3(modelMatrix);vN=normalize(m*normal);vAx=normalize(m*vec3(0.,1.,0.));
vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LIB=`
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 aces(vec3 x){x*=.9;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 outc(vec3 c){return pow(aces(c),vec3(1./2.2));}
`;

/* ---------- planet surface ---------- */
const earth=new THREE.Mesh(new THREE.SphereGeometry(1.5,128,128),new THREE.ShaderMaterial({
  uniforms:{dayM:{value:dayT},nightM:{value:nightT},topoM:{value:topoT},waterM:{value:waterT},cloudM:{value:cloudT},sun:{value:sun},cloudU:{value:0}},
  vertexShader:VS,
  fragmentShader:LIB+`
uniform sampler2D dayM,nightM,topoM,waterM,cloudM;uniform vec3 sun;uniform float cloudU;
varying vec2 vUv;varying vec3 vN,vW,vAx;
void main(){
  vec3 N0=normalize(vN),V=normalize(cameraPosition-vW);
  vec3 T=normalize(cross(vAx,N0)),B=cross(N0,T);              /* east / north on the surface */
  /* terrain relief from the elevation map */
  vec2 e=vec2(1./2048.,1./1024.);
  float hE=texture2D(topoM,vUv+vec2(e.x,0.)).r-texture2D(topoM,vUv-vec2(e.x,0.)).r;
  float hN=texture2D(topoM,vUv+vec2(0.,e.y)).r-texture2D(topoM,vUv-vec2(0.,e.y)).r;
  vec3 N=normalize(N0-1.5*(hE*T+hN*B));
  float ndg=dot(N0,sun),nd=dot(N,sun);
  float water=texture2D(waterM,vUv).r;
  vec3 alb=lin(texture2D(dayM,vUv).rgb);
  /* deepen & enrich the oceans a touch, keep land natural */
  alb=mix(alb,alb*vec3(.8,1.1,1.45)+vec3(0.,.004,.012),water*.6);
  /* cloud shadows: sample the cloud deck displaced away from the sun */
  vec2 sh=vec2(dot(sun,T),dot(sun,B));
  float cs=texture2D(cloudM,vec2(vUv.x-cloudU,vUv.y)+sh*vec2(.0035,.007)/max(ndg,.3)).r;
  float shadow=1.-.5*smoothstep(.25,.95,cs);
  float lit=smoothstep(-.06,.2,ndg);
  float dif=max(nd,0.);
  vec3 sunC=vec3(1.,.96,.9)*1.9;
  /* warm light near the terminator (long path through the air) */
  vec3 tint=mix(vec3(1.,.62,.4),vec3(1.),smoothstep(.0,.2,ndg));
  vec3 col=alb*sunC*tint*dif*shadow;
  /* ocean: sun glint + sky reflection at grazing angles */
  vec3 H=normalize(sun+V);float nh=max(dot(N0,H),0.);
  float fres=.02+.98*pow(1.-max(dot(N0,V),0.),5.);
  float glint=(pow(nh,520.)*1.6+pow(nh,70.)*.05)*water*lit;
  col+=vec3(1.,.93,.82)*glint*shadow*(1.-.6*cs);
  col+=vec3(.18,.38,.8)*fres*water*(.06+.9*lit)*.75;
  /* snow & ice catch more light */
  float snow=smoothstep(.72,.95,dot(texture2D(dayM,vUv).rgb,vec3(.333)));
  col+=alb*snow*dif*.25;
  /* ambient: blue skylight + earthshine */
  col+=alb*vec3(.03,.05,.1)*(.35+.65*lit);
  /* night side: NASA Black Marble city lights, dimmed under cloud */
  vec3 city=lin(texture2D(nightM,vUv).rgb)*vec3(2.6,1.9,1.1);
  float nightMix=smoothstep(.08,-.2,ndg);
  col+=city*nightMix*(1.-.75*smoothstep(.3,.9,cs))*1.5;
  col+=vec3(.004,.008,.02)*(1.-lit);
  /* limb haze: thin atmosphere seen at a slant */
  float fr=1.-max(dot(N0,V),0.);
  float haze=pow(fr,2.6);
  vec3 sky=mix(vec3(.10,.28,.85),vec3(.55,.75,1.),pow(fr,3.));
  float skyLit=.12+1.25*smoothstep(-.25,.45,ndg);
  col+=sky*haze*skyLit*1.1;
  /* sunset ring along the terminator */
  float tw=smoothstep(-.18,.02,ndg)*smoothstep(.34,.04,ndg);
  col+=vec3(1.,.4,.16)*tw*(.02+.45*haze)*.55;
  gl_FragColor=vec4(outc(col),1.);
}`}));

/* ---------- cloud deck ---------- */
const clouds=new THREE.Mesh(new THREE.SphereGeometry(1.5*1.012,96,96),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{cM:{value:cloudT},sun:{value:sun}},vertexShader:VS,
  fragmentShader:LIB+`
uniform sampler2D cM;uniform vec3 sun;varying vec2 vUv;varying vec3 vN,vW,vAx;
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vW);
  vec3 T=normalize(cross(vAx,N)),B=cross(N,T);
  float a=texture2D(cM,vUv).r;
  /* fake relief: clouds are brighter on the side facing the sun, darker in their lee */
  vec2 s2=vec2(dot(sun,T),dot(sun,B))*.0022;
  float lee=texture2D(cM,vUv+s2).r;
  float rel=clamp(1.+(a-lee)*1.6,.55,1.25);
  float nd=dot(N,sun);
  float lit=smoothstep(-.05,.3,nd);
  vec3 tint=mix(vec3(1.,.45,.22),vec3(1.),smoothstep(0.,.4,nd));
  vec3 col=vec3(.93,.96,1.)*(max(nd,0.)*1.85*rel)*tint+vec3(.012,.02,.045)*(.5+.5*lit);
  float fr=1.-max(dot(N,V),0.);
  col+=vec3(.2,.4,.9)*pow(fr,3.)*.25*lit;
  gl_FragColor=vec4(outc(col),pow(a,1.15)*.92);
}`}));

/* ---------- atmosphere shell ---------- */
const atm=new THREE.Mesh(new THREE.SphereGeometry(1.5*1.13,96,96),new THREE.ShaderMaterial({
  transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,
  uniforms:{sun:{value:sun}},vertexShader:VS,
  fragmentShader:LIB+`
uniform vec3 sun;varying vec2 vUv;varying vec3 vN,vW,vAx;
void main(){
  vec3 n=normalize(vN),v=normalize(cameraPosition-vW);
  float c=-dot(n,v);                                   /* 0 at the shell's rim, ~.45 at the planet's limb */
  float t=clamp(c/.46,0.,1.);
  float g=pow(t,3.2);
  vec3 limb=normalize(n-v*dot(n,v));                   /* direction of the limb point */
  float d=dot(limb,sun);
  float lit=smoothstep(-.35,.45,d);
  vec3 blue=mix(vec3(.10,.30,1.),vec3(.45,.75,1.),pow(t,1.5));
  float tw=smoothstep(-.3,.05,d)*smoothstep(.45,.0,d);
  vec3 col=blue*lit+vec3(1.,.42,.16)*tw*.85;
  col*=g*1.5;
  gl_FragColor=vec4(col,clamp(g*lit*1.2+tw*g*.6,0.,1.));
}`}));

const planet=new THREE.Group(),tilt=new THREE.Group();
planet.add(earth,clouds);tilt.add(planet,atm);tilt.rotation.z=-.41;S.add(tilt);

/* ---------- Moon: NASA-style colour + elevation maps (js/moon.js). Falls back to the procedural moon below. ---------- */
const MOONR=.2725;                                      /* real Moon / Earth radius ratio, times the Earth's 1.5 */
let moonLive=null;
if(window.MOON_TX&&window.createMoon){
  const mtex=k=>{pending++;const t=new THREE.TextureLoader().load(window.MOON_TX[k],done,undefined,done);
    t.anisotropy=aniso;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;return t};
  moonLive=window.createMoon(THREE,sun,mtex);
}
/* procedural fallback (only used if moon.js / moon-textures.js are missing) */
const fallbackMoon=()=>new THREE.Mesh(new THREE.SphereGeometry(.2725,64,64),new THREE.ShaderMaterial({
  uniforms:{sun:{value:sun}},
  vertexShader:`varying vec3 vN,vP;void main(){vN=normalize(mat3(modelMatrix)*normal);vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:LIB+`
uniform vec3 sun;varying vec3 vN,vP;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}
vec2 crat(vec3 p,float sc){vec3 q=p*sc,id=floor(q);float bright=0.,dark=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
  vec3 o=vec3(float(x),float(y),float(z)),c=id+o;
  vec3 r=vec3(h3(c),h3(c+7.1),h3(c+13.7));
  float rad=.22+.28*r.x;float d=length(q-(c+r))/rad;
  if(r.z>.45){dark+=smoothstep(1.,.6,d)*.5;bright+=smoothstep(.75,1.0,d)*smoothstep(1.4,1.0,d)*.8;}}
 return vec2(bright,dark);}
void main(){
  vec3 p=normalize(vP)*1.;
  float mare=smoothstep(.5,.62,fbm(p*1.7+3.));
  float base=.62+.18*fbm(p*7.)-.3*mare;
  vec2 c1=crat(p,5.),c2=crat(p,13.);
  float a=base+(c1.x+c2.x*.7)*.18-(c1.y+c2.y)*.12;
  vec3 N=normalize(vN);float nd=dot(N,sun);
  vec3 col=lin(vec3(a*.86,a*.84,a*.8))*max(nd,0.)*2.1+vec3(.004,.005,.01);
  gl_FragColor=vec4(outc(col),1.);
}`}));
const moon=moonLive?moonLive.mesh:fallbackMoon();
S.add(moon);
if(moonLive&&window.MOON_SRC==='nasa'){const c=root.querySelector('.ea-credit');
  if(c)c.insertAdjacentHTML('beforeend',' · Moon: NASA/GSFC/ASU LRO Camera &amp; LOLA · <a href="https://svs.gsfc.nasa.gov/4720/" target="_blank" rel="noopener">NASA SVS CGI Moon Kit</a>')}


/* ---------- stars + a faint Milky Way ---------- */
const N=3200,pa=new Float32Array(N*3),pc=new Float32Array(N*3),ps=new Float32Array(N),pph=new Float32Array(N);
for(let i=0;i<N;i++){
  const r=120,a=Math.random()*6.283,b=Math.acos(2*Math.random()-1);
  pa.set([r*Math.sin(b)*Math.cos(a),r*Math.sin(b)*Math.sin(a),r*Math.cos(b)],i*3);
  const k=Math.pow(Math.random(),3),w=Math.random();               /* few bright stars, many faint */
  const col=w<.25?[.7,.8,1]:w>.8?[1,.85,.7]:[1,1,1];
  const br=.35+.65*k;pc.set([col[0]*br,col[1]*br,col[2]*br],i*3);
  ps[i]=1+k*2.6;pph[i]=Math.random()*6.283;
}
const pg=new THREE.BufferGeometry();
pg.setAttribute('position',new THREE.BufferAttribute(pa,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));
pg.setAttribute('size',new THREE.BufferAttribute(ps,1));pg.setAttribute('ph',new THREE.BufferAttribute(pph,1));
const starU={t:{value:0},dpr:{value:R.getPixelRatio()}};
const stars=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:starU,
  vertexShader:`attribute float size,ph;attribute vec3 color;uniform float t,dpr;varying vec3 c;
   void main(){c=color*(.82+.18*sin(t*1.3+ph*3.));gl_PointSize=size*dpr;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 c;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(c*a,a);}`}));
S.add(stars);
const mw=new THREE.Mesh(new THREE.SphereGeometry(150,48,48),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;
   float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
   void main(){vec3 nb=normalize(vec3(.35,.8,-.45));float b=dot(d,nb);
    float band=exp(-b*b*14.);float f=n(d*4.)*.55+n(d*9.)*.3+n(d*20.)*.15;
    float dust=smoothstep(.45,.75,n(d*6.+9.));
    float v=band*f*(1.-.55*dust);vec3 c=mix(vec3(.18,.2,.38),vec3(.5,.38,.34),smoothstep(.3,.8,f))*v*.55;
    gl_FragColor=vec4(c,v*.5);}`}));
S.add(mw);

/* ---------- where I am ---------- */
const ll=(la,lo,r)=>{const ph=(.5+lo/360)*Math.PI*2,th=(90-la)*Math.PI/180;return new THREE.Vector3(-r*Math.cos(ph)*Math.sin(th),r*Math.cos(th),r*Math.sin(ph)*Math.sin(th))};
const pp=ll(22.3,73.2,1.5),pin=new THREE.Group();pin.position.copy(pp);
pin.add(new THREE.Mesh(new THREE.SphereGeometry(.026,16,16),new THREE.MeshBasicMaterial({color:0xffb59e})));
const ring=new THREE.Mesh(new THREE.RingGeometry(.05,.062,40),new THREE.MeshBasicMaterial({color:0xffb59e,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
pin.add(ring);planet.add(pin);ring.lookAt(pp.clone().multiplyScalar(2));

/* ---------- layout, input, loop ---------- */
const sides=$$('.ea-s'),X={l:-2.05,r:2.05,c:0},m={x:0,y:0,tx:0,ty:0};
let sx=2.05,sy=0,ss=1,spin=0,lastY=scrollY,sv=0,vis=true;
new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(root);
addEventListener('pointermove',e=>{m.tx=e.clientX/innerWidth*2-1;m.ty=e.clientY/innerHeight*2-1});
function size(){R.setSize(innerWidth,innerHeight,false);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()}size();addEventListener('resize',size);
const clk=new THREE.Clock(),INDIA=3.45,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=t=>t*t*(3-2*t);
let cloudU=0,lastT=0,moonK=0;
const moonSec=sides.find(s=>s.classList.contains('ea-moon')),moonBase=moonLive?MOONR:1,TAN=Math.tan(20*Math.PI/180)*6;
/* adaptive resolution: if frames start dropping, trade a little sharpness for smoothness (never the other way round mid-scroll) */
let ema=.0167,nF=0,pr=R.getPixelRatio();const _toE=new THREE.Vector3(),_toC=new THREE.Vector3(),_fd=new THREE.Vector3();
let rawLast=performance.now();
function frame(){
  const nowMs=performance.now(),raw=Math.min(.1,(nowMs-rawLast)/1000);rawLast=nowMs;
  if(!vis){lastY=scrollY;return}
  ema+=(raw-ema)*.06;if(++nF%45===0&&ema>.0215&&pr>1){pr=Math.max(1,pr-.25);R.setPixelRatio(pr);starU.dpr.value=pr;size()}
  const t=clk.getElapsedTime(),dt=Math.min(.05,t-lastT);lastT=t;
  const mob=innerWidth<800,mid=innerHeight/2;
  m.x+=(m.tx-m.x)*.05;m.y+=(m.ty-m.y)*.05;
  let cur=sides[0],best=1e9;
  sides.forEach(s=>{const b=s.getBoundingClientRect(),d=Math.abs((b.top+b.bottom)/2-mid);if(d<best){best=d;cur=s}});
  const side=cur.dataset.side,hero=cur===sides[0];   /* chapters: Earth sits opposite the text so it stays readable */
  const tx=mob?0:(hero||cur.classList.contains('ea-craft')?X[side]:-X[side]),ty=mob?1.4:(side==='c'?0:-.1),ts=(mob?.54:1)*(side==='c'?1.18:1)*(hero?1.03:1);
  /* the Moon chapter: the camera turns to the Moon; the Earth steps back to a small blue marble in the corner */
  moonK+=((cur===moonSec?1:0)-moonK)*.04;const mk=sm(clamp(moonK,0,1)),hw=TAN*C.aspect;
  const tx2=tx+((mob?.78:hw*.72)-tx)*mk,ty2=ty+((mob?1.57:TAN*.72)-ty)*mk,ts2=ts+((mob?.18:.26)-ts)*mk;
  sx+=(tx2-sx)*.05;sy+=(ty2-sy)*.05;ss+=(ts2-ss)*.05;

  /* scroll: position drives the turn, speed adds a gentle, damped, direction-aware swirl */
  const rb=root.getBoundingClientRect(),prog=clamp(-rb.top/Math.max(1,rb.height-innerHeight),0,1);
  const dy=scrollY-lastY;lastY=scrollY;
  sv+=(clamp(dy*.0005,-.02,.02)-sv)*.08;
  if(!reduce)spin+=sv;
  planet.rotation.y=INDIA-FLOW*(prog*Math.PI*1.2+(reduce?0:t*.03+spin));
  cloudU=reduce?0:cloudU+dt*.002;                                         /* the cloud deck drifts slowly against the ground */
  earth.material.uniforms.cloudU.value=cloudU;clouds.rotation.y=cloudU*Math.PI*2;

  /* rise into view with the section as it arrives, lift away as it leaves */
  const enter=clamp(rb.top/innerHeight,0,1),leave=clamp((innerHeight-rb.bottom)/innerHeight,0,1);
  tilt.rotation.x=m.y*.2+.2;tilt.rotation.y=m.x*.2;
  tilt.position.set(sx,sy-sm(enter)*2.8+sm(leave)*2.8,0);
  tilt.scale.setScalar(ss*(1-.25*sm(enter)));

  const a=.6+prog*2.2;sun.set(Math.cos(a),.35,Math.sin(a)).normalize();
  const k=reduce?.3:(t*.8)%1;ring.scale.setScalar(1+k*2.4);ring.material.opacity=.9*(1-k);
  /* Moon: orbits the Earth; in its own chapter it swings out front and fills the frame. Tidally locked, so the near side
     always faces the Earth (or, up close, the viewer). */
  const ma=t*.22,ox=Math.cos(ma)*3.5+tilt.position.x,oy=Math.sin(ma*.7)*.6+tilt.position.y,oz=Math.sin(ma)*3.5;
  const mr=mob?Math.min(hw*.78,.85):Math.min(hw*.46,1.75),mfx=mob?0:hw*.5,mfy=mob?.8:-.25;
  moon.position.set(ox+(mfx-ox)*mk,oy+(mfy-oy)*mk,oz*(1-mk));
  moon.scale.setScalar(moonBase*(1+(mr/MOONR-1)*mk));
  const toE=_toE.subVectors(tilt.position,moon.position).normalize(),toC=_toC.subVectors(C.position,moon.position).normalize();
  const fd=_fd.copy(toE).lerp(toC,mk).normalize();
  moon.rotation.set(reduce?0:.05*Math.sin(t*.35),Math.atan2(-fd.z,fd.x)+(reduce?0:m.x*.1),0);   /* gentle libration + pointer drift */
  if(moonLive)moonLive.earthDir.copy(toE);
  starU.t.value=t;stars.rotation.y=t*.004+prog*.5;stars.rotation.x=m.y*.03;mw.rotation.y=prog*.15;
  C.position.x=m.x*.3;C.position.y=-m.y*.2;C.lookAt(0,0,0);
  R.render(S,C);
}
/* ride GSAP's ticker (it also drives Lenis, registered earlier) so the canvas reads the SAME scroll position the page just moved to */
if(window.gsap)gsap.ticker.add(frame);else(function l(){requestAnimationFrame(l);frame()})();
};
})();
