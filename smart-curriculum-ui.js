/* Editable center-scoped curriculum and named completion/course programs. */
(function(){'use strict';let dialog,B;const C=()=>window.DQCurriculum,ar=v=>String(v).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const text=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};
function open(seed){
 if(!B.allowed('schedule'))return B.error('جدول أنصبة المواد يحتاج صلاحية الجدول الدراسي.');
 B.invalidate();const data=B.data(),record=C().read(data.settings),host=dialog.querySelector('#smartResult');host.replaceChildren();
 host.append(text('h3','أنصبة المواد والمراحل'),text('p','عدد حصص المادة لكل مجموعة في الأسبوع، وهو مستقل عن الحد الإجمالي للمعلمة. تعديل المرجع لا يغير الحصص الموجودة. مجموع التمهيدي في الورقة الأصلية ١٢ حصة.'));
 const invalidate=()=>{B.clearStage();dialog.querySelector('#smartApply').disabled=true;};
 const numberInput=(value,label)=>{const e=document.createElement('input');e.type='text';e.inputMode='numeric';e.maxLength=2;e.value=value===undefined?'':ar(value);e.setAttribute('aria-label',label);e.oninput=invalidate;return e;};
 const table=document.createElement('table');table.innerHTML='<thead><tr><th>الشعبة</th><th>المادة</th><th>السنة / المستوى الدراسي</th><th>حصص أسبوعية لكل مجموعة</th></tr></thead><tbody></tbody>';const counts=[];
 for(const r of record.catalog){const tr=table.tBodies[0].insertRow();for(const v of [r.track,r.subject,r.from===r.to?r.from:r.from+'–'+r.to])tr.insertCell().textContent=ar(v);const field=numberInput(r.count,'حصص '+r.subject+' '+r.track+' '+r.from+' '+r.to);field.dataset.curriculumId=r.id;tr.insertCell().append(field);counts.push([r,field]);}host.append(table);
 host.append(text('h3','ربط الأسماء بالشعبة والسنة / المستوى الدراسي'),text('p','هذا الربط يخبر المساعد أي مواد وأنصبة يستخدم. مثال ٥م٢: المستوى الخامس من المطور، المجموعة الثانية. الرمز الواضح يُفهم تلقائيًا؛ القوائم للأسماء غير الواضحة مثل «مجموعة مريم». الختمات والدورات لها اسم ومادة وعدد حصص، ولا تحتاج مستوى دراسيًا.'));
 const classes=document.createElement('table');classes.innerHTML='<thead><tr><th>اسم المجموعة / الختمة / الدورة</th><th>الشعبة</th><th>السنة / المستوى الدراسي</th></tr></thead><tbody></tbody>';const mappings=[];
 for(const className of data.classes){
  const tr=classes.tBodies[0].insertRow();tr.insertCell().textContent=className;const track=document.createElement('select'),level=document.createElement('select'),none=text('span','لا ينطبق');
  track.add(new Option('حددي الشعبة',''));for(const name of Object.keys(C().tracks))track.add(new Option(name,name));level.add(new Option('حددي السنة / المستوى',''));for(let i=1;i<=8;i++)level.add(new Option(ar(i),String(i)));
  const b=C().binding(record,className);track.value=b?.track||'';level.value=String(b?.level||'');track.setAttribute('aria-label','شعبة '+className);level.setAttribute('aria-label','السنة / المستوى '+className);track.dataset.curriculumTrack=className;level.dataset.curriculumLevel=className;
  let wasSpecial=false;const update=()=>{const special=C().isSpecialTrack(track.value);if(special)level.value='1';else if(wasSpecial)level.value='';level.hidden=special;level.disabled=special;none.hidden=!special;wasSpecial=special;};update();track.onchange=()=>{update();invalidate();};level.onchange=invalidate;
  tr.insertCell().append(track);tr.insertCell().append(level,none);mappings.push({className,track,level});
 }host.append(classes);
 host.append(text('h3','الختمات والدورات — بدون مستوى دراسي'),text('p','أضيفي كل اسم مثل «ختمة قرآن» أو «ختمة سيرة» أو «دورة تجويد»، وحددي مادته وعدد حصصه الأسبوعية. تُحسب الحصص الموزعة ضمن نصاب المعلمة. لا نضع عددًا افتراضيًا.'));
 const programs=document.createElement('table');programs.id='smartPrograms';programs.innerHTML='<thead><tr><th>الشعبة</th><th>الاسم</th><th>المادة</th><th>حصص أسبوعية</th><th>إجراء</th></tr></thead><tbody></tbody>';const programRows=[];
 const list=document.createElement('datalist');list.id='smartProgramSubjects';for(const subject of data.subjects){const option=document.createElement('option');option.value=subject;list.append(option);}host.append(list);
 function addProgram(program={}){
  const tr=programs.tBodies[0].insertRow(),track=document.createElement('select'),name=document.createElement('input'),subject=document.createElement('input'),count=numberInput(program.count,'حصص الختمة أو الدورة'),remove=document.createElement('button');
  track.add(new Option('ختمات','ختمات'));track.add(new Option('دورات','دورات'));track.value=program.track||'ختمات';name.value=program.name||'';name.maxLength=100;name.placeholder='ختمة قرآن / ختمة سيرة / دورة تجويد';subject.value=program.subject||'';subject.maxLength=100;subject.setAttribute('list',list.id);subject.placeholder='المادة';
  track.setAttribute('aria-label','شعبة الختمة أو الدورة');name.setAttribute('aria-label','اسم الختمة أو الدورة');subject.setAttribute('aria-label','مادة الختمة أو الدورة');track.dataset.programTrack='';name.dataset.programName='';subject.dataset.programSubject='';count.dataset.programCount='';track.onchange=name.oninput=subject.oninput=invalidate;remove.type='button';remove.textContent='إزالة من المرجع';
  const row={id:program.id||crypto.randomUUID(),track,name,subject,count,removed:false};remove.onclick=()=>{row.removed=true;tr.remove();invalidate();};for(const e of [track,name,subject,count,remove])tr.insertCell().append(e);programRows.push(row);return row;
 }
 for(const p of record.programs||[])addProgram(p);if(seed)addProgram(seed);host.append(programs);const add=text('button','＋ إضافة ختمة أو دورة');add.type='button';add.id='smartAddProgram';add.onclick=()=>{const row=addProgram();invalidate();row.name.focus();row.name.scrollIntoView({block:'nearest'});};host.append(add,text('p','عند الاعتماد يُضاف الاسم إلى قائمة المجموعات، وتُضاف المادة إن كانت جديدة وفق الصلاحيات. إزالة التعريف من هذا المرجع لا تحذف حصصًا موجودة.'));
 const totals=text('p',Object.entries(C().tracks).filter(([track])=>!C().isSpecialTrack(track)).map(([track,max])=>track+': '+Array.from({length:max},(_,i)=>'المستوى '+ar(i+1)+' = '+ar(record.catalog.filter(r=>r.track===track&&i+1>=r.from&&i+1<=r.to).reduce((n,r)=>n+r.count,0))).join('، ')).join(' | '));host.append(totals);
 const save=text('button','مراجعة وحفظ جدول الأنصبة');save.type='button';save.id='smartCurriculumSave';
 save.onclick=()=>{try{
  const defined=programRows.filter(r=>!r.removed).map(r=>({id:r.id,track:r.track.value,name:r.name.value.trim(),subject:r.subject.value.trim(),count:r.count.value.trim()===''?NaN:Number(C().norm(r.count.value))}));
  const next={...record,catalog:counts.map(([r,input])=>({...r,count:input.value.trim()===''?NaN:Number(C().norm(input.value))})),bindings:mappings.filter(x=>x.track.value||x.level.value).map(x=>({className:x.className,track:x.track.value,level:C().isSpecialTrack(x.track.value)?1:Number(x.level.value)})),programs:defined};C().validate(next);
  const classKey=window.dailyClassStorageKey20261028,priorClasses=JSON.parse(localStorage.getItem(classKey)||'[]'),nextClasses=priorClasses.slice(),nextSubjects=data.subjects.slice();
  for(const p of defined){if(!nextClasses.some(c=>C().norm(c)===C().norm(p.name)))nextClasses.push(p.name);const exact=nextSubjects.filter(s=>C().norm(s)===C().norm(p.subject)),matches=exact.length?exact:nextSubjects.filter(s=>C().subjectKey(s)===C().subjectKey(p.subject));if(matches.length>1)throw Error('راجعي المادة المطلوبة للاسم '+p.name+'؛ توجد أسماء مواد متشابهة.');if(matches.length===1)p.subject=matches[0];else nextSubjects.push(p.subject);}
  C().validate(next);const settings=data.settings.filter(x=>x.id!==C().ID).concat(next),updates={[C().SETTINGS]:settings};if(JSON.stringify(nextClasses)!==JSON.stringify(priorClasses))updates[classKey]=nextClasses;if(JSON.stringify(nextSubjects)!==JSON.stringify(data.subjects))updates[B.subjectKey]=nextSubjects;
  B.stage({updates,title:'حفظ أنصبة المواد والشعب والختمات والدورات',target:'schedule',validate(){C().validate(next);}});B.error('راجعي التعريفات والأعداد، ثم اضغطي اعتماد المقترح للحفظ. لا تتغير أي حصة موجودة.');
 }catch(e){B.error(e.message)}};host.append(save,text('p','أمثلة بعد الحفظ: «وزع الجدول للفصل ٥م٢»، «وزع ختمة قرآن على المعلمة سارة»، «وزع دورة تجويد على المعلمة نورة». تُطبق الأعداد المحددة لكل اسم مع مراعاة النصاب الإجمالي والتعارض.'));
 if(seed)requestAnimationFrame(()=>programs.scrollIntoView({block:'start'}));
 B.error(seed?'حددي المادة وعدد الحصص للاسم الجديد، ثم راجعي واحفظي.':'عدلي الحصص المطلوبة أو أضيفي ختمة أو دورة، ثم راجعي واحفظي.');
}
function attach(d,b){dialog=d;B=b;const button=text('button','أنصبة المواد والمراحل');button.id='smartCurriculum';button.type='button';button.hidden=!B.allowed('schedule');button.onclick=()=>open();dialog.querySelector('#smartAttachmentTools').append(button);}
function handle(command){const n=C().norm(command);if(/^(?:اعرض|افتح|ورني|عرض|جدول)/.test(n)&&/انصبه|نصاب المواد|مواد المراحل|نصاب المراحل|الختمات|الدورات/.test(n)){open();return true;}const match=n.match(/^(?:اضف|ضيف|سجل)\s+((?:ختمه|دوره)\s+.+)$/);if(match&&!/للمعلمه|علي|لها/.test(match[1])){const body=command.replace(/^(?:أضف|اضف|أضيف|اضيف|ضيف|سجل)\s+/,'').trim(),amount=window.DQLanguage?.splitCount(body),name=amount?.text||body;open({track:/^دوره/.test(match[1])?'دورات':'ختمات',name,...(amount?{count:Number(amount.count)}:{})});return true;}return false;}
window.DQCurriculumUI={attach,handle,open};
})();
