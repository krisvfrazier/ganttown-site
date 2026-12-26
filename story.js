(() => {
  const find = selector => document.querySelector(selector);
  const track = (name,params={}) => {
    if(typeof window.gtag==='function') window.gtag('event','guide_'+name,params);
  };
  const party=find('.party'), wish=find('#wish');
  wish.hidden=false;
  wish.addEventListener('click',()=>{
    const out=party.classList.toggle('wished');
    find('#wishText').textContent=out?'“You remembered.” Happy birthday, Dad.':'Dad turns 70 tonight. He thinks it’s just dinner.';
    wish.textContent=out?'Light the candles again':'Blow out the candles';
    if(out)track('birthday_wish');
  });
  const plan=find('.plan'), buttons=document.querySelectorAll('[data-delay]'), help=find('.help');
  const start=15*60, arrival=18*60;
  const clock=m=>((Math.floor(m/60)-1)%12+1)+':'+String(m%60).padStart(2,'0');
  function schedule(delay,team=false){
    const bake=start+delay, cool=bake+30, decorate=cool+60;
    const ready=decorate+(team?30:60), margin=arrival-ready;
    plan.style.setProperty('--shift',delay/240*100+'%');
    plan.style.setProperty('--icing',team?'12.5%':'25%');
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.delay)*30===delay)));
    help.hidden=delay!==60;
    help.textContent=team?'Decorate on my own':'Ask Jo to help decorate';
    plan.setAttribute('aria-label','Bake from '+clock(bake)+' to '+clock(cool)+', cool until '+clock(decorate)+', then decorate until '+clock(ready)+'. Jo hangs lights from 3:30 to 4:30. Dad arrives at 6.');
    find('#finish').textContent='Cake ready at '+clock(ready)+'. '+(margin>0?'Half an hour to spare.':margin===0?'Right on the doorbell.':'Dad’s been here half an hour.');
    find('#comment').textContent=team?'Jo finished the lights at 4:30. She pipes the border while you add the berries, cutting decorating time in half.':delay===60?'The lights are up. Jo has time to help. What if you split the decorating?':delay===30?'Cooling and decorating moved with the cake. The lights stayed put. There’s no spare time left.':'The lights go up while the cake cools. Try starting the baking late.';
    track('cake_schedule',{delay_minutes:delay,helper:team?1:0});
  }
  buttons.forEach(b=>b.addEventListener('click',()=>schedule(Number(b.dataset.delay)*30)));
  help.addEventListener('click',()=>schedule(60,plan.style.getPropertyValue('--icing')!=='12.5%'));
  find('.controls').hidden=false;
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('seen');
        observer.unobserve(entry.target);
      }
    }),{threshold:.18});
    document.querySelectorAll('.plan,.mill,.sheet').forEach(el=>{
      el.classList.add('watch');
      observer.observe(el);
    });
  }
})();
