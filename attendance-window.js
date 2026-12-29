/* Kuwait workday: next calendar day opens at 19:00; current day closes at 17:00. */
(function(root){'use strict';
 function windowAt(now=new Date()){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuwait',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now),p=Object.fromEntries(parts.map(x=>[x.type,x.value])),hour=Number(p.hour),base=p.year+'-'+p.month+'-'+p.day,d=new Date(base+'T12:00:00Z');
  if(hour>=19)d.setUTCDate(d.getUTCDate()+1);const date=d.toISOString().slice(0,10),weekend=[5,6].includes(d.getUTCDay());return {date,hour,weekend,open:!weekend&&(hour<17||hour>=19)};
 }
 const api={windowAt};if(typeof module==='object')module.exports=api;else root.DQAttendanceWindow=api;
})(typeof globalThis==='object'?globalThis:this);
