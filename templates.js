'use strict';
const $=sel=>document.querySelector(sel);
const plans=JSON.parse($('#plans').textContent);
const dialog=$('dialog'), board=$('#sample'), cases=$('#cases');
const reduce=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const days=n=>Math.abs(n)===1?'workday':'workdays';
function schedule(tasks,durations){
 const rows=[];
 tasks.forEach(([, ,parents],i)=>{
  const first=Math.max(0,...parents.map(p=>rows[p].end));
  rows.push({first,end:first+durations[i]});
 });
 const total=Math.max(...rows.map(r=>r.end));
 for(let i=rows.length-1;i>=0;i--){
  const children=rows.filter((_,j)=>tasks[j][2].includes(i));
  rows[i].slack=Math.min(total,...children.map(c=>c.first+c.slack))-rows[i].end;
 }
 return {total,rows};
}
let active,frame;
function mount({tasks,name,cases:choices,file}){
 cancelAnimationFrame(frame);
 const base=tasks.map(t=>t[1]),original=schedule(tasks,base);
 let durations=base.slice(),before=false,critical=false,selected=-1,chosen=-1,state;
 const sample=file.startsWith('Hendricks')?'hendricks_remodel':file.slice(0,-4);
 const track=event=>window.gtag?.('event',event,{sample});
 cases.innerHTML='<h3>What happens if…</h3>'+choices.map(([,extra,title],i)=>`<button data-case="${i}">${title}<span>+${extra}d</span></button>`).join('')+'<small>Each scenario starts from the original plan.</small>';
 board.innerHTML=`<div class="toolbar"><label>Start <input required type="date" id="start" value="2027-01-04" min="2000-01-01" max="2099-12-01"></label><div class="switch"><button id="before">Original</button><button id="after">Revised</button></div><button id="reset">Reset</button></div>
 <div class="stats"><div>Workdays<b id="duration"></b></div><div>Finish<b id="finish"></b></div><div>Change<b id="diff"></b></div></div>
 <div class="timeline"><div class="row dates"><small>Task · Days</small><div class="ticks"></div></div>
 <div id="rows">${tasks.map(([label],i)=>`<button class="row" data-row="${i}" aria-expanded="false"><span>${label} <b></b></span><span class="track"><i></i><em></em></span></button>`).join('')}
 <svg aria-hidden="true" id="arrows"></svg></div></div>
 <div id="editor" hidden><label for="length"></label><div><button id="minus" aria-label="Remove a workday">−</button><input id="length" type="number" min="1" max="120" aria-label="Duration in workdays"><button id="plus" aria-label="Add a workday">+</button><button id="done">Done</button></div></div>
 <div class="legend"><button id="critical">Critical path</button><small id="hint"></small></div>
 <p id="impact" role="status"></p>
 <div class="downloads"><small>Weekdays only · No holidays</small><a id="pdf" class="cta" download="${file.slice(0,-4)}.pdf">PDF ↓</a><a class="cta primary" id="csv" download="${file}">CSV ↓</a></div>`;
 const start=$('#start'),length=$('#length'),rows=[...board.querySelectorAll('[data-row]')],impact=$('#impact');
 const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
 const label=(i,year=false)=>state.dates[i].toLocaleDateString('en-US',{month:'short',day:'numeric',year:year?'numeric':undefined,timeZone:'UTC'});
 const iso=i=>state.dates[i].toISOString().slice(0,10);
 function draw(){
  if(!state)return;
  const {plan}=state,svg=$('#arrows'),rect=svg.getBoundingClientRect();
  if(!rect.width)return;
  const bars=rows.map(row=>row.querySelector('em').getBoundingClientRect());
  let paths='';
  tasks.forEach((t,i)=>t[2].forEach(p=>{
   const a=bars[p],b=bars[i],x=a.right-rect.left,y=a.bottom-rect.top,u=b.left-rect.left,v=b.top-rect.top;
   const color=critical&&!plan.rows[i].slack&&!plan.rows[p].slack&&plan.rows[p].end===plan.rows[i].first?'#ffb076':'#9bacd2';
   paths+=`<path stroke="${color}" fill="none" stroke-width="1.4" d="M${x-2} ${y} v6 H${u+2} V${v-2}"/><path fill="${color}" d="M${u-2} ${v-6}h8l-4 6Z"/>`;
  }));
  svg.innerHTML=paths;
 }
 function animate(){
  cancelAnimationFrame(frame);
  const begin=performance.now();
  function tick(){
   draw();
   if(!reduce()&&performance.now()-begin<520)frame=requestAnimationFrame(tick);
  }
  tick();
 }
 function update(){
  if(!start.value||!start.validity.valid){
   impact.textContent='Enter a valid start date to update and export the plan.';
   for(const link of board.querySelectorAll('[download]'))link.removeAttribute('href');
   return;
  }
  const values=before?base:durations,plan=schedule(tasks,values);
  const span=Math.max(original.total,schedule(tasks,durations).total);
  const dates=[],day=new Date(start.value+'T00:00:00Z');
  while(dates.length<span){if(day.getUTCDay()%6)dates.push(new Date(day));day.setUTCDate(day.getUTCDate()+1)}
  state={dates,plan};
  const diff=plan.total-original.total;
  const stat=(id,value)=>{
   const el=$(id);
   if(el.textContent===String(value))return;
   el.textContent=value;
   if(!reduce())el.animate?.([{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'none'}],260);
  };
  stat('#duration',plan.total);stat('#finish',label(plan.total-1,true));stat('#diff',(diff>0?'+':'')+diff+'d');
  $('#diff').style.color=diff>0?'#ffb783':'#67dec8';
  press($('#before'),before);press($('#after'),!before);press($('#critical'),critical);
  [...cases.querySelectorAll('button')].forEach((el,i)=>press(el,!before&&i===chosen));
  $('.ticks').innerHTML=Array.from({length:4},(_,i)=>'<span>'+label(Math.floor(i*span/4))+'</span>').join('');
  rows.forEach((row,i)=>{
   const {first,end,slack}=plan.rows[i],changed=values[i]!==base[i];
   row.classList.toggle('hot',critical&&!slack);
   row.classList.toggle('altered',changed);
   row.setAttribute('aria-expanded',String(selected===i));
   row.querySelector('b').textContent=values[i];
   row.title=tasks[i][0]+' · '+label(first)+' – '+label(end-1)+' · '+slack+'d slack';
   row.setAttribute('aria-label',row.title+' · Edit '+values[i]+' '+days(values[i]));
   for(const [el,r] of [[row.querySelector('i'),original.rows[i]],[row.querySelector('em'),plan.rows[i]]]){
    el.style.left=100*r.first/span+'%';el.style.width=100*(r.end-r.first)/span+'%';
   }
   row.querySelector('i').hidden=before||(!changed&&first===original.rows[i].first);
  });
  $('#editor').hidden=selected<0;
  if(selected>=0){
   const i=selected,r=plan.rows[i];
   $('#editor label').textContent=tasks[i][0]+' · '+label(r.first)+' – '+label(r.end-1);
   length.value=values[i];$('#minus').disabled=values[i]<=1;$('#plus').disabled=values[i]>=120;
  }
  $('#hint').textContent=critical?'Orange tasks have no time to spare.':'Select a task to edit · Dashed bars show original dates';
  const changed=values.map((v,i)=>v!==base[i]?i:-1).filter(i=>i>=0);
  let msg=before?'Original plan. Choose Revised to return to your changes.':'Try a scenario or select a task to change its duration.';
  if(changed.length){
   const i=changed[0],shift=values[i]-base[i];
   const reason=changed.length===1?tasks[i][0]+' takes '+Math.abs(shift)+' '+days(shift)+(shift>0?' longer. ':' less. '):changed.length+' tasks changed. ';
   const moved=plan.rows.findIndex((r,j)=>r.first!==original.rows[j].first);
   msg=reason+(moved>=0?tasks[moved][0]+' now starts '+label(plan.rows[moved].first)+'. ':'')+(diff?'The finish moves from '+label(original.total-1)+' to '+label(plan.total-1)+'.':'The parallel work absorbs the change. The finish stays on '+label(plan.total-1)+'.');
  }
  impact.textContent=(iso(0)!==start.value?'Weekend start moved to Monday. ':'')+msg;
  const records=[['Task','Phase','Start','End','Assignee','Dependencies','Notes']];
  for(const phase of new Set(tasks.map(t=>t[4]))){
   const group=plan.rows.map((r,i)=>({...r,i})).filter(r=>tasks[r.i][4]===phase);
   records.push([phase,'',iso(Math.min(...group.map(r=>r.first))),iso(Math.max(...group.map(r=>r.end))-1),'','','']);
   for(const {first,end,i} of group){
    const [task,,parents,owner,,note]=tasks[i];
    records.push([task,phase,iso(first),iso(end-1),owner,parents.map(p=>tasks[p][0]).join('; '),note||'']);
   }
  }
  $('#csv').href='data:text/csv;charset=utf-8,'+encodeURIComponent(records.map(r=>r.join(',')).join('\r\n')+'\r\n');
  $('#pdf').href=makePDF(name,tasks,plan,iso,diff,before,critical);
  animate();
 }
 function edit(n){
  if(selected<0)return;
  durations[selected]=Math.max(1,Math.min(120,Math.round(n)));
  chosen=-1;before=false;update();
 }
 cases.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
  const [j,extra]=choices[i];durations=base.slice();durations[j]+=extra;chosen=i;selected=-1;before=false;update();
  if(!dialog&&window.innerWidth<971)board.scrollIntoView?.({block:'start',behavior:reduce()?'instant':'smooth'});
 });
 rows.forEach((row,i)=>row.onclick=()=>{
  if(before){before=false}
  selected=selected===i?-1:i;update();
  if(selected>=0){length.focus();length.select()}
 });
 $('#minus').onclick=()=>edit(durations[selected]-1);
 $('#plus').onclick=()=>edit(durations[selected]+1);
 length.onchange=()=>edit(Number(length.value)||durations[selected]);
 length.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();length.blur()}};
 $('#done').onclick=()=>{rows[selected].focus();selected=-1;update()};
 $('#before').onclick=()=>{before=true;selected=-1;update()};
 $('#after').onclick=()=>{before=false;update()};
 $('#reset').onclick=()=>{durations=base.slice();before=critical=false;chosen=selected=-1;start.value=start.defaultValue;update()};
 $('#critical').onclick=()=>{critical=!critical;update()};
 start.oninput=update;
 for(const type of ['csv','pdf'])$('#'+type).onclick=()=>{if($('#'+type).hasAttribute('href'))track('schedule_'+type+'_download')};
 active=animate;update();
}
window.addEventListener('resize',()=>active?.());
if(dialog){
 const tiles=[...document.querySelectorAll('.tile')];
 const filters=document.querySelectorAll('.filters button');
 filters.forEach((button,i)=>button.onclick=()=>{
  filters.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
  tiles.forEach((tile,j)=>tile.hidden=!!i&&plans[j].category!==button.textContent);
  const count=tiles.filter(t=>!t.hidden).length;
  $('.filters small').textContent=count+(count===1?' template':' templates');
 });
 tiles.forEach((tile,i)=>tile.querySelector('button').onclick=()=>{
  $('#previewName').textContent=plans[i].name;
  $('#openPlan').href=tile.querySelector('a').href;
  dialog.showModal();mount(plans[i]);dialog.scrollTop=0;
 });
 $('#close').onclick=()=>dialog.close();
}else mount(plans[0]);

// A single landscape page using the standard PDF fonts and ASCII task data.
function makePDF(name,tasks,plan,iso,diff,before,critical){
 const ink='.07 .11 .21',muted='.28 .34 .45',purple='.32 .24 .78',teal='.02 .49 .43',amber='.79 .32 .08';
 let content='';
 const box=(x,y,w,h,c)=>content+=c+' rg '+[x,612-y-h,w,h].map(n=>n.toFixed(2)).join(' ')+' re f\n';
 const text=(x,y,s,size=10,color=ink,font='F1')=>{
  const value=String(s).replace(/[^ -~]/g,' ').replace(/[()\\]/g,'\\$&');
  content+=color+' rg BT /'+font+' '+size+' Tf '+x+' '+(612-y)+' Td ('+value+') Tj ET\n';
 };
 box(0,0,792,7,purple);
 text(36,39,'GanttOWN   /   '+(before?'ORIGINAL':'REVISED')+' SCHEDULE',11,purple,'F2');
 text(36,78,name,26,ink,'F2');
 text(36,106,iso(0)+'   to   '+iso(plan.total-1)+'      /      '+plan.total+' workdays      /      '+(diff>0?'+':'')+diff+' days vs. original',12);
 box(36,127,720,30,ink);
 for(const [x,s] of [[45,'TASK'],[154,'OWNER'],[233,'START'],[310,'FINISH'],[390,'DAYS'],[440,'TIMELINE'],[679,iso(plan.total-1)]])text(x,146,s,9,'1 1 1','F2');
 plan.rows.forEach(({first,end,slack},i)=>{
  const y=157+i*42;
  box(36,y,720,42,i%2?'.94 .95 .99':'.98 .98 1');
  const color=critical&&!slack?amber:i===1?teal:purple;
  text(45,y+18,tasks[i][0],10,ink,'F2');text(45,y+31,tasks[i][4],8,muted);
  text(154,y+24,tasks[i][3]);text(233,y+24,iso(first));text(310,y+24,iso(end-1));text(394,y+24,end-first);
  for(let j=0;j<5;j++)box(440+j*76,y,.5,42,'.81 .84 .91');
  box(440+304*first/plan.total,y+14,Math.max(1,304*(end-first)/plan.total),14,color);
 });
 text(36,522,critical?'Orange bars mark tasks with zero slack.':'Bars show scheduled workdays.',10,muted);
 text(36,545,'Monday to Friday. Holidays are not excluded. Confirm dates with your team before booking.',10,muted);
 text(36,582,'ganttown.com',11,purple,'F2');
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>','<< /Length '+content.length+' >>\nstream\n'+content+'endstream'];
 let pdf='%PDF-1.4\n',xref='xref\n0 7\n0000000000 65535 f \n';
 objects.forEach((obj,i)=>{xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});
 pdf+=xref+'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF\n';
 return 'data:application/pdf;base64,'+btoa(pdf);
}
