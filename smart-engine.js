/* Deterministic constraint solver. No network, no generated lessons, no hidden changes. */
(function(root){'use strict';
 const copy=v=>JSON.parse(JSON.stringify(v));
 const norm=v=>String(v??'').normalize('NFKC').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[\u064b-\u065f\u0670]/g,'').replace(/\s+/g,' ').trim();
 const days=['الاحد','الاثنين','الثلاثاء','الاربعاء','الخميس'];
 const periods=['الاولي','الثانيه','الثالثه','الرابعه'];
 const number=v=>Number(norm(v));
 const day=v=>{const n=days.indexOf(norm(v).replace(/^يوم\s+/,''));if(n<0)throw Error('اليوم غير معروف: '+v);return n};
 const period=v=>{let t=norm(v).replace(/^الحصه\s+/,'').replace(/ة/g,'ه');let p=periods.indexOf(t);if(p<0)p=number(t)-1;if(!Number.isInteger(p)||p<0||p>3)throw Error('الحصة يجب أن تكون من ١ إلى ٤');return p};
 function parse(text,teachers){
  const rules={lessons:[],blocks:[],limits:[]},errors=[];
  function teacher(name){const exact=teachers.map((t,i)=>({t,i})).filter(x=>norm(x.t.name)===norm(name));if(exact.length!==1)throw Error('اسم المعلمة غير موجود أو مكرر: '+name);return exact[0].i}
  text.split(/\r?\n/).forEach((raw,i)=>{const line=raw.trim();if(!line)return;try{
   let p=line.split('|').map(x=>x.trim()),match;
   if(p.length===1){
    if((match=line.match(/^المعلمة\s+«([^»]+)»\s+تدرس\s+«([^»]+)»\s+للفصل\s+«([^»]+)»\s+بعدد\s+([٠-٩۰-۹0-9]+)$/)))p=['وزع',match[1],match[2],match[3],match[4]];
    else if((match=line.match(/^المعلمة\s+«([^»]+)»\s+لا\s+تداوم\s+يوم\s+(.+)$/)))p=['منع',match[1],match[2],'الكل'];
    else throw Error('صيغة غير مفهومة؛ استخدمي النموذج أو إحدى الصيغ الموضحة');
   }
   if(norm(p[0])==='وزع'&&p.length===5){const count=number(p[4]);if(!Number.isInteger(count)||count<1||count>20)throw Error('عدد الحصص من ١ إلى ٢٠');if(!p[2]||!p[3])throw Error('المادة والفصل مطلوبان');rules.lessons.push({teacher:teacher(p[1]),subject:p[2],className:p[3],count})}
   else if(norm(p[0])==='منع'&&p.length===4){const d=p[2]==='الكل'?null:day(p[2]),ps=p[3]==='الكل'?[0,1,2,3]:p[3].split(/[,،]/).map(period);rules.blocks.push({teacher:teacher(p[1]),days:d===null?[0,1,2,3,4]:[d],periods:ps})}
   else if(norm(p[0])==='حد يومي'&&p.length===3){const max=number(p[2]);if(!Number.isInteger(max)||max<1||max>4)throw Error('الحد اليومي من ١ إلى ٤');rules.limits.push({teacher:teacher(p[1]),max})}
   else if(norm(p[0])==='تثبيت'&&p.length===6){rules.lessons.push({teacher:teacher(p[1]),subject:p[2],className:p[3],count:1,fixed:day(p[4])*4+period(p[5])})}
   else throw Error('صيغة غير مفهومة؛ لم يُتجاهل هذا السطر');
  }catch(e){errors.push('السطر '+(i+1)+': '+e.message)}});
  return {rules,errors};
 }
 function solve(input){
  const source=copy(input.rows),rules=copy(input.rules||{}),size=20,out=copy(source),tasks=[],fixed=[],limits=new Map(),blocked=new Set(),occupied=new Map(),loads=source.map(()=>[0,0,0,0,0]);
  const classes=t=>[...new Set(input.classKeys(t).filter(Boolean))];
  const fail=message=>({ok:false,message});
  for(let r=0;r<source.length;r++){if(!Array.isArray(source[r].slots)||source[r].slots.length!==size)return fail('شكل جدول المعلمة غير صالح: '+source[r].name);out[r].slots=Array(size).fill('')}
  const validTeacher=r=>Number.isInteger(r)&&r>=0&&r<source.length;
  for(const b of rules.blocks||[]){if(!validTeacher(b.teacher)||!Array.isArray(b.days)||!Array.isArray(b.periods))return fail('منع غير صالح');for(const d of b.days)for(const p of b.periods){if(!Number.isInteger(d)||d<0||d>4||!Number.isInteger(p)||p<0||p>3)return fail('منع خارج أيام أو حصص الجدول');blocked.add(b.teacher+':'+(d*4+p))}}
  for(const l of rules.limits||[]){if(!validTeacher(l.teacher)||!Number.isInteger(l.max)||l.max<1||l.max>4)return fail('حد يومي غير صالح');limits.set(l.teacher,Math.min(limits.get(l.teacher)||4,l.max))}
  for(let r=0;r<source.length;r++)for(let s=0;s<size;s++){const text=source[r].slots[s];if(!text)continue;const keys=classes(text),task={teacher:r,text,keys,original:s};
   if(input.rearrange&&keys.length&&!input.isLocked?.(text))tasks.push(task);else fixed.push({...task,fixed:s});
  }
  for(const l of rules.lessons||[]){if(!validTeacher(l.teacher)||!l.subject?.trim()||!l.className?.trim()||!Number.isInteger(l.count)||l.count<1||l.count>20)return fail('بيانات توزيع غير صالحة');
   const text=l.subject.trim()+' — '+l.className.trim(),keys=classes(text);
   if(!keys.length)return fail('الفصل غير معروف: '+l.className+'؛ أضيفيه إلى فصول الجدول أولًا');
   if(l.fixed!==undefined&&(!Number.isInteger(l.fixed)||l.fixed<0||l.fixed>=size||l.count!==1))return fail('موعد التثبيت غير صالح');
   for(let n=0;n<l.count;n++){const t={teacher:l.teacher,text,keys};if(l.fixed!==undefined)fixed.push({...t,fixed:l.fixed});else tasks.push(t)}
  }
  if(tasks.length+fixed.length>source.length*size)return fail('عدد الحصص يتجاوز سعة الجدول');
  const fits=(t,s)=>!out[t.teacher].slots[s]&&!blocked.has(t.teacher+':'+s)&&loads[t.teacher][Math.floor(s/4)]<(limits.get(t.teacher)||4)&&t.keys.every(k=>!occupied.has(s+':'+k));
  function place(t,s,put){out[t.teacher].slots[s]=put?t.text:'';loads[t.teacher][Math.floor(s/4)]+=put?1:-1;for(const k of t.keys)if(put)occupied.set(s+':'+k,true);else occupied.delete(s+':'+k)}
  for(const t of fixed){if(!fits(t,t.fixed))return fail('تعارض في حصة مثبتة أو مع شرط منع/حد يومي: '+source[t.teacher].name+' — '+t.text);place(t,t.fixed,true)}
  let nodes=0,limited=false;const started=Date.now(),maxNodes=input.maxNodes??150000;
  function search(todo){if(!todo.length)return true;if(++nodes>maxNodes||Date.now()-started>2000){limited=true;return false}
   let chosen=0,options=null;
   for(let i=0;i<todo.length;i++){const choices=[];for(let s=0;s<size;s++)if(fits(todo[i],s))choices.push(s);if(!choices.length)return false;if(!options||choices.length<options.length){chosen=i;options=choices;if(choices.length===1)break}}
   const t=todo[chosen],remaining=todo.slice(0,chosen).concat(todo.slice(chosen+1));
   options.sort((a,b)=>(a===t.original?-100:loads[t.teacher][a>>2]*4+a%4)-(b===t.original?-100:loads[t.teacher][b>>2]*4+b%4));
   for(const s of options){place(t,s,true);if(search(remaining))return true;place(t,s,false);if(limited)return false}return false;
  }
  if(!search(tasks))return fail(limited?'انتهت مهلة البحث؛ لم تُعتمد نتيجة. قللي الشروط أو الحصص ثم أعيدي المحاولة.':'لا يوجد توزيع يحقق جميع الشروط. راجعي أيام المنع والحصص المثبتة والحد اليومي.');
  const changes=[];out.forEach((r,ri)=>r.slots.forEach((v,si)=>{if(v!==source[ri].slots[si])changes.push({teacher:ri,slot:si,before:source[ri].slots[si],after:v})}));
  return {ok:true,rows:out,changes,nodes};
 }
 const api={norm,parse,solve};if(typeof module==='object'&&module.exports)module.exports=api;else root.DQSmart=api;
})(typeof window==='object'?window:globalThis);
