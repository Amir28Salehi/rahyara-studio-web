export function studioAlerts({toast}){
 let audio=null,enabled=false;
 const supported=()=>typeof Notification!=='undefined';
 async function unlock(){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;audio??=new Audio();await audio.resume();return audio.state==='running';}catch{return false;}}
 function chime(urgent=false){if(audio?.state!=='running')return false;const tones=urgent?[540,700,870]:[660,830];for(const [i,f] of tones.entries()){const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.14;o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.13,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.19);}return true;}
 function announce(text,target,{timer=false}={}){toast(text);if(enabled||timer)chime(timer);if(!supported()||Notification.permission!=='granted'||(!document.hidden&&document.hasFocus()))return;try{const n=new Notification('استودیو رهیارا',{body:text,tag:'studio-'+target,icon:'./brand.svg'});n.onclick=()=>{window.focus();location.hash=target;n.close();};setTimeout(()=>n.close(),9000);}catch{}}
 async function enable(){enabled=await unlock();toast(enabled?'صدای پیام‌ها و اعلان‌ها فعال شد.':'پخش صدا در این مرورگر فعال نشد.');if(enabled)chime();}
 async function desktop(){if(!supported()){toast('این مرورگر اعلان دسکتاپ را پشتیبانی نمی‌کند.');return;}try{const permission=await Notification.requestPermission();toast(permission==='granted'?'اعلان دسکتاپ فعال شد.':'اجازهٔ اعلان را می‌توانید در تنظیمات مرورگر بدهید.');}catch{toast('فعال‌کردن اعلان دسکتاپ ممکن نشد.');}}
 function reset(){enabled=false;}
 return {announce,enable,desktop,unlock,chime,reset};
}

export function timerState(){
 let phase='work',preset=true,work=20*60e3,left=work,deadline=0,watchStart=null,elapsed=0,status='آمادهٔ شروع';
 return {
  start(now){if(!deadline){deadline=now+left;status=phase==='rest'?'استراحت چشم در حال اجراست.':'زمان کار در حال اجراست.';}},
  pause(now){if(deadline){left=Math.max(0,deadline-now);deadline=0;status='زمان‌سنج مکث شده.';}},
  configure(minutes=null){preset=minutes===null;work=(minutes??20)*60e3;phase='work';left=work;deadline=0;status='آمادهٔ شروع';},
  watch(now){if(watchStart===null)watchStart=now;else{elapsed+=now-watchStart;watchStart=null;}},
  clearWatch(){elapsed=0;watchStart=null;},
  read(now){return {phase,preset,work,left:deadline?Math.max(0,deadline-now):left,running:!!deadline,elapsed:elapsed+(watchStart===null?0:now-watchStart),watching:watchStart!==null,status};},
  tick(now){if(!deadline||now<deadline)return '';if(!preset){left=work;deadline=0;return status='زمان تعیین‌شده تمام شد.';}if(phase==='work'){phase='rest';deadline=now+20000;return status='وقت استراحت چشم: به نقطه‌ای دور نگاه کنید.';}phase='work';deadline=now+work;return status='استراحت تمام شد؛ چرخهٔ بعد شروع شد.';}
 };
}
export function studioTimer({fa,alerts}){
 let state=timerState();
 const fmt=(ms,up=false)=>{const s=(up?Math.ceil:Math.floor)(ms/1000),pad=n=>String(n).padStart(2,'0');return `${s>=3600?pad(Math.floor(s/3600))+':':''}${pad(Math.floor(s/60)%60)}:${pad(s%60)}`.replace(/\d/g,d=>fa(Number(d)));};
 function layout(){const s=state.read(Date.now());return `<div class="studio-timers" data-timer><section class="box stack timer-box"><h2>زمان‌سنج استراحت چشم</h2><p class="sub">هر ۲۰ دقیقه، ۲۰ ثانیه به نقطه‌ای حدود ۶ متر دورتر نگاه کنید. در حالت ۲۰–۲۰–۲۰، چرخه خودکار تکرار می‌شود.</p><div class="row"><button class="btn" type="button" data-clock="preset">حالت ۲۰–۲۰–۲۰</button><label class="field">تایمر دلخواه (دقیقه)<input name="timer-minutes" type="number" min="1" max="180" step="1" value="${s.work/60000}"></label><button class="btn" type="button" data-clock="custom">تنظیم</button></div><div class="timer-face" data-clock-face><span data-clock-phase></span><strong dir="ltr" data-clock-left></strong></div><p data-clock-status role="status"></p><div class="row"><button class="btn primary" type="button" data-clock="toggle"></button><button class="btn" type="button" data-clock="reset">از نو</button><button class="btn" type="button" data-clock="test">تست صدا</button></div></section><section class="box stack timer-box"><h2>کرنومتر</h2><p class="sub">مدت کار را مستقل از زمان‌سنج اندازه بگیرید.</p><div class="timer-face"><strong dir="ltr" data-clock-watch></strong></div><div class="row"><button class="btn primary" type="button" data-clock="stopwatch"></button><button class="btn" type="button" data-clock="clear">صفر کردن</button></div></section></div><p class="sub timer-help">تایمر در تب‌های دیگر همین پنل ادامه دارد. صفحه را باز نگه دارید؛ مرورگر، حالت خواب یا بی‌صدا ممکن است پخش هشدار را محدود کند.</p>`;}
 function paint(){const root=document.querySelector('[data-timer]');if(!root)return;const s=state.read(Date.now());const show=(q,t)=>{const el=root.querySelector(q);if(el.textContent!==t)el.textContent=t;};show('[data-clock-phase]',s.phase==='rest'?'استراحت چشم':s.preset?'چرخهٔ ۲۰–۲۰–۲۰':'تایمر دلخواه');show('[data-clock-left]',fmt(s.left,true));show('[data-clock-watch]',fmt(s.elapsed));show('[data-clock-status]',s.status);show('[data-clock=toggle]',s.running?'مکث':'شروع');show('[data-clock=stopwatch]',s.watching?'توقف':'شروع');root.querySelector('[data-clock-face]').classList.toggle('rest',s.phase==='rest');root.querySelector('[data-clock=preset]').setAttribute('aria-pressed',String(s.preset));}
 function tick(){const text=state.tick(Date.now());if(text)alerts.announce(text,'timer',{timer:true});paint();}
 function action(b){const now=Date.now(),input=b.closest('[data-timer]').querySelector('input');tick();const s=state.read(now);switch(b.dataset.clock){case 'preset':state.configure();input.value=20;break;case 'custom':if(!input.reportValidity()||!input.value)return;state.configure(input.valueAsNumber);break;case 'toggle':if(s.running)state.pause(now);else{void alerts.unlock();state.start(now);}break;case 'reset':state.configure(s.preset?null:s.work/60000);break;case 'test':void alerts.unlock().then(ok=>{if(ok)alerts.chime(true);else alerts.announce('پخش صدا در این مرورگر فعال نشد.','timer');});break;case 'stopwatch':state.watch(now);break;case 'clear':state.clearWatch();break;}paint();}
 const interval=setInterval(tick,250);document.addEventListener('visibilitychange',tick);window.addEventListener('focus',tick);
 return {layout,paint,action,reset:()=>{state=timerState();},dispose:()=>{clearInterval(interval);document.removeEventListener('visibilitychange',tick);window.removeEventListener('focus',tick);}};
}
