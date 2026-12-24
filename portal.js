'use strict';
const $=id=>document.getElementById(id),esc=DQMC.escape;
let state=null,selectedGov=null,accountContext=null,accounts=[],editingVersion=null,busy=false;
const scopes={schedule:'الجدول الدراسي',daily:'الجدول اليومي',teachers:'المعلمات',admins:'الإداريات',subjects:'المواد',reserve:'الاحتياط',staffMovement:'حركة الدوام',leaves:'حصر الإجازات',leaveLedger:'ملخص الإجازات'};
const labels={general:'الإدارة العامة',governor:'إدارة المحافظة',center:'المركز'};
function notice(message,error=false){$('notice').textContent=message;$('notice').className=error?'error':'ok'}
async function run(fn){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn()}catch(e){
 if(e.message==='SESSION_CHANGED')return;
 let msg=DQMC.message(e);if(/dqmc_hub_|PGRST202|Could not find the function/.test(e.message))msg='يلزم تثبيت تحديث المحافظات في قاعدة بيانات المراكز أولًا. لم تتغير بياناتك.';
 notice(msg,true);if(e.message.includes('SESSION_EXPIRED')){sessionStorage.removeItem('dqmc:token');$('dashboard').hidden=$('accountPanel').hidden=true;$('login').hidden=false;document.body.classList.add('login-view')}
 }finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}}
const rpc=(name,args={})=>DQMC.rpc(name,{p_token:DQMC.token(),...args});
async function load(){state=await rpc('dqmc_hub_state');$('login').hidden=true;$('dashboard').hidden=false;document.body.classList.remove('login-view');$('identity').textContent=state.username+' — '+labels[state.role];render();}
function render(){
 const gov=state.governorates.find(g=>g.id===selectedGov);if(!gov)selectedGov=null;
 $('addGovernorate').hidden=state.role!=='general';$('addCenter').hidden=state.role!=='governor'||!selectedGov;$('back').hidden=!selectedGov;
 $('heading').textContent=gov?gov.name+' — المراكز':'المحافظات';
 $('help').textContent=state.role==='general'?'منح حسابات المحافظات وتحديث بيانات دخولها.':state.role==='governor'?'إدارة حسابات المراكز وكلمات مرورها، والاطلاع على الجداول.':'اختاري المركز للدخول إلى جدول الحصص.';
 $('governorates').hidden=!!selectedGov;$('centers').hidden=!selectedGov;
 $('governorates').innerHTML=state.governorates.map(g=>`<article class="card"><small>محافظة</small><h3>${esc(g.name)}</h3><div class="toolbar">${state.role==='general'?`<button data-gov-accounts="${g.id}">منح صلاحية المحافظة</button><button class="secondary" data-gov-edit="${g.id}">تعديل الاسم</button>`:`<button data-gov="${g.id}">عرض المراكز ←</button>`}</div></article>`).join('')||'<p>لا توجد محافظة مرتبطة بحسابك.</p>';
 $('centers').innerHTML=state.centers.filter(c=>c.governorate_id===selectedGov).map(c=>`<article class="card"><small>مركز</small><h3>${esc(c.name)}</h3><p class="muted">${esc(c.footer||'')}</p><div class="toolbar"><button data-open="${c.id}">${state.role==='governor'?'عرض الجدول':'فتح المركز'} ←</button>${c.can_manage?`<button class="secondary" data-center-accounts="${c.id}">الحسابات وكلمات المرور</button>`:''}${state.role==='governor'?`<button class="secondary" data-center-edit="${c.id}">بيانات المركز</button>`:''}</div></article>`).join('')||'<p>لا توجد مراكز في هذه المحافظة.</p>';
}
$('loginForm').onsubmit=e=>{e.preventDefault();run(async()=>{const r=await DQMC.rpc('dqmc_login',{p_user:$('username').value.trim(),p_password:$('password').value});sessionStorage.setItem('dqmc:token',r.token);$('password').value='';await load();notice('تم الدخول')})};
$('logout').onclick=()=>run(async()=>{await rpc('dqmc_logout');sessionStorage.removeItem('dqmc:token');location.reload()});
$('refresh').onclick=()=>run(load);$('back').onclick=()=>{selectedGov=null;render()};
function editGov(g){editingVersion=g?.version??null;$('governorateId').value=g?.id||'';$('governorateName').value=g?.name||'';$('governorateDialog').showModal()}
$('addGovernorate').onclick=()=>editGov(null);
$('governorateForm').onsubmit=e=>{e.preventDefault();run(async()=>{await rpc('dqmc_hub_save_governorate',{p_id:$('governorateId').value||null,p_name:$('governorateName').value.trim(),p_expected_version:editingVersion});$('governorateDialog').close();await load();notice('حُفظت المحافظة')})};
$('governorates').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.gov){selectedGov=b.dataset.gov;render()}if(b.dataset.govEdit)editGov(state.governorates.find(g=>g.id===b.dataset.govEdit));if(b.dataset.govAccounts)run(()=>openAccounts({governorate:state.governorates.find(g=>g.id===b.dataset.govAccounts),center:null}))};
function editCenter(c){editingVersion=c?.version??null;$('centerId').value=c?.id||'';$('centerName').value=c?.name||'';$('centerShort').value=c?.short_name||'';$('centerFooter').value=c?.footer||'';$('centerDialog').showModal()}
$('addCenter').onclick=()=>editCenter(null);
$('centers').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.open)location.href='app.html?center='+encodeURIComponent(b.dataset.open);if(b.dataset.centerEdit)editCenter(state.centers.find(c=>c.id===b.dataset.centerEdit));if(b.dataset.centerAccounts){const c=state.centers.find(c=>c.id===b.dataset.centerAccounts);run(()=>openAccounts({center:c,governorate:state.governorates.find(g=>g.id===c.governorate_id)}))}};
$('centerForm').onsubmit=e=>{e.preventDefault();run(async()=>{await rpc('dqmc_hub_save_center',{p_governorate:selectedGov,p_id:$('centerId').value||null,p_name:$('centerName').value.trim(),p_short_name:$('centerShort').value.trim(),p_footer:$('centerFooter').value.trim(),p_expected_version:editingVersion});$('centerDialog').close();await load();notice('حُفظ المركز')})};
async function openAccounts(ctx){accountContext=ctx;accounts=await rpc('dqmc_hub_accounts',{p_governorate:ctx.governorate.id,p_center:ctx.center?.id||null});$('dashboard').hidden=true;$('accountPanel').hidden=false;$('accountsHeading').textContent='الحسابات — '+(ctx.center?.name||ctx.governorate.name);$('accountsHelp').textContent=ctx.center?'منح الصلاحيات وتحديث كلمات المرور.':'حسابات مسؤولي المحافظة.';
 $('accountList').innerHTML=accounts.map(a=>`<div class="account-row"><div><b>${esc(a.username)}</b><p>${ctx.center?({admin:'مسؤول المركز',edit:'إدارية',view:'اطلاع فقط'}[a.role]||''):'مسؤول المحافظة'}</p></div>${a.editable?`<button class="secondary" data-account="${a.id}">تعديل الصلاحية / كلمة المرور</button>`:'<span>حسابك الحالي</span>'}</div>`).join('')||'<p>لم تُمنح حسابات بعد.</p>';
}
$('closeAccounts').onclick=()=>{$('accountPanel').hidden=true;$('dashboard').hidden=false;accountContext=null;render()};
function editAccount(a){editingVersion=a?.version??null;$('accountId').value=a?.id||'';$('accountName').value=a?.username||'';$('accountPassword').value='';const locked=a?.credentials_editable===false;$('accountName').readOnly=locked;$('accountPassword').disabled=locked;$('accountPassword').required=!a;$('centerRoleFields').hidden=!accountContext.center;$('accountRole').value=a?.role||'admin';$('scopeFields').innerHTML=Object.entries(scopes).map(([k,v])=>`<label class="check"><input type="checkbox" value="${k}" ${(a?.scopes||[]).includes(k)?'checked':''}>${v}</label>`).join('');updateScopes();$('accountHelp').textContent=locked?'هذا الحساب مشترك مع جهة أخرى؛ بيانات دخوله محفوظة لدى الجهة المسؤولة عنه.':'تغيير كلمة المرور يطلب تسجيل الدخول مجددًا، وتبقى بيانات المركز كما هي.';$('accountDialog').showModal()}
function updateScopes(){$('scopeFields').hidden=$('accountRole').value!=='edit'}$('accountRole').onchange=updateScopes;
$('addAccount').onclick=()=>editAccount(null);$('accountList').onclick=e=>{const b=e.target.closest('[data-account]');if(b)editAccount(accounts.find(a=>a.id===b.dataset.account))};
$('accountForm').onsubmit=e=>{e.preventDefault();run(async()=>{await rpc('dqmc_hub_save_account',{p_governorate:accountContext.governorate.id,p_center:accountContext.center?.id||null,p_id:$('accountId').value||null,p_username:$('accountName').value.trim(),p_password:$('accountPassword').value,p_role:$('accountRole').value,p_scopes:[...$('scopeFields').querySelectorAll('input:checked')].map(i=>i.value),p_expected_version:editingVersion});$('accountPassword').value='';$('accountDialog').close();await openAccounts(accountContext);notice('حُفظ الحساب')})};
$('accountDialog').addEventListener('close',()=>{$('accountPassword').value=''});
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>$(b.dataset.close).close();
if(DQMC.token())run(async()=>{await load();const centerId=new URLSearchParams(location.search).get('center');if(new URLSearchParams(location.search).get('permissions')==='1'&&centerId){const center=state.centers.find(c=>c.id===centerId);if(center?.can_manage){selectedGov=center.governorate_id;await openAccounts({center,governorate:state.governorates.find(g=>g.id===selectedGov)})}}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
