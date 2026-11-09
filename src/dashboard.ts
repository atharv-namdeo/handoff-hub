export const dashboardHtml = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Handoff Hub</title>
<style>
:root{--bg:#fff;--fg:#1a1a1a;--mut:#666;--card:#f5f5f7;--line:#ddd;--acc:#2f6fed;--btn:#2f6fed;--btnfg:#fff;--bad:#c62828}
@media(prefers-color-scheme:dark){:root{--bg:#141416;--fg:#eee;--mut:#9a9aa2;--card:#1e1e22;--line:#333;--acc:#6b9bff;--btn:#4a7de0;--bad:#ef6a6a}}
*{box-sizing:border-box}body{background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif;max-width:920px;margin:0 auto;padding:16px}
h1{font-size:20px;margin:0}h2{font-size:17px;margin:22px 0 8px}h3{font-size:15px;margin:16px 0 6px}
header{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px 14px;margin:10px 0}
.meta{color:var(--mut);font-size:13px}.tag{display:inline-block;border:1px solid var(--line);border-radius:99px;padding:0 8px;font-size:12px}
b.k{color:var(--acc)}input,textarea,select{padding:8px;width:100%;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:6px;font:inherit}
textarea{min-height:140px;font-family:ui-monospace,monospace;font-size:13px}
button{background:var(--btn);color:var(--btnfg);border:0;border-radius:6px;padding:8px 14px;font:inherit;cursor:pointer}
button.ghost{background:transparent;color:var(--fg);border:1px solid var(--line)}button.bad{background:transparent;color:var(--bad);border:1px solid var(--line)}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.row>input,.row>select{flex:1;min-width:140px;width:auto}
code,pre.code{background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:2px 6px;font-size:13px;word-break:break-all}
pre.code{display:block;padding:8px;white-space:pre-wrap}a{color:var(--acc)}.err{color:var(--bad)}
</style>
<header><h1>Handoff Hub</h1><div id=who class=row></div></header>
<div id=app>Loading...</div>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="/config.js"></script>
<script>
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const supa=window.supabase.createClient(CFG.url,CFG.anon);
let session=null,pid=new URLSearchParams(location.search).get('p'),joinCode=new URLSearchParams(location.search).get('join'),flash='',revealed=null;

async function api(path,opts={}){
  const r=await fetch('/api'+path,{method:opts.method||'GET',headers:{'content-type':'application/json',authorization:'Bearer '+session.access_token},body:opts.body?JSON.stringify(opts.body):undefined});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||('HTTP '+r.status));
  return d;
}
const go=p=>{pid=p;history.replaceState(null,'',p?'/?p='+p:'/');render()};
const say=m=>{flash=m};

async function render(){
  if(!session){
    $('#who').innerHTML='';
    app.innerHTML='<div class=card><p>Shared context for teams using different AI coding tools. Each AI reads the latest handoffs before it starts and writes one when it finishes.</p><button id=login>Sign in with GitHub</button></div>';
    $('#login').onclick=()=>supa.auth.signInWithOAuth({provider:'github',options:{redirectTo:location.href}});
    return;
  }
  $('#who').innerHTML='<span class=meta>'+esc(session.user.user_metadata?.user_name||session.user.email||'')+'</span><button class=ghost id=out>Sign out</button>';
  $('#out').onclick=async()=>{await supa.auth.signOut();session=null;render()};
  try{
    if(joinCode){const code=joinCode;joinCode=null;const j=await api('/join',{method:'POST',body:{code}});return go(j.id)}
    app.innerHTML=pid?await projectView():await listView();
    bind();
  }catch(e){app.innerHTML='<p class=err>'+esc(e.message)+'</p><button class=ghost id=home>Back</button>';$('#home').onclick=()=>go(null)}
}

async function listView(){
  const ps=await api('/projects');
  return (flash?'<p class=err>'+esc(flash)+'</p>':'')+'<h2>Your projects</h2>'
   +(ps.map(p=>'<div class=card><a href="#" data-open="'+esc(p.id)+'">'+esc(p.name)+'</a> <span class=tag>'+esc(p.role)+'</span></div>').join('')||'<p class=meta>No projects yet.</p>')
   +'<h3>New project</h3><div class=row><input id=pname placeholder="Project name"><button id=mk>Create</button></div>';
}

async function projectView(){
  const d=await api('/projects/'+pid),L=d.me.role==='leader',p=d.project;
  const toks=await api('/projects/'+pid+'/tokens');
  const memOpts=d.members.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.display_name)+'</option>').join('');
  const f=(k,v)=>v?'<div><b class=k>'+k+':</b> '+esc(v)+'</div>':'';
  const tasks=d.tasks.map(t=>'<div class=card><span class=tag>'+esc(t.status)+'</span> #'+t.id+' '+esc(t.title)+' <span class=meta>'+esc(t.assignee||'unassigned')+(t.repo?' - '+esc(t.repo):'')+'</span>'
    +(t.details?'<div class=meta>'+esc(t.details)+'</div>':'')
    +((L||t.assignee_id===d.me.id)?'<div class=row style="margin-top:6px"><select data-status="'+t.id+'">'+['todo','doing','review','blocked','done'].map(s=>'<option'+(s===t.status?' selected':'')+'>'+s+'</option>').join('')+'</select>'
      +(L?'<select data-assign="'+t.id+'"><option value="">unassigned</option>'+d.members.map(m=>'<option value="'+esc(m.id)+'"'+(m.id===t.assignee_id?' selected':'')+'>'+esc(m.display_name)+'</option>').join('')+'</select>':'')+'</div>':'')+'</div>').join('');
  return '<p><a href="#" id=back>All projects</a></p><h2>'+esc(p.name)+' <span class=meta>PRD v'+p.prd_version+'</span></h2>'
   +(flash?'<p class=err>'+esc(flash)+'</p>':'')
   +'<h3>PRD</h3>'+(L?'<textarea id=prd>'+esc(p.prd)+'</textarea><div class=row style="margin-top:6px"><button id=saveprd>Save PRD</button></div>':'<div class=card><pre style="white-space:pre-wrap;margin:0;font:inherit">'+esc(p.prd||'(none yet)')+'</pre></div>')
   +'<h3>Tasks</h3>'+(tasks||'<p class=meta>No tasks.</p>')
   +(L?'<div class=card><div class=row><input id=ttitle placeholder="Task title"><select id=tassign><option value="">unassigned</option>'+memOpts+'</select></div><div class=row style="margin-top:6px"><input id=trepo placeholder="repo (optional)"><input id=tdet placeholder="details / acceptance criteria"><button id=addtask>Add</button></div></div>':'')
   +'<h3>Timeline</h3>'+(d.handoffs.map(h=>'<div class=card><div class=meta>#'+h.id+' '+esc(h.member_name)+' ('+esc(h.tool||'?')+') '+esc(new Date(h.created_at).toLocaleString())+(h.repo?' - '+esc(h.repo):'')+(h.redactions?' - '+h.redactions+' redacted':'')+'</div>'
     +f('Done',h.summary)+f('Decisions',h.decisions)+f('Rejected',h.rejected)+f('In progress',h.in_progress)+f('Next',h.next_steps)+f('Gotchas',h.gotchas)+f('Links',h.refs)+'</div>').join('')||'<p class=meta>No handoffs yet. Connect an AI below.</p>')
   +'<h3>Members</h3><p>'+d.members.map(m=>esc(m.display_name)+' <span class=tag>'+esc(m.role)+'</span>').join(' ')+'</p>'
   +(L?'<div class=row><button class=ghost id=invite>Create invite link</button></div><div id=invout></div>':'')
   +'<h3>Connect your AI</h3><div class=card>'
   +(revealed?'<p><b>Copy these now. They will not be shown again.</b></p><p class=meta>Claude Code / Cursor / VS Code (MCP):</p><pre class=code>claude mcp add --transport http handoff '+esc(revealed.mcp_url)+' --header "Authorization: Bearer '+esc(revealed.token)+'"</pre><p class=meta>ChatGPT / Gemini web (give this link to the AI):</p><pre class=code>'+esc(revealed.web_link)+'</pre>':'<p class=meta>Create a token, then add it to your AI tool. Add this line to your repo AGENTS.md / CLAUDE.md: "At session start call get_context; before finishing call write_handoff with decisions and why."</p>')
   +'<div class=row><button id=newtok>Create token</button></div>'
   +toks.map(t=>'<div class=row style="margin-top:6px"><code>'+esc(t.prefix)+'...</code> <span class=meta>'+esc(t.label)+'</span><button class=bad data-revoke="'+esc(t.id)+'">Revoke</button></div>').join('')+'</div>';
}

function bind(){
  const run=fn=>async e=>{e.preventDefault?.();try{flash='';await fn(e)}catch(x){say(x.message)}render()};
  document.querySelectorAll('[data-open]').forEach(a=>a.onclick=run(()=>{pid=a.dataset.open;history.replaceState(null,'','/?p='+pid)}));
  $('#mk')&&($('#mk').onclick=run(async()=>{const r=await api('/projects',{method:'POST',body:{name:$('#pname').value}});pid=r.id;history.replaceState(null,'','/?p='+pid)}));
  $('#back')&&($('#back').onclick=run(()=>{pid=null;revealed=null;history.replaceState(null,'','/')}));
  $('#saveprd')&&($('#saveprd').onclick=run(()=>api('/projects/'+pid+'/prd',{method:'PUT',body:{prd:$('#prd').value}})));
  $('#addtask')&&($('#addtask').onclick=run(()=>api('/projects/'+pid+'/tasks',{method:'POST',body:{title:$('#ttitle').value,repo:$('#trepo').value,details:$('#tdet').value,assignee_id:$('#tassign').value||null}})));
  document.querySelectorAll('[data-status]').forEach(s=>s.onchange=run(()=>api('/projects/'+pid+'/tasks/'+s.dataset.status,{method:'PATCH',body:{status:s.value}})));
  document.querySelectorAll('[data-assign]').forEach(s=>s.onchange=run(()=>api('/projects/'+pid+'/tasks/'+s.dataset.assign,{method:'PATCH',body:{assignee_id:s.value||null}})));
  $('#invite')&&($('#invite').onclick=async()=>{try{const r=await api('/projects/'+pid+'/invites',{method:'POST'});$('#invout').innerHTML='<p>Send this link (valid 7 days):</p><pre class=code>'+esc(location.origin+'/?join='+r.code)+'</pre>'}catch(x){say(x.message)}});
  $('#newtok')&&($('#newtok').onclick=run(async()=>{revealed=await api('/projects/'+pid+'/tokens',{method:'POST',body:{}})}));
  document.querySelectorAll('[data-revoke]').forEach(b=>b.onclick=run(()=>api('/projects/'+pid+'/tokens/'+b.dataset.revoke,{method:'DELETE'})));
}

supa.auth.onAuthStateChange((_e,s)=>{const had=!!session;session=s;if(!had||!s)render()});
supa.auth.getSession().then(({data})=>{session=data.session;render()});
</script></html>`;
