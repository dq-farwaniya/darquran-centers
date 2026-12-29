/* Local Arabic request normalization. Produces structured intents, never writes data. */
(function(root){'use strict';
 const engine=typeof module==='object'?require('./smart-engine.js'):root.DQSmart;
 const norm=v=>engine.norm(v).replace(/ـ/g,'').replace(/ة/g,'ه');
 const clean=v=>String(v??'').trim().replace(/^[«"“]|[»"”]$/g,'').trim();
 const add='(?:أضف|اضف|أضيف|اضيف|أضيفي|اضيفي|أضفي|اضفي|ضيف|ضيفي|إضافة|اضافة|اضافه|تضيف|تضيفين|سجل|سجلي)';
 const del='(?:احذف|أحذف|إحذف|احذفي|حذف|امسح|إمسح|امسحي|شيل|شيلي|إزالة|ازالة)';
 const words={'صفر':0,'واحد':1,'واحده':1,'اثنين':2,'اثنتين':2,'اثنان':2,'اثنتان':2,'ثلاث':3,'ثلاثه':3,'اربع':4,'اربعه':4,'خمس':5,'خمسه':5,'ست':6,'سته':6,'سبع':7,'سبعه':7,'ثمان':8,'ثمانيه':8,'تسع':9,'تسعه':9,'عشر':10,'عشره':10,'احد عشر':11,'اثنا عشر':12,'اثني عشر':12,'ثلاث عشره':13,'اربع عشره':14,'خمس عشره':15,'ست عشره':16,'سبع عشره':17,'ثماني عشره':18,'تسع عشره':19,'عشرين':20,'عشرون':20};
 function number(value){let t=norm(value).replace(/(?:\s+(?:في الاسبوع|اسبوعيا))$/,'').replace(/^(?:بعدد|عدد|بنصاب|نصابها|نصاب|النصاب)\s*[:=]?\s*/,'').trim();if(t==='حصة'||t==='حصه')return '1';if(t==='حصتين'||t==='حصتان')return '2';t=t.replace(/^(?:حصه|حصص)\s+/,'').replace(/\s+(?:حصه|حصص)$/,'');if(Object.hasOwn(words,t))return String(words[t]);return /^[0-9]+$/.test(t)?t:null}
 const ops=new Set(['اضف معلمه','اضافه معلمه','اضف ماده','اضافه ماده','اضف فصل','اضافه فصل','حذف معلمه','احذف معلمه','اضف اداريه','اضافه اداريه','حذف اداريه','احذف اداريه','نصاب','نصاب القسم','نصاب قسم','تخصص','احتياج','اختيار','توزيع تلقائي','اعاده توزيع','تعديل حصه','حذف حصه','تثبيت موجود','الغاء تثبيت','وزع','منع','حد يومي','تثبيت']);
 function canonical(op){const n=norm(op);const map={'اضف معلمه':'إضافة معلمة','اضافه معلمه':'إضافة معلمة','اضف ماده':'إضافة مادة','اضافه ماده':'إضافة مادة','اضف فصل':'إضافة فصل','اضافه فصل':'إضافة فصل','احذف معلمه':'حذف معلمة','حذف معلمه':'حذف معلمة','اضف اداريه':'إضافة إدارية','اضافه اداريه':'إضافة إدارية','حذف اداريه':'حذف إدارية','احذف اداريه':'حذف إدارية'};return map[n]||clean(op)}
 function splitCommands(text){
  const verbs='(?:أضف|اضف|أضيف|اضيف|ضيف|احذف|احذفي|حذف|امسح|شيل|نصاب|حدد|خلي|وزع|وزعي|توزيع|احتياج|اختيار|إضافة|اضافة|تفريغ|تثبيت|إلغاء|الغاء|إعادة|اعادة|تعديل)';
  const separator=new RegExp('[،,.;؛]\\s*(?=(?:و\\s*)?'+verbs+'\\s)|\\s+(?:و|ثم)\\s*(?='+verbs+'\\s)');
  return String(text||'').split(/\r?\n/).flatMap(line=>/حسب تخصصاتهن/.test(line)?[line]:line.split(separator)).map(s=>s.trim().replace(/^و\s*(?=(?:أضف|اضف|أضيف|اضيف|ضيف|احذف|حذف|نصاب|حدد|خلي|وزع)\s)/,'')).filter(Boolean);
 }

 function splitCount(text){const tokens=text.trim().split(/\s+/);for(let n=Math.min(5,tokens.length-1);n>0;n--){const count=number(tokens.slice(-n).join(' '));if(count!==null)return {text:tokens.slice(0,-n).join(' ').replace(/\s+(?:بعدد|عدد|بنصاب)$/,'').trim(),count}}return null}
 function parse(raw,context={}){
  let line=String(raw).normalize('NFKC').replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g,'').replace(/[\u064b-\u0652\u0670\u0640]/g,'').trim().replace(/[.!؟?]+$/,'').replace(/^(?:(?:لو سمحت|لو سمحتي|من فضلك|ممكن|رجاء|أبيك|ابيك|أريد|اريد|أبي|ابي|أبغى|ابغى)\s+)+/,'');let m;
  // Bulk quick add: "أضف معلمات: هناء، سارة، ليلى" — names only, no other fields required.
  if((m=line.match(new RegExp('^'+add+'\\s+(?:ال)?(?:معلمات|المعلمات|اسماء|الأسماء|الاسماء|أسماء المعلمات|اسماء المعلمات)\\s*(?:هؤلاء|هذي|هذه)?\\s*[:\\-–]?\\s*(.+)$')))){
   const body=clean(m[1]);
   if(body&&!/(?:الورقة|الورقه|الكشف|المرفق|هذه|هذي|من الكشوف)/.test(body)){
    const names=body.split(/[،,\/؛;]|\s+و\s+|\s+ثم\s+/).map(x=>clean(x.replace(/^(?:و|ثم)\s+/,''))).filter(x=>x.length>=2&&!/^\d+$/.test(x));
    if(names.length)return ['إضافة معلمات',...names];
   }
  }
  // Resolve an explicit staff role before the permissive teacher shorthand.
  // The role can precede or follow the name; department words are not role labels.
  if((m=line.match(new RegExp('^'+add+'\\s+(?:(?:لي|لنا|عندي)\\s+)?(.+)$')))){
   let person=m[1];
   // A trailing staff role is still an explicit role: name + department + administrative/teacher.
   const trailingRole=/\s+((?:ال)?[إأا]داري[ةه]|(?:ال)?معلم[ةه])$/.exec(person);
   if(trailingRole&&!/(?:الشؤون|شؤون|الشئون|شئون)\s+(?:ال)?[إأا]داري[ةه]$/.test(person))person=trailingRole[1]+' '+person.slice(0,trailingRole.index).trim();
   if(!/^(?:فصل|صف|ماد[ةه])(?:\s|$)/.test(person)){
    const deptAt=person.search(/\s+(?:و?(?:في\s+|ب\s*)?(?:قسمها|القسم|قسم)|تخصصها|التخصص|تخصص)\s*[:=]?\s+/);
    let identity=deptAt<0?person:person.slice(0,deptAt),tail=deptAt<0?'':person.slice(deptAt);
    const role=/(?:^|\s)(?:(?:ك|بصفة)\s*)?(?:ال)?([إأا]داري[ةه]|معلم[ةه])(?=\s|$)/g;
    const matches=[...identity.matchAll(role)],kinds=new Set(matches.map(x=>/داري/.test(x[1])?'admin':'teacher'));
    if(kinds.size>1)throw Error('هل تريدين تسجيلها معلمة أم إدارية؟ حددي نوع الموظفة حتى أضعها في الصفحة الصحيحة.');
    if(matches.length){
     identity=identity.replace(role,' ').replace(/\s+/g,' ').replace(/^(?:الموظفة|موظفة)\s+/,'').trim();
     line='أضف '+(kinds.has('admin')?'إدارية':'معلمة')+(identity?' '+identity:'')+tail;
    }
   }
  }
  // Free-form contact number: "اكتب رقم الهاتف لفلانة: 55123456" / "رقم جوال فلانة 55123456".
  if((m=line.match(/^(?:اكتب|اكتبي|حط|حطي|ضيف|أضف|اضف|سجل|سجلي|عدل|عدّل|غير|غيّر|حدث|حدّث)\s+(?:لي\s+|لها\s+)?(?:رقم\s+)?(?:ال)?(?:هاتف|جوال|نقال|موبايل|تلفون|تليفون)\s*(?:الخاص|الجديد|الصحيح)?\s*(?:ل|لـ|للمعلمة|للإدارية|للموظفة|حق|مال)?\s*(.+?)\s*(?:هو|هي|:|يعني|=)?\s*([0-9٠-٩۰-۹]{7,15})\s*$/))){
   const who=clean(m[1].replace(/^(?:ال)?(?:معلمة|إدارية|ادارية|موظفة)\s+/,'').replace(/\s+(?:هو|هي)$/,''));
   if(who.length>=2)return ['هاتف',who,clean(m[2])];
  }
  if((m=line.match(/^(?:رقم\s+)?(?:ال)?(?:هاتف|جوال|نقال)\s+(?:ال)?(?:معلمة|إدارية|ادارية|موظفة)?\s*(.+?)\s*(?:هو|هي|:|يعني|=)?\s*([0-9٠-٩۰-۹]{7,15})\s*$/))){
   const who=clean(m[1]);if(who.length>=2&&!/(?:هذه|هذي|الورقة|الكشف|المرفق)/.test(who))return ['هاتف',who,clean(m[2])];
  }
  const contextPerson=context.conversation;
  if((m=line.match(/^(?:خل|خلي|اجعل|خليها|حدد|حددي)\s+(?:نصابها|نصاب المعلمة|نصاب الادارية|نصاب الإدارية)\s+(.+)$/))|| (m=line.match(/^نصابها\s+(.+)$/))){
   if(!contextPerson||contextPerson.kind!=='teachers')throw Error('أي معلمة تقصدين؟ اكتبي اسمها مع النصاب أولًا.');
   const count=number(m[1]);if(count===null)throw Error('كم حصة نصابها أسبوعيًا؟');return ['نصاب',contextPerson.name,count];
  }
  if((m=line.match(/^(?:لا تعطِ?|لا تعطي|لا تعطين|امنع|امنعي)\s+(?:المعلمة\s+)?(.+?)\s+الحصة\s+(.+?)\s+يوم\s+(.+)$/)))return ['منع',clean(m[1]),clean(m[3]),clean(m[2])];
  if((m=line.match(/^(?:اجعل|خلي|خل)\s+حصص\s+قسم\s+(.+?)\s+متتالية$/)))return ['تتابع القسم',clean(m[1])];
  if((m=line.match(/^(?:ألغ|الغ|الغي|ألغِ)\s+(?:منع|قواعد|قيود)\s+(?:المعلمة\s+)?(.+)$/)))return ['إلغاء قواعد',clean(m[1])];
  if(/^(?:وزع|وزعي|رتب|رتبي)\s+(?:بقية\s+)?(?:الحصص الدراسية|الجدول|جدول الحصص|حصص الجدول)(?:\s+حسب التخصص والنصاب)?$/.test(line))return ['توزيع الاحتياج'];
  if(line.includes('|'))return null;
  line=line.replace(/[،,;؛/]+$/,'').trim();
  const fields=line.split(/\s+[-–—](?:\s+|$)|\s*[,،/:;؛]\s*/).map(clean);
  if(fields.length>1&&ops.has(norm(fields[0]))){
   fields[0]=canonical(fields[0]);
   if(fields[0]==='إضافة معلمة'){
    fields[1]=fields[1]?.replace(/^(?:اسمها|الاسم|اسم)\s+/, '');
    if(fields[2])fields[2]=fields[2].replace(/^(?:قسمها|القسم|قسم|تخصصها|التخصص|تخصص)\s*[:=]?\s*/,'');
   }
   const numericIndex=fields[0]==='إضافة معلمة'?3:['نصاب','نصاب القسم','نصاب قسم'].includes(fields[0])?2:['احتياج','توزيع تلقائي'].includes(fields[0])?3:fields[0]==='وزع'?4:-1;
   if(fields[numericIndex])fields[numericIndex]=number(fields[numericIndex])??fields[numericIndex];return fields;
  }
  if(new RegExp('^'+add+'\\s+(?:ال)?(?:معلمات|إداريات|اداريات|أسماء|اسماء|هذه|هذي)(?:\\s|$)').test(line))throw Error('لإضافة مجموعة أسماء، أرفقي الكشف أولًا أو اكتبي كل موظفة باسمها في سطر مستقل.');
  if((m=line.match(new RegExp('^'+add+'\\s+(?:ال)?(?:فصل|صف)\\s+(.+?)\\s+(?:للمعلم[ةه]|للمدرس[ةه]|لـ?\\s*المعلم[ةه])(?:\\s+(.*))?$')))){
   const classText=clean(m[1]),compact=engine.norm(classText).replace(/\s/g,''),className=/^\d+[مت]\d*$/.test(compact)?compact:classText;
   let tail=clean(m[2]||''),day='',period='',subject='',count='',match;
   const days='(?:الأحد|الاحد|الإثنين|الاثنين|الإثنين|الاثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس)';
   const ps='(?:الأولى|الاولي|الاولى|الأولي|الأول|الاول|الثانية|الثانيه|الثاني|الثالثة|الثالثه|الثالث|الرابعة|الرابعه|الرابع|[1-4١-٤])';
   const dayMatches=[...tail.matchAll(new RegExp('(?:^|\\s)يوم\\s+('+days+')(?=\\s|$)','g'))],periodMatches=[...tail.matchAll(new RegExp('(?:^|\\s)(?:الحصة|الحصه)\\s+('+ps+')(?=\\s|$)','g'))];
   if(dayMatches.length>1||periodMatches.length>1)throw Error('حددي يومًا وحصة واحدة لهذا الطلب.');
   if(dayMatches.length){day=dayMatches[0][1];tail=tail.replace(dayMatches[0][0],' ').trim();}
   if(periodMatches.length){period=periodMatches[0][1];tail=tail.replace(periodMatches[0][0],' ').trim();}
   const amount=splitCount(tail);if(amount){count=amount.count;tail=amount.text;}
   if((match=tail.match(/\s+(?:مادة|المادة|بمادة|بماده)\s+(.+)$/))){subject=clean(match[1]);tail=tail.slice(0,match.index).trim();}
   if(!count){const amount=splitCount(tail);if(amount){count=amount.count;tail=amount.text;}}
   return ['إسناد فصل',className,clean(tail),subject,count,day,period];
  }
  if(new RegExp('^'+add+'\\s+(?:ال)?(?:فصل|صف|ماد[ةه])$').test(line))throw Error('ما اسم الفصل أو المادة التي تريدين إضافتها؟');
  if(new RegExp('^'+add+'\\s+(?:ال)?[إأا]داري[ةه]$').test(line))throw Error('ما اسم الإدارية التي تريدين إضافتها؟');
  if(new RegExp('^'+add+'\\s+(?:ال)?معلم[ةه]$').test(line))throw Error('ما اسم المعلمة التي تريدين إضافتها؟');
  if((m=line.match(new RegExp('^'+add+'\\s+(?:ال)?[إأا]داري[ةه]\\s+(.+)$')))){
   let rest=m[1].replace(/^(?:اسمها|باسم|الاسم)\s+/,'').trim(),dept='',part;
   if((part=rest.match(/(?:\s+|[,،/]\s*)و?(?:في\s+|بـ?\s*)?(?:قسمها|القسم|قسم)\s*[:=]?\s+(.+)$/))){dept=clean(part[1]);rest=rest.slice(0,part.index).trim();}
   const data=rest.split(/\s*[,،/]\s*/).map(clean);return ['إضافة إدارية',data[0],dept||data[1]||''];
  }
  if((m=line.match(new RegExp('^'+del+'\\s+(?:ال)?[إأا]داري[ةه]\\s+(.+)$'))))return ['حذف إدارية',clean(m[1])];
  if((m=line.match(new RegExp('^'+add+'\\s+(?:ال)?(فصل|صف|ماد[ةه])\\s+(.+)$'))))return [/ماد/.test(m[1])?'إضافة مادة':'إضافة فصل',clean(m[2].replace(/^(?:باسم|اسمه|اسمها|يسمى|اسم)\s+/,''))];
  if((m=line.match(new RegExp('^'+add+'\\s+(?:(?:ال)?معلم[ةه]\\s+)?(.+)$')))&&!/[|]/.test(line)){
   // Leave documented quoted speech to the original parser.
   if(/«.*».*تخصصها.*«/.test(line))return null;
   let rest=m[1].replace(/^(?:اسمها|باسم|الاسم)\s+/,''),quota,dept='',match;
   if((match=rest.match(/(?:\s+|[,،/]\s*)و?(?:نصابها|نصاب|النصاب|بنصاب)\s*[:=]?\s*(.+)$/))){quota=number(match[1]);if(quota===null)throw Error('كم حصة نصاب المعلمة أسبوعيًا؟ اكتبي عددًا من صفر إلى ٢٠.');rest=rest.slice(0,match.index).trim()}
   if((match=rest.match(/(?:\s+|[,،/]\s*)و?(?:في\s+)?(?:قسمها|تخصصها|قسم|تخصص|القسم|التخصص)\s*[:=]?\s*(.+)$/))){dept=clean(match[1]);rest=rest.slice(0,match.index).trim()}
   if(!dept&&quota===undefined&&!/[,،/]/.test(rest)){const item=splitCount(rest);if(item){const labels=[...(context.subjects||[]).map(v=>typeof v==='string'?v:v.name),...(context.rows||[]).map(r=>r.dept)].filter(Boolean);const candidates=labels.flatMap(label=>{const base=norm(label).replace(/\s+(الكريم|الشريف|النبويه)$/,'').replace(/^ال/,'');return [label,base,'ال'+base,...(base==='حديث'?['الحديث الشريف','حديث شريف']:base==='قران'?['القرآن الكريم','قرآن كريم']:[])].map(alias=>({label,alias}))}).filter(x=>norm(item.text).endsWith(' '+norm(x.alias))).sort((a,b)=>b.alias.split(/\s+/).length-a.alias.split(/\s+/).length);if(candidates.length){const found=candidates[0];rest=item.text.split(/\s+/).slice(0,-found.alias.split(/\s+/).length).join(' ');dept=found.label;quota=item.count}}}
   const parts=rest.split(/\s*[,،/]\s*/).map(clean);
   if(parts.length>1){if(parts.length>3)throw Error('لم أميّز بيانات المعلمة. اكتبي الاسم، ثم القسم، ثم النصاب إن رغبتِ.');rest=parts[0];dept=dept||parts[1]||'';if(parts[2]&&!quota){quota=number(parts[2]);if(quota===null)throw Error('ما نصاب المعلمة بالأرقام؟')}}
   const name=clean(rest.replace(/[,،/]\s*$/,''));if(!name||/[0-9٠-٩۰-۹]|\s(?:قسم|تخصص|نصاب|حصص|وزع)\s/.test(name))return null;
   if(quota!==undefined)return ['إضافة معلمة',name,dept,quota];if(dept)return ['إضافة معلمة',name,dept];return ['إضافة معلمة',name];
  }
  if((m=line.match(new RegExp('^'+del+'\\s+(?:(?:ال)?معلم[ةه]\\s+)?(.+)$')))){
   if(/^(?:كل|جميع)\s|^(?:الجدول|جدول)$/.test(m[1])){if(/^(?:الجدول|جدول)$/.test(m[1]))return ['تفريغ الجدول'];throw Error('حددي اسم معلمة واحدة للحذف، حتى لا تُحذف أسماء أخرى بالخطأ.')}
   if(/^(?:فصل|صف|مادة|ماده)\s/.test(m[1]))return null;
   return [/^(?:المعلمة|معلمة|معلمه)\s/.test(line.replace(new RegExp('^'+del+'\\s+'),''))?'حذف معلمة':'حذف موظفة',clean(m[1].replace(/^(?:الموظفة|موظفة)\s+/,''))];
  }
  if((m=line.match(/^(?:(?:حدد|حددي|خلي|خل|اجعل)\s+)?نصاب\s+(.+)$/))){const item=splitCount(m[1]);if(item){let name=clean(item.text.replace(/^(?:المعلمة|معلمة)\s+/,''));const dept=name.replace(/^(?:القسم|قسم|معلمات قسم|معلمات)\s+/,''),isDept=dept!==name||(context.rows||[]).some(r=>norm(String(r.dept||'').replace(/^قسم\s+/,''))===norm(dept));return [isDept?'نصاب القسم':'نصاب',isDept?dept:name,item.count]}}
  if((m=line.match(/^(.+?)\s+نصاب(?:ها|ه)?\s+(.+)$/))){const n=number(m[2]);if(n!==null){const name=m[1].replace(/^(?:القسم|قسم)\s+/,''),dept=name!==m[1]||(context.rows||[]).some(r=>norm(r.dept)===norm(name));return [dept?'نصاب القسم':'نصاب',name,n]}}
  if((m=line.match(/^(?:غير|غيّر|عدل|عدّل)\s+تخصص\s+(?:المعلمة\s+)?(.+?)\s+(?:إلى|الى)\s+(.+)$/)))return ['تخصص',clean(m[1]),clean(m[2])];
  if((m=line.match(/^(?:ثبت|ثبتي)\s+حصص\s+(?:المعلمة\s+)?(.+)$/)))return ['تثبيت معلمة',clean(m[1])];
  if((m=line.match(/^(?:أعد|اعد|أعيدي|اعيدي)\s+توزيع\s+حصص\s+(?:المعلمة\s+)?(.+?)(?:\s+(?:لغيابها|لانتقالها|بسبب غيابها))?$/)))return ['إعادة توزيع',clean(m[1])];
  // Distribution names are resolved later against current rows, materials and classes.
  if((m=line.match(/^(?:وزع|وزعي|وزّع)\s+(?:حصص\s+)?(.+)$/))){
   if(/حسب تخصصاتهن/.test(line))return null;
   const item=splitCount(m[1].replace(/\s+حسب\s+(?:التخصص|التخصص والنصاب|تخصصاتهن وأنصبتهن)$/,''));if(!item)return null;
   let body=item.text,match;
   if((match=body.match(/^(.+?)\s+(?:على|لـ?|ل)\s*(?:المعلمة\s+)?(.+?)\s+(?:في|على|للفصل|لفصل)\s+(?:الفصل\s+|فصل\s+)?(.+)$/)))return ['وزع',clean(match[2]),clean(match[1]),clean(match[3]),item.count];
   if((match=body.match(/^(.+?)\s+(?:على|للفصل|لفصل)\s+(?:الفصل\s+|فصل\s+)?(.+)$/)))return ['توزيع تلقائي',clean(match[1]),clean(match[2]),item.count];
  }
  return null;
 }
 const api={parse,splitCommands,splitCount,number,norm,canonical};if(typeof module==='object'&&module.exports)module.exports=api;else root.DQLanguage=api;
})(typeof window==='object'?window:globalThis);
