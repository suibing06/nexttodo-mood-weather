// Mood Weather page: six moods, one-line diary, monthly stats, AI report and first-run guide.
// The calendar itself is NextTodo's own — we only write marks; no self-drawn calendar here.
import "./style.css";
import {
  dateKey,
  localReport,
  MOODS,
  monthKey,
  monthPrefix,
  monthStats,
  type MoodKey,
  type Records,
  type Reports,
  type Settings,
} from "./mood.ts";
import { readRecords, readReports, readSettings, syncMarks, writeMood, clearDay, writeSettings } from "./storage.ts";
import { generateReport } from "./report.ts";
import { langOf, say } from "./text.ts";

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const note = $<HTMLTextAreaElement>("#note");
const ai = $<HTMLElement>("#ai");

let records: Records = {};
let reports: Reports = {};
let meta: Record<string, { count: number; at: number }> = {};
let settings: Settings | null = null;
let selected: MoodKey = "sunny";
let busy = false;
let aiAvailable = false;

async function readMeta(): Promise<Record<string, { count: number; at: number }>> {
  try {
    const raw = await nt.storage.get("reportMeta");
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: Record<string, { count: number; at: number }> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (v && typeof v === "object" && typeof (v as { count?: unknown }).count === "number") {
        out[k] = { count: (v as { count: number }).count, at: Number((v as { at?: number }).at) || 0 };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function labels() {
  document.documentElement.lang = nt.context.language;
  $("#title").textContent = "Mood Weather";
  $("#pick").textContent = say().pick;
  $("#note-label").textContent = say().noteLabel;
  note.placeholder = say().notePlaceholder;
  $("#save").textContent = say().save;
  $("#backfill").textContent = say().backfill;
  $("#clear").textContent = say().clearToday;
  $("#stats-title").textContent = say().stats;
  $("#report-title").textContent = say().report;
  ai.textContent = say().aiButton;
}

function renderMoods() {
  const lang = langOf();
  const map = settings?.moodMap;
  $("#moods").replaceChildren(
    ...MOODS.map((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mood${selected === m.key ? " on" : ""}`;
      b.innerHTML = `<span class="ico"></span><span class="nm"></span>`;
      b.querySelector<HTMLElement>(".ico")!.textContent = m.emoji;
      b.querySelector<HTMLElement>(".nm")!.textContent = m.name[lang];
      const entry = map?.[m.key];
      if (entry) b.style.setProperty("--mood-color", `var(--nt-${entry.color})`);
      b.addEventListener("click", () => {
        selected = m.key;
        renderMoods();
      });
      return b;
    }),
  );
}

function renderStats() {
  const t = say();
  const now = new Date();
  const prefix = monthPrefix(now.getFullYear(), now.getMonth() + 1);
  const stats = monthStats(records, prefix);
  const lang = langOf();
  const map = settings?.moodMap;
  const bar = $("#bar");
  bar.replaceChildren(
    ...MOODS.filter((m) => stats.counts[m.key] > 0).map((m) => {
      const i = document.createElement("i");
      i.style.width = `${(stats.counts[m.key] / stats.days) * 100}%`;
      i.style.background = `var(--nt-${map?.[m.key]?.color ?? m.color})`;
      i.textContent = `${m.name[lang]} ${stats.counts[m.key]}`;
      return i;
    }),
  );
  if (!stats.days) {
    const i = document.createElement("i");
    i.style.width = "100%";
    i.textContent = lang === "en" ? "No records yet" : "本月还没有记录";
    bar.append(i);
  }
  const values = [String(stats.days), stats.average === null ? "—" : String(stats.average), String(stats.sunny), String(stats.storm)];
  const captions = [t.days, t.average, t.sunny, t.storm];
  $("#stats").replaceChildren(
    ...values.map((v, i) => {
      const box = document.createElement("div");
      box.className = "stat";
      const n = document.createElement("div");
      n.className = "n";
      n.textContent = v;
      const l = document.createElement("div");
      l.className = "l";
      l.textContent = captions[i];
      box.append(n, l);
      return box;
    }),
  );
  renderReport(stats.days);
}

function renderReport(count: number) {
  const t = say();
  const month = monthKey(new Date());
  const prefix = monthPrefix(new Date().getFullYear(), new Date().getMonth() + 1);
  const text = reports[month] ?? localReport(monthStats(records, prefix), langOf());
  $("#report").textContent = `${t.report}\n${text}`;
  const hint = $("#ai-hint");
  if (!aiAvailable) hint.textContent = t.aiNoModel;
  else if (meta[month] && meta[month].count !== count) hint.textContent = t.stale;
  else hint.textContent = "";
}

function render() {
  labels();
  renderMoods();
  renderStats();
}

$("#save").addEventListener("click", () => {
  void (async () => {
    const t = say();
    await writeMood(dateKey(new Date()), selected, note.value.trim(), "manual");
    records = await readRecords();
    render();
    await nt.ui.toast(t.saved);
  })();
});

$("#clear").addEventListener("click", () => {
  void (async () => {
    const t = say();
    if (!(await nt.ui.confirm(t.clearAsk))) return;
    await clearDay(dateKey(new Date()));
    records = await readRecords();
    note.value = "";
    render();
  })();
});

$("#backfill").addEventListener("click", () => {
  void (async () => {
    const result = (await nt.ui.dialog("log-mood", { title: say().dialogTitle, args: { day: dateKey(new Date()) } })) as
      | { mood: MoodKey; day: string; note?: string }
      | null;
    if (result && MOODS.some((m) => m.key === result.mood)) {
      records = await readRecords();
      render();
    }
  })();
});

ai.addEventListener("click", () => {
  if (busy || !aiAvailable || !settings) return;
  void (async () => {
    const t = say();
    const month = monthKey(new Date());
    const prefix = monthPrefix(new Date().getFullYear(), new Date().getMonth() + 1);
    const stats = monthStats(records, prefix);
    busy = true;
    ai.textContent = t.aiBusy;
    ai.toggleAttribute("disabled", true);
    const outcome = await generateReport({
      records,
      prefix,
      month,
      style: settings.aiStyle,
      count: stats.days,
      reports,
      meta,
    });
    if (outcome.ok && outcome.text) {
      reports = outcome.reports;
      meta = outcome.meta;
    } else if (!outcome.ok) {
      await nt.ui.toast(outcome.message ?? t.aiFailed);
    }
    busy = false;
    render();
  })();
});

void (async () => {
  settings = await readSettings();
  records = await readRecords();
  reports = await readReports();
  meta = await readMeta();
  try {
    aiAvailable = (await nt.ai.available()) !== null;
  } catch {
    aiAvailable = false;
  }
  ai.toggleAttribute("disabled", !aiAvailable);
  await syncMarks(records, settings);
  render();

  // First-run guide: open once. The dialog writes its own mode choices; on close
  // we re-read so we only add onboarded:true and never overwrite what it saved.
  if (!settings.onboarded) {
    await nt.ui.dialog("onboard", { title: say().onbTitle });
    const fresh = await readSettings();
    if (!fresh.onboarded) {
      await writeSettings({ ...fresh, onboarded: true });
    }
    settings = await readSettings();
    render();
  }
})();
nt.on("context", () => render());
