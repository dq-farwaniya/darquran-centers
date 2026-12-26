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
  const validation=options.validate?.(rows);if(validation&&!validation.ok)return fail(validation.message);return {ok:true,rows};
 }
 const api={rebuild};if(typeof module==='object')module.exports=api;else root.DQPreview=api;
})(typeof globalThis==='object'?globalThis:this);
