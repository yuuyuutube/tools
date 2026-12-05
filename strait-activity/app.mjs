import {icon, deskArt, keeper} from './art.mjs';
import {playbackSpeeds, toastDuration, pageSwipeDistance, soundKey, calendarColors} from './config.mjs';
import {navigation, deskLines} from './copy.mjs';
import {trendChart} from './trend-chart.mjs';
import {events,eventOf,eventPeak,verdict,highlights} from './insights.mjs';
import {metricIcon,signalMarks,shipMarks} from './chart-ui.mjs';
import {fields,average,summary,ratio,period,monthly,daysOfYear,thresholds,level,taipeiDate} from './data-core.mjs';
const $=s=>document.querySelector(s), main=$('#main'), labels={aircraft_total:'共機',median_line_cross:'逾越中線',ships_total:'艦艇'}, units={aircraft_total:'架次',median_line_cross:'架次',ships_total:'艘'};
const fmt=n=>n===null||n===undefined?'—':Number(n).toLocaleString('zh-TW',{maximumFractionDigits:1});
const ib=(name,title,id)=>`<button class="icon-button" type="button" id="${id}" aria-label="${title}" title="${title}">${icon(name)}</button>`;
let syncStatus = '', calendarMonth = 0;
let db,rows,map,years,year,key='aircraft_total',compare=false,range=90,chartMode='line',signalShape='plane',showMeans=true,chartSelected=null,chartVisible=['aircraft_total','median_line_cross'],monthMode='total',playing=false,speed=1400,signalDate,signalDays=[],timer,view='daily';
let toastTimer;
function toast(message){
 const element=$('#toast');
 clearTimeout(toastTimer);
 element.hidden=false;
 element.textContent=message;
 toastTimer=setTimeout(()=>{element.hidden=true;element.textContent='';},toastDuration);
}
let sound=false, audio;
try{sound=localStorage.getItem(soundKey)==='on';}catch{}
function paintSound(){
 $('#sound').innerHTML=icon(sound?'sound':'mute');
 $('#sound').setAttribute('aria-pressed',sound);
 $('#sound').title=sound?'關閉音效':'開啟音效';
}
function clickSound(){
 if(!sound)return;
 try{
  audio ??= new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const tone=audio.createOscillator(), volume=audio.createGain(), now=audio.currentTime;
  tone.frequency.setValueAtTime(410,now);
  tone.frequency.exponentialRampToValueAtTime(180,now+.10);
  volume.gain.setValueAtTime(.055,now);
  volume.gain.exponentialRampToValueAtTime(.001,now+.12);
  tone.connect(volume).connect(audio.destination);
  tone.start(now);
  tone.stop(now+.12);
 }catch{}
}
$('#sound').onclick=()=>{
 sound=!sound;
 try{localStorage.setItem(soundKey,sound?'on':'off');}catch{}
 paintSound();
 clickSound();
};
paintSound();
$('nav').innerHTML=Object.entries(navigation).map(([id,label])=>`<a class="icon-button" href="#${id}" aria-label="${label}" title="${label}">${icon(id)}</a>`).join('');
$('.back').innerHTML=icon('left');
$('.skip').onclick=event=>{event.preventDefault();main.focus();};
document.querySelectorAll('nav a,.back').forEach(a=>a.addEventListener('click',clickSound));
main.addEventListener('keydown',event=>{
 const group=event.target.closest('.group');
 if(!group||!['ArrowLeft','ArrowRight'].includes(event.key))return;
 const buttons=[...group.querySelectorAll('button:not(:disabled)')];
 if(!buttons.includes(event.target))return;
 event.preventDefault();
 const next=buttons[(buttons.indexOf(event.target)+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length];
 next.focus();
 next.click();
});
document.addEventListener('dragstart',event=>{if(event.target.closest('img,svg'))event.preventDefault();});
const unit=(v,k)=>`${fmt(v)} ${units[k]}`;
const sourceLinks=()=>`<a href="https://www.mnd.gov.tw/news/plaactlist" target="_blank" rel="noopener">國防部公告查詢</a> · <a href="https://pla-tracker.skyfaring.net/records" target="_blank" rel="noopener">整理紀錄</a>`;
function metrics(r,withAverage=false){return `<div class="stats">${fields.map(k=>`<div class="stat"><div class="metric-label">${metricIcon(k)}<span>${labels[k]}${k==='ships_total'?'（含公務船）':''}</span></div><div class="number">${fmt(r?.[k])}<span class="unit">${units[k]}</span></div>${withAverage?`<small>前 7 有效日均 ${fmt(average(rows.filter(x=>x.date<r.date),k,7))}<br>前 30 有效日均 ${fmt(average(rows.filter(x=>x.date<r.date),k,30))}</small>`:''}</div>`).join('')}</div>`;}
function yearControls(){return `<div class="toolbar">${ib('left','上一年','prev-year')}<strong class="year">${year}</strong>${ib('right','下一年','next-year')}</div>`;}
function renderWithFocus(fn,selector){
 fn();
 const target=$(selector);
 (target&&!target.disabled?target:main).focus({preventScroll:true});
}
function bindYears(fn){$('#prev-year').disabled=year===years[0];$('#next-year').disabled=year===years.at(-1);$('#prev-year').onclick=()=>{year=years[years.indexOf(year)-1];renderWithFocus(fn,'#prev-year');};$('#next-year').onclick=()=>{year=years[years.indexOf(year)+1];renderWithFocus(fn,'#next-year');};}
function metricControls(){return `<div class="group" aria-label="指標">${fields.map(f=>`<button data-metric="${f}" aria-pressed="${key===f}">${labels[f]}</button>`).join('')}</div>`;}
function bindMetric(fn){document.querySelectorAll('[data-metric]').forEach(b=>b.onclick=()=>{key=b.dataset.metric;renderWithFocus(fn,`[data-metric="${key}"]`);});}
function shares(){return `<div class="toolbar">${ib('download','下載 PNG','download')}${ib('share','分享連結','share')}</div>`;}
function bindShare(){ $('#download')?.addEventListener('click',download);$('#share')?.addEventListener('click',async()=>{const url=new URL(location.href);url.searchParams.set('year',year);url.searchParams.set('metric',key);if(view==='calendar')url.searchParams.set('month',calendarMonth+1);if(view==='signal'){url.searchParams.set('date',signalDate);url.searchParams.set('shape',signalShape);}try{if(navigator.share)await navigator.share({title:'台海觀測所',url:url.href});else{await navigator.clipboard.writeText(url.href);toast('已複製連結');}}catch(e){if(e.name!=='AbortError')toast('無法分享，請複製網址列連結');}});}
function showDetail(date){const r=map.get(date),d=$('#detail');const prior=rows.filter(x=>x.date<date);d.innerHTML=`<button class="close icon-button" autofocus aria-label="關閉">${icon('close')}</button><h2 id="detail-title">${date}</h2>${eventOf(date)?`<p class="event-note"><b>${eventOf(date).name}</b>　${eventOf(date).bg}</p>`:''}${metrics(r)}${r?`<table><thead><tr><th>指標</th><th>前一有效日差值</th><th>前 30 有效日均</th></tr></thead><tbody>${fields.map(k=>{const prev=prior.filter(x=>x[k]!==null).at(-1);return `<tr><td>${labels[k]}</td><td>${prev&&r[k]!==null?fmt(r[k]-prev[k]):'—'}<br><small>${prev?.date||''}</small></td><td>${fmt(average(prior,k,30))}</td></tr>`;}).join('')}</tbody></table><p>越線比例 ${ratio(r)===null?'—':fmt(ratio(r)*100)+'%'}</p><p class="caption record-copy"></p>`:`<p>${date>taipeiDate()?'尚未到來':'沒有觀測紀錄；不計為零。'}</p>`}<p class="caption">公告統計通常為前日 06:00 至當日 06:00。CSV 未提供逐日公告網址，請由官方列表查詢日期。</p><p>${sourceLinks()}</p>`;if(r){
 const note=d.querySelector('.record-copy');
 note.textContent=r.note??'';
 if(r.types)note.append(document.createElement('br'),'來源機型分類：'+r.types);
 note.hidden=!r.note&&!r.types;
}d.querySelector('.close').onclick=()=>d.close();if(!d.open)d.showModal();}
$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();}});
function table(data){return `<details><summary>查看資料表（${data.length} 日）</summary><div class="tablewrap"><table><thead><tr><th>公告日期</th>${fields.map(k=>`<th>${labels[k]}（${units[k]}）</th>`).join('')}</tr></thead><tbody>${data.map(r=>`<tr><td><button data-date="${r.date}">${r.date}</button></td>${fields.map(k=>`<td>${fmt(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;}
function bindDates(){document.querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>showDetail(b.dataset.date));}
function calendarMarkup(y,end='12-31'){
 const prefix=`${y}-${String(calendarMonth+1).padStart(2,'0')}`;
 const dates=daysOfYear(y).filter(date=>date.startsWith(prefix));
 const offset=(new Date(dates[0]+'T00:00Z').getUTCDay()+6)%7;
 const a=period(rows,y,end),stats=summary(a,key),today=taipeiDate();
 return `<section class="calendar-page" aria-label="${y} 年 ${calendarMonth+1} 月">
  <div class="pagehead"><h2>${y}</h2><span class="muted">${stats.days} 有效日 · 年累計 ${unit(stats.total,key)} · 年日均 ${fmt(stats.average)}</span></div>
  <div class="calendar">
   ${[...'一二三四五六日'].map(d=>`<span class="weekday">${d}</span>`).join('')}
   ${'<span></span>'.repeat(offset)}
   ${dates.map(date=>{
    const r=map.get(date),v=r?.[key]??null,event=eventOf(date);
    const outside=date.slice(5)>end, future=date>today;
    const color=outside||future?'future':v===null?'missing':'l'+level(v,key);
    const description=outside?'比較期間外':future?'尚未到來':v===null?'缺資料':labels[key]+' '+unit(v,key);
    return `<button class="day ${color} ${date===db.latest?'latest':''} ${event?'ev-day':''}" data-day="${date}" aria-label="${date}，${description}${event?'，'+event.name:''}" title="${description}">${Number(date.slice(8))}</button>`;
   }).join('')}
  </div>
  <div class="preview" data-preview="${y}" aria-live="polite"></div>
 </section>`;
}
function turnMonth(delta,focus){
 const newMonth=calendarMonth+delta;
 const newYear=year+Math.floor(newMonth/12);
 if(!years.includes(newYear))return;
 year=newYear;
 calendarMonth=(newMonth+12)%12;
 if(year===years[0])compare=false;
 renderCalendar();
 const target=document.getElementById(focus);
 (target&&!target.disabled?target:$('#calendar-book')).focus({preventScroll:true});
}
function bindBook(){
 const book=$('#calendar-book');
 let start;
 book.onpointerdown=e=>{if(e.isPrimary)start={x:e.clientX,y:e.clientY};};
 book.onpointercancel=()=>{start=null;};
 book.onpointerleave=e=>{if(e.pointerType==='mouse')start=null;};
 book.onpointerup=e=>{
  if(!e.isPrimary||!start)return;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  start=null;
  if(Math.abs(dx)<pageSwipeDistance||Math.abs(dx)<=Math.abs(dy))return;
  book.addEventListener('click',event=>event.stopImmediatePropagation(),{capture:true,once:true});
  turnMonth(dx<0?1:-1,'calendar-book');
 };
 book.onkeydown=e=>{
  if(e.target!==book||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  turnMonth(e.key==='ArrowRight'?1:-1,'calendar-book');
 };
 $('#prev-month').onclick=()=>turnMonth(-1,'prev-month');
 $('#next-month').onclick=()=>turnMonth(1,'next-month');
 $('#prev-month').disabled=year===years[0]&&calendarMonth===0;
 $('#next-month').disabled=year===years.at(-1)&&calendarMonth===11;
}
function legend(){const ts=thresholds[key],ranges=['0',...ts.map((t,i)=>i===ts.length-1?t+'+':`${t}–${ts[i+1]-1}`)];return `<div class="legend">${ranges.map((v,i)=>`<span><i class="swatch l${i}"></i>${v} ${units[key]}</span>`).join('')}<span><i class="swatch missing"></i>缺資料</span><span><i class="swatch future"></i>未到／期間外</span><span><i class="swatch event-swatch"></i>具名軍演</span></div>`;}
function renderCalendar(){const end=compare&&year===Number(db.latest.slice(0,4))?db.latest.slice(5):'12-31';const a=period(rows,year,end);main.innerHTML=`<h2 class="sr-only">活動年曆</h2><div class="pagehead">${yearControls()}${shares()}</div><div class="toolbar"><span class="spacer"></span>${metricControls()}<button id="compare" aria-pressed="${compare}" ${year===years[0]?'disabled':''}>與前一年比較</button></div><form id="search" novalidate class="toolbar"><input id="date-search" type="text" placeholder="YYYY-MM-DD" required aria-label="日期，格式 YYYY-MM-DD"><button class="icon-button" aria-label="查詢日期" title="查詢日期">${icon('search')}</button></form>${compare?`<p class="caption">比較截止 ${end}</p>`:''}<div class="month-turn toolbar">${ib('left','上個月','prev-month')}<strong>${calendarMonth+1} 月</strong>${ib('right','下個月','next-month')}</div>
 <div id="calendar-book" class="calendar-book ${compare?'spread':''}" tabindex="0" aria-label="月曆">${calendarMarkup(year,end)}${compare&&year>years[0]?calendarMarkup(year-1,end):''}</div>${legend()}${yearStory()}${table(a)}`;
 bindBook();bindYears(()=>{if(year===years[0])compare=false;renderCalendar();});bindMetric(renderCalendar);$('#compare').onclick=()=>{compare=!compare;renderWithFocus(renderCalendar,'#compare');};$('#search').onsubmit=e=>{e.preventDefault();const d=$('#date-search').value;if(!daysOfYear(Number(d.slice(0,4))).includes(d)){toast('請輸入有效日期');return;}if(!years.includes(Number(d.slice(0,4)))){toast('日期超出資料涵蓋年份');return;}year=Number(d.slice(0,4));calendarMonth=Number(d.slice(5,7))-1;if(year===years[0])compare=false;renderCalendar();$('#date-search').value=d;$('#date-search').focus();showDetail(d);};document.querySelectorAll('[data-day]').forEach(b=>{const preview=()=>{const r=map.get(b.dataset.day),p=document.querySelector(`[data-preview="${b.dataset.day.slice(0,4)}"]`);p.textContent=b.dataset.day+' · '+(r?fields.map(k=>labels[k]+' '+unit(r[k],k)).join('　'):'沒有觀測紀錄')+(eventOf(b.dataset.day)?'　· '+eventOf(b.dataset.day).name:'');};b.onpointerenter=preview;b.onfocus=preview;b.onclick=()=>showDetail(b.dataset.day);b.onkeydown=e=>{const delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:7,ArrowUp:-7}[e.key];if(delta){e.preventDefault();const d=new Date(b.dataset.day+'T00:00Z');d.setUTCDate(d.getUTCDate()+delta);document.querySelector(`[data-day="${d.toISOString().slice(0,10)}"]`)?.focus();}};});bindDates();bindShare();}
function chartMeans(){return Object.fromEntries(['aircraft_total','median_line_cross'].map(k=>[k,average(rows.slice(0,-1),k,30)]));}
const eventMarks=()=>events.map(e=>({...e,peak:eventPeak(rows,e)?.date}));
function trend(data){return trendChart(data,{mode:chartMode,visible:chartVisible,means:chartMeans(),showMeans,selected:chartSelected,smooth:data.length>120,events:eventMarks()});}
function bindTrend(data){
 const update=()=>{
  document.querySelector('.trend-scroll').innerHTML=trend(data);
  $('#chart-mode-note').textContent=chartMode==='line'?'缺值斷線':'越線為共機的一部分；× 為缺值';
  const means=chartMeans();$('#mean-values').textContent='虛線：最新公告前 30 有效日均 · '+chartVisible.map(k=>labels[k]+' '+fmt(means[k])+' 架次').join(' · ');
  const r=data.find(r=>r.date===chartSelected);
  $('#chart-readout').textContent=say(r);
  $('#chart-detail').disabled=!r;
  $('#chart-date-slider').value=Math.max(0,data.findIndex(r=>r.date===chartSelected));
  $('#chart-date-slider').setAttribute('aria-valuetext',chartSelected||'未選日期');
  document.querySelectorAll('[data-chart-date]').forEach(b=>b.onclick=()=>{chartSelected=b.dataset.chartDate;update();});
 };
 if(!data.some(r=>r.date===chartSelected))chartSelected=data.at(-1)?.date;
 const box=document.querySelector('.trend-scroll'),readout=$('#chart-readout');
 const say=r=>r?r.date+' · 共機 '+fmt(r.aircraft_total)+' 架次 · 越線 '+fmt(r.median_line_cross)+' 架次'+(eventOf(r.date)?' · '+eventOf(r.date).name:''):'選取日期查看數據';
 box.onpointerover=e=>{const h=e.target.closest?.('[data-chart-date]');const line=box.querySelector('.hover-line');if(!h||!line)return;const cx=Number(h.getAttribute('x'))+Number(h.getAttribute('width'))/2;line.setAttribute('x1',cx);line.setAttribute('x2',cx);line.setAttribute('visibility','visible');readout.textContent=say(data.find(r=>r.date===h.dataset.chartDate));readout.classList.add('hovering');};
 box.onpointerleave=()=>{box.querySelector('.hover-line')?.setAttribute('visibility','hidden');readout.classList.remove('hovering');readout.textContent=say(data.find(r=>r.date===chartSelected));};
 document.querySelectorAll('[data-chart-mode]').forEach(b=>b.onclick=()=>{chartMode=b.dataset.chartMode;document.querySelectorAll('[data-chart-mode]').forEach(x=>x.setAttribute('aria-pressed',x===b));update();});
 document.querySelectorAll('[data-chart-series]').forEach(b=>b.onclick=()=>{const k=b.dataset.chartSeries;if(chartVisible.includes(k)){if(chartVisible.length===1){toast('至少保留一個指標');return;}chartVisible=chartVisible.filter(x=>x!==k);}else chartVisible.push(k);b.setAttribute('aria-pressed',chartVisible.includes(k));update();});
 $('#mean-toggle').onclick=()=>{showMeans=!showMeans;$('#mean-toggle').setAttribute('aria-pressed',showMeans);$('#mean-values').hidden=!showMeans;update();};
 $('#chart-date-slider').oninput=e=>{chartSelected=data[Number(e.target.value)].date;update();};
 $('#chart-detail').onclick=()=>showDetail(chartSelected);
 document.querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>{chartSelected=b.dataset.date;update();showDetail(chartSelected);});
 update();
}
function hero(latest){
 const v=verdict(rows,latest.date), ev=eventOf(latest.date);
 return `<section class="desk" aria-label="最新公告">
  <div class="desk-body">
   <div class="instrument">${deskArt}<div class="keeper-row">
    <button type="button" id="keeper" aria-label="和觀測員說話">${keeper}</button>
    <span class="bubble" id="keeper-line" aria-live="polite">${deskLines[0]}</span>
   </div></div>
   <div class="report">
    <div class="pagehead"><time datetime="${latest.date}">${latest.date}</time>${shares()}</div>
    ${metrics(latest)}
    <div class="report-context">
     ${v.tone?`<span class="stamp">${v.tone.label}</span><span>過去一年有 ${v.more}／${v.days} 天共機架次更高</span>`:'<span>共機資料缺漏</span>'}
     ${ev?`<span class="report-event">${ev.name}</span>`:''}
    </div>
    <div class="report-actions"><button class="primary" id="latest-detail">當日詳情</button>${ib('down','查看趨勢','to-trends')}</div>
   </div>
  </div>
  <div class="desk-edge" aria-hidden="true"></div>
 </section>`;
}
function bindDesk(latest){
 let line=0;
 const npc=$('#keeper');
 npc.onclick=()=>{
  line=(line+1)%deskLines.length;
  $('#keeper-line').textContent=deskLines[line];
  clickSound();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   npc.animate([{transform:'none'},{transform:'translateY(-6px)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,1.6,.5,1)'});
  }
 };
 $('#latest-detail').onclick=()=>showDetail(latest.date);
 $('#to-trends').onclick=()=>{
  $('#trends').focus({preventScroll:true});
  $('#trends').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
}
function strip(v){const vals=v.year.map(r=>r.aircraft_total).sort((a,b)=>a-b),q=p=>vals[Math.min(vals.length-1,Math.floor(vals.length*p))],cap=Math.max(v.value,q(.99))+2,X=n=>20+Math.min(n,cap)/cap*960;const counts=new Map();vals.forEach(n=>{const k=Math.min(n,cap);counts.set(k,(counts.get(k)||0)+1);});const mx=Math.max(...counts.values()),w=Math.max(2,960/cap-1);const zones=[[0,q(.25),'偏少'],[q(.25),q(.75),'一般'],[q(.75),q(.95),'偏多'],[q(.95),cap,'極高']];return `<svg class="strip" viewBox="0 0 1000 124" role="img" aria-label="過去一年每日共機架次分布，今天 ${v.value} 架次落在${v.tone.label}區"><g class="zones">${zones.map(([a,b,l],i)=>`<rect class="zone z${i}" x="${X(a)}" y="22" width="${Math.max(0,X(b)-X(a))}" height="66"/><text x="${(X(a)+X(b))/2}" y="106" text-anchor="middle">${l}</text>`).join('')}</g>${[...counts].map(([n,c])=>`<rect class="bin" x="${X(n)-w/2}" y="${88-c/mx*60}" width="${w}" height="${c/mx*60}"><title>${n>=cap?'≥'+cap:n} 架次：${c} 天</title></rect>`).join('')}<g class="today"><line x1="${X(v.value)}" x2="${X(v.value)}" y1="16" y2="90"/><circle cx="${X(v.value)}" cy="16" r="6"/><text x="${X(v.value)}" y="4" text-anchor="${X(v.value)>900?'end':X(v.value)<100?'start':'middle'}">今天 ${v.value}</text></g><text x="20" y="122">0</text><text x="980" y="122" text-anchor="end">${cap}+ 架次</text></svg>`;}
function timeline(){return `<section class="panel"><h2>具名軍演</h2><div class="events">${events.map(e=>{const p=eventPeak(rows,e);if(!p)return '';const prior=rows.filter(r=>r.date<e.start&&r.aircraft_total!==null).slice(-90).map(r=>r.aircraft_total).sort((a,b)=>a-b),base=prior[Math.floor(prior.length/2)]||1,times=p.aircraft_total/base;return `<button class="event" data-event-date="${p.date}"><span class="ev-date">${e.start===e.end?e.start:e.start+' ～ '+e.end.slice(5)}</span><strong>${e.name}</strong><span class="ev-num"><b>${p.aircraft_total}</b> 架次<small>約平常的 ${times.toFixed(0)} 倍</small></span><span class="ev-bar"><i style="width:${Math.min(100,p.aircraft_total/153*100)}%"></i></span><span class="ev-bg">${e.bg}</span></button>`;}).join('')}</div></section>`;}

function renderDaily(){const latest=rows.at(-1),v=verdict(rows,latest.date);const cutoff=new Date(latest.date+'T00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()-range+1);const start=range===Infinity?rows[0].date:cutoff.toISOString().slice(0,10);const data=[];for(let d=new Date(start+'T00:00Z');d.toISOString().slice(0,10)<=latest.date;d.setUTCDate(d.getUTCDate()+1)){const date=d.toISOString().slice(0,10);data.push(map.get(date)||{date,...Object.fromEntries(fields.map(k=>[k,null]))});}const end=year===Number(db.latest.slice(0,4))?db.latest.slice(5):'12-31',a=monthly(rows,year,key,end),b=monthly(rows,year-1,key,end),mx=Math.max(1,...[...a,...b].map(x=>monthMode==='total'?x.total:x.average||0));main.innerHTML=`${hero(latest)}<div class="daily-pages"><section class="panel" id="trends" tabindex="-1"><h2>過去一年共機架次分布</h2>${v.tone?strip(v):''}</section><div class="highlights">${highlights(rows,latest.date).map(h=>`<button class="highlight tone-${h.tone}" ${h.date?`data-hl-date="${h.date}"`:'disabled'}><span class="hl-title">${h.title}</span><strong>${h.value}</strong><span class="hl-text">${h.text}</span></button>`).join('')}</div><section class="panel"><h2>當日與近期均值</h2>${metrics(latest,true)}</section><section class="panel"><div class="pagehead"><h2 class="chart-title">${metricIcon('aircraft_total')}每日架次</h2><div class="group">${[30,90,365,Infinity].map(n=>`<button data-range="${n}" aria-pressed="${range===n}">${n===Infinity?'全部':n===365?'一年':n+' 天'}</button>`).join('')}</div></div><div class="toolbar chart-options"><div class="group" aria-label="圖表種類"><button data-chart-mode="line" aria-pressed="${chartMode==='line'}">折線</button><button data-chart-mode="bars" aria-pressed="${chartMode==='bars'}">長條</button></div><div class="legend"><button data-chart-series="aircraft_total" aria-pressed="${chartVisible.includes('aircraft_total')}">${metricIcon('aircraft_total')}<i class="swatch" style="background:var(--green)"></i>共機</button><button data-chart-series="median_line_cross" aria-pressed="${chartVisible.includes('median_line_cross')}">${metricIcon('median_line_cross')}<i class="swatch" style="background:var(--accent)"></i>逾越中線</button><button id="mean-toggle" aria-pressed="${showMeans}">平均線</button><span id="chart-mode-note">${chartMode==='line'?'缺值斷線':'越線為共機的一部分；× 為缺值'}</span></div></div><p id="mean-values" class="caption" ${showMeans?'':'hidden'}>虛線：最新公告前 30 有效日均 · 共機 ${fmt(chartMeans().aircraft_total)} · 越線 ${fmt(chartMeans().median_line_cross)} 架次</p><div class="trend-scroll">${trend(data)}</div><div class="chart-date-control"><label for="chart-date-slider">日期</label><input id="chart-date-slider" type="range" min="0" max="${data.length-1}" aria-label="圖表日期"><button id="chart-detail">詳情</button></div><div id="chart-readout" class="preview" aria-live="polite"></div>${table(data)}</section>${timeline()}<div class="twocol"><section class="panel"><div class="pagehead"><h2>每月比較</h2>${yearControls()}</div><div class="toolbar">${metricControls()}<button id="month-mode">${monthMode==='total'?'月累計':'有效日均'}</button></div><div class="legend"><span><i class="swatch" style="background:#0078BF"></i>${year} 年</span><span><i class="swatch" style="background:#b3d3e5"></i>${year-1} 年</span><span>同期截止 ${end}</span></div><svg class="chart" viewBox="0 0 500 210" role="img" aria-label="各月${labels[key]}比較，下方提供完整表格">${a.map((s,i)=>{const v=monthMode==='total'?s.total:s.average||0,t=monthMode==='total'?b[i].total:b[i].average||0;return `<rect x="${i*40+14}" y="${170-v/mx*140}" width="13" height="${v/mx*140}" fill="#0078BF"/><rect x="${i*40+28}" y="${170-t/mx*140}" width="13" height="${t/mx*140}" fill="#b3d3e5"/><text x="${i*40+20}" y="193">${i+1}</text>`;}).join('')}</svg><details><summary>每月數值與有效日數</summary><div class="tablewrap"><table><tr><th>月</th><th>${year} 值／日數</th><th>${year-1} 值／日數</th></tr>${a.map((s,i)=>`<tr><td>${i+1}</td><td>${fmt(s.days?(monthMode==='total'?s.total:s.average):null)} / ${s.days}</td><td>${fmt(b[i].days?(monthMode==='total'?b[i].total:b[i].average):null)} / ${b[i].days}</td></tr>`).join('')}</table></div></details></section><section class="panel"><h2>每日共機分布</h2><p class="caption">${year} · 截至 ${end} · ${period(rows,year,end).filter(r=>r.aircraft_total!==null).length} 有效日</p>${distribution(period(rows,year,end))}</section></div></div>`;
 bindDesk(latest);document.querySelectorAll('[data-hl-date],[data-event-date]').forEach(b=>b.onclick=()=>showDetail(b.dataset.hlDate||b.dataset.eventDate));document.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{range=Number(b.dataset.range);renderWithFocus(renderDaily,`[data-range="${range}"]`);});bindYears(renderDaily);bindMetric(renderDaily);$('#month-mode').onclick=()=>{monthMode=monthMode==='total'?'average':'total';renderWithFocus(renderDaily,'#month-mode');};bindTrend(data);bindShare();}
function distribution(a){const bins=[[0,0],[1,9],[10,19],[20,39],[40,79],[80,Infinity]],counts=bins.map(([lo,hi])=>a.filter(r=>r.aircraft_total!==null&&r.aircraft_total>=lo&&r.aircraft_total<=hi).length),max=Math.max(1,...counts);return `<div>${bins.map(([lo,hi],i)=>`<div style="display:grid;grid-template-columns:56px 1fr 60px;gap:12px;align-items:center;margin:18px 0;font-size:13px"><span>${hi===Infinity?'80+':lo===hi?lo:lo+'–'+hi}</span><div style="height:21px;background:#e8e4dc"><div style="height:100%;width:${counts[i]/max*100}%;background:var(--green)"></div></div><span>${counts[i]} 日</span></div>`).join('')}</div><p class="caption">區間單位：架次；不含缺值。</p>`;}
const compactSignal=matchMedia('(max-width: 710px)');
document.addEventListener('fullscreenchange',()=>{if(view==='signal'&&db)paintSignal();});
compactSignal.addEventListener('change',()=>{if(view==='signal'&&db)paintSignal();});
function art(r,compact=false){
 if(!r||fields.every(k=>r[k]===null))return `<svg class="art art-gap" viewBox="0 0 480 210" role="img" aria-label="資料缺口"><path d="M30 108h140m140 0h140" stroke="#0078BF" stroke-width="2" stroke-dasharray="8 12"/><text x="240" y="113" fill="#6b6760" text-anchor="middle">資料缺口</text></svg>`;
 const {aircraft_total:total,median_line_cross:cross,ships_total:ships}=r, fraction=ratio(r);
 const disc=compact?'translate(-165 242) scale(.72)':'';
 const fleet=compact?'translate(0 -54)':'';
 const viewBox=compact?'0 0 520 470':'0 0 1000 390';
 return `<svg class="art ${compact?'art-compact':''}" viewBox="${viewBox}" role="img" aria-label="抽象資料編碼：共機 ${fmt(total)} 架次、越線 ${fmt(cross)} 架次、艦艇 ${fmt(ships)} 艘">
  <defs><clipPath id="disc"><circle cx="740" cy="165" r="135"/></clipPath></defs>
  ${compact?'':'<path d="M510 25v330" stroke="#0078BF" stroke-opacity=".3"/>'}
  <g transform="${disc}">
   <circle cx="740" cy="165" r="135" fill="#e8e4dc"/>
   ${fraction!==null?`<rect x="605" y="${300-fraction*270}" width="270" height="${fraction*270}" fill="#FF48B0" clip-path="url(#disc)"/>`:''}
   <text fill="#24221f" font-size="44" font-weight="400" x="740" y="178" text-anchor="middle">${fraction===null?'—':Math.round(fraction*100)+'%'}</text>
   <text fill="#24221f" font-size="${compact?22:16}" x="740" y="210" text-anchor="middle">越線比例</text>
  </g>
  <text class="art-label" fill="#6b6760" x="36" y="26">共機 ${fmt(total)} 架次</text>
  ${signalMarks(total,signalShape)}
  <g transform="${fleet}">
   <text class="art-label" fill="#6b6760" x="36" y="316">艦艇 ${fmt(ships)} 艘</text>
   ${shipMarks(ships,signalShape,compact?8:36)}
  </g>
 </svg>`;
}
function yearStory(){const end=year===Number(db.latest.slice(0,4))?db.latest.slice(5):'12-31',partial=end!=='12-31',a=summary(period(rows,year,end),key),b=year>years[0]?summary(period(rows,year-1,end),key):null;if(!a.days)return '';const u=units[key],ms=monthly(rows,year,key,end).map((m,i)=>({m:i+1,...m})).filter(m=>m.days>=10),hi=ms.reduce((p,m)=>!p||m.average>p.average?m:p,null),lo=ms.reduce((p,m)=>!p||m.average<p.average?m:p,null),ch=b?.days&&b.average?100*(a.average/b.average-1):null,evs=events.filter(e=>e.start.startsWith(String(year))),pe=a.peak&&eventOf(a.peak.date);const lines=[`${year} 年${partial?`（截至 ${end.replace('-','/')}）`:''}${labels[key]}平均每天 <b>${fmt(a.average)} ${u}</b>${ch===null?'':`，比 ${year-1} 年同期<b class="${ch>=0?'accent':'calm'}">${Math.abs(ch)<5?'差不多':(ch>0?'多 ':'少 ')+Math.abs(ch).toFixed(0)+'%'}</b>`}。`,hi&&lo&&hi!==lo?`最忙是 <b>${hi.m} 月</b>（每天 ${fmt(hi.average)} ${u}），最安靜是 <b>${lo.m} 月</b>（每天 ${fmt(lo.average)} ${u}）。`:'',a.peak?`單日最高是 <button class="inline" data-date="${a.peak.date}">${a.peak.date}</button> 的 <b>${fmt(a.peak[key])} ${u}</b>${pe?`，正值${pe.name}`:''}。`:''];return `<section class="year-story"><p>${lines.join('')}</p>${evs.length?`<div class="toolbar">${evs.map(e=>`<button class="chip" data-date="${eventPeak(rows,e)?.date||e.start}">${e.name} · ${e.start.slice(5).replace('-','/')}</button>`).join('')}</div>`:`<p class="muted">這一年沒有具名的環台軍演。</p>`}</section>`;}
function jumps(){const evs=events.filter(e=>e.start.startsWith(String(year))&&eventPeak(rows,e)),s=summary(period(rows,year),'aircraft_total');if(!s.peak&&!evs.length)return '';return `<div class="jumps toolbar">${evs.map(e=>`<button class="chip" data-jump="${eventPeak(rows,e).date}">${e.name}</button>`).join('')}${s.peak&&!eventOf(s.peak.date)?`<button class="chip" data-jump="${s.peak.date}">${year} 年最高（${s.peak.aircraft_total} 架次）</button>`:''}</div>`;}

function renderSignal(){signalDays=daysOfYear(year).filter(d=>d<=db.latest);if(!signalDays.includes(signalDate))signalDate=signalDays.at(-1);main.innerHTML=`<h2 class="sr-only">觀測儀</h2><div class="pagehead">${yearControls()}${shares()}</div><div class="toolbar signal-options"><div class="group" aria-label="觀測儀呈現方式"><button data-signal-shape="square" aria-pressed="${signalShape==='square'}">方塊</button><button data-signal-shape="plane" aria-pressed="${signalShape==='plane'}">圖示</button></div>${ib('latest','最新資料','latest')}${ib('full','全螢幕','fullscreen')}</div><section id="stage" class="signal-stage"><button id="exit-full" class="fullscreen-exit icon-button" type="button" aria-label="離開全螢幕" title="離開全螢幕">${icon('shrink')}</button><h2 id="signal-date"></h2><p id="signal-verdict" class="signal-verdict"></p><p id="signal-event" class="signal-event" hidden></p><div id="art"></div><div id="signal-stats"></div></section><div class="signal-controls">${ib(playing?'pause':'play',playing?'暫停':'播放','play')}<label class="muted" for="timeline">日期</label><input id="timeline" type="range" min="0" max="${signalDays.length-1}" value="${signalDays.indexOf(signalDate)}" aria-label="重播日期"><div class="group" aria-label="播放速度">${playbackSpeeds.map(([n,l])=>`<button data-speed="${n}" aria-pressed="${speed===n}">${l}</button>`).join('')}</div></div>${jumps()}`;bindYears(()=>{playing=false;clearTimeout(timer);signalDate=null;renderSignal();});document.querySelectorAll('[data-signal-shape]').forEach(b=>b.onclick=()=>{signalShape=b.dataset.signalShape;document.querySelectorAll('[data-signal-shape]').forEach(x=>x.setAttribute('aria-pressed',x===b));paintSignal();});$('#latest').onclick=()=>{year=Number(db.latest.slice(0,4));signalDate=db.latest;playing=false;clearTimeout(timer);renderSignal();};$('#play').onclick=()=>{playing=!playing;if(playing&&signalDate===signalDays.at(-1)&&signalDays.length>1){signalDate=signalDays[0];paintSignal();}$('#play').innerHTML=icon(playing?'pause':'play');$('#play').setAttribute('aria-label',playing?'暫停':'播放');if(playing)tick();else clearTimeout(timer);};$('#timeline').oninput=e=>{signalDate=signalDays[Number(e.target.value)];paintSignal();};document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{speed=Number(b.dataset.speed);document.querySelectorAll('[data-speed]').forEach(x=>x.setAttribute('aria-pressed',x===b));});$('#fullscreen').onclick=async()=>{try{if($('#stage').requestFullscreen)await $('#stage').requestFullscreen();else toast('此瀏覽器不支援全螢幕');}catch{toast('無法進入全螢幕');}};$('#exit-full').onclick=()=>document.exitFullscreen?.();document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{playing=false;clearTimeout(timer);$('#play').innerHTML=icon('play');$('#play').setAttribute('aria-label','播放');signalDate=b.dataset.jump;paintSignal();$('#stage').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});});paintSignal();bindShare();}
function paintSignal(){const r=map.get(signalDate);$('#signal-date').textContent=signalDate;const v=verdict(rows,signalDate),ev=eventOf(signalDate);$('#signal-verdict').innerHTML=v.tone?`這天共機活動 <b class="tone-${v.tone.tone}">${v.tone.label}</b>　${v.more===0?"過去一年沒有比這天更多的日子":`過去一年 ${v.days} 天中有 ${v.more} 天比這天多`}`:'這天沒有共機數字';$('#signal-event').hidden=!ev;$('#signal-event').innerHTML=ev?`<b>${ev.name}</b>　${ev.bg}`:'';document.querySelectorAll('[data-jump]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.jump===signalDate));$('#art').innerHTML=art(r,compactSignal.matches&&!document.fullscreenElement);$('#signal-stats').innerHTML=metrics(r);$('#timeline').value=signalDays.indexOf(signalDate);$('#timeline').setAttribute('aria-valuetext',signalDate);}
function tick(){clearTimeout(timer);if(!playing||view!=='signal'||document.hidden)return;timer=setTimeout(()=>{let i=signalDays.indexOf(signalDate);if(i>=signalDays.length-1){playing=false;$('#play').innerHTML=icon('play');$('#play').setAttribute('aria-label','播放');return;}signalDate=signalDays[i+1];paintSignal();tick();},eventOf(signalDate)?speed*3:speed);}
document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('hidden',document.hidden);if(document.hidden)clearTimeout(timer);else if(playing)tick();});
function renderAbout(){main.innerHTML=`<h2 class="sr-only">資料說明</h2><div class="notes"><h2>來源與更新</h2><p>原始資料：${sourceLinks()}。歷史 CSV 由 <a href="https://pla-tracker.skyfaring.net/about">Skyfaring</a> 整理，以 <a href="https://creativecommons.org/licenses/by/4.0/deed.zh-hant">CC BY 4.0</a> 提供；本站重新正規化並計算統計，不是國防部結構化 API。</p><p>涵蓋 ${db.first} 至 ${db.latest}，共 ${db.count} 筆。最後成功取得：${new Date(db.lastSuccess).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'})}（台灣時間）。版本 ${db.version}。${syncStatus?' · '+syncStatus:''}<br><a href="data/records.csv" download>原始 CSV</a> · <a href="data/records.json" download>正規化 JSON</a></p><h2>統計口徑</h2><p>日期為公告日期，通常涵蓋前一天 06:00 至公告當天 06:00。架次指出動次數，不等於不同飛機數量。逾越中線與進入防空識別區皆不等同領空侵犯。活動量不等於戰爭風險。觀測儀每個圖示代表 1 架次或 1 艘，圖示位置是抽象排列。個別演習背景來自公開報導。</p><p>艦艇依整理來源為共艦＋公務船；CSV 無法拆分。機型僅為來源分類，沒有各機型架次。備註保留來源文字；越線指標使用專屬欄位，不從活動空域描述推算。</p><h2>計算方式</h2><p>前 7／30 有效觀測日平均排除當日，逐指標略過缺值；累計僅加總有效值。越線比例＝越線架次÷共機架次，共機為零或欄位缺失時不計。歷史百分位為過去 365 日內、嚴格低於當日值的有效觀測日比例。</p><p>年度比較使用同一月日截止，並列各年有效觀測日數；2022 年僅有部分年度資料。月累計與有效日均可切換。年曆色階跨年固定，藍色深度只代表活動數量，非風險等級。</p><h2>缺值與校正</h2><p>零值、缺資料及未到日期使用不同狀態。缺資料不補零，走勢缺值處斷線，重播保留缺口。每日建議台灣時間 14:00 完整同步 CSV，以納入歷史校正；來源失敗時保留最後成功快取並揭露狀態。</p><p>CSV 沒有原始公告網址，本站提供官方列表供按日期核對；不推測逐日公告連結。第三方整理可能有誤植與後續校正，重要數據請核對原始公告。本站不提供即時航跡或軍事意圖推論。</p></div>`;}
function download(){const exportView=view,exportDate=signalDate,exportYear=year;try{const c=document.createElement('canvas');c.width=1600;c.height=view==='calendar'?(compare?1000:680):1000;const ctx=c.getContext('2d');ctx.fillStyle='#fbfaf6';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#24221f';ctx.font='bold 38px sans-serif';ctx.fillText('台海觀測所',70,75);ctx.font='24px sans-serif';if(view==='calendar'){ctx.fillText(`${year} ${labels[key]} · ${compare?'同期間比較':'年度年曆'}`,70,135);const end=compare&&year===Number(db.latest.slice(0,4))?db.latest.slice(5):'12-31';[year,...(compare?[year-1]:[])].forEach((y,j)=>{ctx.fillStyle='#24221f';ctx.fillText(`${y} · ${period(rows,y,end)[0]?.date||'—'} — ${period(rows,y,end).at(-1)?.date||'—'}`,70,210+j*300);const dates=daysOfYear(y),offset=(new Date(dates[0]+'T00:00Z').getUTCDay()+6)%7;dates.forEach((d,i)=>{const v=map.get(d)?.[key]??null,idx=i+offset,x=70+Math.floor(idx/7)*27,y0=240+j*300+idx%7*27;ctx.fillStyle=d.slice(5)>end||d>taipeiDate()?'#fbfaf6':v===null?'#cfd3dc':calendarColors[level(v,key)];ctx.fillRect(x,y0,22,22);ctx.strokeStyle='#e2ddd0';ctx.strokeRect(x,y0,22,22);if(v===null&&d<=taipeiDate()){ctx.beginPath();ctx.moveTo(x,y0+22);ctx.lineTo(x+22,y0);ctx.strokeStyle='#9aa1b0';ctx.stroke();}});});ctx.fillStyle='#24221f';ctx.font='20px sans-serif';ctx.fillText(`固定色階（${units[key]}）：0 / ${thresholds[key].map((t,i)=>i===4?t+'+':t+'–'+(thresholds[key][i+1]-1)).join(' / ')}；斜線＝缺資料；空框＝未到／期間外`,70,c.height-125);}else{const date=view==='signal'?signalDate:db.latest,r=map.get(date);ctx.fillText(date+' · 公告日期',70,145);fields.forEach((k,i)=>{ctx.font='24px sans-serif';ctx.fillText(labels[k]+(k==='ships_total'?'（含公務船）':''),70+i*510,240);ctx.font='84px sans-serif';ctx.fillText(fmt(r?.[k]),70+i*510,345);ctx.font='22px sans-serif';ctx.fillText(units[k],70+i*510,390);});if(view==='signal'&&r){const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="430" viewBox="0 0 1000 390">${art(r).replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg>`;const blob=new Blob([svg],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{ctx.fillStyle='#f7f4ee';ctx.fillRect(65,440,1470,430);ctx.drawImage(img,80,440,1400,430);URL.revokeObjectURL(url);finish();};img.onerror=()=>{URL.revokeObjectURL(url);toast('圖片產生失敗');};img.src=url;return;}const avg=average(rows.filter(x=>x.date<date),'aircraft_total',30);ctx.font='28px sans-serif';ctx.fillText(`前 30 有效日共機平均：${fmt(avg)} 架次`,70,530);ctx.font='22px sans-serif';ctx.fillText('公告通常統計前日 06:00 至當日 06:00；活動量不代表風險機率。',70,610);}finish();function finish(){ctx.fillStyle='#24221f';ctx.font='20px sans-serif';ctx.fillText('原始資料：國防部 · 資料整理：Skyfaring / CC BY 4.0 · 視覺化：台海觀測所',70,c.height-65);ctx.font='17px sans-serif';ctx.fillText('pla-tracker.skyfaring.net · '+(exportView==='signal'?'抽象資料編碼，不代表實際位置':'資料涵蓋 '+db.first+' — '+db.latest),70,c.height-30);c.toBlob(blob=>{if(!blob){toast('圖片產生失敗');return;}const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=`strait-${exportView}-${exportView==='calendar'?exportYear:exportView==='signal'?exportDate:db.latest}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('已產生 PNG');},'image/png');}}catch{toast('圖片產生失敗');}}
function route(){clearTimeout(timer);clearTimeout(toastTimer);$('#toast').hidden=true;playing=false;view=location.hash.slice(1)||'daily';if(!['daily','calendar','signal','about'].includes(view))view='daily';main.dataset.view=view;$('.back').hidden=view==='daily';document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});({daily:renderDaily,calendar:renderCalendar,signal:renderSignal,about:renderAbout}[view])();}
try{const response=await fetch('data/records.json');if(!response.ok)throw Error();db=await response.json();rows=db.records;map=new Map(rows.map(r=>[r.date,r]));years=[...new Set(rows.map(r=>Number(r.date.slice(0,4))))];const p=new URLSearchParams(location.search);year=years.includes(Number(p.get('year')))?Number(p.get('year')):years.at(-1);if(fields.includes(p.get('metric')))key=p.get('metric');signalDate=p.get('date')||db.latest;if(['plane','square'].includes(p.get('shape')))signalShape=p.get('shape');const month=Number(p.get('month'));calendarMonth=Number.isInteger(month)&&month>=1&&month<=12?month-1:Number(db.latest.slice(5,7))-1;try{const s=await(await fetch('data/status.json')).json();if(!s.ok)syncStatus='最近同步失敗，使用最後成功資料';}catch{syncStatus='無法讀取同步狀態';}window.addEventListener('hashchange',()=>{route();main.scrollTop=0;main.focus({preventScroll:true});});route();}catch{main.innerHTML=`<div class="failure" role="status">${keeper}<p class="bubble">紀錄還沒送到呢。</p><button class="primary" id="retry">重新載入</button></div>`;$('#retry').onclick=()=>location.reload();}

