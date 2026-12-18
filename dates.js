const fmt=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}),
  latin=new Intl.DateTimeFormat('en-u-ca-persian',{timeZone:'UTC',year:'numeric',month:'2-digit',day:'2-digit'}),
  time=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{timeZone:'Asia/Tehran',dateStyle:'medium',timeStyle:'short'});
export const fa=v=>new Intl.NumberFormat('fa-IR').format(v);
export const ascii=v=>String(v).replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)%16));
export const jalali=d=>d?fmt.format(new Date(d+'T12:00:00Z')):'';
export const stamp=d=>time.format(new Date(d));
export function fromJalali(raw){
  const v=ascii(raw).trim();if(!v)return '';
  const m=/^(13\d\d|14\d\d|15\d\d)[/-](\d{1,2})[/-](\d{1,2})$/.exec(v);
  if(m){
    const [,y,mo,da]=m.map(Number), start=Date.UTC(y+621,2,19,12);
    if(mo>=1&&mo<=12&&da>=1&&da<=31){
      const expected=`${mo}/${da}/${y}`;
      for(let i=0;i<369;i++){
        const d=new Date(start+i*86400000);
        const p=Object.fromEntries(latin.formatToParts(d).map(x=>[x.type,x.value]));
        if(`${+p.month}/${+p.day}/${+p.year}`===expected && /^20\d{2}/.test(d.toISOString()))return d.toISOString().slice(0,10);
      }
    }
  }
  throw Error('تاریخ معتبر شمسی وارد کنید؛ نمونه: ۱۴۰۵/۰۹/۲۷.');
}
export function duration(ms){const m=Math.floor(ms/60000);return m===0?(ms?'کمتر از یک دقیقه':'۰ دقیقه'):[m>=60?`${fa(Math.floor(m/60))} ساعت`:'',m%60?`${fa(m%60)} دقیقه`:''].filter(Boolean).join(' و ');}
