// Settings: report tone + ten trigger modes, each with its own switch and parameters.
import "./style.css";
import { timeMinutes, type Modes, type ModeKey, type Settings } from "./mood.ts";
import { readSettings, writeSettings } from "./storage.ts";
import { say } from "./text.ts";

type NtSwitch = HTMLElement & { checked: boolean };
const $ = <T extends HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;

let draft: Settings | null = null;
const label = (k: ModeKey): string =>
  say()[
    ({ A: "modeA", B: "modeB", C: "modeC", D: "modeD", E: "modeE", F: "modeF", G: "modeG", H: "modeH", I: "modeI", J: "modeJ" } as const)[k]
  ];
const hint = (k: ModeKey): string =>
  say()[
    ({ A: "hintA", B: "hintB", C: "hintC", D: "hintD", E: "hintE", F: "hintF", G: "hintG", H: "hintH", I: "hintI", J: "hintJ" } as const)[k]
  ];

function row(id: string, text: string, sub: string, checked: boolean, extra: HTMLElement[] = []): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "mode-row";
  const head = document.createElement("nt-row");
  const title = document.createElement("span");
  title.textContent = text;
  const subEl = document.createElement("span");
  subEl.slot = "sub";
  subEl.textContent = sub;
  const sw = document.createElement("nt-switch") as NtSwitch;
  sw.slot = "end";
  sw.id = id;
  sw.checked = checked;
  head.append(title, subEl, sw);
  wrap.append(head, ...extra);
  return wrap;
}

function timeExtra(id: string, value: string, caption: string): HTMLElement {
  const el = document.createElement("label");
  el.className = "field mode-extra";
  const span = document.createElement("span");
  span.className = "field-label";
  span.textContent = caption;
  const input = document.createElement("input");
  input.type = "time";
  input.id = id;
  input.value = value;
  el.append(span, input);
  return el;
}

function numExtra(id: string, value: number, caption: string): HTMLElement {
  const el = document.createElement("label");
  el.className = "field mode-extra";
  const span = document.createElement("span");
  span.className = "field-label";
  span.textContent = caption;
  const input = document.createElement("input");
  input.type = "number";
  input.min = "1";
  input.max = "99";
  input.id = id;
  input.value = String(value);
  el.append(span, input);
  return el;
}

function buttonExtra(id: string, caption: string): HTMLElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ghost-btn mode-extra";
  b.id = id;
  b.textContent = caption;
  return b;
}

function render() {
  const t = say();
  const s = draft;
  if (!s) return;
  document.documentElement.lang = nt.context.language;
  $("#settings-title").textContent = t.settingsTitle;
  $("#style-label").textContent = t.style;
  $("#gentle").textContent = t.gentle;
  $("#roast").textContent = t.roast;
  $("#save").textContent = t.saveSettings;
  $("#modes-title").textContent = t.modesTitle;
  $("#modes-sub").textContent = t.modesSub;
  $("#notify-note").textContent = nt.context.can.notify ? "" : t.reminderUnsupported;
  $("#gentle").classList.toggle("on", s.aiStyle === "gentle");
  $("#roast").classList.toggle("on", s.aiStyle === "roast");

  const m = s.modes;
  const canNotify = nt.context.can.notify;
  const canLocate = nt.context.can.location;
  const rows: HTMLElement[] = [];
  rows.push(row("swA", label("A"), hint("A"), m.A.on, [buttonExtra("pickA", m.A.taskId ? t.pickedTask : t.pickTask)]));
  rows.push(row("swB", label("B"), hint("B"), m.B.on && canNotify, [timeExtra("timeB", m.B.time, t.time)]));
  rows.push(row("swC", label("C"), hint("C"), m.C.on));
  rows.push(row("swD", label("D"), hint("D"), m.D.on, [numExtra("countD", m.D.count, t.countLabel)]));
  rows.push(row("swE", label("E"), hint("E"), m.E.on));
  rows.push(row("swF", label("F"), hint("F"), m.F.on && canNotify, [timeExtra("atF", `${String(m.F.hour).padStart(2, "0")}:00`, t.atLabel)]));
  rows.push(row("swG", label("G"), hint("G"), m.G.on && canNotify, [
    timeExtra("fromG", m.G.from, t.fromLabel),
    timeExtra("toG", m.G.to, t.toLabel),
  ]));
  rows.push(row("swH", label("H"), hint("H"), m.H.on && canNotify, [timeExtra("atH", m.H.at, t.atLabel)]));
  rows.push(row("swI", label("I"), hint("I"), m.I.on && canLocate, [buttonExtra("pickI", m.I.lat !== null ? t.homeSet : t.useHome)]));
  rows.push(row("swJ", label("J"), hint("J"), m.J.on && canNotify, [timeExtra("timeJ", m.J.time, t.time)]));
  $("#modes").replaceChildren(...rows);

  // Disable switches whose device capability is missing.
  (<NtSwitch>$("#swB")).toggleAttribute("disabled", !canNotify);
  (<NtSwitch>$("#swF")).toggleAttribute("disabled", !canNotify);
  (<NtSwitch>$("#swG")).toggleAttribute("disabled", !canNotify);
  (<NtSwitch>$("#swH")).toggleAttribute("disabled", !canNotify);
  (<NtSwitch>$("#swJ")).toggleAttribute("disabled", !canNotify);
  (<NtSwitch>$("#swI")).toggleAttribute("disabled", !canLocate);
}

function collect(): Settings {
  const s = draft!;
  const m: Modes = {
    A: { on: (<NtSwitch>$("#swA")).checked, taskId: s.modes.A.taskId },
    B: { on: (<NtSwitch>$("#swB")).checked, time: $<HTMLInputElement>("#timeB").value || s.modes.B.time },
    C: { on: (<NtSwitch>$("#swC")).checked },
    D: { on: (<NtSwitch>$("#swD")).checked, count: Number($<HTMLInputElement>("#countD").value) || s.modes.D.count },
    E: { on: (<NtSwitch>$("#swE")).checked },
    F: { on: (<NtSwitch>$("#swF")).checked, hour: Math.floor(timeMinutes($<HTMLInputElement>("#atF").value || "20:00") / 60) },
    G: { on: (<NtSwitch>$("#swG")).checked, from: $<HTMLInputElement>("#fromG").value || s.modes.G.from, to: $<HTMLInputElement>("#toG").value || s.modes.G.to },
    H: { on: (<NtSwitch>$("#swH")).checked, at: $<HTMLInputElement>("#atH").value || s.modes.H.at },
    I: { on: (<NtSwitch>$("#swI")).checked, lat: s.modes.I.lat, lon: s.modes.I.lon },
    J: { on: (<NtSwitch>$("#swJ")).checked, time: $<HTMLInputElement>("#timeJ").value || s.modes.J.time },
  };
  return { ...s, modes: m };
}

$("#gentle").addEventListener("click", () => { if (draft) { draft = { ...draft, aiStyle: "gentle" }; render(); } });
$("#roast").addEventListener("click", () => { if (draft) { draft = { ...draft, aiStyle: "roast" }; render(); } });

$("#modes").addEventListener("click", (event) => {
  const el = event.target as HTMLElement;
  if (!draft) return;
  if (el.id === "pickA") {
    void (async () => {
      const id = await nt.ui.pickTask();
      if (id) {
        draft = { ...draft, modes: { ...draft.modes, A: { ...draft.modes.A, taskId: id } } };
        render();
      }
    })();
  } else if (el.id === "pickI") {
    void (async () => {
      try {
        const loc = await nt.device.location();
        draft = {
          ...draft,
          modes: { ...draft.modes, I: { ...draft.modes.I, lat: loc.latitude, lon: loc.longitude } },
        };
        render();
      } catch {
        await nt.ui.toast(say().locationDenied);
      }
    })();
  }
});
$("#modes").addEventListener("change", () => {
  if (!draft) return;
  draft = collect();
});

$("#save").addEventListener("click", () => {
  void (async () => {
    const t = say();
    if (!draft) return;
    try {
      const next = collect();
      await writeSettings(next);
      draft = next;
      await nt.ui.toast(t.savedSettings);
    } catch {
      await nt.ui.toast(t.saveFailedSettings);
    }
  })();
});

void (async () => {
  draft = await readSettings();
  render();
})();
nt.on("context", () => render());
