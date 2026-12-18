import {TYPES,STAT,isCourse,stageInfo,metrics,prerequisites,dayKey,dayDiff} from './model.js';
import {fa,ascii,jalali,stamp,fromJalali,duration} from './dates.js';
import {pagesHost,pagesApi} from './config.js';
const hosted=location.hostname===pagesHost, tokenKey='rahyara-studio-v2-session';
let token='';
if(hosted){try{token=sessionStorage.getItem(tokenKey)||'';}catch{/* storage can be unavailable */}}
function setToken(value){token=value;try{if(token)sessionStorage.setItem(tokenKey,token);else sessionStorage.removeItem(tokenKey);}catch{/* use memory only */}}
const app=document.querySelector('#app'), toastEl=document.querySelector('#toast');
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const but=(txt,action,extra='',cls='')=>`<button type="button" class="btn ${cls}" data-do="${action}" ${extra}>${txt}</button>`;
const opt=(v,t,s)=>`<option value="${e(v)}"${v===s?' selected':''}>${e(t)}</option>`;
const inp=(label,n,value='',attr='')=>`<label class="field">${label}<input name="${n}" value="${e(value)}" ${attr}></label>`;
const dateInput=(label,n,v='')=>inp(label,n,jalali(v),'dir="ltr" placeholder="۱۴۰۵/۰۹/۲۷" autocomplete="off"');
const count=(n,m)=>`${fa(n)} از ${fa(m)}`;
const meter=m=>`<div class="meter" role="progressbar" aria-label="پیشرفت" aria-valuenow="${m.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${m.pct}%"></i></div>`;
const stat=(k,v)=>`<div class="stat"><span>${k}</span><b>${v}</b></div>`;
const pill=t=>`<span class="pill">${t}</span>`;
const brand=`<div class="brand"><img class="logo" src="./brand.svg" alt="" width="46" height="46"><div><strong>استودیو رهیارا</strong><small>فضای مشترک برنامه‌ریزی</small></div></div>`;
const art=`<div class="hero-art" aria-hidden="true"><i></i><div class="paper"><img src="./brand.svg" alt="" width="37" height="37"><b></b><span></span><span></span><span></span></div><div class="sparkle">✧</div></div>`;
const state={me:null,projects:[],p:null,events:[],more:false,tab:'flow',type:'all',search:'',open:new Set(),remote:false,busy:false};
let toastId, viewVersion=0, boardVersion=0;
function toast(s,error=false){toastEl.textContent=s;toastEl.classList.toggle('error',error);clearTimeout(toastId);toastId=setTimeout(()=>toastEl.textContent='',4500);}
async function api(path,method='GET',body){
  let r;
  try{r=await fetch((hosted?pagesApi:'/api')+path,{method,credentials:hosted?'omit':'same-origin',headers:{...(body?{'Content-Type':'application/json'}:{}),...(hosted&&token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined});}
  catch{throw Error('اتصال به سرور ورود برقرار نشد. دسترسی به آدرس API یا تنظیم دامنه را بررسی کنید.');}
  if(r.status===401&&hosted)setToken('');
  let j;try{j=await r.json();}catch{throw Error('سرور پاسخ قابل خواندن نداد. آدرس API را بررسی کنید.');}
  if(!r.ok)throw Object.assign(Error(j.error||'درخواست انجام نشد.'),{status:r.status});return j;
}
const route=()=>location.hash.slice(1)||'board';
const isProject=()=>route().startsWith('p/');
const go=r=>{if(route()!==r)location.hash=r;};
const person=id=>e(state.me?.names[id]||id);
function loginPage(message=''){
  app.innerHTML=`<main class="auth"><div class="auth-intro"><span class="eyebrow">✦ استودیو رهیارا</span><h1>از برنامه‌ریزی<br>تا تحویل پروژه</h1><p class="sub">پروژه‌ها، زمان کار و پیشرفت درس‌ها در یک فضای مشترک.</p>${art}</div><form class="box stack" data-form="login">${brand}<h2>ورود به پنل</h2><p class="sub">حساب خودتان را انتخاب کنید تا هر تغییر با نام شما ثبت شود.</p><label class="field">حساب<select name="account">${opt('a','حساب اول','a')}${opt('b','حساب دوم')}</select></label><label class="field">رمز اختصاصی<input required type="password" name="password" autocomplete="current-password" dir="ltr"></label><div class="err" role="alert">${e(message)}</div><button class="btn primary">ورود به استودیو</button></form></main>`;
}
function shell(body){
  const r=route();
  return `<div class="shell"><aside class="rail">${brand}<nav class="nav" aria-label="ناوبری">${[['board','▦','نمای کلی'],['mine','◎','کارهای من'],['archive','◫','بایگانی'],['new','＋','پروژهٔ جدید']].map(([id,icon,name])=>`<button data-do="go" data-key="${id}"${id===r?' class="active" aria-current="page"':''}><span>${icon}</span>${name}</button>`).join('')}</nav><div class="railfoot">${pill(`● ${person(state.me.user)}`)}${but('خروج','logout','','ghost')}</div></aside><main class="main"><header class="top"><div class="mobilebrand">${brand}</div><div class="desktop eyebrow">رهیارا / فضای کاری مشترک</div><div class="row">${but('خانه','go','data-key="board"','ghost')}${but('کارهای من','go','data-key="mine"','ghost')}${but('＋ پروژه','go','data-key="new"','primary')}${but('بایگانی','go','data-key="archive"','ghost')}${but('خروج','logout','','ghost tiny')}</div></header><div id="content">${body}</div></main></div>`;
}
function dueText(delta){if(delta===null)return 'بدون موعد';if(delta===0)return 'موعد امروز';return delta>0?`${fa(delta)} روز تا موعد`:`${fa(-delta)} روز از موعد گذشته` ;}
function blocked(p,key){return prerequisites(p.type,key).filter(k=>{const s=stageInfo(p,k);return !s.skip&&s.done<s.total;});}
const nameFor=(p,k)=>TYPES[p.type].stages.find(s=>s[0]===k)?.[1]||'کار عمومی';
function personalRows(projects){return projects.flatMap(p=>TYPES[p.type].stages.flatMap(([key,title])=>{
  const s=stageInfo(p,key);if(p.stages[key].assignee!==state.me.user||s.skip||s.done>=s.total)return [];
  return [{p,key,title,s,blocked:blocked(p,key).length>0,waiting:p.stages[key].status==='waiting'}];
})).sort((a,b)=>Number(a.blocked)-Number(b.blocked)||Number(a.waiting)-Number(b.waiting)||(a.p.due||'9999').localeCompare(b.p.due||'9999'));}
function card(p){
  const m=metrics(p), t=TYPES[p.type], qc=p.qcDue&&!p.stages.qc?.count, next=TYPES[p.type].stages.find(([k])=>{const s=stageInfo(p,k);return !s.skip&&s.done<s.total&&!blocked(p,k).length;});
  return `<button class="tile" data-do="go" data-key="p/${p.id}"><div class="spread">${pill(`${t.glyph} ${t.label}`)}<small>${m.complete?'✓ تکمیل شده':dueText(m.delta)}</small></div><strong>${e(p.name)}</strong>${meter(m)}<div class="spread"><small>${count(m.done,m.total)} واحد</small><b class="positive">${fa(m.pct)}٪</b></div>${next?`<small>پیگیری: ${next[1]} · ${person(p.stages[next[0]].assignee)}</small>`:''}${qc?`<small class="warn">کنترل کیفیت: ${jalali(p.qcDue)} · ${dueText(dayDiff(p.qcDue,dayKey(new Date())))}</small>`:''}${Object.keys(p.timers).length?`<small class="positive">◷ زمان‌سنج فعال: ${Object.keys(p.timers).map(person).join('، ')}</small>`:''}</button>`;
}
function filtered(list){return list.filter(p=>(state.type==='all'||p.type===state.type)&&p.name.toLowerCase().includes(state.search.trim().toLowerCase()));}
function cards(list){return filtered(list).map(card).join('')||'<p class="empty">پروژه‌ای در این نما نیست.</p>';}
function board(r){
  const active=state.projects.filter(p=>!p.archived), visible=r==='archive'?state.projects.filter(p=>p.archived):active;
  if(r==='mine'){
    const all=personalRows(active);
    const body=groups=>groups.map(({p,title,key,s})=>`<button class="tile" data-do="jump" data-id="${p.id}" data-key="${key}"><strong>${title}</strong><small>${e(p.name)} · ${count(s.done,s.total)} · ${dueText(metrics(p).delta)}</small></button>`).join('')||'<p class="empty">موردی نیست.</p>';
    return `<section class="hero"><span class="eyebrow">◎ میز کار شخصی</span><h1>کارهای ${person(state.me.user)}</h1><p class="sub">کارهای آماده، پیگیری‌ها و کارهایی که هنوز پیش‌نیاز دارند.</p></section>${[[all.filter(x=>!x.blocked&&!x.waiting),'آمادهٔ انجام'],[all.filter(x=>x.waiting),'منتظر پیگیری'],[all.filter(x=>x.blocked&&!x.waiting),'دارای پیش‌نیاز']].map(([a,t])=>`<h2 class="section">${t} · ${fa(a.length)}</h2><div class="tiles">${body(a)}</div>`).join('')}`;
  }
  const overdue=active.filter(p=>!metrics(p).complete&&(metrics(p).delta<0||(p.qcDue&&!p.stages.qc?.count&&dayDiff(p.qcDue,dayKey(new Date()))<0))).length;
  return `<section class="hero"><span class="eyebrow">✦ استودیو / ${r==='archive'?'بایگانی':'نمای کلی'}</span><h1>${r==='archive'?'پروژه‌های بایگانی‌شده':'اتاق فرمان پروژه‌ها'}</h1><p class="sub">${r==='archive'?'سوابق باقی می‌مانند و پروژه قابل بازگرداندن است.':'پیشرفت درس‌ها، تقسیم کار و موعد تحویل، یک‌جا.'}</p>${r==='archive'?'':art}</section>${r==='archive'?'':`<div class="stats">${stat('در جریان',fa(active.filter(p=>!metrics(p).complete).length))}${stat('تکمیل شده',fa(active.filter(p=>metrics(p).complete).length))}${stat('موعد گذشته',fa(overdue))}${stat('زمان ثبت‌شده',duration(active.reduce((a,p)=>a+(p.duration??metrics(p).duration),0)))}</div>`}<div class="spread section"><h2>پروژه‌ها</h2><div class="row filter"><input aria-label="جست‌وجوی نام پروژه" id="search" placeholder="جست‌وجوی نام پروژه" value="${e(state.search)}"><select id="typeFilter" aria-label="فیلتر نوع پروژه">${opt('all','همهٔ پروژه‌ها',state.type)}${Object.entries(TYPES).map(([k,t])=>opt(k,t.label,state.type)).join('')}</select></div></div><div class="tiles" id="tiles">${cards(visible)}</div>`;
}
function chapterFields(){return `<div class="input-chapter stack">${inp('نام فصل','chapterName','','maxlength="120"')}<div class="inline">${inp('تعداد درس برای ساخت خودکار','chapterCount','1','inputmode="numeric"')}<label class="field">یا عنوان درس‌ها (هر خط یک عنوان)<textarea name="chapterLessons" placeholder="مقدمه\nتمرین عملی"></textarea></label></div>${but('حذف این ردیف','removeChapterFields','','tiny ghost')}</div>`;}
function projectFields(p={}){return `${inp('نام پروژه','name',p.name,'maxlength="120" required')}<div class="inline">${dateInput('شروع برنامه (شمسی؛ خالی = روز ایجاد)','start',p.start)}${dateInput('موعد تحویل (شمسی؛ اختیاری)','due',p.due)}</div>`;}
const targetLabels={university:'تعداد تمرین‌ها',book:'تعداد فصل‌های کتاب',blog:'تعداد مطالب',other:'تعداد کارها'};
function createForm(){return `<section class="hero"><div class="eyebrow">＋ شروع پروژه</div><h1>پروژهٔ جدید</h1><p class="sub">با انتخاب نوع پروژه، مرحله‌ها و مسئول پیشنهادی خودکار تنظیم می‌شوند.</p></section><form class="box stack create" data-form="create">${projectFields()}<label class="field">نوع پروژه<select name="type" id="newType">${Object.entries(TYPES).map(([k,t])=>opt(k,t.label)).join('')}</select></label><div id="newTarget" hidden>${inp('تعداد واحدهای کار','target','1','inputmode="numeric"')}</div><label class="row" id="slidesToggle"><input type="checkbox" name="slides" checked> این دوره پاورپوینت دارد</label><div class="stack" id="newChapters"><h3>فصل‌ها و درس‌ها</h3><p class="muted">اگر فقط تعداد را بزنید، درس ۱، درس ۲ و… ساخته می‌شوند. اسمشان بعداً قابل تغییر است.</p><div class="stack" id="chapterInputs">${chapterFields()}</div><div>${but('＋ فصل دیگر','addChapterFields','','ghost')}</div></div><button class="btn primary">ایجاد پروژه</button></form>`;}
function stageForm(p,row){
 const [k,label,kind]=row,s=p.stages[k], m=stageInfo(p,k), deps=blocked(p,k);
 const editableSkip=p.type==='faradars'&&['slides','slideReview','exam','exercise','summary','wrap','extras'].includes(k);
 return `<details class="stage" data-stage="${k}" ${state.open.has(k)?'open':''}><summary><strong>${label}</strong>${pill(person(s.assignee))}${pill(e(m.status))}${!s.skip?`<small>${count(m.done,m.total)}</small>`:''}</summary><div class="stage-body">${deps.length?`<p class="muted mini">پیش‌نیاز پیشنهادی: ${deps.map(d=>nameFor(p,d)).join('، ')}</p>`:''}${s.skip?'<p class="muted">این مرحله در محاسبهٔ پیشرفت نیست.</p>':kind==='lesson'?`<div class="units">${p.chapters.map(c=>`<div class="chapter-title">${e(c.name)} · ${count(c.lessons.filter(l=>s.units.includes(l.id)).length,c.lessons.length)}</div>${c.lessons.map(l=>{const d=s.units.includes(l.id);return `<button type="button" class="unit" data-do="unit" data-stage="${k}" data-id="${l.id}" aria-pressed="${d}"><span>${d?'✓':'○'}</span>${e(l.name)}</button>`;}).join('')}`).join('')}</div>`:kind==='one'?`<div>${but(m.done?'بازگرداندن به انجام‌نشده':'✓ ثبت انجام','count',`data-stage="${k}" data-value="${m.done?0:1}"`,'primary')}</div>`:`<form class="inline" data-form="count" data-stage="${k}">${inp('تعداد انجام‌شده','value',fa(m.done),'inputmode="numeric" required')}<button class="btn">ثبت تعداد</button></form>`}${p.type==='maktab'&&k==='qc'&&p.stages.send.count?`<form class="inline" data-form="qcDate">${dateInput('موعد کنترل کیفیت','due',p.qcDue)}<button class="btn">ثبت موعد</button></form>`:''}<details class="fold"><summary class="mini">تنظیم مسئول و وضعیت</summary><form class="inline" data-form="stage" data-stage="${k}"><label class="field">مسئول<select name="assignee">${Object.keys(state.me.names).map(a=>opt(a,state.me.names[a],s.assignee)).join('')}</select></label><label class="field">وضعیت پیگیری<select name="status">${Object.entries(STAT).filter(([a])=>a!=='done').map(([a,n])=>opt(a,n,s.status)).join('')}</select></label>${editableSkip?`<label class="row"><input name="skip" type="checkbox" ${s.skip?'checked':''}> نیاز نیست</label>`:''}<button class="btn tiny">ذخیره</button></form></details></div></details>`;
}
function curriculum(p){return `<div class="stack">${p.chapters.map(c=>`<div class="box stack"><div class="spread"><h3 class="break">${e(c.name)} · ${fa(c.lessons.length)} درس</h3>${but('تغییر نام فصل','rename',`data-ch="${c.id}"`,'tiny')}</div>${c.lessons.map(l=>`<div class="spread"><span class="break">${e(l.name)}</span><div class="row">${but('تغییر نام','rename',`data-ch="${c.id}" data-id="${l.id}"`,'tiny ghost')}${but('حذف','removeLesson',`data-ch="${c.id}" data-id="${l.id}"`,'tiny ghost')}</div></div>`).join('')}<form class="inline" data-form="append" data-ch="${c.id}"><label class="field">افزودن درس‌ (هر خط یک عنوان)<textarea name="lessons" required></textarea></label><button class="btn">افزودن</button></form></div>`).join('')}<form class="box stack" data-form="chapter"><h3>افزودن فصل جدید</h3>${chapterFields().replace(but('حذف این ردیف','removeChapterFields','','tiny ghost'),'')}<button class="btn primary">افزودن فصل</button></form></div>`;}
const stageSelect=p=>`<label class="field">مرحله<select name="stage">${opt('','کار عمومی')}${TYPES[p.type].stages.filter(([k])=>!p.stages[k].skip).map(([k,title])=>opt(k,title)).join('')}</select></label>`;
function timePanel(p){const t=p.timers[state.me.user];return `<div class="box stack"><h2>زمان کار</h2>${Object.keys(p.timers).length?Object.entries(p.timers).map(([actor,v])=>`<p>${person(actor)} · ${nameFor(p,v.stage)} · <strong data-clock="${v.start}">${duration(Math.max(0,Date.now()-Date.parse(v.start)))}</strong></p>`).join(''):'<p class="muted">زمان‌سنج فعالی در این پروژه نیست.</p>'}${t?`<div>${but('■ توقف و ثبت زمان','stop','','primary')}</div>`:`<form class="inline" data-form="start">${stageSelect(p)}<button class="btn primary">▶ شروع زمان‌سنج من</button></form>`}<small>زمان‌سنج روی سرور ثبت می‌شود؛ بستن صفحه آن را متوقف نمی‌کند. قبل از رفتن سراغ پروژهٔ دیگر، زمان‌سنج قبلی را ببندید تا زمان دوبار حساب نشود.</small></div><form class="box stack" data-form="manual"><h3>ثبت دستی زمان کاری</h3><div class="inline">${stageSelect(p)}${inp('مدت به دقیقه','minutes','','inputmode="numeric" required')}</div>${inp('توضیح اختیاری','note','','maxlength="400"')}<button class="btn">ثبت مدت</button></form><div class="box"><h3>زمان ثبت‌شده به تفکیک نفر</h3>${Object.keys(state.me.names).map(a=>`<p class="log">${person(a)} · <b>${duration(p.logs.filter(l=>l.actor===a).reduce((s,l)=>s+l.ms,0))}</b></p>`).join('')}${p.logs.slice(-20).reverse().map(l=>`<div class="log"><strong>${person(l.actor)} · ${nameFor(p,l.stage)} · ${duration(l.ms)}</strong><br><small>${l.start?stamp(l.start)+' تا ':''}${stamp(l.end)}${l.start?'':' · ثبت دستی'}</small>${l.note?`<p class="note">${e(l.note)}</p>`:''}</div>`).join('')}</div>`;}
function history(p){return `<form class="box stack" data-form="note"><h3>یادداشت مشترک</h3><label class="field">متن یادداشت<textarea name="note" maxlength="2500" required placeholder="چه کاری انجام شد؟ برای نفر بعد چه مانده؟"></textarea></label><button class="btn primary">ثبت یادداشت</button></form><section class="box"><h2>گزارش فعالیت و تغییرات</h2>${state.events.length?state.events.map(x=>`<article class="log"><strong>${e(x.title)}</strong><br><small>${person(x.actor)} · ${stamp(x.at)}${x.ms!==undefined?' · '+duration(x.ms):''}</small>${x.note?`<p class="note">${e(x.note)}</p>`:''}</article>`).join(''):'<p class="empty">هنوز فعالیتی ثبت نشده.</p>'}${state.more?but('نمایش موارد قدیمی‌تر','more','','ghost'):''}</section>`;}
function project(p){
 const m=metrics(p), t=TYPES[p.type], gap=m.gap, qc=p.qcDue&&!p.stages.qc?.count;
 const lead=gap===null?'نیاز به شروع و موعد متفاوت':gap===0?'هم‌گام با برنامه':`${fa(Math.abs(gap))} واحد درصد ${gap>0?'جلوتر':'عقب‌تر'}`;
 const tabs=[['flow','مراحل کار'],...(isCourse(p.type)?[['curriculum','فصل و درس']]:[]),['time','زمان کار'],['history','یادداشت و گزارش'],['details','تنظیمات']];
 const panels={flow:()=>`<div class="stack">${t.stages.map(row=>stageForm(p,row)).join('')}</div>`,curriculum:()=>curriculum(p),time:()=>timePanel(p),history:()=>history(p),details:()=>`<form class="box stack" data-form="details">${projectFields(p)}${isCourse(p.type)?'':inp(targetLabels[p.type],'target',fa(p.target),'inputmode="numeric" required')}<button class="btn primary">ذخیرهٔ مشخصات</button></form><div class="box">${but(p.archived?'بازگرداندن پروژه':'بایگانی پروژه','archive','','ghost')}</div>`};
 return `<section class="hero"><div class="eyebrow">${t.glyph} ${t.label}${p.archived?' / بایگانی':''}</div><h1>${e(p.name)}</h1><p class="sub">${m.complete?`✓ تکمیل‌شده${p.completedAt?' · '+stamp(p.completedAt):''}`:dueText(m.delta)}${p.due?' · تحویل: '+jalali(p.due):''}</p><p class="sub mini">ایجاد: ${stamp(p.created)} · آخرین تغییر: ${stamp(p.updated)}</p>${qc?`<p class="sub warn">کنترل کیفیت: ${jalali(p.qcDue)} · ${dueText(dayDiff(p.qcDue,dayKey(new Date())))}</p>`:''}</section><div class="stats">${stat('پیشرفت · '+count(m.done,m.total)+' واحد',fa(m.pct)+'٪'+meter(m))}${stat('نسبت به برنامه | خطی',`<span class="${gap<0?'negative':gap>0?'positive':''}">${lead}</span>`)}${stat('زمان کاری ثبت‌شده',duration(m.duration))}${stat('برآورد با روند فعلی',m.complete?'به پایان رسیده':m.eta===null?'دادهٔ کافی نیست':`حدود ${fa(m.eta)} روز دیگر`)}</div><p class="muted mini" style="margin-bottom:12px">هر تیک، هر شمارش و هر مرحلهٔ تکی یک واحد است. مقایسه و برآورد خطی‌اند و تفاوت سختی درس‌ها یا زمان پاسخ پلتفرم را مدل نمی‌کنند.</p><div id="remote" class="notice" ${state.remote?'':'hidden'}>تغییر جدیدی از دستگاه دیگر ثبت شده. ${but('دریافت نسخهٔ جدید','refresh','','tiny')}</div><div class="tabs" role="group" aria-label="بخش‌های پروژه">${tabs.map(([k,title])=>but(title,'tab',`data-key="${k}" aria-pressed="${state.tab===k}"`,'ghost')).join('')}</div>${(panels[state.tab]||panels.flow)()}`;
}
function render(){if(!state.me)return;const r=route();const scroll=new Map([...app.querySelectorAll('.stage[open] .units')].map(el=>[el.closest('.stage').dataset.stage,el.scrollTop]));const active=document.activeElement?.closest('.unit');app.innerHTML=shell(r==='new'?createForm():isProject()?(state.p?project(state.p):'<div class="box empty">در حال دریافت پروژه…</div>'):board(r));for(const el of app.querySelectorAll('.stage[open] .units'))el.scrollTop=scroll.get(el.closest('.stage').dataset.stage)||0;if(active){const next=[...app.querySelectorAll('.unit')].find(b=>b.dataset.id===active.dataset.id&&b.dataset.stage===active.dataset.stage);next?.focus({preventScroll:true});}}
async function loadBoard(){const n=++boardVersion;const data=await api('/projects');if(n===boardVersion)state.projects=data.projects;}
async function loadHistory(id){const data=await api(`/projects/${id}/events`);if(route()===`p/${id}`){state.events=data.events;state.more=data.more;}}
function report(err){if(err.status===401&&state.me){state.me=null;loginPage('نشست تمام شده. دوباره وارد شوید.');}toast(err.message,true);}
let pendingStage='';
async function loadView(){if(!state.me)return;const ver=++viewVersion,r=route();state.p=null;state.tab='flow';state.open=new Set(pendingStage?[pendingStage]:[]);pendingStage='';state.remote=false;state.events=[];state.more=false;render();try{
 if(isProject()){
   const id=r.slice(2), {project:p}=await api(`/projects/${id}`);if(ver!==viewVersion)return;state.p=p;
 }else if(r!=='new')await loadBoard();
 if(ver===viewVersion&&r!=='new')render();
 }catch(err){if(ver===viewVersion){report(err);const content=document.querySelector('#content');if(content)content.innerHTML='<div class="box empty">اطلاعات دریافت نشد. از خانه دوباره وارد پروژه شوید.</div>';}}
}
async function refreshProject(){const id=state.p?.id;if(!id)return;const {project:p}=await api(`/projects/${id}`);if(route()!==`p/${id}`)return;state.p=p;state.remote=false;if(state.tab==='history')await loadHistory(id);if(route()===`p/${id}`)render();}
async function mutate(payload){
 const p=state.p;if(!p)return;
 try{const {project:next}=await api(`/projects/${p.id}`,'PATCH',{...payload,rev:p.rev});if(route()!==`p/${p.id}`)return;state.p=next;state.remote=false;
 if(payload.stage)state.open.add(payload.stage);if(state.tab==='history')await loadHistory(p.id);if(route()===`p/${p.id}`)render();toast('ثبت شد.');}
 catch(err){if(err.status===409&&route()===`p/${p.id}`){state.remote=true;const n=document.querySelector('#remote');if(n)n.hidden=false;throw Error('تغییر شما ثبت نشد. نسخهٔ جدید را دریافت کنید و دوباره اعمال کنید.');}throw err;}
}
const lines=v=>String(v||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
function num(v){const s=ascii(v).trim();return /^\d+$/.test(s)?Number(s):NaN;}
function chapterFieldsData(row){const titles=lines(row.querySelector('[name=chapterLessons]').value);if(!titles.length){const n=num(row.querySelector('[name=chapterCount]').value);if(!Number.isInteger(n)||n<1||n>300)throw Error('تعداد درس هر فصل باید بین ۱ و ۳۰۰ باشد.');for(let i=1;i<=n;i++)titles.push(`درس ${fa(i)}`);}return {name:row.querySelector('[name=chapterName]').value.trim()||'فصل جدید',lessons:titles};}
function readDetails(f){return {name:f.get('name'),start:fromJalali(f.get('start')),due:fromJalali(f.get('due')),target:num(f.get('target')||'1')};}
async function run(task,anchor){if(state.busy)return;state.busy=true;if(anchor)anchor.disabled=true;try{await task();}catch(err){report(err);}finally{state.busy=false;if(anchor)anchor.disabled=false;}}
app.addEventListener('submit',ev=>{const form=ev.target,key=form.dataset.form;if(!key)return;ev.preventDefault();const f=new FormData(form);
 run(async()=>{switch(key){
 case 'login':{try{const {token:value,...me}=await api('/login','POST',Object.fromEntries(f));if(hosted){if(!value)throw Error('نسخهٔ API هنوز برای ورود از GitHub Pages آماده نیست.');setToken(value);}state.me=me;await loadView();}catch(err){form.querySelector('.err').textContent=err.message;}return;}
 case 'create':{const type=f.get('type');const {project:p}=await api('/projects','POST',{...readDetails(f),type,slides:f.has('slides'),chapters:isCourse(type)?[...form.querySelectorAll('.input-chapter')].map(chapterFieldsData).map((c,i)=>({...c,name:c.name==='فصل جدید'?`فصل ${fa(i+1)}`:c.name})):[]});toast('پروژه ساخته شد.');go(`p/${p.id}`);return;}
 case 'details':return mutate({action:key,...readDetails(f)});
 case 'note':return mutate({action:key,note:f.get('note')});
 case 'count':return mutate({action:key,stage:form.dataset.stage,value:num(f.get('value'))});
 case 'stage':return mutate({action:key,stage:form.dataset.stage,assignee:f.get('assignee'),status:f.get('status'),skip:f.has('skip')});
 case 'qcDate':return mutate({action:key,due:fromJalali(f.get('due'))});
 case 'manual':return mutate({action:key,stage:f.get('stage'),minutes:num(f.get('minutes')),note:f.get('note')});
 case 'start':return mutate({action:'timerStart',stage:f.get('stage')});
 case 'chapter':return mutate({action:key,chapter:chapterFieldsData(form.querySelector('.input-chapter'))});
 case 'append':return mutate({action:key,chapter:form.dataset.ch,lessons:lines(f.get('lessons'))});
 }},ev.submitter);
});
app.addEventListener('click',ev=>{const b=ev.target.closest('[data-do]');if(!b)return;
 const {do:action,key,id,stage,value,ch}=b.dataset;
 if(action==='go'){go(key);return;}
 if(action==='jump'){pendingStage=key;go(`p/${id}`);return;}
 if(action==='addChapterFields'){document.querySelector('#chapterInputs').insertAdjacentHTML('beforeend',chapterFields());return;}
 if(action==='removeChapterFields'){const c=b.closest('.input-chapter');if(c.parentElement.children.length>1)c.remove();else toast('حداقل یک فصل برای دوره لازم است.',true);return;}
 run(async()=>{switch(action){
 case 'logout':if(hosted)setToken('');else await api('/logout','POST');viewVersion++;state.me=null;state.projects=[];state.p=null;loginPage();return;
 case 'tab':if(key==='history')await loadHistory(state.p.id);if(isProject()){state.tab=key;render();}return;
 case 'refresh':return refreshProject();
 case 'more':{const id=state.p.id,d=await api(`/projects/${id}/events?offset=${state.events.length}`);if(route()===`p/${id}`){state.events.push(...d.events.filter(x=>!state.events.some(y=>x.id===y.id)));state.more=d.more;render();}return;}
 case 'unit':return mutate({action,stage,lesson:id,done:b.getAttribute('aria-pressed')!=='true'});
 case 'count':return mutate({action,stage,value:Number(value)});
 case 'stop':return mutate({action:'timerStop'});
 case 'archive':if(confirm(state.p.archived?'پروژه به نمای اصلی برگردد؟':'پروژه بایگانی شود؟'))await mutate({action});return;
 case 'rename':{const c=state.p.chapters.find(x=>x.id===ch), old=id?c.lessons.find(x=>x.id===id).name:c.name;const name=prompt('نام جدید',old);if(name?.trim()&&name!==old)await mutate({action,chapter:ch,lesson:id,name});return;}
 case 'removeLesson':if(confirm('این درس و تیک‌های آن از پیشرفت حذف شوند؟ سابقهٔ تغییر باقی می‌ماند.'))await mutate({action,chapter:ch,lesson:id});return;
 }},b);
});
app.addEventListener('toggle',ev=>{const d=ev.target;if(d.matches?.('.stage')&&d.isConnected){if(d.open)state.open.add(d.dataset.stage);else state.open.delete(d.dataset.stage);}},true);
function updateCards(){const el=document.querySelector('#tiles');if(el)el.innerHTML=cards(state.projects.filter(p=>p.archived===(route()==='archive')));}
app.addEventListener('input',ev=>{if(ev.target.id==='search'){state.search=ev.target.value;updateCards();}});
app.addEventListener('change',ev=>{const el=ev.target;if(el.id==='typeFilter'){state.type=el.value;updateCards();}if(el.id==='newType'){
 document.querySelector('#newChapters').hidden=!isCourse(el.value);document.querySelector('#slidesToggle').hidden=el.value!=='faradars';const target=document.querySelector('#newTarget');target.hidden=isCourse(el.value);target.querySelector('label').firstChild.textContent=targetLabels[el.value]||'تعداد واحدهای کار';
}});
window.addEventListener('hashchange',loadView);
setInterval(()=>document.querySelectorAll('[data-clock]').forEach(el=>el.textContent=duration(Math.max(0,Date.now()-Date.parse(el.dataset.clock)))),1000);
let polling=false;
setInterval(async()=>{
 if(!state.me||state.busy||document.hidden||route()==='new'||polling)return;
 const r=route();polling=true;
 try{
  if(isProject()&&state.p){const {project:p}=await api(`/projects/${state.p.id}`);if(route()===r&&state.p&&p.rev>state.p.rev){state.remote=true;const el=document.querySelector('#remote');if(el)el.hidden=false;}}
  else if(!isProject()){await loadBoard();if(route()===r&&!state.busy&&!app.contains(document.activeElement))render();else if(route()===r&&['search','typeFilter'].includes(document.activeElement?.id))updateCards();}
 }catch(err){if(err.status===401)report(err);}finally{polling=false;}
},15000);
try{state.me=await api('/me');await loadView();}catch(err){loginPage(err.status===401?'':err.message);}
