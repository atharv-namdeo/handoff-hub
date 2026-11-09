export const dashboardHtml = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Handoff Hub</title>
<style>
:root{--bg:#fff;--fg:#1a1a1a;--mut:#666;--card:#f5f5f7;--line:#ddd;--acc:#2f6fed}
@media(prefers-color-scheme:dark){:root{--bg:#141416;--fg:#eee;--mut:#9a9aa2;--card:#1e1e22;--line:#333;--acc:#6b9bff}}
body{background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:0 auto;padding:16px}
h1{font-size:20px}.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px 14px;margin:10px 0}
.meta{color:var(--mut);font-size:13px}.tag{display:inline-block;border:1px solid var(--line);border-radius:99px;padding:0 8px;font-size:12px}
b.k{color:var(--acc)}input{padding:8px;width:100%;box-sizing:border-box;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:6px}
</style>
<h1>Handoff Hub</h1>
<input id=t placeholder="Paste your member token to view the timeline">
<div id=out></div>
<script>
const t=document.getElementById('t'),out=document.getElementById('out');
try{t.value=localStorage.getItem('hh_token')||''}catch(e){}
const esc=s=>String(s==null?'':s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
async function load(){
  if(!t.value)return;
  try{localStorage.setItem('hh_token',t.value)}catch(e){}
  const r=await fetch('/api/timeline?token='+encodeURIComponent(t.value));
  if(!r.ok){out.textContent='Invalid token';return}
  const d=await r.json();
  const f=(k,v)=>v?'<div><b class=k>'+k+':</b> '+esc(v)+'</div>':'';
  out.innerHTML='<h2>'+esc(d.project.name)+' <span class=meta>PRD v'+d.project.prd_version+'</span></h2><h3>Tasks</h3>'
   +(d.tasks.map(x=>'<div class=card><span class=tag>'+esc(x.status)+'</span> #'+x.id+' '+esc(x.title)+' <span class=meta>'+esc(x.assignee||'unassigned')+(x.repo?' - '+esc(x.repo):'')+'</span></div>').join('')||'<p class=meta>No tasks</p>')
   +'<h3>Timeline</h3>'+d.handoffs.map(h=>'<div class=card><div class=meta>#'+h.id+' '+esc(h.member_name)+' ('+esc(h.tool||'?')+') '+esc(h.created_at)+' UTC'+(h.repo?' - '+esc(h.repo):'')+(h.redactions?' - '+h.redactions+' redacted':'')+'</div>'
     +f('Done',h.summary)+f('Decisions',h.decisions)+f('Rejected',h.rejected)+f('In progress',h.in_progress)+f('Next',h.next_steps)+f('Gotchas',h.gotchas)+f('Links',h.refs)+'</div>').join('');
}
t.onchange=load;load();setInterval(load,15000);
</script>`;
