import {ascii,jalali} from './dates.js';
import {daysAfter} from './workflow.js';
export const repeatUnits={once:'یک‌بار',day:'روز',week:'هفته',month:'ماه'};
export const taskModes={deadline:'مهلت انجام',fixed:'زمان ثابت'};
const iso=d=>d.toISOString().slice(0,10);
const persian=s=>ascii(jalali(s)).split('/').map(Number);
const monthIndex=([y,m])=>y*12+m-1;
function monthDay(m,day){
 const y=Math.floor(m/12);
 let lo=0,hi=369;
 const start=iso(new Date(Date.UTC(y+621,2,19)));
 // Find the first matching or later date, then clamp past-end days to the month's last day.
 while(lo<hi){const mid=(lo+hi)>>1,parts=persian(daysAfter(start,mid)),index=monthIndex(parts);if(index<m||(index===m&&parts[2]<day))lo=mid+1;else hi=mid;}
 const result=daysAfter(start,lo);
 return monthIndex(persian(result))===m?result:daysAfter(result,-1);
}
// Recurring tasks show today or the next occurrence. Missed dates do not create a backlog.
export function occurrence(t,day){
 if(t.unit==='once'||day<=t.start)return t.start;
 if(t.unit==='month'){
  const original=persian(t.start),start=monthIndex(original),nth=Math.floor((monthIndex(persian(day))-start)/t.frequency);
  const at=n=>monthDay(start+n*t.frequency,original[2]);
  const candidate=at(nth);return candidate>=day?candidate:at(nth+1);
 }
 const step=t.frequency*(t.unit==='week'?7:1),age=(Date.parse(day)-Date.parse(t.start))/86400000;
 return daysAfter(t.start,Math.ceil(age/step)*step);
}
