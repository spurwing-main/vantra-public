/* Testimonials carousel: Previous and Next move one card; arrow keys do the same
   while the row has focus; a mouse drags the row and it settles on the nearest card.
   Nothing moves by itself. Reduced motion jumps instead of sliding.
   Opens on the middle card on desktop, so both arrows start blue; on phones (under 768px) on the first card with
   Previous disabled, as Paul drew it. */
export function initTestimonials(){document.querySelectorAll('.testimonials:not([data-ready])').forEach(function(root){
  var track=root.querySelector('.testimonials_track'),prev=root.querySelector('[data-carousel-prev]'),next=root.querySelector('[data-carousel-next]');
  if(!track)return;
  var cards=[].slice.call(track.querySelectorAll('.testimonial-card'));
  var still=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(cards.length<2)root.setAttribute('data-single','');
  cards.forEach(function(c,i){c.setAttribute('aria-label',(i+1)+' of '+cards.length);});
  track.querySelectorAll('img').forEach(function(img){img.draggable=false;});
  function left(c){var r=c.getBoundingClientRect(),t=track.getBoundingClientRect();return track.scrollLeft+r.left-t.left-(t.width-r.width)/2;}
  function current(){var x=track.scrollLeft,best=0,d=Infinity;cards.forEach(function(c,i){var e=Math.abs(left(c)-x);if(e<d){d=e;best=i;}});return best;}
  function go(i,instant){i=Math.max(0,Math.min(cards.length-1,i));track.scrollTo({left:left(cards[i]),behavior:instant||still.matches?'instant':'smooth'});}
  function sync(){var i=current();cards.forEach(function(c,j){c.toggleAttribute('data-current',j===i);});if(prev)prev.setAttribute('aria-disabled',i===0);if(next)next.setAttribute('aria-disabled',i===cards.length-1);}
  if(prev)prev.addEventListener('click',function(){if(prev.getAttribute('aria-disabled')!=='true')go(current()-1);});
  if(next)next.addEventListener('click',function(){if(next.getAttribute('aria-disabled')!=='true')go(current()+1);});
  /* Left and Right arrow keys move one card while the row or either arrow has focus. */
  [track,prev,next].forEach(function(el){if(el)el.addEventListener('keydown',function(e){var k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;e.preventDefault();go(current()+k);});});
  var t;function rest(){sync();if(!drag)root.removeAttribute('data-dragging');}
  track.addEventListener('scroll',function(){clearTimeout(t);t=setTimeout(rest,80);},{passive:true});
  /* Drag with a mouse: the row follows the pointer; on release it settles on the nearest card,
     or the next one in the drag's direction after a short flick. A drag never counts as a click. */
  var drag=null,moved=false;
  track.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='mouse'||e.button!==0||cards.length<2)return;
    drag={x:e.clientX,left:track.scrollLeft,from:current(),id:e.pointerId};moved=false;
  });
  track.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id)return;
    var dx=e.clientX-drag.x;
    if(!moved&&Math.abs(dx)<5)return;
    if(!moved){moved=true;root.setAttribute('data-dragging','');track.setPointerCapture(drag.id);}
    track.scrollLeft=drag.left-dx;
  });
  function end(e){
    if(!drag||e.pointerId!==drag.id)return;
    var dx=e.clientX-drag.x,from=drag.from;drag=null;
    if(!moved)return;
    var to=current();if(to===from&&Math.abs(dx)>40)to=from+(dx<0?1:-1);
    go(to);clearTimeout(t);t=setTimeout(rest,400);
  }
  track.addEventListener('pointerup',end);track.addEventListener('pointercancel',end);
  track.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=false;}},true);
  go(matchMedia('(max-width:767px)').matches?0:Math.floor((cards.length-1)/2),true);sync();
  root.setAttribute('data-ready','');
});}
