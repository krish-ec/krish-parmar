/* MORE WORK — the lines rise in, the sticker pills pop, the button settles. Content stays visible without JS / with reduced motion. */
(function(){
  var s=document.getElementById('more-work');if(!s)return;
  /* fit: scale the headline so its widest line fills ~90% of the screen whatever font actually loaded */
  var t=s.querySelector('.kg-t'),ls=[].slice.call(s.querySelectorAll('.kg-ln span'));
  function fit(){if(innerWidth<800){t.style.fontSize='';return}t.style.fontSize='100px';var mx=0;ls.forEach(function(x){mx=Math.max(mx,x.offsetWidth)});
    if(!mx)return;var px=100*(document.documentElement.clientWidth*.9)/mx;t.style.fontSize=Math.max(34,Math.min(px,210))+'px'}
  fit();addEventListener('resize',fit);addEventListener('load',fit);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
  if(!window.gsap||!window.ScrollTrigger)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  gsap.registerPlugin(ScrollTrigger);
  var tl=gsap.timeline({scrollTrigger:{trigger:s,start:'top 82%',once:true}});
  tl.from('.kg-ln span',{yPercent:110,duration:.35,ease:'power4.out',stagger:.04})
    .from('.kg-pill',{scale:0,rotation:function(i,t){return (parseFloat(getComputedStyle(t).getPropertyValue('--r'))||0)-25},opacity:0,duration:.32,ease:'back.out(2.4)',stagger:.05,clearProps:'transform,opacity'},'-=.15')
    .from('.kg-btn',{y:28,scale:.82,opacity:0,duration:.48,ease:'back.out(1.7)',clearProps:'transform,opacity'},'-=.15');
})();
