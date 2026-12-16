/* ABOUT — lazy-loads three.js + the Earth only when you scroll near it, then animates the text */
(function(){
  var root=document.getElementById('about');if(!root)return;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$=function(s){return [].slice.call(root.querySelectorAll(s))};
  var clock=root.querySelector('#ea-clock');
  function tick(){clock.textContent=new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'})}tick();setInterval(tick,3e4);

  function load(src,cb,soft){var s=document.createElement('script');s.src=src;s.onload=cb;if(soft)s.onerror=cb;document.head.appendChild(s)}
  var started=false;
  function start(){if(started)return;started=true;
    load('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',function(){load('js/earth-textures.js',function(){load('js/moon-textures.js',function(){load('js/moon.js',function(){load('js/earth.js',function(){window.initEarth&&window.initEarth(root,reduce)})},1)},1)})})}
  if('IntersectionObserver' in window){new IntersectionObserver(function(e,o){if(e[0].isIntersecting){start();o.disconnect()}},{rootMargin:'1500px 0px'}).observe(root)}else start();

  if(!window.gsap||!window.ScrollTrigger)return;
  gsap.registerPlugin(ScrollTrigger);
  $$('[data-count]').forEach(function(el){var d=+el.dataset.dec||0,v=+el.dataset.count;
    if(reduce){el.textContent=v.toFixed(d);return}
    var o={n:0};ScrollTrigger.create({trigger:el,start:'top 85%',once:true,onEnter:function(){gsap.to(o,{n:v,duration:1.8,ease:'power3.out',onUpdate:function(){el.textContent=o.n.toFixed(d)}})}})});
  /* manifesto: words light up as you scroll while the page holds on the panel (ScrollTrigger pin) */
  (function(){var mt=document.getElementById('mft');if(!mt)return;
    var hot=['feeling','scratch','live','details'];
    mt.innerHTML=mt.dataset.text.split(' ').map(function(w){
      return hot.indexOf(w.toLowerCase().replace(/[^a-z]/g,''))>-1
        ?'<span class="w hot">'+[].map.call(w,function(c){return '<i>'+c+'</i>'}).join('')+'</span>'
        :'<span class="w">'+w+'</span>'}).join(' ');
    if(reduce)return;
    gsap.set('.mf-t .hot i',{opacity:0,yPercent:70,scale:.5});
    gsap.timeline({scrollTrigger:{trigger:'#mf',start:'top top',end:'+=260%',pin:'.mf-pin',scrub:.6}})
      .to('.mf-t .w',{opacity:1,stagger:.12,ease:'none',duration:.4})
      .to('.mf-t .hot i',{opacity:1,yPercent:0,scale:1,stagger:.04,ease:'back.out(3)',duration:.3},'-=1.2')
      .to('.mf-pill',{opacity:1,y:-6,ease:'elastic.out(1,.4)',duration:.4},'<.2');
  })();
  if(reduce)return;
  gsap.from('.ea-hero>*',{opacity:0,y:30,stagger:.12,duration:1,ease:'power3.out',scrollTrigger:{trigger:'.ea-hero',start:'top 70%'}});
  $$('.ea-ch .ea-col>*,.ea-craft>*').forEach(function(el){gsap.from(el,{opacity:0,y:40,duration:.9,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 88%'}})});
})();
