// Dashboard served as one HTML document. The inline script is written with String.raw and builds
// the UI with a hyperscript helper (textContent only), so user-provided text is never parsed as HTML.
export const dashboardHtml = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Handoff Hub</title>
<meta name="description" content="A shared log of what each team member's AI did and why, served to the next AI over MCP.">
<style>
:root{
  --bg:#fbfaf8;--panel:#ffffff;--sunk:#f4f2ee;--line:#e8e4dd;--line2:#d6d0c5;
  --fg:#1f1d1a;--mut:#6f6a62;--faint:#9a948a;
  --acc:#1f6f5c;--accfg:#ffffff;--accsoft:#e7f1ed;--bad:#b3261e;
  --s-todo:#9a948a;--s-doing:#2b6cb0;--s-review:#b7791f;--s-blocked:#c0392b;--s-done:#2f855a;
  --mono:ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace;
  --sans:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;
}
@media (prefers-color-scheme:dark){:root{
  --bg:#141311;--panel:#1a1917;--sunk:#1f1e1b;--line:#2b2925;--line2:#3a3731;
  --fg:#ece8e1;--mut:#a29c91;--faint:#756f65;
  --acc:#62bba2;--accfg:#0e1a16;--accsoft:#1a2a25;--bad:#ef7b72;
  --s-todo:#8a8479;--s-doing:#6aa5e8;--s-review:#d9a441;--s-blocked:#e8766a;--s-done:#5cc08a;
}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:14.5px/1.55 var(--sans);letter-spacing:-.003em}
a{color:inherit}
button,input,select,textarea{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.mono{font-family:var(--mono);font-size:12.5px}
.mut{color:var(--mut)}.faint{color:var(--faint)}

/* buttons + fields */
.btn{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 12px;border-radius:6px;border:1px solid var(--line2);background:var(--panel);cursor:pointer;white-space:nowrap}
.btn:hover{background:var(--sunk)}
.btn.primary{background:var(--acc);border-color:var(--acc);color:var(--accfg);font-weight:550}
.btn.primary:hover{filter:brightness(1.07)}
.btn.ghost{border-color:transparent;background:transparent}
.btn.ghost:hover{background:var(--sunk)}
.btn.danger{color:var(--bad)}
.btn.lg{height:40px;padding:0 18px;font-size:15px}
.btn[disabled]{opacity:.55;cursor:default}
.field{width:100%;height:34px;padding:0 10px;border:1px solid var(--line2);border-radius:6px;background:var(--panel)}
textarea.field{height:auto;padding:9px 10px;line-height:1.5;resize:vertical}
select.field{padding-right:6px}
label.lbl{display:block;font-size:12.5px;color:var(--mut);margin:0 0 5px}
.sel{height:28px;padding:0 6px;border:1px solid var(--line);border-radius:5px;background:var(--panel);font-size:13px;max-width:100%}

/* app shell */
.app{display:grid;grid-template-columns:232px minmax(0,1fr);min-height:100vh}
.side{border-right:1px solid var(--line);background:var(--sunk);padding:14px 10px;display:flex;flex-direction:column;gap:2px;position:sticky;top:0;height:100vh}
.brand{display:flex;align-items:center;gap:9px;padding:4px 8px 14px;font-weight:650;letter-spacing:-.01em;text-decoration:none}
.logo{width:20px;height:20px;flex:none}
.side .sec{font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--faint);padding:10px 8px 4px}
.navlink{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:6px;text-decoration:none;color:var(--mut);cursor:pointer;border:0;background:none;text-align:left;width:100%}
.navlink:hover{background:var(--line)}
.navlink[aria-current=true]{background:var(--panel);color:var(--fg);box-shadow:inset 0 0 0 1px var(--line)}
.navlink span.n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.side .grow{flex:1}
.me{display:flex;align-items:center;gap:8px;padding:8px;border-top:1px solid var(--line);margin-top:8px}
.me .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}
.main{padding:26px clamp(16px,4vw,44px) 80px;max-width:980px;width:100%}
.pagehead{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:4px}
.pagehead h1{font-size:22px;letter-spacing:-.02em;margin:0;font-weight:650}
.chip{font-family:var(--mono);font-size:11.5px;padding:1px 7px;border:1px solid var(--line2);border-radius:99px;color:var(--mut);background:var(--panel)}
.tabs{display:flex;gap:2px;border-bottom:1px solid var(--line);margin:14px 0 22px;overflow-x:auto}
.tab{padding:8px 12px;border:0;background:none;color:var(--mut);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;white-space:nowrap}
.tab:hover{color:var(--fg)}
.tab[aria-current=true]{color:var(--fg);border-bottom-color:var(--acc);font-weight:550}
.tab .ct{margin-left:6px;color:var(--faint);font-size:12px}

/* avatar */
.av{width:26px;height:26px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:11px;font-weight:650;color:#fff;overflow:hidden;background-size:cover}
.av.sm{width:20px;height:20px;font-size:9.5px}

/* timeline */
.log{position:relative;display:flex;flex-direction:column;gap:22px}
.log:before{content:"";position:absolute;left:12px;top:8px;bottom:8px;width:1px;background:var(--line)}
.entry{position:relative;display:grid;grid-template-columns:26px minmax(0,1fr);gap:14px}
.entry .av{position:relative;z-index:1;box-shadow:0 0 0 4px var(--bg)}
.ehead{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px}
.ehead b{font-weight:600}
.ehead time{color:var(--faint);font-size:12.5px}
.tag{font-family:var(--mono);font-size:11.5px;padding:0 6px;border-radius:4px;background:var(--sunk);border:1px solid var(--line);color:var(--mut)}
.sum{white-space:pre-wrap;margin:0 0 10px}
.why{border-left:2px solid var(--acc);background:var(--accsoft);padding:8px 12px;border-radius:0 6px 6px 0;margin:0 0 10px}
.why .k{color:var(--acc)}
.facts{display:grid;grid-template-columns:110px minmax(0,1fr);gap:6px 14px;font-size:13.5px}
.facts .k,.why .k{font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;font-weight:600;color:var(--faint);padding-top:2px}
.why .k{color:var(--acc);display:block;margin-bottom:2px}
.facts .v,.why .v{white-space:pre-wrap;margin:0}
.redact{color:var(--s-review);font-size:12px}

/* tasks */
.board{display:grid;grid-template-columns:repeat(5,minmax(190px,1fr));gap:12px;overflow-x:auto;padding-bottom:6px}
.col h3{font-size:12.5px;font-weight:600;margin:0 0 8px;display:flex;align-items:center;gap:7px;color:var(--mut)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--s-todo);flex:none}
.col .cards{display:flex;flex-direction:column;gap:8px;min-height:40px}
.task{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 11px}
.task .tt{font-weight:550;margin:2px 0 4px;word-break:break-word}
.task .dd{font-size:13px;color:var(--mut);margin:0 0 8px;white-space:pre-wrap;word-break:break-word}
.task .meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px;color:var(--mut)}
.task .ctl{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}
.emptycol{font-size:12.5px;color:var(--faint);padding:6px 2px}

/* generic blocks */
.panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:16px 18px}
.stack{display:flex;flex-direction:column;gap:14px}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.row>.grow{flex:1;min-width:150px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
h2.sh{font-size:15px;margin:26px 0 10px;font-weight:620;letter-spacing:-.01em}
h2.sh:first-child{margin-top:0}
.empty{border:1px dashed var(--line2);border-radius:10px;padding:26px;text-align:center;color:var(--mut)}
.empty b{display:block;color:var(--fg);margin-bottom:4px;font-weight:600}
.code{position:relative;background:var(--sunk);border:1px solid var(--line);border-radius:8px}
.code pre{margin:0;padding:11px 78px 11px 12px;overflow-x:auto;font:12.5px/1.55 var(--mono);white-space:pre-wrap;word-break:break-all}
.code .btn{position:absolute;right:6px;top:6px;height:26px;padding:0 9px;font-size:12.5px}
.step{display:grid;grid-template-columns:26px minmax(0,1fr);gap:14px}
.step .num{width:26px;height:26px;border-radius:50%;border:1px solid var(--line2);display:grid;place-items:center;font:600 12px var(--mono);color:var(--mut);background:var(--panel)}
.step h3{margin:2px 0 8px;font-size:14.5px;font-weight:620}
.warn{background:#fff6e0;border:1px solid #ecd49a;color:#6b4e07;border-radius:8px;padding:9px 12px;font-size:13.5px}
@media (prefers-color-scheme:dark){.warn{background:#2a2312;border-color:#4d3f17;color:#e8cf8a}}
.md h1,.md h2,.md h3{letter-spacing:-.01em;margin:1.1em 0 .4em;line-height:1.3}
.md h1{font-size:19px}.md h2{font-size:16.5px}.md h3{font-size:15px}
.md p{margin:.5em 0}.md ul{margin:.4em 0;padding-left:1.3em}
.md code{font-family:var(--mono);font-size:12.5px;background:var(--sunk);border:1px solid var(--line);padding:0 5px;border-radius:4px}
.md>:first-child{margin-top:0}

/* toast */
.toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:var(--fg);color:var(--bg);padding:9px 14px;border-radius:8px;font-size:13.5px;z-index:50;max-width:calc(100vw - 32px)}
.toast.err{background:var(--bad);color:#fff}

/* landing */
.land{max-width:1040px;margin:0 auto;padding:22px clamp(16px,4vw,40px) 70px}
.lnav{display:flex;justify-content:space-between;align-items:center;padding:6px 0 0}
.hero{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:48px;align-items:center;padding:64px 0 40px}
.hero h1{font-size:clamp(30px,4.4vw,46px);line-height:1.08;letter-spacing:-.03em;margin:0 0 16px;font-weight:680}
.hero p.lead{font-size:17px;color:var(--mut);margin:0 0 24px;max-width:34em}
.works{margin-top:20px;font-size:13px;color:var(--faint)}
.works span{color:var(--mut)}
.sample{border:1px solid var(--line2);border-radius:12px;background:var(--panel);padding:16px 18px}
.sample .cap{font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--faint);margin-bottom:12px}
.flow{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;border-top:1px solid var(--line);padding-top:34px;margin-top:18px}
.flow .n{font:600 12px var(--mono);color:var(--acc);margin-bottom:8px}
.flow h3{font-size:15px;margin:0 0 6px;font-weight:620}
.flow p{margin:0;color:var(--mut);font-size:14px}
.foot{margin-top:56px;padding-top:18px;border-top:1px solid var(--line);font-size:12.5px;color:var(--faint)}

@media (max-width:820px){
  .app{grid-template-columns:1fr}
  .side{position:static;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center;border-right:0;border-bottom:1px solid var(--line);padding:10px}
  .side .sec,.side .grow{display:none}
  .brand{padding:4px 8px}
  .me{border-top:0;margin:0;margin-left:auto;padding:0}
  .hero{grid-template-columns:1fr;gap:32px;padding-top:36px}
  .flow{grid-template-columns:1fr;gap:20px}
  .grid2{grid-template-columns:1fr}
  .facts{grid-template-columns:1fr}
  .facts .k{padding-top:6px}
}
</style>
</head>
<body>
<div id="root"></div>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="/config.js"></script>
<script>
(function(){
"use strict";

/* ---------- tiny DOM helper: text goes through textContent, never HTML ---------- */
function h(tag, attrs){
  var e=document.createElement(tag);
  for(var k in (attrs||{})){
    var v=attrs[k];
    if(v==null||v===false) continue;
    if(k==="class") e.className=v;
    else if(k.slice(0,2)==="on") e.addEventListener(k.slice(2),v);
    else if(v===true) e.setAttribute(k,"");
    else e.setAttribute(k,v);
  }
  var kids=[].slice.call(arguments,2);
  (function add(list){ list.forEach(function(c){
    if(c==null||c===false) return;
    if(Array.isArray(c)) return add(c);
    e.append(c.nodeType?c:document.createTextNode(String(c)));
  });})(kids);
  return e;
}
function svg(inner,size){
  var s=document.createElementNS("http://www.w3.org/2000/svg","svg");
  s.setAttribute("viewBox","0 0 24 24"); s.setAttribute("width",size||16); s.setAttribute("height",size||16);
  s.setAttribute("fill","none"); s.setAttribute("stroke","currentColor"); s.setAttribute("stroke-width","2");
  s.setAttribute("stroke-linecap","round"); s.setAttribute("stroke-linejoin","round");
  s.innerHTML=inner; /* static icon markup only */ return s;
}
var ICON={
  github:'<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'
};
function logo(){ return svg('<path d="M4 8h12M12 4l4 4-4 4"/><path d="M20 16H8M12 12l-4 4 4 4"/>',20); }

/* ---------- helpers ---------- */
var COLORS=[210,160,28,340,265,95,190,12];
function hue(s){var n=0;for(var i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))>>>0;return COLORS[n%COLORS.length]}
function avatar(name,small,url){
  var a=h("span",{class:"av"+(small?" sm":""),"aria-hidden":"true",title:name||""},url?null:((name||"?").slice(0,2).toUpperCase()));
  if(url){a.style.backgroundImage="url("+JSON.stringify(url)+")"}else{a.style.background="hsl("+hue(name||"?")+" 32% 40%)"}
  return a;
}
function ago(iso){
  var s=(Date.now()-new Date(iso).getTime())/1000;
  if(s<45)return "just now"; if(s<3600)return Math.round(s/60)+"m ago";
  if(s<86400)return Math.round(s/3600)+"h ago"; if(s<86400*30)return Math.round(s/86400)+"d ago";
  return new Date(iso).toLocaleDateString();
}
function inline(text){
  var BT=String.fromCharCode(96), out=[];
  text.split(BT).forEach(function(p,i){
    if(i%2){out.push(h("code",null,p));return}
    p.split(/\*\*(.+?)\*\*/).forEach(function(q,j){out.push(j%2?h("b",null,q):q)});
  });
  return out;
}
function md(src){
  var box=h("div",{class:"md"}), list=null;
  String(src||"").split("\n").forEach(function(line){
    var m;
    if((m=line.match(/^(#{1,3})\s+(.*)/))){list=null;box.append(h("h"+m[1].length,null,inline(m[2])));}
    else if((m=line.match(/^\s*[-*]\s+(.*)/))){if(!list){list=h("ul");box.append(list)}list.append(h("li",null,inline(m[1])));}
    else if(!line.trim()){list=null;}
    else{list=null;box.append(h("p",null,inline(line)));}
  });
  return box;
}
var toastTimer;
function toast(msg,err){
  var old=document.querySelector(".toast"); if(old)old.remove();
  var t=h("div",{class:"toast"+(err?" err":""),role:"status"},msg); document.body.append(t);
  clearTimeout(toastTimer); toastTimer=setTimeout(function(){t.remove()},err?5000:2200);
}
function copy(text){
  (navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(function(){toast("Copied")},function(){toast("Copy failed, select the text manually",true)});
}
function codeBlock(text){return h("div",{class:"code"},h("pre",null,text),h("button",{class:"btn",onclick:function(){copy(text)}},"Copy"));}

/* ---------- state + api ---------- */
var supa=window.supabase.createClient(CFG.url,CFG.anon);
var qs=new URLSearchParams(location.search);
var S={session:null,projects:null,pid:qs.get("p"),tab:qs.get("tab")||"timeline",data:null,tokens:null,revealed:null,newTask:false,joinCode:qs.get("join"),busy:false};
var STATUS=["todo","doing","review","blocked","done"];
var STATUS_LABEL={todo:"To do",doing:"In progress",review:"In review",blocked:"Blocked",done:"Done"};

function api(path,opts){
  opts=opts||{};
  return fetch("/api"+path,{method:opts.method||"GET",headers:{"content-type":"application/json",authorization:"Bearer "+S.session.access_token},body:opts.body?JSON.stringify(opts.body):undefined})
   .then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok)throw new Error(d.error||("Request failed ("+r.status+")"));return d})});
}
function route(pid,tab){
  S.pid=pid; S.tab=tab||"timeline"; S.revealed=null; S.newTask=false;
  history.pushState(null,"",pid?"/?p="+pid+(S.tab!=="timeline"?"&tab="+S.tab:""):"/");
  load().then(render);
}
window.addEventListener("popstate",function(){var q=new URLSearchParams(location.search);S.pid=q.get("p");S.tab=q.get("tab")||"timeline";load().then(render)});

function load(){
  if(!S.session) return Promise.resolve();
  return api("/projects").then(function(ps){
    S.projects=ps;
    if(S.pid&&!ps.some(function(p){return p.id===S.pid})) S.pid=null;
    if(!S.pid&&ps.length===1&&S.tab!=="new") S.pid=ps[0].id;
    if(!S.pid){S.data=null;return}
    return Promise.all([api("/projects/"+S.pid),api("/projects/"+S.pid+"/tokens")]).then(function(r){S.data=r[0];S.tokens=r[1]});
  }).catch(function(e){toast(e.message,true)});
}
function act(fn,okMsg){
  return Promise.resolve().then(fn).then(function(){if(okMsg)toast(okMsg);return load()}).catch(function(e){toast(e.message,true)}).then(render);
}

/* ---------- views ---------- */
function landing(){
  var sample=h("div",{class:"sample"},
    h("div",{class:"cap"},"Example handoff"),
    h("div",{class:"ehead"},avatar("Maya",true),h("b",null,"Maya"),h("span",{class:"tag"},"claude-code"),h("span",{class:"tag"},"backend"),h("time",null,"11:42 pm")),
    h("p",{class:"sum"},"Added JWT auth middleware in src/auth/jwt.ts. Login and refresh endpoints return 200 in tests."),
    h("div",{class:"why"},h("span",{class:"k"},"Decisions and why"),h("p",{class:"v"},"JWT instead of cookie sessions: the mobile client can't share cookies. Access token expires in 15 min.")),
    h("div",{class:"facts"},
      h("span",{class:"k"},"Rejected"),h("p",{class:"v"},"Cookie sessions (CORS problems with the Expo app)."),
      h("span",{class:"k"},"Next"),h("p",{class:"v"},"Frontend must send an Authorization header and handle 401 by refreshing.")));
  return h("div",{class:"land"},
    h("div",{class:"lnav"},h("span",{class:"brand",style:"padding:0"},logo(),"Handoff Hub")),
    h("section",{class:"hero"},
      h("div",null,
        h("h1",null,"Pick up where your teammate's AI left off."),
        h("p",{class:"lead"},"You work nights, they work mornings. Handoff Hub keeps one shared log of what each person's AI did, what it decided and why, and hands it to the next AI automatically. No more re-explaining."),
        h("button",{class:"btn primary lg",onclick:signIn},svg(ICON.github,18),"Continue with GitHub"),
        h("p",{class:"works"},h("span",null,"Works with "),"Claude Code, Cursor, VS Code Copilot over MCP. ChatGPT and Gemini via a link. Free during early access.")),
      sample),
    h("section",{class:"flow"},
      h("div",null,h("div",{class:"n"},"01"),h("h3",null,"Your AI writes a handoff"),h("p",null,"At the end of a session it records what changed, each decision with its reason, what it tried and dropped, and what is left.")),
      h("div",null,h("div",{class:"n"},"02"),h("h3",null,"The next AI reads it first"),h("p",null,"A teammate's AI calls get_context at the start and gets the PRD, their tasks, and everything new since they last looked.")),
      h("div",null,h("div",{class:"n"},"03"),h("h3",null,"You can see it too"),h("p",null,"The same log is a timeline you can read, correct, and assign tasks from. Secrets are redacted before they are stored."))),
    h("div",{class:"foot"},"Handoff text is stored so your teammates' AIs can read it. Don't put secrets in handoffs; known key patterns are redacted automatically."));
}
function signIn(){supa.auth.signInWithOAuth({provider:"github",options:{redirectTo:location.origin+"/"+(S.joinCode?"?join="+S.joinCode:"")}})}

function sidebar(){
  var u=S.session.user, name=(u.user_metadata&&(u.user_metadata.user_name||u.user_metadata.name))||u.email||"you";
  var items=(S.projects||[]).map(function(p){
    return h("button",{class:"navlink","aria-current":String(p.id===S.pid&&S.tab!=="new"),onclick:function(){route(p.id)}},h("span",{class:"n"},p.name),p.role==="leader"?h("span",{class:"tag"},"lead"):null);
  });
  return h("nav",{class:"side","aria-label":"Projects"},
    h("a",{class:"brand",href:"/",onclick:function(e){e.preventDefault();route(null)}},logo(),"Handoff Hub"),
    h("div",{class:"sec"},"Projects"), items,
    h("button",{class:"navlink","aria-current":String(S.tab==="new"),onclick:function(){S.tab="new";S.pid=null;S.data=null;history.pushState(null,"","/");render()}},h("span",{class:"n"},"New project"),svg(ICON.plus,14)),
    h("div",{class:"grow"}),
    h("div",{class:"me"},avatar(name,true,u.user_metadata&&u.user_metadata.avatar_url),h("span",{class:"nm"},name),
      h("button",{class:"btn ghost",title:"Sign out","aria-label":"Sign out",style:"padding:0 8px",onclick:function(){supa.auth.signOut()}},svg(ICON.logout,15))));
}

function newProjectView(){
  var name=h("input",{class:"field",placeholder:"e.g. Mobile app v2",maxlength:"80",autofocus:true});
  function create(){ if(!name.value.trim())return;
    S.busy=true; api("/projects",{method:"POST",body:{name:name.value}}).then(function(r){S.busy=false;S.tab="timeline";S.pid=r.id;history.pushState(null,"","/?p="+r.id);return load()}).catch(function(e){S.busy=false;toast(e.message,true)}).then(render);
  }
  name.addEventListener("keydown",function(e){if(e.key==="Enter")create()});
  return h("div",null,
    h("div",{class:"pagehead"},h("h1",null,"New project")),
    h("p",{class:"mut",style:"margin:6px 0 20px"},"A project is one shared workspace: a PRD, tasks, and a handoff log for everyone you invite."),
    h("div",{class:"panel stack",style:"max-width:460px"},h("div",null,h("label",{class:"lbl"},"Project name"),name),
      h("div",null,h("button",{class:"btn primary",onclick:create},"Create project"))));
}

function homeView(){
  return h("div",null,h("div",{class:"pagehead"},h("h1",null,"Projects")),
    (S.projects&&S.projects.length)?h("div",{class:"stack",style:"margin-top:16px"},S.projects.map(function(p){
      return h("button",{class:"panel",style:"text-align:left;cursor:pointer",onclick:function(){route(p.id)}},h("b",null,p.name)," ",h("span",{class:"tag"},p.role));})):
    h("div",{class:"empty",style:"margin-top:16px"},h("b",null,"No projects yet"),"Create one, or open an invite link a teammate sent you.",h("div",{style:"margin-top:14px"},h("button",{class:"btn primary",onclick:function(){S.tab="new";render()}},"Create a project"))));
}

function projectView(){
  var d=S.data, L=d.me.role==="leader", p=d.project;
  var open=d.tasks.filter(function(t){return t.status!=="done"}).length;
  var tabs=[["timeline","Timeline",d.handoffs.length],["tasks","Tasks",open],["prd","PRD",null],["team","Team",d.members.length],["connect","Connect",null]];
  var body=({timeline:timelineTab,tasks:tasksTab,prd:prdTab,team:teamTab,connect:connectTab})[S.tab]||timelineTab;
  return h("div",null,
    h("div",{class:"pagehead"},h("h1",null,p.name),h("span",{class:"chip"},"PRD v"+p.prd_version)),
    h("div",{class:"tabs",role:"tablist"},tabs.map(function(t){
      return h("button",{class:"tab",role:"tab","aria-current":String(S.tab===t[0]),onclick:function(){S.tab=t[0];history.pushState(null,"","/?p="+S.pid+(t[0]!=="timeline"?"&tab="+t[0]:""));render()}},t[1],t[2]!=null?h("span",{class:"ct"},t[2]):null);})),
    body(d,L));
}

function timelineTab(d){
  if(!d.handoffs.length) return h("div",{class:"empty"},h("b",null,"No handoffs yet"),"When an AI calls write_handoff, it shows up here.",h("div",{style:"margin-top:14px"},h("button",{class:"btn",onclick:function(){S.tab="connect";render()}},"Connect your first AI")));
  return h("div",{class:"log"},d.handoffs.map(function(x){
    var facts=[["Rejected",x.rejected],["In progress",x.in_progress],["Next",x.next_steps],["Gotchas",x.gotchas],["Links",x.refs]].filter(function(f){return f[1]});
    return h("article",{class:"entry"},avatar(x.member_name),
      h("div",null,
        h("div",{class:"ehead"},h("b",null,x.member_name||"member"),x.tool?h("span",{class:"tag"},x.tool):null,x.repo?h("span",{class:"tag"},x.repo):null,
          h("time",{datetime:x.created_at,title:new Date(x.created_at).toLocaleString()},ago(x.created_at)),
          x.redactions?h("span",{class:"redact"},x.redactions+" secret"+(x.redactions>1?"s":"")+" redacted"):null),
        h("p",{class:"sum"},x.summary),
        x.decisions?h("div",{class:"why"},h("span",{class:"k"},"Decisions and why"),h("p",{class:"v"},x.decisions)):null,
        facts.length?h("div",{class:"facts"},facts.map(function(f){return[h("span",{class:"k"},f[0]),h("p",{class:"v"},f[1])]})):null));
  }));
}

function taskCard(t,d,L){
  var mine=t.assignee_id===d.me.id, canStatus=L||mine;
  return h("div",{class:"task"},
    h("div",{class:"meta"},h("span",{class:"mono faint"},"#"+t.id),t.repo?h("span",{class:"tag"},t.repo):null),
    h("div",{class:"tt"},t.title), t.details?h("p",{class:"dd"},t.details):null,
    h("div",{class:"meta"},t.assignee?[avatar(t.assignee,true),t.assignee]:h("span",{class:"faint"},"Unassigned")),
    canStatus?h("div",{class:"ctl"},
      h("select",{class:"sel","aria-label":"Status",onchange:function(e){act(function(){return api("/projects/"+S.pid+"/tasks/"+t.id,{method:"PATCH",body:{status:e.target.value}})})}},
        STATUS.map(function(s){return h("option",{value:s,selected:s===t.status},STATUS_LABEL[s])})),
      L?h("select",{class:"sel","aria-label":"Assignee",onchange:function(e){act(function(){return api("/projects/"+S.pid+"/tasks/"+t.id,{method:"PATCH",body:{assignee_id:e.target.value||null}})})}},
        h("option",{value:""},"Unassigned"),d.members.map(function(m){return h("option",{value:m.id,selected:m.id===t.assignee_id},m.display_name)})):null):null);
}
function tasksTab(d,L){
  var form=null;
  if(L&&S.newTask){
    var title=h("input",{class:"field",placeholder:"What needs to be done",maxlength:"200",autofocus:true}),
        det=h("textarea",{class:"field",rows:"3",placeholder:"Details and acceptance criteria: what does done mean?"}),
        repo=h("input",{class:"field",placeholder:"repo (optional)"}),
        asg=h("select",{class:"field"},h("option",{value:""},"Unassigned"),d.members.map(function(m){return h("option",{value:m.id},m.display_name)}));
    form=h("div",{class:"panel stack",style:"margin-bottom:18px"},
      h("div",null,h("label",{class:"lbl"},"Title"),title),h("div",null,h("label",{class:"lbl"},"Details"),det),
      h("div",{class:"grid2"},h("div",null,h("label",{class:"lbl"},"Repo"),repo),h("div",null,h("label",{class:"lbl"},"Assignee"),asg)),
      h("div",{class:"row"},h("button",{class:"btn primary",onclick:function(){if(!title.value.trim())return;S.newTask=false;act(function(){return api("/projects/"+S.pid+"/tasks",{method:"POST",body:{title:title.value,details:det.value,repo:repo.value,assignee_id:asg.value||null}})},"Task added")}},"Add task"),
        h("button",{class:"btn ghost",onclick:function(){S.newTask=false;render()}},"Cancel")));
  }
  var board=h("div",{class:"board"},STATUS.map(function(s){
    var items=d.tasks.filter(function(t){return t.status===s});
    var dot=h("span",{class:"dot"}); dot.style.background="var(--s-"+s+")";
    return h("section",{class:"col"},h("h3",null,dot,STATUS_LABEL[s],h("span",{class:"faint"},items.length)),
      h("div",{class:"cards"},items.length?items.map(function(t){return taskCard(t,d,L)}):h("div",{class:"emptycol"},"Nothing here")));
  }));
  return h("div",null,
    L&&!S.newTask?h("div",{class:"row",style:"margin-bottom:16px"},h("button",{class:"btn primary",onclick:function(){S.newTask=true;render()}},svg(ICON.plus,14),"New task")):null,
    form, d.tasks.length||S.newTask?board:h("div",{class:"empty"},h("b",null,"No tasks yet"),L?"Add the first task and assign it to a teammate.":"The project lead hasn't added tasks yet."));
}

function prdTab(d,L){
  var p=d.project;
  if(!L) return h("div",{class:"panel"},p.prd?md(p.prd):h("span",{class:"mut"},"The project lead hasn't written a PRD yet."));
  var ta=h("textarea",{class:"field mono",rows:"16",style:"min-height:280px"},p.prd);
  var preview=h("div",{class:"panel",style:"min-height:100px"},p.prd?md(p.prd):h("span",{class:"mut"},"Preview appears here"));
  ta.addEventListener("input",function(){preview.replaceChildren(ta.value?md(ta.value):h("span",{class:"mut"},"Preview appears here"))});
  return h("div",{class:"stack"},
    h("p",{class:"mut",style:"margin:0"},"Every AI on the team receives this at the start of a session. Saving creates a new version."),
    ta,h("div",{class:"row"},h("button",{class:"btn primary",onclick:function(){act(function(){return api("/projects/"+S.pid+"/prd",{method:"PUT",body:{prd:ta.value}})},"PRD saved")}},"Save PRD"),
      h("span",{class:"faint mono"},"Markdown: # headings, - lists, **bold**, code")),
    h("h2",{class:"sh"},"Preview"),preview);
}

function teamTab(d,L){
  var out=h("div");
  return h("div",null,
    h("h2",{class:"sh"},"Members"),
    h("div",{class:"panel stack"},d.members.map(function(m){return h("div",{class:"row"},avatar(m.display_name),h("span",{class:"grow"},m.display_name),h("span",{class:"tag"},m.role))})),
    L?h("div",null,h("h2",{class:"sh"},"Invite teammates"),
      h("p",{class:"mut",style:"margin:0 0 10px"},"Anyone with this link can join the project for 7 days. Up to 20 members."),
      h("button",{class:"btn",onclick:function(){api("/projects/"+S.pid+"/invites",{method:"POST"}).then(function(r){out.replaceChildren(codeBlock(location.origin+"/?join="+r.code))}).catch(function(e){toast(e.message,true)})}},"Create invite link"),
      h("div",{style:"margin-top:12px"},out)):null);
}

function connectTab(d){
  var r=S.revealed, origin=location.origin, tok=r?r.token:"<your-token>";
  var label=h("input",{class:"field",placeholder:"Label, e.g. work laptop",maxlength:"40",style:"max-width:260px"});
  var prompt="Set up Handoff Hub for this project. Fetch "+origin+"/t/"+tok+"/setup and follow its instructions exactly. Keep the token out of git.";
  var claudeCmd='claude mcp add --transport http handoff '+origin+'/mcp --header "Authorization: Bearer '+tok+'"';
  var cursorJson=JSON.stringify({mcpServers:{handoff:{url:origin+"/mcp",headers:{Authorization:"Bearer "+tok}}}},null,2);
  var vscodeJson=JSON.stringify({servers:{handoff:{type:"http",url:origin+"/mcp",headers:{Authorization:"Bearer "+tok}}}},null,2);
  var manual=h("textarea",{class:"field",rows:"5",placeholder:"Paste a handoff your AI wrote (from ChatGPT, Claude.ai, Gemini...)"});
  return h("div",{class:"stack",style:"gap:26px"},
    h("div",{class:"step"},h("div",{class:"num"},"1"),h("div",null,h("h3",null,"Create a token for this tool"),
      h("p",{class:"mut",style:"margin:0 0 10px"},"One token per tool or computer, so you can revoke one without breaking the others."),
      h("div",{class:"row"},label,h("button",{class:"btn primary",onclick:function(){act(function(){return api("/projects/"+S.pid+"/tokens",{method:"POST",body:{label:label.value||"default"}}).then(function(x){S.revealed=x})})}},"Create token")),
      (S.tokens&&S.tokens.length)?h("div",{class:"stack",style:"margin-top:14px;gap:8px"},S.tokens.map(function(t){
        return h("div",{class:"row"},h("span",{class:"mono"},t.prefix+"…"),h("span",{class:"mut grow"},t.label+" · created "+ago(t.created_at)),
          h("button",{class:"btn danger",onclick:function(){act(function(){return api("/projects/"+S.pid+"/tokens/"+t.id,{method:"DELETE"})},"Token revoked")}},"Revoke"))})):null)),
    h("div",{class:"step"},h("div",{class:"num"},"2"),h("div",{class:"stack",style:"gap:10px"},h("h3",{style:"margin:2px 0 0"},"Paste one prompt into your AI"),
      r?[h("div",{class:"warn"},"Copy it now. The token inside is shown only once."),codeBlock(prompt),
        h("p",{class:"mut",style:"margin:0"},"The AI reads the setup page, saves the token in a gitignored file, adds a rule to the repo's AGENTS.md / CLAUDE.md / GEMINI.md, and checks that it works. After that it reads context at the start of each session and writes a handoff at the end by itself.")]
       :h("p",{class:"mut",style:"margin:0"},"Create a token in step 1 and the prompt appears here, ready to copy."),
      h("p",{class:"faint",style:"margin:0;font-size:13px"},"Works with any agent that can read a URL and run commands or write files: Claude Code, Codex CLI, Gemini CLI, Antigravity, Cursor, Copilot agent mode. Chat-only AIs (ChatGPT, Claude.ai, Gemini) can read your context from the link but can't save handoffs themselves, so paste what they write below."))),
    h("div",{class:"step"},h("div",{class:"num"},"3"),h("div",{class:"stack",style:"gap:10px"},h("h3",{style:"margin:2px 0 0"},"Add a handoff by hand"),
      manual,h("div",null,h("button",{class:"btn",onclick:function(){var t=manual.value;act(function(){return api("/projects/"+S.pid+"/handoffs",{method:"POST",body:{summary:t}})},"Handoff added")}},"Add to timeline")))),
    h("details",{class:"panel"},h("summary",{style:"cursor:pointer;font-weight:600"},"Advanced: connect over MCP instead"),
      h("div",{class:"stack",style:"margin-top:14px"},
        r?null:h("p",{class:"mut",style:"margin:0"},"Create a token first; the commands below then include it."),
        h("div",null,h("label",{class:"lbl"},"Claude Code"),codeBlock(claudeCmd)),
        h("div",null,h("label",{class:"lbl"},"Cursor: .cursor/mcp.json"),codeBlock(cursorJson)),
        h("div",null,h("label",{class:"lbl"},"VS Code Copilot: .vscode/mcp.json"),codeBlock(vscodeJson)),
        h("div",null,h("label",{class:"lbl"},"Any MCP client that only takes a URL (connectors in Claude.ai or ChatGPT; the token is in the URL, so treat the URL as a secret)"),codeBlock(origin+"/mcp?token="+tok)),
        h("div",null,h("label",{class:"lbl"},"Read-only link for chat AIs"),codeBlock(origin+"/t/"+tok)))));
}


/* ---------- render ---------- */
function render(){
  var root=document.getElementById("root"), view;
  if(!S.session){ root.replaceChildren(landing()); return; }
  if(S.projects===null){ root.replaceChildren(h("div",{class:"main mut"},"Loading…")); return; }
  var content=S.tab==="new"?newProjectView():(S.data?projectView():homeView());
  root.replaceChildren(h("div",{class:"app"},sidebar(),h("main",{class:"main"},content)));
}

function afterSession(){
  if(!S.session){S.projects=null;S.data=null;render();return}
  render();
  var p=S.joinCode?api("/join",{method:"POST",body:{code:S.joinCode}}).then(function(r){S.pid=r.id;S.joinCode=null;history.replaceState(null,"","/?p="+r.id);toast("You joined the project")}).catch(function(e){S.joinCode=null;history.replaceState(null,"","/");toast(e.message,true)}):Promise.resolve();
  p.then(load).then(render);
}
supa.auth.onAuthStateChange(function(ev,s){
  var was=S.session&&S.session.user&&S.session.user.id; S.session=s;
  if((s&&s.user&&s.user.id)!==was) afterSession(); else if(s) S.session=s;
});
supa.auth.getSession().then(function(r){S.session=r.data.session;afterSession()});

/* keep the timeline fresh, but never clobber a form being edited */
setInterval(function(){
  if(!S.session||document.hidden||!S.pid||S.tab==="new") return;
  var a=document.activeElement; if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  if(S.newTask||(S.tab==="prd")||(S.tab==="connect"&&S.revealed)) return;
  load().then(render);
},30000);
})();
</script>
</body>
</html>`;
