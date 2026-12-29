(function(){'use strict';
 const escape=window.DQMC?.escape||esc;let preview=null,dialog,pending=null,conversation=null,conversationOwner='',draftSubjects=[],quickDraft=null;
 const can=()=>role()==='admin'||(role()==='edit'&&['schedule','teachers','admins','subjects','daily','reserve','staffMovement','leaveLedger'].some(hasScope2026));
 const UNDO_KEY='dq_smart_undo_20261225';
 const comparable=v=>Array.isArray(v)?v.map(comparable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).filter(k=>!['n','movementAutoProvision20261018'].includes(k)).sort().map(k=>[k,comparable(v[k])])):v;
 const stable=v=>JSON.stringify(comparable(v));
 const valueOf=key=>JSON.parse(localStorage.getItem(key)||'[]');
 const fingerprint=()=>JSON.stringify(rows);
 function registeredProgramLesson(value){try{const C=window.DQCurriculum,programs=valueOf('darquran_schedule_settings_20261029_v1').find(x=>x.id===C?.ID)?.programs||[],groups=window.scheduleClassMatches20261028?.(value)||[];return programs.some(p=>groups.some(g=>g.key!=='courses'&&C.norm(g.label)===C.norm(p.name))&&subjectMatches(value,p.subject));}catch{return false;}}
 function protectedLesson(value){return !isCountedLesson2026(value)||/بالتناوب|تناوب|إجراءات|اجراءات|مجلس\s*طبي/.test(value)||(/دورة|سورة\s*البقرة|أجزاء\s*متفرقة|تصحيح\s*تلاوة/.test(value)&&!registeredProgramLesson(value))}
 function formatLesson(subject,className,labels){const normalized=DQSmart.norm(className).replace(/\s/g,''),definition=window.dailyClassDefinitions20261028(labels).find(d=>DQSmart.norm(d.label)===DQSmart.norm(className));const code=definition?.codeAlias?.code||(/^\d+[مت]\d*$/.test(normalized)?normalized:null);return code?subject+' '+code:subject+' — '+className}
 function subjectKey(value){return DQSmart.norm(value).replace(/\s+(الكريم|الشريف|النبوية)$/,'').replace(/^ال/,'')}
 function subjectMatches(text,subject){const normalized=DQSmart.norm(text).replace(/^ال/,''),key=subjectKey(subject);return normalized.startsWith(key)&&(!normalized[key.length]||/[\s—(0-9]/.test(normalized[key.length]))}
 function lessonInfo(text,labels){const classes=(window.scheduleClassMatches20261028?.(text,labels)||[]).filter(c=>c.key!=='courses'),materials=[...new Set([...subjects.map(x=>typeof x==='string'?x:x.name),...draftSubjects,...(valueOf('darquran_schedule_settings_20261029_v1').find(x=>x.id===window.DQCurriculum?.ID)?.programs||[]).map(p=>p.subject)])].filter(s=>subjectMatches(text,s));return classes.length===1&&materials.length===1?{subject:materials[0],className:classes[0].label}:null}

 function open(){
  if(!can())return alert('لا تتوفر صلاحية تنفيذ هذا الطلب.');
  if(!window.dqRequirePersistence20261029?.())return;

  preview=null;pending=null;quickDraft=null;if(conversationOwner!==String(currentAccount()?.id||currentAccount()?.name||'')){conversation=null;conversationOwner=String(currentAccount()?.id||currentAccount()?.name||'');}
  if(!dialog){dialog=document.createElement('dialog');dialog.id='dqSmartDialog';dialog.className='no-print';dialog.innerHTML=`<style>#dqSmartDialog{width:min(1000px,96vw);max-width:1000px;max-height:92vh;border:0;border-radius:18px;padding:24px;font:15px Tahoma;direction:rtl;color:#172b4b}#dqSmartDialog::backdrop{background:#071832bb}#dqSmartDialog label{display:block;margin:12px 0}#dqSmartDialog textarea{width:100%;min-height:145px;font:15px/2 Tahoma}#dqSmartDialog .smart-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}#dqSmartDialog input,#dqSmartDialog select{width:100%;padding:10px;font:inherit}#dqSmartDialog input[type=checkbox]{width:auto}#dqSmartDialog .smart-actions{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}#dqSmartDialog button{padding:12px;min-height:44px;font:inherit;cursor:pointer}#dqSmartDialog table{width:100%;border-collapse:collapse}#dqSmartDialog td,#dqSmartDialog th{border:1px solid #ccd4e2;padding:8px}#dqSmartDialog #smartError{color:#a22536;white-space:pre-wrap;line-height:1.8}#dqSmartDialog summary{cursor:pointer}#dqSmartDialog .smart-quick-row{display:grid;grid-template-columns:1.6fr 1.3fr .8fr 1.6fr 1.2fr auto;gap:10px;align-items:start}#dqSmartDialog .smart-quick-row label{margin:0 0 6px}#dqSmartDialog .smart-quick-row details{border:1px solid #a8b9ce;border-radius:8px;padding:9px;margin-top:6px}#dqSmartDialog .smart-check-list{max-height:190px;overflow:auto;margin-top:8px}#dqSmartDialog .smart-check-list label{display:flex;gap:8px;align-items:center;padding:7px;font-size:14px}#dqSmartDialog [hidden]{display:none!important}@media(max-width:850px){#dqSmartDialog .smart-quick-row{grid-template-columns:1fr 1fr}}@media(max-width:480px){#dqSmartDialog .smart-quick-row{grid-template-columns:1fr}}#dqSmartDialog #smartResult{max-height:300px;overflow:auto}</style>
  <h2>العقل الذكي — اكتبي طلبك</h2><p>اكتبي طلبك، أو استخدمي صف التوزيع بالاختيار. للحذف مثلًا: احذف معلمات قسم الحديث، أو احذف الإداريات، أو فرّغ الجدول. ستظهر معاينة قبل اعتماد الحذف والتفريغ.</p>
  <label>ماذا تريدين؟<textarea id="smartCommands" placeholder="اكتبي طلبك بطريقتك. لا تحتاجين ملء القوائم أو اختيار فصل لإضافة موظفة."></textarea></label>
  <div class="smart-actions"><button type="button" class="action" id="smartRun">تنفيذ الطلب</button><button type="button" id="smartPreview">عرض المقترح أولًا</button><button type="button" id="smartApply" disabled>اعتماد المقترح</button><button type="button" id="smartUndo">تراجع عن آخر طلب</button><button type="button" id="smartClose">إغلاق</button></div>
  <p>زر التنفيذ يحفظ الطلب المفهوم مباشرة. يمكنك مراجعة المقترح قبل الحفظ؛ وعند تشابه اسمين نطلب تحديد الاسم المقصود. التراجع لا يستبدل تعديلات أُجريت بعد الطلب.</p>
  <p id="smartError" role="status" aria-live="polite"></p><div id="smartResult"></div>
  <details id="smartAdvanced"><summary>توزيع بالاختيار — صف واحد</summary>
  <div class="smart-quick-row">
   <div><label for="smartQuickSelection">المعلمات</label><select id="smartQuickSelection"><option value="teachers">معلمة أو عدة معلمات</option><option value="department">القسم كاملًا</option></select><select id="smartQuickDepartment" aria-label="اختيار القسم" hidden></select><details id="smartQuickTeachers"><summary>اختيار المعلمات <span id="smartQuickTeacherCount"></span></summary><input id="smartQuickTeacherSearch" placeholder="بحث باسم المعلمة" aria-label="بحث باسم المعلمة"><div class="smart-check-list" id="smartQuickTeacherList"></div></details></div>
   <div><label>الفصول</label><details id="smartQuickClasses"><summary>اختيار فصل أو أكثر <span id="smartQuickClassCount"></span></summary><input id="smartQuickClassSearch" placeholder="بحث باسم الفصل" aria-label="بحث باسم الفصل"><div class="smart-check-list" id="smartQuickClassList"></div></details></div>
   <label>النوع<select id="smartQuickType"><option value="academic">مادة دراسية</option><option value="دورات">دورة</option><option value="ختمات">ختمة</option></select></label>
   <label><span id="smartQuickSubjectLabel">المادة — اتركيها للقسم كاملًا</span><input id="smartQuickSubject" list="smartQuickSubjects" maxlength="100" placeholder="حسب مواد القسم"><datalist id="smartQuickSubjects"></datalist></label>
   <div><label for="smartQuickMode">النصاب</label><select id="smartQuickMode"><option value="reference">النصاب المحدد</option><option value="extra">إضافة فوق النصاب</option></select><label id="smartQuickCountLabel" hidden>الزيادة لكل معلمة أسبوعيًا<input id="smartQuickCount" type="number" min="1" max="20" value="1"></label></div>
   <button type="button" id="smartQuickPreview">عرض التوزيع</button>
  </div><p id="smartQuickHint">النصاب المحدد يؤخذ من مرجع المواد والمراحل، دون كتابة رقم. الإضافة فوق النصاب تبقى منفصلة عن الأصل، ولا تُحفظ إلا بعد اعتمادك.</p>
  </details>
  <input type="checkbox" id="smartRearrange" hidden>
`;
   document.body.append(dialog);
   dialog.querySelector('#smartClose').onclick=()=>dialog.close();
   dialog.querySelector('#smartCommands').oninput=()=>{quickDraft=null;invalidate();};
   dialog.querySelector('#smartRearrange').onchange=invalidate;
   const quickChanged=()=>{quickDraft=null;invalidate();const group=dialog.querySelector('#smartQuickSelection').value==='department';dialog.querySelector('#smartQuickDepartment').hidden=!group;dialog.querySelector('#smartQuickTeachers').hidden=group;dialog.querySelector('#smartQuickCountLabel').hidden=dialog.querySelector('#smartQuickMode').value!=='extra';const special=dialog.querySelector('#smartQuickType').value!=='academic';dialog.querySelector('#smartQuickSubjectLabel').textContent=special?'اسم الدورة أو الختمة':'المادة — اتركيها للقسم كاملًا';dialog.querySelector('#smartQuickSubject').placeholder=special?'مثال: دورة تفسير أو ختمة سورة البقرة':'حسب مواد القسم';dialog.querySelector('#smartQuickSubject').setAttribute('list',special?'':'smartQuickSubjects');dialog.querySelector('#smartQuickTeacherCount').textContent='('+dialog.querySelectorAll('[data-quick-teacher]:checked').length+')';dialog.querySelector('#smartQuickClassCount').textContent='('+dialog.querySelectorAll('[data-quick-class]:checked').length+')';};
   for(const id of ['smartQuickSelection','smartQuickDepartment','smartQuickType','smartQuickMode','smartQuickCount','smartQuickSubject']){dialog.querySelector('#'+id).onchange=quickChanged;dialog.querySelector('#'+id).oninput=quickChanged;}
   for(const [id,container] of [['smartQuickTeacherSearch','smartQuickTeacherList'],['smartQuickClassSearch','smartQuickClassList']])dialog.querySelector('#'+id).oninput=e=>{const n=DQCurriculum.norm(e.target.value);for(const label of dialog.querySelector('#'+container).querySelectorAll('label'))label.hidden=!DQCurriculum.norm(label.textContent).includes(n);};
   dialog.querySelector('#smartQuickPreview').onclick=()=>{pending=null;const request={selection:dialog.querySelector('#smartQuickSelection').value,department:dialog.querySelector('#smartQuickDepartment').value,teachers:[...dialog.querySelectorAll('[data-quick-teacher]:checked')].map(e=>Number(e.value)),teacherKeys:[...dialog.querySelectorAll('[data-quick-teacher]:checked')].map(e=>e.dataset.quickIdentity),teacherNames:[...dialog.querySelectorAll('[data-quick-teacher]:checked')].map(e=>e.dataset.quickName),classes:[...dialog.querySelectorAll('[data-quick-class]:checked')].map(e=>e.value),type:dialog.querySelector('#smartQuickType').value,subject:dialog.querySelector('#smartQuickSubject').value.trim(),mode:dialog.querySelector('#smartQuickMode').value,count:dialog.querySelector('#smartQuickCount').value};dialog.querySelector('#smartCommands').value=(request.mode==='extra'?'إضافة فوق النصاب':'توزيع حسب النصاب المحدد')+' — '+(request.selection==='department'?'قسم '+request.department:request.teacherNames.join('، '))+' — '+request.classes.join('، ')+(request.subject?' — '+request.subject:'')+(request.mode==='extra'?' — '+request.count+' لكل معلمة':'');quickDraft={request,text:dialog.querySelector('#smartCommands').value};compute(request);};
   dialog.querySelector('#smartQuickTeacherList').onchange=quickChanged;dialog.querySelector('#smartQuickClassList').onchange=quickChanged;
   dialog.querySelector('#smartRun').onclick=()=>{compute();if(preview&&!preview.office&&!preview.requiresConfirmation)apply()};
   dialog.querySelector('#smartUndo').onclick=undoLast;
   dialog.querySelector('#smartPreview').onclick=compute;
   dialog.querySelector('#smartApply').onclick=apply;
   dialog.addEventListener('close',()=>{preview=null;window.DQAssistant?.closed()});window.DQAssistant?.attach(dialog,bridge);
  }
  for(const id of ['smartQuickTeachers','smartQuickClasses'])dialog.querySelector('#'+id).open=false;
  dialog.querySelector('#smartQuickMode').value='reference';dialog.querySelector('#smartQuickCountLabel').hidden=true;dialog.querySelector('#smartQuickSelection').value='teachers';dialog.querySelector('#smartQuickDepartment').hidden=true;dialog.querySelector('#smartQuickTeachers').hidden=false;dialog.querySelector('#smartQuickType').value='academic';dialog.querySelector('#smartQuickSubject').value='';dialog.querySelector('#smartQuickSubject').setAttribute('list','smartQuickSubjects');dialog.querySelector('#smartQuickSubjectLabel').textContent='المادة — اتركيها للقسم كاملًا';dialog.querySelector('#smartQuickSubject').placeholder='حسب مواد القسم';for(const id of ['smartQuickTeacherSearch','smartQuickClassSearch'])dialog.querySelector('#'+id).value='';
  const option=values=>values.map(v=>'<option value="'+escape(v)+'">'+escape(v)+'</option>').join('');
  const eligible=allowed('teachers')||allowed('schedule')?rows:[];
  dialog.querySelector('#smartQuickDepartment').innerHTML=option([...new Set(eligible.map(r=>r.dept).filter(Boolean))]);
  dialog.querySelector('#smartQuickSubjects').innerHTML=option((allowed('subjects')||allowed('schedule')?subjects:[]).map(x=>typeof x==='string'?x:x.name));
  dialog.querySelector('#smartQuickTeacherList').innerHTML=eligible.map((r,i)=>'<label><input type="checkbox" data-quick-teacher data-quick-identity="'+escape(DQPreview.identity(r))+'" data-quick-name="'+escape(r.name)+'" value="'+i+'">'+escape(r.name+' — '+(r.dept||'بدون قسم'))+'</label>').join('');
  const classes=valueOf(window.dailyClassStorageKey20261028);
  dialog.querySelector('#smartQuickClassList').innerHTML=(allowed('daily')||allowed('schedule')?classes:[]).map(c=>'<label><input type="checkbox" data-quick-class value="'+escape(c)+'">'+escape(c)+'</label>').join('');
  dialog.querySelector('#smartQuickTeacherCount').textContent='(0)';dialog.querySelector('#smartQuickClassCount').textContent='(0)';
  invalidate();window.DQAssistant?.opened();dialog.querySelector('#smartAdvanced').open=false;dialog.querySelector('#smartAdvanced').hidden=!['schedule','teachers','subjects','daily'].some(allowed);dialog.querySelector('#smartUndo').disabled=!localStorage.getItem(UNDO_KEY);dialog.showModal();dialog.querySelector('#smartCommands').focus();
 }
 function error(message){dialog.querySelector('#smartError').textContent=message}
 function invalidate(){preview=null;if(!dialog)return;dialog.querySelector('#smartApply').disabled=true;dialog.querySelector('#smartResult').replaceChildren();error(pending?.message||'')}
 function ruleSnapshot(){return JSON.stringify([dialog.querySelector('#smartCommands').value,dialog.querySelector('#smartRearrange').checked])}
 function compute(quickRequest){quickRequest=quickRequest?.selection?quickRequest:quickDraft?.text===dialog.querySelector('#smartCommands').value?quickDraft.request:null;invalidate();draftSubjects=[];if(!can()||!window.dqRequirePersistence20261029?.())return;
  let commands=dialog.querySelector('#smartCommands').value;if(!quickRequest&&window.DQAssistant?.handle(commands))return;const rearrange=dialog.querySelector('#smartRearrange').checked;
  if(pending){
   if(!commands.trim())return error(pending.message);
   if(!/^(?:أضف|اضف|أضيف|اضيف|ضيف|سجل|احذف|احذفي|حذف|امسح|شيل|نصاب|حدد|خلي|وزع|توزيع|احتياج|اختيار|إضافة|اضافة|تفريغ|تثبيت|إلغاء|إعادة|غير|عدل)\s/.test(commands.trim())&&!commands.includes('\n')){
    const request=pending,answer=commands.trim();let displayLine=null;const lines=DQLanguage.splitCommands(request.original);
    if(request.assignment){
     const parts=request.parts.slice(),reply=answer.replace(/^(?:المعلمة|معلمة|الإدارية|إدارية|الادارية|ادارية)\s+/,'');
     if(/[|\r\n]/.test(reply))return error('اكتبي إجابة واحدة واضحة دون فواصل أوامر، أو اكتبي طلبًا جديدًا.');
     if(request.field==='teacher')parts[2]=reply;
     else if(request.field==='day')parts[5]=reply.replace(/^يوم\s+/,'');
     else if(request.field==='period')parts[6]=reply.replace(/^(?:الحصة|الحصه)\s+/,'');
     else if(request.field==='subject'){const amount=DQLanguage.splitCount(reply);parts[3]=(amount?.text||reply).replace(/^(?:مادة|المادة)\s+/,'');if(amount)parts[4]=amount.count;}
     else if(request.field==='count'){
      if(/الحصة|الحصه|يوم/.test(reply)){const natural='أضف فصل '+parts[1]+' للمعلمة '+parts[2]+(parts[3]?' مادة '+parts[3]:'')+' '+reply;const extra=DQLanguage.parse(natural,{rows,subjects,classes:[],admins});if(!extra||extra[0]!=='إسناد فصل')return error(request.message);parts.splice(0,parts.length,...extra);}
      else {const count=DQLanguage.number(reply),amount=count===null?DQLanguage.splitCount(reply):null;if(count!==null)parts[4]=count;else if(amount){parts[3]=amount.text.replace(/^(?:مادة|المادة)\s+/,'');parts[4]=amount.count;}else return error(request.message);}
     }
     lines[request.index]=parts.join(' | ');displayLine='أضف فصل '+parts[1]+' للمعلمة '+parts[2]+(parts[3]?' مادة '+parts[3]:'')+(parts[4]?' بعدد '+parts[4]:'')+(parts[5]?' يوم '+parts[5]:'')+(parts[6]?' الحصة '+parts[6]:'');
    }else if(request.parts){const parts=request.parts.slice();parts[1]=answer.replace(/^(?:المعلمة|معلمة|الإدارية|إدارية|الادارية|ادارية)\s+/,'');lines[request.index]=parts.join(' | ')}else lines[request.index]+=' '+answer;
    commands=lines.join('\n');dialog.querySelector('#smartCommands').value=displayLine?lines.map((line,i)=>i===request.index?displayLine:line).join('\n'):commands;
   }
   pending=null;
  }
  const settingsKey='darquran_schedule_settings_20261029_v1',settings=JSON.parse(localStorage.getItem(settingsKey)||'[]'),demandRecord=settings.find(x=>x.id==='smart-requirements-20261224');
  const classKey=window.dailyClassStorageKey20261028,priorClasses=JSON.parse(localStorage.getItem(classKey)||'[]');
  let curriculumPlan=null,curriculum=null,quickPlan=null;try{curriculum=window.DQCurriculum?.read(settings);if(!quickRequest)curriculumPlan=window.DQCurriculum?.prepare(commands,{rows,subjects,classes:priorClasses,conversation,matches:(t,s,c)=>{const l=lessonInfo(t,priorClasses);return !!l&&window.DQCurriculum.subjectKey(l.subject)===window.DQCurriculum.subjectKey(s)&&DQSmart.norm(l.className)===DQSmart.norm(c)}},curriculum);if(curriculumPlan)commands=curriculumPlan.commands;else if(/^(?:أضف|اضف|ضيف|سجل)\s+(?:ختمة|ختمه|دورة|دوره)\s/.test(commands))throw Error('عرّفي اسم الختمة أو الدورة ومادتها وعدد حصصها من «أنصبة المواد والمراحل»، ثم اطلبي توزيعها على المعلمة.');}catch(e){return error(e.message);}
  const plannerInput={commands,rows,admins,subjects,conversation,curriculumMode:!!curriculumPlan,excludedTeachers:curriculumPlan?.excludedTeachers,curriculumCount:(className,subject)=>{try{return window.DQCurriculum?.count(curriculum,className,subject)}catch{return null}},savedRules:settings.find(x=>x.id==='smart-rules-20261225')?.rules||{},allowScope:scope=>role()==='admin'||hasScope2026(scope),classes:priorClasses,demands:demandRecord?.demands||[],lessonInfo,formatLesson,matchesLesson:(text,subject,className,labels)=>{const info=lessonInfo(text,labels);return !!info&&subjectKey(info.subject)===subjectKey(subject)&&DQSmart.norm(info.className)===DQSmart.norm(className)},isLocked:protectedLesson,lessonWeight:value=>dqTotal20261105({slots:[value]})};
  let parsed;try{if(quickRequest){quickPlan=DQDistribution.prepare(quickRequest,plannerInput,curriculum);parsed=quickPlan.parsed;draftSubjects=quickPlan.subjects;curriculumPlan={notes:[],departmentDays:[0,1,2,3],excludedTeachers:[],excludedClasses:[]};commands='وزع الحصص';}else parsed=DQPlanner.plan(plannerInput);}catch(e){return error(e.message);}if(!parsed.ok){
   const message=parsed.errors.join('\n'),first=parsed.errors[0]||'',match=first.match(/^السطر (\d+):/),index=match?Number(match[1])-1:0,line=DQLanguage.splitCommands(commands)[index]||'';
   const bareAdd=/^(?:أضف|اضف|أضيف|اضيف|ضيف|سجل|إضافة|اضافة)\s+(?:ال)?(?:معلم[ةه]|[إا]داري[ةه]|فصل|صف|ماد[ةه])$/.test(line.trim());
   if(parsed.errors.length===1&&parsed.clarification){pending={assignment:true,original:commands,index:parsed.clarification.lineIndex,message:parsed.clarification.message,parts:parsed.clarification.intent,field:parsed.clarification.field};}
   else if(parsed.errors.length===1&&/أي معلمة تقصدين/.test(message)&&/نصابها/.test(line)){const count=DQLanguage.number(line.replace(/^.*نصابها\s+/,''));if(count!==null)pending={original:commands,index,message,parts:['نصاب','',count]};}
   else if(parsed.errors.length===1&&bareAdd&&/اسم/.test(message))pending={original:commands,index,message};
   else if(parsed.errors.length===1&&/أي معلمة|أي إدارية|الاسم يحتمل أكثر/.test(message)){
    let parts;try{parts=DQLanguage.parse(line,{rows,admins,subjects,conversation});}catch{}parts=parts||line.split('|').map(t=>t.trim());
    if(parts?.length>=2)pending={original:commands,index,message,parts};
   }
   if(pending){dialog.querySelector('#smartCommands').value='';dialog.querySelector('#smartCommands').placeholder='اكتبي الاسم المقصود هنا، أو اكتبي طلبًا جديدًا.';}
   return error(message);
  }
  if(curriculumPlan&&!quickPlan)parsed.notes.push('استُخدمت أنصبة المواد لكل فصل من المرجع؛ النصاب الإجمالي المسجل للمعلمة يبقى حدًا مستقلًا.',...curriculumPlan.notes);
  if(!rearrange&&!parsed.rules.lessons.length&&!parsed.rules.flexLessons.length&&!parsed.changes.length)return error(parsed.notes.length?parsed.notes.join('\n'):'أضيفي طلب توزيع أو تعديل.');
  const before=fingerprint(),localBefore=localStorage.getItem(ROWS_KEY),source=JSON.parse(before),center=window.DQ_CENTER?.id;
  const extraBefore=JSON.stringify([subjects,admins,localStorage.getItem(ADMINS_KEY),localStorage.getItem(SUBJECTS_KEY),localStorage.getItem(classKey),localStorage.getItem(settingsKey)]);
  const keys=value=>{const suffix=String(value).split(/\s+—\s+/).pop();const exact=parsed.classes.find(c=>DQSmart.norm(c)===DQSmart.norm(suffix));return exact?[DQSmart.norm(exact).replace(/\s/g,'')]: (window.scheduleClassMatches20261028?.(value,parsed.classes)||[]).filter(c=>c.key!=='courses').map(c=>c.key)};
  const scheduling=rearrange||parsed.rules.lessons.length||parsed.rules.flexLessons.length||parsed.rows.some((r,i)=>JSON.stringify(r.fixedSlots||[])!==JSON.stringify(source[parsed.sourceIndexes[i]]?.fixedSlots||[]))||parsed.rows.some((r,i)=>JSON.stringify(r.slots)!==JSON.stringify(source[parsed.sourceIndexes[i]]?.slots||Array(20).fill('')));
  if(scheduling){const unknown=[];for(const row of parsed.rows)for(const text of row.slots){if(text&&isCountedLesson2026(text)&&!keys(text).length&&(/(?:[0-9٠-٩۰-۹]+)\s*[مت]/.test(text)||!protectedLesson(text)))unknown.push(row.name+': '+text)}if(unknown.length)return error('لا يمكن تأكيد منع التعارض قبل تعريف فصول هذه الحصص. أضيفي الفصول بأسمائها أو رموزها أولًا:\n'+[...new Set(unknown)].slice(0,12).join('\n'));}
  const departmentKey=(teacher,text)=>{if(!isCountedLesson2026(text))return '';const info=lessonInfo(text,parsed.classes);return info?DQDepartment.departmentKey(info.subject):'';};
  const excludedTeachers=curriculumPlan?.excludedTeachers||[],excludedClasses=curriculumPlan?.excludedClasses||[];
  const excludedRow=i=>excludedTeachers.includes(parsed.sourceIndexes[i]);
  const excludedLesson=text=>{const info=lessonInfo(text,parsed.classes);return !!info&&excludedClasses.some(c=>DQCurriculum.norm(c).replace(/\s/g,'')===DQCurriculum.norm(info.className).replace(/\s/g,''));};
  const options={excludedRow,excludedLesson,keepClassTeacher:!!curriculumPlan,assignmentKey:text=>{const info=lessonInfo(text,parsed.classes);return info?subjectKey(info.subject)+'|'+info.className:'';},departmentKey:curriculumPlan?departmentKey:null,taskDays:curriculumPlan?.departmentDays,formatLesson:(subject,className)=>formatLesson(subject,className,parsed.classes),rows:parsed.rows,rules:parsed.rules,rearrange,classKeys:keys,isLocked:(text,i)=>protectedLesson(text)||excludedRow(i)||excludedLesson(text),lessonWeight:value=>dqTotal20261105({slots:[value]})};
  const rulesRequested=/توزيع|وزع|منع|حصص|حصة|تثبيت|متتالية|قواعد|تفريغ|نصاب/.test(commands);const ruleChanged=rulesRequested&&JSON.stringify(parsed.savedRules)!==JSON.stringify(settings.find(x=>x.id==='smart-rules-20261225')?.rules||{blocks:[],limits:[],contiguous:[]});const quotaChanged=parsed.rows.some((r,i)=>parsed.sourceIndexes[i]!==null&&r.weeklyQuota!==source[parsed.sourceIndexes[i]]?.weeklyQuota);const needsSolve=!!(scheduling||quotaChanged||ruleChanged);
  try{const result=needsSolve?DQSmart.solve(options):{ok:true,rows:JSON.parse(JSON.stringify(parsed.rows))};
   if(!result.ok)return error(result.message);
   result.changes=[];result.rows.forEach((r,i)=>r.slots.forEach((after,slot)=>{const before=source[parsed.sourceIndexes[i]]?.slots[slot]||'';if(before!==after)result.changes.push({teacher:i,slot,before,after})}));
   if(!result.changes.length&&!parsed.changes.length)return error('الجدول يحقق الشروط بالفعل؛ لا توجد تغييرات.');
   preview={quickPlan,result,needsSolve,rulesRequested,scheduling:scheduling||ruleChanged,before,localBefore,extraBefore,classKey,settingsKey,settings,parsed,options,center,rules:ruleSnapshot(),requiresConfirmation:parsed.reviewRequired||result.changes.length>1||parsed.changes.length>1||/حذف|تفريغ/.test(parsed.changes.join(' '))};
   window.DQAssistant?.note('preview',parsed.changes.length?'معاينة: '+parsed.changes.join('، '):'معاينة توزيع حصص',['schedule']);
   error((preview.requiresConfirmation?'راجعي المقترح ثم اضغطي اعتماد المقترح للتأكيد. ':'فهمت طلبك. ')+(needsSolve?'فُحص التوزيع والتعارض. ':'')+'عدد خانات الحصص المتغيرة: '+toArabicDigits2026(result.changes.length));
   preview.editorBase=JSON.parse(JSON.stringify(result.rows));
   preview.edits=result.changes.map(c=>({partner:null,originTeacher:c.teacher,originSlot:c.slot,before:c.before,teacher:c.teacher,slot:c.slot,text:c.after}));
   const optionsFor=c=>{const info=lessonInfo(c.after,parsed.classes);return parsed.rows.map((r,i)=>({r,i})).filter(({r,i})=>!excludedRow(i)&&(i===c.teacher||(!quickPlan&&(!info||DQDepartment.teacherCanTeach(r,info.subject)))||(quickPlan&&quickPlan.indices.includes(i)))).map(({r,i})=>'<option value="'+i+'"'+(i===c.teacher?' selected':'')+'>'+escape(r.name+' — '+(r.dept||'بدون قسم'))+'</option>').join('')};
   const alternatesFor=c=>{const source=parsed.rows[c.teacher];if(!c.after||!options.classKeys(c.after).length)return '';return '<select data-smart-alternate="'+result.changes.indexOf(c)+'" aria-label="معلمة بالتناوب للحصة المقترحة '+(result.changes.indexOf(c)+1)+'"><option value="">بدون تناوب</option>'+parsed.rows.map((r,i)=>({r,i})).filter(({r,i})=>!excludedRow(i)&&i!==c.teacher&&DQDepartment.departmentKey(r.dept)&&DQDepartment.departmentKey(r.dept)===DQDepartment.departmentKey(source.dept)).map(({r,i})=>'<option value="'+i+'">'+escape(r.name)+'</option>').join('')+'</select><small data-smart-alternate-summary="'+result.changes.indexOf(c)+'"></small>'};
   const choices=(values,selected)=>values.map((x,i)=>'<option value="'+i+'"'+(i===selected?' selected':'')+'>'+escape(x)+'</option>').join('');
   dialog.querySelector('#smartResult').innerHTML='<p>اختاري المعلمة واليوم والحصة مباشرة. يُرفض الاختيار المتعارض ويُحتفظ بآخر اختيار صحيح؛ لا يُحفظ شيء قبل الاعتماد.</p><table><thead><tr><th>المعلمة</th><th>اليوم</th><th>الحصة</th><th>قبل</th><th>بعد</th><th>تناوب مع معلمة من القسم</th></tr></thead><tbody>'+result.changes.map((c,i)=>'<tr><td><select data-smart-teacher="'+i+'" aria-label="المعلمة للحصة المقترحة '+(i+1)+'"'+(!c.after?' disabled':'')+'>'+optionsFor(c)+'</select></td><td><select data-smart-day="'+i+'" aria-label="اليوم للحصة المقترحة '+(i+1)+'"'+(!c.after?' disabled':'')+'>'+choices(DAYS,c.slot>>2)+'</select></td><td><select data-smart-period="'+i+'" aria-label="موعد الحصة المقترحة '+(i+1)+'"'+(!c.after?' disabled':'')+'>'+choices(PERIODS,c.slot%4)+'</select></td><td>'+escape(c.before||'فارغة')+'</td><td><input data-smart-edit="'+c.teacher+':'+c.slot+'" data-smart-text="'+i+'" aria-label="تعديل الحصة المقترحة" value="'+escape(c.after||'')+'"><small data-smart-edit-status="'+i+'" role="status" aria-live="polite"></small></td><td>'+alternatesFor(c)+'</td></tr>').join('')+'</tbody></table>';
   const summary=document.createElement('p');summary.textContent=parsed.changes.concat(parsed.notes).join(' · ');dialog.querySelector('#smartResult').prepend(summary);
   dialog.querySelectorAll('[data-smart-teacher],[data-smart-day],[data-smart-period],[data-smart-text],[data-smart-alternate]').forEach(el=>el.onchange=()=>editProposal(el));
   dialog.querySelector('#smartApply').disabled=false;
  }catch(e){error('تعذر إعداد المعاينة: '+e.message)}
 }
 function validateProposalRows(p,candidate){
  const original=JSON.parse(p.before);
  if(p.quickPlan?.mode==='extra')for(let i=0;i<candidate.length;i++){
   const old=original[p.parsed.sourceIndexes[i]],delta=dqTotal20261105(candidate[i])-dqTotal20261105(old);if(delta>0||old[DQDistribution.EXTRA]!==undefined)candidate[i][DQDistribution.EXTRA]=(old[DQDistribution.EXTRA]||0)+Math.max(0,delta);else delete candidate[i][DQDistribution.EXTRA];
   const ledger=JSON.parse(JSON.stringify(old.smartExtraLessons20261229||[])),groups=new Map();
   for(const text of candidate[i].slots){const info=lessonInfo(text,p.parsed.classes);if(info&&!DQCurriculum.isSpecialTrack(DQCurriculum.binding(p.quickPlan.record,info.className)?.track)){const k=subjectKey(info.subject)+'|'+info.className;const item=groups.get(k)||{...info,count:0};item.count++;groups.set(k,item);}}
   for(const item of groups.values()){const before=old.slots.filter(text=>{const info=lessonInfo(text,p.parsed.classes);return info&&subjectKey(info.subject)===subjectKey(item.subject)&&info.className===item.className;}).length;if(item.count>before)ledger.push({subject:item.subject,className:item.className,count:item.count-before});}
   if(ledger.length)candidate[i].smartExtraLessons20261229=ledger;else delete candidate[i].smartExtraLessons20261229;
  }


  for(let i=0;i<candidate.length;i++)for(let slot=0;slot<candidate[i].slots.length;slot++){const old=original[p.parsed.sourceIndexes[i]]?.slots[slot]||'',next=candidate[i].slots[slot]||'';if(old!==next&&(p.options.excludedRow?.(i)||p.options.excludedLesson?.(old)||p.options.excludedLesson?.(next)))return {ok:false,message:'هذه المعلمة أو هذا الفصل مستثنى من الطلب؛ لا يمكن تغيير حصصه في هذا التوزيع.'};}
  const links=DQPreview.validateAlternations(candidate);if(!links.ok)return links;
  if(p.options.departmentKey){const check=DQDepartment.check(candidate,JSON.parse(p.before),p.options.departmentKey);if(!check.ok)return check;}

  for(let i=0;i<p.parsed.rows.length;i++)for(const pin of p.parsed.rows[i].fixedSlots||[])if(p.parsed.rows[i].slots[pin.slot]===pin.text&&candidate[i].slots[pin.slot]!==pin.text)return {ok:false,message:'لا يمكن تغيير حصة مثبتة للمعلمة '+p.parsed.rows[i].name+'.'};
  for(const lesson of p.parsed.rules.lessons.filter(l=>l.fixed!==undefined))if(candidate[lesson.teacher].slots[lesson.fixed]!==p.options.formatLesson(lesson.subject,lesson.className))return {ok:false,message:'لا يمكن تغيير حصة طلبتِ تثبيتها.'};
  for(const row of candidate)for(const t of row.slots)if(t&&isCountedLesson2026(t)&&!protectedLesson(t)&&!p.options.classKeys(t).length)return {ok:false,message:'تعذر تحديد فصل الحصة «'+t+'». راجعي النص قبل الاعتماد.'};
  return DQSmart.solve({...p.options,rows:candidate,rearrange:false,rules:{blocks:p.parsed.rules.blocks,limits:p.parsed.rules.limits,contiguousTeachers:p.parsed.rules.contiguousTeachers}});
 }
 function editProposal(changed){
  const p=preview;if(!p?.edits)return true;
  const proposed=p.edits.map((e,i)=>({...e,teacher:Number(dialog.querySelector('[data-smart-teacher="'+i+'"]').value),slot:Number(dialog.querySelector('[data-smart-day="'+i+'"]').value)*4+Number(dialog.querySelector('[data-smart-period="'+i+'"]').value),text:dialog.querySelector('[data-smart-text="'+i+'"]').value.trim(),partner:dialog.querySelector('[data-smart-alternate="'+i+'"]')?.value?Number(dialog.querySelector('[data-smart-alternate="'+i+'"]').value):null}));
  const outcome=DQPreview.rebuild(p.editorBase,proposed,{days:DAYS,periods:PERIODS,classKeys:p.options.classKeys,sameDepartment:(a,b)=>!!DQDepartment.departmentKey(a.dept)&&DQDepartment.departmentKey(a.dept)===DQDepartment.departmentKey(b.dept),validate:rs=>validateProposalRows(p,rs)});
  dialog.querySelectorAll('[data-smart-edit-status]').forEach(el=>el.textContent='');
  if(!outcome.ok){const index=changed?Number(changed.dataset.smartAlternate??changed.dataset.smartText??changed.dataset.smartTeacher??changed.dataset.smartDay??changed.dataset.smartPeriod):0;const status=dialog.querySelector('[data-smart-edit-status="'+index+'"]');if(status){status.textContent='لم يُقبل التعديل: '+outcome.message;status.style.color='#ffe3aa';}error('لم يُقبل التعديل؛ بقي آخر اختيار صحيح. '+outcome.message);p.edits.forEach((e,i)=>{dialog.querySelector('[data-smart-teacher="'+i+'"]').value=e.teacher;dialog.querySelector('[data-smart-day="'+i+'"]').value=e.slot>>2;dialog.querySelector('[data-smart-period="'+i+'"]').value=e.slot%4;dialog.querySelector('[data-smart-text="'+i+'"]').value=e.text;const alt=dialog.querySelector('[data-smart-alternate="'+i+'"]');if(alt)alt.value=e.partner??'';});return false;}
  p.edits=proposed;p.result.rows=outcome.rows;proposed.forEach((e,i)=>{const summary=dialog.querySelector('[data-smart-alternate-summary="'+i+'"]');if(summary)summary.textContent=e.partner!==null?outcome.rows[e.partner].name+' — '+DAYS[e.slot>>2]+'، '+PERIODS[e.slot%4]+' — '+DQPreview.marker(outcome.rows[e.teacher].name):'';});error('التعديل المقترح صالح دون تعارض. راجعي الجدول ثم اعتمدي المقترح للحفظ.');return true;
 }
 function apply(){if(preview?.office)return applyOffice();if(!preview)return;if(!can()||!window.dqRequirePersistence20261029?.())return;
  if(fingerprint()!==preview.before||localStorage.getItem(ROWS_KEY)!==preview.localBefore||window.DQ_CENTER?.id!==preview.center||ruleSnapshot()!==preview.rules||JSON.stringify([subjects,admins,localStorage.getItem(ADMINS_KEY),localStorage.getItem(SUBJECTS_KEY),localStorage.getItem(preview.classKey),localStorage.getItem(preview.settingsKey)])!==preview.extraBefore){invalidate();return error('تغير الجدول أو الأوامر بعد المعاينة. أعيدي المعاينة قبل الاعتماد.');}
  const p=preview;if(p.edits&&!editProposal())return;
  for(let i=0;i<p.parsed.rows.length;i++)for(const pin of p.parsed.rows[i].fixedSlots||[])if(p.parsed.rows[i].slots[pin.slot]===pin.text&&p.result.rows[i].slots[pin.slot]!==pin.text)return error('التعديل المقترح غيّر حصة مثبتة. أعيدي المعاينة.');
  for(const lesson of p.parsed.rules.lessons.filter(l=>l.fixed!==undefined))if(p.result.rows[lesson.teacher].slots[lesson.fixed]!==p.options.formatLesson(lesson.subject,lesson.className))return error('التعديل المقترح غيّر حصة طلبتِ تثبيتها.');
  if(p.options.departmentKey){const deptCheck=DQDepartment.check(p.result.rows,JSON.parse(p.before),p.options.departmentKey);if(!deptCheck.ok)return error(deptCheck.message);}
  const validation=p.needsSolve?DQSmart.solve({...p.options,rows:p.result.rows,rearrange:false,rules:{blocks:p.parsed.rules.blocks,limits:p.parsed.rules.limits,contiguousTeachers:p.parsed.rules.contiguousTeachers}}):{ok:true};if(!validation.ok)return error(validation.message);

  const next=p.result.rows.map(r=>{const t=String(r.total??'').trim();return {...r,total:t&&!/^\d+$/.test(DQSmart.norm(t))?r.total:String(dqTotal20261105(r))}});
  try{
   // Existing write-ahead journal provides atomic local persistence and conflict-aware cloud sync.
   const teacherChanged=JSON.stringify(p.result.rows)!==p.before;
   const saved=next.map((r,i)=>p.parsed.sourceIndexes[i]===null?newMovementStaff20261018(r,'معلمة'):r);
   for(const target of saved)for(const link of target[DQPreview.ALT]||[]){const source=p.result.rows.findIndex(r=>DQPreview.identity(r)===link.sourceId);if(source>=0)link.sourceId=DQPreview.identity(saved[source]);}
   const adminChanged=JSON.stringify(admins)!==JSON.stringify(p.parsed.admins);const savedAdmins=p.parsed.admins.map((a,i)=>p.parsed.adminSourceIndexes[i]===null?newMovementStaff20261018(a,'إدارية'):a);
   const updates={};if(teacherChanged)updates[ROWS_KEY]=saved;if(adminChanged)updates[ADMINS_KEY]=savedAdmins;if(JSON.stringify(subjects)!==JSON.stringify(p.parsed.subjects))updates[SUBJECTS_KEY]=p.parsed.subjects;if(JSON.stringify(JSON.parse(localStorage.getItem(p.classKey)||'[]'))!==JSON.stringify(p.parsed.classes))updates[p.classKey]=p.parsed.classes;
   const rulesChanged=p.rulesRequested&&JSON.stringify(p.settings.find(x=>x.id==='smart-rules-20261225')?.rules||{blocks:[],limits:[],contiguous:[]})!==JSON.stringify(p.parsed.savedRules);
   if(rulesChanged||JSON.stringify(p.settings.find(x=>x.id==='smart-requirements-20261224')?.demands||[])!==JSON.stringify(p.parsed.demands))updates[p.settingsKey]=[...p.settings.filter(x=>!['smart-requirements-20261224','smart-rules-20261225'].includes(x.id)),{id:'smart-requirements-20261224',demands:p.parsed.demands},{id:'smart-rules-20261225',rules:p.parsed.savedRules}];
   if(!Object.keys(updates).length)return error('لا يوجد تغيير جديد؛ البيانات مطابقة للطلب.');
   if(p.quickPlan?.programChanged)updates[p.settingsKey]=[...(updates[p.settingsKey]||p.settings).filter(x=>x.id!==DQCurriculum.ID),p.quickPlan.record];
   const required={[p.settingsKey]:'schedule',[ROWS_KEY]:p.scheduling?'schedule':'teachers',[ADMINS_KEY]:'admins',[SUBJECTS_KEY]:'subjects',[p.classKey]:'daily'};
   if(role()!=='admin'&&Object.keys(updates).some(k=>!hasScope2026(required[k])))return error('لا تتوفر صلاحية تنفيذ أحد أجزاء الطلب.');
   if(teacherChanged&&role()!=='admin'&&JSON.stringify(saved.map(({slots,total,n,movementAutoProvision20261018,smartAlternations20261228,smartExtraQuota20261229,smartExtraLessons20261229,...r})=>r))!==JSON.stringify(JSON.parse(p.before).map(({slots,total,n,movementAutoProvision20261018,smartAlternations20261228,smartExtraQuota20261229,smartExtraLessons20261229,...r})=>r))&&!hasScope2026('teachers'))return error('إدارة المعلمات تحتاج صلاحية المعلمات.');
   const beforeUpdates=Object.fromEntries(Object.keys(updates).map(k=>[k,valueOf(k)]));
   saveWithUndo(updates,beforeUpdates,Object.fromEntries(Object.keys(updates).map(k=>[k,required[k]])));next.splice(0,next.length,...saved);subjects=p.parsed.subjects;
   conversation=p.parsed.conversation;window.DQAssistant?.note('saved',p.parsed.changes.join('، ')||'اعتماد توزيع الحصص',Object.values(required).filter((v,i,a)=>a.indexOf(v)===i));

   if(teacherChanged){rows=next;lastScheduleUndo2026=JSON.parse(p.before)}if(adminChanged)admins=savedAdmins;preview=null;dialog.close();renderAll();if(p.parsed.revealClass){const definition=window.dailyClassDefinitions20261028().find(c=>DQSmart.norm(c.label).replace(/\s/g,'')===DQSmart.norm(p.parsed.revealClass).replace(/\s/g,''));if(definition)window.refreshDailyClassOptions20261028(definition.value);if(allowed('daily'))show('dailySchedule2026');else show('schedule');window.renderDailySchedule2026?.();}else show(adminChanged&&!teacherChanged?'admins':'schedule');
   window.provisionNewMovementStaff20261018?.();window.forceCloudSync2026?.();install();alert('تم تنفيذ الطلب على هذا الجهاز. تابعي مؤشر تأكيد الحفظ السحابي. يمكنك استخدام «تراجع عن آخر طلب» عند الحاجة.');
  }catch(e){error('تعذر اعتماد التوزيع؛ لم تُطبّق المعاينة. '+e.message)}
 }
 function undoLast(){
  if(!can()||!window.dqRequirePersistence20261029?.())return;
  try{const saved=JSON.parse(localStorage.getItem(UNDO_KEY)||'null');if(saved&&Object.keys(saved.before||{}).some(k=>![ROWS_KEY,ADMINS_KEY,SUBJECTS_KEY,window.dailyClassStorageKey20261028,'darquran_schedule_settings_20261029_v1','daily_reserve_2026'].includes(k)))return alert('بيانات التراجع غير صالحة.');if(!saved)return alert('لا يوجد طلب سابق للتراجع.');if(saved.center!==window.DQ_CENTER?.id)return alert('هذا التراجع يخص مركزًا آخر.');
   if(role()!=='admin'&&[...Object.values(saved.required),...(saved.extra||[])].some(scope=>!hasScope2026(scope)))return alert('لا تتوفر صلاحية التراجع عن هذا الطلب.');
   if(Object.entries(saved.after).some(([key,value])=>stable(valueOf(key))!==stable(value)))return alert('تغيرت البيانات بعد الطلب. لم نستبدل التعديلات الجديدة؛ راجعيها قبل التراجع.');
   window.saveSchoolDataBatch20261028(saved.before);window.DQAssistant?.note('undo','تراجع عن آخر تنفيذ',Object.values(saved.required));if(saved.before[ROWS_KEY])rows=saved.before[ROWS_KEY];if(saved.before[ADMINS_KEY])admins=saved.before[ADMINS_KEY];if(saved.before[SUBJECTS_KEY])subjects=saved.before[SUBJECTS_KEY];if(saved.before.daily_reserve_2026)window.renderReserve2026?.();localStorage.removeItem(UNDO_KEY);preview=null;if(dialog?.open)dialog.close();renderAll();window.forceCloudSync2026?.();install();alert('تم التراجع عن آخر طلب. تابعي تأكيد الحفظ السحابي.');
  }catch(e){alert('تعذر التراجع: '+e.message)}
 }
 function install(){
  let nav=document.getElementById('dqSmartNav20261225');if(!nav){nav=document.createElement('button');nav.id='dqSmartNav20261225';nav.textContent='العقل الذكي';nav.onclick=open;document.querySelector('nav')?.append(nav);}nav.hidden=!can();
  let card=document.getElementById('dqSmartHome20261225');if(!card){card=document.createElement('div');card.id='dqSmartHome20261225';card.className='card no-print';card.tabIndex=0;card.setAttribute('role','button');card.onclick=open;card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};card.innerHTML='<div class="icon">✦</div><h3>العقل الذكي</h3><p>الطلبات واستيراد الأسماء والتوزيع والفحص.</p>';document.querySelector('#home .cards')?.append(card);}card.hidden=!can();
  for(const [id,section]of [['dqSmartOpen','schedule'],['dqSmartOpenTeachers','teachers'],['dqSmartOpenAdmins','admins']]){
   let button=document.getElementById(id);if(!button){button=document.createElement('button');button.id=id;button.className='action no-print';button.textContent='العقل الذكي — اكتبي طلبك';button.onclick=open;const target=section==='schedule'?document.querySelector('#schedule .schedule-toolbar'):document.querySelector('#'+section+' h2');if(section==='schedule')target?.append(button);else target?.after(button)}button.hidden=!can();
   let undo=document.getElementById(id+'Undo');if(!undo){undo=document.createElement('button');undo.id=id+'Undo';undo.className='no-print';undo.textContent='تراجع عن آخر طلب';undo.onclick=undoLast;button.after(undo)}undo.hidden=!can()||!localStorage.getItem(UNDO_KEY);
  }
 }


 const scopeMap=()=>({[ROWS_KEY]:'teachers',[ADMINS_KEY]:'admins',[SUBJECTS_KEY]:'subjects',[window.dailyClassStorageKey20261028]:'daily',['darquran_schedule_settings_20261029_v1']:'schedule',daily_reserve_2026:'reserve'});
 const allowed=scope=>can()&&(role()==='admin'||hasScope2026(scope));
 function saveWithUndo(updates,before,required,extra=[]){const checkpoint='dq_smart_checkpoints_20261225',oldUndo=localStorage.getItem(UNDO_KEY),oldCheck=localStorage.getItem(checkpoint);try{rememberUndo(updates,before,required,extra);saveSchoolDataBatch20261028(updates);}catch(e){if(oldUndo===null)localStorage.removeItem(UNDO_KEY);else localStorage.setItem(UNDO_KEY,oldUndo);if(oldCheck===null)localStorage.removeItem(checkpoint);else localStorage.setItem(checkpoint,oldCheck);throw e;}}
 function rememberUndo(updates,before,required,extra=[]){
  const record={center:window.DQ_CENTER?.id,before,after:updates,required,extra};
  // Persist the recovery snapshot before any data write; an exhausted browser quota stops the operation.
  localStorage.setItem(UNDO_KEY,JSON.stringify(record));
  if(Object.values(updates).some(a=>Array.isArray(a)&&a.length>1)){const key='dq_smart_checkpoints_20261225',prior=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([{at:new Date().toISOString(),...record},...prior].slice(0,3)));}
 }
 function stageOffice(spec){
  if(!can()||!window.dqRequirePersistence20261029?.())return error('انتظري جاهزية الحفظ.');
  const map=scopeMap(),keys=Object.keys(spec.updates);
  if(!keys.length||keys.some(k=>!map[k]||!allowed(map[k]))||(spec.extra||[]).some(s=>!allowed(s)))return error('لا تتوفر صلاحية تنفيذ هذا الطلب.');
  preview={office:true,spec,before:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),account:currentAccount()?.id||currentAccount()?.name,center:window.DQ_CENTER?.id};dialog.querySelector('#smartApply').disabled=false;error('راجعي البيانات المقترحة، ثم اضغطي اعتماد المقترح لتأكيد الحفظ.');
 }
 function applyOffice(){
  const p=preview,s=p.spec,map=scopeMap();if(!can()||!window.dqRequirePersistence20261029?.())return;
  if(p.center!==window.DQ_CENTER?.id||p.account!==(currentAccount()?.id||currentAccount()?.name)||Object.entries(p.before).some(([k,v])=>localStorage.getItem(k)!==v))return error('تغيرت البيانات أو الحساب منذ المعاينة؛ أعيدي تجهيز المقترح.');
  if(Object.keys(s.updates).some(k=>!map[k]||!allowed(map[k]))||(s.extra||[]).some(sc=>!allowed(sc)))return error('لا تتوفر الصلاحية المطلوبة.');
  try{s.validate?.();const before=Object.fromEntries(Object.keys(s.updates).map(k=>[k,valueOf(k)])),required=Object.fromEntries(Object.keys(s.updates).map(k=>[k,map[k]]));saveWithUndo(s.updates,before,required,s.extra||[]);if(s.updates[ROWS_KEY])rows=s.updates[ROWS_KEY];if(s.updates[ADMINS_KEY])admins=s.updates[ADMINS_KEY];if(s.updates[ROWS_KEY]||s.updates[ADMINS_KEY]){const k=s.updates[ROWS_KEY]?ROWS_KEY:ADMINS_KEY,priorNames=new Set((before[k]||[]).map(x=>typeof x==='string'?x:x.name)),fresh=s.updates[k].filter(x=>!priorNames.has(x.name));conversation=fresh.length===1?{kind:k===ROWS_KEY?'teachers':'admins',name:fresh[0].name,staffId:fresh[0].staffId||fresh[0].id}:null;}if(s.updates[SUBJECTS_KEY])subjects=s.updates[SUBJECTS_KEY];window.DQAssistant?.note('saved',s.title,[...Object.values(required),...(s.extra||[])]);preview=null;renderAll();window.renderReserve2026?.();dialog.close();show(s.target||'schedule');window.provisionNewMovementStaff20261018?.();window.forceCloudSync2026?.();install();alert('تم اعتماد المقترح على هذا الجهاز. تابعي تأكيد الحفظ السحابي. يمكنك التراجع عن آخر تنفيذ.');}catch(e){error('تعذر اعتماد المقترح: '+e.message);}
 }
 const bridge={allowed,error,invalidate,clearStage:()=>{preview=null;},undo:undoLast,stage:stageOffice,get conversation(){return conversation;},get teacherKey(){return ROWS_KEY},get adminKey(){return ADMINS_KEY},get subjectKey(){return SUBJECTS_KEY},newStaff:(x,kind)=>newMovementStaff20261018(x,kind),data(){const schedule=allowed('schedule'),teacher=allowed('teachers'),admin=allowed('admins'),reserve=allowed('reserve'),movement=allowed('staffMovement');return {center:window.DQ_CENTER?.id,account:currentAccount()?.id||currentAccount()?.name,rows:schedule||teacher?JSON.parse(JSON.stringify(rows)):[],admins:admin?JSON.parse(JSON.stringify(admins)):[],subjects:allowed('subjects')||schedule?JSON.parse(JSON.stringify(subjects)):[],classes:schedule||allowed('daily')?window.dailyClassDefinitions20261028().filter(c=>c.key!=='courses').map(c=>c.label):[],settings:schedule?valueOf('darquran_schedule_settings_20261029_v1'):[],assigned:reserve?valueOf('daily_reserve_2026'):[],history:reserve?valueOf('daily_reserve_archive_20261026'):[],movements:movement?movementEntries2026():[],date:movementNowKuwait2026().date};},weight:t=>dqTotal20261105({slots:[t]}),classKeys:t=>(window.scheduleClassMatches20261028?.(t)||[]).filter(c=>c.key!=='courses').map(c=>c.key),lessonInfo,formatLesson,matches:(t,sub,cl)=>{const l=lessonInfo(t,window.dailyClassDefinitions20261028().map(c=>c.label));return l&&subjectKey(l.subject)===subjectKey(sub)&&DQSmart.norm(l.className)===DQSmart.norm(cl)},getNeeds(data){if(!['schedule','reserve','staffMovement'].every(allowed))throw Error('يلزم تصريح الجدول والاحتياط وحركة الدوام لهذه العملية.');return movementReserveNeeds20261025(data.movements,data.rows,admins,data.assigned,data.date).filter(n=>n.date===data.date).map(n=>{const r=data.rows.find(r=>DQLanguage.norm(r.name)===DQLanguage.norm(n.absent)),day=new Date(n.date+'T12:00:00Z').getUTCDay(),pi=PERIODS.indexOf(n.period),l=lessonInfo(r?.slots[day*4+pi]||'',data.classes);return {...n,subject:l?.subject||''};});},blocked:(r,n)=>!!window.reserveMovementWarning2026?.(r.name,n.date,n.period),exportSchedule:(list,download)=>window.pdfSchedule2026(list,download),exportExcel:list=>exportRows(list,window.dqScheduleYearFilename20261029('كشف_العقل_الذكي','xlsx'))};
 window.DQSmartAssistantBridge20261225=bridge;
 const previous=window.applyRole;window.applyRole=function(){const result=previous.apply(this,arguments);install();return result};install();
})();



