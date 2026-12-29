/* Arabic command planning: stages changes only; never writes storage or calls a service. */
(function(root){'use strict';
const engine=typeof module==='object'?require('./smart-engine.js'):root.DQSmart;
const Department=typeof module==='object'?require('./smart-department.js'):root.DQDepartment;
const language=typeof module==='object'?require('./smart-language.js'):root.DQLanguage;
const norm=engine.norm,copy=v=>JSON.parse(JSON.stringify(v));
const canonicalSubject=s=>norm(s).replace(/\s+(الكريم|الشريف|النبوية)$/,'').replace(/^ال/,'');
const departmentKey=s=>Department.departmentKey(s);
const quotaWords={'صفر':0,'واحد':1,'واحدة':1,'اثنين':2,'اثنتين':2,'اثنان':2,'اثنتان':2,'ثلاث':3,'ثلاثة':3,'اربع':4,'اربعة':4,'خمس':5,'خمسة':5,'ست':6,'ستة':6,'سبع':7,'سبعة':7,'ثمان':8,'ثمانية':8,'تسع':9,'تسعة':9,'عشر':10,'عشرة':10};
const clean=s=>String(s??'').trim().replace(/^[«"“]|[»"”]$/g,'').trim();
function plan(input){
 let bulk=null;try{bulk=Department.bulkRequest(input.commands,input.rows,input.admins||[]);}catch(e){return {ok:false,errors:[e.message]};}if(bulk)input={...input,commands:bulk.commands};
 const rows=copy(input.rows),sourceIndexes=input.rows.map((_,i)=>i),admins=copy(input.admins||[]),adminSourceIndexes=(input.admins||[]).map((_,i)=>i),subjects=copy(input.subjects||[]),classes=copy(input.classes||[]),errors=[],notes=[],rules={lessons:[],blocks:[],limits:[],flexLessons:[]},redistributeTeachers=[],demands=copy(input.demands||[]),preferences=new Map();let bulkRequested=false;
 const eligible=i=>!(input.excludedTeachers||[]).includes(sourceIndexes[i]);
 let selected=null;const changes=[];let conversation=input.conversation?copy(input.conversation):null,clarification=null,reviewRequired=!!bulk,revealClass=null;
 if(bulk)notes.push(bulk.summary);
 const remembered=input.savedRules||{};rules.contiguousTeachers=[];
 function rememberedIndex(rule){const list=rows.map((r,i)=>({r,i})).filter(x=>rule.staffId?String(x.r.staffId||x.r.id)===String(rule.staffId):language.norm(x.r.name)===language.norm(rule.name));return list.length===1?list[0].i:null;}
 for(const item of remembered.blocks||[]){const i=rememberedIndex(item);if(i!==null)rules.blocks.push({teacher:i,days:copy(item.days),periods:copy(item.periods)});}
 for(const item of remembered.limits||[]){const i=rememberedIndex(item);if(i!==null)rules.limits.push({teacher:i,max:item.max});}
 for(const item of remembered.contiguous||[]){const i=rememberedIndex(item);if(i!==null)rules.contiguousTeachers.push(i);}

 const nameOf=v=>typeof v==='string'?v:v.name;
 const lookup=(list,name,label)=>{const ids=list.map((v,i)=>(label==='المادة'?canonicalSubject(nameOf(v))===canonicalSubject(clean(name)):(label==='الفصل'?norm(nameOf(v)).replace(/\s/g,''):norm(nameOf(v)))===(label==='الفصل'?norm(clean(name).replace(/^(?:الفصل|فصل|الصف|صف)\s+/,'' )).replace(/\s/g,''):norm(clean(name))))?i:-1).filter(i=>i>=0);if(ids.length!==1)throw Error(label+' غير موجود أو مكرر: '+name);return ids[0]};
 const person=(list,name,label)=>{const key=language.norm(clean(name).replace(/^(?:المعلمة|معلمة|الإدارية|إدارية|الادارية|ادارية)\s+/,''));if(key.length<2)throw Error('اكتبي اسم '+label+' بوضوح.');const exact=list.map((r,i)=>language.norm(nameOf(r))===key?i:-1).filter(i=>i>=0);if(exact.length===1)return exact[0];const words=key.split(' '),matches=(exact.length?exact:list.map((r,i)=>words.every(w=>language.norm(nameOf(r)).split(' ').includes(w))?i:-1).filter(i=>i>=0));if(matches.length===1)return matches[0];if(matches.length>1)throw Error('أي '+label+' تقصدين؟ '+matches.map(i=>nameOf(list[i])).join('، ')+'. اكتبي اسمًا يميزها.');throw Error('لا توجد '+label+' بهذا الاسم: '+name)};
 const teacher=name=>person(rows,name,'معلمة');
 function removeTeacher(index){
  if(rules.lessons.some(l=>l.teacher===index)||rules.flexLessons.some(l=>l.teachers.includes(index)))throw Error('حُددت حصص للمعلمة نفسها في هذا الطلب. احذفي أمر التوزيع لها أو أمر حذفها.');
  const remap=i=>i>index?i-1:i,removed=rows[index];
  for(const k of ['lessons','blocks','limits']){rules[k]=rules[k].filter(l=>l.teacher!==index);rules[k].forEach(l=>l.teacher=remap(l.teacher))}
  rules.flexLessons.forEach(l=>l.teachers=l.teachers.filter(i=>i!==index).map(remap));
  if(selected)selected=selected.filter(i=>i!==index).map(remap);
  for(const [key,i]of preferences){if(i===index)preferences.delete(key);else preferences.set(key,remap(i))}
  const retained=redistributeTeachers.filter(i=>i!==index).map(remap);redistributeTeachers.splice(0,redistributeTeachers.length,...retained);
  rules.contiguousTeachers=rules.contiguousTeachers.filter(i=>i!==index).map(remap);if(conversation?.name===removed.name)conversation=null;rows.splice(index,1);sourceIndexes.splice(index,1);changes.push('حذف المعلمة '+removed.name+' وصفها من الجدول ('+removed.slots.filter(Boolean).length+' حصة)');
 }
 const num=v=>{if(!norm(v).trim())throw Error('العدد مطلوب');const n=Number(norm(v));if(!Number.isInteger(n)||n<0||n>20)throw Error('العدد يجب أن يكون من صفر إلى ٢٠');return n};
 const quotaNumber=v=>{const raw=norm(v).trim();if(raw==='حصة')return 1;if(raw==='حصتين')return 2;const text=raw.replace(/(?:\s+(?:في الاسبوع|اسبوعيا))$/,'').replace(/^حصة(?:\s+|$)/,'').replace(/\s+حصص$/,'').trim();if(!text)throw Error('النصاب الأسبوعي مطلوب');return num(Object.hasOwn(quotaWords,text)?quotaWords[text]:text)};
 const departmentTeachers=name=>{const key=departmentKey(clean(name));if(!key)throw Error('اسم القسم مطلوب');const found=rows.map((r,i)=>departmentKey(r.dept)===key?i:-1).filter(i=>i>=0);if(!found.length)throw Error('لا توجد معلمات في القسم: '+name);return found};
 const specialty=(r,s)=>Department.teacherCanTeach(r,s);
 const choose=selector=>{selector=clean(selector);if(/^(الجميع|جميع المعلمات|بقية المعلمات)$/.test(selector))return rows.map((_,i)=>i);if(selector.startsWith('قسم ')){return departmentTeachers(selector.slice(4))}return selector.split(/[،,]/).map(x=>teacher(x.replace(/^المعلمة\s+/,'')))};
 const add=(list,value,label)=>{value=clean(value);if(label==='فصل'&&/(?:للمعلم[ةه]|الحص[ةه]\s|يوم\s+(?:الأحد|الاحد|الاثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس))/.test(value))throw Error('هذا طلب إسناد حصة، وليس اسم فصل فقط. اكتبي مثلًا: أضف فصل 5م2 للمعلمة سارة.');if(!value||value.length>160||/[|\r\n]/.test(value))throw Error(label+' غير صالح');if(list.some(v=>label==='مادة'?canonicalSubject(nameOf(v))===canonicalSubject(value):norm(nameOf(v))===norm(value)))throw Error(label+' موجود بالفعل: '+value);list.push(value);changes.push('إضافة '+label+': '+value)};
 for(const [lineIndex,raw]of language.splitCommands(input.commands).entries()){
  let line=raw.trim();if(!line)continue;
  try{
   let p=line.split('|').map(clean),m;
   // A spaced dash is an easier alternative for structured commands. Existing pipe
   // commands win, so legacy lesson text, negative numbers and ISO dates stay intact.
   if(!line.includes('|')){
    const dash=line.split(/\s+[-–—]\s+/).map(clean);
    const operations=new Set(['اضف معلمة','اضافة معلمة','اضف مادة','اضافة مادة','اضف فصل','اضافة فصل','نصاب','نصاب القسم','نصاب قسم','تخصص','احتياج','اختيار','توزيع تلقائي','اعادة توزيع','تعديل حصة','حذف حصة','تثبيت موجود','الغاء تثبيت','وزع','منع','حد يومي','تثبيت']);
    if(dash.length>1&&operations.has(norm(dash[0])))p=dash;
    else if((m=line.match(/^((?:أضف|اضف|إضافة|اضافة)\s+معلمة)\s*[-–—]\s*([^-–—\r\n]+?)\s*[-–—]\s*([^-–—\r\n]+?)\s*[-–—]\s*([٠-٩۰-۹0-9]+)\s*$/)))p=[m[1],m[2],m[3],m[4]].map(clean);
   }
   if(!line.includes('|'))line=line.replace(/^قسم\s+(.+?)\s+نصابه\s+/, 'نصاب قسم $1 ');
   if(!line.includes('|')&&/^وزع حصص /.test(line)&&line.includes('حسب تخصصاتهن')){
    if(input.allowScope&&!input.allowScope('schedule'))throw Error('لا تتوفر صلاحية توزيع الحصص.');
    const clauses=line.replace(/[.。]$/,'').split(/[،,]/).map(x=>x.trim().replace(/^و(?=ال|وزع)/,''));
    for(const clause of clauses){let a;if((a=clause.match(/^(?:وزع حصص )?(.+?) على المعلمة (.+)$/))){lookup(subjects,a[1],'المادة');preferences.set(canonicalSubject(a[1]),teacher(a[2]));}else if(clause==='وزع بقية المعلمات حسب تخصصاتهن وأنصبتهن')bulkRequested=true;else if(clause!=='مع عدم تغيير الحصص المثبتة ومنع التعارض')throw Error('جزء من الأمر غير مفهوم: '+clause)}
    if(!bulkRequested)throw Error('حددي طلب توزيع بقية المعلمات');continue;
   }

   if(p.length===1){
    if((m=line.match(/^أض[ففْ]\s+معلمة\s+«([^»]+)»\s+تخصصها\s+«([^»]+)»\s+ونصابها\s+([٠-٩۰-۹0-9]+)$/)))p=['إضافة معلمة',m[1],m[2],m[3]];
    else if((m=line.match(/^أضف\s+(مادة|فصل)\s+«([^»]+)»$/)))p=['إضافة '+m[1],m[2]];
    else if((m=norm(line).match(/^(?:حدد\s+)?نصاب\s+قسم\s+(.+?)\s+(?:نصابه\s+)?(?:(?:هو|يكون)\s+)?([0-9]+(?:\s+حصص)?|حصة(?:\s+واحدة)?|حصتين|(?:صفر|واحد|واحدة|اثنين|اثنتين|اثنان|اثنتان|ثلاث|ثلاثة|اربع|اربعة|خمس|خمسة|ست|ستة|سبع|سبعة|ثمان|ثمانية|تسع|تسعة|عشر|عشرة)(?:\s+حصص)?)(?:\s+(?:في الاسبوع|اسبوعيا))?$/)))p=['نصاب القسم',m[1],m[2]==='حصة'?'1':m[2]==='حصتين'?'2':m[2]];
    else if((m=line.match(/^نصاب\s+المعلمة\s+«([^»]+)»\s+([٠-٩۰-۹0-9]+)$/)))p=['نصاب',m[1],m[2]];
    else if((m=line.match(/^عدل حصة المعلمة «([^»]+)» يوم (.+?) الحصة (.+?) إلى «([^»]+)» للفصل «([^»]+)»$/)))p=['تعديل حصة',m[1],m[2],m[3],m[4],m[5]];
    else if((m=line.match(/^اختر\s+(.+)$/)))p=['اختيار',m[1]];
    else if((m=line.match(/^وزع\s+«([^»]+)»\s+على\s+«([^»]+)»\s+بعدد\s+([٠-٩۰-۹0-9]+)\s+حسب\s+التخصص\s+والنصاب$/)))p=['توزيع تلقائي',m[1],m[2],m[3]];
    else if((m=line.match(/^وزع حصص\s+(.+?)\s+على المعلمة\s+(.+?)\s+للفصل\s+«([^»]+)»\s+بعدد\s+([٠-٩۰-۹0-9]+)$/)))p=['وزع',m[2],m[1],m[3],m[4]];
    else if((m=line.match(/^أعد توزيع حصص المعلمة\s+«([^»]+)»\s+(?:لغيابها|لانتقالها)$/)))p=['إعادة توزيع',m[1]];
   }
   if(conversation){const list=conversation.kind==='teachers'?rows:admins;const found=list.filter(r=>conversation.staffId?String(r.staffId||r.id)===String(conversation.staffId):language.norm(nameOf(r))===language.norm(conversation.name));conversation=found.length===1?{...conversation,name:nameOf(found[0])}:null;}
   const friendly=language.parse(line,{rows,subjects,classes,admins,conversation});if(friendly)p=friendly;
   p[0]=language.canonical(p[0]);
   let op=norm(p[0]).replace(/^اضف (معلمة|مادة|فصل)$/,'اضافة $1');
   if(input.allowScope){
    if(op==='حذف موظفة'){if(input.allowScope('admins')&&!input.allowScope('teachers'))op='حذف ادارية';else if(input.allowScope('teachers')&&!input.allowScope('admins'))op='حذف معلمة';}
    const scopes={'اسناد فصل':['schedule'],'تتابع القسم':['schedule'],'إلغاء قواعد':['schedule'],'الغاء قواعد':['schedule'],'اضافة معلمات':['teachers'],'اضافة معلمة':['teachers'],'حذف معلمة':['teachers'],'حذف موظفة':['teachers','admins'],'اضافة ادارية':['admins'],'حذف ادارية':['admins'],'اضافة مادة':['subjects'],'اضافة فصل':['daily'],'نصاب':['teachers'],'نصاب القسم':['teachers'],'نصاب قسم':['teachers'],'تخصص':['teachers'],'تثبيت معلمة':['schedule','teachers'],'تثبيت موجود':['schedule','teachers'],'الغاء تثبيت':['schedule','teachers'],'اختيار':['schedule'],'احتياج':['schedule'],'توزيع الاحتياج':['schedule'],'توزيع تلقائي':['schedule'],'وزع':['schedule'],'تثبيت':['schedule'],'منع':['schedule'],'حد يومي':['schedule'],'اعادة توزيع':['schedule'],'تعديل حصة':['schedule'],'حذف حصة':['schedule'],'نص حصة':['schedule'],'تفريغ الجدول':['schedule']};
    if((scopes[op]||(/^المعلمة\s/.test(p[0])?['schedule']:[])).some(scope=>!input.allowScope(scope)))throw Error('لا تتوفر صلاحية تنفيذ هذا الجزء من الطلب.');
   }
   if(op==='اسناد فصل'&&p.length===7){
    reviewRequired=true;
    const ask=(field,message)=>{clarification={lineIndex,intent:p.slice(),field,message};throw Error(message);};
    let index;try{index=teacher(p[2]);}catch(e){ask('teacher',e.message);}
    const r=rows[index];p[2]=r.name;conversation={kind:'teachers',name:r.name,staffId:r.staffId||r.id};
    const compact=norm(p[1]).replace(/\s/g,'');let className=/^\d+[مت]\d*$/.test(compact)?compact:clean(p[1]);p[1]=className;
    if(!className||className.length>160||/[|\r\n]/.test(className))throw Error('اسم الفصل غير صالح.');
    if(!p[3]){const specialties=(Array.isArray(r.specialties)&&r.specialties.length?r.specialties:[r.dept||'']).map(canonicalSubject),matches=subjects.filter(s=>specialties.includes(canonicalSubject(nameOf(s))));if(matches.length===1)p[3]=nameOf(matches[0]);else ask('subject','ما المادة التي تدرّسها '+r.name+' لهذا الفصل؟ اكتبي المادة، ويمكنك معها عدد الحصص.');}
    let subject;try{subject=nameOf(subjects[lookup(subjects,p[3],'المادة')]);}catch(e){ask('subject',e.message+' — اكتبي اسم مادة مسجلة.');}p[3]=subject;
    if(p[5]&&!p[6])ask('period','حددتِ يوم '+p[5]+'. أي حصة تريدين لـ'+r.name+'؟');
    if(p[6]&&!p[5])ask('day','حددتِ الحصة '+p[6]+'. في أي يوم تريدينها؟');
    let fixed;
    if(p[5]&&p[6]){const test=engine.parse('تثبيت | '+r.name+' | '+subject+' | '+className+' | '+p[5]+' | '+p[6],rows);if(test.errors.length)throw Error(test.errors.join('\n'));fixed=test.rules.lessons[0].fixed;}
    const labels=classes.some(c=>norm(c).replace(/\s/g,'')===norm(className).replace(/\s/g,''))?classes:[...classes,className];
    const matches=text=>input.matchesLesson?input.matchesLesson(text,subject,className,labels):norm(text)===norm((input.formatLesson?input.formatLesson(subject,className,labels):subject+' — '+className));
    const existing=r.slots.filter(matches).length;let count=p[4]?num(p[4]):undefined;
    if(count===undefined&&fixed===undefined&&input.curriculumCount){const weekly=input.curriculumCount(className,subject);if(Number.isInteger(weekly)){const used=rows.reduce((n,t)=>n+t.slots.filter(matches).length,0);if(used>weekly)throw Error('الموجود يتجاوز نصاب المادة لهذا الفصل؛ راجعي الحصص.');count=weekly-used+existing;notes.push('استُخدم نصاب المادة لهذا الفصل من جدول المواد والمراحل.');}}
    if(count===undefined&&fixed!==undefined)count=1;
    if(count===undefined){const demand=demands.find(d=>canonicalSubject(d.subject)===canonicalSubject(subject)&&norm(d.className).replace(/\s/g,'')===norm(className).replace(/\s/g,''));if(demand){const allocated=rows.reduce((n,t)=>n+t.slots.filter(matches).length,0);count=Math.max(0,num(demand.count)-allocated)+existing;notes.push('استُخدم احتياج المادة والفصل المسجل مسبقًا.');}
     else if(existing)ask('count',r.name+' لديها '+existing+' حصة من '+subject+' لهذا الفصل بالفعل. ما الإجمالي المطلوب؟ لن أكرر الحصص الموجودة.');
     else {const used=r.slots.reduce((n,t)=>n+(t?(input.lessonWeight?input.lessonWeight(t):1):0),0);if(Number.isInteger(r.weeklyQuota)&&r.weeklyQuota-used===1){count=1;notes.push('لدى '+r.name+' حصة واحدة متبقية من نصابها المسجل؛ اقتُرحت لهذا الفصل للمراجعة.');}else ask('count','كم حصة من '+subject+' تريدين لـ'+r.name+' في الفصل '+className+'؟ اكتبي العدد فقط، أو حددي يومًا وحصة.');}}
    if(!count||count<1)ask('count','لا يوجد احتياج ناقص محدد لهذا الفصل. اكتبي إجمالي الحصص الذي تريدينه، أو اكتبي طلبًا جديدًا.');
    if(fixed!==undefined&&count!==1)ask('count','الموعد المحدد يمثل حصة واحدة. اكتبي ١ لهذا الموعد، أو اكتبي طلب توزيع جديد دون موعد لعدة حصص.');p[4]=String(count);
    const key=norm(className).replace(/\s/g,''),present=classes.find(c=>norm(c).replace(/\s/g,'')===key);
    if(!present){
     if(input.allowScope&&!input.allowScope('daily'))throw Error('يلزم تصريح الفصول / الجدول اليومي لإنشاء الفصل، مع تصريح الجدول لتوزيع الحصة.');
     const malformed=classes.map((label,i)=>{try{const intent=language.parse('أضف فصل '+label,{rows,subjects,classes,admins});if(intent&&norm(intent[0])==='اسناد فصل'&&norm(intent[1]).replace(/\s/g,'')===key&&teacher(intent[2])===index)return {label,i,linked:input.rows.some(t=>t.slots.some(text=>norm(text).includes(norm(label))))};}catch{}return null;}).filter(Boolean);
     if(malformed.length>1)throw Error('يوجد أكثر من اسم فصل يحمل هذا الرمز واسم المعلمة. راجعي أسماء الفصول المتشابهة قبل الإسناد.');
     if(malformed.some(c=>c.linked))throw Error('اسم الفصل السابق يتضمن اسم المعلمة وله حصص مرتبطة. صححي اسمه من تعديل الفصل أولًا؛ لم تُحذف أو تُنقل أي حصة.');
     if(malformed.length===1){const old=malformed[0];classes[old.i]=className;demands.forEach(d=>{if(norm(d.className)===norm(old.label))d.className=className;});changes.push('تصحيح اسم الفصل من «'+old.label+'» إلى «'+className+'» وفصل اسم المعلمة عن اسم الفصل.');}
     else add(classes,className,'فصل');
    }else className=present;
    revealClass=className;
    if(fixed!==undefined){if(matches(r.slots[fixed]))notes.push('الحصة موجودة بالفعل في الموعد المحدد؛ لم أكررها.');else rules.lessons.push({teacher:index,subject,className,count:1,fixed});}
    else if(count>existing)rules.lessons.push({teacher:index,subject,className,count:count-existing});
    else if(count<existing)throw Error('الموجود لدى المعلمة '+existing+' حصة، وهو أكثر من الإجمالي المطلوب. لم أحذف أي حصة؛ استخدمي طلب تعديل أو حذف واضحًا.');
    else notes.push('إجمالي حصص المعلمة لهذا الفصل يحقق الطلب بالفعل؛ لا توجد إضافة مكررة.');
    if(rules.lessons.some(l=>l.teacher===index&&norm(l.className)===norm(className)))changes.push('إسناد '+subject+' للفصل '+className+' إلى '+r.name+(fixed!==undefined?' — '+p[5]+'، الحصة '+p[6]:' — الإجمالي المطلوب '+count+' حصة.'));
   }else if(op==='تتابع القسم'&&p.length===2){const indices=departmentTeachers(p[1]);rules.contiguousTeachers=[...new Set(rules.contiguousTeachers.concat(indices))];changes.push('تتابع حصص كل معلمة في قسم '+p[1]+' داخل اليوم نفسه.');
   }else if(op==='الغاء قواعد'&&p.length===2){const index=teacher(p[1]);rules.blocks=rules.blocks.filter(r=>r.teacher!==index);rules.limits=rules.limits.filter(r=>r.teacher!==index);rules.contiguousTeachers=rules.contiguousTeachers.filter(i=>i!==index);changes.push('إلغاء قواعد المنع والحد والتتابع للمعلمة '+rows[index].name);
   }else if(op==='تفريغ الجدول'&&p.length===1){
    if(rows.some(r=>(r.fixedSlots||[]).some(pin=>r.slots[pin.slot]===pin.text)))throw Error('الجدول يتضمن حصصًا مثبتة؛ ألغِ تثبيتها صراحةً قبل التفريغ');
    rows.forEach(r=>{r.slots=Array(20).fill('')});changes.push('تفريغ حصص الجدول مع الاحتفاظ بجميع المعلمات وبياناتهن');
   }else if(op==='نص حصة'&&p.length===5){
    const parsed=engine.parse('تثبيت | '+p[1]+' | مادة | فصل | '+p[2]+' | '+p[3],rows);if(parsed.errors.length)throw Error(parsed.errors.join('\n'));const i=teacher(p[1]),slot=parsed.rules.lessons[0].fixed,r=rows[i],text=p[4].replace(/\\n/g,'\n');
    if(text.length>500)throw Error('نص الحصة أطول من الحد المدعوم');if((r.fixedSlots||[]).some(pin=>pin.slot===slot&&pin.text===r.slots[slot]))throw Error('الحصة مثبتة؛ ألغِ تثبيتها صراحةً قبل تعديلها');
    r.slots[slot]=text;changes.push('وضع نص الحصة للمعلمة '+r.name+' — '+p[2]+' '+p[3]+': '+text);
   }else if(op==='حذف موظفة'&&p.length===2){
    const key=language.norm(p[1]),words=key.split(' '),matching=list=>list.map((r,i)=>words.every(w=>language.norm(nameOf(r)).split(' ').includes(w))?i:-1).filter(i=>i>=0),teachers=matching(rows),staff=matching(admins);
    if(key.length<2||teachers.length+staff.length!==1)throw Error(teachers.length+staff.length?'الاسم يحتمل أكثر من موظفة. هل تقصدين معلمة أم إدارية؟ اكتبي اسمًا يميزها.':'لا توجد معلمة أو إدارية بهذا الاسم: '+p[1]);
    if(teachers.length)removeTeacher(teachers[0]);else{const i=staff[0];changes.push('حذف الإدارية '+nameOf(admins[i]));admins.splice(i,1);adminSourceIndexes.splice(i,1);}
   }else if(op==='حذف معلمة'&&p.length===2){removeTeacher(teacher(p[1]));
   }else if(op==='اضافة ادارية'&&[2,3].includes(p.length)){const name=clean(p[1]).replace(/^(?:باسم|اسمه|اسمها|يسمى|تسمى|اسم|الإدارية|الادارية|إدارية|ادارية|الموظفة|موظفة)\s+/,'');if(!name||name.length>160||/[0-9٠-٩]|(?:^|\s)(?:احذف|أضف|اضف|ولا|ثم|وزع)(?:\s|$)/.test(name))throw Error('ما اسم الإدارية؟ اكتبي الاسم دون تعليمات أو أرقام إضافية.');if(admins.some(a=>language.norm(nameOf(a))===language.norm(name)))throw Error('اسم الإدارية موجود بالفعل: '+name);admins.push({name,dept:p[2]||'',phone:''});adminSourceIndexes.push(null);conversation={kind:'admins',name};changes.push('إضافة إدارية: '+name);
   }else if(op==='هاتف'&&p.length===3){
    const digits=String(p[2]).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/\D/g,'');
    if(!/^(?:00965|965)?[569][0-9]{7}$/.test(digits))throw Error('رقم الهاتف غير صحيح؛ اكتبي ثمانية أرقام تبدأ بـ ٥ أو ٦ أو ٩.');
    const normalized='00965'+digits.slice(-8);let target=null,isTeacher=true;p[1]=clean(p[1].replace(/\s+(?:إلى|الى|على|هو|هي)\s*$/,''));
    const key=language.norm(p[1]);const matches=[...rows.map((r,i)=>({r,kind:'teachers'})),...admins.map(r=>({r,kind:'admins'}))].filter(x=>language.norm(nameOf(x.r))===key);const candidates=matches.length?matches:[...rows.map(r=>({r,kind:'teachers'})),...admins.map(r=>({r,kind:'admins'}))].filter(x=>key.split(' ').every(w=>language.norm(nameOf(x.r)).split(' ').includes(w)));
    if(candidates.length!==1)throw Error(candidates.length?'الاسم يحتمل أكثر من موظفة؛ اكتبي الاسم الكامل الذي يميزها.':'لا توجد معلمة أو إدارية بهذا الاسم: '+p[1]);
    if(input.allowScope&&!input.allowScope(candidates[0].kind))throw Error('لا تتوفر صلاحية تعديل رقم هذه الموظفة.');target=candidates[0].r;isTeacher=candidates[0].kind==='teachers';
    const before=String(target.phone||'');
    if(before===normalized)notes.push('رقم '+nameOf(target)+' مسجل بهذه القيمة بالفعل؛ لم يتغير شيء.');
    target.phone=normalized;
    changes.push((before?'تعديل':'كتابة')+' رقم هاتف '+(isTeacher?'المعلمة ':'الإدارية ')+nameOf(target)+': '+normalized);
   }else if(op==='اضافة معلمات'&&p.length>=2){
    for(const raw of p.slice(1)){
     const name=clean(raw).replace(/^(?:باسم|اسمه|اسمها|يسمى|تسمى|اسم|المعلمة|معلمة)\s+/,'');
     if(!name||name.length>160||/[|\r\n]/.test(name))throw Error('اسم غير صالح في القائمة: '+raw);
     if(rows.some(r=>language.norm(r.name)===language.norm(name))){notes.push('الاسم موجود مسبقًا ولم يتكرر: '+name);continue}
     rows.push({n:rows.length+1,name,dept:'',connection:'',phone:'',total:'0',slots:Array(20).fill('')});sourceIndexes.push(null);changes.push('إضافة معلمة: '+name);
    }
    if(p.length>2)conversation={kind:'teachers',name:rows[rows.length-1].name};
   }else if(op==='حذف ادارية'&&p.length===2){const i=person(admins,p[1],'إدارية');changes.push('حذف الإدارية '+nameOf(admins[i]));admins.splice(i,1);adminSourceIndexes.splice(i,1);
   }else if(op==='تثبيت معلمة'&&p.length===2){const r=rows[teacher(p[1])];r.fixedSlots=r.slots.flatMap((text,slot)=>text?[{slot,text}]:[]);changes.push('تثبيت جميع حصص '+r.name);
   }else if(op==='اضافة معلمة'&&[2,3,4].includes(p.length)){
    const name=clean(p[1]).replace(/^(?:باسم|اسمه|اسمها|يسمى|تسمى|اسم|المعلمة|معلمة|الموظفة|موظفة)\s+/,'');if(!name||name.length>160||(/[|\r\n0-9٠-٩]/.test(name)||/(?:^|\s)(?:ثم|ولا|أضف|اضف|احذف|وزع|نصاب|قسم|تخصص|حصص|يوم)(?:\s|$)/.test(name)))throw Error('ما اسم المعلمة؟ اكتبي الاسم فقط دون تعليمات أخرى.');if(rows.some(r=>language.norm(r.name)===language.norm(name)))throw Error('اسم المعلمة موجود بالفعل: '+name);
    rows.push({n:rows.length+1,name,dept:p[2]||'',...(p.length===4?{weeklyQuota:num(p[3])}:{}),connection:'',phone:'',total:'0',slots:Array(20).fill('')});sourceIndexes.push(null);conversation={kind:'teachers',name};changes.push('إضافة معلمة: '+name);if(!p[2]||p.length<4)notes.push('أضيفت '+name+'. حددي القسم والنصاب عند الرغبة بتوزيع حصصها؛ لم نخمنهما.');
   }else if(op==='اضافة مادة'&&p.length===2)add(subjects,p[1],'مادة');
   else if(op==='اضافة فصل'&&p.length===2)add(classes,p[1],'فصل');
   else if((op==='نصاب القسم'||op==='نصاب قسم')&&p.length===3){const indices=departmentTeachers(p[1]),count=quotaNumber(p[2]);for(const i of indices){const previous=rows[i].weeklyQuota;rows[i].weeklyQuota=count;changes.push('نصاب '+rows[i].name+' — قسم '+p[1]+': '+(Number.isInteger(previous)?previous:'غير محدد')+' ← '+count+' أسبوعيًا')}notes.push('طُبق النصاب على '+indices.length+' معلمة في القسم الحالي؛ النصاب الفردي اللاحق في الأوامر يستثني المعلمة.')}
   else if(op==='نصاب'&&p.length===3){const index=teacher(p[1]);rows[index].weeklyQuota=num(p[2]);conversation={kind:'teachers',name:rows[index].name,staffId:rows[index].staffId||rows[index].id};changes.push('نصاب '+p[1]+': '+p[2])}
   else if(op==='تخصص'&&p.length===3){rows[teacher(p[1])].specialties=p[2].split(/[،,]/).map(clean).filter(Boolean);changes.push('تخصص '+p[1]+': '+p[2])}
   else if(op==='احتياج'&&p.length===4){p[1]=nameOf(subjects[lookup(subjects,p[1],'المادة')]);p[2]=nameOf(classes[lookup(classes,p[2],'الفصل')]);const count=num(p[3]);if(count<1)throw Error('الاحتياج أكبر من صفر');const previous=demands.find(d=>norm(d.subject)===norm(p[1])&&norm(d.className)===norm(p[2]));if(previous)previous.count=count;else demands.push({subject:p[1],className:p[2],count});changes.push('احتياج '+p[1]+' — '+p[2]+': '+count)}
   else if(op==='توزيع الاحتياج'&&p.length===1)bulkRequested=true;
   else if(op==='اختيار'&&p.length===2)selected=choose(p[1]);
   else if(op==='توزيع تلقائي'&&p.length===4){
    p[1]=nameOf(subjects[lookup(subjects,p[1],'المادة')]);p[2]=nameOf(classes[lookup(classes,p[2],'الفصل')]);const count=num(p[3]);if(!count)throw Error('عدد الحصص المطلوبة أكبر من صفر');
    const candidates=(selected||rows.map((_,i)=>i)).filter(i=>eligible(i)&&specialty(rows[i],p[1])&&!redistributeTeachers.includes(i));
    if(!candidates.length)throw Error('لا توجد معلمة مختارة بتخصص '+p[1]);
    const missing=candidates.filter(i=>!Number.isInteger(rows[i].weeklyQuota));if(missing.length&&!input.curriculumMode)throw Error('حددي النصاب الأسبوعي قبل التوزيع التلقائي: '+missing.map(i=>rows[i].name).join('، '));
    rules.flexLessons.push({teachers:candidates,subject:p[1],className:p[2],count});
   }else if(op==='اعادة توزيع'&&p.length===2){const i=teacher(p[1]);if(!redistributeTeachers.includes(i))redistributeTeachers.push(i);changes.push('إعادة توزيع حصص '+p[1]+' مع إبقاء بقية الحصص في أماكنها')}
   else if((op==='تعديل حصة'&&p.length===6)||(op==='حذف حصة'&&p.length===4)){
    const parsed=engine.parse('تثبيت | '+p[1]+' | مادة | فصل | '+p[2]+' | '+p[3],rows);if(parsed.errors.length)throw Error(parsed.errors.join('\n'));const i=teacher(p[1]),slot=parsed.rules.lessons[0].fixed,r=rows[i];
    if((r.fixedSlots||[]).some(pin=>pin.slot===slot&&pin.text===r.slots[slot]))throw Error('الحصة مثبتة؛ ألغِ تثبيتها صراحةً قبل تعديلها');
    if(op==='تعديل حصة'){p[4]=nameOf(subjects[lookup(subjects,p[4],'المادة')]);p[5]=nameOf(classes[lookup(classes,p[5],'الفصل')])}
    const after=op==='حذف حصة'?'':input.formatLesson?input.formatLesson(p[4],p[5],classes):p[4]+' — '+p[5];changes.push(p[0]+': '+p[1]+' '+p[2]+' '+p[3]+' من «'+(r.slots[slot]||'فارغة')+'» إلى «'+(after||'فارغة')+'»');r.slots[slot]=after;
   }
   else if((op==='تثبيت موجود'||op==='الغاء تثبيت')&&p.length===4){
    const parsed=engine.parse('تثبيت | '+p[1]+' | مادة | فصل | '+p[2]+' | '+p[3],rows);if(parsed.errors.length)throw Error(parsed.errors.join('\n'));const i=teacher(p[1]),slot=parsed.rules.lessons[0].fixed,r=rows[i];if(!r.slots[slot])throw Error('الحصة المحددة فارغة');r.fixedSlots=(r.fixedSlots||[]).filter(x=>x.slot!==slot);if(op==='تثبيت موجود')r.fixedSlots.push({slot,text:r.slots[slot]});changes.push(p[0]+': '+p[1]+' '+p[2]+' '+p[3]);
   }else{
    const parsed=engine.parse(p.map((value,index)=>index===1&&['وزع','منع','حد يومي','تثبيت'].includes(norm(p[0]))?rows[teacher(value)].name:value).join(' | '),rows);if(parsed.errors.length)throw Error(parsed.errors.map(e=>e.replace(/^السطر 1: /,'').replace(/صيغة غير مفهومة[^\n]*/,'لم أفهم هذا الجزء. اكتبي مثلًا: أضف معلمة سارة، أو أضف فصل 5م1، أو احذف المعلمة سارة.')).join('\n'));
    for(const l of parsed.rules.lessons){l.subject=nameOf(subjects[lookup(subjects,l.subject,'المادة')]);l.className=nameOf(classes[lookup(classes,l.className,'الفصل')])}
    for(const key of ['lessons','blocks','limits'])rules[key].push(...parsed.rules[key]);if(parsed.rules.blocks.length||parsed.rules.limits.length)changes.push('حفظ قاعدة التوزيع: '+raw);
    if(parsed.rules.lessons.length){const t=rows[parsed.rules.lessons[0].teacher];conversation={kind:'teachers',name:t.name,staffId:t.staffId||t.id};}
   }
  }catch(e){errors.push('السطر '+(lineIndex+1)+': '+e.message)}
 }
 if(bulkRequested){
  if(!demands.length)errors.push('حددي احتياج كل مادة وفصل وعدد حصصها أولًا؛ لا يمكن استنتاج أعداد الحصص من أسماء المعلمات. استخدمي: احتياج | المادة | الفصل | العدد');
  for(const demand of demands){try{
   lookup(subjects,demand.subject,'المادة');lookup(classes,demand.className,'الفصل');const required=num(demand.count);if(!required)throw Error('الاحتياج أكبر من صفر');
   const matches=text=>input.matchesLesson?input.matchesLesson(text,demand.subject,demand.className,classes):norm(text)===norm(demand.subject+' — '+demand.className);
   const existing=rows.reduce((n,r)=>n+r.slots.filter(matches).length,0);
   if(existing>required)throw Error('الحصص الحالية تتجاوز الاحتياج المحدد: '+demand.subject+' — '+demand.className+'؛ راجعيها يدويًا قبل التوزيع');
   const explicit=rules.lessons.concat(rules.flexLessons).filter(l=>norm(l.subject)===norm(demand.subject)&&norm(l.className)===norm(demand.className)).reduce((n,l)=>n+l.count,0);
   if(existing+explicit>required)throw Error('طلبات الإضافة تتجاوز الاحتياج: '+demand.subject+' — '+demand.className);
   const count=required-existing-explicit;if(!count)continue;
   const assigned=preferences.get(canonicalSubject(demand.subject));
   const candidates=(selected||rows.map((_,i)=>i)).filter(i=>eligible(i)&&!redistributeTeachers.includes(i)&&(assigned===undefined?specialty(rows[i],demand.subject):i===assigned));
   if(!candidates.length)throw Error('لا توجد معلمة مختارة مناسبة لاحتياج '+demand.subject);
   if(candidates.some(i=>!Number.isInteger(rows[i].weeklyQuota)))throw Error('حددي النصاب الأسبوعي لمعلمـات '+demand.subject);
   rules.flexLessons.push({teachers:candidates,subject:demand.subject,className:demand.className,count});
  }catch(e){errors.push(e.message)}}
 }
 // Redistribution candidates are determined only after all commands (including additions and specialties).
 const transfers=[];
 for(const i of redistributeTeachers)for(let slot=0;slot<20;slot++){
  const text=rows[i].slots[slot];if(!text)continue;
  if(input.isLocked?.(text)||(rows[i].fixedSlots||[]).some(p=>p.slot===slot&&p.text===text)){errors.push('لا يمكن نقل حصة مثبتة أو حصة تناوب: '+rows[i].name);continue}
  const decoded=input.lessonInfo?.(text,classes),parts=decoded?[decoded.subject,decoded.className]:text.split(/\s+—\s+/);if(parts.length!==2){errors.push('حددي مادة وفصل الحصة قبل نقلها: '+text);continue}
  const candidates=(selected||rows.map((_,i)=>i)).filter(j=>eligible(j)&&!redistributeTeachers.includes(j)&&specialty(rows[j],parts[0]));
  if(!candidates.length){errors.push('نقص معلمات بتخصص '+parts[0]+' لاستقبال حصص '+rows[i].name);continue}
  if(candidates.some(j=>!Number.isInteger(rows[j].weeklyQuota))){errors.push('حددي نصاب المعلمات البديلات لتخصص '+parts[0]);continue}
  transfers.push({teachers:candidates,subject:parts[0],className:parts[1],count:1,fixed:slot});rows[i].slots[slot]='';
 }
 rules.flexLessons.push(...transfers);
 if(errors.length)return {ok:false,errors,...(errors.length===1&&clarification?{clarification}:{})};
 const identity=i=>({name:rows[i].name,...(rows[i].staffId||rows[i].id?{staffId:rows[i].staffId||rows[i].id}:{})});
 const savedRules={blocks:rules.blocks.map(({teacher,...r})=>({...r,...identity(teacher)})),limits:rules.limits.map(({teacher,...r})=>({...r,...identity(teacher)})),contiguous:rules.contiguousTeachers.map(identity)};
 return {ok:true,rows,sourceIndexes,admins,adminSourceIndexes,subjects,classes,demands,rules,changes,notes,savedRules,conversation,reviewRequired,revealClass};
}
const api={plan};if(typeof module==='object'&&module.exports)module.exports=api;else root.DQPlanner=api;
})(typeof window==='object'?window:globalThis);


