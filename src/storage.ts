// Storage, calendar marks and trigger guards. Storage and marks need no permission.
import type { Mark } from "@nexttodo/plugin";
import {
  dateKey,
  MOOD_BY_KEY,
  normalizeRecords,
  normalizeSettings,
  normalizeTriggered,
  defaultSettings,
  type MoodKey,
  type MoodRecord,
  type MoodSource,
  type Records,
  type Reports,
  type Settings,
  type Triggered,
} from "./mood.ts";

export const KEYS = {
  records: "records",
  settings: "settings",
  reports: "reports",
  triggered: "triggered",
  reportMeta: "reportMeta",
} as const;

export async function readRecords(): Promise<Records> {
  try {
    return normalizeRecords(await nt.storage.get(KEYS.records));
  } catch {
    return {};
  }
}
export async function writeRecords(records: Records): Promise<void> {
  await nt.storage.set(KEYS.records, records);
}
export async function readSettings(): Promise<Settings> {
  try {
    return normalizeSettings(await nt.storage.get(KEYS.settings));
  } catch {
    return defaultSettings();
  }
}
export async function writeSettings(settings: Settings): Promise<void> {
  await nt.storage.set(KEYS.settings, settings);
}
export async function readReports(): Promise<Reports> {
  try {
    const raw = await nt.storage.get(KEYS.reports);
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: Reports = {};
    for (const [month, text] of Object.entries(raw as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}$/.test(month) && typeof text === "string") out[month] = text;
    }
    return out;
  } catch {
    return {};
  }
}
export async function writeReports(reports: Reports): Promise<void> {
  await nt.storage.set(KEYS.reports, reports);
}
export async function readTriggered(): Promise<Triggered> {
  try {
    return normalizeTriggered(await nt.storage.get(KEYS.triggered));
  } catch {
    return {};
  }
}
export async function writeTriggered(triggered: Triggered): Promise<void> {
  await nt.storage.set(KEYS.triggered, triggered);
}

/** One batched call keeps recent days in sync with the host calendar, using the user's moodMap. */
export async function syncMarks(records: Records, settings: Settings, today: Date = new Date()): Promise<void> {
  const marks: Record<string, Mark | null> = {};
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  for (let i = 0; i < 30; i++) {
    const day = dateKey(d);
    const record = records[day];
    const entry = record ? settings.moodMap[record.mood] : undefined;
    marks[day] = entry ? { text: entry.mark, color: entry.color } : null;
    d.setDate(d.getDate() - 1);
  }
  await nt.marks.set(marks);
}

/** Write a mood, mark its day on the host calendar and keep the trigger guard clean. */
export async function writeMood(
  day: string,
  mood: MoodKey,
  note: string,
  source: MoodSource = "manual",
): Promise<void> {
  const records = await readRecords();
  const settings = await readSettings();
  const record: MoodRecord = { mood, at: Date.now(), source };
  if (note) record.note = note;
  records[day] = record;
  await writeRecords(records);
  const entry = settings.moodMap[mood] ?? MOOD_BY_KEY.get(mood)!;
  await nt.marks.set(day, { text: entry.mark, color: entry.color });
}
/** Alias used by some callers. */
export const recordMood = writeMood;

export async function clearDay(day: string): Promise<void> {
  const records = await readRecords();
  if (records[day]) {
    delete records[day];
    await writeRecords(records);
  }
  await nt.marks.set(day, null);
}
