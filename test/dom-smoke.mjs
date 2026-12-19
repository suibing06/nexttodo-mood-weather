// DOM smoke test: load each built page with a mock `nt` host in headless Edge,
// drive real clicks and read a #SMOKE_RESULT node from the serialized DOM.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const PAGES = join(ROOT, "dist", "plugin");
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

const MOCK = `<script>
window.__store = {}; window.__writes = []; window.__toasts = [];
window.__dialogs = []; window.__closed = []; window.__scheduled = []; window.__marks = [];
function JD(v){ return JSON.parse(JSON.stringify(v === undefined ? null : v)); }
function probe(){
  var d = document.getElementById("SMOKE_RESULT");
  if(!d){ d = document.createElement("div"); d.id="SMOKE_RESULT"; document.body.appendChild(d); }
  d.textContent = JSON.stringify({
    writes: window.__writes, store: window.__store, toasts: window.__toasts,
    dialogs: window.__dialogs, closed: window.__closed, scheduled: window.__scheduled,
    marks: window.__marks
  });
}
window.__probe = probe;
window.__store.settings = {
  onboarded: true,
  modes: { A:{on:false,taskId:null}, B:{on:true,time:"21:00"}, C:{on:false}, D:{on:false,count:3},
    E:{on:false}, F:{on:false,hour:20}, G:{on:false,from:"19:00",to:"22:00"}, H:{on:false,at:"20:00"},
    I:{on:false,lat:null,lon:null}, J:{on:false,time:"20:30"} },
  aiStyle: "gentle",
  moodMap: { sunny:{mark:"☀晴",color:"primary"}, cloudy:{mark:"☁阴",color:"neutral"}, windy:{mark:"🌬风",color:"neutral"},
    rain:{mark:"🌧雨",color:"warn"}, storm:{mark:"⛈暴",color:"error"}, snow:{mark:"❄雪",color:"primary"} }
};
window.__store.records = {}; window.__store.reports = {}; window.__store.triggered = {}; window.__store.reportMeta = {};
const nt = {
  context: { language:"zh", place:"page", id:"mood", user:"tester",
    theme:{base:"plain",controls:"plain",motion:"plain",dark:false}, layout:"wide",
    can:{notify:true,notifyActions:true,notifyWindow:false,paste:false,share:false,vibrate:false,keepAwake:false,location:true} },
  on(){ return ()=>{}; },
  async data(){ return { tasks:[], completions:[], folders:[], dependencies:[], shares:[], people:[], attachments:[] }; },
  async apply(){}, async id(){ return "id-1"; },
  storage: {
    async get(k){ return JD(window.__store[k]); },
    async set(k,v){ window.__store[k]=JD(v); window.__writes.push(["set",k]); },
    async remove(k){ delete window.__store[k]; }, async keys(){ return Object.keys(window.__store); }
  },
  marks: { async set(a,b){ window.__marks.push([a,JD(b)]); }, async list(){ return []; } },
  badges: { async set(){}, async list(){ return []; } },
  notify: { async schedule(n){ window.__scheduled.push(JD(n)); }, async cancel(){}, async list(){ return []; } },
  ui: {
    async toast(t){ window.__toasts.push(t); }, async confirm(){ return true; },
    async pickTask(){ return "task-1"; }, async pickDate(){ return "2026-12-10"; },
    async pickTime(){ return "20:00"; }, async pickFolder(){ return "f1"; },
    async dialog(id,o){ window.__dialogs.push([id,JD(o)]); return null; },
    async close(r){ window.__closed.push(JD(r)); }, async open(){}, async choose(){ return null; }, async openUrl(){},
    async onBack(){ return ()=>{}; }
  },
  ai: { async available(){ return {model:"test",images:false}; }, async complete(){ return {text:"本月整体平稳，晴天较多。"}; } },
  device: { async location(){ return {latitude:22.54,longitude:114.05}; }, async copy(){}, async paste(){ return null; }, async share(){}, async vibrate(){}, async keepAwake(){} },
  dates: { async next(){ return null; }, async times(){ return []; }, async day(){ return {}; } },
  format: { async date(){ return "12月18日"; }, async due(){ return ""; }, async markdown(t){ return t; } },
  actions: { handle(){} }, async history(){ return []; }, async backup(){ return {name:"b",file:new Blob()}; },
  plugins: { async keys(){ return []; }, async get(){ return undefined; } }
};
window.nt = nt;
</script>`;

function buildOnboard(auto) {
  let html = readFileSync(join(PAGES, "onboard.html"), "utf8");
  const mock = MOCK
    .replace("onboarded: true", "onboarded: false")
    .replace('place:"page", id:"mood",', 'place:"dialog", id:"onboard",');
  html = html.replace('<script type="module">', `${mock}<script type="module">`);
  html = html.replace("</body>", `${auto}<script>setTimeout(function(){ window.__probe && window.__probe(); }, 1000);</script></body>`);
  const path = join(ROOT, "test/_smoke_onboard.html");
  writeFileSync(path, html, "utf8");
  return path;
}

function build(name, opts = {}) {
  let html = readFileSync(join(PAGES, `${name}.html`), "utf8");
  let mock = MOCK;
  if (opts.context) mock = mock.replace('place:"page", id:"mood",', opts.context);
  html = html.replace('<script type="module">', `${mock}<script type="module">`);
  const probe = `<script>setTimeout(function(){ window.__probe && window.__probe(); }, ${opts.probeAt ?? 800});</script>`;
  html = html.replace("</body>", `${opts.auto ?? ""}${probe}</body>`);
  const path = join(ROOT, `test/_smoke_${name}.html`);
  writeFileSync(path, html, "utf8");
  return path;
}

function dump(path) {
  return execFileSync(EDGE, [
    "--headless", "--disable-gpu", "--no-sandbox", "--virtual-time-budget=3000", "--dump-dom",
    `file:///${path.replace(/\\/g, "/")}`,
  ], { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
}

function state(dom) {
  const m = dom.match(/<div id="SMOKE_RESULT">([\s\S]*?)<\/div>/);
  if (!m) return null;
  try { return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")); }
  catch { return null; }
}

const lines = [];
let anyFail = false;
function check(name, cond, detail) {
  lines.push(`${cond ? "PASS" : "FAIL"} ${name}${detail && !cond ? " :: " + detail : ""}`);
  if (!cond) anyFail = true;
}

try {
  // index
  {
    const dom = dump(build("index"));
    const moods = (dom.match(/class="mood[ "]/g) || []).length;
    check("index/六心情", moods >= 6, `moods=${moods}`);
    check("index/不自画日历", !dom.includes('id="calendar"'));
    check("index/无打开日历按钮", !dom.includes("打开自带日历"));
    check("index/报告区存在", dom.includes('id="report"'));
  }
  // dialog: click storm then log
  {
    const auto = `<script>setTimeout(function(){ var b=document.querySelectorAll("#moods .mood"); if(b[4]) b[4].click(); setTimeout(function(){ var l=document.querySelector("#log"); if(l) l.click(); }, 200); }, 400);</script>`;
    const dom = dump(build("dialog", { context: 'place:"dialog", id:"log-mood", args:{day:"2026-12-18"},', auto, probeAt: 1000 }));
    const s = state(dom);
    check("dialog/六心情", (dom.match(/class="mood[ "]/g) || []).length >= 6);
    check("dialog/写入记录", !!s && Object.values(s.store.records || {}).some((r) => r.mood === "storm" && r.source === "dialog"), JSON.stringify(s?.store?.records));
    check("dialog/带结果关闭", !!s && s.closed.some((c) => c && c.mood === "storm"), JSON.stringify(s?.closed));
  }
  // menu: click first mood
  {
    const auto = `<script>setTimeout(function(){ var b=document.querySelector("#moods .mood"); if(b) b.click(); }, 400);</script>`;
    const dom = dump(build("menu", { context: 'place:"menu", id:"quick-mood", task:"task-1",', auto, probeAt: 1000 }));
    const s = state(dom);
    check("menu/六心情", (dom.match(/class="mood[ "]/g) || []).length >= 6);
    check("menu/写入来源menu", !!s && Object.values(s.store.records || {}).some((r) => r.source === "menu"), JSON.stringify(s?.store?.records));
  }
  // settings: ten switches
  {
    const dom = dump(build("settings"));
    let count = 0;
    for (const k of "ABCDEFGHIJ") if (dom.includes(`id="sw${k}"`)) count++;
    check("settings/十开关", count === 10, `count=${count}`);
  }
  // onboard: skipping keeps defaults (B on); choosing A switches to A.
  {
    const skipAuto = `<script>setTimeout(function(){var s=document.querySelector("#ob-skip");if(s)s.click();},400);</script>`;
    const skipDom = dump(buildOnboard(skipAuto));
    const s1 = state(skipDom);
    check("onboard/跳过保留默认B", !!s1 && s1.store.settings.onboarded === true && s1.store.settings.modes.B.on === true, JSON.stringify(s1?.store?.settings?.modes));

    const chooseA = `<script>setTimeout(function(){document.querySelector("#ob-next").click();setTimeout(function(){var c=document.querySelectorAll("#ob-choices .choice");if(c[1])c[1].click();setTimeout(function(){document.querySelector("#ob-next").click();setTimeout(function(){document.querySelector("#ob-next").click();},150);},150);},150);},350);</script>`;
    const aDom = dump(buildOnboard(chooseA));
    const s2 = state(aDom);
    check("onboard/选A切到A", !!s2 && s2.store.settings.onboarded === true && s2.store.settings.modes.A.on === true && s2.store.settings.modes.B.on === false, JSON.stringify(s2?.store?.settings?.modes));
  }
  console.log(lines.join("\n"));
  if (anyFail) process.exitCode = 1;
} catch (e) {
  console.error("SMOKE ERROR", e);
  process.exitCode = 1;
}
