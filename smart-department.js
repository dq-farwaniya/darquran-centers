/* Curriculum request helpers and departmental visit-time validation. */
(function(root){'use strict';
 const norm=v=>String(v||'').normalize('NFKC').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\u064b-\u065f\u0670ـ]/g,'').replace(/\s+/g,' ').trim();
 // Department families select teachers; each material retains its own curriculum count.
 const families=[
  {name:'الحديث الشريف',subjects:['الحديث الشريف','تاريخ السنة']},
  {name:'التفسير',subjects:['التفسير','علوم القرآن']},
  {name:'السيرة النبوية',subjects:['السيرة النبوية','تاريخ الخلفاء','المواطنة','الأخلاق']},
  {name:'الدعوة',subjects:['الدعوة','الخطابة']},
  {name:'القرآن',subjects:['القرآن الكريم','تاريخ المصحف','تاريخ القراء']}
 ];
 function subjectKey(value){let n=norm(value).replace(/^(?:(?:ال)?قسم|(?:ال)?شعبه)\s+/,'').replace(/^ال/,'').replace(/\s+(?:الكريم|الشريف|النبويه)$/,'');return ({'علوم قران':'علوم القران','تاريخ القرا':'تاريخ القراء'})[n]||n;}
 function family(value){const key=subjectKey(value);return families.find(f=>subjectKey(f.name)===key||f.subjects.some(s=>subjectKey(s)===key));}
 function departmentKey(value){const f=family(value);return subjectKey(f?f.name:value);}
 function belongs(department,subject){const f=family(department);return f?f.subjects.some(s=>subjectKey(s)===subjectKey(subject)):subjectKey(department)===subjectKey(subject);}
 function teacherCanTeach(row,subject){return (Array.isArray(row.specialties)?row.specialties:[row.dept||'']).some(d=>belongs(d,subject));}
 function mentionedDepartment(text){const n=norm(text),labels=families.flatMap(f=>[f.name,...f.subjects]).sort((a,b)=>b.length-a.length);for(const label of labels){const key=norm(label),variants=[key,subjectKey(label)];for(const variant of variants){const escaped=variant.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),re=new RegExp('(?:^|\\s)(?:(?:ال)?قسم|(?:ال)?شعبه)\\s+(?:ال)?'+escaped+'(?=$|[\\s،,])');const m=re.exec(n);if(m)return {name:family(label).name,text:m[0].trim()};}}return null;}
 const days=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس'],dayKey=['الاحد','الاثنين','الثلاثاء','الاربعاء','الخميس'];
 const numbers={'واحد':1,'اول':1,'الاول':1,'اولي':1,'الاولى':1,'اثنين':2,'ثاني':2,'الثاني':2,'ثانيه':2,'الثانيه':2,'اثنان':2,'ثلاثه':3,'ثالث':3,'الثالث':3,'اربعه':4,'رابع':4,'الرابع':4,'خمسه':5,'خامس':5,'الخامس':5,'سته':6,'سادس':6,'السادس':6,'سبعه':7,'سابع':7,'السابع':7,'ثمانيه':8,'ثامن':8,'الثامن':8};
 const words=Object.keys(numbers).sort((a,b)=>b.length-a.length).join('|'),track='(?:المتطور|متطور|المطور|مطور)';
 function spokenClasses(text){if(/\r?\n/.test(text))return String(text).split(/\r?\n/).map(spokenClasses).join('\n');let n=norm(text);const number=x=>numbers[x]||Number(x.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632));const ordinal='(?:'+words+'|[1-8١-٨])';
  n=n.replace(new RegExp('('+words+')\\s+('+ordinal+')\\s+'+track,'g'),(_,level,group)=>number(level)+'م'+number(group));
  n=n.replace(new RegExp('('+words+')\\s+'+track+'\\s+('+ordinal+')','g'),(_,level,group)=>number(level)+'م'+number(group));
  for(let i=0;i<8;i++){const next=n.replace(new RegExp('(\\d+)([متدق])(\\d+)\\s+و\\s*('+ordinal+')(?=\\s|$)','g'),(_,level,t,group,more)=>level+t+group+' و '+level+t+number(more));if(next===n)break;n=next;}return n.replace(/(^|\s)ل(?=\d+[متدق])/g,'$1للفصل ');
 }
 function parseRequest(command){if(!/^(?:وزع|وزعي|رتب|رتبي|ابي|ابيك|اريد|اريدك|ممكن|لو سمحت)/.test(norm(command)))return {command,days:null};
  if(String(command).split(/\r?\n/).slice(1).some(x=>/^(?:اضف|احذف|نصاب|وزع|توزيع|اختيار|تفريغ|تثبيت|تعديل)\s/.test(norm(x))))return {command,days:null};
  let text=spokenClasses(command);if(/الحصه\s/.test(text))return {command,days:null};
  if(/الجمعه|السبت/.test(text))throw Error('اختاري أيام الدوام من الأحد إلى الخميس.');
  const names='(?:الاحد|الاثنين|الثلاثاء|الاربعاء|الخميس)',found=[...text.matchAll(new RegExp(names,'g'))].map(m=>dayKey.indexOf(m[0]));
  if(!found.length)return {command:text,days:null};
  const clause=new RegExp('(?:علي\\s+)?(?:ايام\\s+الاسبوع\\s*(?:علي\\s+)?)?(?:(?:يومي|يوم|ايام)\\s+)?'+names+'(?:\\s*(?:و|،|,)\\s*(?:يوم\\s+)?'+names+')*','g');
  text=text.replace(clause,' ').replace(/\s+/g,' ').trim();return {command:text,days:[...new Set(found)].sort((a,b)=>a-b)};
 }

 // Exclusions belong to this request only. Resolve against registered entities before planning.
 const exclusionKey=v=>norm(v).replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c<='٩'?1632:1776))).replace(/(\d)\s*([متدق])\s*(\d)/g,'$1$2$3');
 function extractExclusions(command){const text=String(command||''),re=/(?:^|\s)(?:ما\s*عدا|باستثناء|عدا)(?=\s|$)/g,m=re.exec(text);return m?{command:text.slice(0,m.index).trim(),tail:text.slice(re.lastIndex).replace(/(?:^|\s)(?:و\s*)?(?:ما\s*عدا|باستثناء|عدا)(?=\s)/g,'،').trim()}:{command:text,tail:''};}
 function resolveExclusions(tail,rows,classes,trackOf){const teachers=new Set(),excludedClasses=new Set();if(!tail)return {teachers:[],classes:[],notes:[]};
  function resolve(raw,split=true){let value=exclusionKey(raw).replace(/^[\s،,؛;]+|[\s،,؛;.]+$/g,'');if(!value)throw Error('حددي الاسم أو الفصل المطلوب استثناؤه.');
   let kind=null;if(/^(?:المعلمه|معلمه|الاستاذه|استاذه)\s+/.test(value)){kind='teacher';value=value.replace(/^(?:المعلمه|معلمه|الاستاذه|استاذه)\s+/,'');}else if(/^(?:الفصل|فصل|الصف|صف)\s+/.test(value)){kind='class';value=value.replace(/^(?:الفصل|فصل|الصف|صف)\s+/,'');}
   const ck=exclusionKey(spokenClasses(value)).replace(/\s/g,''),exactClasses=classes.filter(c=>exclusionKey(c).replace(/\s/g,'')===ck);
   const exactTeachers=rows.map((r,i)=>exclusionKey(r.name)===value?i:-1).filter(i=>i>=0);
   const words=value.split(' '),partial=rows.map((r,i)=>words.every(w=>exclusionKey(r.name).split(' ').includes(w))?i:-1).filter(i=>i>=0),tm=exactTeachers.length?exactTeachers:partial;
   if(kind!=='teacher'&&exactClasses.length===1&&!(kind!=='class'&&tm.length)){excludedClasses.add(exactClasses[0]);return;}
   if(kind!=='class'&&tm.length===1&&(kind==='teacher'||!exactClasses.length)){teachers.add(tm[0]);return;}
   if(kind!=='teacher'&&/^(?:(?:كل|جميع)\s+)?(?:(?:ال)?(?:دورات|دوره|ختمات|ختمه)|دوره الختمات)$/.test(value)){const track=/ختم/.test(value)?'ختمات':'دورات';classes.filter(c=>exclusionKey(trackOf(c))===exclusionKey(track)).forEach(c=>excludedClasses.add(c));return;}
   if(!tm.length&&!exactClasses.length&&/^و\S/.test(value)){resolve(value.slice(1),split);return;}
   if(split){const chunks=value.split(/\s+و\s*|[،,؛;]+/).filter(Boolean);if(chunks.length>1){chunks.forEach(x=>resolve(x,false));return;}}
   if(tm.length>1&&kind!=='class')throw Error('اسم المستثناة متشابه: '+raw+'؛ اكتبي اسمًا يميزها: '+tm.map(i=>rows[i].name).join('، '));
   if(tm.length&&exactClasses.length)throw Error('هل تقصدين المعلمة أم الفصل في الاستثناء «'+raw+'»؟ اكتبي معلمة أو فصل قبل الاسم.');
   throw Error('لم أجد الاسم أو الفصل المطلوب استثناؤه: '+raw+'؛ راجعي الاسم المسجل.');
  }
  if(!tail.trim())throw Error('حددي المستثنين قبل التوزيع.');
  tail.split(/[،,؛;]+/).forEach(x=>resolve(x));
  const ti=[...teachers],cl=[...excludedClasses],notes=[];if(ti.length)notes.push('المعلمات المستثنيات من هذا التوزيع: '+ti.map(i=>rows[i].name).join('، '));if(cl.length)notes.push('الفصول والبرامج المستثناة من هذا التوزيع: '+cl.join('، '));return {teachers:ti,classes:cl,notes};
 }

 function bulkRequest(command,rows,admins=[]){
  const text=exclusionKey(command);if(/[|\r\n]/.test(String(command)))return null;
  const m=/^(?:احذف|احذفي|حذف|امسح|امسحي|شيل|شيلي|فرغ|افرغ|تفريغ)\s+(?:لي\s+)?(.+)$/.exec(text);if(!m)return null;let target=m[1];
  if(/^(?:الجدول|جدول الحصص|حصص الجدول)(?:\s+(?:كله|كاملا|كامل|بالكامل|كامل من الحصص))?$/.test(target))return {commands:'تفريغ الجدول',summary:'تفريغ الحصص فقط، مع إبقاء المعلمات والإداريات والمواد والفصول.'};
  target=target.replace(/\s+(?:بالكامل|كامل|كامله|كله|كلها|كلهن|جميعا)(?=\s|$)/g,' ').replace(/\s+/g,' ').trim();
  const admin=/اداريات/.test(target),teacher=/معلمات/.test(target),department=/(?:^|\s)(?:ال)?قسم\s+(.+)$/.exec(target);
  if(!admin&&!teacher&&!department){if(/^(?:(?:كل|جميع)\s+)?(?:ال)?اسما(?:ء)?(?:\s+(?:كلها|كامله|بالكامل))?$/.test(target))throw Error('هل تريدين حذف أسماء المعلمات أم الإداريات؟ حددي النوع قبل الحذف.');return null;}
  if(admin&&teacher)throw Error('حددي حذف المعلمات أو الإداريات في طلب مستقل لكل نوع.');
  const list=admin?admins:rows,op=admin?'حذف ادارية':'حذف معلمة';let ids=[];
  if(department){const name=department[1].replace(/(?:^|\s)(?:(?:كل|جميع)\s+)?(?:ال)?(?:معلمات|اداريات)(?=\s|$)/g,' ').replace(/\s+(?:كله|كامل|بالكامل|كلهن)$/,'').trim();ids=list.map((r,i)=>(admin?exclusionKey(r.dept)===exclusionKey(name):departmentKey(r.dept)===departmentKey(name))?i:-1).filter(i=>i>=0);if(!ids.length)throw Error('لا توجد أسماء مسجلة في القسم المطلوب: '+name);}
  else{
   target=target.replace(/^(?:(?:كل|جميع)\s+)?(?:اسما(?:ء)?\s+)?(?:ال)?(?:معلمات|اداريات)(?:\s+)?/,'').replace(/^(?:كلها|كلهن|كامل|كامله|بالكامل|جميعا)$/,'').trim();
   if(!target)ids=list.map((_,i)=>i);else ids=resolveExclusions(target,list,[],()=>null).teachers;
  }
  if(!ids.length)throw Error('لا توجد أسماء مطابقة للحذف.');
  return {commands:ids.map(i=>op+' | '+list[i].name).join('\n'),summary:'سيُحذف '+ids.length+' من '+(admin?'الإداريات':'المعلمات')+': '+ids.map(i=>list[i].name).join('، ')};
 }
 function check(rows,before,key,periods=['الأولى','الثانية','الثالثة','الرابعة']){const baseline=new Map(),next=new Map();const add=(map,list)=>list.forEach((r,i)=>(r.slots||[]).forEach((text,slot)=>{const k=key(i,text,r);if(!k)return;const id=k+'|'+slot;map.set(id,[...(map.get(id)||[]),{name:r.name,text,dept:r.dept,slot,identity:String(r.staffId||r.id||r.name)+'|'+text}])}));add(baseline,before||[]);add(next,rows);
  for(const [id,items]of next){const old=baseline.get(id)||[];for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j];if(old.some(x=>x.identity===a.identity)&&old.some(x=>x.identity===b.identity))continue;return {ok:false,message:'تعارض توقيت القسم: '+a.name+' «'+a.text+'» مع '+b.name+' «'+b.text+'» في '+days[a.slot>>2]+'، الحصة '+periods[a.slot%4]+'. اختاري موعدًا آخر حتى تتمكن الموجهة من المتابعة.'};}}return {ok:true};
 }
 const api={bulkRequest,extractExclusions,resolveExclusions,families,subjectKey,family,departmentKey,belongs,teacherCanTeach,mentionedDepartment,parseRequest,spokenClasses,check,days};if(typeof module==='object')module.exports=api;else root.DQDepartment=api;
})(typeof globalThis==='object'?globalThis:this);


