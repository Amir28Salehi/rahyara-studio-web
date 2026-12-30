import {jalali,fromJalali} from './dates.js';
export const TYPES={faradars:'فرادرس',maktab:'مکتب‌خونه',university:'تصحیح تمرین',book:'کتاب'};
export const DAYS=['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
export const PRIORITY={high:'زیاد',normal:'عادی',low:'کم'};
// id, label, owner (platform means tracking only), scope, dependencies
export const FLOW={
 faradars:[['title','هماهنگی عنوان','a','one',[]],['contract','امضای قرارداد','a','one',['title']],['slides','آماده‌سازی اسلایدها','b','unit',['contract']],['record','ضبط ویدیوها','a','unit',['contract','slides']],['send','ارسال ویدیوها','a','unit',['record']],['intro','ضبط ویدیوی معرفی دوره','a','one',['send']],['wrap','ضبط ویدیوی جمع‌بندی','a','one',['send']],['delivery','ارسال فایل‌های تکمیلی و تحویل نهایی','a','one',['send']],['edit','بررسی و تدوین فرادرس','platform','unit',['send']],['review','بازبینی ویدیوها','b','unit',['edit']],['publish','انتشار فرادرس','platform','one',['review','intro','wrap','delivery']]],
 maktab:[['outline','طراحی ساختار و سرفصل','a','one',[]],['design','آماده‌سازی محتوای درس','b','unit',['outline']],['record','ضبط درس','a','unit',['design']],['edit','تدوین درس','b','unit',['record']],['intro','ضبط ویدیوی معرفی دوره','a','one',['edit']],['send','ارسال دوره','b','one',['edit','intro']],['extras','ارسال فایل‌های جانبی','a','one',['edit']],['qc','کنترل کیفیت مکتب‌خونه','platform','one',['send','extras']],['publish','انتشار مکتب‌خونه','platform','one',['qc']]],
 book:[['write','اتمام نگارش فصل','b','unit',[]],['review','بازبینی فصل','a','unit',['write']],['final','تایید نهایی فصل','b','unit',['review']]],university:[]};
const tehran=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'});
export const today=(d=new Date())=>tehran.format(d);
export const weekday=d=>new Date(d+'T12:00:00Z').getUTCDay();
export const daysAfter=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
export const other=a=>a==='a'?'b':'a';
export const allSlots=(p,s)=>s[3]==='unit'?p.units.map(u=>u.id):['-'];
export const checked=(p,k,u)=>!!p.done[k]?.includes(u);
export const videoCheckpoint={faradars:'delivery',maktab:'send'};
const legacyFlow={faradars:FLOW.faradars.filter(([k])=>!['intro','wrap'].includes(k)).map(s=>s[0]==='publish'?[...s.slice(0,4),['review','delivery']]:s),maktab:FLOW.maktab.map(s=>s[0]==='intro'?[...s.slice(0,4),['outline']]:s)};
export function steps(p){
 const checkpoint=videoCheckpoint[p.type];
 // Previously submitted courses aren't asked to complete steps their original flow didn't require.
 const legacy=!p.videoFlow&&checkpoint&&(p.archived||checked(p,checkpoint,'-'));
 const flow=legacy?legacyFlow[p.type]:FLOW[p.type];
 return flow.filter(([k])=>k!=='slides'||p.slides).map(s=>
  !legacy&&!p.videoFlow&&p.type==='maktab'&&s[0]==='intro'&&checked(p,'intro','-')?[...s.slice(0,4),['outline']]:s
 );
}
export function videoWait(p,k){
 if(p.type==='faradars'&&['intro','wrap','delivery'].includes(k))return 'پس از ثبت ارسال همهٔ ویدیوهای درس';
 return p.type==='maktab'&&k==='intro'&&steps(p).find(s=>s[0]===k)?.[4].includes('edit')?'پس از تکمیل تدوین همهٔ ویدیوهای درس':'';
}
const revisable={faradars:['slides'],maktab:['design','edit'],book:['write']};
export const revisionFor=(p,k,u)=>p.revisions?.[k]?.[u];
export const revisionKey=(p,displayKey)=>p.type==='book'&&displayKey==='review'?'write':p.type!=='book'&&revisable[p.type]?.includes(displayKey)?displayKey:null;
export function revisionBlock(p,k,u,actor){
 const stages=steps(p),step=stages.find(s=>s[0]===k);
 if(actor!=='a'||!revisable[p.type]?.includes(k))return 'forbidden';
 if(p.archived||!step||!allSlots(p,step).includes(u)||!checked(p,k,u))return 'unavailable';
 // Book review may be revoked before final approval; never undo already-used work in other flows.
 const book=p.type==='book';
 const used=stages.some(s=>s[4].includes(book?'review':k)&&(s[3]==='one'?checked(p,s[0],'-'):checked(p,s[0],u)));
 return used?'used':null;
}
export function eligible(p,s,u){return s[4].every(k=>{const dep=steps(p).find(x=>x[0]===k);return !dep||(dep[3]==='unit'&&s[3]==='unit'?checked(p,k,u):allSlots(p,dep).length>0&&allSlots(p,dep).every(id=>checked(p,k,id)));});}
// Shared by the stage controls and the server; never include locked or already completed units.
export function bulkSlots(p,s){return s[3]==='unit'?allSlots(p,s).filter(u=>!checked(p,s[0],u)&&eligible(p,s,u)):[];}
export function canUndo(p,step,unit){
 const key=step[0];if(!checked(p,key,unit))return false;
 const next={...p,done:{...p.done,[key]:p.done[key].filter(u=>u!==unit)}};
 return !steps(p).some(s=>s[0]!==key&&s[4].includes(key)&&allSlots(p,s).some(u=>checked(p,s[0],u)&&!eligible(next,s,u)));
}
export function progress(p){if(p.type==='university')return [p.graded,p.target];const pairs=steps(p).flatMap(s=>allSlots(p,s).map(id=>[s[0],id]));return [pairs.filter(([k,id])=>checked(p,k,id)).length,pairs.length];}
export function ready(p){if(p.archived)return [];if(p.type==='university')return [{key:'grade',unit:'-',owner:'b',label:`تصحیح تمرین‌ها (${p.graded} از ${p.target})`,kind:'grade'}];return steps(p).flatMap(s=>allSlots(p,s).filter(id=>!checked(p,s[0],id)&&eligible(p,s,id)).map(unit=>({key:s[0],unit,owner:s[2],kind:'step',revision:revisionFor(p,s[0],unit),label:s[1]+(unit==='-'?'':' · '+p.units.find(u=>u.id===unit).name)})));}
export function sortTasks(items,d=today()){
 const rank=x=> (x.due&&x.due<d?400:x.due===d?300:0)+({high:120,normal:60,low:0}[x.priority]||0)+(x.due&&x.due>d&&x.due<=daysAfter(d,2)?32:0)+(x.revision?24:0)+(x.handoff?12:0)-(x.blog?100:0);
 return [...items].sort((a,b)=>rank(b)-rank(a)||(a.due||'9999').localeCompare(b.due||'9999')||(a.time||'99').localeCompare(b.time||'99')||a.label.localeCompare(b.label,'fa'));
}
const months=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const jt=(y,m,d)=>fromJalali(`${y}/${String(m).padStart(2,'0')}/${String(d).padStart(2,'0')}`);
export function calendarMonth(day,offset=0){const [y,m]=jalali(day).replace(/[۰-۹]/g,x=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).split('/').map(Number);const index=y*12+m-1+offset, yy=Math.floor(index/12),mm=index%12+1;const first=jt(yy,mm,1), cells=Array.from({length:(weekday(first)+1)%7},()=>null);for(let i=1;i<=31;i++){try{cells.push({day:i,iso:jt(yy,mm,i)});}catch{break;}}return {label:`${months[mm-1]} ${yy}`,cells};}
// A conservative calendar-day estimate: time blocks are added, rather than promising overlap.
export function forecastDays(p,day=today()){
 if(p.archived)return 0;
 const flow=steps(p),count=k=>{const s=flow.find(x=>x[0]===k);return s?allSlots(p,s).filter(u=>!checked(p,k,u)).length:0;};
 if(p.type==='maktab'){
  const elapsed=checked(p,'send','-')&&checked(p,'extras','-')&&p.platformStarted?Math.max(0,(Date.parse(day)-Date.parse(p.platformStarted))/86400000):0;
  return Math.ceil(count('design')/3)+Math.ceil(count('record')/3)+Math.ceil(count('edit')/2)+count('intro')+(count('publish')?Math.max(0,10-elapsed):0);
 }
 if(p.type==='faradars'){
  const group=['intro','wrap','delivery'].filter(k=>flow.some(s=>s[0]===k));
  return Math.ceil(count('slides')/3)+Math.ceil(count('record')/3)+Math.ceil(count('edit')/3)+Math.ceil(count('review')/8)+Math.ceil(2*group.reduce((n,k)=>n+count(k),0)/group.length);
 }
 return 0;
}
export const historical={faradars:[
 'آموزش یادگیری ماشین با پایتون + الگوریتم‌های کاربردی و پیاده‌سازی پروژه در Python + گواهینامه','آموزش هوش مصنوعی توضیح پذیر XAI در پایتون + پروژه عملی + گواهینامه','آموزش برنامه نویسی پایتون + مثال‌ها و پروژه عملی + گواهینامه','آموزش یادگیری عمیق – تحلیل منحنی خطا و عیب یابی مدل‌ – پیشرفته + گواهینامه','آموزش تصمیم گیری مبتنی بر داده – مبانی تا کاربردهای عملی + گواهینامه','آموزش داده کاوی در زبان R + پروژه عملی + گواهینامه','آموزش آمار با R + مدل‌سازی و یادگیری ماشین – پیشرفته + گواهینامه','آموزش یادگیری فدرال Federated Learning با پایتون + پروژه عملی + گواهینامه'],maktab:[
 'آموزش جامع ارسال مقاله به مجلات علمی: از انتخاب مجله تا انتشار','آموزش جامع آمار و احتمالات برای یادگیری ماشین','آموزش جامع داده‌کاوی در پایتون','آموزش جامع داده‌کاوی','هوش مصنوعی برای مدیران: رویکردها، تکنیک‌ها و کاربردهای اجرایی','بهینه‌سازی مدل‌های یادگیری ماشین: تیوری و تکنیک‌ها','آموزش نگارش مقاله مروری حرفه‌ای با روش‌های سیستماتیک','آموزش تصمیم‌گیری داده‌محور با پایتون']};
