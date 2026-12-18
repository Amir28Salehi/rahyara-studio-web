export const TYPES = {
  faradars: {label:'فرادرس', glyph:'◈', stages:[
    ['title','هماهنگی عنوان','one','b'],['contract','امضای قرارداد','one','b'],['slides','ساخت پاورپوینت','lesson','b'],['slideReview','ارسال و تأیید پاورپوینت','one','b'],['record','ضبط درس‌ها','lesson','a'],['send','ارسال ویدیوهای درس','lesson','b'],['platformEdit','بررسی و تدوین فرادرس','lesson','b'],['exam','طراحی آزمون','one','b'],['exercise','طراحی پروژهٔ دوره','one','b'],['summary','ضبط چکیده','one','a'],['wrap','ضبط ویدیوی جمع‌بندی','one','a'],['extras','ارسال فایل‌های تکمیلی','one','b'],['finish','تحویل نهایی','one','b']]},
  maktab: {label:'مکتب‌خونه', glyph:'◉', stages:[
    ['outline','طراحی ساختار و سرفصل','one','b'],['design','آماده‌سازی محتوا','lesson','b'],['record','ضبط درس‌ها','lesson','a'],['edit','تدوین درس‌ها','lesson','b'],['intro','ضبط ویدیوی معرفی','one','a'],['send','ارسال دوره','one','b'],['qc','کنترل کیفیت','one','b'],['publish','انتشار دوره','one','b']]},
  university: {label:'دانشگاه', glyph:'◇', stages:[['prepare','دریافت و آماده‌سازی تمرین‌ها','one','a'],['grade','تصحیح تمرین‌ها','count','b'],['return','تحویل نتایج','one','b']]},
  book: {label:'کتاب', glyph:'▤', stages:[['outline','طرح و سرفصل کتاب','one','a'],['write','نگارش فصل‌ها','count','b'],['review','بازبینی فصل‌ها','count','a'],['finish','تحویل نسخه','one','b']]},
  blog: {label:'بلاگ رهیارا', glyph:'✦', stages:[['idea','انتخاب موضوع','one','b'],['write','نگارش مطالب','count','b'],['edit','ویرایش مطالب','count','b'],['publish','انتشار مطالب','count','b']]},
  other: {label:'کار مشترک', glyph:'✧', stages:[['plan','برنامه‌ریزی','one','b'],['work','انجام کارها','count','b'],['finish','تحویل نهایی','one','b']]}
};
export const STAT = {doing:'در جریان', waiting:'منتظر پاسخ / بررسی', paused:'متوقف', todo:'شروع نشده', done:'انجام شده'};
export const isCourse = type => ['faradars','maktab'].includes(type);
export const lessons = p => p.chapters.flatMap(c=>c.lessons);
export const stageInfo = (p,s) => {
  const row = TYPES[p.type].stages.find(x=>x[0]===s);
  const data=p.stages[s];
  const total=row[2]==='lesson'?lessons(p).length:row[2]==='count'?p.target:1;
  const done=row[2]==='lesson'?lessons(p).filter(l=>data.units.includes(l.id)).length:data.count;
  return {total,done,skip:data.skip,status: data.skip?'حذف از برنامه':total&&done===total?STAT.done:data.status==='todo'&&done>0?STAT.doing:STAT[data.status]};
};
export function progress(p){
  const stats = TYPES[p.type].stages.map(([id])=>stageInfo(p,id)).filter(s=>!s.skip);
  const total=stats.reduce((a,s)=>a+s.total,0), done=stats.reduce((a,s)=>a+s.done,0);
  return {done,total,pct:total?Math.round(done/total*100):0, complete:total>0&&done===total};
}
const tehran = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'});
export const dayKey = d => tehran.format(new Date(d));
const DAY=86400000;
export const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);
export const dayDiff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/DAY);
export function metrics(p, now = new Date()){
  const pr=progress(p),today=dayKey(now), delta=p.due?dayDiff(p.due,today):null;
  const start=p.start||dayKey(p.created), elapsed=dayDiff(today,start);
  const totalDays=p.due&&dayDiff(p.due,start);
  const actual=pr.total?pr.done/pr.total:0;
  const expected=totalDays>0?Math.min(1,Math.max(0,elapsed/totalDays)):null;
  const eta=!pr.complete&&elapsed>=2&&pr.done>=2?Math.ceil((pr.total-pr.done)*elapsed/pr.done):null;
  return {...pr, delta, expected, gap: expected===null?null:Math.round((actual-expected)*100), eta,
    duration:p.logs.reduce((a,l)=>a+l.ms,0)};
}
export function prerequisites(type,stage){
  if(type==='faradars') return ({contract:['title'],slides:['contract'],slideReview:['slides'],record:['contract','slideReview'],send:['record'],platformEdit:['send'],extras:['exam','exercise','summary','wrap'],finish:['platformEdit','extras']})[stage]||[];
  if(type==='maktab') return ({design:['outline'],record:['design'],edit:['record'],send:['edit','intro'],qc:['send'],publish:['qc']})[stage]||[];
  return [];
}
