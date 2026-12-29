/* Reviewed form requests. No storage writes; base curriculum and base teacher quotas stay intact. */
(function(root){'use strict';
 const C=typeof module==='object'?require('./smart-curriculum.js'):root.DQCurriculum;
 const D=typeof module==='object'?require('./smart-department.js'):root.DQDepartment;
 const P=typeof module==='object'?require('./smart-planner.js'):root.DQPlanner;
 const copy=x=>JSON.parse(JSON.stringify(x)),EXTRA='smartExtraQuota20261229';
 const key=x=>C.norm(x).replace(/\s/g,'');
 function prepare(request,input,record){
  if(input.allowScope&&!input.allowScope('schedule'))throw Error('توزيع الحصص يحتاج صلاحية الجدول الدراسي.');
  const parsed=P.plan({...input,commands:''});if(!parsed.ok)throw Error(parsed.errors.join('\n'));
  const clean=(s,label)=>{s=String(s||'').trim();if(!s||s.length>100||/[<>|\r\n]/.test(s))throw Error('راجعي '+label+'.');return s;};
  const mode=request.mode==='extra'?'extra':'reference',type=request.type||'academic';if(!['academic','دورات','ختمات'].includes(type))throw Error('اختاري نوع التوزيع.');
  const identify=r=>String(r.staffId||r.id||r.name||'');
  const chosen=request.teacherKeys?request.teacherKeys.map(k=>{const matches=parsed.rows.map((r,i)=>identify(r)===String(k)?i:-1).filter(i=>i>=0);if(matches.length!==1)throw Error('تغيرت بيانات إحدى المعلمات؛ أعيدي اختيار الأسماء.');return matches[0];}):request.teachers||[];
  const indices=request.selection==='department'?parsed.rows.map((r,i)=>D.departmentKey(r.dept)===D.departmentKey(request.department)?i:-1).filter(i=>i>=0):[...new Set(chosen)];
  if(!indices.length||indices.some(i=>!Number.isInteger(i)||!parsed.rows[i]))throw Error('اختاري معلمة أو أكثر، أو القسم كاملًا.');
  let selected=[...new Set(request.classes||[])];if(!selected.length)throw Error('اختاري فصلًا أو أكثر.');if(selected.some(c=>!parsed.classes.some(x=>key(x)===key(c))))throw Error('أحد الفصول المختارة تغير؛ أعيدي الاختيار.');
  let subject=String(request.subject||'').trim(),nextRecord=copy(record),programChanged=false,notes=[];
  const amount=mode==='extra'?Number(C.norm(request.count)):null;
  if(mode==='extra'&&(!Number.isInteger(amount)||amount<1||amount>20))throw Error('حددي الزيادة لكل معلمة من ١ إلى ٢٠ حصة.');
  if(type!=='academic'){
   subject=clean(subject,'اسم الدورة أو الختمة');
   selected=selected.map(c=>{const binding=C.binding(record,c);if(binding&&!C.isSpecialTrack(binding.track))throw Error('اختاري شعبة الدورات أو الختمات، أو اسم برنامج مسجل.');if(binding&&binding.track!==type)throw Error('نوع البرنامج لا يطابق الشعبة المختارة.');return C.isCategory(c)?subject:c;});
   if(new Set(selected.map(key)).size!==selected.length)throw Error('اختاري مجموعة واحدة لكل برنامج، دون تكرار.');
   for(const name of selected){const old=nextRecord.programs.find(p=>key(p.name)===key(name));if(old&&(old.track!==type||key(old.subject)!==key(subject)))throw Error('هذا البرنامج مسجل بعنوان مختلف؛ اختاري اسمه أو استخدمي اسمًا جديدًا.');
    if(!old){if(mode==='reference')throw Error('هذا برنامج جديد؛ اختاري «إضافة فوق النصاب» وحددي عدد حصصه أول مرة.');nextRecord.programs.push({id:'quick-program:'+type+':'+encodeURIComponent(name),name,track:type,subject,count:1});programChanged=true;}
    if(!parsed.classes.some(c=>key(c)===key(name))){parsed.classes.push(name);parsed.changes.push('إضافة برنامج: '+name);}
   }
  }else if(subject){const matches=parsed.subjects.map(x=>typeof x==='string'?x:x.name).filter(x=>C.subjectKey(x)===C.subjectKey(subject));if(matches.length!==1)throw Error('اختاري المادة الدراسية من القائمة؛ للدورات والختمات اختاري نوع البرنامج واكتبي اسمه.');subject=matches[0];}
  const owns=(s,c)=>parsed.rows.map((r,i)=>r.slots.some(t=>input.matchesLesson?.(t,s,c,parsed.classes))?i:-1).filter(i=>i>=0);
  const candidates=(s,c)=>{const owners=owns(s,c);if(owners.length>1)throw Error('المادة موزعة بين أكثر من معلمة للفصل '+c+'؛ راجعيها قبل توزيعها تلقائيًا.');if(owners.length===1){if(!indices.includes(owners[0]))throw Error('المادة للفصل '+c+' لدى '+parsed.rows[owners[0]].name+'؛ اختاريها للحفاظ على المادة كاملة لدى معلمتها.');return owners;}
   return subject||type!=='academic'?indices:indices.filter(i=>D.teacherCanTeach(parsed.rows[i],s));};
  if(mode==='reference'){
   for(const c of selected){const requirements=C.requirements(nextRecord,c).filter(x=>subject?C.subjectKey(x.subject)===C.subjectKey(subject):indices.some(i=>D.teacherCanTeach(parsed.rows[i],x.subject)));
    if(!requirements.length)throw Error('لا توجد مادة مقررة للاختيار في الفصل '+c+' حسب مرجع المواد والمراحل.');
    for(const r of requirements){if(!parsed.subjects.some(s=>C.subjectKey(typeof s==='string'?s:s.name)===C.subjectKey(r.subject))){parsed.subjects.push(r.subject);parsed.changes.push('إضافة مادة مقررة: '+r.subject);}const teachers=candidates(r.subject,c),used=parsed.rows.reduce((n,row)=>n+row.slots.filter(t=>input.matchesLesson?.(t,r.subject,c,parsed.classes)).length,0);if(used>r.count+C.extraCount(parsed.rows,r.subject,c))throw Error('الفصل '+c+' يتجاوز النصاب المرجعي لمادة '+r.subject+'؛ راجعيه أو اختاري إضافة فوق النصاب.');if(r.count>used)parsed.rules.flexLessons.push({teachers,subject:r.subject,className:c,count:r.count-used});notes.push(r.subject+' — '+c+': حسب النصاب المحدد، المتبقي '+Math.max(0,r.count-used));}
   }
  }else{
   if(!subject)throw Error('حددي المادة أو اسم البرنامج الذي ستُضاف حصصه.');
   if(selected.length<indices.length)throw Error('اختاري فصلًا مستقلًا لكل معلمة؛ لا نُقسّم مادة الفصل بين معلمتين تلقائيًا. يمكنك إضافة التناوب من المعاينة.');
   const groups=new Map(indices.map(i=>[i,[]]));
   for(const c of selected){const eligible=candidates(subject,c),owner=eligible.length===1?eligible[0]:indices.filter(i=>eligible.includes(i)).sort((a,b)=>groups.get(a).length-groups.get(b).length||a-b)[0];if(owner===undefined)throw Error('لا توجد معلمة مختارة لهذا الفصل.');groups.get(owner).push(c);}
   for(const [teacher,targets] of groups){if(!targets.length)throw Error('لا يوجد فصل مستقل للمعلمة '+parsed.rows[teacher].name+'؛ راجعي اختيار المعلمات والفصول.');if(targets.length>amount)throw Error('عدد الفصول للمعلمة '+parsed.rows[teacher].name+' أكبر من الزيادة؛ زيدي عدد الحصص أو قللي الفصول.');
    const row=parsed.rows[teacher],extra=Number.isInteger(row[EXTRA])?row[EXTRA]:0;if(extra+amount>20)throw Error('الزيادة تتجاوز سعة الجدول للمعلمة '+row.name);row[EXTRA]=extra+amount;
    targets.forEach((c,i)=>{const count=Math.floor(amount/targets.length)+(i<amount%targets.length?1:0);parsed.rules.lessons.push({teacher,subject,className:c,count});if(type==='academic')row.smartExtraLessons20261229=[...(row.smartExtraLessons20261229||[]),{subject,className:c,count}];if(type!=='academic'){const p=nextRecord.programs.find(p=>key(p.name)===key(c));const used=parsed.rows.reduce((n,r)=>n+r.slots.filter(t=>input.matchesLesson?.(t,subject,c,parsed.classes)).length,0);p.count=Math.max(p.count,used+count);programChanged=true;}});
    notes.push(row.name+': النصاب الأساسي '+(Number.isInteger(row.weeklyQuota)?row.weeklyQuota:'حسب المرجع')+'، الزيادة الجديدة '+amount+'، مجموع الزيادات '+row[EXTRA]+(Number.isInteger(row.weeklyQuota)?'، الإجمالي المسموح '+(row.weeklyQuota+row[EXTRA]):''));
   }
  }
  if(!parsed.rules.lessons.length&&!parsed.rules.flexLessons.length)throw Error('الفصول المختارة تستوفي النصاب المحدد؛ لا توجد حصص ناقصة. لإضافة حصص اختاري «إضافة فوق النصاب».');
  C.validate(nextRecord);parsed.notes.push(...notes);parsed.reviewRequired=true;
  return {parsed,record:nextRecord,programChanged,subjects:[...new Set([...parsed.rules.lessons,...parsed.rules.flexLessons].map(r=>r.subject))],indices,classes:selected,mode,notes};
 }
 const api={prepare,EXTRA};if(typeof module==='object')module.exports=api;else root.DQDistribution=api;
})(typeof globalThis==='object'?globalThis:this);
