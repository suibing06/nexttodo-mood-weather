// Pure helpers for the ten trigger modes. No `nt` access here so node:test can check them.
import {
  MODE_KEYS,
  timeMinutes,
  type Modes,
  type ModeKey,
  type Records,
  type Triggered,
} from "./mood.ts";

/** A completion object as `nt.data().completions` gives it (only fields we read). */
export type CompletionLike = { task_id: string; due: string; done: string; again: number; deleted?: boolean };
/** A task as `nt.data().tasks` gives it (only fields we read). `status` is the derived state. */
export type TaskLike = {
  id: string;
  done_at: number | null;
  dropped?: boolean;
  due: { date: string } | null;
  status?: "ready" | "waiting" | "paused" | "done" | "dropped";
};

/** Stable pseudo-random in [0,1) from a string+number seed (FNV-1a). Never uses Math.random. */
export function seeded(seed: string): number {
  let h = 0x811c9dc5;
  for (const ch of seed) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  return (h >>> 0) / 0x100000000;
}

/** A minute in [from,to] chosen deterministically from the day. Wraps past midnight when to<from. */
export function randomMinute(day: string, from: string, to: string): number {
  const a = timeMinutes(from);
  let b = timeMinutes(to);
  if (b <= a) b += 24 * 60; // window crosses midnight
  const span = Math.max(1, b - a);
  return (a + Math.floor(seeded(`${day}|${from}|${to}`) * span)) % (24 * 60);
}

/** Completions whose `done` day equals `day`, not deleted. */
export function doneOn(completions: readonly CompletionLike[], day: string): number {
  return completions.filter((c) => !c.deleted && c.done.slice(0, 10) === day).length;
}

/** Whether task `id` was completed on `day` (event or a completion record). */
export function taskDoneOn(id: string, completions: readonly CompletionLike[], day: string): boolean {
  if (id === "") return false;
  return completions.some((c) => !c.deleted && c.task_id === id && c.done.slice(0, 10) === day);
}

/** Tasks relevant to a day: due that day or earlier and not dropped. */
function relevant(tasks: readonly TaskLike[], day: string): TaskLike[] {
  return tasks.filter((t) => !t.dropped && t.due !== null && t.due.date <= day);
}

function isDone(t: TaskLike): boolean {
  return t.status === "done" || t.status === "dropped" || t.done_at !== null;
}

/** Mode C: every task due on/before `day` is done (and there is at least one). */
export function lastTaskDone(tasks: readonly TaskLike[], day: string): boolean {
  const list = relevant(tasks, day);
  return list.length > 0 && list.every(isDone);
}

/** Mode D: at least `count` tasks were completed on `day`. */
export function reachedCount(completions: readonly CompletionLike[], day: string, count: number): boolean {
  return doneOn(completions, day) >= count;
}

/** Mode E: at least one relevant task is overdue (due before `day`, still open). */
export function hasOverdue(tasks: readonly TaskLike[], day: string): boolean {
  return relevant(tasks, day).some((t) => t.due!.date < day && !isDone(t));
}

/** Haversine distance in km between two lat/lon pairs. */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Mode I: within 2 km of the remembered place (location is ~1km precise). */
export function nearPlace(lat: number, lon: number, homeLat: number | null, homeLon: number | null): boolean {
  if (homeLat === null || homeLon === null) return false;
  return distanceKm(lat, lon, homeLat, homeLon) <= 2;
}

/** Whether a mode already fired today. */
export function alreadyFired(triggered: Triggered, day: string, mode: ModeKey): boolean {
  return typeof triggered[day]?.[mode] === "number";
}

/** Only these modes depend on `read` (task/completion data). */
export function needsRead(modes: Modes): ModeKey[] {
  return (["A", "C", "D", "E", "J"] as const).filter((k) => modes[k].on);
}

/** True when a record already exists for the day: all modes stay quiet then. */
export function hasRecord(records: Records, day: string): boolean {
  return Object.prototype.hasOwnProperty.call(records, day);
}

/** Was yesterday recorded but today not — mode F's "about to break the streak" case. */
export function streakAtRisk(records: Records, yesterday: string, today: string): boolean {
  return hasRecord(records, yesterday) && !hasRecord(records, today);
}

/** Is today a Sunday (mode H weekly) or the last day of the month (monthly)? */
export function isReviewDay(today: Date, at: string, nowMinutes: number, mode: "weekly" | "monthly"): boolean {
  const [h, m] = at.split(":").map(Number);
  const target = (h || 0) * 60 + (m || 0);
  if (Math.abs(nowMinutes - target) > 60) return false;
  if (mode === "weekly") return today.getDay() === 0;
  const next = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return today.getDate() === next.getDate();
}

/** Mark a mode as fired today (returns a new object). */
export function markFired(triggered: Triggered, day: string, mode: ModeKey, at: number): Triggered {
  return { ...triggered, [day]: { ...(triggered[day] ?? {}), [mode]: at } };
}

/** All on-mode keys, in stable order. */
export function activeModes(modes: Modes): ModeKey[] {
  return MODE_KEYS.filter((k) => modes[k].on);
}
