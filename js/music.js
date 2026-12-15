(function(){
  /* Original lofi loop generated live with the Web Audio API: no audio file needed. */
  var KEY='krish-music',ctx,master,delay,noiseBuf,timer,step=0,next=0,playing=false;
  var BPM=76,SP=60/BPM/4;
  var CH=[[57,60,64,67],[53,57,60,64],[48,52,55,59],[55,59,62,64]],BASS=[45,41,36,43],SC=[69,72,74,76,79,81,84];
  var hz=function(m){return 440*Math.pow(2,(m-69)/12)};
  function init(){
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
    delay=ctx.createDelay(1);delay.delayTime.value=SP*3;
    var fb=ctx.createGain();fb.gain.value=.38;var lp=ctx.createBiquadFilter();lp.frequency.value=1800;
    delay.connect(lp);lp.connect(fb);fb.connect(delay);lp.connect(master);
    noiseBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    var d=noiseBuf.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }
  function tone(t,m,dur,type,vol,cut,send){
    var o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
    o.type=type;o.frequency.value=hz(m);f.type='lowpass';f.frequency.value=cut;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.08,dur/3));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(f);f.connect(g);g.connect(master);if(send){var s=ctx.createGain();s.gain.value=send;g.connect(s);s.connect(delay)}
    o.start(t);o.stop(t+dur+.05);
  }
  function hit(t,dur,vol,type,freq){
    var n=ctx.createBufferSource(),g=ctx.createBiquadFilter(),v=ctx.createGain();
    n.buffer=noiseBuf;g.type=type;g.frequency.value=freq;
    v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.0001,t+dur);
    n.connect(g);g.connect(v);v.connect(master);n.start(t);n.stop(t+dur);
  }
  function kick(t){
    var o=ctx.createOscillator(),g=ctx.createGain();
    o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);
    g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.0001,t+.28);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+.3);
  }
  function play(s,t){
    var bar=Math.floor(s/16)%4,k=s%16;
    if(k===0)CH[bar].forEach(function(m,i){tone(t,m,SP*16,'triangle',.04,900,.15);tone(t,m+12.07*(i%2?0:1),SP*16,'sine',.02,1200)});
    if(k===0||k===6||k===10)tone(t,BASS[bar],SP*(k===6?3:5),'sine',.2,400);
    if(k===0||k===10)kick(t);
    if(k===4||k===12)hit(t,.16,.16,'bandpass',1800);
    if(k%2===0)hit(t+(k%4?SP*.25:0),.04,.05,'highpass',7000);
    if(k%2===0&&Math.random()<.45){var m=SC[Math.floor(Math.random()*SC.length)];tone(t,m,SP*3,'triangle',.05,2200,.45)}
  }
  function tick(){while(next<ctx.currentTime+.25){play(step,next);next+=SP;step=(step+1)%64}}
  function start(){
    if(!ctx)init();
    return ctx.resume().then(function(){
      next=ctx.currentTime+.05;if(!timer)timer=setInterval(tick,60);
      master.gain.cancelScheduledValues(ctx.currentTime);master.gain.linearRampToValueAtTime(.7,ctx.currentTime+1.2);
      playing=true;ui(true);store();
    });
  }
  function stop(){
    master.gain.cancelScheduledValues(ctx.currentTime);master.gain.linearRampToValueAtTime(0,ctx.currentTime+.4);
    setTimeout(function(){if(!playing){clearInterval(timer);timer=null;ctx.suspend()}},500);
    playing=false;ui(false);store();
  }
  var btn=document.createElement('button');
  btn.className='music';btn.type='button';btn.setAttribute('aria-label','Play music');
  btn.innerHTML='<span class="music__disc"><svg class="music__icon music__icon--play" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg><svg class="music__icon music__icon--pause" viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></span><span class="music__text"><span>Midnight Drift</span><small>Lofi, generated live</small></span><span class="music__eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  document.body.appendChild(btn);
  function ui(on){btn.classList.toggle('is-playing',on);btn.setAttribute('aria-label',on?'Pause music':'Play music')}
  function store(){try{sessionStorage.setItem(KEY,playing?'1':'0')}catch(e){}}
  btn.addEventListener('click',function(){playing?stop():start()});
  var was=false;try{was=sessionStorage.getItem(KEY)==='1'}catch(e){}
  if(was){
    var once=function(){removeEventListener('pointerdown',once);removeEventListener('keydown',once);if(!playing)start()};
    addEventListener('pointerdown',once);addEventListener('keydown',once);
  }
})();
