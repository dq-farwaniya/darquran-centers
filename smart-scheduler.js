(function(){'use strict';
 const escape=window.DQMC?.escape||esc;let preview=null,dialog;
 const can=()=>role()==='admin'||(role()==='edit'&&hasScope2026('schedule'));
 const fingerprint=()=>JSON.stringify(rows);
 function open(){
  if(!can())return alert('توزيع الحصص متاح لمن لديه صلاحية تعديل الجدول.');
  if(!window.dqRequirePersistence20261029?.())return;
  if(!rows.length)return alert('أضيفي المعلمات أولًا، أو استعيدي نسخة بيانات المركز المعتمدة.');
  preview=null;
  if(!dialog){dialog=document.createElement('dialog');dialog.id='dqSmartDialog';dialog.className='no-print';dialog.innerHTML=`<style>#dqSmartDialog{width:min(1000px,96vw);max-width:1000px;max-height:92vh;border:0;border-radius:18px;padding:24px;font:15px Tahoma;direction:rtl;color:#172b4b}#dqSmartDialog::backdrop{background:#071832bb}#dqSmartDialog label{display:block;margin:12px 0}#dqSmartDialog textarea{width:100%;min-height:145px;font:15px/2 Tahoma}#dqSmartDialog .smart-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}#dqSmartDialog input,#dqSmartDialog select{width:100%;padding:10px;font:inherit}#dqSmartDialog input[type=checkbox]{width:auto}#dqSmartDialog .smart-actions{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}#dqSmartDialog button{padding:12px;min-height:44px;font:inherit;cursor:pointer}#dqSmartDialog table{width:100%;border-collapse:collapse}#dqSmartDialog td,#dqSmartDialog th{border:1px solid #ccd4e2;padding:8px}#dqSmartDialog #smartError{color:#a22536;white-space:pre-wrap;line-height:1.8}#dqSmartDialog summary{cursor:pointer}#dqSmartDialog #smartResult{max-height:300px;overflow:auto}</style>
  <h2>العقل الذكي — توزيع الحصص</h2><p>اختاري المعلمة والمادة والفصل وعدد الحصص. راجعي النتيجة قبل اعتمادها، وبعدها يبقى التعديل اليدوي متاحًا.</p>
  <div class="smart-form"><label>المعلمة<select id="smartTeacher"></select></label><label>المادة<input id="smartSubject" list="smartSubjects" maxlength="100"><datalist id="smartSubjects"></datalist></label><label>الفصل<select id="smartClass"></select></label><label>عدد الحصص<input id="smartCount" type="number" min="1" max="20" value="1"></label></div>
  <div class="smart-actions"><button type="button" id="smartAddLesson">إضافة طلب توزيع</button></div>
  <div class="smart-form"><label>اليوم<select id="smartDay"><option value="الكل">كل الأيام</option></select></label><label>الحصة<select id="smartPeriod"><option value="الكل">كل الحصص</option></select></label><label>حد حصص المعلمة يوميًا<input id="smartLimit" type="number" min="1" max="4" value="2"></label></div>
  <div class="smart-actions"><button type="button" id="smartAddBlock">منع المعلمة من الموعد</button><button type="button" id="smartAddLimit">إضافة الحد اليومي</button><button type="button" id="smartAddFixed">تثبيت حصة في الموعد</button></div>
  <label>الأوامر — كل أمر في سطر<textarea id="smartCommands" placeholder="استخدمي الأزرار لإضافة الأوامر، أو اكتبي إحدى الصيغ الموضحة أدناه"></textarea></label>
  <details><summary>صيغ الأوامر المدعومة</summary><p>وزع | اسم المعلمة الكامل | المادة | الفصل | ٢<br>منع | اسم المعلمة الكامل | الأحد | الأولى،الثانية<br>حد يومي | اسم المعلمة الكامل | ٢<br>تثبيت | اسم المعلمة الكامل | المادة | الفصل | الثلاثاء | الثالثة</p><p>وتُقبل الصيغة: المعلمة «الاسم الكامل» تدرس «المادة» للفصل «الفصل» بعدد ٢<br>المعلمة «الاسم الكامل» لا تداوم يوم الأحد</p><p>هذه أداة توزيع بالشروط المحددة أعلاه. أي سطر غير مفهوم يوقف المعاينة حتى تصحيحه.</p></details>
  <label><input type="checkbox" id="smartRearrange"> السماح بإعادة توزيع الحصص الحالية مع بقاء كل مادة وفصل لدى المعلمة نفسها</label>
  <p>عند عدم تحديد الخيار، تبقى جميع الخانات الحالية مثبتة. الإضافات تُضاف إلى الحصص الحالية؛ لا تكرري طلب حصة موجودة إلا إذا أردت زيادة عددها.</p>
  <div class="smart-actions"><button type="button" class="action" id="smartPreview">معاينة التوزيع</button><button type="button" class="action" id="smartApply" disabled>اعتماد التوزيع</button><button type="button" id="smartClose">إغلاق</button></div>
  <p id="smartError" role="status" aria-live="polite"></p><div id="smartResult"></div>`;
   document.body.append(dialog);
   dialog.querySelector('#smartClose').onclick=()=>dialog.close();
   dialog.querySelector('#smartCommands').oninput=invalidate;
   dialog.querySelector('#smartRearrange').onchange=invalidate;
   const add=line=>{const input=dialog.querySelector('#smartCommands');input.value+=(input.value.trim()?'\n':'')+line;invalidate()};
   const get=()=>({teacher:dialog.querySelector('#smartTeacher').value,subject:dialog.querySelector('#smartSubject').value.trim(),className:dialog.querySelector('#smartClass').value,day:dialog.querySelector('#smartDay').value,period:dialog.querySelector('#smartPeriod').value});
   const lesson=(fixed=false)=>{const v=get();if(!v.teacher||!v.subject||!v.className)return error('اختاري المعلمة والمادة والفصل.');if([v.teacher,v.subject,v.className].some(t=>/[|\r\n]/.test(t)))return error('لا يمكن استخدام فاصل الأوامر داخل الأسماء.');if(fixed&&(v.day==='الكل'||v.period==='الكل'))return error('اختاري يومًا وحصة محددين للتثبيت.');add((fixed?'تثبيت':'وزع')+' | '+v.teacher+' | '+v.subject+' | '+v.className+' | '+(fixed?v.day+' | '+v.period:dialog.querySelector('#smartCount').value))};
   dialog.querySelector('#smartAddLesson').onclick=()=>lesson(false);dialog.querySelector('#smartAddFixed').onclick=()=>lesson(true);
   dialog.querySelector('#smartAddBlock').onclick=()=>{const v=get();add('منع | '+v.teacher+' | '+v.day+' | '+v.period)};
   dialog.querySelector('#smartAddLimit').onclick=()=>add('حد يومي | '+get().teacher+' | '+dialog.querySelector('#smartLimit').value);
   dialog.querySelector('#smartPreview').onclick=compute;
   dialog.querySelector('#smartApply').onclick=apply;
   dialog.addEventListener('close',()=>{preview=null});
  }
  const options=(values)=>values.map(v=>`<option value="${escape(v)}">${escape(v)}</option>`).join('');
  dialog.querySelector('#smartTeacher').innerHTML=options(rows.map(r=>r.name));
  dialog.querySelector('#smartSubjects').innerHTML=options(subjects.map(x=>typeof x==='string'?x:x.name).filter(Boolean));
  dialog.querySelector('#smartClass').innerHTML=options((window.dailyClassDefinitions20261028?.()||[]).filter(c=>c.key!=='courses').map(c=>c.label));
  dialog.querySelector('#smartDay').innerHTML='<option value="الكل">كل الأيام</option>'+options(DAYS);
  dialog.querySelector('#smartPeriod').innerHTML='<option value="الكل">كل الحصص</option>'+options(PERIODS);
  invalidate();if(!dialog.querySelector('#smartClass').options.length)error('أضيفي الفصول من الجدول اليومي أولًا، ثم افتحي أداة التوزيع مجددًا.');dialog.showModal();
 }
 function error(message){dialog.querySelector('#smartError').textContent=message}
 function invalidate(){preview=null;if(!dialog)return;dialog.querySelector('#smartApply').disabled=true;dialog.querySelector('#smartResult').replaceChildren();error('')}
 function ruleSnapshot(){return JSON.stringify([dialog.querySelector('#smartCommands').value,dialog.querySelector('#smartRearrange').checked])}
 function compute(){invalidate();if(!can()||!window.dqRequirePersistence20261029?.())return;
  const commands=dialog.querySelector('#smartCommands').value,rearrange=dialog.querySelector('#smartRearrange').checked;
  const parsed=DQSmart.parse(commands,rows);if(parsed.errors.length)return error(parsed.errors.join('\n'));
  if(!rearrange&&!parsed.rules.lessons.length)return error('أضيفي طلب توزيع أو تثبيت حصة؛ أو اختاري إعادة توزيع الحصص الحالية.');
  const before=fingerprint(),localBefore=localStorage.getItem(ROWS_KEY),source=JSON.parse(before),center=window.DQ_CENTER?.id;
  try{const result=DQSmart.solve({rows:source,rules:parsed.rules,rearrange,classKeys:value=>(window.scheduleClassMatches20261028?.(value)||[]).filter(c=>c.key!=='courses').map(c=>c.key),isLocked:value=>!isCountedLesson2026(value)||/بالتناوب|تناوب|دورة/.test(value)});
   if(!result.ok)return error(result.message);
   if(!result.changes.length)return error('الجدول يحقق الشروط بالفعل؛ لا توجد تغييرات.');
   preview={result,before,localBefore,center,rules:ruleSnapshot()};
   error('تم توزيع الحصص دون تعارض وفق الشروط المحددة. عدد الخانات المتغيرة: '+toArabicDigits2026(result.changes.length));
   dialog.querySelector('#smartResult').innerHTML='<table><thead><tr><th>المعلمة</th><th>اليوم والحصة</th><th>قبل</th><th>بعد</th></tr></thead><tbody>'+result.changes.map(c=>'<tr><td>'+escape(source[c.teacher].name)+'</td><td>'+escape(DAYS[c.slot>>2]+' — '+PERIODS[c.slot%4])+'</td><td>'+escape(c.before||'فارغة')+'</td><td>'+escape(c.after||'فارغة')+'</td></tr>').join('')+'</tbody></table>';
   dialog.querySelector('#smartApply').disabled=false;
  }catch(e){error('تعذر إعداد المعاينة: '+e.message)}
 }
 function apply(){if(!preview)return;if(!can()||!window.dqRequirePersistence20261029?.())return;
  if(fingerprint()!==preview.before||localStorage.getItem(ROWS_KEY)!==preview.localBefore||window.DQ_CENTER?.id!==preview.center||ruleSnapshot()!==preview.rules){invalidate();return error('تغير الجدول أو الأوامر بعد المعاينة. أعيدي المعاينة قبل الاعتماد.');}
  const p=preview;
  const next=p.result.rows.map(r=>{const t=String(r.total??'').trim();return {...r,total:t&&!/^\d+$/.test(DQSmart.norm(t))?r.total:String(dqTotal20261105(r))}});
  try{
   // Existing write-ahead journal provides atomic local persistence and conflict-aware cloud sync.
   window.saveSchoolDataBatch20261028({[ROWS_KEY]:next});
   rows=next;lastScheduleUndo2026=JSON.parse(p.before);preview=null;dialog.close();renderAll();show('schedule');
   window.forceCloudSync2026?.();alert('اعتمد التوزيع على هذا الجهاز. تابعي مؤشر الحفظ حتى يتأكد الحفظ السحابي؛ ويمكنك التعديل يدويًا أو استخدام التراجع المعتاد.');
  }catch(e){error('تعذر اعتماد التوزيع؛ لم تُطبّق المعاينة. '+e.message)}
 }
 function install(){let button=document.getElementById('dqSmartOpen');if(!button){button=document.createElement('button');button.id='dqSmartOpen';button.className='action no-print';button.textContent='العقل الذكي — توزيع الحصص';button.onclick=open;document.querySelector('#schedule .schedule-toolbar')?.append(button)}button.hidden=!can()}
 const previous=window.applyRole;window.applyRole=function(){const result=previous.apply(this,arguments);install();return result};install();
})();
