/* Sectors: open a panel on click, Enter or Space at once, or after the pointer rests on it for 200ms
   (a pointer passing over on its way elsewhere opens nothing). Arrow keys move between panels. */
export function initSectors(){document.querySelectorAll('.sectors_list:not([data-ready])').forEach(function(list){
  var panels=[].slice.call(list.querySelectorAll('.sector-panel'));
  if(!panels.length)return;
  var wide=window.matchMedia('(min-width:768px)'),fine=window.matchMedia('(hover:hover) and (pointer:fine)'),timer=null,moved=false;
  function size(){var closed=panels.length>1?panels.filter(function(p){return p.getAttribute('data-open')!=='true';})[0]:null;
    var cw=closed?parseFloat(getComputedStyle(closed).flexBasis)||closed.getBoundingClientRect().width:0,gap=parseFloat(getComputedStyle(list).columnGap)||0;
    list.style.setProperty('--open-w',Math.max(list.clientWidth-(panels.length-1)*(cw+gap),cw)+'px');}
  function open(p){panels.forEach(function(x){var on=x===p,t=x.querySelector('.sector-panel_toggle'),c=x.querySelector('.sector-panel_content');
    x.setAttribute('data-open',on);if(t){t.setAttribute('aria-expanded',on);t.tabIndex=on?-1:0;}if(c)c.inert=!on;});}
  panels.forEach(function(p,i){var t=p.querySelector('.sector-panel_toggle');
    if(t){t.addEventListener('click',function(){clearTimeout(timer);open(p);var b=p.querySelector('.sector-panel_content a');if(b)b.focus({preventScroll:true});});
      t.addEventListener('keydown',function(e){var k={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!k)return;e.preventDefault();
        for(var j=1;j<panels.length;j++){var n=panels[(i+k*j+panels.length*j)%panels.length];if(n.getAttribute('data-open')!=='true'){var nt=n.querySelector('.sector-panel_toggle');if(nt)nt.focus();break;}}});}
    p.addEventListener('pointermove',function(){moved=true;});
    p.addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse'||!fine.matches||!wide.matches)return;clearTimeout(timer);
      timer=setTimeout(function(){if(moved)open(p);},200);});
    p.addEventListener('pointerleave',function(){clearTimeout(timer);moved=false;});});
  open(panels[0]);size();
  if(window.ResizeObserver)new ResizeObserver(size).observe(list);
  list.setAttribute('data-ready','');
});}
