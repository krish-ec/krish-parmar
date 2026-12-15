(function(){
var secs=[].slice.call(document.querySelectorAll('main>section')),els=[].slice.call(document.querySelectorAll('[data-speed]'));
var rail=[].slice.call(document.querySelectorAll('.rail a'));
var rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)e.target.classList.add('in')})},{threshold:.3});
secs.forEach(function(s){io.observe(s)});

/* ---- scroll: nav colour, parallax, rail ---- */
var lastY=scrollY,boost=0;
function scroll(){
  var y=innerHeight*.06,mid=innerHeight*.5,cur=-1;
  secs.forEach(function(s,i){var r=s.getBoundingClientRect();
    if(r.top<=y&&r.bottom>y)document.body.classList.toggle('on-dark',s.dataset.dark==='1');
    if(r.top<=mid&&r.bottom>mid&&s.classList.contains('p'))cur=i-1});
  rail.forEach(function(a,i){a.classList.toggle('on',i===cur)});
  if(!rm)els.forEach(function(el){var t=el.closest('section').getBoundingClientRect().top;if(Math.abs(t)>innerHeight*1.5)return;var p=-t/innerHeight;
    el.style.translate='0 '+p*el.dataset.speed*innerHeight+'px';el.style.rotate=p*(el.dataset.rot||0)+'deg'});
  if(!rm)boost=Math.max(-3,Math.min(3,boost+(scrollY-lastY)*.004));lastY=scrollY;
}
addEventListener('scroll',scroll,{passive:true});scroll();


/* ---- live demos: play while on screen, restart each time; count-up numbers ---- */
var PERIOD=7000,demos=[];
var dio=new IntersectionObserver(function(es){es.forEach(function(e){var s=e.target,i=demos.indexOf(s);
  if(e.isIntersecting){s.classList.add('live');s._t0=performance.now();if(i<0)demos.push(s)}
  else{s.classList.remove('live');if(i>-1)demos.splice(i,1);s.querySelectorAll('.cnt').forEach(function(c){c.textContent=(+c.dataset.to).toFixed(+c.dataset.dec||0)})}})},{threshold:.4});
[].forEach.call(document.querySelectorAll('.p'),function(s){dio.observe(s)});
var ease=function(x){return 1-Math.pow(1-x,3)};
function counters(now){
  if(!rm)demos.forEach(function(s){var t=(now-s._t0)%(s.querySelector('.cnt')&&s.id==='revdrones'?6000:PERIOD);
    [].forEach.call(s.querySelectorAll('.cnt'),function(c){var f=+c.dataset.from,to=+c.dataset.to,st=+c.dataset.start,du=+c.dataset.dur,x=Math.max(0,Math.min(1,(t-st)/du));
      c.textContent=(f+(to-f)*ease(x)).toFixed(+c.dataset.dec||0)})});
  requestAnimationFrame(counters)}
requestAnimationFrame(counters);

/* ---- the ring: a circular loop of projects that keeps rotating ---- */
var ring=document.getElementById('ring');if(!ring)return;
var chips=[].slice.call(ring.querySelectorAll('.chip')),name=document.getElementById('ringname'),N=chips.length;
var ang=0,vel=rm?0:.12,drag=null,moved=0,R=380,active=-1,last=performance.now(),onScreen=true;
function size(){var m=innerWidth<760;R=m?Math.min(innerWidth*.62,innerHeight*.42):Math.min(innerWidth*.32,innerHeight*.5);
  ring.style.setProperty('--R',R+'px');ring.style.left=m?'50vw':'34vw'}
addEventListener('resize',size);size();
new IntersectionObserver(function(e){onScreen=e[0].isIntersecting}).observe(ring.parentNode);
function draw(){
  var best=-1,bd=9;
  chips.forEach(function(c,i){
    var a=ang+i*2*Math.PI/N,x=Math.cos(a)*R,y=Math.sin(a)*R,d=Math.abs(((a+Math.PI/2)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);
    if(d<bd){bd=d;best=i}
    c.style.setProperty('--x',x.toFixed(1)+'px');c.style.setProperty('--y',y.toFixed(1)+'px');
    c.style.setProperty('--s',(1+.2*Math.max(0,1-d/.7)).toFixed(3));c.style.zIndex=Math.round(10-d*3);
    c.style.visibility=y>40?'hidden':'visible';
  });
  if(best!==active){active=best;chips.forEach(function(c,i){c.classList.toggle('on',i===best)});name.textContent=chips[best].querySelector('span').textContent}
}
function tick(now){
  var dt=Math.min(.05,(now-last)/1000);last=now;
  if(onScreen){
    if(!drag){ang+=(vel+boost)*dt;boost*=Math.pow(.05,dt)}
    draw();
  }
  requestAnimationFrame(tick);
}
/* gentle inertia: vel eases back to the idle spin */
setInterval(function(){if(!drag&&!rm)vel+=(.12-vel)*.08},60);
function ptAng(e){var b=ring.getBoundingClientRect();return Math.atan2(e.clientY-b.top,e.clientX-b.left)}
ring.addEventListener('pointerdown',function(e){drag={a:ptAng(e),t:performance.now(),x:e.clientX};moved=0;ring.classList.add('drag');ring.setPointerCapture&&ring.setPointerCapture(e.pointerId)});
ring.addEventListener('pointermove',function(e){if(!drag)return;var a=ptAng(e),d=a-drag.a;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;
  ang+=d;var now=performance.now();vel=d/Math.max(.016,(now-drag.t)/1000);drag.a=a;drag.t=now;moved+=Math.abs(d)*R;draw()});
function end(){if(!drag)return;drag=null;ring.classList.remove('drag');vel=Math.max(-3,Math.min(3,vel))}
ring.addEventListener('pointerup',end);ring.addEventListener('pointercancel',end);
ring.addEventListener('click',function(e){if(moved>8){e.preventDefault();e.stopPropagation()}},true);
draw();requestAnimationFrame(tick);
})();
