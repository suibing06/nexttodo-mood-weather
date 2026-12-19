// Background: ten trigger modes, notification callbacks and no-repeat guards.
// Every decision uses pure helpers from triggers.ts; writes stay batched and capped.
import { dateKey, timeMinutes, type ModeKey, type Records, type Settings } from "./mood.ts";
import {
  activeModes,
  alreadyFired,
  doneOn,
  hasOverdue,
  hasRecord,
  isReviewDay,
  lastTaskDone,
  markFired,
  nearPlace,
  randomMinute,
  reachedCount,
  streakAtRisk,
  taskDoneOn,
  type CompletionLike,
  type TaskLike,
} from "./triggers.ts";
import { readRecords, readSettings, readTriggered, writeMood, writeTriggered } from "./storage.ts";
import { say } from "./text.ts";

const ID = "mood-daily";
const CHECK_MS = 60 * 1000;

/** Local time (not toISOString) at `minutesOfDay`, or a minute from now if already past. */
function soonAt(minutesOfDay: number | null): number {
  const now = new Date();
  if (minutesOfDay === null) return now.getTime() + 60 * 1000;
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(minutesOfDay / 60), minutesOfDay % 60, 0, 0).getTime();
  return at > now.getTime() ? at : now.getTime() + 60 * 1000;
}

async function cancel() {
  try {
    await nt.notify.cancel(ID);
  } catch {
    // Nothing scheduled.
  }
}

/** Ask the user to log a mood, with two quick buttons. */
async function ask(minutesOfDay: number | null, custom?: { title: string; body: string }): Promise<void> {
  if (!nt.context.can.notify) return;
  const t = say();
  try {
    await nt.notify.schedule({
      id: ID,
      at: soonAt(minutesOfDay),
      title: custom?.title ?? t.notifyTitle,
      body: custom?.body ?? t.notifyBody,
      actions: [
        { action: "sunny", title: t.actionSunny },
        { action: "rain", title: t.actionRain },
      ],
      card: false,
    });
  } catch {
    // Rate limit or unsupported device: the page still works without notifications.
  }
}

/** read-only modes need data(); degrade to empty lists on any failure. */
async function readData(): Promise<{ tasks: TaskLike[]; completions: CompletionLike[] }> {
  try {
    const d = await nt.data();
    return { tasks: d.tasks as unknown as TaskLike[], completions: d.completions as unknown as CompletionLike[] };
  } catch {
    return { tasks: [], completions: [] };
  }
}

type Hit = { key: ModeKey; notifyAt: number | null; custom?: { title: string; body: string } };

/** Mode J: one AI-personalized question per day, falling back to the plain wording. */
async function aiAsk(done: number): Promise<{ title: string; body: string }> {
  const t = say();
  const fallback = { title: t.askTitle, body: t.askBody };
  try {
    if ((await nt.ai.available()) === null) return fallback;
    const answer = await nt.ai.complete({
      system:
        "你是一位温和的心情记录助手。用一句简短的中文（20字以内）问用户此刻的心情，要结合用户今天完成的事项数量，但不诊断心理疾病、不用复杂词。只输出这句提问本身。",
      messages: [{ role: "user", content: `今天完成了 ${done} 件事。` }],
      json: false,
    });
    const body = answer.text.trim().split("\n")[0].slice(0, 40);
    return body ? { title: t.askTitle, body } : fallback;
  } catch {
    return fallback;
  }
}

/** First mode that should fire today, or null. Pure w.r.t. the inputs it is handed. */
function decide(
  modes: ModeKey[],
  settings: Settings,
  data: { tasks: TaskLike[]; completions: CompletionLike[] },
  day: string,
  now: Date,
  nowMin: number,
  records: Records,
  t: ReturnType<typeof say>,
): Hit | null {
  for (const k of modes) {
    let notifyAt: number | null = null;
    let custom: { title: string; body: string } | undefined;
    let hit = false;
    switch (k) {
      case "A":
        hit = Boolean(settings.modes.A.taskId && taskDoneOn(settings.modes.A.taskId, data.completions, day));
        break;
      case "B":
        hit = Math.abs(nowMin - timeMinutes(settings.modes.B.time)) <= 2;
        notifyAt = timeMinutes(settings.modes.B.time);
        break;
      case "C":
        hit = lastTaskDone(data.tasks, day);
        break;
      case "D":
        hit = reachedCount(data.completions, day, settings.modes.D.count);
        break;
      case "E":
        hit = hasOverdue(data.tasks, day);
        break;
      case "F": {
        const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        hit = nowMin >= settings.modes.F.hour * 60 && streakAtRisk(records, dateKey(yesterday), day);
        notifyAt = settings.modes.F.hour * 60;
        break;
      }
      case "G": {
        const minute = randomMinute(day, settings.modes.G.from, settings.modes.G.to);
        hit = nowMin === minute;
        notifyAt = minute;
        break;
      }
      case "H":
        hit =
          isReviewDay(now, settings.modes.H.at, nowMin, "weekly") ||
          isReviewDay(now, settings.modes.H.at, nowMin, "monthly");
        custom = { title: t.reviewTitle, body: t.reviewBody };
        notifyAt = timeMinutes(settings.modes.H.at);
        break;
      case "I":
        // location is async; handled in tick() before calling decide()
        hit = false;
        break;
      case "J":
        hit = nowMin >= timeMinutes(settings.modes.J.time) && doneOn(data.completions, day) > 0;
        custom = { title: t.askTitle, body: t.askBody };
        notifyAt = timeMinutes(settings.modes.J.time);
        break;
    }
    if (hit) return { key: k, notifyAt, custom };
  }
  return null;
}

async function tick() {
  if (!nt.context.can.notify) return;
  const t = say();
  const now = new Date();
  const day = dateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const settings: Settings = await readSettings();
  const records = await readRecords();
  const triggered = await readTriggered();

  if (hasRecord(records, day) || activeModes(settings.modes).length === 0) {
    await cancel();
    return;
  }

  const modes = activeModes(settings.modes).filter((k) => !alreadyFired(triggered, day, k));
  if (modes.length === 0) return;

  const usesData = modes.some((k) => k === "A" || k === "C" || k === "D" || k === "E" || k === "J");
  const data = usesData ? await readData() : { tasks: [] as TaskLike[], completions: [] as CompletionLike[] };

  // Mode I needs an async location read; resolve it up front and pass a flag to decide().
  let nearHome = false;
  if (modes.includes("I") && nt.context.can.location && settings.modes.I.lat !== null) {
    try {
      const loc = await nt.device.location();
      nearHome = nearPlace(loc.latitude, loc.longitude, settings.modes.I.lat, settings.modes.I.lon);
    } catch {
      // Permission denied: leave off quietly.
    }
  }

  let hit = decide(modes, settings, data, day, now, nowMin, records, t);
  if (!hit && nearHome && modes.includes("I")) hit = { key: "I", notifyAt: null };

  if (hit) {
    const custom = hit.key === "J" ? await aiAsk(doneOn(data.completions, day)) : hit.custom;
    await ask(hit.notifyAt, custom);
    await writeTriggered(markFired(triggered, day, hit.key, Date.now()));
  }
}

nt.on("notification", ({ id, action }) => {
  if (id !== ID) return;
  void (async () => {
    if (action === "sunny" || action === "rain") {
      await writeMood(dateKey(new Date()), action, "", "notify");
    }
    await cancel();
  })();
});

// Mode A also listens to the live event so it reacts at once, then guards by the day table.
nt.on("task.completed", (task) => {
  void (async () => {
    const settings = await readSettings();
    if (!settings.modes.A.on || settings.modes.A.taskId !== task.id) return;
    const day = dateKey(new Date());
    const records = await readRecords();
    const triggered = await readTriggered();
    if (hasRecord(records, day) || alreadyFired(triggered, day, "A")) return;
    await ask(null);
    await writeTriggered(markFired(triggered, day, "A", Date.now()));
  })();
});

nt.on("changed", () => void tick());
nt.on("context", () => void tick());

void tick();
window.setInterval(() => void tick(), CHECK_MS);
