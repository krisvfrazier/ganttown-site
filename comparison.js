(() => {
  const $ = id => document.getElementById(id);
  const money = cents => (cents / 100).toLocaleString('en-US', {
    style:'currency', currency:'USD', minimumFractionDigits:cents % 100 ? 2 : 0
  });
  const track = (action, value) => {
    if (window.gtag) window.gtag('event','comparison_interaction',{
      comparison:document.body.className, action, selection:value
    });
  };
  function group(id,update){
    const buttons = $(id).querySelectorAll('button');
    buttons.forEach(button => button.addEventListener('click', () => {
      if(button.getAttribute('aria-pressed')==='true')return;
      buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      update(button);
      track(id, button.value);
    }));
  }
  let years = 3;
  document.querySelectorAll('[data-edition]').forEach(link=>{
    link.addEventListener('click',()=>{
      $('other').value=link.dataset.edition;
      $('own').value='4900';
      calculate();
      track('edition',link.dataset.edition);
    });
  });
  function calculate(){
    const plan = $('other').options[$("other").selectedIndex];
    const periods = {once:1,annual:years,monthly:12*years};
    const other = Number(plan.value)*periods[plan.dataset.term];
    const own = Number($('own').value);
    const difference = other-own;
    $('otherPrice').textContent=money(other);
    $('ownPrice').textContent=money(own);
    $('otherBar').style.width=100*other/Math.max(own,other)+'%';
    $('ownBar').style.width=100*own/Math.max(own,other)+'%';
    $('difference').textContent=money(Math.abs(difference))+(difference>0?' less':difference<0?' more':' difference');
    $('period').textContent='with GanttOWN over '+years+(years===1?' year':' years');
  }
  ['other','own'].forEach(id=>$(id).addEventListener('change',()=>{
    calculate();
    track(id,$(id).options[$(id).selectedIndex].textContent);
  }));
  group('years',button=>{years=Number(button.value);calculate()});
  calculate();
  group('featuresFilter',button=>{
    document.querySelectorAll('tr[data-shared]').forEach(row=>row.hidden=button.value==='differences');
  });
  group('views',button=>{
    $('screen').src=button.dataset.src;
    $('screen').alt=$('caption').textContent=button.dataset.caption;
  });
  const modal=$('detail');
  $('expand').addEventListener('click',()=>{
    $('large').src=$('screen').src;
    $('large').alt=$('screen').alt;
    modal.showModal();
    track('enlarge',$('views').querySelector('[aria-pressed=true]').value);
  });
  $('closeDetail').addEventListener('click',()=>modal.close());
  modal.addEventListener('click',event=>{if(event.target===modal)modal.close()});
})();

// Start each illustration when the reader reaches it.
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < .35) continue;
      entry.target.classList.add('revealed');
      reveal.unobserve(entry.target);
    }
  }, {threshold:.35});
  document.querySelectorAll('.editorFrame, .calc').forEach(el => {
    el.classList.add('waiting');
    reveal.observe(el);
  });
}
