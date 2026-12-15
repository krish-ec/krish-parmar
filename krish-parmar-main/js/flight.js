import * as THREE from 'three';
const cv=document.getElementById('bf'),R=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,100);cam.position.z=10;
function wing(fore){
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
  g.beginPath();g.moveTo(4,256);
  if(fore){g.bezierCurveTo(80,110,300,0,490,30);g.bezierCurveTo(520,120,400,250,250,290);g.quadraticCurveTo(120,300,4,270)}
  else{g.bezierCurveTo(150,220,390,240,380,370);g.bezierCurveTo(370,500,170,520,100,440);g.quadraticCurveTo(30,360,4,270)}
  g.closePath();
  const gr=g.createRadialGradient(0,260,10,0,260,480);gr.addColorStop(0,'#ffe2a0');gr.addColorStop(.4,'#ffab3d');gr.addColorStop(1,'#d9600f');
  g.fillStyle=gr;g.fill();g.save();g.clip();
  g.strokeStyle='#180c04';g.lineWidth=5;
  for(let i=0;i<8;i++){const y=fore?i*42:220+i*42;g.beginPath();g.moveTo(4,262);g.quadraticCurveTo(230,(262+y)/2-20,520,y);g.stroke()}
  g.lineWidth=60;g.stroke(outline(fore));g.fillStyle='#fff6dc';
  const o=outline(fore);g.setLineDash([2,26]);g.lineCap='round';g.strokeStyle='#fff6dc';g.lineWidth=11;g.translate(256,256);g.scale(.94,.94);g.translate(-256,-256);g.stroke(o);g.restore();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function outline(f){return new Path2D(f?'M4 256C80 110 300 0 490 30C520 120 400 250 250 290Q120 300 4 270Z':'M4 256C150 220 390 240 380 370C370 500 170 520 100 440Q30 360 4 270Z')}
const flight=new THREE.Group(),body=new THREE.Group();flight.add(body);scene.add(flight);
const geo=new THREE.PlaneGeometry(1,1);geo.translate(.5,0,0);
geo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0)));
const flaps=[],tex=[wing(true),wing(false)];
[1,-1].forEach(side=>{const s=new THREE.Group();s.scale.z=side;body.add(s);
  tex.forEach((map,i)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
    const f=new THREE.Group();f.position.y=i?-.008:.008;f.add(m);s.add(f);flaps.push([f,i?-.35:0])})});
const dark=new THREE.MeshBasicMaterial({color:0x1c1008});
const trunk=new THREE.Mesh(new THREE.CapsuleGeometry(.045,.42,6,12),dark);trunk.rotation.z=Math.PI/2;body.add(trunk);
const headM=new THREE.Mesh(new THREE.SphereGeometry(.065,16,12),dark);headM.position.x=.29;body.add(headM);
[1,-1].forEach(z=>body.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(.31,.03,0),new THREE.Vector3(.48,.16,z*.09),new THREE.Vector3(.55,.19,z*.15)]),new THREE.LineBasicMaterial({color:0x1c1008}))));
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
/* x,y,size,yaw,pitch,roll: hero, then styles a, b, c repeating */
const D={h:[-.03,-.12,1,150,6,-4],a:[-.3,-.04,1,125,10,6],b:[.34,-.25,1,40,-6,-8],c:[-.25,.02,.96,160,8,4],f:[.02,-.45,.8,105,4,0]};
const M={h:[.05,-.02,.75,150,6,-4],a:[.1,.3,.7,125,10,6],b:[.2,.35,.7,40,-6,-8],c:[.25,.3,.7,160,8,4],f:[0,-.4,.6,105,4,0]};
const order=[...document.querySelectorAll('main>section')].map(s=>['a','b','c'].find(k=>s.classList.contains(k))||(s.id==='contact'?'f':'h'));
const lerp=(a,b,t)=>a+(b-a)*t,turn=(a,b,t)=>a+((((b-a+540)%360)+360)%360-180)*t;
function target(){const K=innerWidth<760?M:D,p=Math.max(0,Math.min(order.length-1,scrollY/innerHeight||0)),i=Math.min(order.length-2,Math.floor(p));
  let t=Math.max(0,Math.min(1,(p-i-.12)/.76));t=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const A=K[order[i]],B=K[order[i+1]],m=Math.sin(t*Math.PI),v=A.map((x,j)=>j===3?turn(x,B[j],t):lerp(x,B[j],t));
  v[1]-=m*.22;v[2]*=1+m*.12;return v}
const cur=target(),mouse={x:0,y:0,sx:0,sy:0},clock=new THREE.Clock(),rad=THREE.MathUtils.degToRad,clamp=THREE.MathUtils.clamp;
addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2});
let beat=0;
(function loop(){requestAnimationFrame(loop);
  const dt=Math.max(.001,Math.min(clock.getDelta(),.05)),t=clock.elapsedTime,T=target(),ox=cur[0],oy=cur[1],k=1-Math.exp(-dt*3.2);
  for(let j=0;j<6;j++)cur[j]=j===3?turn(cur[j],T[j],1-Math.exp(-dt*2.6)):lerp(cur[j],T[j],k);
  const vx=(cur[0]-ox)/dt,vy=(cur[1]-oy)/dt,k2=1-Math.exp(-dt*2);mouse.sx=lerp(mouse.sx,mouse.x,k2);mouse.sy=lerp(mouse.sy,mouse.y,k2);
  const hh=Math.tan(rad(15))*10,hw=hh*cam.aspect;
  flight.position.set(cur[0]*hw+mouse.sx*.12,cur[1]*hh+Math.sin(t*2.1)*.12+mouse.sy*.08,0);
  flight.scale.setScalar(hh*2*.22*cur[2]);flight.rotation.set(.65,-rad(cur[3]+mouse.sx*12),0);
  body.rotation.set(rad(cur[5]+clamp(vx*18,-30,30)),0,rad(cur[4]-clamp(vy*22,-28,28)),'YZX');
  beat+=dt*(16+Math.min(14,Math.hypot(vx,vy)*20));
  flaps.forEach(([f,ph])=>f.rotation.x=-.3-Math.sin(beat+ph)*.85);
  R.render(scene,cam)})();
