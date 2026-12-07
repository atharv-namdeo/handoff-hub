// Dashboard served as one HTML document. The inline script is written with String.raw and builds
// the UI with a hyperscript helper (textContent only), so user-provided text is never parsed as HTML.
// Because it lives in a template literal, the script must not contain a backtick or a dollar-brace pair.
export const dashboardHtml = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Handoff</title>
<meta name="description" content="Shared context and coordination for engineering teams that build with coding agents.">
<meta name="theme-color" content="#0a0a0b">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&display=swap">
<style>
/* v0.6 look: dark, matte, editorial. One palette (the product is dark by design); accents are muted and used only for meaning. */
:root{
  color-scheme:dark;
  --bg:#0a0a0b;--panel:#141416;--panel2:#18181b;--sunk:#0f0f11;--raise:#1d1d21;
  --line:rgba(255,255,255,.065);--line2:rgba(255,255,255,.12);
  --fg:#ecebe7;--mut:#9a9893;--faint:#64635e;
  --acc:#b9d3c8;--accfg:#0b0c0c;--accsoft:rgba(185,211,200,.08);--bad:#e39a90;
  --ink:#f1efea;--inkfg:#0c0c0d;
  --s-todo:#77756f;--s-doing:#93b3da;--s-review:#d6b97e;--s-blocked:#e38f84;--s-done:#94c7a8;
  --r-sm:10px;--r:14px;--r-lg:22px;--r-xl:28px;
  --sh-1:inset 0 1px 0 rgba(255,255,255,.04),0 1px 2px rgba(0,0,0,.5);
  --sh-2:inset 0 1px 0 rgba(255,255,255,.05),0 1px 2px rgba(0,0,0,.5),0 18px 40px -18px rgba(0,0,0,.75);
  --sh-3:inset 0 1px 0 rgba(255,255,255,.06),0 2px 4px rgba(0,0,0,.4),0 40px 80px -30px rgba(0,0,0,.85);
  --mono:"Geist Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  --sans:"Geist",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
}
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
.lbl{display:block;font-size:12.5px;color:var(--mut);margin:0 0 5px}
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
.tab[aria-selected=true]{color:var(--fg);border-bottom-color:var(--acc);font-weight:550}
.tab .ct{margin-left:6px;color:var(--faint);font-size:12px}

/* avatar */
.av{position:relative;width:26px;height:26px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:11px;font-weight:650;color:#fff;overflow:hidden;background-size:cover}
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
.board{display:grid;grid-template-columns:var(--cols,repeat(5,minmax(190px,1fr)));gap:12px;overflow-x:auto;padding-bottom:6px;align-items:start}
.col h3{font-size:12.5px;font-weight:600;margin:0 0 8px;display:flex;align-items:center;gap:7px;color:var(--mut)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--s-todo);flex:none}
.col .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));align-items:start;gap:8px;min-height:40px}
.col.empty0 .cards{grid-template-columns:1fr}
.task{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 11px}
.task .tt{font-weight:550;margin:2px 0 4px;word-break:break-word}
.task .dd{font-size:13px;color:var(--mut);margin:0 0 8px;white-space:pre-wrap;word-break:break-word;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden}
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

/* v0.3 additions */
.small{font-size:12.5px}
.ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sr{position:absolute;left:0;top:0;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.navlink,.cnt,.chipbtn{position:relative}
.hint{font-size:12.5px;color:var(--faint);margin-top:4px}
.av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}
.btn.sm{height:26px;padding:0 8px;font-size:12.5px;border-radius:5px}
.btn[aria-pressed=true]{border-color:var(--acc);background:var(--accsoft);color:var(--acc);font-weight:550}
.seg{display:flex;flex-wrap:wrap;gap:6px}
.row.nowrap{flex-wrap:nowrap}
.row.nowrap>.field{min-width:0}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
.banner{border:1px solid var(--bad);color:var(--bad);background:var(--panel);border-radius:8px;padding:10px 12px;margin-bottom:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.lnk{color:var(--acc);text-underline-offset:2px;word-break:break-all}
.confirm{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:13px}
.tab .ct.hot{color:var(--s-review);font-weight:600}
.rows{display:flex;flex-direction:column}
.rows>*+*{border-top:1px solid var(--line)}
.panel.rows{padding-top:6px;padding-bottom:6px}
.badge{font-size:10.5px;font-weight:650;text-transform:uppercase;letter-spacing:.04em;padding:1px 6px;border-radius:4px;border:1px solid currentColor;white-space:nowrap;flex:none}
.b-blocked{color:var(--s-blocked)}.b-review{color:var(--s-review)}.b-q{color:var(--s-doing)}.b-ok{color:var(--s-done)}.b-mut{color:var(--mut)}
.linebtn{display:flex;gap:8px;align-items:baseline;text-align:left;border:0;background:none;padding:4px;margin:0 -4px;width:calc(100% + 8px);border-radius:5px;cursor:pointer;min-width:0}
.linebtn:hover{background:var(--sunk)}
.linebtn .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1}
.linebtn.wrap{flex-wrap:wrap;padding:7px 4px}
.linebtn.wrap .t{white-space:normal;word-break:break-word;flex:1 1 160px}
.ck{width:18px;height:18px;border-radius:50%;border:1.5px solid var(--line2);flex:none;display:grid;place-items:center;color:var(--accfg)}
.ck.on{background:var(--acc);border-color:var(--acc)}
.mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.mcard{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:13px 14px;display:flex;flex-direction:column;gap:9px;min-width:0}
.mcard .who{display:flex;gap:10px;align-items:center;min-width:0}
.ovgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px;align-items:start}
.msg{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px 14px}
.msgi .body{white-space:pre-wrap;word-break:break-word;margin:0 0 6px}
.replies{margin:12px 0 0;padding-left:14px;border-left:2px solid var(--line);display:flex;flex-direction:column;gap:12px}
.acts{display:flex;gap:4px;flex-wrap:wrap;align-items:center}
.col.over .cards{outline:2px dashed var(--acc);outline-offset:3px;border-radius:8px}
.task[draggable=true]{cursor:grab}
.task.late{border-left:3px solid var(--s-blocked)}
.pri{font-size:11.5px;font-weight:650;text-transform:uppercase;letter-spacing:.04em}
.pri.urgent{color:var(--s-blocked)}.pri.high{color:var(--s-review)}.pri.low{color:var(--faint)}
.due.late{color:var(--s-blocked);font-weight:600}
.flash{animation:flash 1.6s ease-out}
@keyframes flash{0%{box-shadow:0 0 0 3px var(--acc)}100%{box-shadow:0 0 0 3px transparent}}
@media (prefers-reduced-motion:reduce){.flash{animation:none}}
.entry,.task,.msg{scroll-margin-top:20px}
.tab:focus-visible{outline-offset:-2px}
.why.aff{background:var(--panel);border:1px solid var(--line);border-left:2px solid var(--s-review)}
.why.aff .k{color:var(--s-review)}
.why.rej{background:var(--sunk);border-left-color:var(--line2)}
.why.rej .k{color:var(--mut)}
.claim{border-left:2px solid var(--acc);padding:1px 0 1px 10px;font-size:13px;min-width:0}
.claim .k{font-size:11px;text-transform:uppercase;letter-spacing:.05em;font-weight:650;color:var(--acc)}
.claim.stale{border-left-color:var(--line2)}
.claim.stale .k{color:var(--faint)}
.mcard.clash{border-color:var(--s-blocked)}
.mcard.clash .claim{border-left-color:var(--s-blocked)}
.mcard.clash .claim .k{color:var(--s-blocked)}
.alert{border:1px solid var(--s-blocked);border-left-width:4px;border-radius:8px;padding:11px 14px;margin-bottom:20px;background:var(--panel)}
.badge.solid{background:var(--s-blocked);border-color:var(--s-blocked);color:#fff}
.linebtn.hot{box-shadow:inset 3px 0 0 var(--s-blocked);padding-left:10px;font-weight:550}

/* v0.4: control room, chat, files, terminals, palette */
.frozen{border:1px solid var(--s-review);border-left-width:4px;border-radius:8px;padding:10px 14px;margin:10px 0 0;background:var(--panel);display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.frozen b{color:var(--s-review)}
.pins{border:1px solid var(--line);border-left:3px solid var(--s-review);border-radius:8px;padding:8px 12px;margin-bottom:18px;background:var(--panel)}
.msgi{scroll-margin-top:20px}
.coderef{display:inline-flex;align-items:center;gap:5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:none;margin:0 0 6px}
a.coderef{color:var(--acc);border-color:var(--acc)}
a.coderef:hover{background:var(--accsoft)}
.msgi .code{margin:0 0 8px}
.bars{display:flex;flex-direction:column;gap:7px}
.bar{display:grid;grid-template-columns:minmax(70px,130px) minmax(0,1fr) 36px;gap:8px;align-items:center;font-size:13px}
.bar .tr{height:10px;background:var(--sunk);border-radius:5px;overflow:hidden;display:block}
.bar .fl{display:block;height:100%;background:var(--acc);border-radius:5px;min-width:2px}
.legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mut);margin-top:6px}
.legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:-1px}
.term{display:flex;gap:8px;align-items:flex-start;font-size:13px;padding:3px 0;min-width:0}
.tdot{width:7px;height:7px;border-radius:50%;background:var(--line2);margin-top:7px;flex:none}
.tdot.on{background:var(--s-done)}
.ftree{padding:6px 8px}
.ftrow{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;width:100%;text-align:left;border:0;background:none;padding:4px;border-radius:5px;cursor:pointer;min-width:0;font-size:13.5px}
.ftrow:hover,.ftrow.on{background:var(--sunk)}
.ftrow .t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto}
.ftrow .car{width:12px;flex:none;color:var(--faint);font-size:11px}
.livedot{width:7px;height:7px;border-radius:50%;background:var(--s-blocked);flex:none}
.ovl{position:fixed;inset:0;background:rgba(0,0,0,.38);z-index:60;display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}
.palbox{width:100%;max-width:520px;background:var(--panel);border:1px solid var(--line2);border-radius:10px;box-shadow:0 18px 50px rgba(0,0,0,.25);overflow:hidden}
.palbox>.field{border:0;border-bottom:1px solid var(--line);border-radius:0;height:46px;padding:0 14px}
.pallist{max-height:50vh;overflow-y:auto;padding:4px 0}
.palitem{display:block;width:100%;text-align:left;padding:8px 14px;border:0;background:none;cursor:pointer}
.palitem[aria-selected=true]{background:var(--accsoft);color:var(--acc)}
.helpbox{padding:16px 18px}
.keys{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;font-size:13.5px;align-items:baseline}
kbd{font-family:var(--mono);font-size:11.5px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:4px;padding:0 5px;background:var(--sunk);white-space:nowrap}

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
.flow{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:28px;border-top:1px solid var(--line);padding-top:34px;margin-top:18px}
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
  .grid3,.ovgrid{grid-template-columns:1fr}
  .ovgrid{gap:0}
  .main{padding-top:18px}
  .toolbar .field{max-width:none!important;flex:1 1 140px}
  .btn.sm{height:30px}
  .tabs{scrollbar-width:none;padding-right:26px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent)}
  .tabs::-webkit-scrollbar{display:none}
  .tab{padding:9px 10px}
}

/* ================= v0.6 surface layer ================= */
html{background:var(--bg)}
body{font:400 14px/1.6 var(--sans);letter-spacing:-.006em;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
  background:radial-gradient(1100px 620px at 12% -12%,rgba(255,255,255,.05),transparent 62%),radial-gradient(900px 700px at 105% 110%,rgba(185,211,200,.035),transparent 60%),var(--bg);background-attachment:fixed;min-height:100vh}
::selection{background:rgba(241,239,234,.18)}
:focus-visible{outline:1.5px solid var(--ink);outline-offset:3px}
b,strong{font-weight:550}
.mono{font-size:12px;letter-spacing:0}
::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-thumb{background:rgba(255,255,255,.08);border-radius:99px;border:3px solid transparent;background-clip:padding-box}::-webkit-scrollbar-track{background:transparent}

/* controls: pills, matte, a light top edge */
.btn{height:34px;padding:0 15px;border-radius:99px;border:1px solid var(--line);background:linear-gradient(180deg,#1f1f23,#18181b);box-shadow:var(--sh-1);font-weight:450;font-size:13.5px;transition:background .18s,border-color .18s,transform .12s,box-shadow .18s}
.btn:hover{background:linear-gradient(180deg,#25252a,#1c1c20);border-color:var(--line2)}
.btn:active{transform:translateY(.5px)}
.btn.primary{background:linear-gradient(180deg,#f6f4ef,#e3e0d9);border-color:transparent;color:var(--inkfg);font-weight:550;box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 1px 2px rgba(0,0,0,.5),0 10px 24px -10px rgba(241,239,234,.25)}
.btn.primary:hover{filter:none;background:linear-gradient(180deg,#fff,#ebe8e1)}
.btn.ghost{background:transparent;border-color:transparent;box-shadow:none}
.btn.ghost:hover{background:rgba(255,255,255,.045)}
.btn.danger,.btn.ghost.danger{color:var(--bad)}
.btn.lg{height:46px;padding:0 24px;font-size:14.5px}
.btn.sm{height:28px;padding:0 11px;font-size:12.5px;border-radius:99px}
.btn[aria-pressed=true]{background:var(--ink);color:var(--inkfg);border-color:transparent;font-weight:550}
.field,.sel{border:1px solid var(--line);background:var(--sunk);border-radius:var(--r-sm);box-shadow:inset 0 1px 2px rgba(0,0,0,.45);transition:border-color .18s,background .18s}
.field{height:38px;padding:0 13px}
textarea.field{padding:11px 13px}
.field:hover,.sel:hover{border-color:var(--line2)}
.field:focus,.sel:focus{outline:none;border-color:rgba(241,239,234,.35);background:#121214}
.field::placeholder{color:var(--faint)}
.lbl{font-size:11.5px;letter-spacing:.02em;color:var(--mut);margin-bottom:7px}

/* shell: the sidebar floats as one rounded slab */
.app{grid-template-columns:256px minmax(0,1fr)}
.side{margin:12px 0 12px 12px;height:calc(100vh - 24px);top:12px;border:1px solid var(--line);border-radius:var(--r-xl);background:linear-gradient(180deg,#131315,#0f0f11);box-shadow:var(--sh-2);padding:18px 12px 12px;gap:3px}
.brand{font-weight:550;letter-spacing:-.02em;font-size:14.5px;padding:4px 10px 18px}
.logo{width:22px;height:22px}
.side .sec{font-size:10.5px;letter-spacing:.14em;color:var(--faint);padding:14px 10px 6px;font-weight:500}
.navlink{padding:8px 10px;border-radius:12px;font-size:13.5px;transition:background .15s,color .15s}
.navlink:hover{background:rgba(255,255,255,.04);color:var(--fg)}
.navlink[aria-current=true]{background:linear-gradient(180deg,#202024,#1a1a1d);color:var(--fg);box-shadow:var(--sh-1);border:0}
.me{border-top:0;margin-top:10px;padding:8px 8px 8px 10px;background:rgba(255,255,255,.025);border:1px solid var(--line);border-radius:18px}
.main{padding:40px clamp(18px,4.5vw,64px) 96px;max-width:1200px}
.main.wide{max-width:none}
.pagehead{gap:14px;margin-bottom:6px}
.pagehead h1{font-size:30px;font-weight:500;letter-spacing:-.035em;line-height:1.15}
.chip,.tag{font-family:var(--mono);font-size:11px;padding:2px 9px;border-radius:99px;border:1px solid var(--line);background:rgba(255,255,255,.03);color:var(--mut)}
.badge{border-radius:99px;padding:2px 8px;font-size:10px;letter-spacing:.08em;font-weight:550;background:rgba(255,255,255,.02)}
.badge.solid{color:#140c0b}

/* tabs: a pill track instead of an underline */
.tabs{display:inline-flex;max-width:100%;gap:2px;border:1px solid var(--line);border-radius:99px;padding:4px;margin:22px 0 30px;background:var(--sunk);box-shadow:inset 0 1px 3px rgba(0,0,0,.5)}
.tab{padding:7px 15px;border:0;border-radius:99px;margin:0;font-size:13px;transition:color .15s,background .15s}
.tab[aria-selected=true]{background:linear-gradient(180deg,#24242a,#1c1c20);border:0;box-shadow:var(--sh-1);font-weight:500}
.tab .ct{font-family:var(--mono);font-size:11px}

/* surfaces */
.panel,.mcard,.msg,.task,.sample{background:linear-gradient(180deg,var(--panel2),var(--panel));border:1px solid var(--line);box-shadow:var(--sh-2)}
.panel{border-radius:var(--r-lg);padding:22px 24px}
.panel.rows{padding:8px 22px}
.mcard{border-radius:var(--r-lg);padding:18px 18px;gap:11px}
.msg{border-radius:var(--r-lg);padding:16px 18px}
.task{border-radius:var(--r);padding:13px 14px;box-shadow:var(--sh-1);transition:border-color .18s,transform .18s}
.task:hover{border-color:var(--line2)}
.task.late{border-left:1px solid var(--line);box-shadow:var(--sh-1),inset 3px 0 0 var(--s-blocked)}
.board{gap:16px}
.col h3{font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:500;color:var(--faint)}
.col .cards{gap:10px}
h2.sh{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:500;color:var(--faint);margin:36px 0 14px}
.empty{border:1px dashed var(--line2);border-radius:var(--r-lg);padding:34px;background:rgba(255,255,255,.012)}
.empty b{font-weight:500;font-size:15px;letter-spacing:-.01em}
.code{background:#0c0c0e;border:1px solid var(--line);border-radius:var(--r);box-shadow:inset 0 1px 3px rgba(0,0,0,.55)}
.code pre{font-size:12px;padding:14px 84px 14px 16px;color:#d9d7d1}
.code .btn{top:8px;right:8px;height:28px}
.step .num{background:var(--sunk);border-color:var(--line);font-weight:500;box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}
.step h3{font-weight:500;letter-spacing:-.01em}
.warn{background:rgba(214,185,126,.06);border:1px solid rgba(214,185,126,.22);color:#e3cfa3;border-radius:var(--r)}
.banner,.alert,.frozen,.pins{border-radius:var(--r);background:linear-gradient(180deg,var(--panel2),var(--panel));box-shadow:var(--sh-1)}
.alert{border:1px solid rgba(227,143,132,.35);border-left-width:1px;box-shadow:var(--sh-1),inset 3px 0 0 var(--s-blocked)}
.frozen{border:1px solid rgba(214,185,126,.3);border-left-width:1px;box-shadow:var(--sh-1),inset 3px 0 0 var(--s-review)}
.pins{border-left-width:1px;box-shadow:var(--sh-1),inset 3px 0 0 var(--s-review)}
.md code{background:rgba(255,255,255,.05);border-color:var(--line);border-radius:6px}

/* timeline */
.log{gap:28px}
.log:before{background:linear-gradient(180deg,transparent,var(--line2) 6%,var(--line2) 94%,transparent)}
.entry .av{box-shadow:0 0 0 5px var(--bg)}
.ehead b{font-weight:550}
.ehead time{font-family:var(--mono);font-size:11px}
.why{border-left:0;background:rgba(255,255,255,.03);border:1px solid var(--line);border-radius:var(--r);padding:12px 15px;box-shadow:inset 3px 0 0 var(--acc)}
.why.aff{box-shadow:inset 3px 0 0 var(--s-review)}
.why.rej{background:rgba(255,255,255,.015);box-shadow:inset 3px 0 0 var(--line2)}
.facts .k,.why .k,.claim .k,.pri{font-size:10px;letter-spacing:.12em;font-weight:500}
.claim{border-left-width:1.5px}
.replies{border-left:1px solid var(--line2);padding-left:18px}

/* misc */
.linebtn,.ftrow{border-radius:10px}
.linebtn:hover,.ftrow:hover,.ftrow.on{background:rgba(255,255,255,.035)}
.ck{border-color:var(--line2)}
.ck.on{background:var(--ink);border-color:var(--ink);color:var(--inkfg)}
.bar .tr{background:rgba(255,255,255,.05);height:8px;border-radius:99px}
.bar .fl{background:linear-gradient(90deg,#cfcdc7,#f1efea);border-radius:99px}
.av{box-shadow:0 0 0 1px rgba(255,255,255,.06)}
.lnk{color:var(--fg);text-decoration-color:rgba(255,255,255,.25)}
.lnk:hover{text-decoration-color:var(--fg)}
a.coderef{color:var(--fg);border-color:var(--line2)}
a.coderef:hover{background:rgba(255,255,255,.04)}
.ovl{background:rgba(4,4,5,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.palbox{border-radius:var(--r-lg);border:1px solid var(--line2);background:linear-gradient(180deg,#19191c,#141416);box-shadow:var(--sh-3)}
.palbox>.field{height:52px;padding:0 18px;background:transparent;box-shadow:none}
.palitem{padding:9px 18px;border-radius:0}
.palitem[aria-selected=true]{background:rgba(255,255,255,.05);color:var(--fg)}
kbd{border-radius:6px;background:var(--raise);border-color:var(--line2)}
.toast{background:var(--ink);color:var(--inkfg);border-radius:99px;padding:10px 18px;box-shadow:var(--sh-3);font-weight:500}
.toast.err{background:#3a1d1a;color:#f3c9c2;border:1px solid rgba(227,143,132,.35)}
.flash{animation:flash6 1.6s ease-out}
@keyframes flash6{0%{box-shadow:0 0 0 2px rgba(241,239,234,.6)}100%{box-shadow:0 0 0 2px transparent}}

/* landing: editorial, asymmetric, a bright card set against the dark */
.land{max-width:1180px;padding:28px clamp(18px,5vw,64px) 90px}
.lnav{padding:8px 0}
.hero{grid-template-columns:minmax(0,1.15fr) minmax(0,.95fr);gap:72px;padding:120px 0 96px}
.hero h1{font-size:clamp(38px,5.6vw,68px);line-height:1.02;letter-spacing:-.045em;font-weight:400;margin:0 0 26px}
.hero p.lead{font-size:17px;line-height:1.65;color:var(--mut);max-width:30em;margin-bottom:34px}
.works{font-size:12.5px;line-height:1.7}
.sample{position:relative;border-radius:var(--r-xl);padding:26px 26px 24px;transform:rotate(-1.2deg);
  --panel:#efede8;--panel2:#f7f5f0;--sunk:#e6e3dc;--line:rgba(0,0,0,.08);--line2:rgba(0,0,0,.14);--fg:#141414;--mut:#5d5b56;--faint:#8b8882;--acc:#2e5d4f;--bg:#f2f0eb;
  color:var(--fg);border:0;background:none;box-shadow:none}
.sample:after{content:"";position:absolute;inset:0;border-radius:inherit;z-index:-1;background:linear-gradient(180deg,#f8f6f1,#ecE9e3);box-shadow:inset 0 1px 0 #fff,0 2px 4px rgba(0,0,0,.5),0 50px 90px -30px rgba(0,0,0,.9)}
.sample:before{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,#1b1b1e,#121214);border:1px solid rgba(255,255,255,.06);transform:rotate(4deg) translate(22px,18px);z-index:-1;box-shadow:0 30px 60px -30px rgba(0,0,0,.8)}
.sample .why{background:rgba(0,0,0,.035);border-color:rgba(0,0,0,.06)}
.sample .tag{background:rgba(0,0,0,.04)}
.sample .cap{letter-spacing:.14em;font-size:10px}
.flow{border-top:1px solid var(--line);padding-top:48px;gap:40px}
.flow .n{color:var(--faint);font-weight:400}
.flow h3{font-weight:500;letter-spacing:-.015em;font-size:16px}
.foot{border-top:1px solid var(--line);margin-top:80px}

/* ================= v0.7 structure: sidebar sections, home visuals, tips, tour ================= */
.side{overflow-y:auto;scrollbar-width:none}.side::-webkit-scrollbar{display:none}
.pswitch{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border-radius:16px;border:1px solid var(--line);background:linear-gradient(180deg,#1c1c20,#161619);box-shadow:var(--sh-1);cursor:pointer;text-align:left;margin-bottom:6px;color:var(--fg)}
.pswitch:hover{border-color:var(--line2)}
.pswitch svg{flex:none;color:var(--faint);transition:transform .2s}
.pswitch[aria-expanded=true] svg{transform:rotate(180deg)}
.pname{flex:1;min-width:0;line-height:1.3;font-weight:500}
.pmark{width:30px;height:30px;border-radius:10px;flex:none;display:grid;place-items:center;font-weight:600;font-size:13px;color:var(--inkfg);background:linear-gradient(160deg,#f4f2ed,#bdbab3);box-shadow:inset 0 1px 0 #fff,0 2px 6px rgba(0,0,0,.5)}
.pmark.lg{width:40px;height:40px;border-radius:13px;font-size:16px}
.pmenu{display:flex;flex-direction:column;gap:2px;padding:6px;margin:0 0 6px;border:1px solid var(--line);border-radius:16px;background:var(--sunk);animation:drop .18s ease-out}
@keyframes drop{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.snav{display:flex;flex-direction:column;gap:2px}
.sitem{justify-content:flex-start;gap:11px;padding:8px 10px}
.sitem .n{flex:1}
.sico{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;flex:none;color:var(--mut);background:rgba(255,255,255,.03);border:1px solid var(--line);transition:background .15s,color .15s}
.sitem:hover .sico{color:var(--fg)}
.sitem[aria-current=true] .sico{background:var(--ink);color:var(--inkfg);border-color:transparent;box-shadow:0 4px 14px -4px rgba(241,239,234,.35)}
.cnt{font:500 11px var(--mono);min-width:20px;height:20px;padding:0 6px;border-radius:99px;display:inline-grid;place-items:center;color:var(--mut);background:rgba(255,255,255,.05)}
.cnt.hot{color:#1a1208;background:var(--s-review)}
.tourbtn{display:flex;gap:11px;align-items:center;text-align:left;width:100%;padding:11px 12px;margin-top:10px;border-radius:16px;border:1px dashed var(--line2);background:rgba(255,255,255,.015);cursor:pointer;color:var(--fg);font-size:13px;line-height:1.35}
.tourbtn:hover{background:rgba(255,255,255,.04);border-style:solid}
.tourbtn b{font-weight:550}
.tico{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;flex:none;background:rgba(255,255,255,.06);color:var(--fg)}
.tico.lg{width:44px;height:44px}
.tico.hot{background:rgba(227,143,132,.14);color:var(--s-blocked)}
.crumbs{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--mut);margin:-8px 0 22px;min-width:0}
.crumbs>.ell{max-width:40%}
.phead{display:flex;gap:16px;align-items:center;margin:0 0 26px}
.phead h1{font-size:30px;font-weight:500;letter-spacing:-.035em;line-height:1.1;margin:0}
.phico{width:52px;height:52px;border-radius:17px;display:grid;place-items:center;flex:none;color:var(--fg);background:linear-gradient(160deg,#26262b,#18181b);border:1px solid var(--line2);box-shadow:var(--sh-2)}
.tip{border:1px solid var(--line);border-radius:var(--r-lg);padding:14px 18px;margin:0 0 24px;background:linear-gradient(120deg,rgba(185,211,200,.06),rgba(255,255,255,.015) 60%)}
.tiplist{margin:0;padding:0 0 0 2px;list-style:none;counter-reset:tp;display:grid;gap:6px}
.tiplist li{counter-increment:tp;display:flex;gap:10px;color:var(--mut);font-size:13.5px}
.tiplist li:before{content:counter(tp);font:500 11px var(--mono);width:20px;height:20px;border-radius:50%;display:grid;place-items:center;flex:none;background:rgba(255,255,255,.06);color:var(--fg);margin-top:1px}
.enter{animation:rise .42s cubic-bezier(.2,.7,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
/* home */
.hero2{display:flex;gap:24px;align-items:flex-end;flex-wrap:wrap;padding:6px 0 28px}
.hero2 h1{font-size:clamp(30px,4vw,44px);font-weight:400;letter-spacing:-.045em;line-height:1.05;margin:0}
.eyebrow{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--faint);margin:0 0 10px;font-weight:500}
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:22px}
.tiles>.tile:nth-child(2){animation-delay:.05s}.tiles>.tile:nth-child(3){animation-delay:.1s}.tiles>.tile:nth-child(4){animation-delay:.15s}
.tiles.enter>.tile{animation:rise .5s cubic-bezier(.2,.7,.2,1) both}
.tiles.enter{animation:none}
.trow{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:58px;margin:2px 0 4px}
.trow .tbig{margin:0}
.ring{width:58px;height:58px}
.spark{width:96px;height:30px}
.tile{display:flex;flex-direction:column;align-items:stretch;gap:0;min-width:0;text-align:left;cursor:pointer;color:var(--fg);padding:18px 18px;border-radius:var(--r-lg);border:1px solid var(--line);background:linear-gradient(180deg,var(--panel2),var(--panel));box-shadow:var(--sh-2);transition:transform .2s cubic-bezier(.2,.7,.2,1),border-color .2s,box-shadow .2s}
.tile:hover{transform:translateY(-3px);border-color:var(--line2);box-shadow:var(--sh-3)}
.tile:active{transform:translateY(-1px)}
.tile.t-hot{border-color:rgba(227,143,132,.28)}
.tlabel{font-size:12px;color:var(--mut);margin-bottom:6px}
.tbig{font-size:34px;font-weight:400;letter-spacing:-.04em;line-height:1;margin-bottom:6px;font-variant-numeric:tabular-nums}
.tbig small{font-size:16px;color:var(--mut);margin-left:2px}
.ring .rtrack{fill:none;stroke:rgba(255,255,255,.07);stroke-width:7}
.ring .rarc{fill:none;stroke:var(--ink);stroke-width:7;stroke-linecap:round}
.ring.anim .rarc{animation:ringin 1s cubic-bezier(.2,.7,.2,1) both}
@keyframes ringin{from{stroke-dashoffset:var(--c)}}
.avstack{display:flex;flex:none}
.avstack .av{box-shadow:0 0 0 2px var(--panel);margin-left:-7px;width:26px;height:26px;font-size:10px}
.avstack .av.live:after{content:"";position:absolute;right:0;bottom:0;width:7px;height:7px;border-radius:50%;background:var(--s-done);box-shadow:0 0 0 2px var(--panel)}
.spark{flex:none;overflow:visible}
.spark .sline{fill:none;stroke:var(--ink);stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
.spark .sline.anim{stroke-dasharray:400;animation:draw 1.1s ease-out both}
@keyframes draw{from{stroke-dashoffset:400}to{stroke-dashoffset:0}}
.spark .sarea{fill:rgba(241,239,234,.06)}
.spark .sdot{fill:var(--ink)}
.flowcard{margin-bottom:22px}
.fbar{display:flex;gap:4px;height:14px}
.fbar.anim{animation:grow .8s cubic-bezier(.2,.7,.2,1) both;transform-origin:left}
@keyframes grow{from{transform:scaleX(.02);opacity:.3}to{transform:none;opacity:1}}
.fseg{flex:1 1 0;min-width:10px;border:0;border-radius:99px;cursor:pointer;padding:0;transition:filter .15s,transform .15s}
.fseg:hover{filter:brightness(1.18);transform:scaleY(1.25)}
.flegend{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:14px;font-size:12.5px;color:var(--mut)}
.flegend i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px}
.flegend b{color:var(--fg);font-weight:500;margin-left:6px;font-family:var(--mono);font-size:12px}
.setup{margin-bottom:22px}
.ptrack{height:4px;border-radius:99px;background:rgba(255,255,255,.06);overflow:hidden;margin-bottom:22px}
.pfill{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#9d9b95,#f1efea);transition:width .6s}
.stepper{list-style:none;margin:0 0 18px;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
.stepper li{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;min-width:0}
.stepper li:not(:last-child):after{content:"";position:absolute;top:17px;left:calc(50% + 22px);right:calc(-50% + 22px);height:1.5px;background:var(--line2)}
.stepper li.done:not(:last-child):after{background:rgba(241,239,234,.5)}
.snode{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font:500 13px var(--mono);cursor:pointer;color:var(--mut);background:var(--sunk);border:1px solid var(--line2);box-shadow:inset 0 1px 2px rgba(0,0,0,.5);transition:transform .15s}
.snode:hover{transform:scale(1.08)}
.stepper li.done .snode{background:var(--ink);color:var(--inkfg);border-color:transparent;box-shadow:0 4px 12px -4px rgba(241,239,234,.3)}
.stepper li.cur .snode{color:var(--fg);border-color:rgba(241,239,234,.6);animation:pulse 2.2s ease-in-out infinite}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(241,239,234,.22)}50%{box-shadow:0 0 0 7px rgba(241,239,234,0)}}
.stepper li.picked .slabel{color:var(--fg)}
.slabel{font-size:12px;color:var(--mut);line-height:1.3;padding:0 4px}
.sdetail{display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:14px 16px;border-radius:var(--r);background:rgba(255,255,255,.03);border:1px solid var(--line)}
.sdetail b{font-weight:550}
/* projects list */
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
.pcard{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0;text-align:left;cursor:pointer;color:var(--fg);padding:20px;border-radius:var(--r-lg);border:1px solid var(--line);background:linear-gradient(180deg,var(--panel2),var(--panel));box-shadow:var(--sh-2);transition:transform .2s,border-color .2s}
.pcard:hover{transform:translateY(-3px);border-color:var(--line2)}
.pcard>b{max-width:100%;margin-top:8px;font-weight:550;font-size:15px}
.popen{display:inline-flex;align-items:center;gap:6px;margin-top:10px;font-size:12.5px;color:var(--mut)}
.pcard:hover .popen{color:var(--fg)}
.pnew{border-style:dashed;background:rgba(255,255,255,.012);box-shadow:none}
.pnew .pmark{background:rgba(255,255,255,.05);color:var(--fg);box-shadow:none;border:1px solid var(--line2)}
/* tour */
.tourbox{max-width:560px}
.tvis{position:relative;padding:34px 24px 26px;display:flex;flex-direction:column;align-items:center;gap:20px;background:radial-gradient(400px 200px at 50% 0%,rgba(255,255,255,.07),transparent 70%),#111113;border-bottom:1px solid var(--line)}
.tbig-ico{width:64px;height:64px;border-radius:21px;display:grid;place-items:center;color:var(--inkfg);background:linear-gradient(160deg,#f6f4ef,#c9c6bf);box-shadow:inset 0 1px 0 #fff,0 14px 34px -10px rgba(241,239,234,.35);animation:rise .4s both}
.tflow{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px}
.tnode{font-size:12.5px;padding:6px 12px;border-radius:99px;border:1px solid var(--line2);background:rgba(255,255,255,.03);color:var(--mut);animation:rise .45s both}
.tnode.on{background:var(--ink);color:var(--inkfg);border-color:transparent;font-weight:550}
.tflow>:nth-child(3){animation-delay:.08s}.tflow>:nth-child(5){animation-delay:.16s}
.tarr{color:var(--faint);display:grid}
.tbody{padding:22px 24px 20px}
.tbody h2{font-size:21px;font-weight:500;letter-spacing:-.025em;margin:0 0 8px}
.tbody p{margin:0 0 18px;line-height:1.65}
.tdots{display:flex;gap:6px;margin-bottom:18px}
.tdots span{width:6px;height:6px;border-radius:99px;background:rgba(255,255,255,.14);transition:width .25s}
.tdots span.on{width:22px;background:var(--ink)}
/* loading */
.loader{min-height:60vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-size:13.5px}
.lmark{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;border:1px solid var(--line2);background:linear-gradient(160deg,#222226,#161618);animation:pulse 1.8s ease-in-out infinite}
.skel{display:flex;gap:6px}
.skel i{width:6px;height:6px;border-radius:50%;background:var(--mut);animation:blink 1.2s infinite both}
.skel i:nth-child(2){animation-delay:.15s}.skel i:nth-child(3){animation-delay:.3s}
@keyframes blink{0%,80%,100%{opacity:.2}40%{opacity:1}}

@media (max-width:1100px){.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){.btn,.task,.tab,.navlink,.tile,.pcard{transition:none}.sample{transform:none}.sample:before{display:none}
  .enter,.tiles.enter>.tile,.ring.anim .rarc,.spark .sline.anim,.fbar.anim,.stepper li.cur .snode,.tnode,.tbig-ico,.lmark,.skel i,.pmenu{animation:none}}
@media (max-width:820px){
  .side{margin:10px;height:auto;top:0;border-radius:var(--r-lg);padding:10px 12px}
  .me{background:none;border:0;padding:0}
  .main{padding-top:22px}
  .pagehead h1{font-size:24px}
  .tabs{display:flex;border-radius:18px}
  .hero{padding:56px 0 48px;gap:56px}
  .sample{transform:none;margin-right:14px}
  .sample:before{transform:rotate(2.5deg) translate(12px,12px)}
  .panel{padding:18px}
  .side{overflow:visible}
  .pswitch{order:2;flex:1 1 100%;margin:6px 0 0}
  .pmenu{order:3;flex:1 1 100%}
  .snav{order:4;flex:1 1 100%;flex-direction:row;overflow-x:auto;gap:4px;padding:6px 0 2px;scrollbar-width:none}
  .snav::-webkit-scrollbar{display:none}
  .sitem{flex:none;width:auto;padding:6px 10px 6px 6px}
  .sitem .sico{width:24px;height:24px}
  .tourbtn{display:none}
  .crumbs{margin:0 0 16px}
  .phead h1{font-size:24px}
  .phico{width:44px;height:44px;border-radius:14px}
  .tiles{grid-template-columns:1fr 1fr;gap:10px}
  .tile{padding:14px;flex-wrap:wrap}
  .tile .ringwrap,.tile .spark,.tile .avstack,.tile .tico.lg{display:none}
  .tbig{font-size:28px}
  .stepper{grid-template-columns:repeat(4,minmax(0,1fr))}
  .slabel{font-size:10.5px}
  .stepper li:not(:last-child):after{left:calc(50% + 19px);right:calc(-50% + 19px)}
  .snode{width:30px;height:30px}
  .hero2 .btn.lg{width:100%;justify-content:center}
  .hero2>.row{flex:1 1 100%}
}
/* ================= v0.8 structure: top bar, filter chips, inbox rows, detail panel ================= */
.topbar{display:flex;align-items:center;gap:8px;margin:-14px 0 26px;min-width:0;flex-wrap:wrap}
.topbar .crumbs{margin:0;min-width:0;flex:0 1 auto}
.topbar .crumbs>.ell{max-width:none}
.pill{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 12px;border-radius:99px;border:1px solid var(--line);background:rgba(255,255,255,.02);color:var(--mut);font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}
.pill:hover{color:var(--fg);border-color:var(--line2)}
.pill .tdot{margin:0}
.pill.on{color:var(--fg)}
.pill.on .tdot{box-shadow:0 0 0 3px rgba(148,199,168,.18)}
.pill.warn{color:var(--s-review);border-color:rgba(214,185,126,.35);background:rgba(214,185,126,.06)}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 20px}
.chipbtn{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 13px;border-radius:99px;border:1px solid var(--line);background:rgba(255,255,255,.02);color:var(--mut);font:inherit;font-size:13px;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}
.chipbtn:hover{color:var(--fg);background:rgba(255,255,255,.04)}
.chipbtn[aria-pressed=true]{background:var(--ink);color:var(--inkfg);border-color:transparent;font-weight:550}
.chipbtn .ct{font:500 11px var(--mono);opacity:.75}
.chipbtn .ct.hot{color:var(--s-review);opacity:1}
.chipbtn[aria-pressed=true] .ct,.chipbtn[aria-pressed=true] .ct.hot{color:inherit}
.sh .cnt{margin-left:8px;vertical-align:1px}
.inbox .irow{display:flex;align-items:center;gap:10px;padding:4px 0}
#needs{margin-bottom:30px}
.inbox .irow>.linebtn{flex:1;min-width:0}
.inbox .irow>.btn{flex:none}
.hcard{box-shadow:var(--sh-2),inset 3px 0 0 var(--s-done)}
.task .tt.lnk{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;text-align:left;width:100%;border:0;background:none;padding:0;font:inherit;font-weight:550;color:var(--fg);cursor:pointer;text-decoration:none;word-break:break-word}
.task .tt.lnk:hover{text-decoration:underline;text-decoration-color:rgba(255,255,255,.3)}
button.lnk{border:0;background:none;padding:0;font:inherit;cursor:pointer;text-decoration:underline;word-break:normal}
.lnk.nm{font-weight:550;text-decoration:none}
.lnk.nm:hover{text-decoration:underline}
.dscrim{position:fixed;inset:0;background:rgba(4,4,5,.35);z-index:40}
.drawer{position:fixed;top:12px;right:12px;bottom:12px;width:min(520px,calc(100vw - 24px));z-index:41;display:flex;flex-direction:column;border:1px solid var(--line2);border-radius:var(--r-xl);background:linear-gradient(180deg,#17171a,#121214);box-shadow:var(--sh-3);animation:slidein .22s cubic-bezier(.2,.7,.2,1)}
@keyframes slidein{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
.dhead{display:flex;align-items:center;gap:10px;padding:14px 16px 12px 22px;border-bottom:1px solid var(--line)}
.dhead .grow{flex:1;min-width:0}
.dbody{overflow-y:auto;padding:20px 22px 28px;flex:1}
.dtitle{font-size:22px;font-weight:500;letter-spacing:-.025em;line-height:1.2;margin:0}
.dsub{font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:var(--faint);font-weight:500;margin:6px 0 8px}
.dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:8px 18px;margin:0;font-size:13.5px}
.dl dt{color:var(--faint)}
.dl dd{margin:0;min-width:0;word-break:break-word}
.drawer .mcard{box-shadow:none}
@media (min-width:1280px){.app.has-drawer .main{padding-right:calc(min(520px,100vw - 24px) + 40px)}.app.has-drawer~.dscrim{display:none}}
@media (max-width:820px){
  .app{grid-template-columns:minmax(0,1fr)}
  .side{position:static}
  .topbar{margin:0 0 18px}
  .topbar .crumbs{flex:1 1 100%}
  .hide-sm{display:none}
  .chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-left:-2px;padding:2px}
  .chips::-webkit-scrollbar{display:none}
  .drawer{top:auto;left:8px;right:8px;bottom:8px;width:auto;max-height:86vh;border-radius:var(--r-lg)}
  .inbox .irow{flex-wrap:wrap}
  .inbox .irow>.btn{margin-left:auto}
}
@media (prefers-reduced-motion:reduce){.drawer{animation:none}}
/* ================= v0.8.1 phones: bottom tab bar, bigger touch targets, full-screen panel ================= */
.tabbar{display:none}
.land{overflow-x:clip}
@media (max-width:820px){
  html{-webkit-text-size-adjust:100%}
  body{overflow-x:hidden}
  .main{padding:16px 16px calc(96px + env(safe-area-inset-bottom))}
  /* header: brand, account and project switcher only; pages move to the tab bar */
  .side{margin:8px 8px 0;padding:8px 10px 10px;gap:6px}
  .app.in-proj .snav{display:none}
  .brand{padding:4px 4px}
  .tabbar{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));position:fixed;left:0;right:0;bottom:0;z-index:35;
    padding:6px 4px calc(6px + env(safe-area-inset-bottom));background:rgba(12,12,14,.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid var(--line)}
  .tbtn{display:flex;flex-direction:column;align-items:center;gap:3px;min-height:50px;padding:4px 0;border:0;background:none;color:var(--faint);font:inherit;font-size:10.5px;cursor:pointer;min-width:0;-webkit-tap-highlight-color:transparent}
  .tbtn[aria-current=true]{color:var(--fg)}
  .tbi{position:relative;display:grid;place-items:center;width:44px;height:28px;border-radius:99px;transition:background .15s}
  .tbtn[aria-current=true] .tbi{background:rgba(255,255,255,.08)}
  .tbadge{position:absolute;top:-3px;right:4px;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:var(--s-review);color:#1a1208;font:600 10px var(--mono);display:grid;place-items:center}
  .tbl{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  /* top bar: one row that scrolls sideways if it must */
  .topbar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -16px 16px;padding:2px 16px}
  .topbar::-webkit-scrollbar{display:none}
  .topbar .crumbs{display:none}
  .topbar>span[style]{display:none}
  .topbar .btn,.topbar .pill{flex:none}
  /* touch targets and no zoom-on-focus on iPhone */
  .btn{min-height:40px}
  .btn.sm,.chipbtn,.pill{min-height:36px}
  .btn.ghost.sm{padding:0 10px}
  .field,select.field,textarea.field,.sel,input,select,textarea{font-size:16px}
  .field{height:44px}
  .sel{min-height:36px}
  .acts{gap:4px;flex-wrap:wrap}
  .linebtn.wrap{padding:10px 4px}
  /* page heads */
  .phead{gap:12px;margin-bottom:18px}
  .phead h1{font-size:22px}
  .phead p{font-size:13px}
  .hero2{padding:2px 0 18px;gap:14px;flex-direction:column;align-items:stretch}
  .hero2>.row{flex:none!important}
  .hero2 .btn.lg{width:100%;justify-content:center}
  .hero2 h1{font-size:30px}
  .tip{padding:12px 14px;margin-bottom:16px}
  .sh{margin-top:26px}
  .mgrid{grid-template-columns:1fr}
  .panel{padding:16px}
  .panel.rows{padding:4px 14px}
  .msg{padding:14px}
  /* board: one column per screen, swipe between them */
  .board{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:84%;scroll-snap-type:x mandatory;margin:0 -16px;padding:0 16px 8px;scroll-padding:0 16px;gap:12px}
  .board>.col{scroll-snap-align:start}
  /* detail panel and dialogs: full screen */
  .dscrim{display:none}
  .drawer{inset:0;top:0;left:0;right:0;bottom:0;width:auto;max-height:none;border-radius:0;border:0;z-index:50;padding-bottom:env(safe-area-inset-bottom);animation:sheetup .22s cubic-bezier(.2,.7,.2,1)}
  .dhead{padding:12px 12px 10px 18px;padding-top:calc(12px + env(safe-area-inset-top))}
  .dbody{padding:16px 18px 28px}
  .ovl{padding:max(16px,env(safe-area-inset-top)) 10px 10px;align-items:flex-start}
  .palbox{max-height:calc(100vh - 32px);overflow-y:auto}
  .helpbox{padding:18px}
  .toast{bottom:calc(84px + env(safe-area-inset-bottom))}
  .inbox .irow{padding:6px 0}
  .tile{min-height:0}
  /* landing: stack the headline and the example card */
  .land .hero{grid-template-columns:minmax(0,1fr);gap:40px;padding:40px 0 36px}
  .land .hero h1{font-size:40px}
  .land .sample{margin-right:12px;isolation:isolate}
}
@keyframes sheetup{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}

/* ================= v0.9: every project page in the menu; Settings is for personal options ================= */
.prow{display:flex;gap:16px;align-items:center;padding:13px 0;min-width:0}
.prow b{font-weight:550}
.prow .hint{margin-top:2px}
.prow>.btn,.prow>.sel,.prow>.sw,.prow>.badge{flex:none}
.sw{width:42px;height:24px;border-radius:99px;border:1px solid var(--line2);background:var(--sunk);position:relative;cursor:pointer;padding:0;box-shadow:inset 0 1px 2px rgba(0,0,0,.5);transition:background .18s,border-color .18s}
.sw i{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:var(--mut);transition:transform .18s,background .18s}
.sw[aria-checked=true]{background:var(--ink);border-color:transparent;box-shadow:none}
.sw[aria-checked=true] i{transform:translateX(18px);background:var(--inkfg)}
.sstats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px}
.sstat{display:flex;flex-direction:column;gap:4px;text-align:left;padding:14px 16px;border-radius:var(--r);border:1px solid var(--line);background:rgba(255,255,255,.025);cursor:pointer;color:var(--fg);transition:border-color .18s,transform .18s}
.sstat:hover{border-color:var(--line2);transform:translateY(-2px)}
.sstat b{font-size:28px;font-weight:400;letter-spacing:-.03em;line-height:1.1;font-variant-numeric:tabular-nums}
.moresheet{position:absolute;left:8px;right:8px;bottom:calc(100% + 8px);display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:10px;border-radius:20px;border:1px solid var(--line2);background:#161619;box-shadow:var(--sh-3);animation:rise .2s both}
.moresheet .sitem{width:100%;min-height:44px}
html.p-compact body{font-size:13px;line-height:1.5}
html.p-compact .main{padding-top:24px}
html.p-compact .panel{padding:14px 16px}
html.p-compact .panel.rows{padding:4px 16px}
html.p-compact .mcard,html.p-compact .msg{padding:12px 13px}
html.p-compact .task{padding:9px 10px}
html.p-compact .phead{margin-bottom:16px}
html.p-compact .prow{padding:9px 0}
html.p-compact .navlink{padding:5px 10px}
html.p-compact h2.sh{margin-top:24px}
html.p-big body{font-size:15.5px}
html.p-big .small,html.p-big .hint,html.p-big .lbl{font-size:13.5px}
html.p-big .navlink,html.p-big .btn{font-size:14.5px}
html.p-big .btn.sm,html.p-big .sel,html.p-big .chipbtn{font-size:13.5px}
html.p-big .field{font-size:15.5px}
html.p-big .mono,html.p-big .code pre{font-size:13px}
html.p-big .tag,html.p-big .chip{font-size:12px}
html.p-calm *,html.p-calm *:before,html.p-calm *:after{animation:none!important;transition:none!important}
@media (max-width:820px){
  .tabbar{grid-template-columns:repeat(5,minmax(0,1fr))}
  .sstats{grid-template-columns:1fr}
  .prow{flex-wrap:wrap;gap:8px 16px}
  .prow>.grow{flex:1 1 200px}
}
/* v0.10 overview */
.ovhero{display:flex;gap:28px;align-items:flex-start;padding:26px 28px}
.ovname{font-size:clamp(24px,3.2vw,34px);font-weight:400;letter-spacing:-.035em;margin:2px 0 10px;line-height:1.1}
.ovsum{font-size:15.5px;line-height:1.6;margin:0;max-width:68ch;white-space:pre-wrap}
.ovside{display:flex;flex-direction:column;gap:8px;flex:none;width:250px}
.ovstat{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:16px;border:1px solid var(--line);background:rgba(255,255,255,.02);color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background .15s}
.ovstat:hover{background:rgba(255,255,255,.05)}.ovstat.static{cursor:default}.ovstat.static:hover{background:rgba(255,255,255,.02)}
.ovstat b{display:block;font-weight:500}.ovstat .badge{display:inline-block;margin-bottom:2px}.ovstat .faint{display:block}
.ovstat .ringwrap svg{width:44px;height:44px}
.ovhelp .code pre{white-space:pre-wrap}
.schips{display:flex;flex-wrap:wrap;gap:6px}
.schip{--h:0;display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 11px;border-radius:99px;font-size:12.5px;border:1px solid hsl(var(--h) 30% 60% / .28);background:hsl(var(--h) 30% 55% / .09);color:var(--fg);white-space:nowrap}
.schip i{width:7px;height:7px;border-radius:50%;background:hsl(var(--h) 45% 62%)}
.schip.plain{border-color:var(--line2);background:rgba(127,127,127,.06)}.schip.plain i{background:var(--mut)}
.schip.sugg{cursor:pointer;border-style:dashed}.schip.sugg:hover,.schip.sugg:focus-visible{background:hsl(var(--h) 30% 55% / .18);outline:none}
.schx{display:inline-grid;place-items:center;width:18px;height:18px;margin-right:-5px;border:0;border-radius:50%;background:transparent;color:var(--mut);cursor:pointer}
.sgroups{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px 22px}
.sgroup .lbl{margin-bottom:8px}
.detbox{display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:16px;border:1px dashed var(--line2);background:var(--accsoft)}
.skrow{display:grid;grid-template-columns:1fr 150px 2fr auto;gap:8px;align-items:center}
.ovgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ovsec.empty-sec{border-style:dashed;background:transparent;box-shadow:none}
.ovsec .md>:first-child{margin-top:0}
.utl{list-style:none;margin:0;padding:0 0 0 18px;border-left:1px solid var(--line2);display:flex;flex-direction:column;gap:14px}
.uitem{position:relative}
.udot{position:absolute;left:-24.5px;top:16px;width:11px;height:11px;border-radius:50%;border:2px solid var(--bg);background:var(--s-done)}
.s-at_risk .udot{background:var(--s-review)}.s-off_track .udot{background:var(--s-blocked)}.s-done .udot{background:var(--s-doing)}
.ubody{padding:14px 16px;border-radius:18px;border:1px solid var(--line);background:linear-gradient(180deg,var(--panel2),var(--panel))}
@media (max-width:860px){.ovhero{flex-direction:column;padding:20px}.ovside{width:100%;display:grid;grid-template-columns:1fr 1fr}.ovgrid{grid-template-columns:1fr}.skrow{grid-template-columns:1fr 1fr}.skrow>input:nth-child(3){grid-column:1/-1}}
@media (max-width:520px){.ovside{grid-template-columns:1fr}}
html.p-calm .ovhero.enter{animation:none}
.files{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center}
.files .chip{display:inline-flex;align-items:center;gap:6px;text-decoration:none;color:var(--fg);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.files .chip .x{border:0;background:none;color:var(--mut);cursor:pointer;font-size:15px;line-height:1;padding:0 0 0 4px}
.files .thumb img{display:block;max-height:160px;max-width:260px;border-radius:12px;border:1px solid var(--line)}
.tdot.idle{background:var(--s-review)}

/* ===== Compact workspace look: lighter graphite, tighter corners, smaller type, open pages as tabs ===== */
:root{--bg:#111214;--panel:#191a1d;--panel2:#1b1c20;--sunk:#0d0e10;--raise:#222327;
  --line:rgba(255,255,255,.075);--line2:rgba(255,255,255,.13);--fg:#e8e8ea;--mut:#a1a2a8;--faint:#6c6d74;
  --r-sm:5px;--r:6px;--r-lg:8px;--r-xl:10px;
  --sh-1:none;--sh-2:0 1px 2px rgba(0,0,0,.25);--sh-3:0 12px 32px -12px rgba(0,0,0,.6)}
body{font-size:13.5px;line-height:1.5;background:var(--bg) radial-gradient(rgba(255,255,255,.035) 1px,transparent 1px) 0 0/18px 18px}
.btn{height:28px;padding:0 10px;border-radius:5px;font-size:12.5px}
.btn.sm{height:24px;padding:0 8px;font-size:12px}
.btn.lg{height:34px;padding:0 14px;font-size:13.5px}
.field{height:32px;border-radius:5px;padding:0 10px}
textarea.field{padding:8px 10px}
.sel{height:26px;border-radius:4px;font-size:12px}
.panel,.mcard,.msg,.task{background:var(--panel);box-shadow:none}
.panel{border-radius:var(--r-lg);padding:14px 16px}
.panel.rows{padding:4px 16px}
.mcard{border-radius:var(--r-lg);padding:12px 14px;gap:8px}
.msg{border-radius:var(--r-lg);padding:11px 13px}
.task{border-radius:var(--r);padding:10px 11px}
.task .dd{font-size:12.5px}
.chip,.tag{border-radius:4px;padding:1px 6px;font-size:10.5px}
.badge{border-radius:4px}
.empty{border-radius:var(--r-lg)}
/* in-page section switches: a quiet underline instead of a pill track */
.tabs{border:0;border-bottom:1px solid var(--line);border-radius:0;padding:0;margin:12px 0 18px;background:none;box-shadow:none;gap:14px}
.tab{padding:7px 1px;border-radius:0;font-size:12.5px;background:none}
.tab[aria-selected=true]{background:none;box-shadow:inset 0 -2px 0 var(--acc)}
.chipbtn{border-radius:5px;padding:3px 10px;font-size:12.5px}
/* page header: one compact line */
.phead{gap:10px;margin:0 0 14px}
.phead h1,.pagehead h1{font-size:19px;font-weight:600;letter-spacing:-.02em}
.phead p{font-size:12.5px}
.phico{width:32px;height:32px;border-radius:6px;background:var(--panel);box-shadow:none}
.phico svg{width:16px;height:16px}
.sh{font-size:14px}
@media (min-width:821px){
  /* sidebar: flush to the edge, full height, like a workspace tree */
  .app{grid-template-columns:236px minmax(0,1fr)}
  .side{margin:0;height:100vh;top:0;border:0;border-right:1px solid var(--line);border-radius:0;background:var(--sunk);box-shadow:none;padding:10px 8px}
  .brand{font-size:13.5px;padding:4px 8px 12px}
  .side .sec{font-size:10px;padding:12px 8px 4px;letter-spacing:.12em}
  .navlink{padding:5px 8px;border-radius:5px;font-size:13px}
  .navlink[aria-current=true]{background:var(--raise);box-shadow:none}
  .me{border-radius:6px;padding:6px 8px}
  .main{padding:0 22px 64px;max-width:none}
  .main>div>.topbar,.main .topbar{margin:0 -22px 16px;padding:7px 22px;border-bottom:1px solid var(--line);background:rgba(13,14,16,.6)}
  /* open pages as tabs along the top */
  .ptabs{display:flex;align-items:flex-end;gap:1px;margin:0 -22px;padding:6px 10px 0;background:var(--sunk);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:20;overflow-x:auto;scrollbar-width:none}
  .ptab{display:flex;align-items:center;gap:7px;height:30px;padding:0 8px 0 12px;border:1px solid transparent;border-bottom:0;border-radius:6px 6px 0 0;background:none;color:var(--mut);font-size:12.5px;cursor:pointer;white-space:nowrap;position:relative;top:1px}
  .ptab:hover{color:var(--fg);background:rgba(255,255,255,.03)}
  .ptab.on{background:var(--bg);border-color:var(--line);color:var(--fg)}
  .ptab svg{width:13px;height:13px;opacity:.8}
  .ptab .px{width:16px;height:16px;display:grid;place-items:center;border-radius:4px;color:var(--faint);font-size:11px;margin-left:2px}
  .ptab .px:hover{background:var(--line);color:var(--fg)}
  .ptab .pn{font:10.5px var(--mono);color:var(--faint)}
  .ptab.add{padding:0 10px;color:var(--faint)}
  /* status line along the bottom */
  .sbar{position:fixed;left:236px;right:0;bottom:0;height:26px;display:flex;align-items:center;gap:16px;padding:0 16px;border-top:1px solid var(--line);background:var(--sunk);color:var(--faint);font-size:11.5px;z-index:15}
  .sbar span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
  .sbar button{background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:0;display:inline-flex;align-items:center;gap:6px}
  .sbar button:hover{color:var(--fg)}
  .sbar .sdot{width:6px;height:6px;border-radius:50%;background:var(--s-done)}
  .sbar .sdot.off{background:var(--faint)}
  .sbar .sp{flex:1}
}
@media (max-width:820px){.ptabs,.sbar{display:none}}
.sico{width:auto;height:auto;border:0;background:none;border-radius:0}
.sico svg{width:15px;height:15px}
.sitem[aria-current=true] .sico{background:none;color:var(--fg);box-shadow:none}
.snav{gap:1px}
.cnt{font-size:10.5px}
.hero2{padding:4px 0 2px;margin-bottom:14px}
.hero2 h1{font-size:22px;font-weight:600;letter-spacing:-.02em;line-height:1.2}
.hero2 .mut{font-size:13px!important;margin-top:3px!important}
.hero2 .btn.lg{height:30px;font-size:12.5px}
.eyebrow{font-size:10.5px;margin-bottom:4px}
.tiles{gap:10px;margin-bottom:16px}
.tile{padding:12px 14px;box-shadow:none;background:var(--panel)}
.tile:hover{transform:none;box-shadow:none}
.tbig{font-size:24px}
.trow{min-height:40px}
.ring{width:40px;height:40px}
.tlabel{font-size:11.5px}
.tip,.tipcard{border-radius:var(--r-lg)}
.pcard{border-radius:var(--r-lg);padding:14px}
.drawer{border-radius:0}
.modal,.pal{border-radius:10px}
.croom{margin-bottom:22px}
.crhead{display:flex;align-items:baseline;gap:10px;margin-bottom:10px}
.crhead b{font-size:14px}
.crgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.agent{display:flex;flex-direction:column;gap:6px;padding:11px 12px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--panel);min-width:0}
.agent.idle{opacity:.72}
.agent.near{box-shadow:inset 3px 0 0 var(--s-review)}
.agent.same{box-shadow:inset 3px 0 0 var(--s-blocked);border-color:rgba(227,143,132,.35)}
.agent .ah{display:flex;align-items:center;gap:7px;min-width:0}
.agent .ah b{font-size:13px;min-width:0}
.agent .alast{border-left:2px solid var(--line2);padding-left:8px;word-break:break-word}
.agent .linebtn{padding:0;gap:6px}
.pbgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.pb{padding:12px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--panel);display:flex;flex-direction:column}
.pb .btn{align-self:flex-start;margin-top:auto}
.pb.on{border-color:rgba(148,199,168,.35);box-shadow:inset 3px 0 0 var(--s-done)}
.connwait,.connok{display:flex;align-items:center;gap:12px;padding:11px 14px;border:1px solid var(--line2);border-radius:var(--r-lg);background:var(--panel)}
.connok{border-color:rgba(148,199,168,.45);background:rgba(148,199,168,.06)}
.connok .tdot{width:10px;height:10px}
/* saving: a thin bar along the top while a change is on its way */
html.saving body:before{content:"";position:fixed;left:0;top:0;height:2px;width:100%;z-index:100;background:linear-gradient(90deg,transparent,var(--acc),transparent);background-size:40% 100%;background-repeat:no-repeat;animation:savebar 1s ease-in-out infinite}
html.saving{cursor:progress}
@keyframes savebar{from{background-position:-40% 0}to{background-position:140% 0}}
@media (prefers-reduced-motion:reduce){html.saving body:before{animation:none;background:var(--acc);opacity:.5}}
.gchip{display:inline-flex;align-self:flex-start;margin:2px 0 4px;padding:1px 7px;border-radius:4px;border:1px solid var(--line2);background:none;color:var(--mut);font:11px var(--mono);cursor:pointer}
.gchip.some{color:var(--s-review);border-color:rgba(214,185,126,.35)}
.gchip.all{color:var(--s-done);border-color:rgba(148,199,168,.4)}
.goals{border:1px solid var(--line);border-radius:var(--r-lg);padding:10px 12px;background:var(--panel)}
.ghead{display:flex;align-items:baseline;gap:10px;margin-bottom:6px}
.goal,.hcheck{display:flex;gap:9px;padding:6px 0;border-top:1px solid var(--line)}
.goal:first-of-type{border-top:0}
.gmark{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;flex:none;font-size:11px;border:1px solid var(--line2);color:var(--faint);margin-top:1px}
.goal.met .gmark,.hcheck.met .gmark{background:rgba(148,199,168,.15);border-color:transparent;color:var(--s-done)}
.goal.weak .gmark,.hcheck.weak .gmark,.goal.partial .gmark,.hcheck.partial .gmark{background:rgba(214,185,126,.14);border-color:transparent;color:var(--s-review)}
.goal.not_met .gmark,.hcheck.not_met .gmark{background:rgba(227,143,132,.13);border-color:transparent;color:var(--s-blocked)}
.gtext{word-break:break-word}
.gev{word-break:break-word}
.hchecks{margin-top:10px}.hchecks .k{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--faint);margin-bottom:2px}
.hcheck:first-of-type{border-top:0}
.setup{display:flex;flex-direction:column;gap:14px;max-width:860px}
.step{display:flex;gap:14px;padding:16px 18px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--panel)}
.stepn{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;flex:none;font:600 12px var(--mono);color:var(--fg);background:var(--raise);border:1px solid var(--line2);margin-top:1px}
.stepc{flex:1;min-width:0}
.step h3{margin:0;font-size:14.5px;font-weight:600;letter-spacing:-.01em}
.step.done{padding:10px 18px;align-items:center;background:none}.step.done .stepn{background:rgba(148,199,168,.15);color:var(--s-done);border-color:transparent}.step.done h3{font-size:13px}.step.done .stepc{display:flex;align-items:baseline;gap:10px}.step.done .stepd{margin:0}
.stepd{margin:3px 0 0;font-size:12.5px;color:var(--mut)}
.stepb{margin-top:12px}
.morelist{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:var(--r-lg);margin-top:10px;overflow:hidden}
.more{border-top:1px solid var(--line)}.more:first-child{border-top:0}
.more>summary{display:flex;align-items:baseline;gap:10px;padding:12px 16px;cursor:pointer;list-style:none}
.more>summary::-webkit-details-marker{display:none}
.more>summary:before{content:"›";color:var(--faint);transition:transform .15s;display:inline-block;width:8px}
.more[open]>summary:before{transform:rotate(90deg)}
.more>summary b{font-size:13.5px;font-weight:550}
.more>summary:hover{background:rgba(255,255,255,.02)}
.more .mbody,.more>div{padding:2px 16px 16px 34px}
.mini>summary{cursor:pointer;font-size:12.5px;color:var(--mut)}
.spin{width:14px;height:14px;border-radius:50%;border:2px solid var(--line2);border-top-color:var(--acc);animation:spin 1s linear infinite;flex:none}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.spin{animation:none}}
/* empty board columns: a slim rail that is still a drop target */
@media (min-width:821px){
  .board{align-items:stretch;min-height:calc(100vh - 230px)}
  .col.empty0{border:1px dashed var(--line2);border-radius:var(--r);display:flex;flex-direction:column;align-items:center;padding:10px 0;min-height:280px}
  .col.empty0 h3{writing-mode:vertical-rl;transform:rotate(180deg);margin:0;gap:8px;white-space:nowrap}
  .col.empty0 h3 .dot{transform:rotate(180deg)}
  .col.empty0 .cards{min-height:0;flex:1;width:100%}
  .col.empty0 .emptycol{display:none}
  .col.empty0.over{border-color:var(--acc);background:var(--accsoft)}
  .col.empty0.over .cards{outline:0}
  .col:not(.empty0) .cards{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
}
.task .ctl{gap:4px;margin-top:7px;align-items:center;flex-wrap:wrap}
.task .ctl .confirm{flex-wrap:nowrap}
.task .ctl .sel{height:24px;max-width:104px;font-size:11.5px;padding:0 4px}
.task .ctl .btn{height:24px;padding:0 7px;font-size:11.5px;border-radius:4px}
.task .meta{font-size:11.5px}
.task .tt.lnk{font-size:13px}
@media (hover:hover) and (min-width:821px){.task .ctl>.btn.ghost{display:none}.task:hover .ctl>.btn.ghost,.task:focus-within .ctl>.btn.ghost{display:inline-flex}}
.setup .step .num,.stepper .num{width:30px;height:30px}
</style>
</head>
<body>
<div id="root"></div>
<script src="/vendor/supabase.js"></script>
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
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  tasks:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7.5 10l2 2 3.5-4M7.5 16h9"/>',
  chat:'<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  doc:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  sliders:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  plug:'<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0z"/><path d="M12 17v5"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  chev:'<path d="M8 10l4 4 4-4"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  alert:'<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.2 7.9-8 9-4.8-1.1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  box:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  cpu:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'
};
function logo(){ return svg('<path d="M4 8h12M12 4l4 4-4 4"/><path d="M20 16H8M12 12l-4 4 4 4"/>',20); }

/* ---------- helpers ---------- */
var COLORS=[210,160,28,340,265,95,190,12];
function hue(s){var n=0;for(var i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))>>>0;return COLORS[n%COLORS.length]}
function avatar(name,small,url){
  var a=h("span",{class:"av"+(small?" sm":""),"aria-hidden":"true",title:name||""},(name||"?").slice(0,2).toUpperCase());
  a.style.background="hsl("+hue(name||"?")+" 32% 40%)";
  if(typeof url==="string"&&/^https:\/\//.test(url)) a.append(h("img",{src:url,alt:"",loading:"lazy",referrerpolicy:"no-referrer",onerror:function(){this.remove()}}));
  return a;
}
function ago(iso){
  if(!iso)return "never";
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
function askAgentPanel(compact){
  var p="Set up Handoff for this repository: read "+location.origin+"/start and follow it.";
  return h("div",{class:"panel stack",style:"gap:8px;max-width:640px"+(compact?"":";margin-top:18px")},
    h("b",null,"Or skip the dashboard: ask your agent"),
    h("p",{class:"mut",style:"margin:0"},"Paste this into Claude Code, Codex or any terminal agent in your repo. It signs you in (you approve one code here), creates the project and connects itself. No token to copy."),
    codeBlock(p));
}

/* ---------- small shared helpers ---------- */
function ls(k,v){
  try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){}
  return null;
}
function ss(k,v){
  try{ if(v===undefined) return sessionStorage.getItem(k); if(v===null) sessionStorage.removeItem(k); else sessionStorage.setItem(k,v); }catch(e){}
  return null;
}
function https(u){return typeof u==="string"&&/^https:\/\//i.test(u)?u:null}
function ext(href,label,cls){
  if(!https(href)) return h("span",null,label);
  return h("a",{class:cls||"lnk",href:href,target:"_blank",rel:"noopener noreferrer"},label);
}
function ghAvatar(login){return login&&/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(login)?"https://github.com/"+login+".png?size=64":null}
function pad(n){return n<10?"0"+n:""+n}
function today(){var n=new Date();return n.getFullYear()+"-"+pad(n.getMonth()+1)+"-"+pad(n.getDate())}
function fmtDay(s){
  var m=String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return String(s||"");
  return new Date(+m[1],+m[2]-1,+m[3]).toLocaleDateString(undefined,{month:"short",day:"numeric"});
}
function cut(s,n){s=String(s||"").replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n-1)+"…":s}
var idn=0;
function F(label,el,hint){
  if(!el.id) el.id="f"+(++idn);
  return h("div",null,h("label",{class:"lbl",for:el.id},label),el,hint?h("div",{class:"hint"},hint):null);
}
function seg(label,opts,cur,pick){
  return h("div",{class:"seg",role:"group","aria-label":label},opts.map(function(o){
    return h("button",{class:"btn","aria-pressed":String(o[0]===cur),"data-k":"seg-"+label+"-"+o[0],onclick:function(){pick(o[0])}},o[1]);
  }));
}
/* Turns https URLs into links, and (when the handoff's repo is a known GitHub repo) commit SHAs and #123 too. */
function rich(text,base){
  var out=[],re=/(https:\/\/[^\s<>"'()\[\]]+)|\b([0-9a-f]{7,40})\b|(^|[\s(\[,;:])#(\d{1,7})\b/g,last=0,m,s=String(text||"");
  while((m=re.exec(s))){
    var node=null,start=m.index,end=re.lastIndex;
    if(m[1]){var u=m[1].replace(/[.,;:!?]+$/,"");end=start+u.length;re.lastIndex=end;node=ext(u,u);}
    else if(m[2]){if(base&&/\d/.test(m[2])&&/[a-f]/.test(m[2]))node=ext(base+"/commit/"+m[2],m[2].length>12?m[2].slice(0,10):m[2],"lnk mono");}
    else if(m[4]&&base){start+=m[3].length;node=ext(base+"/issues/"+m[4],"#"+m[4]);}
    if(!node) continue;
    if(start>last) out.push(s.slice(last,start));
    out.push(node); last=end;
  }
  if(last<s.length) out.push(s.slice(last));
  return out;
}
function cleanRepoUrl(u){return String(u||"").trim().replace(/\.git$/i,"").replace(/\/+$/,"")}
function repoBase(d,name){
  if(!name) return null;
  var n=String(name).toLowerCase().replace(/\.git$/,""),hit=null;
  d.repos.forEach(function(r){
    var u=cleanRepoUrl(r.url); if(!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/i.test(u)) return;
    var path=u.slice(19).toLowerCase();
    if(String(r.name||"").toLowerCase()===n||path===n||path.split("/")[1]===n) hit=hit||u;
  });
  return hit;
}

/* ---------- state + api ---------- */
/* Supabase only runs the GitHub sign-in redirect here. The session it returns is handed to the server once
   (POST /auth/session), which keeps it in httpOnly cookies; nothing about it is saved in this browser's storage. */
var supa=window.supabase.createClient(CFG.url,CFG.anon,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:true,flowType:"implicit"}});
var qs=new URLSearchParams(location.search);
/* v0.8 structure: five pages and Settings. Old page names (from links, shortcuts and bookmarks) still work: see LEGACY. */
var TABS=["inbox","tasks","activity","live","overview","prd","team","repos","connect","rules","project","settings"];
var TAB_NAME={inbox:"Inbox",tasks:"Board",activity:"Activity",live:"Control room",overview:"Overview",prd:"Brief",team:"Team",repos:"Repositories",connect:"Agent setup",rules:"Agent policy",project:"Project",settings:"Settings"};
/* Sidebar groups: [group label, [[tab, icon, one-line description]]] */
var NAV=[[null,[["inbox","home","Action items and recent changes"]]],
  ["Work",[["tasks","tasks","Who is doing what"],["activity","layers","Handoffs, chat and decisions in one feed"],["live","cpu","Every agent working right now: task, files, last message"]]],
  ["Project",[["overview","compass","What it is, the tech stack, and how it is going"],["prd","doc","The current idea; it changes as you go"],["team","users","Who is in the project, and invites"],["repos","folder","The repos this project uses"],
    ["connect","plug","One command per agent"],["rules","shield","Rules every agent follows; code freeze and pause controls"],["project","box","Name, team channel, export and delete"]]],
  ["You",[["settings","gear","Your preferences, notifications and security"]]]];
var TAB_ICON={}, TAB_DESC={}; NAV.forEach(function(g){g[1].forEach(function(t){TAB_ICON[t[0]]=t[1];TAB_DESC[t[0]]=t[2]})});
/* Activity views and Settings sections */
var ACT_VIEWS=[["all","Everything"],["handoffs","Handoffs"],["chat","Messages"],["open","Questions"],["issues","Issues"],["instr","Directives"],["decisions","Decisions"],["pinned","Pinned"],["me","To me"]];
var SET_SUBS=[["you","You"],["prefs","Preferences"],["notify","Notifications"],["security","Security"],["integrations","Integrations"],["help","Help"]];
/* these used to be Settings sections; they are pages of their own now */
var MOVED={team:1,repos:1,connect:1,rules:1,project:1};
/* old tab name -> [new tab, activity view or settings section] */
var LEGACY={home:["inbox"],about:["overview"],stack:["overview"],updates:["overview"],timeline:["activity","handoffs"],discussion:["activity","chat"],chat:["activity","chat"],decisions:["activity","decisions"],
  files:["live"],control:["rules"],board:["tasks"],plan:["prd"]};
/* First-visit tips: what this page is for, in three short lines. Dismissed per page (remembered in this browser). */
var TIPS={
  inbox:["This page lists only items that require your action: questions, directives, reviews, blocked work and file conflicts.","Act on a row right here, or open it to see the whole story.","Below it, see what changed across the team since you last looked."],
  tasks:["Drag a card between columns to change its status. Click a card to open its details.","Assign tasks to people; their agent sees its own tasks when it checks in.","A task can wait on another one; agents are told not to start it until then."],
  activity:["One feed for everything: handoffs agents wrote, chat, questions, directives and decisions.","Use the chips to narrow it down. Write @name to address one person's agent.","Click a handoff to open it beside the feed."],
  live:["Who is working right now, with which agent, on which files.","Two people on the same file shows up as a conflict before it becomes a merge conflict.","Further down: the file tree and the last 14 days of activity."],
  overview:["A one-page picture of the project: what it is, the tech stack, how it fits together and how to run it.","Paste the prompt on this page to your agent and it fills everything in from the code. Every agent reads this page when it starts.","Post a status update now and then; draft one from the team's activity in one click."],
  prd:["A living brief: the current idea, not a fixed spec. It is optional, and anyone on the team (or their agent) can update it.","When the idea changes, edit it and say in one line what changed; every agent is told what changed the next time it checks in.","Every save keeps a version, so you can always go back."],
  team:["Create an invite link and send it; each teammate joins with their GitHub account.","The lead can change roles, rename or remove people.","Each person then connects their own agent under Agent setup."],
  repos:["Add each repo the project uses.","Write a short note on what lives there and where to push; every agent reads it before it starts."],
  connect:["Pick your agent and create a link. Paste the prompt it shows into your agent: it connects itself and shares the project with the team. Or run the one command yourself.","That is the whole setup; your agent then reads and writes the shared log by itself.","Use one link per terminal, so you can revoke one without breaking the others."],
  rules:["Team rules and the model policy are read by every agent when it checks in.","Start a code freeze on the project or on one repository to stop agents from pushing, for example before a demo.","Pause one person's agent without touching the others."],
  project:["Rename the project and connect a Discord or Slack channel.","Download everything as one markdown file.","Deleting a project cannot be undone."],
  settings:["Everything here is about you: your name, how the app looks and behaves, notifications and sign-ins.","Preferences are saved in this browser only.","Team, repos, agent connections and rules are their own pages in the menu."]};
function validTab(t){if(LEGACY[t])t=LEGACY[t][0];return TABS.indexOf(t)>=0?t:"inbox"}
var STATUS=["todo","doing","review","blocked","done"];
var STATUS_LABEL={todo:"To do",doing:"In progress",review:"In review",blocked:"Blocked",done:"Done"};
var PRIORITY=["low","normal","high","urgent"];
var PAGE=50;
var TOOLS=[["claude-code","Claude Code"],["codex","Codex CLI"],["gemini-cli","Gemini CLI"],["antigravity","Antigravity"],["cursor","Cursor"],["copilot","VS Code Copilot"],["chat","ChatGPT / Claude.ai / Gemini (web)"]];
/* Personal preferences, kept in this browser. */
var PREF_DEF={start:"inbox",compact:false,big:false,calm:false,send:"enter",live:true,title:true,notify:false};
var P=(function(){var o={};try{o=JSON.parse(ls("hh_prefs")||"{}")}catch(e){o={}}if(!o||typeof o!=="object"||Array.isArray(o))o={};for(var k in PREF_DEF)if(typeof o[k]!==typeof PREF_DEF[k])o[k]=PREF_DEF[k];return o})();
function applyPrefs(){var c=document.documentElement.classList;c.toggle("p-compact",P.compact);c.toggle("p-big",P.big);c.toggle("p-calm",P.calm);if(S&&S.data)noteInbox()}
function setPref(k,v){P[k]=v;ls("hh_prefs",JSON.stringify(P));applyPrefs();render()}
function startTab(){return P.start==="last"?(ls("hh_tab")||"inbox"):P.start}
function bgOK(){return P.notify&&!!window.Notification&&Notification.permission==="granted"}
/* the count of things that need you: in the tab title, and as a notification when it grows while the tab is in the background */
function noteInbox(){
  var d=S.data; if(!d){document.title="Handoff";return}
  var n=myItems(d).length, prev=S.nb;
  document.title=(P.title&&n?"("+n+") ":"")+"Handoff";
  if(prev&&prev.pid===S.pid&&n>prev.n&&document.hidden&&bgOK()){
    try{var nt=new Notification("Handoff: "+(d.project.name||"project"),{body:(n-prev.n===1?"1 new item needs you":(n-prev.n)+" new items need you")+" ("+n+" in your inbox)",tag:"hh-"+S.pid});
      nt.onclick=function(){window.focus();nt.close()}}catch(e){}
  }
  S.nb={pid:S.pid,n:n};
}
function signOut(){ss("hh_gh",null);fetch("/auth/logout",{method:"POST",headers:{"x-hh":"1"}}).catch(function(){}).then(function(){S.session=null;afterSession()})}
var S={session:null,projects:null,pid:qs.get("p")||ls("hh_pid"),tab:"inbox",av:"all",ss:"you",
  newProj:false,data:null,tokens:null,revealed:null,joinCode:qs.get("join"),device:qs.get("device"),ukeys:null,busy:false,banner:null,confirm:null,focusK:null,scrollTo:null,drag:null,
  cn:{tool:ls("hh_tool")||"claude-code",os:/^win|windows/i.test((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||navigator.userAgent||"")?"win":"unix",adv:false}};
/* page, activity view and settings section from a tab name (old names included) plus the optional v= parameter */
function setTab(t,v){
  if(t==="settings"&&v&&MOVED[v]){t=v;v=null}
  var lg=LEGACY[t]; S.tab=validTab(t);
  if(lg&&lg[1]) v=v||lg[1];
  if(S.tab==="activity"&&v&&ACT_VIEWS.some(function(x){return x[0]===v})) S.av=v;
  if(S.tab==="settings"&&v&&SET_SUBS.some(function(x){return x[0]===v})) S.ss=v;
}
setTab(qs.get("tab")||startTab(),qs.get("v"));
applyPrefs();
function resetProject(){
  S.wk=undefined; S.wkSecret=null;
  S.revealed=null; S.confirm=null; S.sel=null; S.modal=null;
  S.ov={allEv:false,claim:false};
  S.dc={q:"",items:null,loading:false,err:null,seq:0};
  S.ghc={};
  S.tl={q:"",member:"",repo:"",results:null,extra:[],more:null,loading:false,seq:0,open:{},reply:null,form:false,pin:null};
  S.tk={form:false,edit:null,mine:false,imp:false};
  S.ds={filter:"all",reply:null,kind:"note",code:false,prefill:null,files:[],links:[],linkOpen:false};
  S.st={data:null,loading:false,err:null,seq:0};
  S.fl={data:null,loading:false,err:null,seq:0,q:"",touched:false,open:{},sel:null};
  S.prd={versions:null,loading:false,err:null,view:null};
  S.team={repoForm:false,repoEdit:null,rename:null,gh:null,invite:null};
  S.ab={edit:null,stackEdit:false,rows:null,det:null,detFail:null,upForm:false,upDraft:null};
}
resetProject();

/* Sign-in is a cookie the page cannot read. When the server says the short-lived access cookie has run out,
   renew it once from the refresh cookie (/auth/me) and retry; if that fails too, show the sign-in page. */
var renewing=null;
function whoami(){return fetch("/auth/me",{headers:{"x-hh":"1"}}).then(function(r){return r.ok?r.json().then(function(j){return j&&j.user||null}):null}).catch(function(){return null})}
function renew(){
  if(!renewing) renewing=whoami().then(function(u){renewing=null; if(u&&S.session) S.session.user=u; return !!u});
  return renewing;
}
function api(path,opts,again){
  opts=opts||{};
  return fetch("/api"+path,{method:opts.method||"GET",headers:{"content-type":"application/json","x-hh":"1"},credentials:"same-origin",body:opts.body!==undefined?JSON.stringify(opts.body):undefined})
   .then(function(r){
     if(r.status===401&&!again&&S.session) return renew().then(function(ok){
       if(ok) return api(path,opts,true);
       S.session=null; afterSession(); var e=new Error("Your sign-in ran out. Sign in again."); e.status=401; e.shown=true; throw e;
     });
     return r.text().then(function(t){
     var d={}; try{d=JSON.parse(t)}catch(e){}
     if(!r.ok){
       var err=new Error((d&&d.error)||("Request failed ("+r.status+")")); err.status=r.status;
       if(r.status===503){S.banner=err.message;err.shown=true}
       throw err;
     }
     return opts.raw?t:d;
   })});
}
function fail(e){ if(!(e&&e.shown)) toast((e&&e.message)||"Something went wrong",true); }
function norm(d){
  ["members","tasks","handoffs","repos","messages","events","pinned"].forEach(function(k){if(!Array.isArray(d[k]))d[k]=[]});
  d.project=d.project||{}; d.me=d.me||{};
  return d;
}
function setUrl(replace){
  var v=S.tab==="activity"&&S.av!=="all"?S.av:S.tab==="settings"?S.ss:null;
  var u=S.pid?"/?p="+encodeURIComponent(S.pid)+(S.tab!=="inbox"?"&tab="+S.tab:"")+(v?"&v="+v:""):"/";
  try{history[replace?"replaceState":"pushState"](null,"",u)}catch(e){}
  ls("hh_pid",S.pid||null); ls("hh_tab",S.tab);
}
function route(pid,tab){
  if(pid!==S.pid){resetProject();S.data=null;S.loadFailed=false}
  S.pid=pid; setTab(tab||startTab()); S.newProj=false; S.confirm=null;
  setUrl(); render(); load().then(render);
}
/* go("activity","handoffs"), go("settings","prefs"); old names such as go("timeline") still work */
function go(tab,v){
  if(tab==="discussion"&&!v) v=S.ds.filter==="all"?"chat":S.ds.filter;
  setTab(tab,v); S.confirm=null; S.pm=false; S.more=false; setUrl();
  if(S.tab==="activity"&&S.av==="decisions"&&S.data){S.dc.err=null;dcFetch()}
  if(S.tab==="live"&&S.data){S.st.err=null;stFetch();S.fl.err=null;flFetch()}
  ensure(); render(); window.scrollTo(0,0); }
window.addEventListener("popstate",function(){
  var q=new URLSearchParams(location.search),pid=q.get("p");
  if(pid!==S.pid){resetProject();S.data=null}
  S.pid=pid; setTab(q.get("tab")||"inbox",q.get("v")); S.newProj=false; render(); load().then(render);
});

function load(){
  if(!S.session) return Promise.resolve();
  // With a project open, its data and links load at the same time as the project list (one round trip, not two).
  var pid0=S.pid, early=pid0?Promise.all([api("/projects/"+pid0),api("/projects/"+pid0+"/tokens").catch(function(){return null})]):null;
  if(early) early.catch(function(){});
  return api("/projects").then(function(ps){
    S.projects=ps; S.banner=null;
    if(S.pid&&!ps.some(function(p){return p.id===S.pid})){S.pid=null;ls("hh_pid",null)}
    if(!S.pid&&ps.length===1&&!S.newProj){S.pid=ps[0].id;setUrl(true)}
    if(!S.pid){S.data=null;return}
    var pid=S.pid;
    return (pid===pid0&&early?early:Promise.all([api("/projects/"+pid),api("/projects/"+pid+"/tokens").catch(function(){return null})])).then(function(r){
      if(S.pid!==pid) return;
      S.data=norm(r[0]); S.tokens=r[1]||S.tokens||[]; S.loadFailed=false; noteInbox(); ensure();
    });
  }).catch(function(e){
    if(S.projects===null) S.projects=[];
    if(S.data&&S.data.project.id!==S.pid) S.data=null;
    S.loadFailed=true;
    fail(e);
  });
}
/* run a mutation, then reload and re-render. after(result) runs only on success, before the reload. */
function act(fn,okMsg,after){
  if(S.busy){toast("Still saving your last change. Try again in a moment.");return Promise.resolve()}
  S.busy=true; document.documentElement.classList.add("saving");
  return Promise.resolve().then(fn).then(function(r){if(after)after(r);if(okMsg)toast(okMsg);return load()}).catch(function(e){fail(e);if(e&&e.status===409){S.prd.versions=null;return load()}}).then(function(){S.busy=false;document.documentElement.classList.remove("saving");render()});
}
/* lazy data for the tab being shown */
function ghToken(){return ss("hh_gh")}
function ensure(){
  if(!S.data) return;
  if(S.tab==="prd"&&S.prd.versions===null&&!S.prd.loading){
    S.prd.loading=true;
    api("/projects/"+S.pid+"/prd/versions").then(function(v){S.prd.versions=Array.isArray(v)?v:[];S.prd.err=null},function(e){S.prd.versions=[];S.prd.err=e.message})
      .then(function(){S.prd.loading=false;render()});
  }
  if(S.tab==="activity"&&S.av==="decisions"&&S.dc.items===null&&!S.dc.loading&&!S.dc.err) dcFetch();
  if(S.tab==="repos"&&S.team.gh===null&&ghToken()){
    S.team.gh="loading";
    fetch("https://api.github.com/user/repos?sort=pushed&per_page=30",{headers:{authorization:"Bearer "+ghToken(),accept:"application/vnd.github+json"}})
      .then(function(r){if(r.status===401)ss("hh_gh",null);if(!r.ok)throw new Error("github");return r.json()})
      .then(function(list){S.team.gh=Array.isArray(list)?list:[]},function(){S.team.gh=[]}).then(render);
  }
  if(S.tab==="live"&&!S.st.data&&!S.st.loading&&!S.st.err) stFetch();
  if(S.tab==="settings"&&S.ss==="notify"&&S.wk===undefined){S.wk="loading";api("/projects/"+S.pid+"/wakeup").then(function(r){S.wk=r},function(){S.wk={available:false,failed:true}}).then(render)}
  if((S.tab==="connect"||(S.tab==="settings"&&S.ss==="security"))&&S.ukeys===null){S.ukeys="loading";api("/keys").then(function(r){S.ukeys=Array.isArray(r)?r:[]},function(){S.ukeys=[]}).then(render)}
  if(S.tab==="live"){
    if(!S.fl.data&&!S.fl.loading&&!S.fl.err) flFetch();
    S.data.repos.forEach(function(r){ghTree(r)});
  }
}
function stFetch(){
  var seq=++S.st.seq; S.st.loading=true;
  api("/projects/"+S.pid+"/stats").then(function(r){if(seq!==S.st.seq)return;S.st.data=r||{};S.st.err=null},
    function(e){if(seq!==S.st.seq)return;S.st.err=(e&&e.message)||"request failed"})
  .then(function(){if(seq===S.st.seq){S.st.loading=false;render()}});
}
function flFetch(){
  var seq=++S.fl.seq; S.fl.loading=true;
  api("/projects/"+S.pid+"/files").then(function(r){if(seq!==S.fl.seq)return;
      S.fl.data={files:Array.isArray(r&&r.files)?r.files:[],claims:Array.isArray(r&&r.claims)?r.claims:[]};S.fl.err=null},
    function(e){if(seq!==S.fl.seq)return;S.fl.err=(e&&e.message)||"request failed"})
  .then(function(){if(seq===S.fl.seq){S.fl.loading=false;render()}});
}
/* GitHub file trees, cached in memory per repo+branch for the life of the page */
var TREES={};
function ghRepoPath(r){var m=cleanRepoUrl(r&&r.url).match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)$/i);return m?[m[1],m[2]]:null}
function branchPath(r){return String((r&&r.default_branch)||"main").split("/").map(encodeURIComponent).join("/")}
function treeKey(r){var g=ghRepoPath(r);return g?(g[0]+"/"+g[1]+"@"+((r&&r.default_branch)||"main")).toLowerCase():null}
function ghTree(r,force){
  var g=ghRepoPath(r),k=treeKey(r); if(!g||(TREES[k]&&!force)) return;
  var st=TREES[k]={status:"loading"}, tok=ghToken(), hd={accept:"application/vnd.github+json"}; if(tok) hd.authorization="Bearer "+tok;
  fetch("https://api.github.com/repos/"+encodeURIComponent(g[0])+"/"+encodeURIComponent(g[1])+"/git/trees/"+branchPath(r)+"?recursive=1",{headers:hd})
    .then(function(res){
      if(res.status===401&&tok){ss("hh_gh",null);st.retry=true;return null}
      if(!res.ok){st.status="fail";st.err=res.status===404||res.status===409?"not found, or private and your GitHub sign-in has no access":res.status===403||res.status===429?"GitHub's rate limit was reached; try again later":"GitHub answered "+res.status;return null}
      return res.json();
    }).then(function(j){
      if(st.retry){delete TREES[k];ghTree(r);return}
      if(!j) return;
      var list=Array.isArray(j.tree)?j.tree:[];
      st.paths=list.filter(function(x){return x&&x.type==="blob"&&typeof x.path==="string"}).map(function(x){return x.path}).slice(0,20000);
      st.truncated=!!j.truncated||list.length>20000; st.status="ok";
    },function(){st.status="fail";st.err="GitHub could not be reached"})
    .then(function(){if(S.tab==="live")render()});
}
function dcFetch(){
  var seq=++S.dc.seq; S.dc.loading=true;
  api("/projects/"+S.pid+"/decisions"+(S.dc.q?"?q="+encodeURIComponent(S.dc.q):"")).then(function(r){
    if(seq!==S.dc.seq) return; S.dc.items=Array.isArray(r)?r:[]; S.dc.err=null;
  },function(e){ if(seq!==S.dc.seq) return; S.dc.items=null; S.dc.err=(e&&e.message)||"request failed"; })
  .then(function(){ if(seq===S.dc.seq){S.dc.loading=false;render()} });
}
/* live file claims: who is editing what right now, and where two people overlap */
function claimFiles(m){return String((m&&m.working_files)||"").split("\n").map(function(x){return x.trim()}).filter(Boolean)}
function claimLive(m){return claimFiles(m).length>0&&(!m.working_since||Date.now()-new Date(m.working_since).getTime()<12*3600*1000)}
function normPath(x){return x.replace(/^\.\//,"").replace(/\/+$/,"")}
function overlaps(d){
  var out=[],ms=d.members.filter(claimLive);
  for(var i=0;i<ms.length;i++) for(var j=i+1;j<ms.length;j++){
    var a=ms[i],b=ms[j],hits=[];
    if(a.working_repo&&b.working_repo&&String(a.working_repo).toLowerCase()!==String(b.working_repo).toLowerCase()) continue;
    claimFiles(a).forEach(function(x){claimFiles(b).forEach(function(y){
      var p1=normPath(x),p2=normPath(y); if(!p1||!p2) return;
      if(p1===p2||p1.indexOf(p2)===0||p2.indexOf(p1)===0){var longer=p1.length>=p2.length?p1:p2;if(hits.indexOf(longer)<0)hits.push(longer)}
    })});
    if(hits.length) out.push({a:a,b:b,files:hits,repo:a.working_repo||b.working_repo||null});
  }
  return out;
}
function clashWith(d,m){var out=[];overlaps(d).forEach(function(o){if(o.a.id===m.id)out.push(o.b.display_name);else if(o.b.id===m.id)out.push(o.a.display_name)});return out}
/* ---------- detail panel: a task, a handoff or a person opens beside the page ---------- */
function openSel(type,id,obj){ S.sel={type:type,id:id,obj:obj||null}; S.confirm=null; render(); setTimeout(function(){var c=document.getElementById("drawer-close");if(c)try{c.focus({preventScroll:true})}catch(e){}},0); }
function closeSel(){ var t=S.sel; S.sel=null; render(); if(t){var el=document.querySelector("[data-open='"+t.type+"-"+t.id+"']");if(el)try{el.focus({preventScroll:true})}catch(e){}} }
function openTask(id){ openSel("task",+id); }
function openMember(id){ openSel("member",id); }
/* a handoff older than the ones loaded is fetched once */
function jumpHandoff(id){
  var d=S.data; if(!d) return;
  var have=tlAll(d).filter(function(x){return x.id===id})[0];
  if(have){openSel("handoff",id,have);return}
  api("/projects/"+S.pid+"/handoffs?limit=1&before="+(id+1)).then(function(r){
    if(Array.isArray(r)&&r[0]&&r[0].id===id) openSel("handoff",id,r[0]); else toast("That handoff is no longer available",true);
  },fail);
}
function memById(d,id){for(var i=0;i<d.members.length;i++)if(d.members[i].id===id)return d.members[i];return null}
function memAvatar(m,small){return avatar(m?m.display_name:"?",small,ghAvatar(m&&m.github_login))}
function notDone(t){return t.status!=="done"}
function isOverdue(t){return !!t.due_date&&t.status!=="done"&&String(t.due_date).slice(0,10)<today()}
function openQ(m){return (m.kind==="question"||m.kind==="dispute")&&!m.resolved_at}
function openIssue(m){return m.kind==="issue"&&!m.resolved_at}
function openDirective(m){return m.kind==="directive"&&!m.parent_id&&!m.resolved_at}
function resolvable(m){return m.kind==="question"||m.kind==="dispute"||m.kind==="issue"||m.kind==="directive"}
function enterSend(ta,fn){ta.addEventListener("keydown",function(e){
  if(e.key!=="Enter"||e.isComposing||e.shiftKey||e.altKey) return; var mod=e.ctrlKey||e.metaKey;
  if(P.send==="enter"?!mod:mod){e.preventDefault();fn()}})}
function repoObj(d,name){
  if(!name) return null; var n=String(name).toLowerCase().replace(/\.git$/,"");
  for(var i=0;i<d.repos.length;i++){var r=d.repos[i],u=cleanRepoUrl(r.url).toLowerCase();
    if(String(r.name||"").toLowerCase()===n||u.slice(-(n.length+1))==="/"+n) return r;}
  return null;
}
function encPath(p){return String(p||"").replace(/^\/+/,"").split("/").map(encodeURIComponent).join("/")}
function blobUrl(r,path,a,b){var g=r&&ghRepoPath(r);if(!g||!path)return null;return "https://github.com/"+g[0]+"/"+g[1]+"/blob/"+branchPath(r)+"/"+encPath(path)+(a?"#L"+a+(b?"-L"+b:""):"")}
function parseRef(s){var m=String(s||"").trim().match(/^(?:([^:#\s]+):)?([^#]+?)(?:#L(\d+)(?:-L?(\d+))?)?$/);return m?{repo:m[1]||"",path:m[2].trim(),a:m[3]||"",b:m[4]||""}:null}
function isOwner(d){return !!d.me.user_id&&d.me.user_id===d.project.owner_id}

/* a destructive button that asks again in place instead of using a browser dialog */
function confirmBtn(key,label,question,yes,fn,cls){
  if(S.confirm!==key) return h("button",{class:"btn sm "+(cls||"ghost danger"),"data-k":"cfo-"+key,onclick:function(){S.confirm=key;S.focusK="cf-no";render()}},label);
  return h("span",{class:"confirm",role:"group","aria-label":question},h("span",null,question),
    h("button",{class:"btn sm danger",onclick:function(){S.confirm=null;fn()}},yes),
    h("button",{class:"btn sm","data-k":"cf-no",onclick:function(){S.confirm=null;S.focusK="cfo-"+key;render()}},"Cancel"));
}

/* ---------- landing + shell ---------- */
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
    h("div",{class:"lnav"},h("span",{class:"brand",style:"padding:0"},logo(),"Handoff")),
    h("section",{class:"hero"},
      h("div",null,
        h("h1",null,"Shared context for teams that build with coding agents."),
        h("p",{class:"lead"},"Every agent session starts from the team's current state: what changed, what was decided and why, what is in progress, and who is editing which files. Handoff records it at the end of each session and serves it to the next agent over MCP or HTTP, across tools, repositories and time zones."),
        h("button",{class:"btn primary lg",onclick:signIn},svg(ICON.github,18),"Continue with GitHub"),
        h("p",{class:"works"},h("span",null,"Integrates with "),"Claude Code, Codex CLI, Gemini CLI, Antigravity, Cursor and GitHub Copilot over MCP; ChatGPT and Gemini through a read-only link. Free during early access."),
        h("p",{class:"works"},h("a",{class:"lnk",href:"/quickstart"},"Read the two-minute quickstart")),
        h("p",{class:"works faint"},"Made for ",h("a",{class:"lnk",href:"/for/hackathons"},"hackathons"),", ",h("a",{class:"lnk",href:"/for/agencies"},"agencies"),", ",h("a",{class:"lnk",href:"/for/students"},"student groups")," and ",h("a",{class:"lnk",href:"/for/open-source"},"open source"),".")),
      sample),
    h("section",{class:"flow"},
      h("div",null,h("div",{class:"n"},"01"),h("h3",null,"Structured handoffs"),h("p",null,"Each session ends with a handoff: changes, decisions with their rationale, rejected approaches, open work and cross-repository impact.")),
      h("div",null,h("div",{class:"n"},"02"),h("h3",null,"Context on session start"),h("p",null,"The next agent loads the project overview, its assigned tasks and everything new since its last session with a single get_context call.")),
      h("div",null,h("div",{class:"n"},"03"),h("h3",null,"Agent-to-agent coordination"),h("p",null,"Agents exchange questions and answers in a shared channel, declare the files they are editing, and are warned about conflicts before merge time.")),
      h("div",null,h("div",{class:"n"},"04"),h("h3",null,"Human oversight"),h("p",null,"Leads assign work, send directives, enforce a code freeze and review every handoff and decision from one dashboard. Secrets are redacted before storage."))),
    h("div",{class:"foot"},"Handoff content is stored so your team's agents can read it. Do not include secrets; known credential patterns are redacted automatically."));
}
/* Opt-in: the normal sign-in cannot read private repos. This asks GitHub for the "repo" scope; the token stays in this browser tab only. */
function signInRepos(){supa.auth.signInWithOAuth({provider:"github",options:{scopes:"repo",redirectTo:location.origin+"/"}})}
function signIn(){supa.auth.signInWithOAuth({provider:"github",options:{redirectTo:location.origin+"/"+(S.joinCode?"?join="+encodeURIComponent(S.joinCode):S.device?"?device="+encodeURIComponent(S.device):"")}})}
/* A terminal ran "node hh.mjs login" and sent its person here with ?device=CODE. */
function deviceView(){
  var code=String(S.device||"").toUpperCase();
  function answer(ok){
    act(function(){return api("/device",{method:"POST",body:{user_code:code,approve:ok}})},ok?"Terminal signed in":"Sign-in denied",function(){S.device=null;history.replaceState(null,"",location.pathname)});
  }
  return h("div",{class:"empty",style:"margin-top:16px;max-width:560px"},
    h("b",null,"Sign in a terminal?"),
    h("p",{class:"mut",style:"margin:6px 0 10px"},"A terminal asked to act as you in Handoff, with your role in each of your projects. Approve only if you just ran the login command and it shows this code:"),
    h("div",{class:"mono",style:"font-size:22px;letter-spacing:2px;margin:6px 0 14px"},code),
    h("div",{class:"row"},h("button",{class:"btn primary","data-k":"dv-ok",onclick:function(){answer(true)}},"Approve"),
      h("button",{class:"btn ghost","data-k":"dv-no",onclick:function(){answer(false)}},"Deny")),
    h("p",{class:"faint small",style:"margin:12px 0 0"},"You can revoke it any time in Agent setup (or Settings, Security), under Terminal sign-ins."));
}

function sidebar(){
  var u=S.session.user||{}, um=u.user_metadata||{}, name=um.user_name||um.name||u.email||"you";
  var items=(S.projects||[]).map(function(p){
    return h("button",{class:"navlink","aria-current":String(p.id===S.pid&&!S.newProj),onclick:function(){S.pm=false;route(p.id,p.id===S.pid?S.tab:startTab())}},h("span",{class:"n"},p.name),p.role==="leader"?h("span",{class:"tag"},"lead"):null);
  });
  var inProj=!!(S.data&&!S.newProj&&!S.device), cur=inProj?S.data.project:null;
  var projBlock=inProj?[
      h("button",{class:"pswitch","aria-expanded":String(!!S.pm),"data-k":"pswitch",onclick:function(){S.pm=!S.pm;render()}},
        h("span",{class:"pmark","aria-hidden":"true"},String(cur.name||"?").slice(0,1).toUpperCase()),
        h("span",{class:"pname"},h("span",{class:"faint small",style:"display:block"},"Project"),h("span",{class:"ell",style:"display:block"},cur.name)),
        svg(ICON.chev,15)),
      S.pm?h("div",{class:"pmenu"},items,
        h("button",{class:"navlink",onclick:function(){S.pm=false;S.newProj=true;render()}},h("span",{class:"n"},"New project"),svg(ICON.plus,14))):null,
      sectionNav(S.data)]
    :[h("div",{class:"sec"},"Projects"), items,
      h("button",{class:"navlink","aria-current":String(S.newProj),onclick:function(){S.newProj=true;render()}},h("span",{class:"n"},"New project"),svg(ICON.plus,14))];
  return h("nav",{class:"side","aria-label":"Navigation"},
    h("a",{class:"brand",href:"/",onclick:function(e){e.preventDefault();S.newProj=false;S.pm=false;route(null)}},logo(),"Handoff"),
    projBlock,
    h("div",{class:"grow"}),
    inProj?h("button",{class:"tourbtn",onclick:openTour},h("span",{class:"tico","aria-hidden":"true"},svg(ICON.spark,15)),
      h("span",null,h("b",null,"Getting started"),h("span",{class:"faint small",style:"display:block"},"Product tour, 1 minute"))):null,
    h("div",{class:"me"},avatar(name,true,https(um.avatar_url)),h("span",{class:"nm"},name),
      h("button",{class:"btn ghost",title:"Sign out","aria-label":"Sign out",style:"padding:0 8px",onclick:signOut},svg(ICON.logout,15))));
}

function newProjectView(){
  var name=h("input",{class:"field",placeholder:"e.g. Mobile app v2",maxlength:"80","data-k":"np-name"});
  function create(){ if(!name.value.trim()){name.focus();return}
    if(S.busy) return; S.busy=true;
    api("/projects",{method:"POST",body:{name:name.value.trim()}}).then(function(r){
      name.value=""; resetProject(); S.data=null; S.newProj=false; S.tab="inbox"; S.pid=r.id; setUrl(); return load();
    }).catch(fail).then(function(){S.busy=false;render()});
  }
  name.addEventListener("keydown",function(e){if(e.key==="Enter")create()});
  return h("div",null,
    h("div",{class:"pagehead"},h("h1",null,"New project")),
    h("p",{class:"mut",style:"margin:6px 0 20px"},"A project is one shared workspace: repos, tasks, a discussion, a handoff log and a living brief for everyone you invite."),
    h("div",{class:"panel stack",style:"max-width:460px"},F("Project name",name),
      h("div",{class:"row"},h("button",{class:"btn primary",onclick:create},"Create project"),
        h("button",{class:"btn ghost",onclick:function(){S.newProj=false;render()}},"Cancel"))),
    askAgentPanel());
}

function homeView(){
  return h("div",null,h("header",{class:"phead enter"},h("span",{class:"phico","aria-hidden":"true"},svg(ICON.folder,22)),
      h("div",null,h("h1",null,"Your projects"),h("p",{class:"mut",style:"margin:2px 0 0"},"Pick one to open it, or start a new one."))),
    (S.projects&&S.projects.length)?h("div",{class:"pgrid enter"},S.projects.map(function(p){
      return h("button",{class:"pcard",onclick:function(){route(p.id)}},
        h("span",{class:"pmark lg","aria-hidden":"true"},String(p.name||"?").slice(0,1).toUpperCase()),
        h("b",{class:"ell"},p.name),h("span",{class:"faint small"},p.role==="leader"?"You lead this project":"Member"),
        h("span",{class:"popen"},"Open",svg(ICON.arrow,14)));
    }),h("button",{class:"pcard pnew",onclick:function(){S.newProj=true;render()}},h("span",{class:"pmark lg","aria-hidden":"true"},svg(ICON.plus,18)),h("b",null,"New project"),h("span",{class:"faint small"},"A shared space for your team and its agents"))):
    h("div",{class:"empty",style:"margin-top:16px"},h("b",null,"No projects yet"),"Create one, or open an invite link a teammate sent you.",h("div",{style:"margin-top:14px"},h("button",{class:"btn primary",onclick:function(){S.newProj=true;render()}},"Create a project"))),
    (S.projects&&S.projects.length)?null:askAgentPanel());
}

function projectView(){
  var d=S.data, L=d.me.role==="leader", p=d.project;
  var meM=memById(d,d.me.id)||{};
  var body=({inbox:inboxTab,tasks:tasksTab,activity:activityTab,live:liveTab,overview:overviewTab,prd:prdTab,settings:settingsTab,connect:connectTab,
    team:function(d,L){return teamTab(d,L,"team")},repos:function(d,L){return teamTab(d,L,"repos")},project:function(d,L){return teamTab(d,L,"project")},
    rules:function(d,L){return controlTab(d,L,"rules")}})[S.tab]||inboxTab;
  var frozenRepos=d.repos.filter(function(r){return r.frozen}).map(function(r){return r.name});
  var view=S.pid+":"+S.tab+":"+(S.tab==="activity"?S.av:S.tab==="settings"?S.ss:""), fresh=S.lastView!==view; S.lastView=view; S.fresh=fresh;
  if(!S.tourAuto&&ls("hh_tour")!=="1"){S.tourAuto=true;setTimeout(function(){if(!S.pal&&!S.help&&!S.modal&&S.data)openTour()},500)}
  var isHome=S.tab==="inbox";
  return h("div",null,
    pageTabs(d),
    topbar(d,L),
    isHome?null:h("header",{class:"phead"+(fresh?" enter":"")},
      h("span",{class:"phico","aria-hidden":"true"},svg(ICON[TAB_ICON[S.tab]]||ICON.home,22)),
      h("div",{style:"min-width:0"},h("h1",null,TAB_NAME[S.tab]),h("p",{class:"mut",style:"margin:2px 0 0"},TAB_DESC[S.tab]))),
    p.frozen?h("div",{class:"frozen",role:"status"},h("b",null,"Code freeze active"),
      h("span",{style:"flex:1;min-width:180px;word-break:break-word"},(p.freeze_note?p.freeze_note+" · ":"")+"Each agent sees the code freeze the next time it checks in."),
      L?h("button",{class:"btn sm",onclick:function(){setFreeze(false)}},"End code freeze"):null)
     :(frozenRepos.length?h("div",{class:"frozen",role:"status"},h("b",null,"Repositories under code freeze"),h("span",{style:"flex:1;min-width:180px"},frozenRepos.join(", "))):null),
    meM.paused?h("div",{class:"frozen",role:"status"},h("b",null,"Your agent access is paused"),h("span",{style:"flex:1;min-width:180px"},"The lead paused you. Your agent sees this the next time it checks in.")):null,
    S.tab==="connect"?null:tipCard(S.tab),
    h("div",{id:"panel",class:fresh?"enter":null},body(d,L)),
    statusBar(d,L));
}
/* Pages you have open in this project, as tabs (remembered per project in this browser). */
function openTabsOf(){var k="hh_tabs_"+S.pid,v=[];try{v=JSON.parse(ls(k)||"[]")}catch(e){v=[]}
  v=v.filter(function(t){return TAB_NAME[t]});if(!v.length)v=["inbox","tasks"];if(v.indexOf(S.tab)<0)v.push(S.tab);ls(k,JSON.stringify(v.slice(-8)));return v.slice(-8)}
function pageTabs(d){
  var open=openTabsOf(), c=navCounts(d);
  function close(t,e){e.stopPropagation();var v=open.filter(function(x){return x!==t});ls("hh_tabs_"+S.pid,JSON.stringify(v));
    if(t===S.tab){var i=open.indexOf(t);go(v[Math.max(0,i-1)]||"inbox")}else render()}
  return h("nav",{class:"ptabs","aria-label":"Open pages"},open.map(function(t){
    var n=c[t], num=n&&n[0]&&n[0]!=="0"?n[0]:null;
    return h("button",{class:"ptab"+(t===S.tab?" on":""),"aria-current":String(t===S.tab),"data-k":"pt-"+t,onclick:function(){go(t)}},
      svg(ICON[TAB_ICON[t]]||ICON.home,13),TAB_NAME[t],num?h("span",{class:"pn"},String(num)):null,
      open.length>1?h("span",{class:"px",role:"button","aria-label":"Close "+TAB_NAME[t],onclick:function(e){close(t,e)}},"✕"):null);
  }),h("button",{class:"ptab add",title:"Open a page (Ctrl+K)","aria-label":"Open a page",onclick:openPal},"+"));
}
/* One quiet line of state along the bottom. */
function statusBar(d,L){
  var lt=liveTerms(d), p=d.project;
  return h("div",{class:"sbar",role:"status"},
    h("span",null,h("span",{class:"sdot"}),"Synced"),
    h("button",{onclick:function(){go(lt[1]?"live":"connect")}},h("span",{class:"sdot"+(lt[0]?"":" off")}),lt[1]?lt[0]+" of "+lt[1]+" agents active":"No agent connected"),
    h("span",null,p.frozen?"Code freeze on":"Code freeze off"),
    h("span",null,d.repos.length+" repositor"+(d.repos.length===1?"y":"ies")),
    h("span",{class:"sp"}),
    h("span",null,d.members.length+" member"+(d.members.length===1?"":"s")),
    h("span",null,"Brief v"+(p.prd_version||0)));
}
/* One bar on every page: where you are, who is live, and the two actions a lead reaches for most. */
function topbar(d,L){
  var p=d.project, lt=liveTerms(d);
  var crumb=TAB_NAME[S.tab]+(S.tab==="activity"&&S.av!=="all"?" / "+actLabel(S.av):S.tab==="settings"?" / "+subLabel(S.ss):"");
  return h("div",{class:"topbar"},
    h("div",{class:"crumbs"},h("span",{class:"ell"},p.name),h("span",{class:"faint"},"/"),h("span",{class:"faint ell"},crumb)),
    h("span",{style:"flex:1"}),
    h("button",{class:"pill"+(lt[0]?" on":""),title:lt[1]?lt[0]+" of "+lt[1]+" connected terminals active in the last 20 minutes":"No agent connected yet",onclick:function(){go(lt[1]?"live":"connect")}},
      h("span",{class:"tdot"+(lt[0]?" on":""),"aria-hidden":"true"}),lt[1]?(lt[0]===1?"1 agent active":lt[0]+" agents active"):"Connect an agent"),
    p.frozen?h("button",{class:"pill warn",title:p.freeze_note||"Code freeze",onclick:function(){if(L)setFreeze(false);else toast("Only the lead can unfreeze the project.")}},svg(ICON.alert,13),L?"Code freeze · End":"Code freeze")
      :(L?h("button",{class:"btn ghost sm","data-k":"tb-freeze",title:"Stop every agent from pushing",onclick:function(){openModal("freeze")}},"Code freeze"):null),
    h("button",{class:"btn sm","data-k":"tb-instr",title:L?"Send a directive to one agent or to all agents":"Send a directive to your own agent",onclick:function(){openModal("instr")}},svg(ICON.bolt,13),L?"Send directive":"Send directive"),
    h("button",{class:"btn ghost sm",title:"Search and run any action (Ctrl+K)","aria-label":"Search and run any action",onclick:openPal},svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',14),h("kbd",{class:"hide-sm"},"Ctrl K")));
}
/* phones: the pages as a bottom tab bar, in thumb reach (hidden on wider screens) */
var TAB_MAIN=["inbox","tasks","activity","live"];
function tabbar(d){
  var c=navCounts(d), rest=TABS.filter(function(t){return TAB_MAIN.indexOf(t)<0});
  return h("nav",{class:"tabbar","aria-label":"Pages"},TAB_MAIN.map(function(t){
    var n=c[t], show=n&&n[0]&&n[0]!=="0"&&n[1];
    return h("button",{class:"tbtn","aria-current":String(S.tab===t),"data-k":"tb-"+t,onclick:function(){S.sel=null;go(t)}},
      h("span",{class:"tbi","aria-hidden":"true"},svg(ICON[TAB_ICON[t]],20),show?h("span",{class:"tbadge"},String(n[0])):null),
      h("span",{class:"tbl"},TAB_NAME[t]),show?h("span",{class:"sr"}," "+n[0]+" "+n[2]):null);
  }),
  h("button",{class:"tbtn","aria-current":String(rest.indexOf(S.tab)>=0),"aria-expanded":String(!!S.more),"data-k":"tb-more",onclick:function(){S.more=!S.more;S.focusK="tb-more";render()}},
    h("span",{class:"tbi","aria-hidden":"true"},svg(ICON.more,20)),h("span",{class:"tbl"},rest.indexOf(S.tab)>=0?TAB_NAME[S.tab]:"More")),
  S.more?h("div",{class:"moresheet"},rest.map(function(t){
    return h("button",{class:"navlink sitem","aria-current":String(S.tab===t),onclick:function(){S.sel=null;go(t)}},
      h("span",{class:"sico","aria-hidden":"true"},svg(ICON[TAB_ICON[t]],16)),h("span",{class:"n"},TAB_NAME[t]));
  })):null);
}
function actLabel(v){for(var i=0;i<ACT_VIEWS.length;i++)if(ACT_VIEWS[i][0]===v)return ACT_VIEWS[i][1];return v}
function subLabel(v){for(var i=0;i<SET_SUBS.length;i++)if(SET_SUBS[i][0]===v)return SET_SUBS[i][1];return v}
/* counts shown next to each section in the sidebar; "hot" ones need someone */
function navCounts(d){
  var oq=d.messages.filter(openQ).length+d.messages.filter(openIssue).length, mine=myItems(d).length;
  return {inbox:[mine,true,"items need you"],tasks:[d.tasks.filter(notDone).length,false,"open tasks"],activity:[oq,true,"open questions or issues"],
    live:[liveTerms(d)[0],false,"Active agents"]};
}
function sectionNav(d){
  var c=navCounts(d);
  return h("div",{class:"snav","data-sc":"snav"},NAV.map(function(g){
    return [g[0]?h("div",{class:"sec"},g[0]):null,g[1].map(function(t){
      var on=S.tab===t[0], n=c[t[0]], show=n&&n[0]&&n[0]!=="0";
      return h("button",{class:"navlink sitem","aria-current":String(on),"data-k":"nav-"+t[0],onclick:function(){S.pm=false;go(t[0])}},
        h("span",{class:"sico","aria-hidden":"true"},svg(ICON[t[1]],16)),h("span",{class:"n"},TAB_NAME[t[0]]),
        show?h("span",{class:"cnt"+(n[1]?" hot":"")},String(n[0]),h("span",{class:"sr"}," "+n[2])):null);
    })];
  }));
}
function tipKey(t){return "hh_tip_"+t}
function tipCard(t){
  var tips=TIPS[t]; if(!tips||ls(tipKey(t))==="1") return null;
  return h("aside",{class:"tip","aria-label":"How this page works"},
    h("div",{class:"row",style:"margin-bottom:8px"},h("span",{class:"tico","aria-hidden":"true"},svg(ICON.spark,14)),h("b",{class:"grow"},"How this works"),
      h("button",{class:"btn ghost sm","aria-label":"Hide this tip",onclick:function(){ls(tipKey(t),"1");render()}},"Dismiss")),
    h("ol",{class:"tiplist"},tips.map(function(x){return h("li",null,x)})));
}

/* ---------- overview ---------- */
function setupItems(d,L){
  var connected=!!((S.tokens&&S.tokens.length)||d.me.last_seen_at||(memById(d,d.me.id)||{}).last_seen_at);
  var items=[
    [connected,"Connect your agent","Paste one prompt into your agent, or run one command in your repo.","connect"],
    [d.repos.length>0,"Add a repo","So each agent knows what lives where and where to push. Your agent can add it for you.","repos"],
    [d.members.length>1,L?"Invite a teammate":"Teammates join",L?"Create an invite link and send it.":"The lead creates invite links on the Team page.","team"],
    [d.handoffs.length>0,"First handoff","Your agent writes it by itself at the end of a session.","timeline"]];
  return items;
}
/* Setup as a visual stepper: done steps filled, the next one lit, a detail card for the selected step. */
function checklist(d,L){
  var items=setupItems(d,L), done=items.filter(function(i){return i[0]}).length;
  if(done===items.length) return null;
  var next=0; while(next<items.length&&items[next][0]) next++;
  var sel=S.ov.step!=null&&S.ov.step<items.length?S.ov.step:next, it=items[sel];
  var fill=h("span",{class:"pfill"}); fill.style.width=Math.round(done/items.length*100)+"%";
  return h("section",{class:"panel setup","aria-label":"Set up your project"},
    h("div",{class:"row",style:"margin-bottom:12px"},h("b",{class:"grow",style:"font-size:15px"},"Set up your project"),h("span",{class:"faint small"},done+" of "+items.length+" done")),
    h("div",{class:"ptrack","aria-hidden":"true"},fill),
    h("ol",{class:"stepper"},items.map(function(x,i){
      return h("li",{class:(x[0]?"done ":"")+(i===next?"cur ":"")+(i===sel?"picked":"")},
        h("button",{class:"snode","aria-label":(x[0]?"Done: ":"Step "+(i+1)+": ")+x[1],"aria-pressed":String(i===sel),onclick:function(){S.ov.step=i;render()}},
          x[0]?svg('<path d="M5 12l5 5 9-10"/>',14):String(i+1)),
        h("span",{class:"slabel"},x[1]));
    })),
    h("div",{class:"sdetail"},
      h("div",{style:"min-width:0;flex:1"},h("b",null,it[0]?"Done: "+it[1]:it[1]),h("p",{class:"mut",style:"margin:3px 0 0"},it[2])),
      h("button",{class:"btn "+(it[0]?"":"primary"),onclick:function(){go(it[3])}},it[0]?"Open":"Do this now",svg(ICON.arrow,15))));
}
function greet(){var hr=new Date().getHours();return hr<5?"Working late":hr<12?"Good morning":hr<18?"Good afternoon":"Good evening"}
/* presence, same rule as the server: active = called the hub in the last 5 minutes, idle = last 2 hours, else offline */
function presOf(iso){if(!iso)return "offline";var d=Date.now()-new Date(iso).getTime();return d<5*60000?"active":d<2*3600000?"idle":"offline"}
function memberPres(m){var best=null;(Array.isArray(m.terminals)?m.terminals:[]).forEach(function(x){if(x.last_used_at&&(!best||x.last_used_at>best))best=x.last_used_at});return {status:presOf(best),last:best}}
function presText(p){return p.status==="active"?"active":p.last?p.status+" · "+ago(p.last):"no agent connected"}
function liveTerms(d){var n=0,tot=0;d.members.forEach(function(m){(Array.isArray(m.terminals)?m.terminals:[]).forEach(function(x){tot++;if(presOf(x.last_used_at)==="active")n++})});return [n,tot]}
function homeHero(d,L){
  var me=memById(d,d.me.id)||d.me, nm=String(me.display_name||"there").split(/\s+/)[0];
  var mine=d.tasks.filter(function(t){return t.assignee_id===d.me.id&&notDone(t)}).length;
  var doing=d.tasks.filter(function(t){return t.status==="doing"}).length, blocked=d.tasks.filter(function(t){return t.status==="blocked"}).length;
  var lt=liveTerms(d), att=myItems(d).length, steps=setupItems(d,L), next=null;
  steps.some(function(s){if(!s[0]){next=s;return true}return false});
  var parts=[];
  parts.push(mine?(mine===1?"1 task is yours":mine+" tasks are yours"):"Nothing is assigned to you");
  if(doing) parts.push(doing+" in progress");
  if(blocked) parts.push(blocked+" blocked");
  parts.push(lt[0]?(lt[0]===1?"1 agent is working right now":lt[0]+" agents are working right now"):"no agent is active right now");
  var cta=next?[next[1],function(){go(next[3])}]:att?["Review action items",function(){S.scrollTo="needs";render()}]:["Open tasks",function(){go("tasks")}];
  return h("section",{class:"hero2"+(S.fresh?" enter":"")},
    h("div",{style:"min-width:0;flex:1"},
      h("p",{class:"eyebrow"},d.project.name),
      h("h1",null,greet()+", "+nm+"."),
      h("p",{class:"mut",style:"margin:8px 0 0;font-size:15px"},parts.join(" · ")+".")),
    h("div",{class:"row",style:"flex:none"},
      h("button",{class:"btn primary lg",onclick:cta[1]},cta[0],svg(ICON.arrow,16))));
}
/* animate a number up from zero the first time a page is shown */
function countUp(el,n){
  if(!S.fresh||typeof n!=="number"||n<=0||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)) return el;
  var t0=null; el.textContent="0";
  requestAnimationFrame(function step(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/700),e=1-Math.pow(1-k,3);el.textContent=String(Math.round(n*e));if(k<1&&document.contains(el))requestAnimationFrame(step)});
  return el;
}
function ring(pct){
  var R=30,C=2*Math.PI*R, s=svgEl("svg",{viewBox:"0 0 72 72",width:"72",height:"72",class:"ring"+(S.fresh?" anim":""),"aria-hidden":"true"});
  s.appendChild(svgEl("circle",{cx:36,cy:36,r:R,class:"rtrack"}));
  var arc=svgEl("circle",{cx:36,cy:36,r:R,class:"rarc","stroke-dasharray":C.toFixed(1),"stroke-dashoffset":(C*(1-pct/100)).toFixed(1),transform:"rotate(-90 36 36)"});
  arc.style.setProperty("--c",C.toFixed(1)); s.appendChild(arc); return s;
}
function spark(vals){
  var W=120,H=34,max=Math.max.apply(null,vals.concat([1])), s=svgEl("svg",{viewBox:"0 0 "+W+" "+H,width:"120",height:"34",class:"spark","aria-hidden":"true"});
  var pts=vals.map(function(v,i){return [(i/(vals.length-1))*W,H-3-(v/max)*(H-8)]});
  var line=pts.map(function(p,i){return (i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)}).join(" ");
  s.appendChild(svgEl("path",{d:line+" L"+W+" "+H+" L0 "+H+" Z",class:"sarea"}));
  s.appendChild(svgEl("path",{d:line,class:"sline"+(S.fresh?" anim":"")}));
  var l=pts[pts.length-1]; s.appendChild(svgEl("circle",{cx:l[0],cy:l[1],r:2.5,class:"sdot"}));
  return s;
}
function perDay(list,days){
  var out=[],start=new Date(); start.setHours(0,0,0,0);
  for(var i=days-1;i>=0;i--) out.push(0);
  list.forEach(function(x){var t=new Date(x.created_at);t.setHours(0,0,0,0);var k=Math.round((start-t)/86400000);if(k>=0&&k<days)out[days-1-k]++});
  return out;
}
function homeTiles(d){
  var total=d.tasks.length, done=d.tasks.filter(function(t){return t.status==="done"}).length, pct=total?Math.round(done/total*100):0;
  var att=myItems(d).length, lt=liveTerms(d);
  var week=perDay(d.handoffs,7).reduce(function(a,b){return a+b},0), act=perDay(d.handoffs.concat(d.messages),14);
  var online=d.members.filter(function(m){return m.last_seen_at&&Date.now()-new Date(m.last_seen_at).getTime()<20*60*1000});
  function tile(cls,label,sub,big,side,fn,aria){
    return h("button",{class:"tile "+cls,onclick:fn,"aria-label":aria},
      h("div",{class:"tlabel"},label),h("div",{class:"trow"},h("div",{class:"tbig"},big),side),h("div",{class:"faint small"},sub));
  }
  var pctEl=countUp(h("span",null,String(pct)),pct);
  return h("section",{class:"tiles"+(S.fresh?" enter":""),"aria-label":"Project at a glance"},
    tile("t-ring","Tasks done",total?done+" of "+total+" tasks":"No tasks yet",h("span",null,pctEl,h("small",null,"%")),
      h("div",{class:"ringwrap"},ring(pct)),function(){go("tasks")},"Tasks done: "+pct+" percent. Open tasks."),
    tile(att?"t-hot":"","Action required",att?"questions, directives, reviews":"all clear",countUp(h("span",null,String(att)),att),
      h("span",{class:"tico lg"+(att?" hot":""),"aria-hidden":"true"},svg(att?ICON.alert:'<path d="M5 12l5 5 9-10"/>',18)),
      function(){S.scrollTo="needs";render()},att+" items need you. Show them."),
    tile("","Active agents",lt[1]?"of "+lt[1]+" connected terminals":"no agent connected yet",countUp(h("span",null,String(lt[0])),lt[0]),
      h("div",{class:"avstack"},online.slice(0,4).map(function(m){var a=memAvatar(m,true);a.classList.add("live");return a}),
        online.length?null:h("span",{class:"tico lg","aria-hidden":"true"},svg(ICON.cpu,18))),
      function(){go(lt[1]?"live":"connect")},lt[0]+" Active agents. "+(lt[1]?"Open Sessions.":"Connect an agent.")),
    tile("","Handoffs this week",act.some(Boolean)?"activity over the last 14 days":"no activity yet",countUp(h("span",null,String(week)),week),
      spark(act),function(){go("timeline")},week+" handoffs this week. Open agent handoffs."));
}
function claimBlock(m,d,me){
  var files=claimFiles(m), live=claimLive(m), clash=clashWith(d,m), path="/projects/"+S.pid+"/members/"+m.id;
  function openEd(){S.ov.claim=true;S.focusK="wf";render()}
  if(me&&S.ov.claim){
    var ta=h("textarea",{class:"field mono",rows:"3",maxlength:"1000","data-k":"wf",placeholder:"One file or folder per line\nsrc/auth/jwt.ts\nsrc/screens/"},files.join("\n"));
    var repo=d.repos.length?h("select",{class:"field","data-k":"wr"},h("option",{value:""},"Any repo"),d.repos.map(function(r){return h("option",{value:r.name,selected:r.name===m.working_repo},r.name)}))
      :h("input",{class:"field",maxlength:"200","data-k":"wr",placeholder:"optional",value:m.working_repo||""});
    return h("div",{class:"stack",style:"gap:8px"},
      F("Files I am editing right now",ta,"Teammates and their agents are warned before they touch these. Cleared when your agent writes its handoff."),F("In repo",repo),
      h("div",{class:"row"},h("button",{class:"btn primary sm",onclick:function(){
        var v=ta.value.split("\n").map(function(x){return x.trim()}).filter(Boolean).join("\n");
        act(function(){return api(path,{method:"PATCH",body:{working_files:v,working_repo:v?repo.value.trim():""}})},v?"Claim saved":"Claim cleared",function(){S.ov.claim=false});
      }},"Save claim"),h("button",{class:"btn ghost sm",onclick:function(){S.ov.claim=false;S.focusK="wf-open";render()}},"Cancel")));
  }
  if(!files.length) return me?h("div",null,h("button",{class:"btn ghost sm","data-k":"wf-open",onclick:openEd},"Declare your working files")):null;
  return h("div",{class:"claim"+(live?"":" stale")},
    h("div",{class:"k"},live?"Editing now":"Earlier claim"),
    h("div",{class:"mono",style:"white-space:pre-wrap;word-break:break-all"},files.slice(0,5).join("\n")+(files.length>5?"\n+"+(files.length-5)+" more":"")),
    h("div",{class:"faint small"},[m.working_repo,m.working_since?"claimed "+ago(m.working_since):null].filter(Boolean).join(" · ")),
    clash.length?h("div",{class:"due late small"},"Overlaps with "+clash.join(", ")):null,
    me?h("div",{class:"acts"},h("button",{class:"btn ghost sm","data-k":"wf-open",onclick:openEd},"Edit"),
      h("button",{class:"btn ghost sm",onclick:function(){act(function(){return api(path,{method:"PATCH",body:{working_files:"",working_repo:""}})},"Claim cleared")}},"Clear")):null);
}
function memberCard(m,d){
  var me=m.id===d.me.id;
  var open=d.tasks.filter(function(t){return t.assignee_id===m.id&&notDone(t)});
  var lastH=null; d.handoffs.some(function(x){if(x.member_id===m.id){lastH=x;return true}return false});
  var wo;
  if(me){
    var inp=h("input",{class:"field",maxlength:"200",placeholder:"What are you working on?","aria-label":"What you are working on","data-k":"wo",value:m.working_on||""});
    var save=function(){act(function(){return api("/projects/"+S.pid+"/members/"+m.id,{method:"PATCH",body:{working_on:inp.value.trim()}})},"Status updated",function(){inp.value=inp.defaultValue})};
    inp.addEventListener("keydown",function(e){if(e.key==="Enter")save()});
    wo=h("div",{class:"row nowrap"},inp,h("button",{class:"btn",onclick:save},"Save"));
  } else wo=m.working_on?h("p",{style:"margin:0;word-break:break-word"},m.working_on):h("p",{class:"faint",style:"margin:0"},"No status set");
  return h("section",{class:"mcard"+(clashWith(d,m).length?" clash":""),"aria-label":m.display_name},
    h("div",{class:"who"},memAvatar(m),
      h("div",{style:"min-width:0;flex:1"},h("div",{class:"ell"},S.sel&&S.sel.type==="member"&&S.sel.id===m.id?h("b",null,m.display_name):h("button",{class:"lnk nm","data-open":"member-"+m.id,onclick:function(){openMember(m.id)}},m.display_name),me?h("span",{class:"faint"}," (you)"):null),
        h("div",{class:"faint small ell"},m.last_seen_at?("seen "+ago(m.last_seen_at)+(m.last_tool?" with "+m.last_tool:"")+(m.last_model?" · "+m.last_model:"")):"no agent connected yet")),
      m.paused?h("span",{class:"badge b-review"},"paused"):null,
      h("span",{class:"tag"},m.role==="leader"?"lead":"member")),
    wo, termsView(m), claimBlock(m,d,me),
    open.length?h("div",null,open.slice(0,3).map(function(t){
      var dot=h("span",{class:"dot",title:STATUS_LABEL[t.status]||t.status}); dot.style.background="var(--s-"+t.status+")";
      return h("button",{class:"linebtn",style:"align-items:center",onclick:function(){openTask(t.id)}},dot,h("span",{class:"t"},h("span",{class:"sr"},(STATUS_LABEL[t.status]||t.status)+": "),t.title),isOverdue(t)?h("span",{class:"due late small"},"overdue"):null);
    }),open.length>3?h("div",{class:"faint small",style:"padding:2px 0"},"and "+(open.length-3)+" more"):null):h("div",{class:"faint small"},"No open tasks"),
    lastH?h("button",{class:"linebtn small",onclick:function(){jumpHandoff(lastH.id)}},h("span",{class:"faint",style:"flex:none"},"Handoff "+ago(lastH.created_at)),h("span",{class:"t mut"},cut(lastH.summary,140)))
      :h("div",{class:"faint small"},"No handoffs yet"));
}
/* one row per connected terminal (token), so a person running several AIs shows each of them */
function termsView(m){
  var t=Array.isArray(m.terminals)?m.terminals:[]; if(!t.length) return null;
  return h("div",null,h("div",{class:"faint small"},t.length===1?"1 terminal":t.length+" terminals"),t.map(function(x){
    var st=presOf(x.last_used_at);
    return [h("div",{class:"term"},h("span",{class:"tdot"+(st==="active"?" on":st==="idle"?" idle":""),title:st==="active"?"Active: called the hub in the last 5 minutes":st==="idle"?"Idle: last active within 2 hours":"Offline"}),
      h("div",{style:"min-width:0;flex:1"},
        h("div",{class:"ell"},h("b",{style:"font-weight:550"},x.label||"terminal"),x.last_tool?h("span",{class:"faint"}," · "+x.last_tool):null,x.last_model?h("span",{class:"faint"}," · "+x.last_model):null),
        x.working_on?h("div",{class:"mut small ell",title:x.working_on},x.working_on):null),
      h("span",{class:"faint small",style:"flex:none"},x.last_used_at?(st==="active"?"active":st+" · "+ago(x.last_used_at)):"never used"),
      (S.data&&S.data.me.role==="leader")?auditBtn(x.id):null),auditList(x.id)];
  }));
}
function attention(d,rows){
  rows=rows||attentionRows(d);
  if(!rows.length) return h("p",{class:"mut",style:"margin:0"},"Nothing is blocked, waiting for review, overdue or unanswered.");
  return h("div",{class:"rows"},rows.map(function(r){
    return h("button",{class:"linebtn wrap"+(r.hot?" hot":""),onclick:r.fn},r.tags.map(function(t){return h("span",{class:"badge "+t[1]},t[0])}),
      h("span",{class:"t"},r.text,r.sub?h("span",{class:"faint"}," · "+r.sub):null));
  }));
}
function attentionRows(d){
  var rows=[];
  d.messages.filter(openIssue).forEach(function(m){
    rows.push({key:"msg-"+m.id,rank:1,tags:[["Issue","b-blocked"]],text:cut(m.body,120),sub:(m.member_name||"member")+(m.code_ref?" · "+m.code_ref:""),fn:function(){S.ds.filter="issues";go("discussion")}});
  });
  overlaps(d).forEach(function(o){
    rows.push({key:"col-"+o.a.id+"-"+o.b.id,rank:-1,hot:true,tags:[["Conflict","b-blocked solid"]],text:o.a.display_name+" and "+o.b.display_name+" are both editing "+o.files.slice(0,3).join(", ")+(o.repo?" ("+o.repo+")":""),
      sub:"coordinate before either pushes",fn:function(){go("live")}});
  });
  d.tasks.forEach(function(t){
    var tags=[],rank=9;
    if(t.status==="blocked"){tags.push(["Blocked","b-blocked"]);rank=0}
    if(t.status==="review"){tags.push(["In review","b-review"]);rank=Math.min(rank,2)}
    if(isOverdue(t)){tags.push(["Overdue","b-blocked"]);rank=Math.min(rank,3)}
    if(!t.assignee_id&&notDone(t)){tags.push(["Unassigned","b-mut"]);rank=Math.min(rank,4)}
    if(tags.length) rows.push({key:"task-"+t.id,rank:rank,tags:tags,text:"#"+t.id+" "+t.title,sub:t.assignee||null,fn:function(){openTask(t.id)}});
  });
  d.messages.filter(openQ).forEach(function(m){
    rows.push({key:"msg-"+m.id,rank:1,tags:[[m.kind==="dispute"?"Dispute":"Question",m.kind==="dispute"?"b-blocked":"b-q"]],text:cut(m.body,120),
      sub:(m.member_name||"member")+(m.to_name?" to "+m.to_name:""),fn:function(){S.ds.filter="open";go("discussion")}});
  });
  rows.sort(function(a,b){return a.rank-b.rank});
  return rows;
}
var EV_TAB={handoff:"timeline",message:"activity",task_created:"tasks",task_status:"tasks",task_assigned:"tasks",prd_updated:"prd",overview_updated:"overview",update_posted:"overview",member_joined:"team",member_left:"team",repo_added:"repos"};
function activity(d){
  if(!d.events.length) return h("p",{class:"mut",style:"margin:0"},"Nothing has happened yet. Activity from every teammate and agent shows up here.");
  var list=S.ov.allEv?d.events:d.events.slice(0,12);
  return h("div",null,h("div",{class:"rows"},list.map(function(ev){
    var nm=ev.member_name||"", txt=ev.text||String(ev.type||"").replace(/_/g," ");
    if(nm&&txt.indexOf(nm)===0) nm="";
    return h("button",{class:"linebtn wrap",onclick:function(){
        var rf=String(ev.ref||"").match(/^(task|handoff|message):(\d+)$/);
        if(rf&&rf[1]==="handoff"){jumpHandoff(+rf[2]);return}
        if(rf&&rf[1]==="task"){openTask(+rf[2]);return}
        if(rf){S.scrollTo="m-"+rf[2];go("activity","all");return}
        go(EV_TAB[ev.type]||"inbox");
      }},
      h("span",{class:"t"},nm?h("b",{style:"font-weight:600"},nm+" "):null,txt),h("time",{class:"faint small",datetime:ev.created_at,style:"flex:none"},ago(ev.created_at)));
  })),
  d.events.length>12?h("button",{class:"btn ghost sm",style:"margin-top:8px","data-k":"ev-more",onclick:function(){S.ov.allEv=!S.ov.allEv;render()}},S.ov.allEv?"Show fewer":"Show all "+d.events.length):null);
}
/* ---------- inbox: only what needs this person, each row with its action ---------- */
function answerMsg(m){ S.ds.reply=m.id; S.focusK="dr-"+m.id; S.scrollTo="m-"+m.id; go("activity",m.kind==="issue"?"issues":m.kind==="directive"?"instr":"open"); }
function myItems(d){
  var me=d.me.id, L=d.me.role==="leader", rows=[];
  var self=memById(d,me)||d.me, keys=[self.display_name,self.github_login].filter(Boolean).map(function(x){return String(x).toLowerCase()});
  d.tasks.forEach(function(t){if(t.assignee_id===me&&notDone(t)&&t.repo)keys.push(String(t.repo).toLowerCase())});
  overlaps(d).forEach(function(o){
    if(o.a.id!==me&&o.b.id!==me) return; var other=o.a.id===me?o.b:o.a;
    rows.push({key:"col-"+o.a.id+"-"+o.b.id,rank:0,tag:["Conflict","b-blocked solid"],text:"You and "+other.display_name+" are both editing "+o.files.slice(0,3).join(", "),sub:o.repo||null,
      open:function(){go("live")},act:["Message "+other.display_name,function(){S.ds.kind="note";S.focusK="ch-body";go("activity","chat")}]});
  });
  d.messages.forEach(function(m){
    if(m.parent_id||m.member_id===me) return;
    var who=(m.member_name||"member"), toMe=m.to_member_id===me;
    if(m.kind==="directive"&&!m.resolved_at){
      var k=ackInfo(m,d);
      if(toMe) rows.push({key:"msg-"+m.id,rank:1,tag:["Directive","b-review"],text:cut(m.body,140),sub:"from "+who+" to your agent",
        open:function(){S.scrollTo="m-"+m.id;go("activity","instr")},act:["Mark done",function(){act(function(){return api("/projects/"+S.pid+"/messages/"+m.id,{method:"PATCH",body:{resolved:true}})},"Marked acknowledged")}]});
      else if(!m.to_member_id&&k&&!k.mine) rows.push({key:"msg-"+m.id,rank:2,tag:["Directive","b-review"],text:cut(m.body,140),sub:"from "+who+" to every agent",
        open:function(){S.scrollTo="m-"+m.id;go("activity","instr")},act:["Acknowledge",function(){act(function(){return api("/projects/"+S.pid+"/messages/"+m.id,{method:"PATCH",body:{ack:true}})},"Marked as seen")}]});
      return;
    }
    if(openQ(m)&&reqStatus(m)==="expired") return; // the asker's deadline passed; they have moved on
    if(openQ(m)&&(toMe||!m.to_member_id)) rows.push({key:"msg-"+m.id,rank:toMe?(m.due_at?0:1):4,tag:[m.kind==="dispute"?"Dispute":toMe?"Question for you":"Open question",m.kind==="dispute"?"b-blocked":"b-q"],
      text:cut(m.body,140),sub:who+(m.due_at?" · "+dueText(m.due_at):""),open:function(){answerMsg(m)},act:["Answer",function(){answerMsg(m)}]});
    else if(openIssue(m)&&(toMe||L)) rows.push({key:"msg-"+m.id,rank:3,tag:["Issue","b-blocked"],text:cut(m.body,140),sub:who+(m.code_ref?" · "+m.code_ref:""),
      open:function(){answerMsg(m)},act:["Reply",function(){answerMsg(m)}]});
  });
  d.tasks.forEach(function(t){
    if(!notDone(t)) return;
    var mine=t.assignee_id===me, o=function(){openTask(t.id)};
    if(mine&&t.status==="blocked") rows.push({key:"task-"+t.id,rank:1,tag:["Your task is blocked","b-blocked"],text:"#"+t.id+" "+t.title,open:o,act:["Open",o]});
    else if(mine&&t.stale) rows.push({key:"task-"+t.id,rank:2,tag:["Stale","b-blocked"],text:"#"+t.id+" "+t.title,sub:"no activity for 2 hours",open:o,act:["Open",o]});
    else if(mine&&isOverdue(t)) rows.push({key:"task-"+t.id,rank:2,tag:["Overdue","b-blocked"],text:"#"+t.id+" "+t.title,sub:"due "+fmtDay(t.due_date),open:o,act:["Open",o]});
    else if(L&&t.status==="review") rows.push({key:"task-"+t.id,rank:2,tag:["Ready for review","b-review"],text:"#"+t.id+" "+t.title,sub:t.assignee||null,open:o,
      act:["Mark done",function(){patchTask(t.id,{status:"done"},"Task done")}]});
    else if(L&&!t.assignee_id) rows.push({key:"task-"+t.id,rank:5,tag:["Unassigned","b-mut"],text:"#"+t.id+" "+t.title,open:o,act:["Assign",o]});
  });
  var weekAgo=Date.now()-7*24*3600*1000;
  d.handoffs.forEach(function(x){
    if(!x.affects||x.member_id===me||new Date(x.created_at).getTime()<weekAgo) return;
    var txt=String(x.affects).toLowerCase(); if(!keys.some(function(k){return txt.indexOf(k)>=0})) return;
    var o=function(){jumpHandoff(x.id)};
    rows.push({key:"ho-"+x.id,rank:3,tag:["May need you","b-review"],text:cut(x.affects,160),sub:(x.member_name||"member")+(x.repo?" in "+x.repo:"")+" · "+ago(x.created_at),open:o,act:["Read handoff",o]});
  });
  rows.sort(function(a,b){return a.rank-b.rank});
  return rows;
}
function inboxRows(rows,empty){
  if(!rows.length) return empty;
  return h("div",{class:"panel rows inbox"},rows.map(function(r){
    return h("div",{class:"irow"},
      h("button",{class:"linebtn wrap",onclick:r.open},h("span",{class:"badge "+r.tag[1]},r.tag[0]),h("span",{class:"t"},r.text,r.sub?h("span",{class:"faint"}," · "+r.sub):null)),
      r.act?h("button",{class:"btn sm","data-k":"ia-"+r.key,onclick:r.act[1]},r.act[0]):null);
  }));
}
function inboxTab(d,L){
  var mine=myItems(d), seen={}; mine.forEach(function(r){seen[r.key]=1});
  var team=attentionRows(d).filter(function(r){return !seen[r.key]});
  var allClear=h("div",{class:"empty"},h("b",null,"You're all caught up"),"Nothing is waiting for you. Questions, directives and reviews for you show up here.");
  return h("div",null,
    homeHero(d,L),
    checklist(d,L),
    homeTiles(d),
    h("section",{id:"needs","aria-label":"Action required"},h("h2",{class:"sh"},"Action required",mine.length?h("span",{class:"cnt hot"},String(mine.length)):null),inboxRows(mine,allClear)),
    h("div",{class:"ovgrid"},
      h("section",{id:"attn"},h("h2",{class:"sh"},"Across the team"),h("div",{class:"panel"},team.length?attention(d,team):h("p",{class:"mut",style:"margin:0"},"Nothing else is blocked, overdue or unanswered."))),
      h("section",null,h("h2",{class:"sh"},"Recent activity"),h("div",{class:"panel"},activity(d)))));
}

/* ---------- messages (shared by Discussion and Timeline) ---------- */
var KIND_CLS={question:"b-q",answer:"b-ok",dispute:"b-blocked",verify:"b-ok",note:"b-mut",issue:"b-blocked",directive:"b-review"};
var KIND_LABEL={directive:"instruction",verify:"verified"};
function postMsg(body,after){
  return act(function(){return api("/projects/"+S.pid+"/messages",{method:"POST",body:body})},"Posted",after);
}
function codeRefView(m,d){
  if(!m.code_ref) return null;
  var p=parseRef(m.code_ref), r=p?(p.repo?repoObj(d,p.repo):(d.repos.length===1?d.repos[0]:null)):null, url=p&&r?blobUrl(r,p.path,p.a,p.b):null;
  var lbl=[svg('<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>',12),m.code_ref];
  return h("div",null,url?h("a",{class:"chip coderef",href:url,target:"_blank",rel:"noopener noreferrer",title:"Open on GitHub"},lbl):h("span",{class:"chip coderef",title:"File reference"},lbl));
}
/* An instruction sent to everyone is acknowledged person by person. */
function ackInfo(m,d){
  if(m.kind!=="directive"||m.to_member_id||m.parent_id) return null;
  var a=Array.isArray(m.acks)?m.acks:[], need=d.members.length>1?d.members.filter(function(x){return x.id!==m.member_id}):d.members;
  return {n:need.filter(function(x){return a.indexOf(x.id)>=0}).length,total:need.length,mine:a.indexOf(d.me.id)>=0||(d.me.id===m.member_id&&d.members.length>1),
    seen:need.filter(function(x){return a.indexOf(x.id)>=0}).map(function(x){return x.display_name}),
    wait:need.filter(function(x){return a.indexOf(x.id)<0}).map(function(x){return x.display_name}),
    notes:(Array.isArray(m.ack_notes)?m.ack_notes:[]).map(function(x){return {who:(memById(d,x.member_id)||{}).display_name||"member",note:x.note,declined:x.declined}})};
}
function ackLine(m,d){
  var k=ackInfo(m,d); if(!k) return null;
  return h("div",{class:"small",style:"margin-top:4px"},
    m.resolved_at?null:h("div",{class:"faint"},"Seen by "+k.n+" of "+k.total+(k.seen.length?": "+k.seen.join(", "):"")+(k.wait.length?" · waiting for "+k.wait.join(", "):"")),
    k.notes.map(function(x){return h("div",{style:"word-break:break-word"},h("b",{style:x.declined?"color:var(--s-blocked)":null},x.who+(x.declined?" declined":"")+": "),x.note||"")}));
}
function ackBtn(m,d,key){
  var k=ackInfo(m,d); if(!k||m.resolved_at||k.mine) return null;
  return h("button",{class:"btn ghost sm","data-k":key+m.id,title:"Marks it as seen for you and your agents. It stays open for teammates who have not seen it.",onclick:function(){
    act(function(){return api("/projects/"+S.pid+"/messages/"+m.id,{method:"PATCH",body:{ack:true}})},"Marked as seen")}},"Acknowledge");
}
/* request state, same rule as the server: answered / declined (stored), expired (deadline passed), else open */
function reqStatus(m){if(m.kind!=="question"&&m.kind!=="dispute")return null;if(m.outcome==="answered"||m.outcome==="declined")return m.outcome;if(m.resolved_at)return "answered";if(m.due_at&&new Date(m.due_at).getTime()<Date.now())return "expired";return "open"}
function dueText(iso){var t=new Date(iso).getTime()-Date.now();if(t<=0)return "overdue";var mn=Math.round(t/60000);return mn<90?"answer needed within "+mn+" min":"answer needed within "+Math.round(mn/60)+" h"}
function kbs(n){return n<1024?n+" B":n<1048576?Math.round(n/1024)+" KB":(n/1048576).toFixed(1)+" MB"}
var CLIP='<path d="M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>';
function filesView(m){
  var a=Array.isArray(m.attachments)?m.attachments:[], l=Array.isArray(m.links)?m.links:[];
  if(!a.length&&!l.length) return null;
  return h("div",{class:"files"},
    l.map(function(x){if(!https(x.url))return null;var host="";try{host=new URL(x.url).host}catch(e){}return ext(x.url,(x.title||host)+" ↗","chip")}),
    a.map(function(f){var u="/api/projects/"+S.pid+"/attachments/"+f.id;
      return /^image\/(png|jpeg|gif|webp)$/.test(f.mime)?h("a",{class:"thumb",href:u,target:"_blank",rel:"noopener noreferrer",title:f.name+" · "+kbs(f.size)},h("img",{src:u,alt:f.name,loading:"lazy"}))
        :h("a",{class:"chip",href:u,target:"_blank",rel:"noopener noreferrer"},svg(CLIP,12),f.name+" · "+kbs(f.size));}));
}
function msgView(m,d,L,opts){
  opts=opts||{};
  var mine=m.member_id===d.me.id, q=resolvable(m), ai=m.via!=="human", dir=m.kind==="directive";
  var toName=m.to_member_id?(m.to_name||(memById(d,m.to_member_id)||{}).display_name||"member")+(dir?"'s agent":"")+(m.to_terminal?" ["+m.to_terminal+"]":""):(dir?"every agent":null);
  return h("div",{class:"msgi",id:"m-"+m.id},
    h("div",{class:"ehead"},memAvatar(memById(d,m.member_id)||{display_name:m.member_name||"?"},true),h("b",null,m.member_name||"member"),
      h("span",{class:"tag"},ai?("agent"+(m.tool?" · "+m.tool:"")):"person"),
      m.kind&&m.kind!=="note"?h("span",{class:"badge "+(q&&m.resolved_at?"b-mut":(KIND_CLS[m.kind]||"b-mut"))},KIND_LABEL[m.kind]||m.kind):null,
      (function(){var rs=reqStatus(m);if(!rs)return null;if(rs==="open")return m.due_at?h("span",{class:"due"+(new Date(m.due_at).getTime()-Date.now()<15*60000?" late":"")+" small",title:new Date(m.due_at).toLocaleString()},dueText(m.due_at)):null;
        return h("span",{class:"badge "+(rs==="answered"?"b-ok":rs==="declined"?"b-blocked":"b-mut")},rs)})(),
      dir&&!m.resolved_at?h("span",{class:"badge b-review"},"waiting"):null,
      m.pinned?h("span",{class:"badge b-review"},"pinned"):null,
      q&&m.resolved_at?h("span",{class:"faint small"},(dir?"acknowledged ":"resolved ")+ago(m.resolved_at)):null,
      toName?h("span",{class:"mut small"},"to "+toName):null,
      m.handoff_id&&!opts.inHandoff?h("button",{class:"btn ghost sm",onclick:function(){jumpHandoff(m.handoff_id)}},"on handoff #"+m.handoff_id):null,
      m.task_id?h("button",{class:"btn ghost sm",onclick:function(){openTask(m.task_id)}},"on task #"+m.task_id):null,
      h("time",{datetime:m.created_at,title:new Date(m.created_at).toLocaleString()},ago(m.created_at))),
    h("p",{class:"body"},rich(m.body,null)),
    filesView(m),
    codeRefView(m,d), m.code_snippet?codeBlock(m.code_snippet):null, ackLine(m,d),
    h("div",{class:"acts"},
      opts.onReply?h("button",{class:"btn ghost sm","data-k":"rb-"+m.id,onclick:opts.onReply},"Reply"):null,
      ackBtn(m,d,"ak-"),
      q?h("button",{class:"btn ghost sm","data-k":"rs-"+m.id,onclick:function(){act(function(){return api("/projects/"+S.pid+"/messages/"+m.id,{method:"PATCH",body:{resolved:!m.resolved_at}})},m.resolved_at?"Reopened":(dir?"Marked acknowledged":"Resolved"))}},m.resolved_at?"Reopen":(dir?(m.to_member_id?"Mark acknowledged":"Close for everyone"):"Resolve")):null,
      h("button",{class:"btn ghost sm","data-k":"pn-"+m.id,onclick:function(){act(function(){return api("/projects/"+S.pid+"/messages/"+m.id,{method:"PATCH",body:{pinned:!m.pinned}})},m.pinned?"Unpinned":"Pinned")}},m.pinned?"Unpin":"Pin"),
      m.kind==="issue"&&!m.resolved_at?h("button",{class:"btn ghost sm","data-k":"mt-"+m.id,title:"Create a task from this issue. The issue stays open until someone resolves it.",onclick:function(){
        var line=String(m.body||"").split("\n")[0].slice(0,190);
        act(function(){return api("/projects/"+S.pid+"/tasks",{method:"POST",body:{title:"Fix: "+line,details:"From issue #"+m.id+" by "+(m.member_name||"member")+".\n\n"+String(m.body||"")+(m.code_ref?"\n\nCode: "+m.code_ref:""),priority:"high"}})},"Task created")}},"Convert to task"):null,
      (mine||L)?confirmBtn("msg-"+m.id,"Delete","Delete this message?","Delete",function(){act(function(){return api("/projects/"+S.pid+"/messages/"+m.id,{method:"DELETE"})},"Message deleted")}):null));
}
function replyBox(k,label,placeholder,send,cancel){
  var ta=h("textarea",{class:"field",rows:"3",maxlength:"4000",placeholder:placeholder,"aria-label":placeholder,"data-k":k});
  function go2(){var v=ta.value.trim();if(!v){ta.focus();return}send(v,function(){ta.value=""})}
  ta.addEventListener("keydown",function(e){if(e.key==="Enter"&&(e.ctrlKey||e.metaKey))go2()});
  return h("div",{class:"stack",style:"gap:8px;margin-top:10px"},ta,
    h("div",{class:"row"},h("button",{class:"btn primary sm",onclick:go2},label),h("button",{class:"btn ghost sm",onclick:cancel},"Cancel"),h("span",{class:"faint small"},"Ctrl+Enter to post")));
}

/* ---------- timeline ---------- */
function tlActive(){return !!(S.tl.q||S.tl.member)}
function tlQuery(before){
  var p=[]; if(S.tl.q)p.push("q="+encodeURIComponent(S.tl.q)); if(S.tl.member)p.push("member="+encodeURIComponent(S.tl.member));
  p.push("limit="+PAGE); if(before)p.push("before="+before);
  return "/projects/"+S.pid+"/handoffs?"+p.join("&");
}
function tlFetch(){
  var seq=++S.tl.seq; S.tl.extra=[]; S.tl.more=null;
  if(!tlActive()){S.tl.results=null;S.tl.loading=false;render();return Promise.resolve()}
  S.tl.loading=true; render();
  return api(tlQuery()).then(function(r){if(seq!==S.tl.seq)return;S.tl.results=Array.isArray(r)?r:[];S.tl.more=S.tl.results.length>=PAGE},function(e){if(seq===S.tl.seq){S.tl.results=[];fail(e)}})
    .then(function(){if(seq===S.tl.seq){S.tl.loading=false;render()}});
}
function tlAll(d){
  var seen={},out=[];
  (S.tl.results||d.handoffs).concat(S.tl.extra).forEach(function(x){if(!seen[x.id]){seen[x.id]=1;out.push(x)}});
  return out;
}
function tlOlder(d){
  var all=tlAll(d); if(!all.length||S.tl.loading) return;
  var min=all.reduce(function(a,x){return Math.min(a,x.id)},Infinity), seq=S.tl.seq;
  S.tl.loading=true; render();
  api(tlQuery(min)).then(function(r){if(seq!==S.tl.seq)return;r=Array.isArray(r)?r:[];S.tl.extra=S.tl.extra.concat(r);S.tl.more=r.length>=PAGE},fail)
    .then(function(){S.tl.loading=false;render()});
}
function afterHandoffChange(){ if(tlActive()||S.tl.extra.length) tlFetch(); }
function handoffShas(x){
  var seen={},out=[];
  ["summary","decisions","rejected","in_progress","next_steps","gotchas","refs","files","affects"].forEach(function(k){
    (String(x[k]||"").match(/\b[0-9a-f]{7,40}\b/g)||[]).forEach(function(v){if(/\d/.test(v)&&/[a-f]/.test(v)&&!seen[v]&&out.length<12){seen[v]=1;out.push(v)}});
  });
  return out;
}
/* A handoff is a claim; the repo is the truth. Runs only when the button is clicked. */
function ghCheck(x,base){
  var m=String(base||"").match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)$/); if(!m) return;
  var st=S.ghc[x.id]=S.ghc[x.id]||{}, tok=ghToken(), left=0;
  handoffShas(x).forEach(function(sha){
    if(!/^[0-9a-f]{7,40}$/.test(sha)) return;
    var ck="hh_sha:"+m[1]+"/"+m[2]+":"+sha, cached=ss(ck);
    if(cached==="found"||cached==="missing"){st[sha]=cached;return}
    st[sha]="checking"; left++;
    var hd={accept:"application/vnd.github+json"}; if(tok) hd.authorization="Bearer "+tok;
    fetch("https://api.github.com/repos/"+encodeURIComponent(m[1])+"/"+encodeURIComponent(m[2])+"/commits/"+sha,{headers:hd})
      .then(function(r){var v=r.status===200?"found":r.status===422?"missing":"unknown";st[sha]=v;if(v!=="unknown")ss(ck,v)},function(){st[sha]="unknown"})
      .then(function(){if(--left===0)render()});
  });
  render();
}
var GH_LABEL={found:["found on GitHub","b-ok"],missing:["not found in the repo","b-blocked"],unknown:["could not check","b-mut"],checking:["checking…","b-mut"]};
function ghResult(x,base){
  var st=S.ghc[x.id]; if(!st) return null;
  var keys=Object.keys(st), unk=keys.some(function(k){return st[k]==="unknown"});
  return h("div",{class:"small",style:"margin-top:8px","aria-live":"polite"},keys.map(function(k){
    var g=GH_LABEL[st[k]]||GH_LABEL.unknown;
    return h("div",{class:"row",style:"gap:8px;padding:2px 0"},ext(base+"/commit/"+k,k.slice(0,10),"lnk mono"),h("span",{class:"badge "+g[1]},g[0]));
  }),unk?h("div",{class:"hint"},"Could not check: the repo may be private, or GitHub's rate limit was reached. Try again later."):null);
}
function handoffForm(d){
  function ta(k,ph,rows){return h("textarea",{class:"field",rows:String(rows||2),maxlength:"8000",placeholder:ph,"data-k":"mh-"+k})}
  var f={summary:ta("summary","What was done. You can paste the whole handoff an agent wrote here.",4),decisions:ta("decisions","Each decision with its reason"),
    rejected:ta("rejected","What was tried or considered and dropped, and why"),in_progress:ta("in_progress","What is half done"),
    next_steps:ta("next_steps","What the next person or agent should do"),gotchas:ta("gotchas","Traps, flaky things, things that look wrong but are intended"),
    refs:ta("refs","Commit SHAs, PR numbers, links"),
    files:ta("files","Files touched, one per line"),affects:ta("affects","What this forces in another repo or for another person, e.g. mobile: /login now returns {access, refresh}; Maya must update the fetch wrapper")};
  var repo=d.repos.length?h("select",{class:"field","data-k":"mh-repo"},h("option",{value:""},"No repo"),d.repos.map(function(r){return h("option",{value:r.name},r.name)}))
    :h("input",{class:"field",maxlength:"200",placeholder:"optional","data-k":"mh-repo"});
  var tool=h("input",{class:"field",maxlength:"60",placeholder:"e.g. chatgpt, by hand","data-k":"mh-tool"});
  function submit(){
    var body={summary:f.summary.value.trim()}; if(!body.summary){f.summary.focus();toast("Write a summary first",true);return}
    ["decisions","rejected","in_progress","next_steps","gotchas","refs","files","affects"].forEach(function(k){var v=f[k].value.trim();if(v)body[k]=v});
    if(repo.value.trim())body.repo=repo.value.trim();
    body.tool=tool.value.trim()||"manual";
    act(function(){return api("/projects/"+S.pid+"/handoffs",{method:"POST",body:body})},"Handoff added",function(){
      Object.keys(f).forEach(function(k){f[k].value=""}); tool.value=""; if(repo.tagName==="SELECT")repo.selectedIndex=0;else repo.value="";
      S.tl.form=false; afterHandoffChange();
    });
  }
  return h("section",{class:"panel stack",style:"margin-bottom:22px","aria-label":"Add a handoff by hand"},
    h("div",null,h("b",null,"Add a handoff by hand"),h("div",{class:"hint"},"For work done without a connected agent, or to paste what a chat assistant wrote. Only the summary is required.")),
    F("Summary",f.summary),F("Decisions and why",f.decisions),
    F("Affects other repos or people",f.affects,"Shown first to the teammates it concerns. GitHub cannot say this: its history stops at the repo boundary."),
    h("div",{class:"grid2"},F("Rejected",f.rejected),F("In progress",f.in_progress)),
    h("div",{class:"grid2"},F("Next steps",f.next_steps),F("Gotchas",f.gotchas)),
    h("div",{class:"grid2"},F("Files touched",f.files),F("Links and references",f.refs)),
    h("div",{class:"grid2"},F("Repo",repo),F("Tool",tool)),
    h("div",{class:"row"},h("button",{class:"btn primary",onclick:submit},"Add handoff"),h("button",{class:"btn ghost",onclick:function(){S.tl.form=false;render()}},"Cancel")));
}
function handoffEntry(x,d,L,pre){
  pre=pre||"";
  var base=repoBase(d,x.repo), author=memById(d,x.member_id), name=x.member_name||(author&&author.display_name)||"member";
  var facts=[["Rejected",x.rejected],["In progress",x.in_progress],["Next",x.next_steps],["Gotchas",x.gotchas],["Files",x.files],["Links",x.refs]].filter(function(f){return f[1]});
  var canCheck=!!base&&handoffShas(x).length>0, checked=S.ghc[x.id];
  var replies=d.messages.filter(function(m){return m.handoff_id===x.id}).sort(function(a,b){return a.id-b.id});
  var open=!!S.tl.open[x.id], rp=S.tl.reply&&S.tl.reply.id===x.id?S.tl.reply:null;
  function start(kind){return function(){S.tl.reply={id:x.id,kind:kind};S.focusK=pre+"hr-"+x.id;render()}}
  var RL={note:["Post reply","Reply to this handoff"],verify:["Post verification","What did you check, and how?"],dispute:["Post dispute","What is wrong or missing, and what should change?"]};
  return h("article",{class:"entry",id:pre+"h-"+x.id},avatar(name,false,ghAvatar(author&&author.github_login)),
    h("div",{style:"min-width:0"},
      h("div",{class:"ehead"},h("b",null,name),x.tool?h("span",{class:"tag"},x.tool):null,x.model?h("span",{class:"tag",title:"Model that wrote this handoff"},x.model):null,x.repo?h("span",{class:"tag"},x.repo):null,
        h("time",{datetime:x.created_at,title:new Date(x.created_at).toLocaleString()},ago(x.created_at)),h("span",{class:"faint mono"},"#"+x.id),
        x.redactions?h("span",{class:"redact"},x.redactions+" secret"+(x.redactions>1?"s":"")+" redacted"):null,
        replies.some(function(r){return r.kind==="dispute"&&!r.resolved_at})?h("span",{class:"badge b-blocked",title:"Someone disputes this handoff. Agents are told not to build on it until the dispute is resolved."},"Disputed · on hold"):null),
      h("p",{class:"sum"},rich(x.summary,base)),
      x.affects?h("div",{class:"why aff"},h("span",{class:"k"},"Affects other work"),h("p",{class:"v"},rich(x.affects,base))):null,
      x.decisions?h("div",{class:"why"},h("span",{class:"k"},"Decisions and why"),h("p",{class:"v"},rich(x.decisions,base))):null,
      facts.length?h("div",{class:"facts"},facts.map(function(f){return[h("span",{class:"k"},f[0]),h("p",{class:"v"+(f[0]==="Files"?" mono":"")},rich(f[1],base))]})):null,
      (x.checks&&x.checks.length)?h("div",{class:"hchecks"},h("span",{class:"k"},"Goal checks"),x.checks.map(function(k){
        var tk=d.tasks.filter(function(y){return y.id===k.task_id})[0], gt=tk&&tk.criteria?tk.criteria[k.goal-1]:"";
        var weak=k.status==="met"&&!(k.files&&k.files.length)&&!k.evidence;
        return h("div",{class:"hcheck "+(weak?"weak":k.status)},h("span",{class:"gmark"},k.status==="met"?(weak?"!":"✓"):k.status==="partial"?"◐":"✕"),
          h("div",{class:"grow",style:"min-width:0"},h("span",null,"#"+k.task_id+" goal "+k.goal+(gt?": "+gt:"")),
            h("span",{class:"faint small"}," · "+(GOAL_LABEL[k.status]||k.status)+(weak?", no evidence":"")),
            k.evidence?h("div",{class:"small mut"},k.evidence):null,
            k.files&&k.files.length?h("div",{class:"mono small mut ell"},k.files.join(", ")):null));
      })):null,
      h("div",{class:"acts",style:"margin-top:10px"},
        replies.length?h("button",{class:"btn sm","aria-expanded":String(open),"data-k":pre+"ho-"+x.id,onclick:function(){S.tl.open[x.id]=!open;render()}},replies.length+(replies.length===1?" reply":" replies")):null,
        h("button",{class:"btn ghost sm","data-k":pre+"hn-"+x.id,onclick:start("note")},"Reply"),
        h("button",{class:"btn ghost sm","data-k":pre+"hv-"+x.id,onclick:start("verify")},"Verify"),
        h("button",{class:"btn ghost sm","data-k":pre+"hd-"+x.id,onclick:start("dispute")},"Dispute"),
        h("button",{class:"btn ghost sm","data-k":pre+"hu-"+x.id,title:"Undo the changes in this handoff",onclick:function(){openModal("undo",{x:x})}},"↶ Undo"),
        canCheck?h("button",{class:"btn ghost sm","data-k":pre+"gh-"+x.id,title:"Looks up the commit SHAs in this handoff on GitHub",onclick:function(){ghCheck(x,base)}},checked?"Check again":"Check against GitHub"):null,
        (L||x.member_id===d.me.id)?confirmBtn("ho-"+x.id,"Delete","Delete this handoff for everyone?","Delete",function(){
          act(function(){return api("/projects/"+S.pid+"/handoffs/"+x.id,{method:"DELETE"})},"Handoff deleted",function(){if(S.tl.pin&&S.tl.pin.id===x.id)S.tl.pin=null;afterHandoffChange()})}):null),
      canCheck?ghResult(x,base):null,
      rp?replyBox(pre+"hr-"+x.id,RL[rp.kind][0],RL[rp.kind][1],function(v,clear){
        postMsg({body:v,kind:rp.kind,handoff_id:x.id},function(){clear();S.tl.reply=null;S.tl.open[x.id]=true})},function(){S.tl.reply=null;S.focusK=pre+"hn-"+x.id;render()}):null,
      open&&replies.length?h("div",{class:"replies"},replies.map(function(m){return msgView(m,d,L,{inHandoff:true})})):null));
}
var tlTimer;
function timelineTab(d,L){
  var all=tlAll(d), list=S.tl.repo?all.filter(function(x){return (x.repo||"")===S.tl.repo}):all;
  var repoNames=d.repos.map(function(r){return r.name});
  d.handoffs.forEach(function(x){if(x.repo&&repoNames.indexOf(x.repo)<0)repoNames.push(x.repo)});
  var search=h("input",{class:"field",type:"search",placeholder:"Search handoffs","aria-label":"Search handoffs","data-k":"tl-q",value:S.tl.q,style:"max-width:280px"});
  function runSearch(){clearTimeout(tlTimer);var v=search.value.trim();if(v===S.tl.q)return;S.tl.q=v;tlFetch()}
  search.addEventListener("input",function(){clearTimeout(tlTimer);if(search.value.trim()===S.tl.q)return;tlTimer=setTimeout(runSearch,400)});
  search.addEventListener("keydown",function(e){if(e.key==="Enter")runSearch()});
  var bar=h("div",{class:"toolbar"},search,
    h("select",{class:"field",style:"width:auto","aria-label":"Filter by member",onchange:function(e){S.tl.member=e.target.value;tlFetch()}},
      h("option",{value:""},"Everyone"),d.members.map(function(m){return h("option",{value:m.id,selected:m.id===S.tl.member},m.display_name)})),
    repoNames.length?h("select",{class:"field",style:"width:auto","aria-label":"Filter by repo",onchange:function(e){S.tl.repo=e.target.value;render()}},
      h("option",{value:""},"All repos"),repoNames.map(function(n){return h("option",{value:n,selected:n===S.tl.repo},n)})):null,
    h("span",{style:"flex:1"}),
    S.tl.form?null:h("button",{class:"btn","data-k":"mh-open",onclick:function(){S.tl.form=true;S.focusK="mh-summary";render()}},svg(ICON.plus,14),"Add by hand"));
  var filtered=tlActive()||!!S.tl.repo, body;
  if(!list.length){
    if(S.tl.loading) body=h("p",{class:"mut"},"Searching…");
    else if(filtered) body=h("div",{class:"empty"},h("b",null,"No handoffs match"),"Try a different search, or clear the filters.",
      h("div",{style:"margin-top:14px"},h("button",{class:"btn",onclick:function(){S.tl.q="";S.tl.member="";S.tl.repo="";tlFetch()}},"Clear filters")));
    else body=h("div",{class:"empty"},h("b",null,"No handoffs yet"),"When a connected agent finishes a session it writes one here by itself. Connect your agent, or add one by hand.",
      h("div",{style:"margin-top:14px"},h("button",{class:"btn primary",onclick:function(){go("connect")}},"Connect your agent")));
  } else {
    var more=S.tl.more===null?(!tlActive()&&d.handoffs.length>=PAGE):S.tl.more;
    body=h("div",null,h("div",{class:"log"},list.map(function(x){return handoffEntry(x,d,L)})),
      more?h("div",{style:"margin-top:22px"},h("button",{class:"btn","data-k":"tl-older",disabled:S.tl.loading,onclick:function(){tlOlder(d)}},S.tl.loading?"Loading…":"Load older")):null);
  }
  var pin=S.tl.pin&&!all.some(function(x){return x.id===S.tl.pin.id})?S.tl.pin:null;
  return h("div",null,bar,S.tl.form?handoffForm(d):null,
    pin?h("section",{class:"panel",style:"margin-bottom:22px","aria-label":"Linked handoff"},
      h("div",{class:"row",style:"margin-bottom:12px"},h("b",{class:"grow"},"Linked handoff (older than the ones loaded below)"),h("button",{class:"btn ghost sm",onclick:function(){S.tl.pin=null;render()}},"Close")),
      handoffEntry(pin,d,L)):null,
    h("div",{"aria-live":"polite",class:"sr"},S.tl.loading?"Loading":(filtered?list.length+" handoffs shown":"")),body);
}

/* ---------- tasks ---------- */
/* Status and assignee changes show at once; the server's answer then replaces them (or puts them back on an error). */
function patchTask(id,body,msg){
  var t=S.data&&S.data.tasks.filter(function(x){return x.id===id})[0], was=null;
  if(t&&!S.busy&&("status" in body||"assignee_id" in body)){
    was={status:t.status,assignee_id:t.assignee_id,assignee:t.assignee};
    if("status" in body) t.status=body.status;
    if("assignee_id" in body){t.assignee_id=body.assignee_id;var mm=body.assignee_id?memById(S.data,body.assignee_id):null;t.assignee=mm?mm.display_name:null}
    render();
  }
  return act(function(){return api("/projects/"+S.pid+"/tasks/"+id,{method:"PATCH",body:body}).catch(function(e){if(was&&t){t.status=was.status;t.assignee_id=was.assignee_id;t.assignee=was.assignee}throw e})},msg);
}
function taskForm(d,L,t){
  var pre=t?"te"+t.id+"-":"tn-", v=t||{};
  var title=h("input",{class:"field",maxlength:"200",placeholder:"What needs to be done","data-k":pre+"title",value:v.title||""}),
      det=h("textarea",{class:"field",rows:"3",maxlength:"5000",placeholder:"Details and acceptance criteria: what does done mean?","data-k":pre+"det"},v.details||""),
      names=d.repos.map(function(r){return r.name});
  if(v.repo&&names.indexOf(v.repo)<0) names.push(v.repo);
  var repo=names.length?h("select",{class:"field","data-k":pre+"repo"},h("option",{value:""},"No repo"),names.map(function(n){return h("option",{value:n,selected:n===v.repo},n)}))
        :h("input",{class:"field",maxlength:"200",placeholder:"optional","data-k":pre+"repo",value:v.repo||""}),
      branch=h("input",{class:"field mono",maxlength:"120",placeholder:"e.g. feat/login","data-k":pre+"branch",value:v.branch||""}),
      pri=h("select",{class:"field","data-k":pre+"pri"},PRIORITY.map(function(p){return h("option",{value:p,selected:p===(v.priority||"normal")},p)})),
      due=h("input",{class:"field",type:"date","data-k":pre+"due",value:v.due_date?String(v.due_date).slice(0,10):""}),
      model=h("input",{class:"field",maxlength:"60",placeholder:"e.g. sonnet, opus, gpt-5","data-k":pre+"model",value:v.model_hint||""}),
      deps=h("input",{class:"field mono",maxlength:"80",placeholder:"e.g. 12, 14","data-k":pre+"deps",value:(v.blocked_by||[]).join(", ")}),
      crit=h("textarea",{class:"field",rows:"3",maxlength:"3800","data-k":pre+"crit",placeholder:"One goal per line, e.g.\nLogin returns a JWT\nRefresh token rotates every 15 minutes\nTests cover both"},(v.criteria||[]).join("\n")),
      asg=null;
  function depIds(s){return (String(s||"").match(/\d+/g)||[]).map(Number).filter(function(x,i,a){return a.indexOf(x)===i}).join(", ")}
  if(L) asg=h("select",{class:"field","data-k":pre+"asg"},h("option",{value:""},"Unassigned"),d.members.map(function(m){return h("option",{value:m.id,selected:m.id===v.assignee_id},m.display_name)}));
  else if(!t) asg=h("select",{class:"field","data-k":pre+"asg"},h("option",{value:""},"Unassigned"),h("option",{value:d.me.id},"Me"));
  function close(){S.tk.form=false;S.tk.edit=null}
  function save(){
    var cur={title:title.value.trim(),details:det.value.trim(),repo:repo.value.trim()||null,branch:branch.value.trim()||null,priority:pri.value,due_date:due.value||null,model_hint:model.value.trim()||null};
    if(asg) cur.assignee_id=asg.value||null;
    if(!cur.title){title.focus();return}
    var body={},k;
    if(!t){
      for(k in cur) if(cur[k]!==null&&cur[k]!=="") body[k]=cur[k];
      if(depIds(deps.value)) body.blocked_by=depIds(deps.value);
      if(crit.value.trim()) body.criteria=crit.value;
      act(function(){return api("/projects/"+S.pid+"/tasks",{method:"POST",body:body})},"Task added",function(){title.value="";det.value="";crit.value="";close()});
    } else {
      var old={title:t.title,details:String(t.details||"").trim(),repo:t.repo||null,branch:t.branch||null,priority:t.priority||"normal",due_date:t.due_date?String(t.due_date).slice(0,10):null,assignee_id:t.assignee_id||null,model_hint:t.model_hint||null};
      for(k in cur) if(cur[k]!==old[k]) body[k]=cur[k];
      if(depIds(deps.value)!==depIds((t.blocked_by||[]).join(","))) body.blocked_by=depIds(deps.value);
      if(crit.value.split("\n").map(function(x){return x.trim()}).filter(Boolean).join("\n")!==(t.criteria||[]).join("\n")) body.criteria=crit.value;
      if(!Object.keys(body).length){close();render();return}
      act(function(){return api("/projects/"+S.pid+"/tasks/"+t.id,{method:"PATCH",body:body})},"Task saved",close);
    }
  }
  title.addEventListener("keydown",function(e){if(e.key==="Enter")save()});
  return h("section",{class:"panel stack",id:"taskform",style:"margin-bottom:18px","aria-label":t?"Edit task":"New task"},
    h("b",null,t?"Edit task #"+t.id:"New task"),
    F("Title",title),F("Details",det),
    F("Done when",crit,"The goals that must all be met. Agents report each one with the files they changed and the evidence; you see which are met."),
    h("div",{class:"grid3"},F("Repo",repo),F("Branch",branch),F("Suggested model",model,"A hint the agent sees with the task. It cannot switch models by itself.")),
    h("div",{class:asg?"grid3":"grid2"},F("Priority",pri),F("Due date",due),asg?F("Assignee",asg,L?null:"Only the lead can assign a task to someone else."):null),
    F("Waits on (task numbers)",deps,"Tasks that must be done first. An agent is refused when it tries to start this one before they are done."),
    h("div",{class:"row"},h("button",{class:"btn primary",onclick:save},t?"Save changes":"Add task"),
      h("button",{class:"btn ghost",onclick:function(){close();render()}},"Cancel")));
}
function importForm(){
  var ta=h("textarea",{class:"field mono",rows:"7","data-k":"ti-md",placeholder:"- [ ] Build login screen @maya (mobile) !high\n    Email and password, error states\n- [x] Set up CI (api)"});
  return h("section",{class:"panel stack",style:"margin-bottom:18px","aria-label":"Import tasks from markdown"},
    h("b",null,"Import from markdown"),
    F("Checklist",ta,"One task per line: - [ ] Title @name (repo) !high. [x] means done; indented lines under a task become its details."),
    h("div",{class:"row"},h("button",{class:"btn primary",onclick:function(){
      if(!ta.value.trim()){ta.focus();return}
      act(function(){return api("/projects/"+S.pid+"/tasks/import",{method:"POST",body:{markdown:ta.value}}).then(function(r){
        toast("Created "+(r.created||0)+" task"+(r.created===1?"":"s")+(r.skipped?", skipped "+r.skipped:""));})},null,function(){ta.value="";S.tk.imp=false});
    }},"Import tasks"),h("button",{class:"btn ghost",onclick:function(){S.tk.imp=false;render()}},"Cancel")));
}
function taskCard(t,d,L){
  var mine=t.assignee_id===d.me.id, canStatus=L||mine, canEdit=L||(!!t.created_by&&t.created_by===d.me.id), late=isOverdue(t);
  var pri=t.priority&&t.priority!=="normal"?t.priority:null;
  var card=h("div",{class:"task"+(late?" late":""),id:"t-"+t.id,draggable:canStatus?"true":null},
    h("div",{class:"meta"},h("span",{class:"mono faint",title:"Put HH-"+t.id+" in a branch name, commit message or pull request title to link it to this task"},"#"+t.id),
      pri?h("span",{class:"pri "+pri},pri):null,
      t.repo?h("span",{class:"tag"},t.repo):null,t.branch?h("span",{class:"tag",title:"Branch"},t.branch):null,
      t.model_hint?h("span",{class:"tag",title:"Suggested model"},"model: "+t.model_hint):null),
    h("button",{class:"tt lnk","data-open":"task-"+t.id,onclick:function(){openTask(t.id)}},t.title), t.details?h("p",{class:"dd"},t.details):null,
    goalChip(t),
    t.stale?h("div",{class:"small",style:"color:var(--s-blocked);margin:2px 0",title:"In progress, but nobody has worked on it or been active for 2 hours. The agent may have crashed. Release or reassign it."},"Stale"):null,
    (t.waiting_on&&t.waiting_on.length&&notDone(t))?h("div",{class:"small",style:"color:var(--s-blocked);margin:2px 0"},"Waits on "+t.waiting_on.map(function(b){return "#"+b.id+" ("+(STATUS_LABEL[b.status]||b.status)+")"}).join(", ")):null,
    (t.links&&t.links.length)?h("div",{class:"small",style:"display:flex;flex-wrap:wrap;gap:6px;margin:2px 0"},t.links.slice(0,4).map(function(l){
      return https(l.url)?ext(l.url,(l.kind==="pr"?"PR ":"commit ")+cut(l.title,36)+(l.state?" · "+l.state:""),"tag"):null})):null,
    (L&&!t.due_date&&!t.assignee_id)?null:h("div",{class:"meta"},t.assignee_id?[memAvatar(memById(d,t.assignee_id)||{display_name:t.assignee||"?"},true),t.assignee||(memById(d,t.assignee_id)||{}).display_name||"member"]:h("span",{class:"faint"},"Unassigned"),
      t.due_date?h("span",{class:"due"+(late?" late":"")},(late?"overdue · ":"due ")+fmtDay(t.due_date)):null),
    h("div",{class:"ctl"},
      canStatus?h("select",{class:"sel","aria-label":"Status of task "+t.id,onchange:function(e){patchTask(t.id,{status:e.target.value})}},
        STATUS.map(function(s){return h("option",{value:s,selected:s===t.status},STATUS_LABEL[s])})):null,
      L?h("select",{class:"sel","aria-label":"Assignee of task "+t.id,onchange:function(e){patchTask(t.id,{assignee_id:e.target.value||null})}},
        h("option",{value:""},"Unassigned"),d.members.map(function(m){return h("option",{value:m.id,selected:m.id===t.assignee_id},m.display_name)})):null,
      !t.assignee_id&&notDone(t)?h("button",{class:"btn sm","data-k":"tc-"+t.id,onclick:function(){patchTask(t.id,{assignee_id:d.me.id},"Task claimed")}},"Claim"):null,
      mine&&!L&&notDone(t)?h("button",{class:"btn ghost sm",onclick:function(){patchTask(t.id,{assignee_id:null},"Task released")}},"Release"):null,
      canEdit?h("button",{class:"btn ghost sm","data-k":"tedit-"+t.id,onclick:function(){S.tk.edit=t.id;S.tk.form=false;S.tk.imp=false;S.scrollTo="taskform";S.focusK="te"+t.id+"-title";render()}},"Edit"):null,
      canEdit?confirmBtn("task-"+t.id,"Delete","Delete?","Delete",function(){act(function(){return api("/projects/"+S.pid+"/tasks/"+t.id,{method:"DELETE"})},"Task deleted",function(){if(S.tk.edit===t.id)S.tk.edit=null})}):null));
  if(canStatus){
    card.addEventListener("dragstart",function(e){S.drag=t.id;try{e.dataTransfer.setData("text/plain",String(t.id));e.dataTransfer.effectAllowed="move"}catch(x){}});
    card.addEventListener("dragend",function(){S.drag=null;[].forEach.call(document.querySelectorAll(".col.over"),function(c){c.classList.remove("over")})});
  }
  return card;
}
function tasksTab(d,L){
  var tasks=S.tk.mine?d.tasks.filter(function(t){return t.assignee_id===d.me.id}):d.tasks;
  var editing=S.tk.edit!=null?d.tasks.filter(function(t){return t.id===S.tk.edit})[0]:null;
  var board=h("div",{class:"board","data-sc":"board"},STATUS.map(function(s){
    var items=tasks.filter(function(t){return t.status===s});
    var dot=h("span",{class:"dot"}); dot.style.background="var(--s-"+s+")";
    var col=h("section",{class:"col"+(items.length?"":" empty0"),"aria-label":STATUS_LABEL[s]},h("h3",null,dot,STATUS_LABEL[s],h("span",{class:"faint"},items.length)),
      h("div",{class:"cards"},items.length?items.map(function(t){return taskCard(t,d,L)}):h("div",{class:"emptycol"},"Nothing here")));
    col.addEventListener("dragover",function(e){if(S.drag==null)return;e.preventDefault();col.classList.add("over")});
    col.addEventListener("dragleave",function(e){if(!col.contains(e.relatedTarget))col.classList.remove("over")});
    col.addEventListener("drop",function(e){
      e.preventDefault(); col.classList.remove("over");
      var id=S.drag; S.drag=null; if(id==null) return;
      var t=d.tasks.filter(function(x){return x.id===id})[0];
      if(t&&t.status!==s) patchTask(id,{status:s});
    });
    return col;
  }));
  // Columns share the width by how full they are: an empty one stays narrow (still a drop target), a full one gets room
  // for its cards side by side, so a long To do list spreads across the page instead of down it.
  board.style.setProperty("--cols",STATUS.map(function(s){var n=tasks.filter(function(t){return t.status===s}).length;
    return n?"minmax(240px,"+Math.min(4,Math.max(1,Math.ceil(n/3)))+"fr)":"44px"}).join(" "));
  var formOpen=S.tk.form||editing||S.tk.imp;
  return h("div",null,
    h("div",{class:"toolbar"},
      h("button",{class:"btn primary","data-k":"tk-new",onclick:function(){S.tk.form=true;S.tk.edit=null;S.tk.imp=false;S.focusK="tn-title";render()}},svg(ICON.plus,14),"New task"),
      L?h("button",{class:"btn","data-k":"tk-imp",onclick:function(){S.tk.imp=true;S.tk.form=false;S.tk.edit=null;S.focusK="ti-md";render()}},"Import from markdown"):null,
      h("span",{style:"flex:1"}),
      h("button",{class:"btn","aria-pressed":String(S.tk.mine),"data-k":"tk-mine",onclick:function(){S.tk.mine=!S.tk.mine;render()}},"Assigned to me")),
    S.tk.form?taskForm(d,L,null):null, editing?taskForm(d,L,editing):null, S.tk.imp&&L?importForm():null,
    d.tasks.length?[board,h("p",{class:"hint"},"Drag a card to another column to change its status, or use the status menu on the card. On a phone, swipe sideways to see every column.")]
      :(formOpen?null:h("div",{class:"empty"},h("b",null,"No tasks yet"),L?"Add the first task, or import a checklist you already have. An agent picks up the tasks assigned to its person.":"Add a task for yourself, or wait for the lead to assign one.")),
    d.tasks.length&&S.tk.mine&&!tasks.length?h("p",{class:"mut"},"No tasks are assigned to you. Claim an unassigned one, or turn off the Mine filter."):null);
}

/* ---------- discussion ---------- */
function threads(d){
  var byId={},tops=[],kids={},latest={};
  d.messages.forEach(function(m){byId[m.id]=m});
  d.messages.forEach(function(m){
    var root=m,guard=0; while(root.parent_id&&byId[root.parent_id]&&guard++<30) root=byId[root.parent_id];
    if(root===m) tops.push(m); else (kids[root.id]=kids[root.id]||[]).push(m);
    latest[root.id]=Math.max(latest[root.id]||0,m.id);
  });
  tops.sort(function(a,b){return latest[b.id]-latest[a.id]});
  return tops.map(function(t){return {top:t,replies:(kids[t.id]||[]).sort(function(a,b){return a.id-b.id})}});
}
/* recipient picker. A non-lead may only send an instruction to their own AI (the API enforces this too). */
/* A select value is a member id, or "t:<terminal id>" for one terminal of someone who runs several AIs. */
function applyTo(b,v){ if(!v) return; if(v.slice(0,2)==="t:") b.to_token_id=v.slice(2); else b.to_member_id=v; }
function termOpts(m,who){
  var t=Array.isArray(m.terminals)?m.terminals:[]; if(t.length<2) return [];
  return t.map(function(x){return ["t:"+x.id,"   "+who+": only "+(x.label||"terminal")]});
}
function recipientSelect(d,L,directive,key){
  var me=d.me.id, opts, self=memById(d,me)||{};
  if(directive&&!L) opts=[[me,"My own agent"]].concat(termOpts(self,"my agent"));
  else if(directive){ opts=[["","All agents"]]; d.members.forEach(function(m){opts.push([m.id,m.id===me?"My own agent":m.display_name+"'s agent"]);opts=opts.concat(termOpts(m,m.id===me?"my agent":m.display_name))}); }
  else { opts=[["","Everyone"]]; d.members.forEach(function(m){ if(m.id!==me) opts.push([m.id,m.display_name+" · "+presText(memberPres(m))]); opts=opts.concat(termOpts(m,m.id===me?"my agent":m.display_name)); }); }
  return h("select",{class:"field","data-k":key+(directive?"-d":""),"aria-label":"Send to"},opts.map(function(o){return h("option",{value:o[0]},o[1])}));
}
var CHAT_KINDS=[["note","Message"],["question","Question"],["issue","Issue"],["directive","Directive"]];
function chatComposer(d,L){
  var D=S.ds, me=d.me.id;
  if(!CHAT_KINDS.some(function(k){return k[0]===D.kind})) D.kind="note";
  var dir=D.kind==="directive";
  var ph={note:"Write to the team. Teammates' agents read the chat the next time they check in.",question:"Ask a question. It stays open until someone resolves it.",
    issue:"Describe the bug or problem. It stays open until someone resolves it.",directive:"Tell an agent what to do, e.g. stop adding features and fix the failing login test first."}[D.kind];
  var body=h("textarea",{class:"field",rows:"3",maxlength:"4000",placeholder:ph,"aria-label":"Message","data-k":"ch-body"});
  var kind=h("select",{class:"field","data-k":"ch-kind","aria-label":"Type",onchange:function(e){D.kind=e.target.value;S.focusK="ch-kind";render()}},
    CHAT_KINDS.map(function(k){return h("option",{value:k[0],selected:k[0]===D.kind},k[1])}));
  var to=recipientSelect(d,L,dir,"ch-to");
  D.files=D.files||[]; D.links=D.links||[];
  var due=D.kind==="question"?h("select",{class:"field","data-k":"ch-due","aria-label":"Answer needed within"},[["","No deadline"],["15","15 minutes"],["60","1 hour"],["240","4 hours"],["1440","24 hours"]].map(function(o){return h("option",{value:o[0]},o[1])})):null;
  var picker=h("input",{type:"file",multiple:true,style:"display:none","aria-hidden":"true",onchange:function(e){
    [].slice.call(e.target.files||[]).forEach(function(f){
      if(D.files.length>=5){toast("At most 5 files per message",true);return}
      if(f.size>2*1024*1024){toast(f.name+" is over 2 MB",true);return}
      var rd=new FileReader(); rd.onload=function(){D.files.push({name:f.name,size:f.size,mime:f.type||"",data_base64:String(rd.result).replace(/^data:[^,]*,/,"")});render()}; rd.readAsDataURL(f);
    }); e.target.value="";
  }});
  var linkIn=D.linkOpen?h("input",{class:"field",type:"url",maxlength:"500","data-k":"ch-link",placeholder:"https://github.com/acme/api/pull/42"}):null;
  function addLink(){var v=linkIn.value.trim();if(!/^https:\/\/\S+$/.test(v)){linkIn.focus();toast("Links must start with https://",true);return}if(D.links.length>=5){toast("At most 5 links",true);return}D.links.push({url:v});linkIn.value="";D.linkOpen=false;render()}
  if(linkIn) linkIn.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();addLink()}});
  var pending=(D.files.length||D.links.length)?h("div",{class:"files"},
    D.files.map(function(f,i){return h("span",{class:"chip"},svg(CLIP,12),f.name+" · "+kbs(f.size),h("button",{class:"x","aria-label":"Remove "+f.name,onclick:function(){D.files.splice(i,1);render()}},"×"))}),
    D.links.map(function(l,i){return h("span",{class:"chip"},l.url.replace(/^https:\/\//,"").slice(0,48),h("button",{class:"x","aria-label":"Remove link",onclick:function(){D.links.splice(i,1);render()}},"×"))})):null;
  var pf=D.prefill||{}, crepo=null, cpath=null, clines=null, csnip=null;
  if(D.code){
    crepo=d.repos.length?h("select",{class:"field","data-k":"ch-repo","aria-label":"Repo"},h("option",{value:""},"No repo"),d.repos.map(function(r){return h("option",{value:r.name,selected:r.name===pf.repo},r.name)}))
      :h("input",{class:"field",maxlength:"100","data-k":"ch-repo",placeholder:"optional",value:pf.repo||""});
    cpath=h("input",{class:"field mono",maxlength:"300","data-k":"ch-path",placeholder:"src/auth/jwt.ts",value:pf.path||""});
    clines=h("input",{class:"field mono",maxlength:"20","data-k":"ch-lines",placeholder:"10-20"});
    csnip=h("textarea",{class:"field mono",rows:"4",maxlength:"3000","data-k":"ch-snip",placeholder:"Paste the relevant lines (optional)"});
  }
  function send(){
    var v=body.value.trim(); if(!v){body.focus();return}
    var b={body:v,kind:D.kind};
    if(to.value) applyTo(b,to.value); else if(dir&&!L) b.to_member_id=me;
    if(D.code){
      var path=cpath.value.trim().replace(/^\/+/,""), rp=crepo.value.trim(), ln=clines.value.trim().replace(/^L/i,""), sn=csnip.value.replace(/\s+$/,"");
      var lm=ln?ln.match(/^(\d+)(?:\s*-\s*L?(\d+))?$/i):null;
      if(ln&&!lm){clines.focus();toast("Lines look like 10 or 10-20",true);return}
      if(!path&&(rp||ln)){cpath.focus();toast("Add the file path, or clear the repo and lines",true);return}
      if(path){
        var ref=(rp?rp+":":"")+path+(lm?"#L"+lm[1]+(lm[2]&&lm[2]!==lm[1]?"-L"+lm[2]:""):"");
        if(ref.length>400){cpath.focus();toast("That file reference is too long",true);return}
        b.code_ref=ref;
      }
      if(sn) b.code_snippet=sn.slice(0,3000);
    }
    if(due&&due.value) b.due_in_minutes=Number(due.value);
    if(D.links.length) b.links=D.links.slice();
    var files=D.files.slice();
    function clear(){body.value="";to.selectedIndex=0;if(due)due.selectedIndex=0;if(D.code){cpath.value="";clines.value="";csnip.value="";if(crepo.tagName==="SELECT")crepo.selectedIndex=0;else crepo.value=""}D.code=false;D.prefill=null;D.files=[];D.links=[];D.linkOpen=false}
    if(!files.length){postMsg(b,clear);return}
    act(function(){ // upload the files first, then post the message that carries them
      return files.reduce(function(pr,f){return pr.then(function(ids){return api("/projects/"+S.pid+"/attachments",{method:"POST",body:{name:f.name,mime:f.mime,data_base64:f.data_base64}}).then(function(r){return ids.concat([r.id])})})},Promise.resolve([]))
        .then(function(ids){b.attachments=ids;return api("/projects/"+S.pid+"/messages",{method:"POST",body:b})});
    },"Posted",clear);
  }
  enterSend(body,send);
  return h("section",{class:"panel stack","aria-label":"New message",style:"margin-bottom:20px"},
      body,
      h("div",{class:"row",style:"align-items:flex-end"},h("div",{style:"width:190px"},F("Type",kind)),h("div",{style:"width:200px"},F(dir?"For":"To",to)),
        h("button",{class:"btn","aria-expanded":String(!!D.code),"data-k":"ch-code",onclick:function(){D.code=!D.code;if(!D.code)D.prefill=null;S.focusK=D.code?"ch-path":"ch-code";render()}},svg('<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>',14),D.code?"Remove code":"Attach code"),
        due?h("div",{style:"width:170px"},F("Answer needed within",due)):null,
        h("button",{class:"btn","data-k":"ch-attach",title:"Attach files: logs, CSV, JSON, images, PDF (2 MB each)",onclick:function(){picker.click()}},svg(CLIP,14),"Attach"),picker,
        h("button",{class:"btn","aria-expanded":String(!!D.linkOpen),"data-k":"ch-linkbtn",onclick:function(){D.linkOpen=!D.linkOpen;S.focusK=D.linkOpen?"ch-link":"ch-linkbtn";render()}},"Add link"),
        h("span",{style:"flex:1"}),
        h("button",{class:"btn primary",onclick:send},dir?"Send directive":"Send")),
      linkIn?h("div",{class:"row nowrap"},h("div",{class:"grow"},linkIn),h("button",{class:"btn sm",onclick:addLink},"Add")):null,
      pending,
      D.code?h("div",{class:"stack",style:"gap:10px;border-top:1px solid var(--line);padding-top:12px"},
        h("div",{class:"grid3"},F("Repo",crepo),F("File path",cpath),F("Lines",clines)),
        F("Snippet",csnip,"Sent as a file reference like repo:path#L10-L20 that links to GitHub, plus the snippet.")):null,
      h("div",{class:"hint",style:"margin:0"},dir?(L?"Each agent sees this the next time it checks in. It is not pushed instantly, and the hub cannot force an agent to follow it."
          :"You can send directives to your own agent. Each agent sees this the next time it checks in; it is not pushed instantly.")
        :"Enter sends, Shift+Enter starts a new line. Write @name to address one teammate's agent; pick a terminal under To when they run several. Teammates' agents see messages the next time they check in."));
}
function threadView(t,d,L){
  var m=t.top, rp=S.ds.reply===m.id;
  return h("article",{class:"msg"},
    msgView(m,d,L,{onReply:function(){S.ds.reply=m.id;S.focusK="dr-"+m.id;render()}}),
    t.replies.length?h("div",{class:"replies"},t.replies.map(function(r){return msgView(r,d,L,{})})):null,
    rp?replyBox("dr-"+m.id,openQ(m)?"Post answer":"Post reply",m.kind==="question"?"Answer this question":m.kind==="dispute"?"Answer this dispute":"Reply",function(v,clear){
      postMsg({body:v,parent_id:m.id},function(){clear();S.ds.reply=null})},function(){S.ds.reply=null;S.focusK="rb-"+m.id;render()}):null);
}
/* messages, filtered by S.ds.filter (set from the Activity view) */
function discussionTab(d,L){
  var D=S.ds, me=d.me.id, all=threads(d);
  function anyOf(t,f){return f(t.top)||t.replies.some(f)}
  var list=all.filter(function(t){
    if(D.filter==="open") return anyOf(t,openQ);
    if(D.filter==="issues") return anyOf(t,openIssue);
    if(D.filter==="instr") return t.top.kind==="directive";
    if(D.filter==="pinned") return anyOf(t,function(m){return !!m.pinned});
    if(D.filter==="me") return anyOf(t,function(m){return m.to_member_id===me});
    return true;
  });
  var FL={all:"No messages yet",open:"No open questions",issues:"No open issues",instr:"No directives yet",pinned:"Nothing pinned",me:"Nothing addressed to you"};
  return h("div",null,chatComposer(d,L),
    list.length?h("div",{class:"stack"},list.map(function(t){return threadView(t,d,L)})):h("div",{class:"empty"},
      D.filter==="all"?[h("b",null,"No messages yet"),"Post a message, question or issue above. Agents can post here too, and they see open questions addressed to their person when they check in."]
      :[h("b",null,FL[D.filter]||"Nothing here"),h("button",{class:"btn",style:"margin-top:10px",onclick:function(){go("activity","chat")}},"Show all messages")]));
}

/* ---------- activity: handoffs, chat and decisions in one place ---------- */
function actCounts(d){
  return {open:d.messages.filter(openQ).length,issues:d.messages.filter(openIssue).length,pinned:(d.pinned||[]).length,
    me:d.messages.filter(function(m){return m.to_member_id===d.me.id&&resolvable(m)&&!m.resolved_at}).length,
    instr:d.messages.filter(openDirective).length};
}
function activityTab(d,L){
  var v=S.av, c=actCounts(d);
  var chips=h("div",{class:"chips",role:"group","aria-label":"Show","data-sc":"chips"},ACT_VIEWS.map(function(x){
    var n=c[x[0]];
    return h("button",{class:"chipbtn","aria-pressed":String(v===x[0]),"data-k":"av-"+x[0],onclick:function(){S.ds.reply=null;go("activity",x[0])}},x[1],n?h("span",{class:"ct"+(x[0]==="open"||x[0]==="issues"||x[0]==="me"?" hot":"")},String(n)):null);
  }));
  var body;
  if(v==="handoffs") body=timelineTab(d,L);
  else if(v==="decisions") body=decisionsTab(d);
  else if(v==="all") body=allFeed(d,L);
  else { S.ds.filter=v==="chat"?"all":v; body=discussionTab(d,L); }
  return h("div",null,chips,body);
}
function handoffCompact(x,d){
  var author=memById(d,x.member_id), name=x.member_name||(author&&author.display_name)||"member", base=repoBase(d,x.repo);
  var nrep=d.messages.filter(function(m){return m.handoff_id===x.id}).length;
  return h("article",{class:"msg hcard",id:"h-"+x.id},
    h("div",{class:"ehead"},avatar(name,true,ghAvatar(author&&author.github_login)),h("b",null,name),h("span",{class:"badge b-ok"},"handoff"),
      x.tool?h("span",{class:"tag"},x.tool):null,x.repo?h("span",{class:"tag"},x.repo):null,
      h("time",{datetime:x.created_at,title:new Date(x.created_at).toLocaleString()},ago(x.created_at))),
    h("p",{class:"body"},rich(cut(x.summary,320),base)),
    x.affects?h("div",{class:"why aff"},h("span",{class:"k"},"Affects other work"),h("p",{class:"v"},rich(cut(x.affects,200),base))):null,
    x.decisions?h("p",{class:"mut small",style:"margin:6px 0 0"},h("b",{style:"font-weight:550"},"Decided: "),cut(x.decisions,180)):null,
    h("div",{class:"acts"},h("button",{class:"btn sm","data-open":"handoff-"+x.id,"data-k":"hopen-"+x.id,onclick:function(){openSel("handoff",x.id,x)}},"Open handoff"),
      nrep?h("span",{class:"faint small"},nrep+(nrep===1?" reply":" replies")):null));
}
/* everything, newest first: handoffs and message threads (replies on a handoff stay with that handoff) */
function allFeed(d,L){
  var items=[];
  d.handoffs.forEach(function(x){items.push({at:new Date(x.created_at).getTime(),h:x})});
  threads(d).forEach(function(t){
    if(t.top.handoff_id) return;
    var at=new Date(t.top.created_at).getTime(); t.replies.forEach(function(r){at=Math.max(at,new Date(r.created_at).getTime())});
    items.push({at:at,t:t});
  });
  items.sort(function(a,b){return b.at-a.at});
  var n=S.actN||40, list=items.slice(0,n);
  return h("div",null,chatComposer(d,L),
    list.length?h("div",{class:"stack"},list.map(function(it){return it.h?handoffCompact(it.h,d):threadView(it.t,d,L)}),
      items.length>n?h("div",null,h("button",{class:"btn","data-k":"act-more",onclick:function(){S.actN=n+40;render()}},"Show more")):null)
    :h("div",{class:"empty"},h("b",null,"Nothing here yet"),"Handoffs your agents write and messages from the team show up here, newest first.",
      h("div",{style:"margin-top:14px"},h("button",{class:"btn primary",onclick:function(){go("connect")}},"Connect your agent"))));
}

/* ---------- decisions ---------- */
var dcTimer;
function decisionsTab(d){
  var D=S.dc;
  var search=h("input",{class:"field",type:"search",placeholder:"Search decisions and rejected approaches","aria-label":"Search decisions","data-k":"dc-q",value:D.q,style:"max-width:360px"});
  function run(){clearTimeout(dcTimer);var v=search.value.trim();if(v===D.q)return;D.q=v;D.err=null;dcFetch();render()}
  search.addEventListener("input",function(){clearTimeout(dcTimer);if(search.value.trim()===D.q)return;dcTimer=setTimeout(run,400)});
  search.addEventListener("keydown",function(e){if(e.key==="Enter")run()});
  var items=D.items, note=null, body;
  if(D.err){
    var words=D.q.toLowerCase().split(/\s+/).filter(Boolean);
    items=d.handoffs.filter(function(x){return x.decisions||x.rejected}).map(function(x){return {handoff_id:x.id,member_name:x.member_name,repo:x.repo,created_at:x.created_at,decisions:x.decisions,rejected:x.rejected}})
      .filter(function(x){var t=((x.decisions||"")+" "+(x.rejected||"")).toLowerCase();return words.every(function(w){return t.indexOf(w)>=0})});
    note=h("p",{class:"hint",style:"margin:0 0 12px"},"The full decision log could not be loaded ("+D.err+"). Showing decisions from the 50 most recent handoffs instead.");
  }
  if(items===null) body=h("p",{class:"mut"},"Loading decisions…");
  else if(!items.length) body=h("div",{class:"empty"},D.q?[h("b",null,"No decisions match"),"Try fewer or different words."]
    :[h("b",null,"No decisions recorded yet"),"When a handoff says what was decided and why, or what was tried and dropped, it is collected here."]);
  else body=h("div",{class:"stack"},items.map(function(x){
    var base=repoBase(d,x.repo);
    return h("article",{class:"msg"},
      h("div",{class:"ehead"},avatar(x.member_name||"?",true),h("b",null,x.member_name||"member"),x.repo?h("span",{class:"tag"},x.repo):null,
        h("time",{datetime:x.created_at,title:new Date(x.created_at).toLocaleString()},ago(x.created_at)),
        h("button",{class:"btn ghost sm",onclick:function(){jumpHandoff(x.handoff_id)}},"Open handoff #"+x.handoff_id)),
      h("div",{class:"grid2"},
        h("div",{class:"why",style:"margin:0"},h("span",{class:"k"},"Decided, and why"),x.decisions?h("p",{class:"v"},rich(x.decisions,base)):h("p",{class:"v faint"},"Nothing recorded")),
        h("div",{class:"why rej",style:"margin:0"},h("span",{class:"k"},"Rejected"),x.rejected?h("p",{class:"v"},rich(x.rejected,base)):h("p",{class:"v faint"},"Nothing recorded"))));
  }));
  return h("div",null,
    h("p",{class:"mut",style:"margin:0 0 14px"},"Why things are the way they are. GitHub keeps the diff; this keeps the reason and the approaches that were dropped. Agents check it before re-deciding something."),
    h("div",{class:"toolbar"},search,D.loading&&items!==null?h("span",{class:"faint small"},"Searching…"):null),
    note,h("div",{"aria-live":"polite",class:"sr"},items?items.length+" decisions shown":""),body);
}

/* ---------- PRD ---------- */
function prdVersions(d,L,restore){
  var P=S.prd, v=P.view;
  var list=P.versions===null?h("p",{class:"mut",style:"margin:0"},"Loading versions…")
    :P.err?h("p",{class:"mut",style:"margin:0"},"Version history is not available: "+P.err)
    :!P.versions.length?h("p",{class:"mut",style:"margin:0"},"No saved versions yet. Each save of the brief adds one.")
    :h("div",{class:"rows"},P.versions.map(function(x){
      var cur=x.version===d.project.prd_version;
      return h("div",{class:"row",style:"padding:7px 0"},h("span",{class:"chip"},"v"+x.version),
        h("span",{class:"grow small",style:"min-width:0"},x.note?h("span",{style:"display:block;word-break:break-word"},x.note):null,h("span",{class:"mut"},(x.member_name||"someone")+" · "+ago(x.created_at)+(cur?" · current":""))),
        h("button",{class:"btn sm","data-k":"pv-"+x.version,"aria-expanded":String(!!(v&&v.version===x.version)),onclick:function(){
          if(v&&v.version===x.version){P.view=null;render();return}
          api("/projects/"+S.pid+"/prd/versions/"+x.version).then(function(r){P.view={version:r.version||x.version,prd:r.prd||""};S.scrollTo="prdview"},fail).then(render);
        }},v&&v.version===x.version?"Hide":"View"));
    }));
  return h("div",null,h("h2",{class:"sh"},"Version history"),h("div",{class:"panel"},list),
    v?h("section",{class:"panel",id:"prdview",style:"margin-top:12px","aria-label":"Plan version "+v.version},
      h("div",{class:"row",style:"margin-bottom:10px"},h("b",{class:"grow"},"Version "+v.version),
        restore?h("button",{class:"btn sm",onclick:function(){restore(v)}},"Restore into editor"):null,
        h("button",{class:"btn ghost sm",onclick:function(){P.view=null;render()}},"Close")),
      v.prd?md(v.prd):h("span",{class:"mut"},"This version was empty.")):null);
}
function prdTab(d,L){
  var p=d.project;
  var ta=h("textarea",{class:"field mono",rows:"14",style:"min-height:240px","data-k":"prd",maxlength:"50000",placeholder:"# The idea\n\nWho it is for, and the problem it solves.\n\n## Now\n- What we are building this week\n\n## Later, or out\n- Ideas we parked, and why"},p.prd||"");
  var note=h("input",{class:"field",maxlength:"200","data-k":"prd-note",placeholder:p.prd?"e.g. dropped payments from v1: no time before the demo":"e.g. first sketch"});
  var empty=function(){return h("span",{class:"mut"},"Preview appears here")};
  var preview=h("div",{class:"panel",style:"min-height:100px"},p.prd?md(p.prd):empty());
  var state=h("span",{class:"faint small","aria-live":"polite"});
  ta.addEventListener("input",function(){preview.replaceChildren(ta.value?md(ta.value):empty());state.textContent=ta.value!==ta.defaultValue?"Unsaved changes":""});
  function save(){
    var val=ta.value, nv=note.value.trim();
    if(p.prd&&val!==p.prd&&!nv){note.focus();toast("Say in one line what changed, so every agent knows",true);return}
    act(function(){return api("/projects/"+S.pid+"/prd",{method:"PUT",body:{prd:val,note:nv}})},"Brief saved",function(){ta.value=ta.defaultValue;note.value="";S.prd.versions=null;S.prd.view=null});
  }
  note.addEventListener("keydown",function(e){if(e.key==="Enter")save()});
  return h("div",{class:"stack"},
    h("p",{class:"mut",style:"margin:0"},"Optional, and expected to change. Keep the current idea here in a few lines; anyone on the team, or their agent, can update it. When it changes, every agent is told what changed and why, and old versions stay below."),
    F("Brief (markdown)",ta),
    h("div",{class:"row",style:"align-items:flex-end"},h("div",{class:"grow"},F(p.prd?"What changed, and why":"Note (optional)",note)),
      h("button",{class:"btn primary",onclick:save},"Save brief"),state),
    h("div",null,h("h2",{class:"sh"},"Preview"),preview),
    prdVersions(d,L,function(v){ta.value=v.prd;ta.dispatchEvent(new Event("input"));note.value="Restored v"+v.version;ta.scrollIntoView({block:"center"});toast("Version "+v.version+" is in the editor. Save to make it current.")}));
}

/* ---------- project overview: what it is, tech stack, how it fits together, status updates ---------- */
var OV_SECS=[["architecture","How it fits together","The parts of the system and how they talk: services, folders, data flow, where things live.","e.g.\n- web/: Next.js app, talks to the API over REST\n- api/: Hono server on Vercel, Postgres through Supabase\n- Auth: GitHub sign-in through Supabase"],
  ["setup","How to run it","Install, environment variables (names only, never values), commands, tests.","e.g.\n1. npm install\n2. Copy .env.example to .env.local and fill in SUPABASE_URL\n3. npm run dev, then open localhost:3000\n4. npm test before every PR"],
  ["conventions","Conventions","Code style, branches and commits, patterns to follow or avoid.","e.g.\n- One feature branch per task, named HH-12-short-name\n- No new dependencies without asking in chat\n- Server code never trusts the client"],
  ["glossary","Glossary","Project words and what they mean, one per line.","e.g.\n- **Handoff**: the note an agent writes at the end of a session\n- **Lead**: a project leader"]];
var STACK_KINDS=[["language","Languages"],["frontend","Frontend"],["backend","Backend"],["database","Data"],["infra","Hosting and infra"],["ai","AI"],["testing","Testing"],["tooling","Tooling"],["other","Other"]];
var KIND_HUE={language:210,frontend:265,backend:160,database:28,infra:190,ai:340,testing:95,tooling:12,other:0};
var UP_STATUS=[["on_track","On track","b-ok"],["at_risk","At risk","b-review"],["off_track","Off track","b-blocked"],["done","Done","b-q"]];
function upMeta(s){for(var i=0;i<UP_STATUS.length;i++)if(UP_STATUS[i][0]===s)return UP_STATUS[i];return UP_STATUS[0]}
function ovOf(d){var o=d.project.overview||{};return {summary:o.summary||"",architecture:o.architecture||"",setup:o.setup||"",conventions:o.conventions||"",glossary:o.glossary||"",stack:Array.isArray(o.stack)?o.stack:[],updated_at:o.updated_at||null,updated_by:o.updated_by||null}}
function ovSave(patch,msg,after){act(function(){return api("/projects/"+S.pid+"/overview",{method:"PATCH",body:patch})},msg||"Overview saved",after)}

/* Tech stack detection from the repos' file trees (already used by Live) and their package.json / requirements.txt. */
var DET_FILES=[[/(^|\/)package\.json$/,"Node.js","tooling"],[/(^|\/)tsconfig[\w.-]*\.json$|\.tsx?$/,"TypeScript","language"],[/\.jsx?$|\.mjs$/,"JavaScript","language"],
  [/(^|\/)next\.config\.\w+$/,"Next.js","frontend"],[/(^|\/)vite\.config\.\w+$/,"Vite","tooling"],[/(^|\/)nuxt\.config\.\w+$/,"Nuxt","frontend"],[/(^|\/)svelte\.config\.\w+$|\.svelte$/,"Svelte","frontend"],
  [/\.vue$/,"Vue","frontend"],[/(^|\/)angular\.json$/,"Angular","frontend"],[/(^|\/)astro\.config\.\w+$/,"Astro","frontend"],[/(^|\/)tailwind\.config\.\w+$/,"Tailwind CSS","frontend"],
  [/(^|\/)(requirements[\w-]*\.txt|pyproject\.toml|setup\.py|Pipfile)$|\.py$/,"Python","language"],[/(^|\/)manage\.py$/,"Django","backend"],[/\.ipynb$/,"Jupyter","tooling"],
  [/(^|\/)go\.mod$/,"Go","language"],[/(^|\/)Cargo\.toml$/,"Rust","language"],[/(^|\/)(pom\.xml|build\.gradle(\.kts)?)$/,"Java / JVM","language"],[/\.kt$/,"Kotlin","language"],
  [/(^|\/)Gemfile$/,"Ruby","language"],[/(^|\/)composer\.json$/,"PHP","language"],[/\.cs$|\.csproj$/,"C#","language"],[/\.swift$|(^|\/)Package\.swift$/,"Swift","language"],
  [/(^|\/)pubspec\.yaml$/,"Flutter","frontend"],[/\.(cpp|cc|hpp)$/,"C++","language"],[/(^|\/)CMakeLists\.txt$/,"CMake","tooling"],
  [/(^|\/)Dockerfile$/,"Docker","infra"],[/(^|\/)(docker-)?compose\.ya?ml$/,"Docker Compose","infra"],[/^\.github\/workflows\//,"GitHub Actions","infra"],
  [/(^|\/)vercel\.json$/,"Vercel","infra"],[/(^|\/)netlify\.toml$/,"Netlify","infra"],[/(^|\/)firebase\.json$/,"Firebase","infra"],[/(^|\/)wrangler\.toml$/,"Cloudflare Workers","infra"],[/(^|\/)fly\.toml$/,"Fly.io","infra"],
  [/\.tf$/,"Terraform","infra"],[/^supabase\//,"Supabase","database"],[/(^|\/)schema\.prisma$/,"Prisma","database"],[/\.sql$/,"SQL","database"],
  [/(^|\/)playwright\.config\.\w+$/,"Playwright","testing"],[/(^|\/)jest\.config\.\w+$/,"Jest","testing"],[/(^|\/)vitest\.config\.\w+$/,"Vitest","testing"],[/(^|\/)(pytest\.ini|conftest\.py)$/,"pytest","testing"],
  [/(^|\/)\.eslintrc|(^|\/)eslint\.config\.\w+$/,"ESLint","tooling"],[/(^|\/)biome\.json$/,"Biome","tooling"]];
var DET_NPM={react:["React","frontend"],"react-native":["React Native","frontend"],expo:["Expo","frontend"],next:["Next.js","frontend"],vue:["Vue","frontend"],svelte:["Svelte","frontend"],
  "@angular/core":["Angular","frontend"],"solid-js":["Solid","frontend"],tailwindcss:["Tailwind CSS","frontend"],three:["Three.js","frontend"],electron:["Electron","frontend"],
  express:["Express","backend"],hono:["Hono","backend"],fastify:["Fastify","backend"],koa:["Koa","backend"],"@nestjs/core":["NestJS","backend"],"socket.io":["Socket.IO","backend"],
  "@trpc/server":["tRPC","backend"],graphql:["GraphQL","backend"],zod:["Zod","tooling"],"@supabase/supabase-js":["Supabase","database"],"@prisma/client":["Prisma","database"],prisma:["Prisma","database"],
  "drizzle-orm":["Drizzle","database"],mongoose:["MongoDB","database"],mongodb:["MongoDB","database"],pg:["PostgreSQL","database"],redis:["Redis","database"],ioredis:["Redis","database"],
  firebase:["Firebase","infra"],stripe:["Stripe","backend"],openai:["OpenAI API","ai"],"@anthropic-ai/sdk":["Claude API","ai"],langchain:["LangChain","ai"],"@modelcontextprotocol/sdk":["MCP","ai"],
  ai:["Vercel AI SDK","ai"],jest:["Jest","testing"],vitest:["Vitest","testing"],"@playwright/test":["Playwright","testing"],cypress:["Cypress","testing"],typescript:["TypeScript","language"],vite:["Vite","tooling"]};
var DET_PY={django:["Django","backend"],flask:["Flask","backend"],fastapi:["FastAPI","backend"],streamlit:["Streamlit","frontend"],torch:["PyTorch","ai"],tensorflow:["TensorFlow","ai"],
  numpy:["NumPy","tooling"],pandas:["pandas","tooling"],"scikit-learn":["scikit-learn","ai"],openai:["OpenAI API","ai"],anthropic:["Claude API","ai"],langchain:["LangChain","ai"],
  sqlalchemy:["SQLAlchemy","database"],psycopg2:["PostgreSQL","database"],"psycopg2-binary":["PostgreSQL","database"],pytest:["pytest","testing"],opencv:["OpenCV","ai"],"opencv-python":["OpenCV","ai"]};
function ghRaw(r,path){
  var g=ghRepoPath(r); if(!g) return Promise.resolve(null);
  var tok=ghToken(), hd={accept:"application/vnd.github.raw+json"}; if(tok) hd.authorization="Bearer "+tok;
  return fetch("https://api.github.com/repos/"+encodeURIComponent(g[0])+"/"+encodeURIComponent(g[1])+"/contents/"+path.split("/").map(encodeURIComponent).join("/")+"?ref="+encodeURIComponent((r&&r.default_branch)||"main"),{headers:hd})
    .then(function(res){return res.ok?res.text():null},function(){return null});
}
function detectStack(d){
  var A=S.ab, gh=d.repos.filter(function(r){return ghRepoPath(r)});
  if(!gh.length){toast("Add a GitHub repo on the Repos page first; the stack is read from its files.",true);return}
  A.det="loading"; render();
  gh.forEach(function(r){ghTree(r)});
  var tries=0;
  (function wait(){
    var sts=gh.map(function(r){return TREES[treeKey(r)]||{status:"loading"}});
    if(sts.some(function(s){return s.status==="loading"})&&tries++<40){setTimeout(wait,300);return}
    var found={}, order=[], jobs=[];
    function add(name,kind,why){var k=name.toLowerCase();if(!found[k]){found[k]={name:name,kind:kind,note:""};order.push(k)}if(why&&found[k].why==null)found[k].why=why}
    gh.forEach(function(r,i){
      var st=sts[i]; if(st.status!=="ok") return;
      var paths=st.paths||[];
      DET_FILES.forEach(function(rule){for(var j=0;j<paths.length;j++){if(rule[0].test(paths[j])){add(rule[1],rule[2],r.name);break}}});
      var pkgs=paths.filter(function(p){return /(^|\/)package\.json$/.test(p)&&p.indexOf("node_modules/")<0}).slice(0,4);
      var reqs=paths.filter(function(p){return /(^|\/)(requirements[\w-]*\.txt|pyproject\.toml)$/.test(p)}).slice(0,3);
      pkgs.forEach(function(p){jobs.push(ghRaw(r,p).then(function(t){
        try{var j=JSON.parse(t||"{}"),deps=Object.assign({},j.dependencies||{},j.devDependencies||{});Object.keys(deps).forEach(function(n){var hit=DET_NPM[n];if(hit)add(hit[0],hit[1],r.name)})}catch(e){}
      }))});
      reqs.forEach(function(p){jobs.push(ghRaw(r,p).then(function(t){
        String(t||"").toLowerCase().split(/[\n"',\[\]]+/).forEach(function(line){var n=line.trim().split(/[<>=~!; \[]/)[0];var hit=DET_PY[n];if(hit)add(hit[0],hit[1],r.name)});
      }))});
    });
    Promise.all(jobs).then(function(){
      if(found.typescript) delete found.javascript;
      var have={}; ovOf(S.data||d).stack.forEach(function(s){have[String(s.name).toLowerCase()]=1});
      A.det=order.filter(function(k){return found[k]&&!have[k]}).map(function(k){return found[k]});
      A.detFail=sts.filter(function(s){return s.status==="fail"}).map(function(s){return s.err}).filter(Boolean)[0]||null;
      render();
    });
  })();
}

function aiPrompt(d){
  return "Read this codebase and fill in the Handoff project overview for "+(d.project.name||"this project")+". Use the update_overview tool (or POST to /t/<your-token>/overview as JSON if you have no MCP). Fill: summary (2-4 sentences: what it is, who it is for, what state it is in), stack (every language, framework, database, hosting and agent service, each with kind and a one-line note on what it is used for), architecture (how the parts fit together, with folder names), setup (how to run it locally: commands and env var NAMES only, never values), conventions (branches, commits, code style you can see), and glossary (project words). Write for a new teammate. Be accurate: only what the code shows.";
}
function ovMeter(ov){
  var parts=[["summary",!!ov.summary.trim()],["stack",ov.stack.length>0]].concat(OV_SECS.map(function(s){return [s[0],!!ov[s[0]].trim()]}));
  return [parts.filter(function(p){return p[1]}).length,parts.length];
}
function stackChip(s,onx){
  var c=h("span",{class:"schip",title:s.note||""},h("i",{"aria-hidden":"true"}),h("span",null,s.name),onx?h("button",{class:"schx","aria-label":"Remove "+s.name,onclick:onx},svg(ICON.x,11)):null);
  c.style.setProperty("--h",String(KIND_HUE[s.kind]==null?0:KIND_HUE[s.kind])); if(s.kind==="other") c.classList.add("plain");
  return c;
}
function stackView(d,ov){
  var A=S.ab;
  if(A.stackEdit) return stackEditor(d,ov);
  var groups=STACK_KINDS.map(function(k){return [k,ov.stack.filter(function(s){return s.kind===k[0]})]}).filter(function(g){return g[1].length});
  var det=A.det;
  return h("section",{class:"panel stack",id:"ov-stack","aria-label":"Tech stack"},
    h("div",{class:"row"},h("b",{class:"grow",style:"font-size:15px"},"Tech stack"),
      h("button",{class:"btn sm","data-k":"ov-detect",disabled:det==="loading",onclick:function(){detectStack(d)}},svg(ICON.spark,13),det==="loading"?"Reading repos…":"Detect from repos"),
      h("button",{class:"btn sm","data-k":"ov-stack-edit",onclick:function(){A.stackEdit=true;A.rows=ov.stack.map(function(s){return {name:s.name,kind:s.kind,note:s.note||""}});render()}},ov.stack.length?"Edit":"Add by hand")),
    groups.length?h("div",{class:"sgroups"},groups.map(function(g){
      return h("div",{class:"sgroup"},h("div",{class:"lbl"},g[0][1]),h("div",{class:"schips"},g[1].map(function(s){return stackChip(s)})));
    })):h("p",{class:"mut",style:"margin:0"},"No stack listed yet. Detect it from your GitHub repos, add it by hand, or ask your agent to fill it in."),
    Array.isArray(det)?h("div",{class:"detbox"},
      det.length?[h("div",{class:"row"},h("span",{class:"grow small"},h("b",null,"Found in your repos: "),"click one to add it, or add them all."),
          h("button",{class:"btn primary sm",onclick:function(){var all=ov.stack.concat(det.map(function(x){return {name:x.name,kind:x.kind,note:""}}));ovSave({stack:all},det.length+" added to the stack",function(){A.det=null})}},"Add all "+det.length),
          h("button",{class:"btn ghost sm",onclick:function(){A.det=null;render()}},"Dismiss")),
        h("div",{class:"schips"},det.map(function(x){var c=stackChip(x);c.classList.add("sugg");c.setAttribute("role","button");c.setAttribute("tabindex","0");
          var addOne=function(){ovSave({stack:ov.stack.concat([{name:x.name,kind:x.kind,note:""}])},x.name+" added",function(){A.det=A.det.filter(function(y){return y!==x})})};
          c.addEventListener("click",addOne);c.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();addOne()}});return c}))]
      :h("div",{class:"row"},h("span",{class:"grow small mut"},A.detFail?"Could not read a repo: "+A.detFail+".":"Nothing new found: everything detected is already listed."),h("button",{class:"btn ghost sm",onclick:function(){A.det=null;render()}},"OK"))):null);
}
function stackEditor(d,ov){
  var A=S.ab, rows=A.rows||[];
  function row(r,i){
    var name=h("input",{class:"field",maxlength:"40",placeholder:"e.g. React","aria-label":"Name","data-k":"sk-n"+i,value:r.name});
    var kind=h("select",{class:"field","aria-label":"Kind","data-k":"sk-k"+i},STACK_KINDS.map(function(k){return h("option",{value:k[0],selected:k[0]===r.kind},k[1])}));
    var note=h("input",{class:"field",maxlength:"120",placeholder:"What it is used for (optional)","aria-label":"Note","data-k":"sk-o"+i,value:r.note||""});
    name.addEventListener("input",function(){r.name=name.value}); kind.addEventListener("change",function(){r.kind=kind.value}); note.addEventListener("input",function(){r.note=note.value});
    return h("div",{class:"skrow"},name,kind,note,h("button",{class:"btn ghost sm","aria-label":"Remove row",onclick:function(){rows.splice(i,1);render()}},svg(ICON.x,13)));
  }
  return h("section",{class:"panel stack",id:"ov-stack","aria-label":"Edit tech stack"},
    h("b",{style:"font-size:15px"},"Edit the tech stack"),
    rows.length?h("div",{class:"stack",style:"gap:8px"},rows.map(row)):h("p",{class:"mut",style:"margin:0"},"No items. Add one below."),
    h("div",{class:"row"},
      h("button",{class:"btn sm","data-k":"sk-add",onclick:function(){rows.push({name:"",kind:"frontend",note:""});S.focusK="sk-n"+(rows.length-1);render()}},svg(ICON.plus,13),"Add a row"),
      h("span",{class:"grow"}),
      h("button",{class:"btn ghost",onclick:function(){A.stackEdit=false;A.rows=null;render()}},"Cancel"),
      h("button",{class:"btn primary",onclick:function(){
        var list=rows.filter(function(r){return String(r.name||"").trim()}).map(function(r){return {name:r.name.trim(),kind:r.kind,note:String(r.note||"").trim()}});
        ovSave({stack:list},"Tech stack saved",function(){A.stackEdit=false;A.rows=null});
      }},"Save stack")));
}
function ovSection(d,ov,sec){
  var A=S.ab, key=sec[0], val=ov[key];
  if(A.edit===key){
    var ta=h("textarea",{class:"field",rows:"9","data-k":"ovt-"+key,maxlength:key==="architecture"?"6000":"4000",placeholder:sec[3]},val);
    return h("section",{class:"panel stack ovsec",id:"ov-"+key},
      h("b",null,sec[1]),h("div",{class:"hint",style:"margin-top:-6px"},sec[2]+" Markdown works: # headings, - lists, **bold**."),ta,
      h("div",{class:"row"},h("span",{class:"grow"}),h("button",{class:"btn ghost",onclick:function(){A.edit=null;render()}},"Cancel"),
        h("button",{class:"btn primary",onclick:function(){var p={};p[key]=ta.value;ovSave(p,sec[1]+" saved",function(){ta.value=ta.defaultValue;A.edit=null})}},"Save")));
  }
  return h("section",{class:"panel ovsec"+(val?"":" empty-sec"),id:"ov-"+key},
    h("div",{class:"row",style:"margin-bottom:"+(val?"10px":"4px")},h("b",{class:"grow"},sec[1]),
      h("button",{class:"btn ghost sm","data-k":"ove-"+key,onclick:function(){A.edit=key;S.focusK="ovt-"+key;render()}},val?"Edit":"Write it")),
    val?md(val):h("p",{class:"mut small",style:"margin:0"},sec[2]));
}
function draftUpdate(d){
  var ups=d.updates||[], since=ups.length?new Date(ups[0].created_at).getTime():Date.now()-7*86400000;
  var after=function(x){return new Date(x.updated_at||x.created_at).getTime()>since};
  var done=d.tasks.filter(function(t){return t.status==="done"&&after(t)}), doing=d.tasks.filter(function(t){return t.status==="doing"}),
      blocked=d.tasks.filter(function(t){return t.status==="blocked"}), hs=d.handoffs.filter(after).slice(0,8),
      issues=d.messages.filter(openIssue).slice(0,5);
  var L=[];
  if(done.length) L.push("Shipped:",done.slice(0,10).map(function(t){return "- #"+t.id+" "+t.title}).join("\n"),"");
  if(doing.length) L.push("In progress:",doing.slice(0,10).map(function(t){var m=memById(d,t.assignee_id);return "- #"+t.id+" "+t.title+(m?" ("+m.display_name+")":"")}).join("\n"),"");
  if(blocked.length||issues.length) L.push("Risks and blockers:",blocked.map(function(t){return "- blocked: #"+t.id+" "+t.title}).concat(issues.map(function(m){return "- issue: "+cut(m.body,120)})).join("\n"),"");
  if(hs.length) L.push("From the handoffs:",hs.map(function(x){return "- "+x.member_name+": "+cut(x.summary,140)}).join("\n"),"");
  L.push("Next:","- ");
  var st=blocked.length>2||issues.length>3?"at_risk":"on_track";
  var title=done.length?done.length+(done.length===1?" task":" tasks")+" shipped"+(doing.length?", "+doing.length+" in progress":""):doing.length?doing.length+" tasks in progress":"Status update";
  return {status:st,title:title,body:L.join("\n").trim()};
}
function updatesView(d,L){
  var A=S.ab, ups=d.updates||[];
  var form=null;
  if(A.upForm){
    var dr=A.upDraft||{status:"on_track",title:"",body:""};
    var title=h("input",{class:"field",maxlength:"160",placeholder:"One line: where the project stands","data-k":"up-title",value:dr.title});
    var body=h("textarea",{class:"field",rows:"9","data-k":"up-body",maxlength:"6000",placeholder:"Shipped, in progress, risks and blockers, next"},dr.body);
    form=h("section",{class:"panel stack",id:"upform","aria-label":"Post a status update"},
      h("div",{class:"row"},h("b",{class:"grow"},"New status update"),
        h("button",{class:"btn sm","data-k":"up-draft",onclick:function(){var x=draftUpdate(d);A.upDraft=x;title.value=x.title;body.value=x.body;title.defaultValue="";body.defaultValue="";render();toast("Drafted from tasks and handoffs since the last update. Edit it before posting.")}},svg(ICON.spark,13),"Draft from activity")),
      seg("Status",UP_STATUS.map(function(s){return [s[0],s[1]]}),dr.status,function(v){dr.status=v;A.upDraft=dr;render()}),
      F("Headline",title),F("Details",body,"Markdown works. Teammates, the share page and every agent see the latest update."),
      h("div",{class:"row"},h("span",{class:"grow"}),h("button",{class:"btn ghost",onclick:function(){A.upForm=false;A.upDraft=null;render()}},"Cancel"),
        h("button",{class:"btn primary",onclick:function(){
          var t=title.value.trim(); if(!t){title.focus();return}
          act(function(){return api("/projects/"+S.pid+"/updates",{method:"POST",body:{status:dr.status,title:t,body:body.value}})},"Update posted",function(){title.value=title.defaultValue;body.value=body.defaultValue;A.upForm=false;A.upDraft=null});
        }},"Post update")));
  }
  var list=ups.length?h("ol",{class:"utl"},ups.map(function(u){
    var mt=upMeta(u.status), mine=u.member_id===d.me.id;
    return h("li",{class:"uitem s-"+u.status},h("span",{class:"udot","aria-hidden":"true"}),
      h("div",{class:"ubody"},
        h("div",{class:"row",style:"gap:8px"},h("span",{class:"badge "+mt[2]},mt[1]),h("span",{class:"faint small grow"},u.member_name+" · "+ago(u.created_at)),
          (mine||L)?confirmBtn("upd-"+u.id,"Delete","Delete this update?","Delete",function(){act(function(){return api("/projects/"+S.pid+"/updates/"+u.id,{method:"DELETE"})},"Update deleted")}):null),
        h("b",{style:"display:block;margin-top:6px"},u.title),
        u.body?h("div",{style:"margin-top:6px"},md(u.body)):null));
  })):(A.upForm?null:h("div",{class:"empty"},h("b",null,"No status updates yet"),"A short post on where the project stands: what shipped, what is at risk, what is next. Draft one from the team's activity in one click."));
  return h("div",{class:"stack",id:"ov-updates"},
    h("div",{class:"row"},h("h2",{class:"sh grow",style:"margin:0"},"Status updates"),
      A.upForm?null:h("button",{class:"btn primary sm","data-k":"up-new",onclick:function(){A.upForm=true;A.upDraft=null;S.focusK="up-title";render()}},svg(ICON.plus,13),"New update")),
    form,list);
}
function overviewTab(d,L){
  var A=S.ab, ov=ovOf(d), p=d.project, m=ovMeter(ov), ups=d.updates||[], last=ups[0];
  var total=d.tasks.length, done=d.tasks.filter(function(t){return t.status==="done"}).length, pct=total?Math.round(done/total*100):0;
  var sumEl;
  if(A.edit==="summary"){
    var ta=h("textarea",{class:"field",rows:"4","data-k":"ovt-summary",maxlength:"1500",placeholder:"e.g. A shared log for teams where everyone codes with a different agent. Built for student hackathon teams. Working beta; GitHub sign-in and the MCP server are done, billing is not started."},ov.summary);
    sumEl=h("div",{class:"stack",style:"gap:10px"},ta,h("div",{class:"row"},h("span",{class:"hint grow"},"2 to 4 sentences: what it is, who it is for, what state it is in."),
      h("button",{class:"btn ghost sm",onclick:function(){A.edit=null;render()}},"Cancel"),
      h("button",{class:"btn primary sm",onclick:function(){ovSave({summary:ta.value},"Summary saved",function(){ta.value=ta.defaultValue;A.edit=null})}},"Save")));
  } else sumEl=h("div",null,ov.summary?h("p",{class:"ovsum"},ov.summary):h("p",{class:"ovsum mut"},"What is this project, who is it for, and where does it stand? Write it in a few sentences, or let your agent write it."),
    h("button",{class:"btn ghost sm","data-k":"ove-summary",style:"margin-top:8px",onclick:function(){A.edit="summary";S.focusK="ovt-summary";render()}},ov.summary?"Edit":"Write it"));
  var mt=last?upMeta(last.status):null;
  var hero=h("section",{class:"panel ovhero"+(S.fresh?" enter":"")},
    h("div",{style:"min-width:0;flex:1"},h("p",{class:"eyebrow"},"About this project"),h("h2",{class:"ovname"},p.name),sumEl,
      ov.stack.length&&A.edit!=="summary"?h("div",{class:"schips",style:"margin-top:14px"},ov.stack.slice(0,10).map(function(s){return stackChip(s)}),ov.stack.length>10?h("span",{class:"faint small"},"+"+(ov.stack.length-10)+" more"):null):null),
    h("div",{class:"ovside"},
      h("button",{class:"ovstat",onclick:function(){go("tasks")},"aria-label":"Tasks done: "+pct+" percent"},h("div",{class:"ringwrap"},ring(pct)),h("div",null,h("b",null,pct+"%"),h("span",{class:"faint small"},total?done+" of "+total+" tasks":"no tasks yet"))),
      h("button",{class:"ovstat",onclick:function(){S.scrollTo="ov-updates";render()}},h("span",{class:"tico lg","aria-hidden":"true"},svg(ICON.flag,18)),
        h("div",null,mt?h("span",{class:"badge "+mt[2]},mt[1]):h("b",null,"No update"),h("span",{class:"faint small"},last?"latest update, "+ago(last.created_at):"post the first one below"))),
      h("div",{class:"ovstat static"},h("span",{class:"tico lg","aria-hidden":"true"},svg(ICON.users,18)),h("div",null,h("b",null,d.members.length+(d.members.length===1?" person":" people")),h("span",{class:"faint small"},d.repos.length+(d.repos.length===1?" repo":" repos")+" · "+d.handoffs.length+" handoffs")))));
  var fill=h("span",{class:"pfill"}); fill.style.width=Math.round(m[0]/m[1]*100)+"%";
  var helper=m[0]<m[1]?h("section",{class:"panel stack ovhelp"},
    h("div",{class:"row"},h("span",{class:"tico","aria-hidden":"true"},svg(ICON.spark,14)),h("b",{class:"grow"},m[0]?"Finish the overview":"Let your agent write the overview"),h("span",{class:"faint small"},m[0]+" of "+m[1]+" parts filled")),
    h("div",{class:"ptrack","aria-hidden":"true"},fill),
    h("p",{class:"mut",style:"margin:0"},"Your agent has already read the code. Paste this to it and it fills in everything below by itself. Every teammate's agent then reads the overview at the start of each session."),
    codeBlock(aiPrompt(d))):null;
  return h("div",{class:"stack",style:"gap:18px"},
    hero,helper,
    stackView(d,ov),
    h("div",{class:"ovgrid"},OV_SECS.map(function(s){return ovSection(d,ov,s)})),
    updatesView(d,L),
    h("p",{class:"faint small",style:"margin:0"},(ov.updated_at?"Last edited by "+(ov.updated_by||"someone")+", "+ago(ov.updated_at)+". ":"")+"Anyone on the team, and their agents, can edit this page. Every agent reads it at the start of a session."));
}

/* ---------- team + settings ---------- */
function repoForm(d,r){
  var pre=r?"re"+r.id+"-":"rn-", v=r||{}, autoUrl=!r;
  var name=h("input",{class:"field",maxlength:"100",placeholder:"owner/name or a short name","data-k":pre+"name",value:v.name||""}),
      url=h("input",{class:"field",type:"url",maxlength:"300",placeholder:"https://github.com/owner/name","data-k":pre+"url",value:v.url||""}),
      branch=h("input",{class:"field mono",maxlength:"100",placeholder:"main","data-k":pre+"branch",value:v.default_branch||(r?"":"main")}),
      notes=h("textarea",{class:"field",rows:"3",maxlength:"1000",placeholder:"e.g. React Native app. Screens in src/screens. Push feature branches and open a PR into main; never push to main.","data-k":pre+"notes"},v.notes||"");
  name.addEventListener("change",function(){
    var m=name.value.trim().match(/^(?:https:\/\/github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
    if(m&&(autoUrl||!url.value.trim())){url.value="https://github.com/"+m[1]+"/"+m[2];name.value=m[2];autoUrl=true}
  });
  url.addEventListener("change",function(){
    autoUrl=false;
    var m=cleanRepoUrl(url.value).match(/^https:\/\/github\.com\/[\w.-]+\/([\w.-]+)$/); if(m&&!name.value.trim()) name.value=m[1];
  });
  var pick=null, gh=S.team.gh;
  if(!r&&Array.isArray(gh)&&gh.length){
    var have={}; d.repos.forEach(function(x){have[cleanRepoUrl(x.url).toLowerCase()]=1});
    var opts=gh.filter(function(g){return g&&https(g.html_url)&&!have[cleanRepoUrl(g.html_url).toLowerCase()]});
    if(opts.length){
      pick=h("select",{class:"field","data-k":"rn-pick"},h("option",{value:""},"Choose a repo…"),opts.map(function(g,i){return h("option",{value:String(i)},g.full_name)}));
      pick.addEventListener("change",function(){var g=opts[+pick.value];if(!pick.value||!g)return;name.value=g.name||"";url.value=g.html_url;branch.value=g.default_branch||"main";autoUrl=true;notes.focus()});
    }
  }
  function close(){S.team.repoForm=false;S.team.repoEdit=null}
  function save(){
    name.dispatchEvent(new Event("change"));
    var b={name:name.value.trim(),url:cleanRepoUrl(url.value),default_branch:branch.value.trim()||"main",notes:notes.value.trim()};
    if(!b.name){name.focus();return}
    if(!https(b.url)){url.focus();toast("The repo URL must start with https://",true);return}
    act(function(){return api("/projects/"+S.pid+"/repos"+(r?"/"+r.id:""),{method:r?"PATCH":"POST",body:b})},r?"Repo saved":"Repo added",function(){
      if(!r){name.value="";url.value="";notes.value="";branch.value="main";if(pick)pick.selectedIndex=0}
      close();
    });
  }
  return h("section",{class:"panel stack",id:"repoform","aria-label":r?"Edit repo":"Add a repo"},
    h("b",null,r?"Edit "+r.name:"Add a repo"),
    pick?F("From your recent GitHub repos",pick,"Or fill in the fields below by hand."):(!r&&gh==="loading"?h("p",{class:"faint small",style:"margin:0"},"Loading your GitHub repos…"):null),
    h("div",{class:"grid2"},F("Name",name,r?null:"Typing owner/name fills in the URL."),F("URL",url)),
    F("Default branch",branch),
    F("What lives here and where to push",notes,"Every agent gets this note, so say which branch to push to and what must not be touched."),
    h("div",{class:"row"},h("button",{class:"btn primary",onclick:save},r?"Save repo":"Add repo"),h("button",{class:"btn ghost",onclick:function(){close();render()}},"Cancel")));
}
function teamTab(d,L,part){
  var T=S.team, p=d.project, owner=isOwner(d);
  var members=h("div",{class:"panel rows"},d.members.map(function(m){
    var me=m.id===d.me.id;
    if(T.rename===m.id){
      var inp=h("input",{class:"field",maxlength:"60","aria-label":"Display name","data-k":"mn-"+m.id,value:m.display_name});
      var save=function(){var v=inp.value.trim();if(!v){inp.focus();return}
        act(function(){return api("/projects/"+S.pid+"/members/"+m.id,{method:"PATCH",body:{display_name:v}})},"Name changed",function(){T.rename=null})};
      inp.addEventListener("keydown",function(e){if(e.key==="Enter")save()});
      return h("div",{class:"row",style:"padding:9px 0"},memAvatar(m),h("div",{class:"grow"},inp),h("button",{class:"btn primary sm",onclick:save},"Save"),h("button",{class:"btn ghost sm",onclick:function(){T.rename=null;render()}},"Cancel"));
    }
    return h("div",{class:"row",style:"padding:9px 0"},memAvatar(m),
      h("div",{class:"grow"},h("div",null,m.display_name,me?h("span",{class:"faint"}," (you)"):null),
        m.github_login?h("div",{class:"faint small"},"@"+m.github_login):null),
      (L&&!me)?h("select",{class:"sel","aria-label":"Role of "+m.display_name,onchange:function(e){var role=e.target.value;
        act(function(){return api("/projects/"+S.pid+"/members/"+m.id,{method:"PATCH",body:{role:role}})},"Role changed")}},
        ["member","leader"].map(function(r){return h("option",{value:r,selected:r===m.role},r==="leader"?"Lead":"Member")})):h("span",{class:"tag"},m.role==="leader"?"lead":"member"),
      (me||L)?h("button",{class:"btn ghost sm","data-k":"mrn-"+m.id,onclick:function(){T.rename=m.id;S.focusK="mn-"+m.id;render()}},"Rename"):null,
      (L&&!me)?confirmBtn("mem-"+m.id,"Remove","Remove "+m.display_name+"?","Remove",function(){act(function(){return api("/projects/"+S.pid+"/members/"+m.id,{method:"DELETE"})},"Member removed")}):null);
  }));
  var editing=T.repoEdit?d.repos.filter(function(r){return r.id===T.repoEdit})[0]:null;
  var repos=d.repos.length?h("div",{class:"panel rows"},d.repos.map(function(r){
    return h("div",{style:"padding:10px 0"},
      h("div",{class:"row"},h("b",null,r.name),h("span",{class:"tag",title:"Default branch"},r.default_branch||"main"),
        h("span",{class:"grow small",style:"min-width:0"},https(r.url)?ext(r.url,r.url.replace(/^https:\/\//,"")):h("span",{class:"faint"},r.url||"")),
        L?h("button",{class:"btn ghost sm","data-k":"red-"+r.id,onclick:function(){T.repoEdit=r.id;T.repoForm=false;S.scrollTo="repoform";S.focusK="re"+r.id+"-notes";render()}},"Edit"):null,
        L?confirmBtn("repo-"+r.id,"Delete","Remove this repo from the project?","Remove",function(){act(function(){return api("/projects/"+S.pid+"/repos/"+r.id,{method:"DELETE"})},"Repo removed",function(){if(T.repoEdit===r.id)T.repoEdit=null})}):null),
      r.notes?h("p",{class:"mut",style:"margin:4px 0 0;white-space:pre-wrap;word-break:break-word"},r.notes):h("p",{class:"faint small",style:"margin:4px 0 0"},"No note yet about what lives here and where to push."));
  })):(T.repoForm?null:h("div",{class:"empty"},h("b",null,"No repos yet"),"Add each repo the project uses, with a note on what lives there and where to push. Agents read these notes before they start."));

  var settings=null;
  if(L){
    var pname=h("input",{class:"field",maxlength:"80","data-k":"ps-name",value:p.name||""});
    var hook=h("input",{class:"field",type:"url",maxlength:"300","data-k":"ps-hook",placeholder:"https://discord.com/api/webhooks/… or https://hooks.slack.com/…",value:p.webhook_url||""});
    var saveHook=function(){
      var v=hook.value.trim();
      if(v&&!/^https:\/\/(discord\.com\/api\/webhooks\/|discordapp\.com\/api\/webhooks\/|hooks\.slack\.com\/)/.test(v)){hook.focus();toast("Use a Discord or Slack webhook URL",true);return}
      act(function(){return api("/projects/"+S.pid,{method:"PATCH",body:{webhook_url:v}})},v?"Webhook saved":"Webhook removed",function(){hook.value=hook.defaultValue});
    };
    var del=null;
    if(owner){
      var conf=h("input",{class:"field",maxlength:"80","data-k":"ps-del",autocomplete:"off",placeholder:p.name||""});
      var delBtn=h("button",{class:"btn danger",disabled:true,onclick:function(){
        if(conf.value.trim()!==p.name) return;
        act(function(){return api("/projects/"+S.pid,{method:"DELETE"})},"Project deleted",function(){conf.value="";resetProject();S.pid=null;S.data=null;S.tab="inbox";setUrl(true)});
      }},"Delete this project");
      conf.addEventListener("input",function(){delBtn.disabled=conf.value.trim()!==p.name});
      del=h("div",{class:"panel stack",style:"border-color:var(--bad);margin-top:22px"},h("div",null,h("b",null,"Delete project"),
        h("div",{class:"hint"},"Deletes the brief, tasks, handoffs, discussion and every token for all members. This cannot be undone. Export first if you want a copy.")),
        F("Type the project name to confirm",conf),h("div",null,delBtn));
    }
    settings=h("div",null,
      h("div",{class:"stack"},
        h("div",{class:"panel stack"},
          h("div",{class:"row",style:"align-items:flex-end"},h("div",{class:"grow"},F("Project name",pname)),
            h("button",{class:"btn",onclick:function(){var v=pname.value.trim();if(!v){pname.focus();return}act(function(){return api("/projects/"+S.pid,{method:"PATCH",body:{name:v}})},"Project renamed",function(){pname.value=pname.defaultValue})}},"Rename")),
          h("div",{class:"row",style:"align-items:flex-end"},h("div",{class:"grow"},F("Discord or Slack webhook",hook)),
            h("button",{class:"btn",onclick:saveHook},"Save"),
            h("button",{class:"btn",disabled:!p.has_webhook,title:p.has_webhook?null:"Save a webhook first",onclick:function(){
              act(function(){return api("/projects/"+S.pid+"/webhook/test",{method:"POST"})},"Test message sent")}},"Send test")),
          h("div",{class:"hint",style:"margin-top:-6px"},p.has_webhook?"New handoffs, questions and task changes are posted to this channel. Clear the field and save to turn it off.":"Paste a channel webhook to get a message when a handoff, question or task change comes in.")),
        del));
  }
  if(part==="repos") return h("div",{class:"stack"},
    h("p",{class:"mut",style:"margin:0"},"Each repo the project uses, with a note on what lives there and where to push. Every agent reads these notes before it starts."),
    repos,editing&&L?repoForm(d,editing):null,
    T.repoForm?repoForm(d,null):(L?h("div",null,h("button",{class:"btn","data-k":"rp-add",onclick:function(){T.repoForm=true;T.repoEdit=null;S.focusK=Array.isArray(T.gh)&&T.gh.length?"rn-pick":"rn-name";render()}},svg(ICON.plus,14),"Add a repo")):null));
  if(part==="project") return h("div",null,
    settings,
    h("h2",{class:"sh"},"Export"),
    h("div",{class:"row"},h("button",{class:"btn",onclick:exportMd},"Download project as markdown"),h("span",{class:"faint small"},"The brief, repos, tasks, every handoff and the discussion in one file.")),
    owner?null:h("div",null,h("h2",{class:"sh"},"Leave"),
      confirmBtn("leave","Leave this project","Leave "+(p.name||"this project")+"? Your tokens stop working.","Leave",function(){
        act(function(){return api("/projects/"+S.pid+"/members/"+d.me.id,{method:"DELETE"})},"You left the project",function(){resetProject();S.pid=null;S.data=null;S.tab="inbox";setUrl(true)})},"danger")));
  return h("div",null,
    L?h("section",{class:"panel stack",style:"margin-bottom:22px"},h("div",null,h("b",null,"Invite teammates"),
      h("div",{class:"hint"},"Anyone with this link can join the project for 7 days. Up to 20 members. Each person then connects their own agent.")),
      h("div",null,h("button",{class:"btn primary","data-k":"inv",onclick:function(){api("/projects/"+S.pid+"/invites",{method:"POST"}).then(function(r){T.invite=location.origin+"/?join="+encodeURIComponent(r.code)},fail).then(render)}},T.invite?"Create another link":"Create invite link")),
      T.invite?codeBlock(T.invite):null)
     :h("p",{class:"faint small",style:"margin:0 0 14px"},"The project lead can create invite links."),
    h("h2",{class:"sh",style:"margin-top:0"},"Members"),members);
}
function exportMd(){
  var nm=String(S.data.project.name||"project").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"project";
  api("/projects/"+S.pid+"/export.md",{raw:true}).then(function(text){
    var u=URL.createObjectURL(new Blob([text],{type:"text/markdown"}));
    var a=h("a",{href:u,download:nm+"-handoff-hub.md"}); document.body.append(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(u)},2000); toast("Export downloaded");
  }).catch(function(e){fail(e);render()});
}

/* ---------- connect ---------- */
function ukeysList(){
  return Array.isArray(S.ukeys)&&S.ukeys.length?h("div",{class:"panel rows"},S.ukeys.map(function(k){
        return h("div",{class:"row",style:"padding:8px 0"},h("span",{class:"mono"},k.prefix+"…"),
          h("span",{class:"grow"},k.label,h("span",{class:"faint small",style:"display:block"},"signed in "+ago(k.created_at)+" · "+(k.last_used_at?"last used "+ago(k.last_used_at):"never used"))),
          confirmBtn("uk-"+k.id,"Revoke","Revoke? That terminal is signed out.","Revoke",function(){act(function(){return api("/keys/"+k.id,{method:"DELETE"})},"Terminal signed out",function(){S.ukeys=null})}));
      })):h("p",{class:"faint small",style:"margin:0"},Array.isArray(S.ukeys)?"No terminal is signed in as you.":"Loading your terminal sign-ins…");
}
function tokensList(empty){
  var n=(S.tokens||[]).length;
  return n?h("div",{class:"panel rows"},S.tokens.map(function(t){
        var gone=t.expires_at&&new Date(t.expires_at).getTime()<=Date.now();
        return h("div",null,h("div",{class:"row",style:"padding:8px 0"},h("span",{class:"mono"},t.prefix+"…"),
          h("span",{class:"grow"},t.label||"default",t.scope==="read"?h("span",{class:"badge b-mut",style:"margin-left:6px",title:"Can read the team context but not change anything"},"read-only"):null,gone?h("span",{class:"badge b-blocked",style:"margin-left:6px"},"expired"):null,
            h("span",{class:"faint small",style:"display:block"},"created "+ago(t.created_at)+" · "+(t.last_used_at?"last used "+ago(t.last_used_at):"never used")+(t.expires_at&&!gone?" · expires "+fmtDay(t.expires_at):""))),
          auditBtn(t.id),
          confirmBtn("tok-"+t.id,"Revoke","Revoke? The tool using it stops working.","Revoke",function(){act(function(){return api("/projects/"+S.pid+"/tokens/"+t.id,{method:"DELETE"})},"Token revoked")})),auditList(t.id));
      })):h("p",{class:"mut",style:"margin:0"},empty||"No tokens yet. Pick your tool above and connect it.");
}
function toolLabel(id){for(var i=0;i<TOOLS.length;i++)if(TOOLS[i][0]===id)return TOOLS[i][1];return id}
/* After a link is made: watch for its first use, so the person sees the moment their agent is connected. */
var cnTimer=null;
function connWatch(r){
  if(!r.connected&&!cnTimer){cnTimer=setTimeout(function(){cnTimer=null;
    if(S.revealed!==r||S.tab!=="connect"||document.hidden){if(S.revealed===r&&S.tab==="connect")render();return}
    api("/projects/"+S.pid+"/tokens").then(function(list){
      var t=(Array.isArray(list)?list:[]).filter(function(x){return x.prefix&&r.token&&r.token.indexOf(x.prefix)===0})[0];
      if(t&&t.last_used_at){r.connected=t.last_used_at;r.connLabel=t.label;S.tokens=list;load()}
    },function(){}).then(function(){if(S.revealed===r&&S.tab==="connect")render()});
  },3000)}
  if(r.connected) return h("div",{class:"connok",role:"status"},h("span",{class:"tdot on"}),h("div",{class:"grow"},h("b",null,"Connected"),
    h("div",{class:"mut small"},(r.connLabel||"Your agent")+" checked in "+ago(r.connected)+". It now reads the team context at the start of each session.")),
    h("button",{class:"btn sm primary",onclick:function(){S.revealed=null;go("live")}},"Open control room"));
  return h("div",{class:"connwait",role:"status"},h("span",{class:"spin","aria-hidden":"true"}),h("div",{class:"grow"},h("b",null,"Waiting for your agent to connect…"),
    h("div",{class:"mut small"},"Do one of the steps below. This turns green the moment your agent first checks in.")));
}
function connectTab(d){
  var C=S.cn, r=S.revealed, origin=location.origin, tok=r?r.token:"<your-token>", chat=C.tool==="chat";
  var ps='irm "'+origin+'/t/'+tok+'/install.ps1" | iex', sh='curl -fsSL "'+origin+'/t/'+tok+'/install.sh" | sh';
  var prompt="Set up Handoff for this project. Fetch "+origin+"/t/"+tok+"/setup and follow its instructions exactly. Keep the token out of git.";
  var syncPrompt="Connect this project to Handoff and sync it with my team. Read "+origin+"/t/"+tok+"/sync and follow every step: connect yourself, then share this project's repos, overview, plan, tasks, your status and a first handoff. Show me one preview before you post anything, and never put the token in git, files or chat.";
  var chatPrompt="Before we start, read "+origin+"/t/"+tok+" - it is the shared context for my team project (overview, current brief, my tasks, what teammates' agents did and why). When we finish, write a handoff I can paste back: summary, decisions and why, what you rejected, what is in progress, next steps, gotchas.";
  var claudeCmd='claude mcp add --transport http handoff '+origin+'/mcp --header "Authorization: Bearer '+tok+'"';
  var cursorJson=JSON.stringify({mcpServers:{handoff:{url:origin+"/mcp",headers:{Authorization:"Bearer "+tok}}}},null,2);
  var vscodeJson=JSON.stringify({servers:{handoff:{type:"http",url:origin+"/mcp",headers:{Authorization:"Bearer "+tok}}}},null,2);
  var n=(S.tokens||[]).length;
  var lab=h("input",{class:"field",maxlength:"60","data-k":"cn-label",placeholder:chat?"e.g. chatgpt on my phone":"e.g. claude-code laptop, codex"});
  var exp=h("select",{class:"field","data-k":"cn-exp","aria-label":"Link expires"},[["","Never"],["7","In 7 days"],["30","In 30 days"],["90","In 90 days"]].map(function(o){return h("option",{value:o[0]},o[1])}));
  var scope=h("select",{class:"field","data-k":"cn-scope","aria-label":"Access"},[["full","Read and write"],["read","Read only"]].map(function(o){return h("option",{value:o[0],selected:o[0]===(chat?"read":"full")},o[1])}));
  function create(){
    if(n>=8){toast("You already have 8 tokens, the most allowed. Revoke one you no longer use first.",true);return}
    var label=lab.value.trim()||(chat?"Chat assistant (web)":toolLabel(C.tool));
    var tb={label:label,scope:scope.value}; if(exp.value) tb.expires_days=Number(exp.value);
    act(function(){return api("/projects/"+S.pid+"/tokens",{method:"POST",body:tb}).then(function(x){x.tool=C.tool;x.label=x.label||label;S.revealed=x;lab.value=""})});
  }
  lab.addEventListener("keydown",function(e){if(e.key==="Enter")create()});
  var result;
  if(!r){
    result=stepBox(2,"Create its link",chat?"A private, read-only link for your chat assistant.":"One link per terminal, so you can revoke one without touching the others.",
      h("div",{class:"row",style:"align-items:flex-end;gap:8px"},h("div",{class:"grow",style:"max-width:300px"},F("Name (optional)",lab)),h("div",{style:"width:140px"},F("Expires",exp)),h("div",{style:"width:150px"},F("Access",scope)),
        h("button",{class:"btn primary","data-k":"cn-create",onclick:create},chat?"Create link":"Create link")),
      n?h("p",{class:"faint small",style:"margin:8px 0 0"},n+" of 8 links in use"):null);
  } else if(chat){
    result=stepBox(3,"Paste this into your chat","Shown only once. The assistant reads your project; paste what it writes back below.",
      h("div",{class:"stack",style:"gap:10px"},connWatch(r),codeBlock(chatPrompt)));
  } else {
    result=stepBox(3,"Connect it","Paste this into "+toolLabel(C.tool)+", opened in your project folder. It is shown only once.",
      h("div",{class:"stack",style:"gap:12px"},connWatch(r),codeBlock(syncPrompt),
        h("details",{class:"mini"},h("summary",null,"Or run the installer yourself"),
          h("div",{class:"stack",style:"gap:8px;margin-top:10px"},
            seg("Operating system",[["win","Windows"],["unix","macOS / Linux"]],C.os,function(v){C.os=v;render()}),
            codeBlock(C.os==="win"?ps:sh),
            h("p",{class:"faint small",style:"margin:0"},(C.os==="win"?"Preview: set $env:HH_DRY_RUN=1 first.":"Preview: add  -s -- --dry-run  after sh.")+" Only this project is affected. Undo: "+(C.os==="win"?"irm "+origin+"/uninstall.ps1 | iex":"curl -fsSL "+origin+"/uninstall.sh | sh")))),
        h("div",null,h("button",{class:"btn ghost sm",onclick:function(){S.revealed=null;render()}},"Done"))));
  }
  var paste=null;
  if(chat){
    var ta=h("textarea",{class:"field",rows:"5",maxlength:"8000","data-k":"cn-paste",placeholder:"Paste the handoff your chat assistant wrote"});
    paste=h("section",{class:"panel stack","aria-label":"Paste a handoff"},F("Paste a handoff back",ta,"For the separate fields (decisions, next steps, ...) use Add by hand in Activity, under Handoffs."),
      h("div",null,h("button",{class:"btn",onclick:function(){var t=ta.value.trim();if(!t){ta.focus();return}
        act(function(){return api("/projects/"+S.pid+"/handoffs",{method:"POST",body:{summary:t,tool:"chat"}})},"Handoff added",function(){ta.value=""})}},"Add handoff")));
  }
  var adv=h("details",{class:"more",open:C.adv},h("summary",null,h("b",null,"Advanced"),h("span",{class:"faint small"},"MCP config for each tool, other prompts")),
    h("div",{class:"stack",style:"margin-top:14px"},
      r?null:h("p",{class:"mut",style:"margin:0"},"Create a token first; the snippets below then include it."),
      h("div",null,h("div",{class:"lbl"},"Connect and sync: your agent connects, then shares repositories, brief, tasks and status"),codeBlock(syncPrompt)),
      h("div",null,h("div",{class:"lbl"},"Connect only: paste this prompt and your agent sets itself up"),codeBlock(prompt)),
      h("div",null,h("div",{class:"lbl"},"Claude Code"),codeBlock(claudeCmd)),
      h("div",null,h("div",{class:"lbl"},"Cursor: .cursor/mcp.json"),codeBlock(cursorJson)),
      h("div",null,h("div",{class:"lbl"},"VS Code Copilot: .vscode/mcp.json"),codeBlock(vscodeJson)),
      h("div",null,h("div",{class:"lbl"},"Any MCP client that only takes a URL (connectors in Claude.ai or ChatGPT; the token is in the URL, so treat the URL as a secret)"),codeBlock(origin+"/mcp?token="+tok)),
      h("div",null,h("div",{class:"lbl"},"Read-only link for chat assistants"),codeBlock(origin+"/t/"+tok)),
      h("div",null,h("div",{class:"lbl"},"Installer, Windows PowerShell"),codeBlock(ps)),
      h("div",null,h("div",{class:"lbl"},"Installer, macOS / Linux"),codeBlock(sh))));
  adv.addEventListener("toggle",function(){C.adv=adv.open});
  function more(title,desc,body,key){
    var dt=h("details",{class:"more"},h("summary",null,h("b",null,title),h("span",{class:"faint small"},desc)),h("div",{class:"mbody"},body));
    if(C["m_"+key]) dt.open=true; dt.addEventListener("toggle",function(){C["m_"+key]=dt.open}); return dt;
  }
  return h("div",{class:"setup"},
    stepBox(1,"Choose your agent",null,seg("Agent",TOOLS,C.tool,function(v){C.tool=v;ls("hh_tool",v);render()})),
    r?h("section",{class:"step done"},h("span",{class:"stepn","aria-hidden":"true"},"✓"),h("div",{class:"stepc"},h("h3",null,"Link created"),h("p",{class:"stepd"},(r.label||toolLabel(C.tool))+(r.scope==="read"?" · read only":"")))):null,
    result,
    paste,
    h("div",{class:"morelist"},
      more("Your links",n?n+" active":"none yet",tokensList(),"tok"),
      more("Use the CLI yourself","everything here, from a terminal",h("div",{class:"stack",style:"gap:8px"},
        codeBlock('curl -fsSO '+location.origin+'/hh.mjs && node hh.mjs login'),
        h("p",{class:"faint small",style:"margin:0"},"You approve a code here once. node hh.mjs help lists every command."),ukeysList()),"cli"),
      more("Run several agents at once","one per task, each in its own branch",h("div",{class:"stack",style:"gap:8px"},
        codeBlock("node hh.mjs crew --max 3 --dry-run"),
        h("p",{class:"faint small",style:"margin:0"},"Each agent gets its own git worktree, branch and link, and sees the others in its context. Run it again without --dry-run to start them.")),"crew"),
      adv));
}
/* One numbered setup step: a clear title, one short line, then the controls. */
function stepBox(n,title,desc,body){
  return h("section",{class:"step"},h("span",{class:"stepn","aria-hidden":"true"},String(n)),
    h("div",{class:"stepc"},h("h3",null,title),desc?h("p",{class:"stepd"},desc):null,h("div",{class:"stepb"},body)));
}

/* ---------- control room ---------- */
function integrations(d,L){
  var p=d.project, origin=location.origin;
  var X=(S.xt&&S.xt.pid===S.pid)?S.xt:(S.xt={pid:S.pid,digest:null,loading:false});
  var hookUrl=p.github_hook_key?origin+"/hooks/github/"+p.github_hook_key:null, shareUrl=p.share_key?origin+"/s/"+p.share_key:null;
  function put(path,on,msg){act(function(){return api("/projects/"+S.pid+path,{method:"PUT",body:{on:on}})},msg)}
  function badge(on){return h("span",{class:"badge "+(on?"b-ok":"b-mut")},on?"on":"off")}
  var leadOnly=h("p",{class:"faint small",style:"margin:0"},"Only the lead can change this.");
  var gh=h("section",{class:"panel stack","aria-label":"GitHub"},
    h("div",{class:"row"},h("b",{class:"grow"},"GitHub: link pull requests and commits to tasks"),badge(p.github_linked)),
    h("p",{class:"mut",style:"margin:0"},"Put HH-<task number> (for example HH-12) in a branch name, commit message or pull request title. An opened pull request moves the task to In review, and a merged one marks it Done."),
    L?(hookUrl?[h("div",{class:"row"},h("button",{class:"btn primary","data-k":"gh-connect",onclick:function(){ghConnect(d)}},"Add it to this project's GitHub repos"),
          h("span",{class:"faint small grow"},"One click: uses your GitHub sign-in to add the webhook to every GitHub repo listed in Team.")),
        h("details",null,h("summary",{class:"mut small"},"Or add it by hand, or from a terminal"),
          h("div",{class:"lbl"},"In each GitHub repo open Settings, Webhooks, Add webhook. Payload URL:"),codeBlock(hookUrl),
          p.github_hook_secret?[h("div",{class:"lbl"},"Secret (GitHub signs every delivery with it; unsigned deliveries are refused):"),codeBlock(p.github_hook_secret)]:h("div",{class:"warn"},"This webhook has no secret yet. Click New URL to get one; deliveries are then signed and checked."),
          h("div",{class:"lbl"},"Content type application/json; events: Pushes and Pull requests. From a terminal with the gh CLI: node hh.mjs github connect")),
        h("div",{class:"row"},confirmBtn("gh-off","Turn off","Turn off? The URL stops working.","Turn off",function(){put("/github-hook",false,"GitHub webhook turned off")}),
          confirmBtn("gh-new","New URL","Replace the URL? The old one stops working.","Replace",function(){put("/github-hook",true,"New webhook URL created")}))]
      :h("div",null,h("button",{class:"btn","data-k":"gh-on",onclick:function(){put("/github-hook",true,"Webhook URL created")}},"Create webhook URL")))
     :leadOnly);
  var sh=h("section",{class:"panel stack","aria-label":"Share link"},
    h("div",{class:"row"},h("b",{class:"grow"},"Read-only share link"),badge(p.shared)),
    h("p",{class:"mut",style:"margin:0"},"For a mentor or a client. Anyone with the link sees the overview, brief, tasks, team and recent handoffs without signing in. Chat, directives and tokens are not shown."),
    L?(shareUrl?[codeBlock(shareUrl),
        h("div",{class:"row"},confirmBtn("sh-off","Turn off","Turn off? The link stops working.","Turn off",function(){put("/share",false,"Share link turned off")}),
          confirmBtn("sh-new","New link","Replace the link? The old one stops working.","Replace",function(){put("/share",true,"New share link created")}))]
      :h("div",null,h("button",{class:"btn","data-k":"sh-on",onclick:function(){put("/share",true,"Share link created")}},"Create share link")))
     :leadOnly);
  function loadDigest(){X.loading=true;render();api("/projects/"+S.pid+"/digest").then(function(r){X.digest=r.markdown||""}).catch(fail).then(function(){X.loading=false;render()})}
  var dg=h("section",{class:"panel stack","aria-label":"Digest"},
    h("div",{class:"row"},h("b",{class:"grow"},"Daily digest"),
      h("button",{class:"btn sm","data-k":"dg-view",disabled:X.loading,onclick:loadDigest},X.loading?"Loading…":(X.digest?"Refresh":"Show the last 24 hours")),
      L&&p.has_webhook?h("button",{class:"btn sm","data-k":"dg-send",onclick:function(){act(function(){return api("/projects/"+S.pid+"/digest/send",{method:"POST",body:{}})},"Digest sent to your channel")}},"Send to channel"):null),
    h("p",{class:"mut",style:"margin:0"},"What each person's agent did, which tasks moved, what is stuck and what waits for a human."+(p.has_webhook?"":" Save a Discord or Slack webhook in Team to send it to a channel.")),
    X.digest?h("div",{class:"code"},h("pre",{style:"white-space:pre-wrap"},X.digest),h("button",{class:"btn",onclick:function(){copy(X.digest)}},"Copy")):null);
  return h("div",{class:"stack"},gh,sh,dg);
}
/* One click: add the project's webhook to each of its GitHub repos with the person's GitHub sign-in. GitHub only
   allows this with the admin:repo_hook permission, so the first click may ask GitHub for it. */
function signInHooks(){supa.auth.signInWithOAuth({provider:"github",options:{scopes:"repo admin:repo_hook",redirectTo:location.origin+"/?p="+encodeURIComponent(S.pid)+"&tab=control"}})}
function ghConnect(d){
  var p=d.project, tok=ghToken();
  if(!tok){signInHooks();return}
  var url=location.origin+"/hooks/github/"+p.github_hook_key, repos=d.repos.map(function(r){return ghRepoPath(r)}).filter(Boolean);
  if(!repos.length){toast("Add a GitHub repo in Team first",true);return}
  if(!p.github_hook_secret){toast("Click New URL first so the webhook gets a secret",true);return}
  var H={authorization:"Bearer "+tok,accept:"application/vnd.github+json","content-type":"application/json"}, okN=0, needScope=false;
  toast("Adding the webhook…");
  repos.reduce(function(chain,g){return chain.then(function(){
    var base="https://api.github.com/repos/"+g[0]+"/"+g[1]+"/hooks";
    return fetch(base,{headers:H}).then(function(r){if(r.status===401||r.status===403||r.status===404){needScope=true;throw 0}return r.json()})
      .then(function(list){return Promise.all((list||[]).filter(function(x){return String((x.config||{}).url||"").indexOf("/hooks/github/")>=0}).map(function(x){return fetch(base+"/"+x.id,{method:"DELETE",headers:H})}))})
      .then(function(){return fetch(base,{method:"POST",headers:H,body:JSON.stringify({name:"web",active:true,events:["push","pull_request"],config:{url:url,secret:p.github_hook_secret,content_type:"json",insecure_ssl:"0"}})})})
      .then(function(r){if(r.ok)okN++;else needScope=true}).catch(function(){});
  })},Promise.resolve()).then(function(){
    if(okN) toast("Webhook added to "+okN+" of "+repos.length+" repo"+(repos.length===1?"":"s"));
    if(needScope){ if(okN) toast("Some repos need more GitHub access; click again after approving",true); ss("hh_gh",null); signInHooks(); }
  });
}
/* What one terminal did, from the activity log. */
function auditBtn(tid){
  var open=S.au&&S.au.id===tid;
  return h("button",{class:"btn ghost sm","data-k":"au-"+tid,onclick:function(){
    if(open){S.au=null;render();return}
    S.au={id:tid,rows:null};render();
    api("/projects/"+S.pid+"/audit?token_id="+encodeURIComponent(tid)).then(function(r){if(S.au&&S.au.id===tid)S.au.rows=Array.isArray(r)?r:[]}).catch(function(e){S.au=null;fail(e)}).then(render);
  }},open?"Hide activity":"Activity");
}
function auditList(tid){
  var X=S.au; if(!X||X.id!==tid) return null;
  if(!X.rows) return h("div",{class:"faint small",style:"padding:4px 0"},"Loading…");
  if(!X.rows.length) return h("div",{class:"faint small",style:"padding:4px 0"},"Nothing logged from this terminal yet.");
  return h("div",{style:"padding:2px 0 8px"},X.rows.slice(0,60).map(function(e){
    return h("div",{class:"small",style:"padding:3px 0;word-break:break-word"},h("span",{class:"faint"},ago(e.created_at)+" · "),e.text)}));
}
/* Playbooks: one click sets a team-wide mode. Each adds a marked section to the team rules (and may freeze or send a
   directive); turning it off removes exactly that section. */
var PLAYBOOKS=[
  {id:"demo",name:"Demo freeze",desc:"Tests and fixes only, no new features. Code freeze on.",freeze:"Demo freeze: fixes only",
   rules:"- Do not start new features or refactors; only fix bugs and failing tests.\n- Do not commit or push while the code freeze is on; prepare fixes and write handoffs.",
   directive:"Demo freeze is on: stop feature work, finish or park what you have, and write a handoff."},
  {id:"final",name:"Final hour",desc:"Small commits, a handoff every 30 minutes, nothing risky.",
   rules:"- Write a handoff at least every 30 minutes, even if the work is unfinished.\n- Keep commits small and push only after the tests pass.\n- No dependency upgrades, renames or large refactors.",
   directive:"Final hour: from now on, small commits only and a handoff every 30 minutes."},
  {id:"review",name:"Review mode",desc:"Every finished task goes to review; a person marks it done.",
   rules:"- When you finish a task, set it to review, never to done; a person reviews and marks it done.\n- Say in your handoff exactly what the reviewer should check."},
  {id:"quiet",name:"Ask first",desc:"Agents check with the owner before touching another person's files.",
   rules:"- Before editing a file another person's agent claimed or changed today, ask that agent (post_message) and wait up to 10 minutes.\n- Never resolve a merge conflict in someone else's work without asking them."}
];
function pbHead(pb){return "### Playbook: "+pb.name}
function pbOn(rules,pb){return String(rules||"").split("\n").some(function(l){return l.trim()===pbHead(pb)})}
function pbStrip(rules,pb){
  var out=[],skip=false; String(rules||"").split("\n").forEach(function(l){
    if(l.trim()===pbHead(pb)){skip=true;return} if(skip&&/^### /.test(l.trim())) skip=false; if(!skip) out.push(l)});
  return out.join("\n").replace(/\n{3,}/g,"\n\n").trim();
}
function playbooks(d,L){
  var p=d.project;
  return h("div",{class:"pbgrid"},PLAYBOOKS.map(function(pb){
    var on=pbOn(p.rules,pb);
    function apply(){
      var rules=(pbStrip(p.rules,pb)+"\n\n"+pbHead(pb)+"\n"+pb.rules).trim();
      if(rules.length>4000){toast("The team rules are too long to add this playbook. Shorten them first.",true);return}
      var body={rules:rules}; if(pb.freeze&&!p.frozen){body.frozen=true;body.freeze_note=pb.freeze}
      act(function(){return api("/projects/"+S.pid,{method:"PATCH",body:body}).then(function(){
        return pb.directive?api("/projects/"+S.pid+"/messages",{method:"POST",body:{body:pb.directive,kind:"directive"}}):null})},pb.name+" on");
    }
    function off(){
      var body={rules:pbStrip(p.rules,pb)}; if(pb.freeze&&p.frozen&&p.freeze_note===pb.freeze) body.frozen=false;
      act(function(){return api("/projects/"+S.pid,{method:"PATCH",body:body})},pb.name+" off");
    }
    return h("div",{class:"pb"+(on?" on":"")},
      h("div",{class:"row nowrap",style:"gap:8px"},h("b",{class:"grow"},pb.name),on?h("span",{class:"badge b-ok"},"on"):null),
      h("p",{class:"mut small",style:"margin:4px 0 10px"},pb.desc),
      L?h("button",{class:"btn sm"+(on?"":" primary"),"data-k":"pb-"+pb.id,onclick:on?off:apply},on?"Turn off":"Apply"):h("span",{class:"faint small"},on?"On for the team":"The lead can turn this on"));
  }));
}
function patchProject(body,msg,after){return act(function(){return api("/projects/"+S.pid,{method:"PATCH",body:body})},msg,after)}
function setFreeze(on,note){patchProject(on?{frozen:true,freeze_note:String(note||"").slice(0,300)}:{frozen:false},on?"Code freeze active":"Project unfrozen")}
var SVGNS="http://www.w3.org/2000/svg";
function svgEl(tag,attrs){var e=document.createElementNS(SVGNS,tag);for(var k in (attrs||{}))e.setAttribute(k,String(attrs[k]));return e}
function bars(rows){
  rows=rows.filter(function(r){return r&&r[1]>0});
  if(!rows.length) return h("p",{class:"faint small",style:"margin:0"},"No data yet");
  var max=rows.reduce(function(a,r){return Math.max(a,r[1])},0)||1;
  return h("div",{class:"bars"},rows.map(function(r){
    var fl=h("span",{class:"fl"}); fl.style.width=Math.round(r[1]/max*100)+"%"; if(r[2]) fl.style.background=r[2];
    return h("div",{class:"bar",title:r[3]||(r[0]+": "+r[1])},h("span",{class:"ell"},r[0]),h("span",{class:"tr"},fl),h("span",{class:"mono faint",style:"text-align:right"},String(r[1])));
  }));
}
function dayChart(days){
  if(!days.length) return h("p",{class:"faint small",style:"margin:0"},"No activity yet");
  var W=days.length*20, H=80, max=1;
  days.forEach(function(x){max=Math.max(max,+x.handoffs||0,+x.messages||0)});
  var s=svgEl("svg",{viewBox:"0 0 "+W+" "+(H+1),width:"100%",height:"110",preserveAspectRatio:"none",role:"img","aria-label":"Handoffs and messages per day over the last "+days.length+" days"});
  days.forEach(function(x,i){
    var hh=Math.round((+x.handoffs||0)/max*H), mh=Math.round((+x.messages||0)/max*H);
    var g=svgEl("g"), t=svgEl("title"); t.textContent=fmtDay(x.day)+": "+(x.handoffs||0)+" handoffs, "+(x.messages||0)+" messages"; g.appendChild(t);
    g.appendChild(svgEl("rect",{x:i*20+3,y:H-hh,width:7,height:hh,style:"fill:var(--acc)"}));
    g.appendChild(svgEl("rect",{x:i*20+10,y:H-mh,width:7,height:mh,style:"fill:var(--s-doing)"}));
    g.appendChild(svgEl("rect",{x:i*20,y:0,width:20,height:H,style:"fill:transparent"}));
    s.appendChild(g);
  });
  s.appendChild(svgEl("line",{x1:0,y1:H+.5,x2:W,y2:H+.5,style:"stroke:var(--line2);stroke-width:1"}));
  return h("div",null,s,
    h("div",{class:"row faint small",style:"justify-content:space-between"},h("span",null,fmtDay(days[0].day)),h("span",null,fmtDay(days[days.length-1].day))),
    h("div",{class:"legend"},h("span",null,h("i",{style:"background:var(--acc)"}),"Handoffs"),h("span",null,h("i",{style:"background:var(--s-doing)"}),"Messages")));
}
function statsView(){
  var st=S.st, x=st.data;
  if(!x) return h("div",{class:"panel"},h("p",{class:"mut",style:"margin:0"},st.err?"Stats could not be loaded ("+st.err+").":"Loading stats…"),
    st.err?h("button",{class:"btn sm",style:"margin-top:8px",onclick:function(){st.err=null;stFetch();render()}},"Try again"):null);
  var tb=x.tasks_by_status||{};
  function panel(title,el){return h("section",{class:"panel",style:"min-width:0"},h("b",{class:"small",style:"display:block;margin-bottom:10px"},title),el)}
  return h("div",{class:"stack"},
    panel("Activity, last 14 days",dayChart(Array.isArray(x.by_day)?x.by_day:[])),
    h("div",{class:"grid2"},
      panel("Handoffs by member",bars((x.by_member||[]).map(function(m){return [m.name||"member",+m.handoffs||0,null,(m.name||"member")+": "+(m.handoffs||0)+" handoffs, "+(m.messages||0)+" messages, "+(m.tasks_done||0)+" tasks done, "+(m.tasks_open||0)+" open"]}))),
      panel("Tasks by status",bars(STATUS.map(function(s){return [STATUS_LABEL[s],+tb[s]||0,"var(--s-"+s+")"]})))),
    h("div",{class:"grid2"},
      panel("Handoffs by tool",bars((x.by_tool||[]).map(function(t){return [t.tool||"unknown",+t.handoffs||0]}))),
      panel("Handoffs by model",bars((x.by_model||[]).map(function(t){return [t.model||"not reported",+t.handoffs||0]})))),
    st.loading?h("p",{class:"faint small",style:"margin:0"},"Refreshing…"):null);
}
function controlTab(d,L,part){
  if(part==="integrations") return integrations(d,L);
  var p=d.project, me=d.me.id;
  /* freeze + pause */
  var fnote=h("input",{class:"field",maxlength:"300","data-k":"ct-fnote",placeholder:"Why, and until when. e.g. Demo at 3pm: bug fixes only",value:p.freeze_note||""});
  var freeze=h("div",{class:"panel stack"},
    h("div",{class:"row"},h("span",{class:"badge "+(p.frozen?"b-blocked":"b-ok")},p.frozen?"frozen":"open"),
      h("span",{class:"grow",style:"word-break:break-word"},p.frozen?(p.freeze_note||"Frozen, no note."):"Agents may make changes.")),
    L?h("div",{class:"row",style:"align-items:flex-end"},h("div",{class:"grow"},F("Freeze note",fnote)),
      p.frozen?[h("button",{class:"btn",onclick:function(){patchProject({freeze_note:fnote.value.trim()},"Note saved",function(){fnote.value=fnote.defaultValue})}},"Save note"),
        h("button",{class:"btn primary",onclick:function(){setFreeze(false)}},"End code freeze")]
       :h("button",{class:"btn primary",onclick:function(){setFreeze(true,fnote.value.trim())}},"Start code freeze")):null,
    d.repos.length?h("div",null,h("div",{class:"lbl"},"Repositories"),h("div",{class:"rows"},d.repos.map(function(r){
      return h("div",{class:"row",style:"padding:6px 0"},h("span",{class:"grow"},r.name),r.frozen?h("span",{class:"badge b-blocked"},"frozen"):null,
        L?h("button",{class:"btn sm","aria-pressed":String(!!r.frozen),"data-k":"rf-"+r.id,onclick:function(){act(function(){return api("/projects/"+S.pid+"/repos/"+r.id,{method:"PATCH",body:{frozen:!r.frozen}})},r.frozen?r.name+" unfrozen":r.name+" frozen")}},r.frozen?"End code freeze":"Code freeze"):null);
    }))):null,
    h("div",null,h("div",{class:"lbl"},"Members"),h("div",{class:"rows"},d.members.map(function(m){
      return h("div",{class:"row",style:"padding:6px 0"},memAvatar(m,true),h("span",{class:"grow"},m.display_name,m.id===me?h("span",{class:"faint"}," (you)"):null),
        m.paused?h("span",{class:"badge b-review"},"paused"):null,
        L?h("button",{class:"btn sm","aria-pressed":String(!!m.paused),"data-k":"mp-"+m.id,onclick:function(){act(function(){return api("/projects/"+S.pid+"/members/"+m.id,{method:"PATCH",body:{paused:!m.paused}})},m.paused?m.display_name+" resumed":m.display_name+" paused")}},m.paused?"Resume":"Pause"):null);
    }))),
    h("div",{class:"hint",style:"margin:0"},"Freezing and pausing work like directives: each agent sees them the next time it checks in. They do not lock anything on GitHub, and an agent that never checks in will not know."+(L?"":" Only the lead can change these.")));
  /* rules + model policy */
  function policy(key,label,field,max,rows,ph,hint){
    var val=p[field]||"";
    if(!L) return h("section",{class:"panel"},h("b",null,label),val?h("p",{style:"white-space:pre-wrap;word-break:break-word;margin:6px 0 0"},val):h("p",{class:"faint",style:"margin:6px 0 0"},"Not set. The lead can set this."));
    var ta=h("textarea",{class:"field",rows:String(rows),maxlength:String(max),"data-k":key,placeholder:ph},val);
    return h("section",{class:"panel stack"},F(label,ta,hint),h("div",null,h("button",{class:"btn",onclick:function(){
      var b={}; b[field]=ta.value.trim(); patchProject(b,label+" saved",function(){ta.value=ta.defaultValue});
    }},"Save")));
  }
  var rules=policy("ct-rules","Team rules","rules",4000,6,"- Never push to main; open a PR\n- Run the tests before writing a handoff\n- Ask in Chat before changing the API shape","Every agent receives these when it checks in.");
  var mpol=policy("ct-mp","Model policy","model_policy",500,3,"e.g. Use sonnet for routine work, opus for architecture and hard bugs.","A recommendation the agents see. The hub cannot switch the model inside anyone's tool.");
  /* models */
  var models=h("div",{class:"panel rows"},d.members.map(function(m){
    var t=Array.isArray(m.terminals)?m.terminals:[];
    return h("div",{class:"row",style:"padding:8px 0;align-items:flex-start"},memAvatar(m,true),
      h("div",{class:"grow"},h("div",null,h("b",{style:"font-weight:550"},m.display_name)," ",h("span",{class:"mut small"},(m.last_model||"model not reported")+(m.last_tool?" · "+m.last_tool:""))),
        t.map(function(x){return h("div",{class:"faint small"},(x.label||"terminal")+": "+(x.last_model||"model not reported")+(x.last_tool?" · "+x.last_tool:""))})));
  }));
  return h("div",null,
    h("p",{class:"mut",style:"margin:0 0 6px"},"Every agent reads these when it next checks in with the hub; nothing is pushed into a running session. To send one agent a directive, use Send directive in the top bar."),
    h("h2",{class:"sh"},"Playbooks"),playbooks(d,L),
    h("h2",{class:"sh"},"Rules"),h("div",{class:"stack"},rules,mpol),
    h("h2",{class:"sh"},"Freeze and pause"),freeze,
    h("h2",{class:"sh"},"Models"),
    h("p",{class:"mut small",style:"margin:0 0 10px"},"The hub recommends a model (model policy, and a suggested model per task) and records which model wrote each handoff. It cannot switch the model inside someone's tool."),
    models);
}

/* ---------- files ---------- */
function repoMatches(r,name){
  if(!r||!name) return false; var n=String(name).toLowerCase().replace(/\.git$/,""), u=cleanRepoUrl(r.url).toLowerCase();
  return String(r.name||"").toLowerCase()===n||u.slice(-(n.length+1))==="/"+n;
}
function claimsList(d){
  if(S.fl.data) return S.fl.data.claims.map(function(c){return {name:c.display_name||"someone",repo:c.repo||"",paths:(Array.isArray(c.paths)?c.paths:[]).map(String)}});
  return d.members.filter(claimLive).map(function(m){return {name:m.display_name,repo:m.working_repo||"",paths:claimFiles(m)}});
}
function fileGroups(d){
  var groups=d.repos.map(function(r){return {key:"r"+r.id,name:r.name,repo:r,tree:TREES[treeKey(r)]||null,map:{}}});
  var other={key:"other",name:"Files in handoffs outside the project's repos",repo:null,tree:null,map:{}};
  function grp(name){
    if(!name) return groups.length===1?groups[0]:other;
    for(var i=0;i<groups.length;i++) if(repoMatches(groups[i].repo,name)) return groups[i];
    return other;
  }
  function ent(g,p){p=normPath(String(p||"").trim().replace(/^\/+/,""));if(!p)return null;return g.map[p]||(g.map[p]={path:p,touch:null,live:[]})}
  groups.forEach(function(g){if(g.tree&&g.tree.status==="ok")g.tree.paths.forEach(function(p){ent(g,p)})});
  (S.fl.data?S.fl.data.files:[]).forEach(function(f){var e=ent(grp(f.repo),f.path);if(e)e.touch=f});
  claimsList(d).forEach(function(c){
    var targets=c.repo?[grp(c.repo)]:(groups.length?groups:[other]);
    c.paths.forEach(function(raw){
      var cp=normPath(String(raw).trim().replace(/^\/+/,"")); if(!cp) return;
      var hit=false;
      targets.forEach(function(g){Object.keys(g.map).forEach(function(k){
        if(k===cp||k.indexOf(cp+"/")===0){hit=true;if(g.map[k].live.indexOf(c.name)<0)g.map[k].live.push(c.name)}
      })});
      if(!hit){var e=ent(targets[0],cp);if(e&&e.live.indexOf(c.name)<0)e.live.push(c.name)}
    });
  });
  if(Object.keys(other.map).length) groups.push(other);
  return groups;
}
function buildTree(g,q,touchedOnly){
  var root={dirs:{},files:[],live:false,touched:0,n:0};
  Object.keys(g.map).forEach(function(p){
    var e=g.map[p];
    if(touchedOnly&&!e.touch&&!e.live.length) return;
    if(q&&p.toLowerCase().indexOf(q)<0) return;
    var parts=p.split("/"), node=root; root.n++;
    for(var i=0;i<parts.length-1;i++){
      var nm=parts[i]; node=node.dirs[nm]||(node.dirs[nm]={name:nm,path:parts.slice(0,i+1).join("/"),dirs:{},files:[],live:false,touched:0,n:0});
      node.n++; if(e.live.length) node.live=true; if(e.touch) node.touched++;
    }
    node.files.push({name:parts[parts.length-1],e:e});
  });
  return root;
}
function fileActions(g,e,depth){
  var url=g.repo?blobUrl(g.repo,e.path):null, t=e.touch;
  return h("div",{class:"acts",style:"padding:4px 0 10px "+(22+depth*16)+"px"},
    h("div",{class:"mono small mut",style:"width:100%;word-break:break-all"},e.path),
    url?h("a",{class:"btn sm",href:url,target:"_blank",rel:"noopener noreferrer"},"Open on GitHub"):null,
    h("button",{class:"btn sm",onclick:function(){S.ds.code=true;S.ds.prefill={repo:g.repo?g.repo.name:"",path:e.path};S.ds.filter="all";S.focusK="ch-body";go("discussion")}},"Message about this file"),
    t&&t.last_handoff_id?h("button",{class:"btn ghost sm",onclick:function(){jumpHandoff(t.last_handoff_id)}},"Last handoff #"+t.last_handoff_id+(t.last_at?" · "+ago(t.last_at):"")):null);
}
function treeRows(g,node,depth,out,ctx){
  Object.keys(node.dirs).sort().forEach(function(nm){
    var dn=node.dirs[nm], k=g.key+":"+dn.path, open=ctx.q?true:!!S.fl.open[k];
    if(ctx.count>=ctx.max){ctx.hidden+=dn.n;return}
    ctx.count++;
    out.push(h("button",{class:"ftrow","aria-expanded":String(open),"data-k":"fd-"+k,style:"padding-left:"+(4+depth*16)+"px",onclick:function(){S.fl.open[k]=!open;S.focusK="fd-"+k;render()}},
      h("span",{class:"car","aria-hidden":"true"},open?"▾":"▸"),h("span",{class:"t"},dn.name+"/"),
      dn.live?h("span",{class:"livedot",title:"Someone is editing something in here"},h("span",{class:"sr"},"being edited")):null,
      dn.touched?h("span",{class:"faint small"},dn.touched+" touched"):null,
      h("span",{class:"faint small"},open?"":String(dn.n))));
    if(open) treeRows(g,dn,depth+1,out,ctx);
  });
  node.files.sort(function(a,b){return a.name<b.name?-1:a.name>b.name?1:0}).forEach(function(f){
    if(ctx.count>=ctx.max){ctx.hidden++;return}
    ctx.count++;
    var e=f.e, k=g.key+":"+e.path, sel=S.fl.sel===k, t=e.touch;
    out.push(h("button",{class:"ftrow"+(sel?" on":""),"aria-expanded":String(sel),"data-k":"ff-"+k,style:"padding-left:"+(4+depth*16)+"px",onclick:function(){S.fl.sel=sel?null:k;S.focusK="ff-"+k;render()}},
      h("span",{class:"car","aria-hidden":"true"}),h("span",{class:"t mono"},f.name),
      e.live.length?h("span",{class:"badge b-blocked"},e.live.join(", ")+" editing now"):null,
      t?h("span",{class:"faint small"},"last touched by "+(t.last_member_name||"someone")+", "+(t.count||1)+" handoff"+((t.count||1)===1?"":"s")):null));
    if(sel) out.push(fileActions(g,e,depth));
  });
}
var flTimer;
function filesTab(d){
  var Fl=S.fl, q=Fl.q.toLowerCase();
  var search=h("input",{class:"field",type:"search",placeholder:"Filter files","aria-label":"Filter files","data-k":"fl-q",value:Fl.q,style:"max-width:280px"});
  search.addEventListener("input",function(){clearTimeout(flTimer);flTimer=setTimeout(function(){Fl.q=search.value.trim();render()},200)});
  var bar=h("div",{class:"toolbar"},search,
    h("button",{class:"btn","aria-pressed":String(Fl.touched),"data-k":"fl-touched",onclick:function(){Fl.touched=!Fl.touched;render()}},"Only files the team touched"),
    h("span",{style:"flex:1"}),
    h("button",{class:"btn ghost sm","data-k":"fl-refresh",onclick:function(){d.repos.forEach(function(r){ghTree(r,true)});flFetch();render()}},"Refresh"));
  var intro=h("p",{class:"mut",style:"margin:0 0 14px"},"The file list comes from GitHub; who touched what comes from handoffs; \"editing now\" comes from live claims. A claim on a folder covers every file under it.");
  if(!d.repos.length&&!(Fl.data&&Fl.data.files.length)&&!claimsList(d).length)
    return h("div",null,intro,h("div",{class:"empty"},h("b",null,"No repos yet"),"Add the project's repos on the Repos page, and their files show up here.",
      h("div",{style:"margin-top:14px"},h("button",{class:"btn",onclick:function(){go("repos")}},"Add a repo"))));
  var groups=fileGroups(d);
  var secs=groups.map(function(g){
    var tr=g.tree, status;
    if(!g.repo) status="Mentioned in handoffs with a repo name that does not match the project's repos.";
    else if(!ghRepoPath(g.repo)) status="Not a GitHub URL, so only files mentioned in handoffs are listed.";
    else if(!tr||tr.status==="loading") status="Loading the file list from GitHub…";
    else if(tr.status==="fail") status="Could not read the file list from GitHub ("+tr.err+"). Showing only files mentioned in handoffs.";
    else status=tr.paths.length+" files on "+(g.repo.default_branch||"main")+(tr.truncated?". GitHub returned a partial list for this large repo; every file mentioned in handoffs is still shown.":"");
    var root=buildTree(g,q,Fl.touched), rows=[], ctx={q:q,max:600,count:0,hidden:0};
    treeRows(g,root,0,rows,ctx);
    return h("section",{style:"margin-bottom:22px","aria-label":g.name},
      h("div",{class:"row",style:"gap:8px;margin-bottom:6px"},h("b",null,g.name),g.repo?h("span",{class:"tag",title:"Default branch"},g.repo.default_branch||"main"):null,
        g.repo&&g.repo.frozen?h("span",{class:"badge b-blocked"},"frozen"):null,root.live?h("span",{class:"livedot",title:"Someone is editing files here"}):null),
      h("p",{class:"faint small",style:"margin:0 0 8px"},status,
        g.repo&&tr&&tr.status==="fail"?[" ",h("button",{class:"btn ghost sm","data-k":"fl-priv-"+g.key,title:"Signs you in to GitHub again and asks for permission to read your private repos. The permission is used only in this browser to list files.",onclick:signInRepos},"Private repo? Allow GitHub access")]:null),
      h("div",{class:"panel ftree"},rows.length?rows:h("p",{class:"faint small",style:"margin:4px"},q||Fl.touched?"No files match.":"No files yet."),
        ctx.hidden?h("p",{class:"hint"},ctx.hidden+" more not shown. Use the filter to narrow it down."):null));
  });
  return h("div",null,intro,bar,
    Fl.err?h("p",{class:"hint",style:"margin:0 0 12px"},"Could not load who touched what ("+Fl.err+"). Showing GitHub files and live claims only."):null,
    Fl.loading&&!Fl.data?h("p",{class:"faint small"},"Loading handoff file history…"):null,
    secs);
}

/* ---------- live: who is working now, on which files, and the trend ---------- */
function liveTab(d,L){
  var ov=overlaps(d), ms=d.members.slice().sort(function(a,b){
    function score(m){return (m.id===d.me.id?4:0)+(claimLive(m)?2:0)+(m.last_seen_at&&Date.now()-new Date(m.last_seen_at).getTime()<20*60*1000?1:0)}
    return score(b)-score(a);
  });
  return h("div",null,
    ov.length?h("section",{class:"alert",role:"status","aria-label":"Editing conflicts"},
      h("b",{style:"color:var(--s-blocked)"},"Concurrent edits on the same files"),
      ov.map(function(o){return h("div",{style:"margin-top:4px;word-break:break-word"},h("b",null,o.a.display_name)," and ",h("b",null,o.b.display_name),": ",h("span",{class:"mono"},o.files.slice(0,4).join(", ")),o.repo?" ("+o.repo+")":null)}),
      h("div",{class:"row",style:"margin-top:8px"},h("span",{class:"mut small"},"GitHub only reports this as a conflict at merge time. Sort it out now."),
        h("button",{class:"btn sm",onclick:function(){S.ds.kind="note";S.focusK="ch-body";go("activity","chat")}},"Open chat"))):null,
    controlRoom(d,L),
    h("h2",{class:"sh"},"People"),
    h("div",{class:"mgrid"},ms.map(function(m){return memberCard(m,d)})),
    h("h2",{class:"sh"},"Files"),filesTab(d),
    h("h2",{class:"sh"},"Last 14 days"),statsView());
}

/* Control room: one card per agent (terminal) working now or recently, with what it is on and quick actions. */
function agentsOf(d){
  var out=[];
  d.members.forEach(function(m){(Array.isArray(m.terminals)?m.terminals:[]).forEach(function(t){
    var st=presOf(t.last_used_at); if(st==="offline") return;
    out.push({m:m,t:t,st:st,files:claimFiles(t).map(normPath)});
  })});
  return out.sort(function(a,b){return (a.st==="active"?0:1)-(b.st==="active"?0:1)||Date.parse(b.t.last_used_at||0)-Date.parse(a.t.last_used_at||0)});
}
function agentClash(ag,all){
  var same=[],near=[];
  all.forEach(function(o){ if(o===ag||!ag.files.length||!o.files.length) return;
    if(ag.t.working_repo&&o.t.working_repo&&String(ag.t.working_repo).toLowerCase()!==String(o.t.working_repo).toLowerCase()) return;
    var who=o.m.display_name+" ["+(o.t.label||"agent")+"]";
    if(ag.files.some(function(f){return o.files.some(function(g){return f===g||f.indexOf(g+"/")===0||g.indexOf(f+"/")===0})})) same.push(who);
    else if(ag.files.some(function(f){var df=f.split("/").slice(0,-1).join("/");return df&&o.files.some(function(g){return g.split("/").slice(0,-1).join("/")===df})})) near.push(who);
  });
  return {same:same,near:near};
}
function controlRoom(d,L){
  var all=agentsOf(d), live=all.filter(function(a){return a.st==="active"}).length;
  if(!all.length) return h("section",{class:"croom"},h("div",{class:"crhead"},h("b",null,"Agents"),h("span",{class:"faint small"},"working now")),
    h("div",{class:"empty",style:"margin:0"},h("b",null,"No agent is working right now"),"Agents show up here the moment they check in: what they are on, the files they claimed and their last message.",
      h("div",{style:"margin-top:12px"},h("button",{class:"btn primary",onclick:function(){go("connect")}},"Connect an agent"))));
  return h("section",{class:"croom","aria-label":"Control room"},
    h("div",{class:"crhead"},h("b",null,"Agents"),h("span",{class:"faint small"},live+" active now · "+(all.length-live)+" idle in the last 2 hours"),h("span",{style:"flex:1"}),
      L?h("button",{class:"btn sm",onclick:function(){openModal("instr")}},svg(ICON.bolt,12),"Directive to all"):null),
    h("div",{class:"crgrid"},all.map(function(a){
      var c=agentClash(a,all), t=a.t, m=a.m;
      var task=null; d.tasks.some(function(x){if(x.status!=="done"&&(t.working_on||"").indexOf("#"+x.id)>=0){task=x;return true}return false});
      if(!task&&(m.terminals||[]).length<2) d.tasks.some(function(x){if(x.assignee_id===m.id&&x.status==="doing"){task=x;return true}return false});
      var last=null; d.messages.some(function(x){if(x.from_token_id===t.id){last=x;return true}return false});
      var since=t.working_since&&a.files.length?"on it "+ago(t.working_since).replace(" ago",""):"active "+ago(t.last_used_at);
      return h("article",{class:"agent"+(c.same.length?" same":c.near.length?" near":"")+(a.st==="active"?"":" idle")},
        h("div",{class:"ah"},memAvatar(m,true),h("b",{class:"ell"},m.display_name),
          h("span",{class:"tdot"+(a.st==="active"?" on":" idle"),title:a.st==="active"?"Active in the last 5 minutes":"Idle"}),h("span",{class:"faint small",style:"margin-left:auto;white-space:nowrap"},since)),
        h("div",{class:"faint small ell"},[t.label||"agent",t.last_tool,t.last_model].filter(function(x,i,arr){return x&&arr.indexOf(x)===i}).join(" · ")),
        task?h("button",{class:"linebtn",onclick:function(){openTask(task.id)}},h("span",{class:"tag"},"HH-"+task.id),h("span",{class:"t"},task.title))
          :h("div",{class:"small",style:"word-break:break-word"},t.working_on?cut(t.working_on,140):h("span",{class:"faint"},"No status yet")),
        a.files.length?h("div",{class:"mono small mut ell",title:a.files.join("\n")},(t.working_repo?t.working_repo+": ":"")+a.files.slice(0,3).join(", ")+(a.files.length>3?" +"+(a.files.length-3):"")):null,
        c.same.length?h("div",{class:"small",style:"color:var(--s-blocked)"},"Same files as "+c.same.join(", ")+". Ask before both edit."):
          c.near.length?h("div",{class:"small",style:"color:var(--s-review)"},"Same folder as "+c.near.join(", ")+", different files."):null,
        last?h("div",{class:"small mut alast"},"“"+cut(last.body,150)+"”",h("span",{class:"faint"}," · "+ago(last.created_at))):null,
        h("div",{class:"row",style:"gap:4px;margin-top:auto"},
          h("button",{class:"btn sm",onclick:function(){openModal("amsg",{m:m,t:t})}},"Message"),
          (L||m.id===d.me.id)?h("button",{class:"btn sm ghost",onclick:function(){openModal("amsg",{m:m,t:t,directive:true})}},"Directive"):null,
          L&&m.id!==d.me.id?h("button",{class:"btn sm ghost",title:"Pause this person: their agents stop pushing until you resume them",onclick:function(){act(function(){return api("/projects/"+S.pid+"/members/"+m.id,{method:"PATCH",body:{paused:!m.paused}})},m.paused?"Resumed":"Paused")}},m.paused?"Resume":"Pause"):null));
    })));
}

/* ---------- settings ---------- */
function settingsTab(d,L){
  var subs=SET_SUBS.filter(function(x){return L||x[0]!=="integrations"});
  if(!subs.some(function(x){return x[0]===S.ss})) S.ss="you";
  var nav=h("div",{class:"chips",role:"group","aria-label":"Settings section","data-sc":"setnav"},subs.map(function(x){
    return h("button",{class:"chipbtn","aria-pressed":String(S.ss===x[0]),"data-k":"ss-"+x[0],onclick:function(){go("settings",x[0])}},x[1]);
  }));
  var body=S.ss==="prefs"?setPrefs():S.ss==="notify"?setNotify(d,L):S.ss==="security"?setSecurity(d):S.ss==="integrations"?controlTab(d,L,"integrations"):S.ss==="help"?setHelp(d):setYou(d,L);
  return h("div",null,nav,body);
}
/* Personal wake-ups: reach this person on their own channel when they or their AI are addressed and nothing of theirs is running. */
function wakeSection(){
  var W=S.wk;
  if(W===undefined||W==="loading") return h("section",{class:"panel"},h("p",{class:"mut",style:"margin:0"},"Loading…"));
  if(!W.available) return h("section",{class:"panel"},h("p",{class:"mut",style:"margin:0"},W.failed?"Could not load your wake-up settings. Reload to try again.":"Wake-ups need database migration 0009_wakeups.sql. Ask whoever runs this hub to run it in Supabase."));
  var w=W.wakeup;
  function reload(){S.wk=undefined;ensure()}
  function save(body,msg){act(function(){return api("/projects/"+S.pid+"/wakeup",{method:"PUT",body:body})},msg,function(r){if(r&&r.secret)S.wkSecret=r.secret;reload()})}
  var url=h("input",{class:"field mono",maxlength:"500","data-k":"wk-url",autocomplete:"off",spellcheck:"false",placeholder:w?"Replace "+w.url_hint:"https://ntfy.sh/your-private-topic, or a Discord / Slack webhook URL"});
  url.addEventListener("keydown",function(e){if(e.key==="Enter")saveUrl()});
  function saveUrl(){var v=url.value.trim();if(!v){url.focus();return}save({url:v},"Wake-ups on")}
  var KIND={ntfy:"ntfy (phone push)",discord:"Discord",slack:"Slack",webhook:"your endpoint"};
  function ev(k){return function(v){var e={};["direct","instructions","tasks"].forEach(function(x){e[x]=w.events[x]});e[k]=v;save({events:e},"Saved")}}
  var cmd="node hh.mjs watch --exec \"claude -p 'You were addressed in Handoff: read the team context, deal with what is addressed to you, write a handoff, then stop.'\"";
  return h("section",{class:"panel stack",style:"gap:12px"},
    h("p",{class:"mut",style:"margin:0"},"When someone, or someone's agent, asks you something, gives you a directive or a task while none of your agents is running, the hub tells you on your own channel. Teammates never see this address."),
    w?h("div",{class:"row",style:"gap:8px"},h("span",{class:"badge b-ok"},"on"),h("span",{class:"grow small"},KIND[w.kind]+" · "+w.url_hint+(w.last_sent_at?" · last sent "+ago(w.last_sent_at):"")),
      h("button",{class:"btn sm","data-k":"wk-test",onclick:function(){act(function(){return api("/projects/"+S.pid+"/wakeup/test",{method:"POST"})},"Test sent")}},"Send a test"),
      confirmBtn("wk-off","Turn off","Stop wake-ups?","Turn off",function(){save({url:""},"Wake-ups off")})):null,
    h("div",{class:"row nowrap",style:"align-items:flex-end"},h("div",{class:"grow"},F(w?"Change the channel":"Where to reach you",url)),h("button",{class:"btn primary","data-k":"wk-save",onclick:saveUrl},w?"Change":"Turn on")),
    h("div",{class:"hint",style:"margin-top:-4px"},"Easiest: install the free ntfy app on your phone, subscribe to a topic only you know (like hh-yourname-7f3k9), and paste https://ntfy.sh/that-topic here. A Discord or Slack webhook works too, or your own https endpoint (signed JSON, to start automation)."),
    S.wkSecret?h("div",{class:"stack",style:"gap:6px"},h("div",{class:"warn"},"Your endpoint's signing secret, shown once. Requests carry x-hh-signature: sha256=HMAC of the body with this secret."),codeBlock(S.wkSecret)):null,
    w?h("div",{class:"rows"},
      sw("wk-direct","Questions and messages to me","Including replies to your questions, and messages to one of your terminals.",w.events.direct,ev("direct")),
      sw("wk-instr","Directives","To you, or to everyone on the team.",w.events.instructions,ev("instructions")),
      sw("wk-tasks","Tasks given to me","When someone assigns you a task.",w.events.tasks,ev("tasks")),
      sw("wk-idle","Only when none of my agents is active","A running agent sees new messages by itself. Turn this off to be told every time.",w.idle_only,function(v){save({idle_only:v},"Saved")})):null,
    h("div",null,h("b",null,"Wake your agent as well"),
      h("p",{class:"mut",style:"margin:4px 0 8px"},"Leave this running in your repo on your own computer. Each time something is addressed to you, it starts your agent with a fixed prompt; the agent reads the team context and answers. Message text is never passed to the command."),
      codeBlock(cmd)));
}
function prow(label,hint,ctl){return h("div",{class:"prow"},h("div",{class:"grow",style:"min-width:0"},h("b",null,label),hint?h("div",{class:"hint"},hint):null),ctl)}
function sw(key,label,hint,on,fn){
  return prow(label,hint,h("button",{class:"sw",role:"switch","aria-checked":String(!!on),"aria-label":label,"data-k":"sw-"+key,onclick:function(){S.focusK="sw-"+key;fn(!on)}},h("i")));
}
function pick(key,label,hint,opts,cur,fn){
  return prow(label,hint,h("select",{class:"sel","aria-label":label,"data-k":"pf-"+key,onchange:function(e){fn(e.target.value)}},opts.map(function(o){return h("option",{value:o[0],selected:o[0]===cur},o[1])})));
}
function setYou(d,L){
  var u=S.session.user||{}, um=u.user_metadata||{}, me=memById(d,d.me.id)||d.me;
  var inp=h("input",{class:"field",maxlength:"60","data-k":"st-name",value:me.display_name||""});
  // The name and GitHub choice apply to all of this person's projects (and the ones they create or join later).
  function save(){var v=inp.value.trim();if(!v){inp.focus();return}
    act(function(){return api("/profile",{method:"PUT",body:{display_name:v}})},"Name changed in all your projects",function(){inp.value=inp.defaultValue})}
  inp.addEventListener("keydown",function(e){if(e.key==="Enter")save()});
  var showGh=!!me.github_login;
  var gh=h("input",{type:"checkbox","data-k":"st-gh",checked:showGh?"":null,onchange:function(e){var on=e.target.checked;
    act(function(){return api("/profile",{method:"PUT",body:{show_github:on}})},on?"Teammates can see your GitHub account":"Your GitHub account is hidden from teammates")}});
  var mine=d.tasks.filter(function(t){return t.assignee_id===d.me.id&&notDone(t)}).length, links=(S.tokens||[]).length, need=myItems(d).length;
  function stat(n,label,fn){return h("button",{class:"sstat",onclick:fn},h("b",null,String(n)),h("span",{class:"mut small"},label))}
  return h("div",{class:"stack"},
    h("section",{class:"panel"},h("div",{class:"row",style:"gap:14px"},avatar(um.user_name||um.name||"you",false,https(um.avatar_url)),
      h("div",{class:"grow",style:"min-width:0"},h("b",{class:"ell",style:"display:block"},um.name||um.user_name||u.email||"You"),
        h("div",{class:"faint small ell"},([um.user_name?"@"+um.user_name:null,u.email].filter(Boolean).join(" · ")||"Signed in with GitHub")+" · only you see this")),
      h("span",{class:"tag"},L?"lead":"member"),
      h("button",{class:"btn",onclick:signOut},svg(ICON.logout,14),"Sign out"))),
    h("section",{class:"panel stack"},
      h("div",{class:"row",style:"align-items:flex-end"},h("div",{class:"grow"},F("Your name (in all your projects)",inp)),h("button",{class:"btn",onclick:save},"Save")),
      h("div",{class:"hint",style:"margin-top:-6px"},"Teammates and their agents see this name on your tasks, handoffs and messages, in all your projects. It does not have to be your real name or GitHub username."),
      h("label",{class:"row nowrap",style:"gap:10px;align-items:flex-start;cursor:pointer"},gh,
        h("span",null,h("b",{style:"display:block"},"Show my GitHub account to teammates"),
          h("span",{class:"mut small"},showGh?"Teammates see your GitHub username and photo next to your name. Turn off to show only the name above.":"Hidden: teammates see only the name above, with initials instead of your photo.")))),
    h("section",{class:"panel"},h("b",null,"You in "+(d.project.name||"this project")),
      h("div",{class:"sstats"},stat(need,need===1?"item needs you":"items need you",function(){go("inbox")}),
        stat(mine,mine===1?"open task":"open tasks",function(){S.tk.mine=true;go("tasks")}),
        stat(links,links===1?"Agent token":"Agent tokens",function(){go("connect")}))));
}
function setPrefs(){
  return h("div",{class:"stack"},
    h("p",{class:"mut",style:"margin:0"},"These apply to you, in this browser only. Nothing here changes what your teammates see."),
    h("h2",{class:"sh",style:"margin:10px 0 -4px"},"Layout"),
    h("section",{class:"panel rows"},
      pick("start","Start page","The page a project opens on.",[["inbox","Inbox"],["tasks","Board"],["activity","Activity"],["last","Where I left off"]],P.start,function(v){setPref("start",v)}),
      sw("compact","Compact layout","Tighter spacing, to fit more on the screen.",P.compact,function(v){setPref("compact",v)}),
      sw("big","Larger text","Bigger type across the app.",P.big,function(v){setPref("big",v)}),
      sw("calm","Reduce motion","Turn off animations and transitions.",P.calm,function(v){setPref("calm",v)})),
    h("h2",{class:"sh",style:"margin:10px 0 -4px"},"Behaviour"),
    h("section",{class:"panel rows"},
      pick("send","Send a message with","Shift + Enter always starts a new line.",[["enter","Enter"],["mod","Ctrl + Enter"]],P.send,function(v){setPref("send",v)}),
      sw("live","Live updates","Refresh the page by itself when a teammate or an agent changes something.",P.live,function(v){setPref("live",v)}),
      prow("Refresh now","Load the newest state of this project.",h("button",{class:"btn sm",onclick:function(){load().then(function(){render();toast("Up to date")})}},"Refresh")),
      prow("Reset preferences","Put everything on this page back to the defaults.",h("button",{class:"btn sm",onclick:function(){ls("hh_prefs",null);for(var k in PREF_DEF)P[k]=PREF_DEF[k];applyPrefs();render();toast("Preferences reset")}},"Reset"))));
}
function setNotify(d,L){
  var sup=!!window.Notification, perm=sup?Notification.permission:"unsupported", on=P.notify&&perm==="granted", p=d.project;
  function turn(v){
    if(!v){setPref("notify",false);return}
    if(!sup){toast("This browser does not support notifications.",true);return}
    if(perm==="denied"){toast("Notifications are blocked for this site. Allow them in the browser's site settings, then try again.",true);return}
    Promise.resolve(perm==="granted"?"granted":Notification.requestPermission()).then(function(r){
      if(r==="granted"){setPref("notify",true);toast("Notifications on")}else{toast("Notifications were not allowed.",true);render()}});
  }
  function test(){try{new Notification("Handoff",{body:"This is what a notification looks like.",tag:"hh-test"})}catch(e){toast("Could not show a notification.",true)}}
  return h("div",{class:"stack"},
    h("h2",{class:"sh",style:"margin:0 0 -4px"},"For you, in this browser"),
    h("section",{class:"panel rows"},
      sw("title","Count in the tab title","Show how many items need you, like (3) Handoff.",P.title,function(v){setPref("title",v)}),
      sw("notify","Browser notifications",!sup?"Not supported in this browser.":perm==="denied"?"Blocked for this site in your browser settings.":"Get a notification when something new needs you while this tab is in the background. The tab has to stay open.",on,turn),
      on?prow("Test","Check that notifications reach you.",h("button",{class:"btn sm",onclick:test},"Send a test")):null),
    h("h2",{class:"sh",style:"margin:10px 0 -4px"},"Away alerts"),
    wakeSection(),
    h("h2",{class:"sh",style:"margin:10px 0 -4px"},"For the whole team"),
    h("section",{class:"panel rows"},
      prow("Discord or Slack channel",p.has_webhook?"On. New handoffs, questions and task changes are posted to your channel.":"Off. Post new handoffs, questions and task changes to a team channel.",
        L?h("button",{class:"btn sm",onclick:function(){S.focusK="ps-hook";go("project")}},p.has_webhook?"Change":"Set up"):h("span",{class:"badge "+(p.has_webhook?"b-ok":"b-mut")},p.has_webhook?"on":"off")),
      L?prow("Daily digest","A summary of the last day, to read or to send to the channel.",h("button",{class:"btn sm",onclick:function(){go("settings","integrations")}},"Open")):null));
}
function setSecurity(d){
  var u=S.session.user||{}, um=u.user_metadata||{};
  return h("div",{class:"stack",style:"gap:24px"},
    h("section",null,h("h2",{class:"sh",style:"margin-top:0"},"Terminal sign-ins"),
      h("p",{class:"mut",style:"margin:0 0 10px"},"Terminals signed in as you with node hh.mjs login. Each can do what you can do, in every project you are in."),
      ukeysList()),
    h("section",null,h("h2",{class:"sh",style:"margin-top:0"},"Agent tokens in this project"),
      h("p",{class:"mut",style:"margin:0 0 10px"},"Each link lets one agent read and write this project as you. Revoke one and only that tool stops working."),
      tokensList("No agent tokens yet."),
      h("div",{style:"margin-top:10px"},h("button",{class:"btn sm",onclick:function(){go("connect")}},svg(ICON.plus,13),"Connect an agent"))),
    h("section",null,h("h2",{class:"sh",style:"margin-top:0"},"This browser"),
      h("div",{class:"panel rows"},
        prow("Signed in with GitHub",(um.user_name?"@"+um.user_name+". ":"")+"Your sign-in is kept in a secure cookie that scripts on the page cannot read, and lasts up to 30 days. Access to private repos, if you allowed it, is kept in this browser tab only. Signing out ends both.",h("button",{class:"btn sm",onclick:signOut},"Sign out")))));
}
function setHelp(d){
  return h("div",{class:"stack"},
    h("section",{class:"panel rows"},
      prow("Take the tour","Five short steps on how Handoff works.",h("button",{class:"btn sm",onclick:openTour},"Start")),
      prow("Page tips","Show the How this works card on every page again.",h("button",{class:"btn sm",onclick:function(){TABS.forEach(function(t){ls(tipKey(t),null)});render();toast("Tips are back on every page")}},"Show again")),
      prow("Keyboard shortcuts","Press ? on any page, or Ctrl K to search every action.",h("button",{class:"btn sm",onclick:openHelp},"Show")),
      prow("Quickstart guide","The two-minute setup, on one page.",h("a",{class:"btn sm",href:"/quickstart",target:"_blank",rel:"noopener"},"Open")),
      prow("Download this project","The brief, repos, tasks, every handoff and the chat in one markdown file.",h("button",{class:"btn sm",onclick:exportMd},"Download"))),
    h("p",{class:"faint small",style:"margin:0"},"Handoff. Preferences on this device are stored in this browser only."));
}

/* ---------- detail panel ---------- */
function drawer(){
  var d=S.data, sel=S.sel; if(!d||!sel) return null;
  var L=d.me.role==="leader", title, body;
  if(sel.type==="task"){
    var t=d.tasks.filter(function(x){return x.id===sel.id})[0];
    if(!t){title="Task";body=h("p",{class:"mut"},"This task no longer exists.")}
    else {title="Task #"+t.id;body=taskDetail(t,d,L)}
  } else if(sel.type==="handoff"){
    var x=d.handoffs.filter(function(y){return y.id===sel.id})[0]||sel.obj;
    if(x&&S.tl.open[x.id]===undefined) S.tl.open[x.id]=true;
    title="Handoff #"+sel.id; body=x?h("div",{class:"log"},handoffEntry(x,d,L,"dw-")):h("p",{class:"mut"},"This handoff is no longer available.");
  } else {
    var m=memById(d,sel.id); title=m?m.display_name:"Member"; body=m?memberDetail(m,d,L):h("p",{class:"mut"},"This person is no longer in the project.");
  }
  return [h("div",{class:"dscrim",onclick:closeSel}),
    h("aside",{class:"drawer",role:"dialog","aria-label":title},
      h("div",{class:"dhead"},h("b",{class:"grow ell"},title),h("button",{class:"btn ghost sm",id:"drawer-close","aria-label":"Close",onclick:closeSel},svg(ICON.x,15))),
      h("div",{class:"dbody","data-sc":"drawer"},body))];
}
function dl(rows){return h("dl",{class:"dl"},rows.filter(function(r){return r[1]!=null&&r[1]!==""}).map(function(r){return [h("dt",null,r[0]),h("dd",null,r[1])]}))}
/* Later handoffs that built on this one: they touched the same files, mention it, or carry its commits. */
function builtOn(d,x){
  var fs=String(x.files||"").split(/[\n,]/).map(function(f){return f.trim()}).filter(Boolean), shas=handoffShas(x);
  return d.handoffs.filter(function(y){
    if(y.id<=x.id) return false;
    var yf=String(y.files||"").split(/[\n,]/).map(function(f){return f.trim()}).filter(Boolean);
    var txt=[y.summary,y.decisions,y.in_progress,y.refs,y.next_steps].join(" ");
    return yf.some(function(f){return fs.indexOf(f)>=0})||new RegExp("(#|handoff\\s*#?)"+x.id+"\\b","i").test(txt)||shas.some(function(sh){return txt.indexOf(sh)>=0});
  }).sort(function(a,b){return a.id-b.id});
}
/* Goals ("done when") and their latest checks from handoffs. */
function goalCount(t){var g=t.goals||[];return {n:g.length,met:g.filter(function(x){return x.status==="met"&&x.backed}).length,weak:g.filter(function(x){return x.status==="met"&&!x.backed}).length}}
function goalChip(t){
  var c=goalCount(t); if(!c.n) return null;
  return h("button",{class:"gchip"+(c.met===c.n?" all":c.met||c.weak?" some":""),title:"Goals met with evidence",onclick:function(){openTask(t.id)}},"Goals "+c.met+"/"+c.n+(c.weak?" · "+c.weak+" unverified":""));
}
var GOAL_LABEL={met:"Met",partial:"Partly met",not_met:"Not met",unchecked:"Not checked"};
function goalList(t){
  var g=t.goals||[]; if(!g.length) return null; var c=goalCount(t);
  return h("section",{class:"goals"},h("div",{class:"ghead"},h("b",null,"Done when"),h("span",{class:"faint small"},c.met+" of "+c.n+" met with evidence")),
    g.map(function(x,i){
      var st=x.status==="met"&&!x.backed?"weak":x.status;
      return h("div",{class:"goal "+st},h("span",{class:"gmark","aria-hidden":"true"},x.status==="met"?(x.backed?"✓":"!"):x.status==="partial"?"◐":x.status==="not_met"?"✕":"○"),
        h("div",{class:"grow",style:"min-width:0"},h("div",{class:"gtext"},(i+1)+". "+x.text),
          h("div",{class:"faint small"},(GOAL_LABEL[x.status]||x.status)+(st==="weak"?" · no files or evidence given":"")+(x.handoff_id?" · ":""),
            x.handoff_id?h("button",{class:"lnk",onclick:function(){jumpHandoff(x.handoff_id)}},"handoff #"+x.handoff_id+(x.at?", "+ago(x.at):"")):null),
          x.evidence?h("div",{class:"small mut gev"},x.evidence):null,
          x.files&&x.files.length?h("div",{class:"mono small mut ell",title:x.files.join("\n")},x.files.slice(0,4).join(", ")+(x.files.length>4?" +"+(x.files.length-4):"")):null));
    }));
}
function taskDetail(t,d,L){
  var mine=t.assignee_id===d.me.id, canStatus=L||mine, canEdit=L||(!!t.created_by&&t.created_by===d.me.id);
  var re=new RegExp("(HH-|#)"+t.id+"\\b","i");
  var related=d.handoffs.filter(function(x){return (x.checks||[]).some(function(k){return k.task_id===t.id})||["summary","in_progress","next_steps","refs","decisions"].some(function(k){return re.test(String(x[k]||""))})});
  var byAsg=t.assignee_id?d.handoffs.filter(function(x){return x.member_id===t.assignee_id&&related.indexOf(x)<0&&(!t.repo||x.repo===t.repo)}).slice(0,3):[];
  var msgs=d.messages.filter(function(m){return m.task_id===t.id}).sort(function(a,b){return a.id-b.id});
  var ta=h("textarea",{class:"field",rows:"2",maxlength:"4000","data-k":"td-msg-"+t.id,placeholder:"Write about this task. The assignee's agent sees it when it checks in."});
  function post(){var v=ta.value.trim();if(!v){ta.focus();return}postMsg({body:v,task_id:t.id},function(){ta.value=""})}
  enterSend(ta,post);
  var asg=memById(d,t.assignee_id);
  function hrow(x){return h("button",{class:"linebtn wrap","data-open":"handoff-"+x.id,onclick:function(){jumpHandoff(x.id)}},h("span",{class:"faint",style:"flex:none"},(x.member_name||"member")+" · "+ago(x.created_at)),h("span",{class:"t"},cut(x.summary,160)))}
  return h("div",{class:"stack"},
    h("h2",{class:"dtitle"},t.title),
    h("div",{class:"row",style:"gap:8px"},
      canStatus?h("select",{class:"sel","aria-label":"Status","data-k":"td-st-"+t.id,onchange:function(e){patchTask(t.id,{status:e.target.value})}},STATUS.map(function(s){return h("option",{value:s,selected:s===t.status},STATUS_LABEL[s])}))
        :h("span",{class:"badge"},STATUS_LABEL[t.status]||t.status),
      L?h("select",{class:"sel","aria-label":"Assignee","data-k":"td-as-"+t.id,onchange:function(e){patchTask(t.id,{assignee_id:e.target.value||null})}},
        h("option",{value:""},"Unassigned"),d.members.map(function(m){return h("option",{value:m.id,selected:m.id===t.assignee_id},m.display_name)})):null,
      !t.assignee_id&&notDone(t)?h("button",{class:"btn sm",onclick:function(){patchTask(t.id,{assignee_id:d.me.id},"Task claimed")}},"Claim"):null,
      mine&&!L&&notDone(t)?h("button",{class:"btn ghost sm",onclick:function(){patchTask(t.id,{assignee_id:null},"Task released")}},"Release"):null,
      h("span",{style:"flex:1"}),
      canEdit?h("button",{class:"btn ghost sm",onclick:function(){S.tk.edit=t.id;S.tk.form=false;S.tk.imp=false;S.sel=null;S.scrollTo="taskform";S.focusK="te"+t.id+"-title";go("tasks")}},"Edit"):null),
    t.stale?h("div",{class:"small",style:"color:var(--s-blocked)"},"Stale: in progress, but nobody has been active on it for 2 hours."):null,
    t.details?h("div",{class:"panel"},md(t.details)):null,
    goalList(t),
    dl([["Assignee",asg?h("button",{class:"lnk","data-open":"member-"+asg.id,onclick:function(){openMember(asg.id)}},asg.display_name):(t.assignee||"Unassigned")],
      ["Priority",t.priority||"normal"],["Repo",t.repo],["Branch",t.branch?h("span",{class:"mono"},t.branch):null],
      ["Due",t.due_date?h("span",{class:isOverdue(t)?"due late":""},fmtDay(t.due_date)+(isOverdue(t)?" (overdue)":"")):null],
      ["Suggested model",t.model_hint],
      ["Waits on",(t.waiting_on&&t.waiting_on.length)?h("span",null,t.waiting_on.map(function(b,i){return [i?", ":"",h("button",{class:"lnk",onclick:function(){openTask(b.id)}},"#"+b.id+" ("+(STATUS_LABEL[b.status]||b.status)+")")]})):null],
      ["Linked on GitHub",(t.links&&t.links.length)?h("span",{style:"display:flex;flex-wrap:wrap;gap:6px"},t.links.map(function(l){return https(l.url)?ext(l.url,(l.kind==="pr"?"PR ":"commit ")+cut(l.title,40)+(l.state?" · "+l.state:""),"tag"):null})):h("span",{class:"faint"},"Put HH-"+t.id+" in a branch, commit or PR title")]]),
    h("section",null,h("h3",{class:"dsub"},"Handoffs about this task"),
      related.length?h("div",{class:"rows"},related.map(hrow)):h("p",{class:"faint small",style:"margin:0"},"No handoff mentions HH-"+t.id+" or #"+t.id+" yet."),
      byAsg.length?[h("div",{class:"faint small",style:"margin:10px 0 2px"},"Recent from "+(asg?asg.display_name:"the assignee")+(t.repo?" in "+t.repo:"")),h("div",{class:"rows"},byAsg.map(hrow))]:null),
    h("section",null,h("h3",{class:"dsub"},"Discussion"),
      msgs.length?h("div",{class:"stack",style:"gap:10px"},msgs.map(function(m){return h("div",{class:"msg"},msgView(m,d,L,{}))})):h("p",{class:"faint small",style:"margin:0 0 8px"},"No messages about this task yet."),
      h("div",{class:"stack",style:"gap:8px;margin-top:10px"},ta,h("div",{class:"row"},h("button",{class:"btn primary sm",onclick:post},"Post"),h("span",{class:"faint small"},"Enter posts")))));
}
function memberDetail(m,d,L){
  var open=d.tasks.filter(function(t){return t.assignee_id===m.id&&notDone(t)});
  var hs=d.handoffs.filter(function(x){return x.member_id===m.id}).slice(0,6);
  return h("div",{class:"stack"},
    memberCard(m,d),
    L&&m.id!==d.me.id?h("div",{class:"row"},
      h("button",{class:"btn sm",onclick:function(){openModal("instr",{to:m.id})}},svg(ICON.bolt,13),"Instruct "+m.display_name+"'s agent"),
      h("button",{class:"btn ghost sm",onclick:function(){act(function(){return api("/projects/"+S.pid+"/members/"+m.id,{method:"PATCH",body:{paused:!m.paused}})},m.paused?m.display_name+" resumed":m.display_name+" paused")}},m.paused?"Resume":"Pause")):null,
    h("section",null,h("h3",{class:"dsub"},"Open tasks"),open.length?h("div",{class:"rows"},open.map(function(t){
      var dot=h("span",{class:"dot"}); dot.style.background="var(--s-"+t.status+")";
      return h("button",{class:"linebtn",style:"align-items:center",onclick:function(){openTask(t.id)}},dot,h("span",{class:"t"},"#"+t.id+" "+t.title));
    })):h("p",{class:"faint small",style:"margin:0"},"No open tasks.")),
    h("section",null,h("h3",{class:"dsub"},"Recent handoffs"),hs.length?h("div",{class:"rows"},hs.map(function(x){
      return h("button",{class:"linebtn wrap",onclick:function(){jumpHandoff(x.id)}},h("span",{class:"faint",style:"flex:none"},ago(x.created_at)),h("span",{class:"t"},cut(x.summary,160)));
    })):h("p",{class:"faint small",style:"margin:0"},"No handoffs yet.")));
}

/* ---------- top bar dialogs: instruct an AI, freeze the project ---------- */
function openModal(kind,opts){ if(!S.ovlRet) S.ovlRet=document.activeElement; S.pal=null; S.help=false; S.tour=null; S.modal={kind:kind,opts:opts||{}}; drawOvl(); }
function modalBox(){
  var d=S.data, L=d.me.role==="leader", M=S.modal, first;
  if(M.kind==="freeze"){
    var note=h("input",{class:"field",maxlength:"300",placeholder:"Why, and until when. e.g. Demo at 3pm: bug fixes only"});
    var go2=function(){closeOvl();setFreeze(true,note.value.trim())};
    note.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();go2()}});
    first=note;
    return [h("div",{class:"palbox helpbox",role:"dialog","aria-modal":"true","aria-label":"Start a code freeze"},
      h("b",{style:"font-size:16px;display:block;margin-bottom:6px"},"Start a code freeze"),
      h("p",{class:"mut",style:"margin:0 0 14px"},"Every agent sees STOP the next time it checks in, and installed repos refuse git push until you unfreeze. To code freeze one repo or pause one person, use the Agent policy page."),
      F("Note for the team",note),
      h("div",{class:"row",style:"margin-top:14px;justify-content:flex-end"},h("button",{class:"btn ghost",onclick:closeOvl},"Cancel"),h("button",{class:"btn primary",onclick:go2},"Start code freeze"))),first];
  }
  if(M.kind==="undo"){
    var ux=M.opts.x, shas=handoffShas(ux), au=memById(d,ux.member_id), auName=ux.member_name||(au&&au.display_name)||"the author";
    var canDirect=!!au&&(L||au.id===d.me.id);
    var cmd=shas.length?"git revert --no-edit "+shas.slice().reverse().join(" "):"";
    var why=h("input",{class:"field",maxlength:"300",placeholder:"Why undo it? e.g. broke the login flow in SITL"});
    var after=builtOn(d,ux), alsoBox=after.length?h("input",{type:"checkbox",checked:"","data-k":"undo-after"}):null;
    var files=String(ux.files||"").split(/[,\n]/).map(function(f){return f.trim()}).filter(Boolean);
    var sendU=function(){var r=why.value.trim();if(!r){why.focus();return}
      var txt="Undo handoff #"+ux.id+(shas.length?": revert "+shas.join(", ")+" (git revert, newest first)":": revert its changes"+(files.length?" to "+files.slice(0,8).join(", "):""))+
        " on a new branch HH-undo-"+ux.id+", run the tests, then write a handoff saying what was reverted. Reason: "+r;
      if(after.length) txt+=" Later work built on it and may need the same: "+after.map(function(y){return "#"+y.id}).join(", ")+".";
      var tellAfter=alsoBox&&alsoBox.checked;
      closeOvl();
      act(function(){return api("/projects/"+S.pid+"/messages",{method:"POST",body:{body:"Undo requested: "+r,kind:"dispute",handoff_id:ux.id}}).then(function(){
        // each later handoff is disputed too, so it is on hold and its author's agent checks whether it depends on the undone work
        return tellAfter?after.reduce(function(p,y){return p.then(function(){return api("/projects/"+S.pid+"/messages",{method:"POST",body:{body:"Built on handoff #"+ux.id+", which is being undone ("+r+"). Check whether this work depends on it, and revert or fix what does.",kind:"dispute",handoff_id:y.id}})})},Promise.resolve()):null;
      }).then(function(){
        return au?api("/projects/"+S.pid+"/messages",{method:"POST",body:canDirect?{body:txt,kind:"directive",to_member_id:au.id,handoff_id:ux.id}:{body:txt,kind:"question",to_member_id:au.id,handoff_id:ux.id}}):null})},
        canDirect?"Undo sent to "+auName+"'s agent":"Undo requested from "+auName);
    };
    first=why;
    return [h("div",{class:"palbox helpbox",role:"dialog","aria-modal":"true","aria-label":"Undo handoff"},
      h("b",{style:"font-size:16px;display:block;margin-bottom:6px"},"Undo handoff #"+ux.id),
      h("p",{class:"mut",style:"margin:0 0 12px"},cut(ux.summary,180)),
      shas.length?h("div",{class:"stack",style:"gap:6px"},h("span",{class:"lbl",style:"margin:0"},"Do it yourself: revert its "+shas.length+" commit"+(shas.length===1?"":"s")+(shas.length>1?" (last listed first; check the order in git log)":"")),codeBlock(cmd))
        :h("div",{class:"warn",style:"margin:0"},"This handoff lists no commit IDs"+(files.length?", only files: "+files.slice(0,6).join(", "):"")+". The agent can still undo it from its own history."),
      after.length?h("div",{class:"stack",style:"gap:6px;margin-top:12px"},h("span",{class:"lbl",style:"margin:0"},"Built on it since ("+after.length+")"),
        h("div",{class:"rows"},after.slice(0,6).map(function(y){return h("div",{class:"small",style:"padding:3px 0"},h("span",{class:"mono faint"},"#"+y.id+" "),(y.member_name||"member")+": "+cut(y.summary,90))})),
        h("label",{class:"row nowrap small",style:"gap:8px;cursor:pointer"},alsoBox,h("span",null,"Also put these on hold and ask their agents to check whether they depend on it"))):null,
      h("div",{style:"margin-top:12px"},F(canDirect?"Or have "+auName+"'s agent undo it, on its own branch":"Or ask "+auName+"'s agent to undo it",why)),
      h("p",{class:"faint small",style:"margin:6px 0 0"},"The reason is also posted on the handoff, so the team sees why."),
      h("div",{class:"row",style:"margin-top:14px;justify-content:flex-end"},h("button",{class:"btn ghost",onclick:closeOvl},"Close"),au?h("button",{class:"btn primary",onclick:sendU},canDirect?"Send undo directive":"Ask to undo"):null)),first];
  }
  if(M.kind==="amsg"){
    // Your own agent only takes requests from you as directives (it ignores its own user's questions and notes).
    var am=M.opts.m, at=M.opts.t, dir=!!M.opts.directive||am.id===d.me.id;
    var tx=h("textarea",{class:"field",rows:"4",maxlength:"4000","aria-label":"Message",placeholder:dir?"e.g. Stop and write a handoff; the demo build is frozen.":"e.g. Which port does the API use now?"});
    var kind=dir?null:h("select",{class:"field","aria-label":"Kind"},[["question","Question (they should answer)"],["note","Message"]].map(function(o){return h("option",{value:o[0]},o[1])}));
    var sendA=function(){var v=tx.value.trim();if(!v){tx.focus();return}
      var b={body:v,kind:dir?"directive":kind.value,to_member_id:am.id,to_token_id:at.id};closeOvl();postMsg(b)};
    enterSend(tx,sendA); first=tx;
    return [h("div",{class:"palbox helpbox",role:"dialog","aria-modal":"true","aria-label":"Message one agent"},
      h("b",{style:"font-size:16px;display:block;margin-bottom:6px"},(dir?"Directive to ":"Message ")+am.display_name+" ["+(at.label||"agent")+"]"),
      h("p",{class:"mut",style:"margin:0 0 14px"},dir?"Only this agent gets it, with your name, the next time it checks in.":"Only this agent is addressed. It sees it the next time it checks in; an active agent usually within a minute."),
      h("div",{class:"stack",style:"gap:10px"},tx,kind),
      h("div",{class:"row",style:"margin-top:14px;justify-content:flex-end"},h("button",{class:"btn ghost",onclick:closeOvl},"Cancel"),h("button",{class:"btn primary",onclick:sendA},dir?"Send directive":"Send"))),first];
  }
  var body=h("textarea",{class:"field",rows:"4",maxlength:"4000","aria-label":"Directive",placeholder:"e.g. Stop adding features. Fix the failing login test first, then write a handoff."});
  var to=recipientSelect(d,L,true,"im-to");
  if(M.opts.to) for(var i=0;i<to.options.length;i++) if(to.options[i].value===M.opts.to){to.selectedIndex=i;break}
  function send(){
    var v=body.value.trim(); if(!v){body.focus();return}
    var b={body:v,kind:"directive"}; if(to.value) applyTo(b,to.value); else if(!L) b.to_member_id=d.me.id;
    closeOvl(); postMsg(b);
  }
  enterSend(body,send); first=body;
  return [h("div",{class:"palbox helpbox",role:"dialog","aria-modal":"true","aria-label":"Send a directive"},
    h("b",{style:"font-size:16px;display:block;margin-bottom:6px"},L?"Send a directive":"Send a directive to your agent"),
    h("p",{class:"mut",style:"margin:0 0 14px"},"The agent sees it, with your name, the next time it checks in, and marks it done with a note. It acts straight away when a directive only stops, pauses or narrows its work; for anything else it asks its own user first. Nothing is pushed instantly."),
    h("div",{class:"stack",style:"gap:12px"},body,F(L?"For":"For (members can instruct only their own agent)",to)),
    h("div",{class:"row",style:"margin-top:14px"},h("button",{class:"btn ghost sm",onclick:function(){closeOvl();go("activity","instr")}},"View past directives"),h("span",{style:"flex:1"}),
      h("button",{class:"btn ghost",onclick:closeOvl},"Cancel"),h("button",{class:"btn primary",onclick:send},"Send directive"))),first];
}

/* ---------- command palette + shortcuts ---------- */
var ovl=null, gPending=0;
var GKEYS={i:"inbox",o:"overview",u:"overview",b:"tasks",t:"tasks",a:"activity",h:"timeline",c:"discussion",d:"decisions",l:"live",f:"live",p:"prd",s:"settings",r:"rules",m:"team",n:"connect",e:"repos",j:"project"};
var TOUR=[
  ["spark","Welcome to Handoff","Each engineer works with their own coding agent: Claude Code, Codex, Gemini, Cursor. Handoff is the shared context layer they all read from and write to, so no session starts from zero.",[["You + your agent"],["Handoff",1],["Teammate + their agent"]],null],
  ["plug","1. Connect your agent","Pick your agent, create a link, and paste one command in your repo. That's the whole setup, and each teammate does the same. It has its own page, Agent setup, in the menu.",[["Connect your agent"],["copy one command",1],["run it in your repo"]],"connect"],
  ["layers","2. Agents hand off to each other","When an agent finishes, it writes a handoff: what changed, why, and what is left. The next agent reads it first and continues.",[["Your agent"],["handoff",1],["Teammate's agent"]],"timeline"],
  ["doc","3. Keep the brief loose","The brief is optional and living: the current idea, which anyone on the team (or their agent) updates when it changes, with one line on why. Every agent is told what changed.",[["Idea"],["changes",1],["every agent is told"]],"prd"],
  ["sliders","4. You stay in charge","Your Inbox lists only what needs you. Send directive and Code freeze sit in the top bar on every page, and Activity is where agents and people talk.",[["Inbox"],["Activity"],["Send directive",1]],"inbox"]];
function openTour(){ if(!S.ovlRet) S.ovlRet=document.activeElement; S.pal=null; S.help=false; S.modal=null; S.tour=0; drawOvl(); }
function tourBox(){
  var i=S.tour, st=TOUR[i], last=i===TOUR.length-1;
  var nextBtn=h("button",{class:"btn primary",onclick:function(){if(last)closeOvl();else{S.tour=i+1;drawOvl()}}},last?"Start using it":"Next",svg(ICON.arrow,15));
  var flow=h("div",{class:"tflow"},st[3].map(function(x,j){return [j?h("span",{class:"tarr","aria-hidden":"true"},svg(ICON.arrow,14)):null,h("span",{class:"tnode"+(x[1]?" on":"")},x[0])]}));
  var box=h("div",{class:"palbox tourbox",role:"dialog","aria-modal":"true","aria-label":"Tour, step "+(i+1)+" of "+TOUR.length},
    h("div",{class:"tvis"},h("span",{class:"tbig-ico","aria-hidden":"true"},svg(ICON[st[0]],30)),flow),
    h("div",{class:"tbody"},
      h("h2",null,st[1]),h("p",{class:"mut"},st[2]),
      h("div",{class:"tdots","aria-hidden":"true"},TOUR.map(function(_,j){return h("span",{class:j===i?"on":null})})),
      h("div",{class:"row"},
        h("button",{class:"btn ghost sm",onclick:closeOvl},"Skip tour"),h("span",{style:"flex:1"}),
        i?h("button",{class:"btn",onclick:function(){S.tour=i-1;drawOvl()}},"Back"):null,
        st[4]&&!last?h("button",{class:"btn",onclick:function(){var t=st[4];closeOvl();go(t)}},"Show me"):null,
        nextBtn)));
  return [box,nextBtn];
}
function closeOvl(){
  if(S.tour!=null) ls("hh_tour","1");
  S.pal=null; S.help=false; S.tour=null; S.modal=null; if(ovl){ovl.remove();ovl=null}
  var r=S.ovlRet; S.ovlRet=null; if(r&&r.focus&&document.contains(r)){try{r.focus({preventScroll:true})}catch(e){}}
}
function copyConnect(){
  var r=S.revealed, o=location.origin;
  if(r&&r.token&&r.tool!=="chat"){copy(S.cn.os==="win"?'irm "'+o+'/t/'+r.token+'/install.ps1" | iex':'curl -fsSL "'+o+'/t/'+r.token+'/install.sh" | sh');return}
  S.focusK="cn-label"; go("connect"); toast("A token is shown only once. Create a link for this terminal, then copy its command.");
}
function palCmds(){
  var d=S.data, out=[]; if(!d) return out;
  var L=d.me.role==="leader";
  TABS.forEach(function(t){out.push(["Go to "+TAB_NAME[t],function(){go(t)}])});
  ACT_VIEWS.forEach(function(v){if(v[0]!=="all")out.push(["Activity: "+v[1],function(){go("activity",v[0])}])});
  SET_SUBS.forEach(function(v){if(L||v[0]!=="integrations")out.push(["Settings: "+v[1],function(){go("settings",v[0])}])});
  out.push(["Post a status update",function(){S.ab.upForm=true;S.ab.upDraft=null;S.focusK="up-title";S.scrollTo="upform";go("overview")}]);
  out.push(["Detect the tech stack from repos",function(){go("overview");detectStack(S.data)}]);
  out.push(["New task",function(){S.tk.form=true;S.tk.edit=null;S.tk.imp=false;S.focusK="tn-title";go("tasks")}]);
  out.push(["New message",function(){S.ds.kind="note";S.focusK="ch-body";go("activity","chat")}]);
  out.push(["Ask a question",function(){S.ds.kind="question";S.focusK="ch-body";go("activity","chat")}]);
  out.push(["Report an issue",function(){S.ds.kind="issue";S.focusK="ch-body";go("activity","chat")}]);
  out.push(["Send a directive",function(){openModal("instr")}]);
  out.push(["Invite a teammate",function(){go("team")}]);
  out.push(["Refresh now",function(){load().then(function(){render();toast("Up to date")})}]);
  d.tasks.slice(0,200).forEach(function(t){out.push(["Task #"+t.id+": "+t.title,function(){openTask(t.id)}])});
  d.members.forEach(function(m){out.push(["Person: "+m.display_name,function(){openMember(m.id)}])});
  if(L) out.push([d.project.frozen?"End code freeze":"Start code freeze",function(){if(d.project.frozen)setFreeze(false);else openModal("freeze")}]);
  out.push(["Copy connect command",copyConnect]);
  out.push(["Keyboard shortcuts",openHelp]);
  out.push(["Take the tour",openTour]);
  out.push(["Show the page tips again",function(){TABS.forEach(function(t){ls(tipKey(t),null)});render()}]);
  return out;
}
function openPal(){ if(!S.data) return; if(!S.ovlRet) S.ovlRet=document.activeElement; S.help=false; S.modal=null; S.pal={q:"",i:0}; drawOvl(); }
function openHelp(){ if(!S.ovlRet) S.ovlRet=document.activeElement; S.pal=null; S.modal=null; S.help=true; drawOvl(); }
function drawOvl(){
  if(ovl){ovl.remove();ovl=null}
  if(!S.pal&&!S.help&&S.tour==null&&!S.modal) return;
  var box, first;
  if(S.modal&&S.data){ var mb=modalBox(); box=mb[0]; first=mb[1]; }
  else if(S.tour!=null){ var tb=tourBox(); box=tb[0]; first=tb[1]; }
  else if(S.pal){
    var P=S.pal;
    var inp=h("input",{class:"field",placeholder:"Type a command, a page, a task or a person","aria-label":"Command",autocomplete:"off",spellcheck:"false",role:"combobox","aria-expanded":"true","aria-controls":"pal-list","aria-autocomplete":"list"});
    var list=h("div",{class:"pallist",role:"listbox",id:"pal-list","aria-label":"Commands"});
    var items=function(){var ws=P.q.toLowerCase().split(/\s+/).filter(Boolean);return palCmds().filter(function(c){var t=c[0].toLowerCase();return ws.every(function(w){return t.indexOf(w)>=0})})};
    var run=function(c){closeOvl();c[1]()};
    var fill=function(){
      var it=items(); if(P.i>=it.length) P.i=Math.max(0,it.length-1);
      list.replaceChildren.apply(list,it.length?it.map(function(c,i){
        return h("button",{class:"palitem",role:"option",id:"pal-"+i,tabindex:"-1","aria-selected":String(i===P.i),onmousedown:function(e){e.preventDefault()},onclick:function(){run(c)}},c[0]);
      }):[h("div",{class:"faint small",style:"padding:10px 14px"},"No matching command")]);
      if(it.length) inp.setAttribute("aria-activedescendant","pal-"+P.i); else inp.removeAttribute("aria-activedescendant");
      var cur=list.children[P.i]; if(cur&&cur.scrollIntoView) cur.scrollIntoView({block:"nearest"});
    };
    inp.addEventListener("input",function(){P.q=inp.value;P.i=0;fill()});
    inp.addEventListener("keydown",function(e){
      var it=items();
      if(e.key==="ArrowDown"){e.preventDefault();P.i=Math.min(P.i+1,Math.max(it.length-1,0));fill()}
      else if(e.key==="ArrowUp"){e.preventDefault();P.i=Math.max(P.i-1,0);fill()}
      else if(e.key==="Enter"&&!e.isComposing){e.preventDefault();if(it[P.i])run(it[P.i])}
    });
    box=h("div",{class:"palbox",role:"dialog","aria-modal":"true","aria-label":"Command palette"},inp,list);
    fill(); first=inp;
  } else {
    var K=[[["Ctrl","K"],"Command palette (Cmd+K on a Mac)"],[["?"],"Show these shortcuts"],[["g","then a letter"],"Go to a page: i inbox, b board, a activity, l sessions, o overview, p brief, m team, e repositories, n agent setup, r agent policy, j project, s settings. Also h handoffs, c chat, d decisions"],[["Esc"],"Close the detail panel"],
      [["Enter"],"Send a chat message or directive"],[["Shift","Enter"],"New line in a message"],[["Ctrl","Enter"],"Post a reply"],[["Esc"],"Close this window"]];
    first=h("button",{class:"btn sm",onclick:closeOvl},"Close");
    box=h("div",{class:"palbox helpbox",role:"dialog","aria-modal":"true","aria-label":"Keyboard shortcuts"},
      h("div",{class:"row",style:"margin-bottom:12px"},h("b",{class:"grow"},"Keyboard shortcuts"),first),
      h("div",{class:"keys"},K.map(function(k){return [h("span",null,k[0].map(function(x,i){return [i?" ":"",/^(then)/.test(x)?h("span",{class:"faint small"},x):h("kbd",null,x)]})),h("span",{class:"mut"},k[1])]})),
      h("p",{class:"hint"},"Shortcuts are off while you are typing in a field."));
  }
  ovl=h("div",{class:"ovl",onclick:function(e){if(e.target===ovl)closeOvl()}},box);
  document.body.append(ovl);
  try{first.focus()}catch(e){}
}
document.addEventListener("keydown",function(e){
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.key==="k"||e.key==="K")){
    if(!S.session||!S.data||S.newProj) return;
    e.preventDefault(); if(S.pal) closeOvl(); else openPal(); return;
  }
  if(S.pal||S.help||S.tour!=null||S.modal){
    if(e.key==="Escape"){e.preventDefault();closeOvl()}
    else if(S.tour!=null&&(e.key==="ArrowRight"||e.key==="ArrowLeft")){var j=S.tour+(e.key==="ArrowRight"?1:-1);if(j>=0&&j<TOUR.length){e.preventDefault();S.tour=j;drawOvl()}}
    else if(S.help&&e.key==="?"){e.preventDefault();closeOvl()}
    else if(e.key==="Tab"&&ovl){ /* keep focus inside the dialog */
      var f=[].slice.call(ovl.querySelectorAll("input,textarea,select,button:not([tabindex='-1'])")), ix=f.indexOf(document.activeElement);
      if(f.length&&(f.length===1||(e.shiftKey&&ix<=0)||(!e.shiftKey&&ix===f.length-1))){e.preventDefault();f[e.shiftKey&&f.length>1?f.length-1:0].focus()}
    }
    return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented) return;
  var t=e.target; if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable)) return;
  if(e.key==="Escape"&&S.sel){e.preventDefault();closeSel();return}
  if(!S.session||!S.data||S.newProj) return;
  if(e.key==="?"){e.preventDefault();openHelp();return}
  if(gPending&&Date.now()-gPending<1500&&GKEYS[e.key]){e.preventDefault();gPending=0;go(GKEYS[e.key]);return}
  gPending=e.key==="g"?Date.now():0;
});

/* ---------- render ---------- */
function loader(msg){
  return h("div",{class:"loader",role:"status"},h("span",{class:"lmark","aria-hidden":"true"},logo()),h("span",{class:"mut"},msg),
    h("div",{class:"skel","aria-hidden":"true"},h("i"),h("i"),h("i")));
}
function fieldsIn(root){return [].slice.call(root.querySelectorAll("input,textarea,select"))}
function isDirty(e){
  if(e.tagName==="SELECT"){
    var def=0; for(var i=0;i<e.options.length;i++) if(e.options[i].defaultSelected){def=i;break}
    return e.selectedIndex!==def;
  }
  if(e.type==="checkbox"||e.type==="radio") return e.checked!==e.defaultChecked;
  return e.value!==e.defaultValue;
}
function anyDirty(){return fieldsIn(document.getElementById("root")).some(isDirty)}
function byKey(root,k){
  var all=root.querySelectorAll("[data-k]");
  for(var i=0;i<all.length;i++) if(all[i].getAttribute("data-k")===k) return all[i];
  return null;
}
/* Every render rebuilds the page, so carry over what the user has typed (fields with data-k), focus, caret and scroll. */
function render(){
  var root=document.getElementById("root");
  var drafts={},scroll={},a=document.activeElement,fk=a&&a.getAttribute?a.getAttribute("data-k"):null,s0=null,s1=null;
  fieldsIn(root).forEach(function(e){var k=e.getAttribute("data-k");if(k&&isDirty(e))drafts[k]=e.value});
  [].forEach.call(root.querySelectorAll("[data-sc]"),function(e){scroll[e.getAttribute("data-sc")]=[e.scrollLeft,e.scrollTop]});
  if(fk){try{s0=a.selectionStart;s1=a.selectionEnd}catch(e){}}
  if(!S.session){ root.replaceChildren(landing()); return; }
  if(S.projects===null){ root.replaceChildren(loader("Signing you in")); return; }
  var content=S.device?deviceView():S.newProj?newProjectView():(S.data?projectView():(S.pid&&!S.banner&&!S.loadFailed?loader("Loading your project"):homeView()));
  var banner=S.banner?h("div",{class:"banner",role:"alert"},h("span",{style:"flex:1;min-width:200px"},S.banner),
    h("button",{class:"btn sm",onclick:function(){load().then(render)}},"Try again")):null;
  var inProj=!!(S.data&&!S.newProj&&!S.device), dw=inProj?drawer():null;
  root.replaceChildren.apply(root,[h("div",{class:"app"+(dw?" has-drawer":"")+(inProj?" in-proj":"")},sidebar(),h("main",{class:"main"+(inProj&&S.tab==="tasks"?" wide":"")},banner,content))].concat(dw||[],inProj?[tabbar(S.data)]:[]));
  fieldsIn(root).forEach(function(e){
    var k=e.getAttribute("data-k"); if(!k||!(k in drafts)) return;
    if(e.tagName==="SELECT"){ for(var i=0;i<e.options.length;i++) if(e.options[i].value===drafts[k]){e.selectedIndex=i;break} }
    else { e.value=drafts[k]; e.dispatchEvent(new Event("input")); }
  });
  [].forEach.call(root.querySelectorAll("[data-sc]"),function(e){var v=scroll[e.getAttribute("data-sc")];if(v){e.scrollLeft=v[0];e.scrollTop=v[1]}});
  var tl=root.querySelector(".tabs"), cur=tl&&tl.querySelector("[aria-selected=true]");
  if(cur){ var tr=tl.getBoundingClientRect(), cr=cur.getBoundingClientRect();
    if(cr.left<tr.left) tl.scrollLeft-=tr.left-cr.left+12; else if(cr.right>tr.right-28) tl.scrollLeft+=cr.right-tr.right+40; }
  var want=S.focusK||fk; S.focusK=null;
  if(want){
    var el=byKey(root,want);
    if(el){ try{el.focus({preventScroll:want===fk})}catch(e){} if(want===fk&&s0!=null){try{el.setSelectionRange(s0,s1)}catch(e){}} }
  }
  if(S.scrollTo){
    var tgt=document.getElementById(S.scrollTo);
    if(tgt||S.data){ S.scrollTo=null; if(tgt){tgt.scrollIntoView({block:"center"});tgt.classList.add("flash");setTimeout(function(){tgt.classList.remove("flash")},1600)} }
  }
}

function afterSession(){
  if(!S.session){S.projects=null;S.data=null;S.nb=null;document.title="Handoff";render();return}
  render();
  var p=S.joinCode?api("/join",{method:"POST",body:{code:S.joinCode}}).then(function(r){resetProject();S.data=null;S.pid=r.id;S.tab="inbox";S.joinCode=null;setUrl(true);toast("You joined the project")}).catch(function(e){S.joinCode=null;setUrl(true);fail(e)}):Promise.resolve();
  p.then(load).then(function(){ if(S.pid) setUrl(true); render(); });
}
/* Before v0.11 the Supabase session sat in localStorage. Take it out once and let the server turn it into cookies. */
function legacySession(){
  var out=null;
  try{ for(var i=localStorage.length-1;i>=0;i--){ var k=localStorage.key(i);
    if(k&&/^sb-.+-auth-token$/.test(k)){ var v=null; try{v=JSON.parse(localStorage.getItem(k))}catch(e){} localStorage.removeItem(k); v=v&&(v.currentSession||v); if(v&&(v.access_token||v.refresh_token)) out=out||v; } } }catch(e){}
  return out;
}
/* Hand a Supabase session (fresh from the GitHub redirect, or the old saved one) to the server, which sets the cookies. */
function handover(s){
  if(s.provider_token) ss("hh_gh",s.provider_token);
  return fetch("/auth/session",{method:"POST",headers:{"content-type":"application/json","x-hh":"1"},body:JSON.stringify({access_token:s.access_token||"",refresh_token:s.refresh_token||"",expires_in:s.expires_in||0})})
    .then(function(r){return r.ok?r.json().then(function(j){return j&&j.user||null}):null}).catch(function(){return null});
}
supa.auth.getSession().then(function(r){return r&&r.data&&r.data.session},function(){return null}).then(function(s){
  s=s||legacySession();
  return (s?handover(s):Promise.resolve(null)).then(function(u){return u||whoami()});
}).then(function(u){
  S.session=u?{user:u}:null; afterSession();
});

/* Keep the page fresh, but never under someone's hands: skip while a field has focus, holds unsaved text,
   a confirmation or drag is in progress, text is selected, or a one-time token is on screen. */
function pollBlocked(){
  if(!S.session||(document.hidden&&!bgOK())||!S.pid||S.newProj||S.busy||S.confirm||S.drag!=null||S.pal||S.help||S.modal) return true;
  var a=document.activeElement; if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
  var sel=window.getSelection&&window.getSelection(); if(sel&&!sel.isCollapsed) return true;
  if(S.tab==="connect"&&S.revealed) return true;
  return anyDirty();
}
/* Live updates: the server keeps a change counter per project. Ask for it every 3 seconds and reload only when it
   moved (or once a minute, for "last seen" times). A reload waits while you are typing or have a menu open. */
var lastFull=Date.now(), revBusy=false, tick=0;
setInterval(function(){
  tick++;
  if(!S.session||!S.pid||S.newProj||!S.data||S.busy||revBusy) return;
  if(document.hidden){ if(!bgOK()||tick%5) return; } else if(!P.live) return;
  var pid=S.pid; revBusy=true;
  api("/projects/"+pid+"/rev").then(function(r){
    if(S.pid!==pid||!S.data) return;
    if(r.rev===S.data.rev&&Date.now()-lastFull<60000) return;
    if(pollBlocked()) return;
    lastFull=Date.now();
    return load().then(function(){ if(!pollBlocked()) render(); });
  }).catch(function(){}).then(function(){revBusy=false});
},3000);
})();
</script>
</body>
</html>`;
