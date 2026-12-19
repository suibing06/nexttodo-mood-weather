// Task menu: right-click any task → "Log mood" → pick a mood → write today's record and close.
import "./style.css";
import { dateKey, MOODS, type MoodKey } from "./mood.ts";
import { readSettings, writeMood } from "./storage.ts";
import { langOf, say } from "./text.ts";

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
const note = $<HTMLTextAreaElement>("#note");
let settings = null as Awaited<ReturnType<typeof readSettings>> | null;

function render() {
  document.documentElement.lang = nt.context.language;
  const t = say();
  const lang = langOf();
  $("#menu-title").textContent = t.menuTitle;
  $("#note-label").textContent = t.noteLabel;
  note.placeholder = t.notePlaceholder;
  $("#moods").replaceChildren(
    ...MOODS.map((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mood";
      b.innerHTML = `<span class="ico"></span><span class="nm"></span>`;
      b.querySelector<HTMLElement>(".ico")!.textContent = m.emoji;
      b.querySelector<HTMLElement>(".nm")!.textContent = m.name[lang];
      const entry = settings?.moodMap[m.key];
      if (entry) b.style.setProperty("--mood-color", `var(--nt-${entry.color})`);
      b.addEventListener("click", () => {
        void (async () => {
          await writeMood(dateKey(new Date()), m.key as MoodKey, note.value.trim(), "menu");
          await nt.ui.toast(`${say().menuSaved} ${m.emoji}${m.name[lang]}`);
          await nt.ui.close();
        })();
      });
      return b;
    }),
  );
}

void (async () => {
  settings = await readSettings();
  render();
})();
