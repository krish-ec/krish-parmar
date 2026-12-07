(function(){
  var progress=document.querySelector('.read-progress');
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ticking=false;

  function updateProgress(){
    ticking=false;
    var max=document.documentElement.scrollHeight-window.innerHeight;
    progress.style.transform='scaleX('+(max>0?Math.min(1,Math.max(0,window.scrollY/max)):0)+')';
  }

  function onScroll(){
    if(!ticking){
      ticking=true;
      window.requestAnimationFrame(updateProgress);
    }
  }

  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  updateProgress();

  var reveals=document.querySelectorAll('.reveal,.rd-reveal,.aa-reveal');
  if(reduced||!('IntersectionObserver' in window)){
    reveals.forEach(function(el){el.classList.add('is-visible')});
    return;
  }

  var observer=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  },{threshold:.12});

  reveals.forEach(function(el){observer.observe(el)});
})();
