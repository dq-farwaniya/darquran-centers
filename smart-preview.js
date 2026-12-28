/* Transactional proposal edits: never modify the saved timetable. */
(function(root){'use strict';
 const copy=v=>JSON.parse(JSON.stringify(v));
 function rebuild(base,edits,options={}){
  const rows=copy(base),days=options.days||[],periods=options.periods||[];
  const fail=message=>({ok:false,message});
  for(const e of edits){if(!Number.isInteger(e.originTeacher)||!rows[e.originTeacher]||!Number.isInteger(e.originSlot)||e.originSlot<0||e.originSlot>=20)return fail('تعذر تحديد الحصة الأصلية. أعيدي المعاينة.');rows[e.originTeacher].slots[e.originSlot]='';}
  const targets=new Set();
  for(const e of edits){if(!Number.isInteger(e.teacher)||!rows[e.teacher]||!Number.isInteger(e.slot)||e.slot<0||e.slot>=20)return fail('اختاري معلمة ويومًا وحصة صالحين.');if(String(e.text||'').trim()){const k=e.teacher+':'+e.slot;if(targets.has(k))return fail('تعارض في المقترح: حُددت حصتان للمعلمة '+rows[e.teacher].name+' في '+days[e.slot>>2]+'، الحصة '+periods[e.slot%4]+'.');targets.add(k);}}
  const stays=edits.filter(e=>e.teacher===e.originTeacher&&e.slot===e.originSlot),moves=edits.filter(e=>e.teacher!==e.originTeacher||e.slot!==e.originSlot);
  for(const e of stays)rows[e.teacher].slots[e.slot]=String(e.text||'').trim();
  for(const e of moves){const row=rows[e.teacher],text=String(e.text||'').trim();if(!text)return fail('لا يمكن نقل حذف حصة إلى موعد آخر.');const occupied=String(row.slots[e.slot]||'').trim();if(occupied)return fail('تعارض: المعلمة '+row.name+' — قسم '+(row.dept||'غير محدد')+' لديها «'+occupied+'» في '+days[e.slot>>2]+'، الحصة '+periods[e.slot%4]+'.');row.slots[e.slot]=text;}
  const seen=new Map();if(options.classKeys)for(const [i,r]of rows.entries())for(const [slot,t]of r.slots.entries())for(const k of options.classKeys(t)||[]){const key=slot+':'+k,old=seen.get(key);if(old)return fail('تعارض الفصل '+k+' في '+days[slot>>2]+'، الحصة '+periods[slot%4]+': '+old.name+' — قسم '+(old.dept||'غير محدد')+' «'+old.text+'»، مع '+r.name+' — قسم '+(r.dept||'غير محدد')+' «'+t+'».');seen.set(key,{name:r.name,dept:r.dept,text:t,teacher:i});}
  const linked=withAlternations(rows,edits.filter(e=>e.partner!==undefined&&e.partner!==null),options);if(!linked.ok)return linked;const validation=options.validate?.(linked.rows);if(validation&&!validation.ok)return fail(validation.message);return {ok:true,rows:linked.rows};
 }
 const ALT='smartAlternations20261228';
 const identity=row=>String(row.staffId||row.id||row.name||'');
 const marker=name=>'بالتناوب مع الأستاذة '+name;
 function validateAlternations(rows){
  for(const target of rows)for(const link of target[ALT]||[]){
   // A manually removed marker is no longer a relationship; stale metadata cannot exempt a lesson.
   if(target.slots[link.slot]!==link.marker)continue;
   const sources=rows.filter(r=>identity(r)===link.sourceId);
   if(sources.length!==1||sources[0]===target||sources[0].name!==link.sourceName||sources[0].slots[link.slot]!==link.sourceText||!link.sourceText||/بالتناوب/.test(link.sourceText))return {ok:false,message:'تغيرت الحصة الأصلية للتناوب عند '+target.name+'. راجعي الحصة المرتبطة قبل الاعتماد.'};
  }return {ok:true};
 }
 function withAlternations(base,edits,options={}){
  const rows=copy(base),fail=message=>({ok:false,message});
  for(const edit of edits){
   const source=rows[edit.teacher],target=rows[edit.partner],slot=edit.slot;
   if(!source||!target||source===target||!Number.isInteger(slot)||slot<0||slot>=20)return fail('اختاري معلمة أخرى للتناوب في نفس اليوم والحصة.');
   const text=source.slots[slot];if(!text||/بالتناوب/.test(text)||!(options.classKeys?.(text)||[]).length)return fail('التناوب يحتاج حصة أصلية لها مادة وفصل؛ لا يمكن ربط تناوب بتناوب آخر.');
   if(!options.sameDepartment?.(source,target))return fail('اختاري معلمة من القسم نفسه للتناوب مع '+source.name+'.');
   if(rows.filter(r=>identity(r)===identity(source)).length!==1||rows.filter(r=>r.name===source.name).length!==1)return fail('اسم المعلمة الأصلية متشابه؛ راجعي الأسماء قبل إضافة التناوب.');
   if(String(target.slots[slot]||'').trim())return fail('تعارض: المعلمة '+target.name+' لديها «'+target.slots[slot]+'» في '+(options.days||[])[slot>>2]+'، الحصة '+(options.periods||[])[slot%4]+'.');
   const label=marker(source.name);target.slots[slot]=label;
   target[ALT]=[...(target[ALT]||[]).filter(l=>l.slot!==slot),{slot,sourceId:identity(source),sourceName:source.name,sourceText:text,marker:label}];
  }
  const check=validateAlternations(rows);return check.ok?{ok:true,rows}:check;
 }
 const api={rebuild,withAlternations,validateAlternations,ALT,marker,identity};if(typeof module==='object')module.exports=api;else root.DQPreview=api;
})(typeof globalThis==='object'?globalThis:this);

