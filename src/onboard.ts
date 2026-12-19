// First-run guide: 3 steps → pick one default trigger (B / A / manual) → close.
// Writes settings immediately (onboarded:true, chosen mode) so closing at any step still finishes.
import "./style.css";
import { defaultSettings, type Settings } from "./mood.ts";
import { readSettings, writeSettings } from "./storage.ts";
import { say } from "./text.ts";

const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;
type Choice = "B" | "A" | "manual";
let step = 0;
let choice: Choice = "B";
let settings: Settings = defaultSettings();

const timeRow = $<HTMLElement>("#ob-time-row");
const obTime = $<HTMLElement & { value: string }>("#ob-time");

function render() {
  document.documentElement.lang = nt.context.language;
  const t = say();
  $("#ob-skip").textContent = t.onbSkip;
  $("#ob-next").textContent = step === 2 ? t.onbDone : t.onbNext;
  $("#ob-time-label").textContent = t.time;
  for (let i = 1; i <= 3; i++) $(`#step${i}`).classList.toggle("on", i - 1 === step);

  if (step === 0) {
    $("#ob-title").textContent = t.onb1Title;
    $("#ob-body").textContent = t.onb1Body;
    $("#ob-choices").replaceChildren();
    timeRow.hidden = true;
  } else if (step === 1) {
    $("#ob-title").textContent = t.onb2Title;
    $("#ob-body").textContent = t.onb2Body;
    const choices: { key: Choice; label: string }[] = [
      { key: "B", label: t.onbChoiceB },
      { key: "A", label: t.onbChoiceA },
      { key: "manual", label: t.onbChoiceManual },
    ];
    $("#ob-choices").replaceChildren(
      ...choices.map((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `choice${choice === c.key ? " on" : ""}`;
        b.textContent = c.label;
        b.addEventListener("click", () => {
          choice = c.key;
          render();
        });
        return b;
      }),
    );
    timeRow.hidden = choice !== "B";
  } else {
    $("#ob-title").textContent = t.onb3Title;
    $("#ob-body").textContent = t.onb3Body;
    $("#ob-choices").replaceChildren();
    timeRow.hidden = true;
  }
}

async function finish(applyChoice: boolean) {
  const modes = settings.modes;
  if (applyChoice) {
    modes.B.on = choice === "B";
    modes.A.on = choice === "A";
    if (choice === "B") {
      const value = obTime.value || "21:00";
      modes.B.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : "21:00";
    }
  }
  // Skipping keeps the defaults (mode B on at 21:00) untouched.
  settings = { ...settings, onboarded: true, modes };
  await writeSettings(settings);
  await nt.ui.close();
}

$("#ob-next").addEventListener("click", () => {
  void (async () => {
    if (step < 2) {
      step += 1;
      render();
    } else {
      await finish(true);
    }
  })();
});
$("#ob-skip").addEventListener("click", () => {
  void (async () => {
    await finish(false);
  })();
});
obTime.addEventListener("change", () => render());

void (async () => {
  settings = await readSettings();
  render();
})();
