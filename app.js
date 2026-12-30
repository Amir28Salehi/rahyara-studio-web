import {pagesHost,pagesApi} from './config.js';
import {chatUI} from './chat-ui.js?v=night2';
import {studioAlerts,studioTimer} from './studio-live.js?v=night1';
import {projectCharts} from './insights.js?v=1';
import {fa,jalali,stamp} from './dates.js';
import {TYPES,DAYS,PRIORITY,steps,allSlots,eligible,checked,progress,ready,sortTasks,other,today,daysAfter,weekday,calendarMonth,historical,revisionFor,revisionKey,revisionBlock,videoWait,bulkSlots,canUndo,forecastDays} from './workflow.js?v=planning1';
import {occurrence,repeatUnits,taskModes} from './personal-tasks.js?v=planning1';
const $=s=>document.querySelector(s), app=$('#app'), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const hosted=location.hostname===pagesHost,key='rahyara-studio-v3';let token=hosted?sessionStorage.getItem(key)||'':'';
function session(t){token=t;if(hosted){if(t)sessionStorage.setItem(key,t);else sessionStorage.removeItem(key);}}
async function request(path,method='GET',body){const form=body instanceof FormData;let r;try{r=await fetch((hosted?pagesApi:'/api')+path,{method,credentials:hosted?'omit':'same-origin',headers:{...(body&&!form?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},body:form?body:body?JSON.stringify(body):undefined});}catch{throw Error('اتصال به سرور برقرار نشد. دسترسی به آدرس API را بررسی کنید.');}if(!r.ok){const j=await r.json().catch(()=>({}));throw Object.assign(Error(j.error||'درخواست انجام نشد.'),{status:r.status});}return r;}
async function api(path,method='GET',body){return (await request(path,method,body)).json();}
let me=null,data={projects:[],tasks:[],prefs:{},notices:[],unread:0},bell=false,calendar=null,busy=false,toastId,chatUnread=0;
let noticeIds=null;
const alerts=studioAlerts({toast}),timer=studioTimer({fa,alerts});
const chat=chatUI({api,esc,fa,stamp,error,onMessage:()=>alerts.announce('پیام تازه در گفت‌وگو دارید.','chat'),onUnread:n=>{chatUnread=n;if(me){for(const el of app.querySelectorAll('[data-count=chat]')){el.textContent=fa(n);el.hidden=!n;}}}});
const route=()=>location.hash.slice(1)||'board', name=id=>esc(me?.names[id]||''), project=id=>data.projects.find(p=>p.id===id),task=id=>data.tasks.find(t=>t.id===id);
const btn=(s,action,attrs='',cls='')=>`<button type="button" class="btn ${cls}" data-action="${action}" ${attrs}>${s}</button>`;
const link=(r,s,cls='')=>`<a class="btn ${cls}" href="#${r}">${s}</a>`;
const opts=(map,v)=>Object.entries(map).map(([k,t])=>`<option value="${k}" ${k===v?'selected':''}>${esc(t)}</option>`).join('');
const field=(label,n,v='',attrs='')=>`<label class="field">${label}<input name="${n}" value="${esc(v)}" ${attrs}></label>`;
const pick=(label,n,value='',required=false)=>`<div class="field datefield"><label>${label}<input type="text" tabindex="0" readonly ${required?'aria-required="true"':''} data-date="${n}" value="${esc(jalali(value))}" placeholder="باز کردن تقویم شمسی" aria-haspopup="dialog"></label><input type="hidden" name="${n}" value="${esc(value)}"></div>`;
const priority=v=>`<label class="field">اولویت<select name="priority">${opts(PRIORITY,v||'normal')}</select></label>`;
const empty=s=>`<p class="empty">${s}</p>`, pill=s=>`<span class="pill">${s}</span>`;
const brand=`<div class="brand"><img class="logo" src="./brand.svg" alt="" width="46" height="46"><div><strong>استودیو رهیارا</strong><small>فضای مشترک برنامه‌ریزی</small></div></div>`;
const art=`<div class="hero-art" aria-hidden="true"><i></i><div class="paper"><img src="./brand.svg" alt="" width="37" height="37"><b></b><span></span><span></span><span></span></div><div class="sparkle">✧</div></div>`;
function toast(s,error=false){const t=$('#toast');t.textContent=s;t.classList.toggle('error',error);clearTimeout(toastId);toastId=setTimeout(()=>{t.textContent='';},4600);}
const savedLoginId=a=>`rahyara-studio-${a}`;
function rememberLogin(account,password){if(!window.PasswordCredential||!navigator.credentials?.store)return;try{void navigator.credentials.store(new PasswordCredential({id:savedLoginId(account),password})).catch(()=>{});}catch{}}
function login(msg=''){chat.reset();alerts.reset();timer.reset();noticeIds=null;chatUnread=0;me=null;bell=false;app.innerHTML=`<main class="auth"><div class="auth-intro"><span class="eyebrow">✦ استودیو رهیارا</span><h1>از برنامه‌ریزی<br>تا تحویل پروژه</h1><p class="sub">پروژه‌ها، تحویل کارها و اعلان‌ها در یک فضای مشترک.</p>${art}</div><form class="box stack" data-form="login">${brand}<h2>ورود به پنل</h2><label class="field">حساب<select name="account">${opts({a:'سید امیررضا صالحی امیری',b:'عاطفه میرزایی'},'a')}</select></label><input type="hidden" name="login-id" autocomplete="username" value="${savedLoginId('a')}">${field('رمز اختصاصی','password','','required type="password" autocomplete="current-password" dir="ltr"')}<div><label><input type="checkbox" name="remember" aria-describedby="remember-help"> به خاطر سپردن رمز</label><small class="sub" id="remember-help" style="display:block">فقط روی دستگاه شخصی؛ اگر مرورگر پرسید، گزینهٔ ذخیره را بزنید.</small></div><div class="err" role="alert">${esc(msg)}</div><button class="btn primary">ورود به استودیو</button></form></main>`;}
let theme='classic';
try{const saved=localStorage.getItem('rahyara-studio-theme');if(['navy','dark','blue'].includes(saved))theme='dark';}catch{}
function applyTheme(v){theme=v;document.documentElement.dataset.theme=v;document.querySelector('meta[name=theme-color]').content=v==='dark'?'#141414':'#f0ebff';}
applyTheme(theme);
const nav=[['board','پروژه‌ها'],['mine','کارهای من'],['peer','کارهای همکار'],['tasks','کارهای مستقیم'],['blog','برنامه بلاگ'],['chat','گفت‌وگو'],['notices','اعلان‌ها'],['timer','۲۰–۲۰–۲۰'],['archive','بایگانی']];
const pendingFor=who=>data.tasks.filter(t=>t.recipient===who&&!t.completed);
const readyCount=who=>data.projects.reduce((total,p)=>total+ready(p).filter(r=>r.owner===who).length,0)+pendingFor(who).length+(who===me.user?(data.personal||[]).filter(t=>!t.completed&&occurrence(t,data.day||today())<=(data.day||today())).length:0);
function navLinks(mobile=false){const counts={mine:readyCount(me.user),peer:readyCount(other(me.user)),tasks:data.tasks.filter(t=>!t.completed&&(t.sender===me.user||t.recipient===me.user)).length,notices:data.unread,chat:chatUnread};return nav.map(([r,t])=>{
 const current=route().split('/')[0]===r;
 return `<a class="btn ${mobile?'tiny ':''}${current?'active':''}" href="#${r}" ${current?'aria-current="page"':''}><span>${t}</span>${r in counts?`<span class="nav-count" data-count="${r}" ${counts[r]?'':r==='chat'?'hidden':'data-zero'}>${fa(counts[r])}</span>`:''}</a>`;
 }).join('');}
const themeSwitch=()=>`<button type="button" class="theme-switch" role="switch" aria-checked="${theme==='dark'}" aria-label="حالت شب" title="حالت شب" data-action="theme"><span class="theme-track" aria-hidden="true"><span>☀</span><span>☾</span><i></i></span></button>`;
const driveLink=`<a class="btn drive-link" href="https://drive.google.com/drive/folders/105pyFd-XhdgyOSbTbwQ3RL7XCsH6Cibp" target="_blank" rel="noopener noreferrer"><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#0F9D58" d="M8 2h7L6 18l-5-1z"/><path fill="#F4B400" d="M8 2h7l8 14-6 1z"/><path fill="#4285F4" d="M1 17l5-2h17l-4 7H4z"/><path fill="#0066DA" d="M4 22l2-7-5 2z"/><path fill="#EA4335" d="M17 15l2 7 4-7z"/><path fill="#00832D" d="m8 2 3.5 6L15 2z"/></svg><span>گوگل درایو</span><span class="drive-arrow" aria-hidden="true">↗</span></a>`;
const readAll=()=>btn('خواندن همه اعلان‌ها','readall',data.unread?'':'disabled','tiny read-all');
function noticeList(list){return list.map(n=>{
 const target=n.project&&project(n.project)?'p/'+n.project:n.task&&task(n.task)?'tasks/'+n.task:'notices';
 return `<a href="#${esc(target)}" class="notice-row ${n.seen?'':'unread'}" data-notice="${esc(n.id)}"><span class="notice-dot" aria-hidden="true"></span><div class="notice-text"><strong>${esc(n.title)}</strong><p>${esc(n.detail)}</p><small>${stamp(n.created)}</small></div><span class="notice-arrow" aria-hidden="true">←</span></a>`;
 }).join('')||empty('اعلانی نیست.');}
function bellContent(){return bell?`<section class="bell-window box" aria-label="اعلان‌های اخیر"><div class="bell-heading"><strong>اعلان‌های اخیر</strong><div class="row">${readAll()}${link('notices','همه اعلان‌ها','tiny')}</div></div><div class="notice-list">${noticeList(data.notices.slice(0,5))}</div></section>`:'';}
function updateBell(){const b=$('#unread-count');if(b){b.hidden=!data.unread;b.textContent=fa(data.unread);}const d=$('#bell-content');if(d)d.innerHTML=bellContent();}
function updateNav(){const desktop=$('.nav'),mobile=$('.mobile-nav');if(desktop)desktop.innerHTML=navLinks();if(mobile)mobile.innerHTML=navLinks(true);}
const accountFooter=()=>`${pill(name(me.user))}${btn('<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5m4-12 4 4-4 4m-6-4h13"/></svg><span>خروج</span>','logout','','account-logout')}`;
function shell(content){app.innerHTML=`<div class="shell"><aside class="rail">${brand}<nav class="nav" aria-label="ناوبری اصلی"></nav><div class="railfoot">${accountFooter()}</div></aside><main class="main"><header class="top"><div class="mobilebrand">${brand}</div><div class="desktop eyebrow">${name(me.user)}</div><div class="row top-actions">${driveLink}${themeSwitch()}<div class="bell-wrap">${btn('🔔 <span id="unread-count" class="badge"></span>','bell','aria-label="اعلان‌ها" aria-expanded="'+bell+'"','bell-btn')}<div id="bell-content"></div></div></div></header><nav class="mobile-nav row" aria-label="ناوبری اصلی"></nav><div id="view">${content}</div><div class="mobile-account">${accountFooter()}</div></main></div><a href="#new" class="btn primary project-fab" aria-label="پروژه جدید" title="پروژه جدید">+</a><dialog id="revision-dialog" aria-labelledby="revision-title"></dialog><dialog id="personal-dialog" aria-labelledby="personal-title"></dialog>`;updateNav();updateBell();}
const hero=(t,sub='',decor=false)=>`<section class="hero"><span class="eyebrow">✦ استودیو رهیارا</span><h1>${t}</h1><p class="sub">${sub}</p>${decor?art:''}</section>`;
const meta=(due,prio,time)=>`${pill('اولویت '+PRIORITY[prio])}${due?pill('موعد: '+jalali(due)+(time?' · '+fa(time):'')):''}`;
const overviewPct=(done,total)=>total?Math.floor(done/total*100):0;
const overviewMeter=(done,total,label)=>`<div class="meter" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${overviewPct(done,total)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${overviewPct(done,total)}%"></i></div>`;
const overviewRatio=(done,total)=>total?`${fa(overviewPct(done,total))}٪`:'—';
const overviewStat=(label,value,note)=>`<div class="stat"><span>${label}</span><b>${value}</b><small>${note}</small></div>`;
function overviewSummary(active,day){
 const archives=Object.fromEntries(Object.keys(TYPES).map(type=>[type,(historical[type]?.length||0)+data.projects.filter(p=>p.type===type&&p.archived).length]));
 const courses=['faradars','maktab'].map(type=>{const n=active.filter(({p})=>p.type===type).length;return `${TYPES[type]}: ${fa(n+archives[type])}`;});
 const groups=Object.entries(TYPES).map(([type,label])=>{
  const rows=active.filter(({p})=>p.type===type);
  return {label,count:rows.length,done:rows.reduce((n,r)=>n+r.done,0),total:rows.reduce((n,r)=>n+r.total,0)};
 }).filter(g=>g.count);
 const done=groups.reduce((n,g)=>n+g.done,0),total=groups.reduce((n,g)=>n+g.total,0);
 const overdue=active.filter(({p})=>p.due&&p.due<day).length,todayCount=active.filter(({p})=>p.due===day).length;
 return `<section class="overview-summary" aria-labelledby="overview-title"><h2 id="overview-title">داشبورد مدیریتی</h2><div class="stats overview-stats">
 ${overviewStat('پروژه‌های فعال',fa(active.length),`${fa(todayCount)} پروژه با موعد امروز`)}
 ${overviewStat('تکمیل و بایگانی‌شده',fa(Object.values(archives).reduce((a,b)=>a+b,0)),courses.map(t=>`<span class="stat-breakdown">${t}</span>`).join(''))}
 ${overviewStat('موعد گذشته',fa(overdue),'از پروژه‌های فعال')}
 ${overviewStat('پیشرفت مجموع واحدهای کار',overviewRatio(done,total),total?`${fa(done)} از ${fa(total)} واحد کار تکمیل شده`:'هنوز واحد کاری ثبت نشده')}
 </div>${groups.length?`<section class="box stack" aria-label="پیشرفت به تفکیک نوع پروژه"><h3>پیشرفت به تفکیک نوع پروژه</h3><div class="overview-types">${groups.map(g=>`<div><div class="spread"><strong>${g.label}</strong><b>${overviewRatio(g.done,g.total)}</b></div>${g.total?overviewMeter(g.done,g.total,g.label):''}<small>${fa(g.count)} پروژه فعال · ${g.total?`${fa(g.done)} از ${fa(g.total)} واحد کار`:'بدون واحد کار'}</small></div>`).join('')}</div></section>`:''}</section>`;
}
function overviewCard({p,done,total},day){
 const stages=p.type==='university'?[{label:'تصحیح تمرین‌ها',owner:'b',done,total}]:steps(p).map(s=>{
  const [key,label,owner]=s,slots=allSlots(p,s);return {label,owner,total:slots.length,done:slots.filter(id=>checked(p,key,id)).length};
 });
 const owner=id=>id==='platform'?'تیم پلتفرم':name(id);
 let forecast='';
 if(['maktab','faradars'].includes(p.type)){
  const start=p.start&&p.start>day?p.start:day,remaining=forecastDays(p,start);
  forecast=`<span class="pill project-forecast" title="برآورد روزهای تقویمی بر اساس کارهای باقی‌مانده؛ نه موعد قطعی">پیش‌بینی اتمام: ${jalali(daysAfter(start,remaining))}${remaining?` · ${fa(remaining)} روز کار و انتظار`:''}</span>`;
 }
 const dueState=p.due&&p.due<=day?`<small class="${p.due<day?'negative':'warn'}">${p.due<day?'موعد گذشته':'موعد امروز'}</small>`:'';
 return `<article class="overview-project"><a class="tile" href="#p/${p.id}"><div class="spread">${pill(TYPES[p.type])}${dueState}</div><strong>${esc(p.name)}</strong>${total?overviewMeter(done,total,'پیشرفت پروژه '+p.name):''}<div class="spread"><small>${total?`${fa(done)} از ${fa(total)} واحد کار`:'هنوز واحد کاری ثبت نشده'}</small><b class="positive">${overviewRatio(done,total)}</b></div><div class="row">${meta(p.due,p.priority)}${forecast}</div></a><details class="box fold overview-details" data-stage="overview-${p.id}"><summary>جزئیات پیشرفت مرحله‌ها</summary><div class="stack">${stages.map(s=>`<div class="overview-stage"><div class="spread"><strong>${s.label}</strong><b>${overviewRatio(s.done,s.total)}</b></div><small>${owner(s.owner)} · ${s.total?`${fa(s.done)} از ${fa(s.total)}`:'بدون واحد کار'}</small>${s.total?overviewMeter(s.done,s.total,s.label):''}</div>`).join('')}</div></details></article>`;
}
function board(){
 const day=today(),active=data.projects.filter(p=>!p.archived).map(p=>{const [done,total]=progress(p);return {p,done,total};});
 return hero('پروژه‌ها','پیشرفت و زمان پیش‌بینی‌شدهٔ اتمام پروژه‌ها را در یک نگاه ببینید.',true)+overviewSummary(active,day)+`<h2 class="section">پروژه‌های فعال</h2><div class="tiles">${active.map(row=>overviewCard(row,day)).join('')||empty('هنوز پروژه فعالی ندارید.')}</div>`+projectCharts(active,day,{TYPES,ready,fa,esc,names:me.names});
}
const workMeta=(r,first)=>`<div class="work-meta">${first&&!r.blog?'<span class="work-chip suggested">پیشنهاد اول</span>':''}${r.blog?'':`${r.priority?`<span class="work-chip" data-priority="${esc(r.priority)}">اولویت ${PRIORITY[r.priority]}</span>`:''}${r.due?`<span class="work-chip" data-due="${r.due<today()?'past':r.due===today()?'today':'later'}">موعد: ${jalali(r.due)}${r.time?' · '+fa(r.time):''}</span>`:''}`}</div>`;
const workIcon=(kind)=>`<span class="work-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${{group:'<rect x="5" y="8" width="15" height="12" rx="2"/><path d="M4 15H3V6a2 2 0 0 1 2-2h11M9 12h7m-7 4h4"/>',project:'<path d="M4 7h6l2 2h8v10H4zM8 14h8"/>',direct:'<path d="m4 10 16-6-6 16-3-7zm7 3 9-9"/>',blog:'<path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 8h18c0-1-3-2-3-8m-8 12h4"/>'}[kind]}</svg></span>`;
function workHead(kind,context,label){return `<div class="work-main">${workIcon(kind)}<div class="work-title"><small>${context}</small><h3>${esc(label)}</h3></div></div>`;}
const revisionNote=r=>r?`<div class="revision-note"><strong>نیاز به اصلاح مجدد</strong><p>${esc(r.reason)}</p></div>`:'';
function workRow(r,first){const kind=r.blog?'blog':r.t?'direct':'project',context=r.blog?'یادآور بلاگ':r.t?'کار مستقیم':esc(r.p.name);
 return `<article class="work-card" data-kind="${kind}" ${r.revision?'data-revision':''}><div class="work-card-head">${workHead(kind,context,r.label)}${r.p?link('p/'+r.p.id+(r.revision?'/'+r.key+'/'+r.unit:''),r.revision?'باز کردن کار ←':'باز کردن پروژه ←','tiny work-link'):r.t?link('tasks/'+r.t.id,'باز کردن کار ←','tiny work-link'):'<small>بدون نیاز به ثبت انجام</small>'}</div>${workMeta(r,first)}${revisionNote(r.revision)}</article>`;
}
function workGroup(r,first){const {p,members,label}=r;return `<details class="work-card work-group" data-kind="group" data-stage="work-${esc(p.id)}-${r.key}"><summary><div class="work-card-head">${workHead('group',esc(p.name),label)}<span class="work-expand"><span class="work-total">${fa(members.length)} کار</span><span class="work-chevron" aria-hidden="true"></span></span></div>${workMeta(r,first)}</summary><div class="work-group-body"><div class="spread"><strong>کارهای آماده در این مرحله</strong>${link('p/'+p.id,'باز کردن پروژه ←','tiny work-link')}</div><ol class="work-group-list">${members.map((member,i)=>`<li><span class="work-index" aria-hidden="true">${fa(i+1)}</span><span>${esc(member.label)}</span></li>`).join('')}</ol></div></details>`;}
function personalList(){
 const todayKey=data.day||today();
 const rows=(data.personal||[]).map(t=>({...t,day:occurrence(t,todayKey)})).sort((a,b)=>a.day.localeCompare(b.day)||a.time.localeCompare(b.time)||a.title.localeCompare(b.title,'fa'));
 const card=t=>{
  const later=t.day>todayKey,canTick=t.unit==='once'||!later;
  return `<article class="work-card personal-card" ${t.completed?'data-completed':''}><div class="spread"><label class="row personal-check"><input type="checkbox" data-action="personal-check" data-id="${t.id}" data-day="${t.day}" ${t.completed?'checked':''} ${canTick?'':'disabled'}><strong>${esc(t.title)}</strong></label>${btn('حذف','personal-delete',`data-id="${t.id}" aria-label="حذف: ${esc(t.title)}"`,'tiny danger')}</div><div class="row">${pill(taskModes[t.mode]+': '+jalali(t.day)+(t.time?' · '+faClock(t.time):''))}${pill(t.unit==='once'?'یک‌بار':`هر ${fa(t.frequency)} ${repeatUnits[t.unit]}`)}${t.completed?pill('انجام شد'):t.day<todayKey?'<small class="negative">موعد گذشته</small>':t.day===todayKey?pill('امروز'):''}</div></article>`;
 };
 const open=rows.filter(t=>!t.completed||t.unit!=='once'),done=rows.filter(t=>t.completed&&t.unit==='once');
 return `<section class="work-area personal-area" aria-label="کارهای شخصی"><div class="work-area-head"><div><h2>کارهای شخصی</h2><small class="sub">فقط حساب خودتان این کارها را می‌بیند.</small></div>${btn('+ کار شخصی','personal-open','','primary tiny')}</div><div class="work-feed">${open.map(card).join('')||empty('کار شخصی بازی ندارید.')}</div>${done.length?`<details class="box fold" data-stage="personal-done"><summary>کارهای یک‌بارهٔ انجام‌شده · ${fa(done.length)}</summary><div class="work-feed">${done.map(card).join('')}</div></details>`:''}</section>`;
}
const faClock=s=>s.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
function personalForm(){return `<form class="stack" data-form="personal"><h2 id="personal-title">افزودن کار شخصی</h2>${field('عنوان کار','title','','required maxlength="160" autofocus')}<label class="field">زمان‌بندی<select name="mode">${opts(taskModes,'deadline')}</select></label><div class="inline">${pick('تاریخ','start',today(),true)}${field('ساعت (وقت تهران)','time','','type="time"')}</div><small class="sub">برای زمان ثابت، وارد کردن ساعت لازم است. برای مهلت انجام، اختیاری است.</small><label class="field">تکرار<select name="unit">${opts({once:'یک‌باره',day:'هر چند روز',week:'هر چند هفته',month:'هر چند ماه شمسی'},'once')}</select></label><div data-repeat hidden>${field('فاصلهٔ تکرار','frequency','1','type="number" min="1" max="365"')}<small class="sub">از تاریخ انتخاب‌شده؛ هر نوبت در روز خودش تیک می‌خورد.</small></div><div class="err" role="alert"></div><div class="row"><button class="btn primary">ذخیرهٔ کار</button>${btn('انصراف','personal-close')}</div></form>`;}
function work(who){
 const day=today(),items=[];
 for(const p of data.projects){
  const groups=new Map();
  // ready() follows p.units order, so only sort groups, not their members.
  for(const r of ready(p).filter(r=>r.owner===who)){
   if(r.revision){items.push({...r,p,priority:p.priority,due:p.due});continue;}
   const members=groups.get(r.key)||[];
   members.push(r);
   groups.set(r.key,members);
  }
  for(const [key,members] of groups){
   const item={...members[0],p,priority:p.priority,due:p.due,handoff:['review','final'].includes(key)};
   if(members.length>1){item.members=members;item.label=steps(p).find(s=>s[0]===key)[1];}
   items.push(item);
  }
 }
 items.push(...pendingFor(who).map(t=>({label:t.title,t,due:t.due,time:t.time,priority:t.priority,handoff:true})));
 if(data.prefs[who]?.includes(weekday(day)))items.push({label:'بلاگ رهیارا',blog:true,priority:'low'});
 const list=sortTasks(items,day);
 return hero(who===me.user?'کارهای من':'کارهای همکار',`کارهای آماده ${name(who)}؛ موعد گذشته، کارهای امروز و اولویت بالا زودتر نمایش داده می‌شوند.`)+(who===me.user?personalList():'')+`<section class="work-area" aria-label="فهرست کارهای آماده"><div class="work-area-head"><h2>آمادهٔ انجام</h2><span class="work-total">${fa(list.reduce((n,r)=>n+(r.blog?0:r.members?.length??1),0))} کار</span></div><div class="work-feed">${list.map((r,i)=>r.members?workGroup(r,i===0):workRow(r,i===0)).join('')||empty('کار آماده‌ای پیدا نشد.')}</div></section>`;
}
const projectFields=p=>`${field('عنوان پروژه','name',p?.name,'required maxlength="220"')}${priority(p?.priority)}<div class="inline">${pick('تاریخ شروع','start',p?.start)}${pick('موعد تحویل','due',p?.due)}</div>`;
const unitField=(label='عنوان هر درس در یک خط')=>`<label class="field">${label}<textarea name="units" rows="4" required></textarea></label>`;
function newProject(){return hero('پروژه جدید')+`<form class="box stack create" data-form="project"><label class="field">نوع پروژه<select name="type">${opts(TYPES,'faradars')}</select></label>${projectFields()}<div class="stack" id="type-fields">${typeFields('faradars')}</div><button class="btn primary">ساخت پروژه</button></form>`;}
function typeFields(type){return type==='university'?field('تعداد کل تمرین‌ها','target','','type="number" required min="1" max="10000"'):type==='book'?'<p class="sub">عاطفه فصل‌ها را پس از ساخت پروژه اضافه می‌کند.</p>':`${unitField()}${type==='faradars'?'<label class="row"><input type="checkbox" name="slides"> آماده‌سازی اسلایدها لازم است</label>':''}`;}
function projectView(p){if(!p)return empty('پروژه پیدا نشد.');
 const [n,total]=progress(p);const units=p.type==='book'?'فصل':'درس';const add=p.type!=='university'&&(p.type!=='book'||me.user==='b');
 const gr=p.type==='university'?`<section class="box stack"><h2>${fa(n)} از ${fa(total)} تمرین تصحیح شده</h2>${me.user==='b'?`<form class="inline" data-form="grade" data-id="${p.id}">${field('تعداد تصحیح‌شده تا الان','value',p.archived?n-1:n,`required type="number" min="0" max="${p.archived?total-1:total}"`)}<button class="btn primary">${p.archived?'بازگشایی و ثبت پیشرفت':'ثبت پیشرفت'}</button></form>`:'<p class="sub">وقتی عاطفه همه تمرین‌ها را ثبت کند، برای شما اعلان می‌آید.</p>'}</section>`:'';
 const controls=(s,u)=>{const [k,,owner]=s,done=checked(p,k,u),isReady=eligible(p,s,u),allowed=me.user===owner||owner==='platform',target=revisionKey(p,k),pending=revisionFor(p,k,u);
  if(p.archived)return `<div class="row">${pill(done?'✓ ثبت شد':'ثبت نشده')}${allowed&&canUndo(p,s,u)?btn('برداشتن تیک و بازگشایی','check',`data-id="${p.id}" data-key="${k}" data-unit="${u}" data-done="false"`,'tiny'):''}</div>`;
  return `<div class="row step-actions"><button class="btn tiny step-check" type="button" data-action="check" data-id="${p.id}" data-key="${k}" data-unit="${u}" data-done="${!done}" aria-pressed="${done}" ${!allowed||(!done&&!isReady)?'disabled':''}>${done?'✓ ثبت شد':!isReady?'منتظر مرحله قبلی':owner==='platform'?'ثبت انجام توسط پلتفرم':pending?'ثبت اصلاح و تحویل دوباره':'ثبت انجام'}</button>${target&&!revisionBlock(p,target,u,me.user)?btn('درخواست اصلاح','revision-open',`data-id="${p.id}" data-key="${target}" data-unit="${u}" aria-haspopup="dialog"`,'tiny revision-btn'):''}</div>`;
 };
 const rowAttrs=(s,u)=>`data-step-slot="${s[0]}/${u}" tabindex="-1"`;
 const depends=s=>{const wait=videoWait(p,s[0]);if(wait)return `<small class="muted">${wait}</small>`;const labels=s[4].map(k=>steps(p).find(x=>x[0]===k)?.[1]).filter(Boolean);return labels.length?`<small class="muted">پس از ${labels.join(' و ')}</small>`:'';};
 const row=(s,u)=>`<div class="work-row" ${rowAttrs(s,u)}><div><strong>${u==='-'?s[1]:esc(p.units.find(x=>x.id===u).name)}</strong>${u==='-'?` <small>· ${s[2]==='platform'?'تیم پلتفرم':name(s[2])}</small><br>${depends(s)}`:''}${revisionNote(revisionFor(p,s[0],u))}</div>${controls(s,u)}</div>`;
 const bulkControl=(s,labeled=false)=>{const [k,label,owner]=s;if(p.archived||p.units.length<2||s[3]!=='unit'||(owner!==me.user&&owner!=='platform'))return '';
  const count=bulkSlots(p,s).length,remaining=allSlots(p,s).filter(u=>!checked(p,k,u)).length;
  const status=!remaining?'همه ثبت شدند':!count?'منتظر پیش‌نیازها':`${fa(count)} مورد آماده${count<remaining?'؛ موارد قفل‌شده بدون تغییر می‌مانند':''}`;
  return `<div class="row bulk-stage-control">${labeled?`<strong>${label}</strong>`:''}${btn('انجام همه','check-all',`data-id="${p.id}" data-key="${k}" aria-label="انجام همه: ${label}" ${count?'':'disabled'}`,'tiny primary')}<small class="muted">${status}</small></div>`;
 };
 const bookBulk=p.type==='book'?steps(p).map(s=>bulkControl(s,true)).join(''):'';
 const flow=p.type==='book'?p.units.map(u=>`<section class="box stack"><h3>${esc(u.name)}</h3>${steps(p).map(s=>`<div class="work-row" ${rowAttrs(s,u.id)}><div>${s[1]} · <small>${name(s[2])}</small>${revisionNote(revisionFor(p,s[0],u.id))}</div>${controls(s,u.id)}</div>`).join('')}</section>`).join('')||empty('هنوز فصلی اضافه نشده است.'):steps(p).map(s=>s[3]==='one'?`<section class="box">${row(s,'-')}</section>`:`<details class="stage" data-stage="${s[0]}"><summary><strong>${s[1]}</strong>${pill(s[2]==='platform'?'تیم پلتفرم':name(s[2]))}<small>${fa(allSlots(p,s).filter(id=>checked(p,s[0],id)).length)} از ${fa(p.units.length)}</small></summary><div class="stage-body">${depends(s)}${bulkControl(s)}${allSlots(p,s).map(id=>row(s,id)).join('')}</div></details>`).join('');
 return hero(esc(p.name),`${TYPES[p.type]} · ${fa(n)} از ${fa(total)} انجام شده${p.archived?' · بایگانی‌شده':''}`)+`<div class="stack" data-project-view="${p.id}" data-rev="${p.rev}">${p.archived?`<section class="box stack"><p>${p.type==='university'?'با کاهش تعداد تمرین‌های تصحیح‌شده، پروژه به فهرست فعال برمی‌گردد.':'با برداشتن تیک یک مرحلهٔ پایانی، پروژه دوباره به فهرست فعال برمی‌گردد. بقیهٔ پیشرفت حفظ می‌شود.'}</p><div>${link('archive','بازگشت به بایگانی','tiny')}</div></section>`:''}${gr}${bookBulk?`<section class="box stack"><h3>ثبت گروهی فصل‌ها</h3>${bookBulk}</section>`:''}${flow}${!p.archived&&add?`<details class="box fold"><summary>افزودن ${units}</summary><form class="stack" data-form="units" data-id="${p.id}">${unitField('عنوان هر '+units+' در یک خط')}<button class="btn">افزودن</button></form></details>`:''}<details class="box fold"><summary>تغییر مشخصات پروژه</summary><form class="stack" data-form="details" data-id="${p.id}">${projectFields(p)}${p.type==='university'&&!p.archived?field('تعداد کل','target',p.target,`type="number" min="${Math.max(p.graded,1)}" required`):''}<button class="btn">ذخیره</button></form></details><details class="box fold" data-history="${p.id}"><summary>تاریخچه تغییرات</summary><div data-history-list></div></details>${btn('حذف پروژه','delete',`data-id="${p.id}"`,'danger')}</div>`;}
function archive(){const groups={...historical};return hero('بایگانی','عنوان‌های قدیمی و پروژه‌های تکمیل‌شده. پروژه‌های دارای پیوند را می‌توانید باز کنید.')+Object.entries(TYPES).map(([k,v])=>{const old=groups[k]||[],fresh=data.projects.filter(p=>p.type===k&&p.archived);if(!old.length&&!fresh.length)return '';return `<section class="box stack"><h2>${v}</h2><ul class="archive-list">${old.map(t=>`<li>${esc(t)}</li>`).join('')}${fresh.map(p=>`<li><a class="archive-project" href="#p/${p.id}">${esc(p.name)} <span aria-hidden="true">←</span></a>${btn('حذف','delete',`data-id="${p.id}"`,'tiny danger')}</li>`).join('')}</ul></section>`;}).join('');}
function blog(){const days=data.prefs[me.user]||[];return hero('برنامه بلاگ رهیارا','فقط در روزهای انتخاب‌شده، در فهرست کارهای شما نمایش داده می‌شود؛ نیازی به تیک زدن نیست.')+`<form class="box stack create" data-form="blog"><div class="row">${[6,0,1,2,3,4,5].map(i=>`<label class="pill"><input type="checkbox" name="days" value="${i}" ${days.includes(i)?'checked':''}>${DAYS[i]}</label>`).join('')}</div><button class="btn primary">ذخیره برنامه من</button></form>`;}
function directLists(){const list=(title,set)=>`<section class="work-area"><div class="work-area-head"><h2>${title}</h2><span class="work-total">${fa(set.filter(t=>!t.completed).length)} باز</span></div><div class="work-feed">${set.map(t=>`<article class="work-card" data-kind="direct" ${t.completed?'data-completed':''}><div class="work-card-head">${workHead('direct',t.completed?'✓ انجام شد':'در انتظار انجام',t.title)}${link('tasks/'+t.id,'باز کردن کار ←','tiny work-link')}</div>${t.completed?'':workMeta(t,false)}</article>`).join('')||empty('کاری ثبت نشده است.')}</div></section>`;
 return list('دریافتی',data.tasks.filter(t=>t.recipient===me.user))+list('ارسالی',data.tasks.filter(t=>t.sender===me.user));}
function tasks(selected){if(selected){const t=task(selected);if(!t)return empty('کار پیدا نشد.');return hero(esc(t.title),`از ${name(t.sender)} برای ${name(t.recipient)}`)+`<section class="box stack"><div class="row">${meta(t.due,t.priority,t.time)}</div><p class="note">${esc(t.description)}</p><p>${t.completed?'✓ انجام شد · '+stamp(t.completed):'در انتظار انجام'}</p>${!t.completed&&t.recipient===me.user?btn('ثبت انجام','complete',`data-id="${t.id}"`,'primary'):''}${link('tasks','بازگشت به کارهای مستقیم')}</section>`;}
 return hero('کارهای مستقیم',`ارسال کار خارج از پروژه برای ${name(other(me.user))}.`)+`<form class="box stack create" data-form="task">${field('عنوان کار','title','','required maxlength="160"')}<label class="field">شرح کار<textarea name="description" maxlength="2500"></textarea></label>${priority('normal')}<div class="inline">${pick('مهلت انجام','due','',true)}${field('ساعت موعد (اختیاری، وقت تهران)','time','','type="time"')}</div><button class="btn primary">ارسال به همکار</button></form><div id="direct-lists">${directLists()}</div>`;}
function render(full=true){if(!me)return;const r=route();if(r==='chat'){if(!$('#studio-chat')){shell(chat.layout(me));chat.mount($('#studio-chat'),me);}else{updateNav();updateBell();}return;}chat.unmount();const p=r.startsWith('p/')?project(r.split('/')[1]):null;const markup=r==='mine'?work(me.user):r==='peer'?work(other(me.user)):r==='new'?newProject():r==='archive'?archive():r==='blog'?blog():r==='tasks'||r.startsWith('tasks/')?tasks(r.split('/')[1]):r==='timer'?hero('۲۰–۲۰–۲۰','زمان‌سنج استراحت چشم و کرنومتر کار')+timer.layout():r==='notices'?hero('اعلان‌ها','تخصیص، تحویل و اتمام کارهای مهم.')+`<section class="box stack"><div class="row">${btn('فعال‌کردن و تست صدا','alert-sound','','tiny')}${btn('اجازهٔ اعلان دسکتاپ','alert-desktop','','tiny')}</div><small class="sub">برای پیام و اعلان تازه، پنل باید باز باشد.</small><div class="spread"><h2>همهٔ اعلان‌ها</h2>${readAll()}</div><div class="notice-list">${noticeList(data.notices)}</div></section>`:r.startsWith('p/')?projectView(p):board();if(full||!$('#view')){shell(markup);if(p&&r.split('/').length===4){const slot=$(`[data-step-slot="${CSS.escape(r.split('/').slice(2).join('/'))}"]`);if(slot){const stage=slot.closest('details');if(stage)stage.open=true;slot.focus();slot.scrollIntoView({block:'nearest'});}}}else{const open=new Set([...document.querySelectorAll('[data-stage][open]')].map(d=>d.dataset.stage));$('#view').innerHTML=markup;document.querySelectorAll('[data-stage]').forEach(d=>{if(open.has(d.dataset.stage))d.open=true;});updateNav();updateBell();}if(r==='timer')timer.paint();}
async function sync(){const next=await api('/studio');if(noticeIds&&next.notices.some(n=>!n.seen&&!noticeIds.has(n.id)))alerts.announce('اعلان تازه‌ای در استودیو دارید.','notices');noticeIds=new Set(next.notices.map(n=>n.id));data=next;}
function calendarRender(){const {base,offset,hidden,input}=calendar;$('#date-dialog').innerHTML=`<div class="spread">${btn('ماه بعد','cal-next','','tiny')}<strong>${esc(calendarMonth(base,offset).label)}</strong>${btn('ماه قبل','cal-prev','','tiny')}</div><div class="calendar-grid">${[6,0,1,2,3,4,5].map(i=>`<small>${DAYS[i]}</small>`).join('')}${calendarMonth(base,offset).cells.map(c=>c?btn(fa(c.day),'cal-pick',`data-day="${c.iso}" aria-pressed="${hidden.value===c.iso}"`,c.iso===today()?'today':''):'<span></span>').join('')}</div><div class="spread">${btn('امروز','cal-pick',`data-day="${today()}"`,'tiny')}${btn('پاک کردن','cal-pick','data-day=""','tiny')}${btn('بستن','cal-close','','tiny')}</div>`;}
function openCal(input){const hidden=input.closest('.datefield').querySelector('input[type=hidden]');calendar={base:hidden.value||today(),offset:0,input,hidden};calendarRender();$('#date-dialog').showModal();}
const lines=s=>String(s||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
async function mutate(path,method,x,msg){await api(path,method,x);await sync();if(msg)toast(msg);}
function error(err){if(err.status===401){session('');login(err.message);}else toast(err.message,true);}
const revShown=id=>Number($(`[data-project-view="${id}"]`)?.dataset.rev??project(id)?.rev);
app.addEventListener('toggle',async ev=>{const el=ev.target;if(!el.matches('[data-history]')||!el.open)return;const list=el.querySelector('[data-history-list]');try{const {events}=await api('/projects/'+el.dataset.history+'/events');list.innerHTML=events.map(e=>`<div class="work-row"><span>${esc(e.detail)}</span><small>${name(e.actor)} · ${stamp(e.created)}</small></div>`).join('')||empty('تغییری ثبت نشده است.');}catch(err){list.textContent=err.message;}},true);
app.addEventListener('change',ev=>{if(ev.target.matches('[data-form=login] select[name=account]')){ev.target.form.elements['login-id'].value=savedLoginId(ev.target.value);ev.target.form.elements.password.value='';}
 if(ev.target.matches('[data-form=project] select[name=type]'))$('#type-fields').innerHTML=typeFields(ev.target.value);
 if(ev.target.matches('[data-form=personal] select[name=unit]'))ev.target.form.querySelector('[data-repeat]').hidden=ev.target.value==='once';
 if(ev.target.matches('[data-form=personal] select[name=mode]'))ev.target.form.elements.time.required=ev.target.value==='fixed';
});
app.addEventListener('click',async ev=>{
 const a=ev.target.closest('[data-notice]');if(!a||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
 ev.preventDefault();if(busy||!me)return;
 const target=a.hash.slice(1),n=data.notices.find(n=>n.id===a.dataset.notice);
 bell=false;if(route()!==target)location.hash=target;else{$('[data-action=bell]')?.setAttribute('aria-expanded','false');updateBell();}
 if(!n||n.seen)return;
 busy=true;try{await mutate('/notices/read','POST',{id:n.id});if(route()==='notices')render(false);else{updateNav();updateBell();}}catch(err){error(err);}finally{busy=false;}
});
document.addEventListener('keydown',ev=>{if(ev.target.matches('[data-date]')&&['Enter',' '].includes(ev.key)){ev.preventDefault();openCal(ev.target);}});
document.addEventListener('click',async ev=>{const clock=ev.target.closest('[data-clock]');if(clock&&me){timer.action(clock);return;}const d=ev.target.closest('[data-date]');if(d){openCal(d);return;}const b=ev.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;
 if(a.startsWith('cal-')){if(a==='cal-next'||a==='cal-prev'){if(Math.abs(calendar.offset+(a==='cal-next'?1:-1))<=60){calendar.offset+=a==='cal-next'?1:-1;calendarRender();}}else{if(a==='cal-pick'){calendar.hidden.value=b.dataset.day;calendar.input.value=jalali(b.dataset.day);}$('#date-dialog').close();}return;}
 if(a==='theme'){applyTheme(theme==='dark'?'classic':'dark');b.setAttribute('aria-checked',theme==='dark');try{localStorage.setItem('rahyara-studio-theme',theme);}catch{}return;}
 if(a==='alert-sound'&&me){void alerts.enable();return;}
 if(a==='alert-desktop'&&me){void alerts.desktop();return;}
 if(a==='bell'){bell=!bell;b.setAttribute('aria-expanded',bell);updateBell();return;}
 if(a==='revision-close'){$('#revision-dialog')?.close();return;}
 if(a==='revision-open'){
  const p=project(id),{key,unit}=b.dataset,d=$('#revision-dialog');if(!p||!d)return;
  const title=steps(p).find(s=>s[0]===key)[1]+' · '+p.units.find(u=>u.id===unit).name;
  d.innerHTML=`<form class="stack" data-form="revision" data-id="${p.id}" data-key="${key}" data-unit="${unit}" data-rev="${revShown(id)}"><h2 id="revision-title">درخواست اصلاح</h2><p class="sub">${esc(title)}</p><label class="field">دلیل اصلاح<textarea name="reason" rows="4" maxlength="1500" required autofocus placeholder="دقیقاً چه چیزی باید اصلاح شود؟"></textarea></label><div class="err" role="alert"></div><div class="row"><button class="btn primary">ارسال به همکار</button>${btn('انصراف','revision-close')}</div></form>`;
  d.showModal();return;
 }
 if(a==='personal-open'&&me&&route()==='mine'){const d=$('#personal-dialog');d.innerHTML=personalForm();d.showModal();return;}
 if(a==='personal-close'){$('#personal-dialog')?.close();return;}
 if(busy||!me){if(a==='personal-check')b.checked=!b.checked;return;}busy=true;
 try{if(a==='logout'){if(!hosted)await api('/logout','POST');session('');login();return;}
 if(a==='check'){const reopen=project(id)?.archived;if(reopen&&!confirm('فقط تیک این مرحله برداشته شود و پروژه برگردد؟'))return;await mutate('/projects/'+id,'PATCH',{rev:revShown(id),action:'check',key:b.dataset.key,unit:b.dataset.unit,done:b.dataset.done==='true'},reopen?'پروژه دوباره فعال شد.':'ثبت شد');if(project(id)?.archived){location.hash='archive';return;}}
 if(a==='check-all'){
  const p=project(id),key=b.dataset.key,s=p&&steps(p).find(s=>s[0]===key),units=s?bulkSlots(p,s):[];
  if(!units.length)return;
  const corrections=units.filter(u=>revisionFor(p,key,u)).length;
  const extra=corrections?` (${fa(corrections)} مورد به‌عنوان تحویل دوباره پس از اصلاح ثبت می‌شود.)`:'';
  if(!confirm(`انجام ${fa(units.length)} مورد آمادهٔ مرحلهٔ «${s[1]}» ثبت شود؟${extra}`))return;
  b.disabled=true;try{await mutate('/projects/'+id,'PATCH',{rev:revShown(id),action:a,key},`انجام ${fa(units.length)} مورد ثبت شد.`);}finally{if(b.isConnected)b.disabled=false;}
  if(project(id)?.archived){location.hash='archive';return;}
 }
 if(a==='delete'){if(!confirm('این پروژه و تاریخچه آن برای هر دو حساب حذف می‌شوند. حذف شود؟'))return;await mutate('/projects/'+id,'DELETE',{rev:revShown(id)},'پروژه حذف شد');if(route().startsWith('p/')){location.hash='board';return;}}
 if(a==='personal-check'){const done=b.checked;try{await mutate('/personal-tasks/'+id,'PATCH',{day:b.dataset.day,done},done?'انجام کار ثبت شد.':'تیک کار برداشته شد.');}catch(err){b.checked=!done;throw err;}}
 if(a==='personal-delete'){if(!confirm('کار شخصی و ثبت‌های انجام آن حذف شوند؟'))return;await mutate('/personal-tasks/'+id,'DELETE',undefined,'کار شخصی حذف شد.');}
 if(a==='complete')await mutate('/tasks/'+id+'/complete','POST',{},'انجام کار ثبت شد و به فرستنده اطلاع داده شد.');
 if(a==='readall'&&data.unread){b.disabled=true;try{await mutate('/notices/read','POST',{all:true},'همهٔ اعلان‌ها خوانده شد.');}finally{if(b.isConnected)b.disabled=!data.unread;}}
 render(false);
 }catch(err){error(err);if(err.status===409){try{await sync();render(false);}catch{}}}finally{busy=false;}});
app.addEventListener('submit',async ev=>{const f=ev.target.closest('[data-form]');if(!f)return;ev.preventDefault();if(busy)return;busy=true;const fd=new FormData(f),v=Object.fromEntries(fd),id=f.dataset.id,a=f.dataset.form;
 try{if(a==='login'){const {account,password,remember}=v;const {token:t,...m}=await api('/login','POST',{account,password});if(hosted){if(!t)throw Error('سرور ورود به‌روز نیست.');session(t);}if(remember==='on')rememberLogin(account,password);await sync();me=m;render();void chat.poll(route()==='chat');return;}
 if(a==='project'){const {project:p}=await api('/projects','POST',{...v,target:Number(v.target),units:lines(v.units),slides:v.slides==='on'});await sync();location.hash='p/'+p.id;return;}
 if(a==='revision'){const reason=v.reason.trim();if(!reason)throw Error('دلیل اصلاح را بنویسید.');await mutate('/projects/'+id,'PATCH',{rev:Number(f.dataset.rev),action:a,key:f.dataset.key,unit:f.dataset.unit,reason},'درخواست اصلاح برای همکار فرستاده شد.');$('#revision-dialog').close();}
 if(a==='details'||a==='units'||a==='grade'){const reopen=a==='grade'&&project(id)?.archived;if(reopen&&!confirm('پروژه با پیشرفت جدید به فهرست فعال برگردد؟'))return;await mutate('/projects/'+id,'PATCH',{...v,rev:revShown(id),action:a,target:Number(v.target),value:Number(v.value),units:lines(v.units)},reopen?'پروژه دوباره فعال شد.':'ذخیره شد');if(project(id)?.archived){location.hash='archive';return;}}
 if(a==='task'){if(!v.due)throw Error('مهلت انجام را از تقویم انتخاب کنید.');const {task:t}=await api('/tasks','POST',v);await sync();toast('کار ارسال شد.');location.hash='tasks/'+t.id;return;}
 if(a==='personal'){if(!v.start)throw Error('تاریخ را از تقویم انتخاب کنید.');await mutate('/personal-tasks','POST',{...v,frequency:Number(v.frequency)},'کار شخصی اضافه شد.');$('#personal-dialog').close();}
 if(a==='blog')await mutate('/blog','POST',{days:fd.getAll('days').map(Number)},'برنامه ذخیره شد.');render(false);
 }catch(err){if(a==='login'){f.querySelector('.err').textContent=err.message;session('');}else if(a==='personal'&&err.status!==401){f.querySelector('.err').textContent=err.message;}else if(a==='revision'&&err.status!==401){f.querySelector('.err').textContent=err.message;if(err.status===409){try{await sync();render(false);const p=project(id);if(p&&!revisionBlock(p,f.dataset.key,f.dataset.unit,me.user)){f.dataset.rev=p.rev;f.querySelector('.err').textContent+=' متن دلیل حفظ شد؛ دوباره ارسال کنید.';}else f.querySelector('button[type=submit], button.primary').disabled=true;}catch{}}}else error(err);}finally{busy=false;}});
window.addEventListener('hashchange',()=>{bell=false;if(me)render();});
setInterval(async()=>{if(!me||busy)return;busy=true;try{await sync();if(['board','mine','peer','notices','archive'].includes(route())||route().startsWith('tasks/'))render(false);else{const list=$('#direct-lists');if(list)list.innerHTML=directLists();updateNav();updateBell();}}catch(err){if(err.status===401)error(err);}finally{busy=false;}},12000);
setInterval(()=>{if(me)void chat.poll(route()==='chat');},5000);
document.addEventListener('visibilitychange',()=>{if(me&&!document.hidden)void chat.poll(route()==='chat');});
(async()=>{try{me=await api('/me');await sync();render();void chat.poll(route()==='chat');}catch(err){session('');login(err.status===401?'':err.message);}})();
