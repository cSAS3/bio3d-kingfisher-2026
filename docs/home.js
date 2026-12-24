(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const rail=$('gallery'),dialog=$('detail'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function arrows(){
    $('prev').disabled=rail.scrollLeft<2;
    $('next').disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
  }
  const scroll=d=>rail.scrollBy({left:d*rail.clientWidth*.82,behavior:reduced.matches?'instant':'smooth'});
  $('prev').onclick=()=>scroll(-1);
  $('next').onclick=()=>scroll(1);
  rail.addEventListener('scroll',arrows,{passive:true});
  addEventListener('resize',arrows);
  arrows();
  if(!dialog.showModal)return;
  $('close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  for(const link of rail.querySelectorAll('a.entry')){
    link.setAttribute('aria-haspopup','dialog');
    link.onclick=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
      e.preventDefault();
      const d=link.dataset;
      $('which').textContent=$('wild').alt=link.querySelector('.subject').textContent;
      $('wild').src=d.full;
      $('look').textContent=d.note;
      $('who').textContent=link.querySelector('small').textContent;
      $('byline').href='credits/index.html#'+d.id;
      $('record').href=d.record;
      $('accuracy').textContent=d.caution;
      $('pair').href=link.href;
      $('pair').textContent='写真と「'+d.motion+'」を並べる →';
      dialog.showModal();
      dialog.scrollTop=0;
    };
  }
})();
