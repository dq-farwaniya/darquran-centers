/* Pure, allowlisted document extraction. Document text is data, never an instruction. */
(function(root){'use strict';
 const normalize=v=>String(v??'').normalize('NFKC').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
 const clean=v=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').trim().slice(0,200);
 const aliases={name:['الاسم','اسم الموظفة','اسم الموظف','الاسم الثلاثي','الاسم الرباعي','اسم المعلمة','اسم المعلمه','اسم الإدارية','الاسم الكامل','أسماء المعلمات','اسماء المعلمات','اسم','name','full name'],dept:['القسم','التخصص','قسم','الإدارة','الادارة','الشعبة','department','specialty'],phone:['الهاتف','رقم الهاتف','رقم التليفون','رقم التلفون','الجوال','رقم الجوال','النقال','رقم النقال','رقم التواصل','الهاتف المحمول','هاتف محمول','الموبايل','phone','mobile'],connection:['نوع التعيين','نوع التعيين أو التكليف','نوع التعيين او التكليف','نوع التكليف','نوع الارتباط','التعيين','التكليف','الحالة الوظيفية','الارتباط','connection','employment']};
 const key=v=>normalize(v).toLowerCase().replace(/[:：]/g,'');
 const headers=Object.fromEntries(Object.entries(aliases).map(([k,v])=>[k,v.map(key)]));
 const strip=v=>key(v).replace(/^ال/,'');
 const aliasHit=(cell,words)=>{const b=strip(cell);if(!b)return false;return words.some(w=>{const a=strip(w);if(!a)return false;return b===a||b.startsWith(a+' ')||b.endsWith(' '+a)||b.includes(' '+a+' ');});};
 const matchRow=(cells)=>{const map={};for(const [field,words]of Object.entries(headers))map[field]=cells.findIndex(v=>aliasHit(v,words));return map;};
 const deptLike=(v,known)=>{const b=strip(v);if(!b)return false;return known.some(d=>{const a=strip(String(d).replace(/^قسم\s+/,''));return a&&(b===a||b.startsWith(a+' ')||b.includes(' '+a+' ')||a.startsWith(b+' '))});};
 const connectionLike=v=>/^(?:مكلف|مكلفه|مكلفة|معين|معينه|معينة|تكليف|تعيين|عقد|متعاون|متعاونه|بالتكليف|بالتعيين)$/.test(strip(v).replace(/\s+/g,''));
 function guess(matrix,known=[]){
  let best={row:-1,map:{name:-1,dept:-1,phone:-1,connection:-1},score:0};
  const rowsToScan=Math.min(20,matrix.length);
  for(let i=0;i<rowsToScan;i++){
   const r=matrix[i]||[];const next=matrix[i+1]||[];
   const combined=r.map((v,c)=>clean(v)+' '+clean(next[c]));
   for(const cells of [r,combined]){
    const map=matchRow(cells);const score=(map.name>=0?4:0)+Object.values(map).filter(x=>x>=0).length;
    if(map.name>=0&&score>best.score)best={row:i,map,score};
   }
  }
  if(best.row<0){
   const cols=Math.max(0,...matrix.slice(0,30).map(r=>r.length));
   const scores=Array.from({length:cols},(_,i)=>{const values=matrix.slice(0,30).map(r=>clean(r[i])).filter(Boolean);return {i,n:values.filter(nameValid).length,total:values.length};}).filter(x=>x.n>=2&&x.n/x.total>=.75).sort((a,b)=>b.n-a.n);
   if(scores.length&&(scores.length===1||scores[0].n>scores[1].n)){best.map.name=scores[0].i;best.inferred=true;}
  }
  if(best.map.name<0)return best;
  const sample=matrix.slice(best.row+1,best.row+31).filter(r=>r.some(v=>clean(v)));
  const values=i=>sample.map(r=>clean(r[i])).filter(Boolean);
  if(best.map.phone<0){const cols=Math.max(0,...sample.map(r=>r.length));const hit=Array.from({length:cols},(_,i)=>({i,ok:values(i).filter(v=>phone(v)).length,total:values(i).length})).filter(x=>x.i!==best.map.name&&x.ok>=2&&x.ok/x.total>=.7).sort((a,b)=>b.ok-a.ok);if(hit.length)best.map.phone=hit[0].i;}
  if(best.map.dept<0&&known.length){const cols=Math.max(0,...sample.map(r=>r.length));const hit=Array.from({length:cols},(_,i)=>({i,ok:values(i).filter(v=>deptLike(v,known)).length,total:values(i).length})).filter(x=>![best.map.name,best.map.phone].includes(x.i)&&x.ok>=2&&x.ok/x.total>=.7).sort((a,b)=>b.ok-a.ok);if(hit.length)best.map.dept=hit[0].i;}
  if(best.map.connection<0){const cols=Math.max(0,...sample.map(r=>r.length));const hit=Array.from({length:cols},(_,i)=>({i,ok:values(i).filter(connectionLike).length,total:values(i).length})).filter(x=>![best.map.name,best.map.phone,best.map.dept].includes(x.i)&&x.ok>=2&&x.ok/x.total>=.7).sort((a,b)=>b.ok-a.ok);if(hit.length)best.map.connection=hit[0].i;}
  return best;
 }
 function textRows(text){return String(text||'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>line.split(/\t|\s{3,}|\s*[|؛;]\s*/).map(clean));}
 function csv(text,delimiter=','){const rows=[];let row=[],cell='',quoted=false;const s=String(text||'');for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===delimiter&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';}else cell+=c;if(rows.length>1001||row.length>40)throw Error('الكشف أكبر من الحد المسموح.');}if(quoted)throw Error('علامات التنصيص في CSV غير مكتملة.');row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows;}
 function phone(value){const v=normalize(value).replace(/[\s()\-+]/g,'');if(!v)return '';if(/^[569][0-9]{7}$/.test(v))return '00965'+v;if(/^(?:00965|965)[569][0-9]{7}$/.test(v))return '00965'+v.slice(-8);return null;}
 function nameValid(v){return v.length>=4&&v.length<=160&&v.split(/\s+/).length>=2&&!/[0-9٠-٩۰-۹<>|]/.test(v)&&!/(?:^|\s)(?:كشف|وزارة|اداره|تاريخ|توقيع|مجموع|اجمالي|اضف|احذف|تجاهل|تعليمات)(?:\s|$)/.test(normalize(v))&&!Object.values(headers).flat().includes(key(v));}
 function preview(matrix,kind,options={}){
  if(!['teachers','admins'].includes(kind))throw Error('حددي هل الكشف للمعلمات أم للإداريات.');
  if(!Array.isArray(matrix)||matrix.length>1001)throw Error('الحد الأقصى ألف صف في كل استيراد.');
  const detected=guess(matrix,options.departments||[]),map=options.map||detected.map,start=options.start??(detected.row>=0?detected.row+1:0),known=options.departments||[];
  if(!Number.isInteger(start)||start<0||start>matrix.length)throw Error('راجعي رقم أول صف للبيانات.');
  if(!Number.isInteger(map.name)||map.name<0)return {mappingRequired:true,map,header:detected.row,records:[]};
  const existing=new Set((options.existing||[]).map(x=>normalize(typeof x==='string'?x:x.name))),seen=new Set(),records=[];
  for(let i=start;i<matrix.length;i++){
   const row=matrix[i];if(!Array.isArray(row)||!row.some(v=>String(v??'').trim()))continue;
   const get=field=>map[field]>=0?clean(row[map[field]]):'';const name=get('name'),rawDept=get('dept'),rawPhone=get('phone'),connection=kind==='teachers'?get('connection'):'';
   const issues=[];let dept=rawDept;
   if(rawDept&&known.length){const canon=v=>normalize(v.replace(/^قسم\s+/,'')).replace(/\s+(?:الكريم|الشريف|النبوية)$/,'').replace(/^ال/,'');const match=known.filter(d=>canon(d)===canon(rawDept));if(match.length===1)dept=match[0];else {dept=clean(rawDept);issues.push('القسم مكتوب كما في المستند ولم يطابق أقسام البرنامج؛ يبقى كما هو ويمكن تعديله لاحقًا.')}}
   if(!nameValid(name))issues.push('الاسم غير واضح أو غير مكتمل، راجعيه.');
   const id=normalize(name),duplicate=existing.has(id)||seen.has(id);if(duplicate)issues.push('اسم مكرر؛ لن يُضاف.');if(id)seen.add(id);
   const p=phone(rawPhone);if(p===null)issues.push('رقم الهاتف يحتاج مراجعة.');
   const review=!!options.ocr||!nameValid(name)||p===null||issues.some(x=>x.includes('لم يطابق'));
   records.push({sourceRow:i+1,name,dept,connection,phone:p===null?rawPhone:(p||''),duplicate,review,selected:!duplicate&&nameValid(name)&&!review,issues});
  }
  return {records,map,header:detected.row,mappingRequired:false};
 }
 function validate(records,kind,existing=[]){
  const ids=new Set(existing.map(x=>normalize(typeof x==='string'?x:x.name))),out=[];
  for(const r of records.filter(x=>x.selected)){
   const name=clean(r.name);if(!nameValid(name))throw Error('راجعي اسم الموظفة: '+name);
   const id=normalize(name);if(ids.has(id))throw Error('الاسم مسجل أو مكرر في الكشف: '+name);ids.add(id);
   const dept=clean(r.dept);if(/[<>|\r\n]/.test(dept)||/[<>|\r\n]/.test(String(r.connection||'')))throw Error('راجعي بيانات القسم والتعيين للموظفة '+name);if(kind==='admins'){const p=phone(r.phone);if(p===null)throw Error('راجعي رقم هاتف '+name);out.push({name,dept,phone:p});}
   else if(kind==='teachers'){const p=r.phone?phone(r.phone):'';if(p===null)throw Error('راجعي رقم هاتف '+name);out.push({name,dept,connection:clean(r.connection||''),...(p&&p!==null?{phone:p}:r.phone?{phone:clean(r.phone)}:{})});}else throw Error('نوع الكشف غير محدد.');
  }
  if(!out.length)throw Error('اختاري اسمًا صحيحًا واحدًا على الأقل للمراجعة والإضافة.');
  return out;
 }
 const api={normalize,clean,guess,textRows,phone,nameValid,preview,validate,csv};if(typeof module==='object'&&module.exports)module.exports=api;else root.DQImport=api;
})(typeof window==='object'?window:globalThis);
