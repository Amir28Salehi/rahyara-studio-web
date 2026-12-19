import {pagesHost,pagesApi} from './config.js';
import {fa,jalali,stamp} from './dates.js';
import {TYPES,DAYS,PRIORITY,steps,allSlots,eligible,checked,progress,ready,sortTasks,other,today,weekday,calendarMonth,historical} from './workflow.js';
const $=s=>document.querySelector(s), app=$('#app'), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const hosted=location.hostname===pagesHost,key='rahyara-studio-v3';let token=hosted?sessionStorage.getItem(key)||'':'';
function session(t){token=t;if(hosted){if(t)sessionStorage.setItem(key,t);else sessionStorage.removeItem(key);}}
async function api(path,method='GET',body){let r;try{r=await fetch((hosted?pagesApi:'/api')+path,{method,credentials:hosted?'omit':'same-origin',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});}catch{throw Error('اتصال به سرور برقرار نشد. دسترسی به آدرس API را بررسی کنید.');}const j=await r.json();if(!r.ok)throw Object.assign(Error(j.error||'درخواست انجام نشد.'),{status:r.status});return j;}
let me=null,data={projects:[],tasks:[],prefs:{},notices:[],unread:0},bell=false,calendar=null,busy=false,toastId;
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
function login(msg=''){me=null;bell=false;app.innerHTML=`<main class="auth"><div class="auth-intro"><span class="eyebrow">✦ استودیو رهیارا</span><h1>از برنامه‌ریزی<br>تا تحویل پروژه</h1><p class="sub">پروژه‌ها، تحویل کارها و اعلان‌ها در یک فضای مشترک.</p>${art}</div><form class="box stack" data-form="login">${brand}<h2>ورود به پنل</h2><label class="field">حساب<select name="account">${opts({a:'سید امیررضا صالحی امیری',b:'عاطفه میرزایی'},'a')}</select></label>${field('رمز اختصاصی','password','','required type="password" autocomplete="current-password" dir="ltr"')}<div class="err" role="alert">${esc(msg)}</div><button class="btn primary">ورود به استودیو</button></form></main>`;}
const nav=[['board','پروژه‌ها'],['mine','کارهای من'],['peer','کارهای همکار'],['tasks','کارهای مستقیم'],['blog','برنامه بلاگ'],['notices','اعلان‌ها'],['archive','بایگانی']];
function noticeList(list,inBell=false){return list.map(n=>{
 const id=`data-id="${esc(n.id)}"`;
 return `<article class="notice-row ${n.seen?'':'unread'}"><div><strong>${esc(n.title)}</strong><p>${esc(n.detail)}</p><small>${stamp(n.created)}</small></div><div class="notice-actions">${btn(n.seen?'باز کردن':'دیدن','notice',id,'tiny')}${inBell?(n.seen?'<small class="positive">✓ خوانده‌شده</small>':btn('علامت‌گذاری به‌عنوان خوانده‌شده','readnotice',id,'tiny')):''}</div></article>`;
 }).join('')||empty('اعلانی نیست.');}
function bellContent(){return bell?`<section class="bell-window box" aria-label="اعلان‌های اخیر"><div class="spread"><strong>اعلان‌های اخیر</strong>${link('notices','همه اعلان‌ها','tiny')}</div>${noticeList(data.notices.slice(0,5),true)}</section>`:'';}
function updateBell(){const b=$('#unread-count');if(b){b.hidden=!data.unread;b.textContent=fa(data.unread);}const d=$('#bell-content');if(d)d.innerHTML=bellContent();}
function shell(content){app.innerHTML=`<div class="shell"><aside class="rail">${brand}<div class="nav">${nav.map(([r,t])=>link(r,t,route()===r?'active':'')).join('')}</div><div class="railfoot">${pill(name(me.user))}</div></aside><main class="main"><header class="top"><div class="mobilebrand">${brand}</div><div class="desktop eyebrow">${name(me.user)}</div><div class="row">${link('new','＋ پروژه جدید','primary')}${btn('خروج','logout','','tiny')}<div class="bell-wrap">${btn('🔔 <span id="unread-count" class="badge"></span>','bell','aria-label="اعلان‌ها" aria-expanded="'+bell+'"','bell-btn')}<div id="bell-content"></div></div></div></header><nav class="mobile-nav row">${nav.map(([r,t])=>link(r,t,route()===r?'active tiny':'tiny')).join('')}</nav><div id="view">${content}</div></main></div>`;updateBell();}
const hero=(t,sub='',decor=false)=>`<section class="hero"><span class="eyebrow">✦ استودیو رهیارا</span><h1>${t}</h1><p class="sub">${sub}</p>${decor?art:''}</section>`;
const meta=(due,prio,time)=>`${pill('اولویت '+PRIORITY[prio])}${due?pill('موعد: '+jalali(due)+(time?' · '+fa(time):'')):''}`;
const overviewPct=(done,total)=>total?Math.floor(done/total*100):0;
const overviewMeter=(done,total,label)=>`<div class="meter" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${overviewPct(done,total)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${overviewPct(done,total)}%"></i></div>`;
const overviewRatio=(done,total)=>total?`${fa(overviewPct(done,total))}٪`:'—';
const overviewStat=(label,value,note)=>`<div class="stat"><span>${label}</span><b>${value}</b><small>${note}</small></div>`;
function overviewSummary(active,completed,day){
 const groups=Object.entries(TYPES).map(([type,label])=>{
  const rows=active.filter(({p})=>p.type===type);
  return {label,count:rows.length,done:rows.reduce((n,r)=>n+r.done,0),total:rows.reduce((n,r)=>n+r.total,0)};
 }).filter(g=>g.count);
 const done=groups.reduce((n,g)=>n+g.done,0),total=groups.reduce((n,g)=>n+g.total,0);
 const overdue=active.filter(({p})=>p.due&&p.due<day).length,todayCount=active.filter(({p})=>p.due===day).length;
 return `<section class="overview-summary" aria-labelledby="overview-title"><h2 id="overview-title">داشبورد مدیریتی</h2><div class="stats overview-stats">
 ${overviewStat('پروژه‌های فعال',fa(active.length),`${fa(todayCount)} پروژه با موعد امروز`)}
 ${overviewStat('تکمیل و بایگانی شده',fa(completed),'پروژه‌های ثبت‌شده در همین نسخه')}
 ${overviewStat('موعد گذشته',fa(overdue),'از پروژه‌های فعال')}
 ${overviewStat('پیشرفت مجموع واحدهای کار',overviewRatio(done,total),total?`${fa(done)} از ${fa(total)} واحد کار تکمیل شده`:'هنوز واحد کاری ثبت نشده')}
 </div>${groups.length?`<section class="box stack" aria-label="پیشرفت به تفکیک نوع پروژه"><h3>پیشرفت به تفکیک نوع پروژه</h3><div class="overview-types">${groups.map(g=>`<div><div class="spread"><strong>${g.label}</strong><b>${overviewRatio(g.done,g.total)}</b></div>${g.total?overviewMeter(g.done,g.total,g.label):''}<small>${fa(g.count)} پروژه فعال · ${g.total?`${fa(g.done)} از ${fa(g.total)} واحد کار`:'بدون واحد کار'}</small></div>`).join('')}</div></section>`:''}</section>`;
}
function overviewCard({p,done,total},day){
 const stages=p.type==='university'?[{label:'تصحیح تمرین‌ها',owner:'b',done,total}]:steps(p).map(s=>{
  const [key,label,owner]=s,slots=allSlots(p,s);return {label,owner,total:slots.length,done:slots.filter(id=>checked(p,key,id)).length};
 });
 const next=ready(p)[0],owner=id=>id==='platform'?'تیم پلتفرم':name(id);
 const dueState=p.due&&p.due<=day?`<small class="${p.due<day?'negative':'warn'}">${p.due<day?'موعد گذشته':'موعد امروز'}</small>`:'';
 return `<article class="overview-project"><a class="tile" href="#p/${p.id}"><div class="spread">${pill(TYPES[p.type])}${dueState}</div><strong>${esc(p.name)}</strong>${total?overviewMeter(done,total,'پیشرفت پروژه '+p.name):''}<div class="spread"><small>${total?`${fa(done)} از ${fa(total)} واحد کار`:'هنوز واحد کاری ثبت نشده'}</small><b class="positive">${overviewRatio(done,total)}</b></div><div class="row">${meta(p.due,p.priority)}</div>${next?`<small>آماده انجام: ${esc(p.type==='university'?'تصحیح تمرین‌ها':next.label)} · ${owner(next.owner)}</small>`:''}</a><details class="box fold overview-details" data-stage="overview-${p.id}"><summary>جزئیات پیشرفت مرحله‌ها</summary><div class="stack">${stages.map(s=>`<div class="overview-stage"><div class="spread"><strong>${s.label}</strong><b>${overviewRatio(s.done,s.total)}</b></div><small>${owner(s.owner)} · ${s.total?`${fa(s.done)} از ${fa(s.total)}`:'بدون واحد کار'}</small>${s.total?overviewMeter(s.done,s.total,s.label):''}</div>`).join('')}</div></details></article>`;
}
function board(){
 const day=today(),active=data.projects.filter(p=>!p.archived).map(p=>{const [done,total]=progress(p);return {p,done,total};});
 return hero('پروژه‌ها','پیشرفت و مرحله بعد هر پروژه را در یک نگاه ببینید.',true)+overviewSummary(active,data.projects.length-active.length,day)+`<h2 class="section">پروژه‌های فعال</h2><div class="tiles">${active.map(row=>overviewCard(row,day)).join('')||empty('هنوز پروژه فعالی ندارید.')}</div>`;
}
const workMeta=(r,first)=>`<div class="row">${first&&!r.blog?pill('پیشنهاد اول'):''}${r.blog?'':meta(r.due,r.priority,r.time)}</div>`;
function workRow(r,first){return `<article class="work-row"><div><small>${r.blog?'یادآور بلاگ':r.t?'کار مستقیم':esc(r.p.name)}</small><h3>${esc(r.label)}</h3>${workMeta(r,first)}</div>${r.p?link('p/'+r.p.id,'باز کردن پروژه','tiny'):r.t?link('tasks/'+r.t.id,'دیدن کار','tiny'):'<small>بدون نیاز به ثبت انجام</small>'}</article>`;}
function workGroup(r,first){const {p,members,label}=r;return `<details class="stage work-group" data-stage="work-${esc(p.id)}-${r.key}"><summary><strong>${esc(p.name)} · ${esc(label)}</strong>${pill(fa(members.length)+' کار')}${workMeta(r,first)}</summary><div class="stage-body"><ol class="work-group-list">${members.map(member=>`<li>${esc(member.label)}</li>`).join('')}</ol>${link('p/'+p.id,'باز کردن پروژه','tiny')}</div></details>`;}
function work(who){
 const day=today(),items=[];
 for(const p of data.projects){
  const groups=new Map();
  // ready() follows p.units order, so only sort groups, not their members.
  for(const r of ready(p).filter(r=>r.owner===who)){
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
 items.push(...data.tasks.filter(t=>t.recipient===who&&!t.completed).map(t=>({label:t.title,t,due:t.due,time:t.time,priority:t.priority,handoff:true})));
 if(data.prefs[who]?.includes(weekday(day)))items.push({label:'بلاگ رهیارا',blog:true,priority:'low'});
 const list=sortTasks(items,day);
 return hero(who===me.user?'کارهای من':'کارهای همکار',`کارهای آماده ${name(who)}؛ موعد گذشته، کارهای امروز و اولویت بالا زودتر نمایش داده می‌شوند.`)+`<div class="box stack">${list.map((r,i)=>r.members?workGroup(r,i===0):workRow(r,i===0)).join('')||empty('کار آماده‌ای پیدا نشد.')}</div>`;
}
const projectFields=p=>`${field('عنوان پروژه','name',p?.name,'required maxlength="220"')}${priority(p?.priority)}<div class="inline">${pick('تاریخ شروع','start',p?.start)}${pick('موعد تحویل','due',p?.due)}</div>`;
const unitField=(label='عنوان هر درس در یک خط')=>`<label class="field">${label}<textarea name="units" rows="4" required></textarea></label>`;
function newProject(){return hero('پروژه جدید')+`<form class="box stack create" data-form="project"><label class="field">نوع پروژه<select name="type">${opts(TYPES,'faradars')}</select></label>${projectFields()}<div class="stack" id="type-fields">${typeFields('faradars')}</div><button class="btn primary">ساخت پروژه</button></form>`;}
function typeFields(type){return type==='university'?field('تعداد کل تمرین‌ها','target','','type="number" required min="1" max="10000"'):type==='book'?'<p class="sub">عاطفه فصل‌ها را پس از ساخت پروژه اضافه می‌کند.</p>':`${unitField()}${type==='faradars'?'<label class="row"><input type="checkbox" name="slides"> آماده‌سازی اسلایدها لازم است</label>':''}`;}
function projectView(p){if(!p)return empty('پروژه پیدا نشد.');if(p.archived)return hero(esc(p.name),'این پروژه کامل و خودکار بایگانی شده است.')+btn('حذف پروژه','delete',`data-id="${p.id}"`);
 const [n,total]=progress(p);const units=p.type==='book'?'فصل':'درس';const add=p.type!=='university'&&(p.type!=='book'||me.user==='b');
 const gr=p.type==='university'?`<section class="box stack"><h2>${fa(n)} از ${fa(total)} تمرین تصحیح شده</h2>${me.user==='b'?`<form class="inline" data-form="grade" data-id="${p.id}">${field('تعداد تصحیح‌شده تا الان','value',n,`required type="number" min="0" max="${total}"`)}<button class="btn primary">ثبت پیشرفت</button></form>`:'<p class="sub">وقتی عاطفه همه تمرین‌ها را ثبت کند، برای شما اعلان می‌آید.</p>'}</section>`:'';
 const controls=(s,u)=>{const done=checked(p,s[0],u),isReady=eligible(p,s,u),allowed=me.user===s[2]||s[2]==='platform';return `<button class="btn tiny step-check" type="button" data-action="check" data-id="${p.id}" data-key="${s[0]}" data-unit="${u}" data-done="${!done}" aria-pressed="${done}" ${!allowed||(!done&&!isReady)?'disabled':''}>${done?'✓ ثبت شد':!isReady?'منتظر مرحله قبلی':s[2]==='platform'?'ثبت انجام توسط پلتفرم':'ثبت انجام'}</button>`;};
 const depends=s=>{const labels=s[4].map(k=>steps(p).find(x=>x[0]===k)?.[1]).filter(Boolean);return labels.length?`<small class="muted">پس از ${labels.join(' و ')}</small>`:'';};
 const row=(s,u)=>`<div class="work-row"><div><strong>${u==='-'?s[1]:esc(p.units.find(x=>x.id===u).name)}</strong>${u==='-'?` <small>· ${s[2]==='platform'?'تیم پلتفرم':name(s[2])}</small><br>${depends(s)}`:''}</div>${controls(s,u)}</div>`;
 const flow=p.type==='book'?p.units.map(u=>`<section class="box stack"><h3>${esc(u.name)}</h3>${steps(p).map(s=>`<div class="work-row"><span>${s[1]} · <small>${name(s[2])}</small></span>${controls(s,u.id)}</div>`).join('')}</section>`).join('')||empty('هنوز فصلی اضافه نشده است.'):steps(p).map(s=>s[3]==='one'?`<section class="box">${row(s,'-')}</section>`:`<details class="stage" data-stage="${s[0]}"><summary><strong>${s[1]}</strong>${pill(s[2]==='platform'?'تیم پلتفرم':name(s[2]))}<small>${fa(allSlots(p,s).filter(id=>checked(p,s[0],id)).length)} از ${fa(p.units.length)}</small></summary><div class="stage-body">${depends(s)}${allSlots(p,s).map(id=>row(s,id)).join('')}</div></details>`).join('');
 return hero(esc(p.name),`${TYPES[p.type]} · ${fa(n)} از ${fa(total)} انجام شده`)+`<div class="stack" data-project-view="${p.id}" data-rev="${p.rev}">${gr}${flow}${add?`<details class="box fold"><summary>افزودن ${units}</summary><form class="stack" data-form="units" data-id="${p.id}">${unitField('عنوان هر '+units+' در یک خط')}<button class="btn">افزودن</button></form></details>`:''}<details class="box fold"><summary>تغییر مشخصات پروژه</summary><form class="stack" data-form="details" data-id="${p.id}">${projectFields(p)}${p.type==='university'?field('تعداد کل','target',p.target,`type="number" min="${Math.max(p.graded,1)}" required`):''}<button class="btn">ذخیره</button></form></details><details class="box fold" data-history="${p.id}"><summary>تاریخچه تغییرات</summary><div data-history-list></div></details>${btn('حذف پروژه','delete',`data-id="${p.id}"`,'danger')}</div>`;}
function archive(){const groups={...historical};return hero('بایگانی','عنوان پروژه‌های کامل‌شده، بدون مشخصات و آمار.')+Object.entries(TYPES).map(([k,v])=>{const old=groups[k]||[],fresh=data.projects.filter(p=>p.type===k&&p.archived);if(!old.length&&!fresh.length)return '';return `<section class="box stack"><h2>${v}</h2><ul class="archive-list">${old.map(t=>`<li>${esc(t)}</li>`).join('')}${fresh.map(p=>`<li><span>${esc(p.name)}</span>${btn('حذف','delete',`data-id="${p.id}"`,'tiny danger')}</li>`).join('')}</ul></section>`;}).join('');}
function blog(){const days=data.prefs[me.user]||[];return hero('برنامه بلاگ رهیارا','فقط در روزهای انتخاب‌شده، در فهرست کارهای شما نمایش داده می‌شود؛ نیازی به تیک زدن نیست.')+`<form class="box stack create" data-form="blog"><div class="row">${[6,0,1,2,3,4,5].map(i=>`<label class="pill"><input type="checkbox" name="days" value="${i}" ${days.includes(i)?'checked':''}>${DAYS[i]}</label>`).join('')}</div><button class="btn primary">ذخیره برنامه من</button></form>`;}
function tasks(selected){if(selected){const t=task(selected);if(!t)return empty('کار پیدا نشد.');return hero(esc(t.title),`از ${name(t.sender)} برای ${name(t.recipient)}`)+`<section class="box stack"><div class="row">${meta(t.due,t.priority,t.time)}</div><p class="note">${esc(t.description)}</p><p>${t.completed?'✓ انجام شد · '+stamp(t.completed):'در انتظار انجام'}</p>${!t.completed&&t.recipient===me.user?btn('ثبت انجام','complete',`data-id="${t.id}"`,'primary'):''}${link('tasks','بازگشت به کارهای مستقیم')}</section>`;}
 const list=(title,set)=>`<section class="box stack"><h2>${title}</h2>${set.map(t=>`<div class="work-row"><div><strong>${esc(t.title)}</strong><p><small>${t.completed?'✓ انجام شد':'در انتظار انجام'} · ${jalali(t.due)}</small></p></div>${link('tasks/'+t.id,'دیدن کار','tiny')}</div>`).join('')||empty('کاری ثبت نشده است.')}</section>`;
 return hero('کارهای مستقیم',`ارسال کار خارج از پروژه برای ${name(other(me.user))}.`)+`<form class="box stack create" data-form="task">${field('عنوان کار','title','','required maxlength="160"')}<label class="field">شرح کار<textarea name="description" maxlength="2500"></textarea></label>${priority('normal')}<div class="inline">${pick('مهلت انجام','due','',true)}${field('ساعت موعد (اختیاری، وقت تهران)','time','','type="time"')}</div><button class="btn primary">ارسال به همکار</button></form>${list('دریافتی',data.tasks.filter(t=>t.recipient===me.user))}${list('ارسالی',data.tasks.filter(t=>t.sender===me.user))}`;}
function render(full=true){if(!me)return;const r=route(),p=r.startsWith('p/')?project(r.slice(2)):null;const markup=r==='mine'?work(me.user):r==='peer'?work(other(me.user)):r==='new'?newProject():r==='archive'?archive():r==='blog'?blog():r==='tasks'||r.startsWith('tasks/')?tasks(r.split('/')[1]):r==='notices'?hero('اعلان‌ها','تخصیص، تحویل و اتمام کارهای مهم.')+`<section class="box stack">${btn('خواندن همه','readall','','tiny')}${noticeList(data.notices)}</section>`:r.startsWith('p/')?projectView(p):board();if(full||!$('#view'))shell(markup);else{const open=[...document.querySelectorAll('[data-stage][open]')].map(d=>d.dataset.stage);$('#view').innerHTML=markup;open.forEach(k=>document.querySelector(`[data-stage="${k}"]`)?.setAttribute('open',''));updateBell();}}
async function sync(){data=await api('/studio');}
function calendarRender(){const {base,offset,hidden,input}=calendar;$('#date-dialog').innerHTML=`<div class="spread">${btn('ماه بعد','cal-next','','tiny')}<strong>${esc(calendarMonth(base,offset).label)}</strong>${btn('ماه قبل','cal-prev','','tiny')}</div><div class="calendar-grid">${[6,0,1,2,3,4,5].map(i=>`<small>${DAYS[i]}</small>`).join('')}${calendarMonth(base,offset).cells.map(c=>c?btn(fa(c.day),'cal-pick',`data-day="${c.iso}" aria-pressed="${hidden.value===c.iso}"`,c.iso===today()?'today':''):'<span></span>').join('')}</div><div class="spread">${btn('امروز','cal-pick',`data-day="${today()}"`,'tiny')}${btn('پاک کردن','cal-pick','data-day=""','tiny')}${btn('بستن','cal-close','','tiny')}</div>`;}
function openCal(input){const hidden=input.closest('.datefield').querySelector('input[type=hidden]');calendar={base:hidden.value||today(),offset:0,input,hidden};calendarRender();$('#date-dialog').showModal();}
const lines=s=>String(s||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
async function mutate(path,method,x,msg){await api(path,method,x);await sync();if(msg)toast(msg);}
function error(err){if(err.status===401){session('');login(err.message);}else toast(err.message,true);}
const revShown=id=>Number($(`[data-project-view="${id}"]`)?.dataset.rev??project(id)?.rev);
app.addEventListener('toggle',async ev=>{const el=ev.target;if(!el.matches('[data-history]')||!el.open)return;const list=el.querySelector('[data-history-list]');try{const {events}=await api('/projects/'+el.dataset.history+'/events');list.innerHTML=events.map(e=>`<div class="work-row"><span>${esc(e.detail)}</span><small>${name(e.actor)} · ${stamp(e.created)}</small></div>`).join('')||empty('تغییری ثبت نشده است.');}catch(err){list.textContent=err.message;}},true);
app.addEventListener('change',ev=>{if(ev.target.matches('[data-form=project] select[name=type]'))$('#type-fields').innerHTML=typeFields(ev.target.value);});
document.addEventListener('keydown',ev=>{if(ev.target.matches('[data-date]')&&['Enter',' '].includes(ev.key)){ev.preventDefault();openCal(ev.target);}});
document.addEventListener('click',async ev=>{const d=ev.target.closest('[data-date]');if(d){openCal(d);return;}const b=ev.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;
 if(a.startsWith('cal-')){if(a==='cal-next'||a==='cal-prev'){if(Math.abs(calendar.offset+(a==='cal-next'?1:-1))<=60){calendar.offset+=a==='cal-next'?1:-1;calendarRender();}}else{if(a==='cal-pick'){calendar.hidden.value=b.dataset.day;calendar.input.value=jalali(b.dataset.day);}$('#date-dialog').close();}return;}
 if(a==='bell'){bell=!bell;b.setAttribute('aria-expanded',bell);updateBell();return;}
 if(busy||!me)return;busy=true;
 try{if(a==='logout'){if(!hosted)await api('/logout','POST');session('');login();return;}
 if(a==='check'){await mutate('/projects/'+id,'PATCH',{rev:revShown(id),action:'check',key:b.dataset.key,unit:b.dataset.unit,done:b.dataset.done==='true'},'ثبت شد');if(project(id)?.archived){location.hash='archive';return;}}
 if(a==='delete'){if(!confirm('این پروژه و تاریخچه آن برای هر دو حساب حذف می‌شوند. حذف شود؟'))return;await mutate('/projects/'+id,'DELETE',{rev:revShown(id)},'پروژه حذف شد');if(route().startsWith('p/')){location.hash='board';return;}}
 if(a==='complete')await mutate('/tasks/'+id+'/complete','POST',{},'انجام کار ثبت شد و به فرستنده اطلاع داده شد.');
 if(a==='readall')await mutate('/notices/read','POST',{all:true});
 if(a==='readnotice')await mutate('/notices/read','POST',{id});
 if(a==='notice'){const n=data.notices.find(t=>t.id===id);if(n&&!n.seen)await mutate('/notices/read','POST',{id});bell=false;if(n?.project&&project(n.project)){location.hash=project(n.project).archived?'archive':'p/'+n.project;}else if(n?.task){location.hash='tasks/'+n.task;}}
 render(false);
 }catch(err){error(err);if(err.status===409){try{await sync();render(false);}catch{}}}finally{busy=false;}});
app.addEventListener('submit',async ev=>{const f=ev.target.closest('[data-form]');if(!f)return;ev.preventDefault();if(busy)return;busy=true;const fd=new FormData(f),v=Object.fromEntries(fd),id=f.dataset.id,a=f.dataset.form;
 try{if(a==='login'){const {token:t,...m}=await api('/login','POST',v);if(hosted){if(!t)throw Error('سرور ورود به‌روز نیست.');session(t);}await sync();me=m;render();return;}
 if(a==='project'){const {project:p}=await api('/projects','POST',{...v,target:Number(v.target),units:lines(v.units),slides:v.slides==='on'});await sync();location.hash='p/'+p.id;return;}
 if(a==='details'||a==='units'||a==='grade'){await mutate('/projects/'+id,'PATCH',{...v,rev:revShown(id),action:a,target:Number(v.target),value:Number(v.value),units:lines(v.units)},'ذخیره شد');if(project(id)?.archived){location.hash='archive';return;}}
 if(a==='task'){if(!v.due)throw Error('مهلت انجام را از تقویم انتخاب کنید.');const {task:t}=await api('/tasks','POST',v);await sync();toast('کار ارسال شد.');location.hash='tasks/'+t.id;return;}
 if(a==='blog')await mutate('/blog','POST',{days:fd.getAll('days').map(Number)},'برنامه ذخیره شد.');render(false);
 }catch(err){if(a==='login'){f.querySelector('.err').textContent=err.message;session('');}else error(err);}finally{busy=false;}});
window.addEventListener('hashchange',()=>{bell=false;if(me)render();});
setInterval(async()=>{if(!me||busy||document.hidden)return;busy=true;try{await sync();if(['board','mine','peer','notices','archive'].includes(route()))render(false);else updateBell();}catch(err){if(err.status===401)error(err);}finally{busy=false;}},12000);
(async()=>{try{me=await api('/me');await sync();render();}catch(err){session('');login(err.status===401?'':err.message);}})();
