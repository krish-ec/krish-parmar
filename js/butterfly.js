/* Realistic procedural 3D butterfly (Three.js r128): translucent veined wings that bend while flapping,
   furry body, antennae, legs, glide/flutter flight, banking, pollen motes. The page's star. */
(function(){
  if(!window.THREE)return;
  var cv=document.getElementById('bf'),RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var R;try{R=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true})}catch(e){cv.remove();return}
  R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputEncoding=THREE.sRGBEncoding;
  var S=new THREE.Scene(),C=new THREE.PerspectiveCamera(40,1,.1,100);C.position.z=10;
  S.add(new THREE.AmbientLight(0xcfe8d8,.55));
  var key=new THREE.DirectionalLight(0xfff1d6,.75);key.position.set(3,5,6);S.add(key);
  var rim=new THREE.DirectionalLight(0x8fe0c8,.8);rim.position.set(-4,2,-5);S.add(rim);

  var PAPER=window.BF_THEME==='monarch';
  var TH=PAPER?{f:['#ffe2a0','#ffbb4d','#f58a1f','#d9600f'],h:['#ffd98a','#ffab3d','#ee7314','#c9500c'],v:'rgba(24,12,4,',m:'22,10,4',o:'rgba(20,10,4,.95)',e:0xffa04a,hue:.08}
   :{f:['#fff6d2','#f0f7c4','#cdebb4','#a8dcc2'],h:['#f6f4bc','#c3ec8e','#86d79a','#4fbba6'],v:'rgba(34,48,30,',m:'14,26,18',o:'rgba(16,28,18,.9)',e:0x9fd88a,hue:.3};
  /* ---- wing textures ---- */
  var SZ=512;
  function rnd(a,b){return a+Math.random()*(b-a)}
  function wingTex(kind){
    var c=document.createElement('canvas');c.width=c.height=SZ;var g=c.getContext('2d'),fore=kind=='f';
    var O=fore?[12,330]:[12,60],Rr=fore?480:470;
    function outline(){g.beginPath();
      if(fore){g.moveTo(12,330);g.bezierCurveTo(40,170,200,40,470,30);g.bezierCurveTo(505,36,506,64,482,92);g.bezierCurveTo(440,170,360,250,250,312);g.bezierCurveTo(160,352,60,362,12,330)}
      else{g.moveTo(12,60);g.bezierCurveTo(90,38,220,66,300,150);g.bezierCurveTo(362,214,402,300,420,392);g.lineTo(446,486);g.bezierCurveTo(404,474,364,444,332,402);g.bezierCurveTo(282,434,182,444,110,382);g.bezierCurveTo(50,330,20,200,12,60)}
      g.closePath()}
    outline();
    var gr=g.createRadialGradient(O[0],O[1],6,O[0],O[1],Rr);
    var st=fore?TH.f:TH.h;if(fore){gr.addColorStop(0,st[0]);gr.addColorStop(.3,st[1]);gr.addColorStop(.65,st[2]);gr.addColorStop(1,st[3])}
    else{gr.addColorStop(0,st[0]);gr.addColorStop(.3,st[1]);gr.addColorStop(.7,st[2]);gr.addColorStop(1,st[3])}
    g.globalAlpha=.94;g.fillStyle=gr;g.fill();g.globalAlpha=1;
    g.save();g.clip();
    /* iridescent sheen */
    var ir=g.createLinearGradient(0,0,SZ,SZ);ir.addColorStop(0,'rgba(255,205,235,.20)');ir.addColorStop(.5,'rgba(160,235,255,.16)');ir.addColorStop(1,'rgba(255,240,170,.18)');
    g.fillStyle=ir;g.fillRect(0,0,SZ,SZ);
    /* warm glow at the base */
    var bg=g.createRadialGradient(O[0],O[1],0,O[0],O[1],150);bg.addColorStop(0,'rgba(255,225,150,.55)');bg.addColorStop(1,'rgba(255,225,150,0)');g.fillStyle=bg;g.fillRect(0,0,SZ,SZ);
    /* scale shimmer */
    for(var i=0;i<1400;i++){g.fillStyle='rgba(255,255,240,'+rnd(.03,.1)+')';g.fillRect(rnd(0,SZ),rnd(0,SZ),rnd(1,2.5),rnd(2,5))}
    /* veins: main + fine secondary */
    g.lineCap='round';var n=fore?11:9;
    function vein(t,wd,al){var ang=fore?-1.35+t*1.5:-.2+t*1.7,L=fore?1.05:.95;
      var ex=O[0]+Math.cos(ang)*Rr*L,ey=O[1]+(fore?-1:1)*Math.sin(ang)*Rr*L;
      g.strokeStyle=TH.v+al+')';g.lineWidth=wd;g.beginPath();g.moveTo(O[0],O[1]);
      g.quadraticCurveTo(O[0]+(ex-O[0])*.55,O[1]+(ey-O[1])*.5-(fore?22:-10),ex,ey);g.stroke()}
    for(var k=0;k<n;k++){vein(k/(n-1),2.6,.78);if(k<n-1)vein((k+.5)/(n-1),1.1,.38)}
    g.strokeStyle=TH.v+'.28)';g.lineWidth=1.1;
    for(var r=110;r<Rr;r+=48){g.beginPath();g.arc(O[0],O[1],r,fore?-1.45:-.1,fore?.2:1.6);g.stroke()}
    /* soft dark border */
    var m=g.createRadialGradient(O[0],O[1],Rr*.66,O[0],O[1],Rr*1.05);
    m.addColorStop(0,'rgba('+TH.m+',0)');m.addColorStop(.6,'rgba('+TH.m+',.5)');m.addColorStop(1,'rgba('+TH.m+',.94)');
    g.fillStyle=m;g.fillRect(0,0,SZ,SZ);
    /* pearl spots with glow: big inner row, small outer row */
    g.shadowColor='rgba(255,255,220,.9)';g.shadowBlur=7;g.fillStyle='rgba(252,255,228,.95)';
    var cnt=fore?13:11;
    for(var q=0;q<cnt;q++){var a=fore?-1.25+q*.115:.05+q*.14,ca=Math.cos(a),sa=fore?-Math.sin(a):Math.sin(a);
      g.beginPath();g.ellipse(O[0]+ca*Rr*.88,O[1]+sa*Rr*.88,7,3.6,Math.atan2(sa,ca),0,6.3);g.fill();
      g.beginPath();g.arc(O[0]+ca*Rr*.97,O[1]+sa*Rr*.97,2.6,0,6.3);g.fill()}
    g.shadowBlur=0;g.restore();
    outline();g.lineJoin='round';g.lineWidth=4.5;g.strokeStyle=TH.o;g.stroke();
    var tx=new THREE.CanvasTexture(c);tx.anisotropy=8;tx.encoding=THREE.sRGBEncoding;return{tex:tx,o:O}}
  function wingMesh(kind,mirror){
    var w=wingTex(kind),geo=new THREE.PlaneGeometry(2,2,14,14);
    geo.translate(-((w.o[0]/SZ-.5)*2),-((.5-w.o[1]/SZ)*2),0);
    var base=geo.attributes.position.array.slice();
    var mat=new THREE.MeshStandardMaterial({map:w.tex,transparent:true,alphaTest:.3,side:THREE.DoubleSide,roughness:.55,metalness:0,emissive:TH.e,emissiveMap:w.tex,emissiveIntensity:.1});
    var m=new THREE.Mesh(geo,mat);if(mirror)m.scale.x=-1;m.userData={base:base,fore:kind=='f'};return m}

  /* ---- body ---- */
  var bf=new THREE.Group(),inner=new THREE.Group();bf.add(inner);
  var wr=new THREE.Group(),wl=new THREE.Group();inner.add(wr,wl);
  var fR=wingMesh('f',0),hR=wingMesh('h',0),fL=wingMesh('f',1),hL=wingMesh('h',1);
  [hR,hL].forEach(function(m){m.position.y=-.1;m.position.z=-.02});
  wr.add(fR,hR);wl.add(fL,hL);wr.position.x=.05;wl.position.x=-.05;
  var dk=new THREE.MeshStandardMaterial({color:0x1c1912,roughness:.9}),fz=new THREE.MeshStandardMaterial({color:0x3a3326,roughness:1});
  var th=new THREE.Mesh(new THREE.SphereGeometry(.13,16,14),fz);th.scale.set(.9,1.6,.9);th.position.y=.2;inner.add(th);
  var ab=new THREE.Mesh(new THREE.CylinderGeometry(.07,.03,1.0,12,10),dk);
  var ap=ab.geometry.attributes.position;for(var i=0;i<ap.count;i++){var y=ap.getY(i),f=1-Math.abs((y+.2)*1.2)*.5;ap.setX(i,ap.getX(i)*(.8+.5*Math.sin((y+.5)*3.1)*.4*f));ap.setZ(i,ap.getZ(i)*(.8+.5*Math.sin((y+.5)*3.1)*.4*f))}
  ab.geometry.computeVertexNormals();ab.position.y=-.38;inner.add(ab);
  var hd=new THREE.Mesh(new THREE.SphereGeometry(.09,14,12),dk);hd.position.y=.5;inner.add(hd);
  [-1,1].forEach(function(s){var e=new THREE.Mesh(new THREE.SphereGeometry(.04,8,8),new THREE.MeshStandardMaterial({color:0x050505,roughness:.2}));e.position.set(s*.06,.53,.05);inner.add(e);
    var cur=new THREE.CatmullRomCurve3([new THREE.Vector3(s*.03,.58,0),new THREE.Vector3(s*.14,.9,.06),new THREE.Vector3(s*.34,1.12,.1),new THREE.Vector3(s*.5,1.14,.08)]);
    inner.add(new THREE.Mesh(new THREE.TubeGeometry(cur,12,.008,5),dk));
    var club=new THREE.Mesh(new THREE.SphereGeometry(.024,8,8),dk);club.position.copy(cur.getPoint(1));inner.add(club);
    });
  S.add(bf);

  /* ---- pollen motes + trail ---- */
  var M=90,mp=new Float32Array(M*3),mv=[];
  function dims(){var h=2*Math.tan(20*Math.PI/180)*10;return{h:h,w:h*innerWidth/innerHeight}}
  var D=dims();for(var q=0;q<M;q++){mp[q*3]=rnd(-D.w/2,D.w/2);mp[q*3+1]=rnd(-D.h/2,D.h/2);mp[q*3+2]=rnd(-4,1);mv.push(rnd(.05,.2),rnd(0,6.3))}
  var mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));
  S.add(new THREE.Points(mg,new THREE.PointsMaterial({size:.05,color:PAPER?0x8a6a3a:0xffe3d6,transparent:true,opacity:PAPER?.3:.55,blending:PAPER?THREE.NormalBlending:THREE.AdditiveBlending,depthWrite:false})));
  var N=60,tp=new Float32Array(N*3),tc=new Float32Array(N*3),hist=[];
  for(var i2=0;i2<N;i2++){var f2=Math.pow(1-i2/N,2.2);tc[i2*3]=1*f2;tc[i2*3+1]=.8*f2;tc[i2*3+2]=.72*f2}
  var tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(tp,3));tg.setAttribute('color',new THREE.BufferAttribute(tc,3));
  var trail=new THREE.Points(tg,new THREE.PointsMaterial({size:.07,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));S.add(trail);

  function size(){R.setSize(innerWidth,innerHeight,false);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();D=dims()}size();addEventListener('resize',size);

  /* ---- wing bend ---- */
  function bend(m,ph,amp,mir){
    var p=m.geometry.attributes.position,b=m.userData.base,fo=m.userData.fore;
    for(var i=0;i<p.count;i++){var x=b[i*3],y=b[i*3+1],r=Math.min(Math.hypot(x,y)/1.8,1.2),r2=r*r;
      var z=r2*(.1+.2*amp*Math.cos(ph-r*1.3))+(fo?y*.04:0);
      p.setXYZ(i,x,y,z)}
    p.needsUpdate=true;m.geometry.computeVertexNormals()}

  /* ---- targets ---- */
  var mx=innerWidth*.6,my=innerHeight*.4,moved=false,hov=null,cards=[].slice.call(document.querySelectorAll('.pgrid .card'));
  var perch=[].slice.call(document.querySelectorAll(window.BF_PERCH||'.pgrid .card .art,.skills span,.mag,.irow'));
  addEventListener('pointermove',function(e){mx=e.clientX;my=e.clientY;moved=true});
  cards.forEach(function(c){c.addEventListener('pointerenter',function(){hov=c});c.addEventListener('pointerleave',function(){if(hov===c)hov=null});
    new IntersectionObserver(function(e){if(e[0].isIntersecting)c.classList.add('in')},{threshold:.12}).observe(c)});
  perch.forEach(function(r){r.addEventListener('pointerenter',function(){hov=r});r.addEventListener('pointerleave',function(){if(hov===r)hov=null})});
  var hero=document.getElementById('hero');
  /* Her own route: a looping wander across the viewport, with a short rest on the nearest plate every few seconds. No mouse input. */
  function route(t){return{x:innerWidth*(.5+.38*Math.sin(t*.23+.6*Math.sin(t*.11))),y:innerHeight*(.44+.27*Math.sin(t*.31+1.3)+.06*Math.sin(t*.73))}}
  function target(t){
    var sm=innerWidth<700,rt=route(t),cyc=t%14,away=scrollY>hero.offsetHeight*.45;
    if(away&&cyc>9.5){
      var el=null,best=1e9;
      perch.forEach(function(c){var r=c.getBoundingClientRect(),d=Math.abs(r.left+r.width*.5-innerWidth*.5)*.6+Math.abs(r.top+Math.min(r.height,300)*.4-innerHeight*.5);
        if(r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&d<best){best=d;el=c}});
      if(el){var r=el.getBoundingClientRect();
        if(el.classList.contains('mag'))return{x:r.left+r.width*.78,y:Math.max(90,r.top+r.height*.12),s:sm?.36:.42,land:true};
        return{x:r.left+r.width*.5,y:Math.max(90,r.top-8),s:sm?.34:.42,land:true}}}
    return{x:rt.x,y:rt.y,s:sm?.6:(away?.5:.85),land:false}}

  /* ---- flight loop ---- */
  var pos=new THREE.Vector3(),vel=new THREE.Vector3(),ph=0,sc=1,t0=performance.now(),last=t0,first=true,lastY=scrollY,sv=0;
  function frame(now){
    requestAnimationFrame(frame);if(document.hidden)return;
    var dt=Math.min((now-last)/1000,.05),t=(now-t0)/1000;last=now;
    sv+=((Math.abs(scrollY-lastY)/Math.max(dt,.001))-sv)*.1;lastY=scrollY;
    var T=target(t),tw=new THREE.Vector3((T.x/innerWidth-.5)*D.w,-(T.y/innerHeight-.5)*D.h,0);
    if(!RM&&!T.land){tw.x+=Math.sin(t*.8)*.7+Math.sin(t*1.9)*.15;tw.y+=Math.cos(t*1.1)*.45}
    tw.y+=Math.sin(t*2.1)*.07;
    if(first){pos.set(-D.w*.65,-D.h*.55,-1);first=false}
    var prev=pos.clone();pos.lerp(tw,1-Math.exp(-dt*(T.land?2.2:1.7)));
    vel.copy(pos).sub(prev).divideScalar(Math.max(dt,.001));var sp=vel.length();
    var landed=T.land&&pos.distanceTo(tw)<.3;
    /* flutter / glide */
    var glide=RM?0:Math.max(0,Math.sin(t*.9+Math.sin(t*.37)*2)-.35)/.65;
    var rate=RM?2.5:landed?(2.5+3*(Math.sin(t*.6)>.7?3:0)):(10+Math.min(sp,6)*1.3+Math.min(sv/600,4))*(1-glide*.55);
    ph+=rate*dt;
    var amp=landed?.22+.3*(.5+.5*Math.sin(t*1.3)):(1-glide*.55);
    var a=.28+amp*.95*Math.sin(ph);
    wr.rotation.y=a;wl.rotation.y=-a;
    hR.rotation.y=-.12*Math.sin(ph-.5);hL.rotation.y=.12*Math.sin(ph-.5);
    var ba=amp*Math.cos(ph);
    bend(fR,ph,ba);bend(hR,ph-.5,ba);bend(fL,ph,ba);bend(hL,ph-.5,ba);
    inner.position.y=Math.sin(ph)*.05*amp;
    [fR,hR,fL,hL].forEach(function(m,i){m.material.emissive.setHSL(TH.hue+.04*Math.sin(t*.8+i*.5),.6,.55)});
    sc+=(T.s-sc)*(1-Math.exp(-dt*3));bf.scale.setScalar(sc*.62);bf.position.copy(pos);
    var bank=Math.max(-.55,Math.min(.55,-vel.x*.08)),pitch=landed?-.15:-.55+Math.max(-.35,Math.min(.35,-vel.y*.05));
    bf.rotation.z+=(bank-bf.rotation.z)*.08;bf.rotation.x+=(pitch-bf.rotation.x)*.07;bf.rotation.y=Math.sin(t*.7)*.22+vel.x*.02;
    for(var i=0;i<M;i++){mp[i*3+1]+=mv[i*2]*dt;mp[i*3]+=Math.sin(t*.4+mv[i*2+1])*dt*.12;if(mp[i*3+1]>D.h/2){mp[i*3+1]=-D.h/2;mp[i*3]=rnd(-D.w/2,D.w/2)}}
    mg.attributes.position.needsUpdate=true;
    hist.unshift(pos.x,pos.y-.1,-.3);if(hist.length>N*3)hist.length=N*3;
    for(var j=0;j<N*3;j++)tp[j]=hist[j]!==undefined?hist[j]:pos.getComponent(j%3);
    tg.attributes.position.needsUpdate=true;trail.visible=!PAPER&&!landed&&sp>.25;
    R.render(S,C)}
  requestAnimationFrame(frame);
})();
