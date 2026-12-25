(function(){'use strict';
 const escape=window.DQMC?.escape||esc;let preview=null,dialog;
 const can=()=>role()==='admin'||(role()==='edit'&&hasScope2026('schedule'));
 const fingerprint=()=>JSON.stringify(rows);
 function protectedLesson(value){return !isCountedLesson2026(value)||/بالتناوب|تناوب|دورة|سورة\s*البقرة|أجزاء\s*متفرقة|تصحيح\s*تلاوة|إجراءات|اجراءات|مجلس\s*طبي/.test(value)}
 function formatLesson(subject,className,labels){const normalized=DQSmart.norm(className).replace(/\s/g,''),definition=window.dailyClassDefinitions20261028(labels).find(d=>DQSmart.norm(d.label)===DQSmart.norm(className));const code=definition?.codeAlias?.code||(/^\d+[مت]\d*$/.test(normalized)?normalized:null);return code?subject+' '+code:subject+' — '+className}
 function subjectKey(value){return DQSmart.norm(value).replace(/\s+(الكريم|الشريف|النبوية)$/,'').replace(/^ال/,'')}
 function subjectMatches(text,subject){const normalized=DQSmart.norm(text).replace(/^ال/,''),key=subjectKey(subject);return normalized.startsWith(key)&&(!normalized[key.length]||/[\s—(0-9]/.test(normalized[key.length]))}
 function lessonInfo(text,labels){const classes=(window.scheduleClassMatches20261028?.(text,labels)||[]).filter(c=>c.key!=='courses'),materials=subjects.map(x=>typeof x==='string'?x:x.name).filter(s=>subjectMatches(text,s));return classes.length===1&&materials.length===1?{subject:materials[0],className:classes[0].label}:null}

 function open(){
  if(!can())return alert('توزيع الحصص متاح لمن لديه صلاحية تعديل الجدول.');
  if(!window.dqRequirePersistence20261029?.())return;

  preview=null;
  if(!dialog){dialog=document.createElement('dialog');dialog.id='dqSmartDialog';dialog.className='no-print';dialog.innerHTML=`<style>#dqSmartDialog{width:min(1000px,96vw);max-width:1000px;max-height:92vh;border:0;border-radius:18px;padding:24px;font:15px Tahoma;direction:rtl;color:#172b4b}#dqSmartDialog::backdrop{background:#071832bb}#dqSmartDialog label{display:block;margin:12px 0}#dqSmartDialog textarea{width:100%;min-height:145px;font:15px/2 Tahoma}#dqSmartDialog .smart-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}#dqSmartDialog input,#dqSmartDialog select{width:100%;padding:10px;font:inherit}#dqSmartDialog input[type=checkbox]{width:auto}#dqSmartDialog .smart-actions{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}#dqSmartDialog button{padding:12px;min-height:44px;font:inherit;cursor:pointer}#dqSmartDialog table{width:100%;border-collapse:collapse}#dqSmartDialog td,#dqSmartDialog th{border:1px solid #ccd4e2;padding:8px}#dqSmartDialog #smartError{color:#a22536;white-space:pre-wrap;line-height:1.8}#dqSmartDialog summary{cursor:pointer}#dqSmartDialog #smartResult{max-height:300px;overflow:auto}</style>
  <h2>العقل الذكي — توزيع الحصص</h2><p>اختاري المعلمة والمادة والفصل وعدد الحصص. راجعي النتيجة قبل اعتمادها، وبعدها يبقى التعديل اليدوي متاحًا.</p>
  <div class="smart-form"><label>المعلمة<select id="smartTeacher"></select></label><label>المادة<input id="smartSubject" list="smartSubjects" maxlength="100"><datalist id="smartSubjects"></datalist></label><label>الفصل<select id="smartClass"></select></label><label>عدد الحصص<input id="smartCount" type="number" min="1" max="20" value="1"></label></div>
  <div class="smart-actions"><button type="button" id="smartAddLesson">إضافة طلب توزيع</button><button type="button" id="smartAddBulk">توزيع حسب التخصص والنصاب</button><button type="button" id="smartDemand">تحديد احتياج الفصل من المادة</button><button type="button" id="smartAllDemands">توزيع الاحتياج المسجل</button></div>
  <div class="smart-form"><label>اختيار المعلمات للتوزيع التلقائي<input id="smartSelection" value="جميع المعلمات" placeholder="جميع المعلمات أو قسم الحديث أو أسماء مفصولة بفاصلة"></label><label>النصاب الأسبوعي للمعلمة المختارة<input id="smartQuota" type="number" min="0" max="20" value="12"></label></div><div class="smart-actions"><button type="button" id="smartSetQuota">تحديد النصاب</button><button type="button" id="smartPinExisting">تثبيت حصة موجودة</button><button type="button" id="smartRedistribute">إعادة توزيع حصص المعلمة لغيابها أو انتقالها</button></div>
  <div class="smart-form"><label>القسم لتحديد نصاب جميع معلماته<select id="smartQuotaDepartment"></select></label><label>النصاب الأسبوعي لكل معلمة في القسم<input id="smartDepartmentQuota" type="number" min="0" max="20" value="1"></label></div><div class="smart-actions"><button type="button" id="smartSetDepartmentQuota">تحديد نصاب القسم</button></div><p>نصاب القسم يحدد الحد الأسبوعي لكل معلمة فيه، وليس عدد حصص المادة لكل فصل. لتخصيص معلمة، أضيفي نصابها الفردي بعد أمر القسم. لا يتغير الجدول أو النصاب قبل المعاينة والاعتماد.</p>
  <div class="smart-form"><label>اليوم<select id="smartDay"><option value="الكل">كل الأيام</option></select></label><label>الحصة<select id="smartPeriod"><option value="الكل">كل الحصص</option></select></label><label>حد حصص المعلمة يوميًا<input id="smartLimit" type="number" min="1" max="4" value="2"></label></div>
  <div class="smart-actions"><button type="button" id="smartAddBlock">منع المعلمة من الموعد</button><button type="button" id="smartAddLimit">إضافة الحد اليومي</button><button type="button" id="smartAddFixed">تثبيت حصة في الموعد</button></div>
  <label>الأوامر — كل أمر في سطر<textarea id="smartCommands" placeholder="مثال: أضف معلمة - اسم المعلمة الكامل - الحديث الشريف - ١"></textarea></label>
  <details><summary>صيغ الأوامر المدعومة</summary><p><b>يمكن استخدام الشرطة العادية - بدل العلامة |، مع مسافة قبل الشرطة وبعدها.</b><br>أضف معلمة - اسم المعلمة الكامل - الحديث الشريف - ١<br>نصاب القسم - الحديث - ١<br>نصاب - اسم المعلمة الكامل - ٣<br>الصيغ السابقة والكلمات بين « » تبقى مقبولة.</p><p>وزع | اسم المعلمة الكامل | المادة | الفصل | ٢<br>منع | اسم المعلمة الكامل | الأحد | الأولى،الثانية<br>حد يومي | اسم المعلمة الكامل | ٢<br>تثبيت | اسم المعلمة الكامل | المادة | الفصل | الثلاثاء | الثالثة</p><p>وتُقبل الصيغة: المعلمة «الاسم الكامل» تدرس «المادة» للفصل «الفصل» بعدد ٢<br>المعلمة «الاسم الكامل» لا تداوم يوم الأحد</p><p>احتياج | المادة | الفصل | العدد المطلوب أسبوعيًا<br>توزيع الاحتياج<br>إضافة معلمة | الاسم الكامل | التخصص | النصاب الأسبوعي<br>إضافة مادة | المادة<br>إضافة فصل | الفصل<br>نصاب | اسم المعلمة | ١٢<br>نصاب القسم | الحديث | ١<br>نصاب قسم الحديث حصة واحدة<br>نصاب قسم الفقه ٣ حصص أسبوعيًا<br>تخصص | اسم المعلمة | القرآن،التفسير<br>اختيار | جميع المعلمات (أو قسم الحديث أو أسماء مفصولة بفاصلة)<br>توزيع تلقائي | المادة | الفصل | العدد<br>تثبيت موجود | المعلمة | اليوم | الحصة<br>إلغاء تثبيت | المعلمة | اليوم | الحصة<br>إعادة توزيع | اسم المعلمة<br>تعديل حصة | المعلمة | اليوم | الحصة | المادة | الفصل<br>حذف حصة | المعلمة | اليوم | الحصة<br>نص حصة | المعلمة | اليوم | الحصة | النص كما في الجدول<br>تفريغ الجدول<br>أضف معلمة «الاسم» تخصصها «الفقه» ونصابها ١٢<br>أضف مادة «الفقه»<br>أضف فصل «الأول»<br>وزع «الفقه» على «الأول» بعدد ٢ حسب التخصص والنصاب<br>التخصص يُطابق القسم، ويمكن تحديد أكثر من تخصص بأمر «تخصص». النصاب المطلوب مستقل عن الإجمالي المحسوب في الجدول. أي سطر غير مفهوم يوقف المعاينة حتى تصحيحه.</p></details>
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
   dialog.querySelector('#smartAddBulk').onclick=()=>{const v=get();add('اختيار | '+dialog.querySelector('#smartSelection').value);add('توزيع تلقائي | '+v.subject+' | '+v.className+' | '+dialog.querySelector('#smartCount').value)};
   dialog.querySelector('#smartDemand').onclick=()=>{const v=get();add('احتياج | '+v.subject+' | '+v.className+' | '+dialog.querySelector('#smartCount').value)};
   dialog.querySelector('#smartAllDemands').onclick=()=>{add('اختيار | '+dialog.querySelector('#smartSelection').value);add('توزيع الاحتياج')};
   dialog.querySelector('#smartSetDepartmentQuota').onclick=()=>{const department=dialog.querySelector('#smartQuotaDepartment').value;if(!department)return error('اختاري القسم أولًا.');add('نصاب القسم | '+department+' | '+dialog.querySelector('#smartDepartmentQuota').value)};
   dialog.querySelector('#smartSetQuota').onclick=()=>add('نصاب | '+get().teacher+' | '+dialog.querySelector('#smartQuota').value);
   dialog.querySelector('#smartPinExisting').onclick=()=>{const v=get();add('تثبيت موجود | '+v.teacher+' | '+v.day+' | '+v.period)};
   dialog.querySelector('#smartRedistribute').onclick=()=>add('اختيار | '+dialog.querySelector('#smartSelection').value)||add('إعادة توزيع | '+get().teacher);
   dialog.querySelector('#smartAddLesson').onclick=()=>lesson(false);dialog.querySelector('#smartAddFixed').onclick=()=>lesson(true);
   dialog.querySelector('#smartAddBlock').onclick=()=>{const v=get();add('منع | '+v.teacher+' | '+v.day+' | '+v.period)};
   dialog.querySelector('#smartAddLimit').onclick=()=>add('حد يومي | '+get().teacher+' | '+dialog.querySelector('#smartLimit').value);
   dialog.querySelector('#smartPreview').onclick=compute;
   dialog.querySelector('#smartApply').onclick=apply;
   dialog.addEventListener('close',()=>{preview=null});
  }
  const options=(values)=>values.map(v=>`<option value="${escape(v)}">${escape(v)}</option>`).join('');
  dialog.querySelector('#smartTeacher').innerHTML=options(rows.map(r=>r.name));
  dialog.querySelector('#smartQuotaDepartment').innerHTML=options([...new Set(rows.map(r=>String(r.dept||'').trim()).filter(Boolean))]);
  dialog.querySelector('#smartSubjects').innerHTML=options(subjects.map(x=>typeof x==='string'?x:x.name).filter(Boolean));
  dialog.querySelector('#smartClass').innerHTML=options((window.dailyClassDefinitions20261028?.()||[]).filter(c=>c.key!=='courses').map(c=>c.label));
  dialog.querySelector('#smartDay').innerHTML='<option value="الكل">كل الأيام</option>'+options(DAYS);
  dialog.querySelector('#smartPeriod').innerHTML='<option value="الكل">كل الحصص</option>'+options(PERIODS);
  invalidate();if(!dialog.querySelector('#smartClass').options.length)error('قائمة الفصول فارغة. يمكنك إضافة الفصول بالأوامر هنا، أو من الجدول اليومي، قبل التوزيع.');dialog.showModal();
 }
 function error(message){dialog.querySelector('#smartError').textContent=message}
 function invalidate(){preview=null;if(!dialog)return;dialog.querySelector('#smartApply').disabled=true;dialog.querySelector('#smartResult').replaceChildren();error('')}
 function ruleSnapshot(){return JSON.stringify([dialog.querySelector('#smartCommands').value,dialog.querySelector('#smartRearrange').checked])}
 function compute(){invalidate();if(!can()||!window.dqRequirePersistence20261029?.())return;
  const commands=dialog.querySelector('#smartCommands').value,rearrange=dialog.querySelector('#smartRearrange').checked;
  const settingsKey='darquran_schedule_settings_20261029_v1',settings=JSON.parse(localStorage.getItem(settingsKey)||'[]'),demandRecord=settings.find(x=>x.id==='smart-requirements-20261224');
  const classKey=window.dailyClassStorageKey20261028,priorClasses=JSON.parse(localStorage.getItem(classKey)||'[]');
  const parsed=DQPlanner.plan({commands,rows,subjects,classes:priorClasses,demands:demandRecord?.demands||[],lessonInfo,formatLesson,matchesLesson:(text,subject,className,labels)=>{const info=lessonInfo(text,labels);return !!info&&subjectKey(info.subject)===subjectKey(subject)&&DQSmart.norm(info.className)===DQSmart.norm(className)},isLocked:protectedLesson});if(!parsed.ok)return error(parsed.errors.join('\n'));
  if(!rearrange&&!parsed.rules.lessons.length&&!parsed.rules.flexLessons.length&&!parsed.changes.length)return error('أضيفي طلب توزيع أو تعديل.');
  const before=fingerprint(),localBefore=localStorage.getItem(ROWS_KEY),source=JSON.parse(before),center=window.DQ_CENTER?.id;
  const extraBefore=JSON.stringify([subjects,localStorage.getItem(SUBJECTS_KEY),localStorage.getItem(classKey),localStorage.getItem(settingsKey)]);
  const keys=value=>{const suffix=String(value).split(/\s+—\s+/).pop();const exact=parsed.classes.find(c=>DQSmart.norm(c)===DQSmart.norm(suffix));return exact?[DQSmart.norm(exact).replace(/\s/g,'')]: (window.scheduleClassMatches20261028?.(value,parsed.classes)||[]).filter(c=>c.key!=='courses').map(c=>c.key)};
  const scheduling=rearrange||parsed.rules.lessons.length||parsed.rules.flexLessons.length||parsed.rows.some((r,i)=>JSON.stringify(r.slots)!==JSON.stringify(source[i]?.slots||Array(20).fill('')));
  if(scheduling){const unknown=[];for(const row of parsed.rows)for(const text of row.slots){if(text&&isCountedLesson2026(text)&&!keys(text).length&&(/(?:[0-9٠-٩۰-۹]+)\s*[مت]/.test(text)||!protectedLesson(text)))unknown.push(row.name+': '+text)}if(unknown.length)return error('لا يمكن تأكيد منع التعارض قبل تعريف فصول هذه الحصص. أضيفي الفصول بأسمائها أو رموزها أولًا:\n'+[...new Set(unknown)].slice(0,12).join('\n'));}
  const options={formatLesson:(subject,className)=>formatLesson(subject,className,parsed.classes),rows:parsed.rows,rules:parsed.rules,rearrange,classKeys:keys,isLocked:protectedLesson,lessonWeight:value=>dqTotal20261105({slots:[value]})};
  try{const result=DQSmart.solve(options);
   if(!result.ok)return error(result.message);
   result.changes=[];result.rows.forEach((r,i)=>r.slots.forEach((after,slot)=>{const before=source[i]?.slots[slot]||'';if(before!==after)result.changes.push({teacher:i,slot,before,after})}));
   if(!result.changes.length&&!parsed.changes.length)return error('الجدول يحقق الشروط بالفعل؛ لا توجد تغييرات.');
   preview={result,before,localBefore,extraBefore,classKey,settingsKey,settings,parsed,options,center,rules:ruleSnapshot()};
   error('تم توزيع الحصص دون تعارض وفق الشروط المحددة. عدد الخانات المتغيرة: '+toArabicDigits2026(result.changes.length));
   dialog.querySelector('#smartResult').innerHTML='<table><thead><tr><th>المعلمة</th><th>اليوم والحصة</th><th>قبل</th><th>بعد</th></tr></thead><tbody>'+result.changes.map(c=>'<tr><td>'+escape(parsed.rows[c.teacher].name)+'</td><td>'+escape(DAYS[c.slot>>2]+' — '+PERIODS[c.slot%4])+'</td><td>'+escape(c.before||'فارغة')+'</td><td>'+'<input data-smart-edit="'+c.teacher+':'+c.slot+'" aria-label="تعديل الحصة المقترحة" value="'+escape(c.after||'')+'">'+'</td></tr>').join('')+'</tbody></table>';
   const summary=document.createElement('p');summary.textContent=parsed.changes.join(' · ');dialog.querySelector('#smartResult').prepend(summary);
   dialog.querySelectorAll('[data-smart-edit]').forEach(el=>el.oninput=()=>{if(!preview)return;const [r,s]=el.dataset.smartEdit.split(':').map(Number);preview.result.rows[r].slots[s]=el.value.trim()});
   dialog.querySelector('#smartApply').disabled=false;
  }catch(e){error('تعذر إعداد المعاينة: '+e.message)}
 }
 function apply(){if(!preview)return;if(!can()||!window.dqRequirePersistence20261029?.())return;
  if(fingerprint()!==preview.before||localStorage.getItem(ROWS_KEY)!==preview.localBefore||window.DQ_CENTER?.id!==preview.center||ruleSnapshot()!==preview.rules||JSON.stringify([subjects,localStorage.getItem(SUBJECTS_KEY),localStorage.getItem(preview.classKey),localStorage.getItem(preview.settingsKey)])!==preview.extraBefore){invalidate();return error('تغير الجدول أو الأوامر بعد المعاينة. أعيدي المعاينة قبل الاعتماد.');}
  const p=preview;
  for(let i=0;i<p.parsed.rows.length;i++)for(const pin of p.parsed.rows[i].fixedSlots||[])if(p.parsed.rows[i].slots[pin.slot]===pin.text&&p.result.rows[i].slots[pin.slot]!==pin.text)return error('التعديل المقترح غيّر حصة مثبتة. أعيدي المعاينة.');
  for(const lesson of p.parsed.rules.lessons.filter(l=>l.fixed!==undefined))if(p.result.rows[lesson.teacher].slots[lesson.fixed]!==p.options.formatLesson(lesson.subject,lesson.className))return error('التعديل المقترح غيّر حصة طلبتِ تثبيتها.');
  const validation=DQSmart.solve({...p.options,rows:p.result.rows,rearrange:false,rules:{blocks:p.parsed.rules.blocks,limits:p.parsed.rules.limits}});if(!validation.ok)return error(validation.message);

  const next=p.result.rows.map(r=>{const t=String(r.total??'').trim();return {...r,total:t&&!/^\d+$/.test(DQSmart.norm(t))?r.total:String(dqTotal20261105(r))}});
  try{
   // Existing write-ahead journal provides atomic local persistence and conflict-aware cloud sync.
   const saved=next.map((r,i)=>i>=JSON.parse(p.before).length?newMovementStaff20261018(r,'معلمة'):r);
   const updates={[ROWS_KEY]:saved};if(JSON.stringify(subjects)!==JSON.stringify(p.parsed.subjects))updates[SUBJECTS_KEY]=p.parsed.subjects;if(JSON.stringify(JSON.parse(localStorage.getItem(p.classKey)||'[]'))!==JSON.stringify(p.parsed.classes))updates[p.classKey]=p.parsed.classes;
   if(JSON.stringify(p.settings.find(x=>x.id==='smart-requirements-20261224')?.demands||[])!==JSON.stringify(p.parsed.demands))updates[p.settingsKey]=[...p.settings.filter(x=>x.id!=='smart-requirements-20261224'),{id:'smart-requirements-20261224',demands:p.parsed.demands}];
   const required={[p.settingsKey]:'schedule',[ROWS_KEY]:'schedule',[SUBJECTS_KEY]:'subjects',[p.classKey]:'daily'};
   if(role()!=='admin'&&Object.keys(updates).some(k=>!hasScope2026(required[k])))return error('لا تتوفر صلاحية إضافة المادة أو الفصل.');
   if(role()!=='admin'&&JSON.stringify(saved.map(({slots,total,n,movementAutoProvision20261018,...r})=>r))!==JSON.stringify(JSON.parse(p.before).map(({slots,total,n,movementAutoProvision20261018,...r})=>r))&&!hasScope2026('teachers'))return error('إضافة المعلمات تحتاج صلاحية المعلمات.');
   window.saveSchoolDataBatch20261028(updates);next.splice(0,next.length,...saved);subjects=p.parsed.subjects;

   rows=next;lastScheduleUndo2026=JSON.parse(p.before);preview=null;dialog.close();renderAll();show('schedule');
   window.provisionNewMovementStaff20261018?.();window.forceCloudSync2026?.();alert('اعتمد التوزيع على هذا الجهاز. تابعي مؤشر الحفظ حتى يتأكد الحفظ السحابي؛ ويمكنك التعديل يدويًا أو استخدام التراجع المعتاد.');
  }catch(e){error('تعذر اعتماد التوزيع؛ لم تُطبّق المعاينة. '+e.message)}
 }
 function install(){let button=document.getElementById('dqSmartOpen');if(!button){button=document.createElement('button');button.id='dqSmartOpen';button.className='action no-print';button.textContent='العقل الذكي — توزيع الحصص';button.onclick=open;document.querySelector('#schedule .schedule-toolbar')?.append(button)}button.hidden=!can()}
 const previous=window.applyRole;window.applyRole=function(){const result=previous.apply(this,arguments);install();return result};install();
})();
