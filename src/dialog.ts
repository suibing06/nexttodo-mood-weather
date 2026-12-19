// 6-choice mood dialog. Opened by notification tap, the page's backfill button, or elsewhere.
// Closes with {mood, day, note} or null (cancel).
import "./style.css";
import { dateKey, MOODS, type MoodKey } from "./mood.ts";
import { readSettings, writeMood } from "./storage.ts";
import { langOf, say } from "./text.ts";

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const note = $<HTMLTextAreaElement>("#note");

const args = (nt.context.args ?? {}) as { day?: string; mood?: string };
let day = typeof args.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.day) ? args.day : dateKey(new Date());
let selected: MoodKey = MOODS.some((m) => m.key === args.mood) ? (args.mood as MoodKey) : "sunny";
let settings = null as Awaited<ReturnType<typeof readSettings>> | null;

function render() {
  document.documentElement.lang = nt.context.language;
  const t = say();
  const lang = langOf();
  $("#note-label").textContent = t.noteLabel;
  note.placeholder = t.notePlaceholder;
  $("#day-label").textContent = t.dayLabel;
  $("#day").textContent = day;
  $("#cancel").textContent = t.cancel;
  $("#log").textContent = t.logIt;
  $("#moods").replaceChildren(
    ...MOODS.map((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mood${selected === m.key ? " on" : ""}`;
      b.innerHTML = `<span class="ico"></span><span class="nm"></span>`;
      b.querySelector<HTMLElement>(".ico")!.textContent = m.emoji;
      b.querySelector<HTMLElement>(".nm")!.textContent = m.name[lang];
      const entry = settings?.moodMap[m.key];
      if (entry) b.style.setProperty("--mood-color", `var(--nt-${entry.color})`);
      b.addEventListener("click", () => {
        selected = m.key;
        render();
      });
      return b;
    }),
  );
}

$("#day").addEventListener("click", () => {
  void (async () => {
    const picked = await nt.ui.pickDate();
    if (picked) {
      day = picked;
      render();
    }
  })();
});
$("#cancel").addEventListener("click", () => void nt.ui.close());
$("#log").addEventListener("click", () => {
  void (async () => {
    await writeMood(day, selected, note.value.trim(), "dialog");
    await nt.ui.toast(say().saved);
    await nt.ui.close({ mood: selected, day, note: note.value.trim() });
  })();
});

void (async () => {
  settings = await readSettings();
  render();
})();
