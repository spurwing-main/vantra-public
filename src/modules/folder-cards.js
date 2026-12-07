/* Folder cards: if the tallest card would not fit below its place in the stack, lift the stack's start
   (--fc-stack-top) so it does, keeping the drawn overlaps; and give each card the next card's real sticky top
   (--fc-next-top) for its settle-back, and margins so the stack leaves as one. Runs on resize only. */
function measure(list){
    var cards=[].slice.call(list.querySelectorAll('.folder-card'));if(!cards.length)return;
    list.style.removeProperty('--fc-stack-top');
    var tops=cards.map(function(c){return parseFloat(getComputedStyle(c).top);}),start=tops[0];
    var need=Math.max.apply(null,cards.map(function(c,i){return tops[i]+c.offsetHeight-(innerHeight-16);}));
    if(need>0)list.style.setProperty('--fc-stack-top',(start-need)+'px');
    cards.forEach(function(c,i){if(cards[i+1])c.style.setProperty('--fc-next-top',getComputedStyle(cards[i+1]).top);});
    // Leave as one: each card's margin box ends where the lowest card ends (its bottom margin is the distance to that
    // card's bottom, cards may differ in height; cancelled by the next card's negative top margin), so all reach the list's end together.
    var sticky=getComputedStyle(cards[0]).position==='sticky';
    tops=cards.map(function(c){return parseFloat(getComputedStyle(c).top);});
    var ends=cards.map(function(c,i){return tops[i]+c.offsetHeight;}),last=Math.max.apply(null,ends);
    cards.forEach(function(c,i){var after=sticky?last-ends[i]:0,before=sticky&&i?last-ends[i-1]:0;
      c.style.marginBottom=after?after+'px':'';c.style.marginTop=before?(-before)+'px':'';});
  }
export function initFolderCards(root=document){root.querySelectorAll('.folder-cards_list:not([data-fc-ready])').forEach(function(list){
    list.setAttribute('data-fc-ready','');
    measure(list);
    var ro=new ResizeObserver(function(){measure(list);});
    list.querySelectorAll('.folder-card').forEach(function(c){ro.observe(c);});
    addEventListener('resize',function(){measure(list);});
  });}
