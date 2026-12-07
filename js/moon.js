/* ABOUT — the Moon.
   An equirectangular colour map + elevation map (see js/moon-textures.js; pack NASA LROC/LOLA with
   tools/make_moon_textures.py) lit by a lunar shader: bump-mapped relief, Lommel-Seeliger-style reflectance
   (the real Moon is nearly flat-lit, with no limb darkening), a hard airless terminator and faint earthshine
   on the night side. Shaders are exposed on window so they can be tested without three.js. */
(function(){
const LIB=`
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
vec3 aces(vec3 x){x*=.9;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 outc(vec3 c){return pow(aces(c),vec3(1./2.2));}
`;
const VS=`varying vec2 vUv;varying vec3 vN,vW,vAx;
void main(){vUv=uv;mat3 m=mat3(modelMatrix);vN=normalize(m*normal);vAx=normalize(m*vec3(0.,1.,0.));
vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=LIB+`
uniform sampler2D colM,hgtM;uniform vec3 sun,earthDir;uniform vec2 texel;uniform float bump;
varying vec2 vUv;varying vec3 vN,vW,vAx;
void main(){
  vec3 N0=normalize(vN),V=normalize(cameraPosition-vW);
  vec3 T=normalize(cross(vAx,N0)),B=cross(N0,T);                /* east / north on the surface */
  float ay=dot(N0,vAx);float sinT=max(sqrt(max(1.-ay*ay,0.)),.12);   /* texels bunch up toward the poles */
  float hE=(texture2D(hgtM,vUv+vec2(texel.x,0.)).r-texture2D(hgtM,vUv-vec2(texel.x,0.)).r)/sinT;
  float hN=texture2D(hgtM,vUv+vec2(0.,texel.y)).r-texture2D(hgtM,vUv-vec2(0.,texel.y)).r;
  vec3 N=normalize(N0-bump*(hE*T+hN*B));
  float ndg=dot(N0,sun);
  float nd=max(dot(N,sun),0.);
  float nv=max(dot(N0,V),.08);
  float lit=smoothstep(-.03,.07,ndg);
  float ls=2.*nd/(nd+nv);                                      /* Lommel-Seeliger: keeps the disc flat, brightens the limb */
  float dif=mix(nd,ls,.55)*lit;
  vec3 alb=lin(texture2D(colM,vUv).rgb);
  vec3 col=alb*vec3(1.,.97,.92)*2.05*dif;
  /* earthshine: a whisper of blue light bounced off the Earth onto the dark side */
  float es=max(dot(N,earthDir),0.)*(1.-lit);
  col+=alb*vec3(.45,.6,1.)*es*.06+alb*vec3(.5,.55,.7)*.004;
  gl_FragColor=vec4(outc(col),1.);
}`;
window.MOON_SHADERS={VS:VS,FS:FS};

/* loadTex(key) -> THREE.Texture (provided by earth.js so loading shares its fade-in counter) */
window.createMoon=function(THREE,sun,loadTex){
  const colT=loadTex('color'),hgtT=loadTex('height');
  const earthDir=new THREE.Vector3(1,0,0);
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,128,96),new THREE.ShaderMaterial({
    uniforms:{colM:{value:colT},hgtM:{value:hgtT},sun:{value:sun},earthDir:{value:earthDir},texel:{value:new THREE.Vector2(1/4096,1/2048)},bump:{value:2.6}},
    vertexShader:VS,fragmentShader:FS}));
  return {mesh:mesh,earthDir:earthDir};
};
})();
