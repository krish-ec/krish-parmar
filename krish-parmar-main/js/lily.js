(function(){
var hero=document.getElementById('top'),cv=hero.querySelector('.lily'),ctx=cv.getContext('2d');
var MAX=40,HEAD=140,AMP=44,PTS=24,FADE=.92,DIST=8;
var BASE='https://motionsites.org/assets/prompt-media/';
function make(){return document.createElement('canvas')}
var front=make(),back=make(),mk=make(),tmp=make(),m=mk.getContext('2d'),t2=tmp.getContext('2d');
var a=new Image(),b=new Image();
var lx=-99,ly=-99,trail=[],head=0,time=0,hover=false,mx=0,my=0,raf=0,W=0,H=0,box;

/* scale each image once, not on every frame */
function fit(img,c){c.width=W;c.height=H;if(!img.naturalWidth)return;
  var s=Math.max(box.w/img.naturalWidth,box.h/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;
  c.getContext('2d').drawImage(img,box.x+(box.w-w)/2,box.y+(box.h-h)/2,w,h)}
function size(){
  W=hero.clientWidth;H=hero.clientHeight;cv.width=mk.width=tmp.width=W;cv.height=mk.height=tmp.height=H;
  if(!a.naturalWidth)return;
  var r=a.naturalWidth/a.naturalHeight,narrow=W/H<1,w=narrow?W*1.04:Math.min(W*.5,H*1.02*r),h=w/r;
  box={x:W-w,y:H-h+H*.04,w:w,h:h};fit(a,front);fit(b,back);trail=[];paint()}
function paint(){ctx.clearRect(0,0,W,H);if(front.width&&box)ctx.drawImage(front,0,0)}
a.onload=b.onload=size;a.src=BASE+'434f5a99d980b0d08b93.png';b.src=BASE+'1606682fb80cd8645f0b.webp';
addEventListener('resize',size);

function blob(p){var r=p.r;if(r<2)return;var q=[],i,g,n;
  for(i=0;i<PTS;i++){g=i/PTS*Math.PI*2;
    n=(Math.sin(g*3+time*1.4+p.seed)*.45+Math.sin(g*5-time*.9+p.seed*2.3)*.3+Math.cos(g*2+time*1.8+p.seed*.7)*.25)*AMP*(r/HEAD);
    q.push([p.x+Math.cos(g)*(r+n),p.y+Math.sin(g)*(r+n)])}
  m.globalAlpha=p.alpha;m.beginPath();m.moveTo((q[PTS-1][0]+q[0][0])/2,(q[PTS-1][1]+q[0][1])/2);
  for(i=0;i<PTS;i++){var e=q[(i+1)%PTS];m.quadraticCurveTo(q[i][0],q[i][1],(q[i][0]+e[0])/2,(q[i][1]+e[1])/2)}
  m.fill()}

function frame(){
  head+=((hover?HEAD:0)-head)*(hover?.14:.04);
  if(hover&&head>5){
    if(Math.hypot(mx-lx,my-ly)>DIST){lx=mx;ly=my;trail.push({x:mx,y:my,r:head,alpha:1,seed:Math.random()*100});if(trail.length>MAX)trail.shift()}}
  trail=trail.filter(function(p){p.alpha*=FADE;p.r*=.995;return p.alpha>=.01});
  time+=.016;
  if(!trail.length){paint();raf=0;if(!hover)head=0;return}
  m.clearRect(0,0,W,H);m.fillStyle='#fff';trail.forEach(blob);
  paint();
  ctx.globalCompositeOperation='destination-out';ctx.drawImage(mk,0,0);
  ctx.globalCompositeOperation='source-over';
  t2.globalCompositeOperation='copy';t2.drawImage(back,0,0);
  t2.globalCompositeOperation='destination-in';t2.drawImage(mk,0,0);
  ctx.drawImage(tmp,0,0);
  raf=requestAnimationFrame(frame)}
function move(e){if(!box)return;var r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;hover=true;if(!raf)raf=requestAnimationFrame(frame)}
hero.addEventListener('pointermove',move);
['pointerleave','pointercancel'].forEach(function(n){hero.addEventListener(n,function(){hover=false})});
document.addEventListener('portfolio:intro-done',function(){cv.classList.add('in')},{once:true});
size();
})();
