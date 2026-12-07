/* Global reach field: near the viewport, read the drawn marks once into a mask; a mouse over the band
   brings up a gold layer through that mask in a soft circle that trails the pointer. The frame loop runs
   only while the circle is catching up, so a still pointer or a band off screen costs nothing. */
export function initGlobalReachField(){
  var ok=window.matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
  document.querySelectorAll('.global-reach:not([data-field])').forEach(function(sec){
    var cell=sec.querySelector('.global-reach_field'),img=cell&&cell.querySelector('.global-reach_image');
    if(!img||!ok.matches||!window.IntersectionObserver)return;
    sec.setAttribute('data-field','');
    var io=new IntersectionObserver(function(es){if(!es[0].isIntersecting)return;io.disconnect();
      (window.requestIdleCallback||setTimeout)(function(){build(sec,cell,img);});},{rootMargin:'50% 0px'});
    io.observe(sec);
  });
  function build(sec,cell,img){
    var src=new Image();src.crossOrigin='anonymous';src.src=img.currentSrc||img.src;
    src.decode().then(function(){
      var w=src.naturalWidth,h=src.naturalHeight,c=document.createElement('canvas');c.width=w;c.height=h;
      var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0);
      var d=x.getImageData(0,0,w,h),p=d.data;
      /* Navy reads about 24 red, a mark about 160: the red channel's rise above navy is how much mark a pixel holds. */
      for(var i=0;i<p.length;i+=4){var a=(p[i]-50)*2.6;p[i]=p[i+1]=p[i+2]=255;p[i+3]=a<0?0:a>255?255:a;}
      x.putImageData(d,0,0);
      c.toBlob(function(b){if(b)wire(sec,cell,URL.createObjectURL(b));});
    }).catch(function(){});
  }
  function wire(sec,cell,url){
    var g=document.createElement('div');g.className='global-reach_glow';g.setAttribute('aria-hidden','true');
    g.style.setProperty('--field-mask','url("'+url+'")');cell.appendChild(g);
    var x=0,y=0,tx=0,ty=0,raf=0,last=0,lag=.12;
    function aim(e){var r=cell.getBoundingClientRect();tx=e.clientX-r.left;ty=e.clientY-r.top;}
    function paint(){g.style.setProperty('--gx',x.toFixed(1)+'px');g.style.setProperty('--gy',y.toFixed(1)+'px');}
    function step(t){var k=1-Math.pow(1-lag,Math.min(t-last,64)/16.67);last=t;
      x+=(tx-x)*k;y+=(ty-y)*k;paint();
      raf=Math.abs(tx-x)+Math.abs(ty-y)>0.4?requestAnimationFrame(step):0;}
    sec.addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse'||!ok.matches)return;
      lag=parseFloat(getComputedStyle(sec).getPropertyValue('--field-lag'))||.12;
      aim(e);x=tx;y=ty;paint();g.setAttribute('data-on','');});
    sec.addEventListener('pointermove',function(e){if(e.pointerType!=='mouse'||!ok.matches)return;
      aim(e);g.setAttribute('data-on','');if(!raf){last=performance.now();raf=requestAnimationFrame(step);}});
    sec.addEventListener('pointerleave',function(){g.removeAttribute('data-on');});
    sec._fieldLoop=function(){return raf;};
  }
}
