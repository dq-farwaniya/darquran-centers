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
 function check(rows,before,key,periods=['الأولى','الثانية','الثالثة','الرابعة']){const baseline=new Map(),next=new Map();const add=(map,list)=>list.forEach((r,i)=>(r.slots||[]).forEach((text,slot)=>{const k=key(i,text,r);if(!k)return;const id=k+'|'+slot;map.set(id,[...(map.get(id)||[]),{name:r.name,text,dept:r.dept,slot,identity:String(r.staffId||r.id||r.name)+'|'+text}])}));add(baseline,before||[]);add(next,rows);
  for(const [id,items]of next){const old=baseline.get(id)||[];for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j];if(old.some(x=>x.identity===a.identity)&&old.some(x=>x.identity===b.identity))continue;return {ok:false,message:'تعارض توقيت القسم: '+a.name+' «'+a.text+'» مع '+b.name+' «'+b.text+'» في '+days[a.slot>>2]+'، الحصة '+periods[a.slot%4]+'. اختاري موعدًا آخر حتى تتمكن الموجهة من المتابعة.'};}}return {ok:true};
 }
 const api={families,subjectKey,family,departmentKey,belongs,teacherCanTeach,mentionedDepartment,parseRequest,spokenClasses,check,days};if(typeof module==='object')module.exports=api;else root.DQDepartment=api;
})(typeof globalThis==='object'?globalThis:this);

