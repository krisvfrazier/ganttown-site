(() => {
  const get = id => document.getElementById(id);
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const choices = [...document.querySelectorAll('.choices button')];
  const select = index => choices.forEach((button,i) => button.setAttribute('aria-pressed',String(i === index)));
  const track = (name,value) => {
    if (typeof window.gtag === 'function') window.gtag('event',name,{selection:value});
  };
  if (get('finder')) {
    const scene = document.querySelector('.scene');
    const seasons = [
      ['October · Work begins','Save Cabin.gantt'],
      ['January · On hold','No payments due'],
      ['April · Back on site','Reopen Cabin.gantt']
    ];
    function showSeason(index) {
      select(index);
      scene.dataset.season = index;
      get('month').textContent = seasons[index][0];
      get('seasonText').textContent = seasons[index][1];
    }
    const timers = [];
    const stop = () => timers.forEach(clearTimeout);
    if (motion.matches) {
      timers.push(setTimeout(() => showSeason(1),1550),setTimeout(() => showSeason(2),3650));
      motion.addEventListener('change',stop);
    }
    scene.addEventListener('focusin',stop);
    choices.forEach((b,i) => b.onclick = () => {stop();showSeason(i);track('license_season',i)});
    scene.querySelector('.choices').hidden = false;
    function recommend(){
      const people = get('count').valueAsNumber;
      const approval = get('access').value === 'approval';
      const future = get('updates').value === 'future';
      const valid = get('count').validity.valid && Number.isInteger(people);
      let name = '', price = '', reason = '';
      if (!valid) {
        name = 'Check team size';
        reason = people > 150 ? 'Business covers up to 150 members. Contact hello@ownsuite.io about larger groups.' : 'Enter a whole number from 1 to 150.';
      } else if (people > 20) {
        name = 'Business';price = '$299';
        reason = 'Your group exceeds Team’s 20-member limit. Business covers up to 150 members and includes approvals and future features.';
      } else if (people > 5 || approval || future) {
        name = 'Team';price = '$149';
        reason = (people > 5 ? 'Solo covers up to five members.' : approval ? 'A manager can review date requests before the schedule changes.' : 'Solo covers fixes for this version.') + ' Team includes approvals and future features for up to 20 members.';
      } else {
        name = 'Solo';price = '$49';
        reason = 'Up to five members can edit directly. Bug and security fixes are included for this version.';
      }
      get('count').setAttribute('aria-invalid',String(!valid));
      get('tier').textContent = name;
      get('amount').textContent = price;
      get('reason').textContent = reason;
      document.querySelector('.tear').hidden = !valid;
    }
    get('finder').addEventListener('input',recommend);
    get('finder').addEventListener('change',()=>track('license_match',get('tier').textContent));
    get('finder').hidden = false;
    document.querySelector('a[href="#finder"]').hidden = false;
    recommend();
  } else {
    const formats = [
      ['PDF','We’re booking the movers. Could you send a PDF with the new finish date?','Yes, send a PDF.','Jamie can check the new date without installing GanttOWN.'],
      ['Excel','Can you send the dates in Excel? I need to sort them for the crew.','Yes, export an Excel workbook.','Jamie can sort the rows. Keep the working schedule in your .gantt file.'],
      ['PNG','I’m presenting in ten minutes. Can you send the timeline for a slide?','Yes, export a PNG.','Jamie can drop the image into a slide. Send a fresh one if the dates change.'],
      ['MPP','Our contractor needs to edit the .mpp file. Can you send it back?','Keep Microsoft Project for this job.','GanttOWN imports Project XML but can’t open or save .mpp files directly.']
    ];
    choices.forEach((b,i) => b.onclick = () => {
      select(i);
      const [ext,request,verdict,response] = formats[i];
      document.querySelector('.mail').dataset.type = i;
      document.querySelector('.pageIcon').textContent = ext;
      get('request').textContent = '“'+request+'”';
      get('verdict').textContent = verdict;
      get('response').textContent = response;
      track('project_report',ext);
    });
    document.querySelector('.format').hidden = false;
    const copy = document.querySelector('.copy');
    copy.hidden = false;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(get('message').textContent);
        get('copied').textContent = 'Copied';
      } catch {
        window.getSelection().selectAllChildren(get('message'));
        get('copied').textContent = 'Text selected. Use Copy.';
      }
    };
  }
  const modal = get('detail');
  get('expand').onclick = () => {
    get('large').src = get('screen').src;
    get('large').alt = get('screen').alt;
    modal.showModal();
  };
  get('closeDetail').onclick = () => modal.close();
  modal.onclick = e => { if(e.target === modal) modal.close(); };
})();
