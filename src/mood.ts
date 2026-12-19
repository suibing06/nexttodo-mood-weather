// Pure model for the mood weather: mappings, defaults, settings, stats and report text.
// Everything here is side-effect free so it can be unit-tested with node:test.
export type MoodKey = "sunny" | "cloudy" | "windy" | "rain" | "storm" | "snow";
export type MoodColor = "primary" | "error" | "warn" | "neutral";
export type Mood = {
  key: MoodKey;
  name: { zh: string; en: string };
  emoji: string;
  mark: string;
  color: MoodColor;
  score: number;
};

export const MOODS: readonly Mood[] = [
  { key: "sunny", name: { zh: "晴", en: "Sunny" }, emoji: "☀️", mark: "☀晴", color: "primary", score: 5 },
  { key: "cloudy", name: { zh: "多云", en: "Cloudy" }, emoji: "⛅", mark: "☁阴", color: "neutral", score: 4 },
  { key: "windy", name: { zh: "刮风", en: "Windy" }, emoji: "🌬️", mark: "🌬风", color: "neutral", score: 3 },
  { key: "rain", name: { zh: "小雨", en: "Rain" }, emoji: "🌧️", mark: "🌧雨", color: "warn", score: 2 },
  { key: "storm", name: { zh: "暴雨", en: "Storm" }, emoji: "⛈️", mark: "⛈暴", color: "error", score: 1 },
  { key: "snow", name: { zh: "雪", en: "Snow" }, emoji: "❄️", mark: "❄雪", color: "primary", score: 3 },
];
export const MOOD_BY_KEY = new Map(MOODS.map((m) => [m.key, m] as const));
export const VALID_COLORS: readonly MoodColor[] = ["primary", "error", "warn", "neutral"];

/** Where a mood record came from. */
export type MoodSource = "manual" | "menu" | "dialog" | "notify" | "task" | "location" | "ai";
export type MoodRecord = { mood: MoodKey; note?: string; at: number; source: MoodSource };
export type Records = Record<string, MoodRecord>;

/** The ten trigger modes A–J. */
export type ModeKey = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J";
export const MODE_KEYS: readonly ModeKey[] = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

/** Per-mode switches and parameters. Every field is optional in storage and defaults here. */
export type Modes = {
  A: { on: boolean; taskId: string | null };
  B: { on: boolean; time: string };
  C: { on: boolean };
  D: { on: boolean; count: number };
  E: { on: boolean };
  F: { on: boolean; hour: number };
  G: { on: boolean; from: string; to: string };
  H: { on: boolean; at: string };
  I: { on: boolean; lat: number | null; lon: number | null };
  J: { on: boolean; time: string };
};

export type MoodMapEntry = { mark: string; color: MoodColor };

/** Full settings. On first run only B is on (21:00); the rest are off and configured in settings. */
export type Settings = {
  onboarded: boolean;
  modes: Modes;
  aiStyle: "gentle" | "roast";
  moodMap: Record<MoodKey, MoodMapEntry>;
};

export type Reports = Record<string, string>;
/** Per-day, per-mode guard so each mode fires at most once a day. */
export type Triggered = Record<string, Partial<Record<ModeKey, number>>>;

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function defaultMoodMap(): Record<MoodKey, MoodMapEntry> {
  return Object.fromEntries(MOODS.map((m) => [m.key, { mark: m.mark, color: m.color }])) as Record<MoodKey, MoodMapEntry>;
}

export function defaultModes(): Modes {
  return {
    A: { on: false, taskId: null },
    B: { on: true, time: "21:00" },
    C: { on: false },
    D: { on: false, count: 3 },
    E: { on: false },
    F: { on: false, hour: 20 },
    G: { on: false, from: "19:00", to: "22:00" },
    H: { on: false, at: "20:00" },
    I: { on: false, lat: null, lon: null },
    J: { on: false, time: "20:30" },
  };
}

export const defaultSettings = (): Settings => ({
  onboarded: false,
  modes: defaultModes(),
  aiStyle: "gentle",
  moodMap: defaultMoodMap(),
});

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));
const num = (v: unknown, fallback: number, lo: number, hi: number): number =>
  typeof v === "number" && Number.isFinite(v) ? clamp(v, lo, hi) : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === "boolean" ? v : fallback);
const time = (v: unknown, fallback: string): string => (typeof v === "string" && TIME_RE.test(v) ? v : fallback);

function normalizeMoodMap(raw: unknown): Record<MoodKey, MoodMapEntry> {
  const out = defaultMoodMap();
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const m of MOODS) {
    const v = (raw as Record<string, unknown>)[m.key];
    if (v === null || typeof v !== "object" || Array.isArray(v)) continue;
    const entry = v as Record<string, unknown>;
    if (typeof entry.mark === "string" && Array.from(entry.mark).length >= 1 && Array.from(entry.mark).length <= 4) {
      out[m.key].mark = entry.mark;
    }
    if (typeof entry.color === "string" && VALID_COLORS.includes(entry.color as MoodColor)) {
      out[m.key].color = entry.color as MoodColor;
    }
  }
  return out;
}

function normalizeModes(raw: unknown): Modes {
  const out = defaultModes();
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return out;
  const v = raw as Record<string, unknown>;
  const group = (key: ModeKey): Record<string, unknown> => {
    const g = v[key];
    return g !== null && typeof g === "object" && !Array.isArray(g) ? (g as Record<string, unknown>) : {};
  };
  const a = group("A");
  out.A = { on: bool(a.on, out.A.on), taskId: typeof a.taskId === "string" ? a.taskId : null };
  out.B = { on: bool(group("B").on, out.B.on), time: time(group("B").time, out.B.time) };
  out.C = { on: bool(group("C").on, out.C.on) };
  out.D = { on: bool(group("D").on, out.D.on), count: num(group("D").count, out.D.count, 1, 99) };
  out.E = { on: bool(group("E").on, out.E.on) };
  out.F = { on: bool(group("F").on, out.F.on), hour: Math.round(num(group("F").hour, out.F.hour, 0, 23)) };
  const g = group("G");
  out.G = { on: bool(g.on, out.G.on), from: time(g.from, out.G.from), to: time(g.to, out.G.to) };
  out.H = { on: bool(group("H").on, out.H.on), at: time(group("H").at, out.H.at) };
  const i = group("I");
  out.I = {
    on: bool(i.on, out.I.on),
    lat: typeof i.lat === "number" && Number.isFinite(i.lat) ? i.lat : null,
    lon: typeof i.lon === "number" && Number.isFinite(i.lon) ? i.lon : null,
  };
  out.J = { on: bool(group("J").on, out.J.on), time: time(group("J").time, out.J.time) };
  return out;
}

/** Bad fields fall back to defaults one by one; a broken value never crashes the page. */
export function normalizeSettings(raw: unknown): Settings {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return defaultSettings();
  const v = raw as Record<string, unknown>;
  return {
    onboarded: v.onboarded === true,
    modes: normalizeModes(v.modes),
    aiStyle: v.aiStyle === "roast" ? "roast" : "gentle",
    moodMap: normalizeMoodMap(v.moodMap),
  };
}

/** Bad entries are dropped instead of crashing the page. Older records without `source` are accepted. */
export function normalizeRecords(raw: unknown): Records {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Records = {};
  for (const [day, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || value === null || typeof value !== "object" || Array.isArray(value)) continue;
    const v = value as Record<string, unknown>;
    if (typeof v.mood !== "string" || !MOOD_BY_KEY.has(v.mood as MoodKey)) continue;
    const source: MoodSource =
      typeof v.source === "string" && ["manual", "menu", "dialog", "notify", "task", "location", "ai"].includes(v.source)
        ? (v.source as MoodSource)
        : "manual";
    out[day] = {
      mood: v.mood as MoodKey,
      note: typeof v.note === "string" ? v.note : undefined,
      at: typeof v.at === "number" && Number.isFinite(v.at) ? v.at : Date.now(),
      source,
    };
  }
  return out;
}

export function normalizeTriggered(raw: unknown): Triggered {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Triggered = {};
  for (const [day, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || value === null || typeof value !== "object" || Array.isArray(value)) continue;
    const entry: Partial<Record<ModeKey, number>> = {};
    for (const key of MODE_KEYS) {
      const at = (value as Record<string, unknown>)[key];
      if (typeof at === "number" && Number.isFinite(at)) entry[key] = at;
    }
    out[day] = entry;
  }
  return out;
}

export const pad = (n: number): string => String(n).padStart(2, "0");
export const dateKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const monthKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const monthPrefix = (year: number, month: number): string => `${year}-${pad(month)}-`;
export const daysInMonth = (year: number, month: number): number => new Date(year, month, 0).getDate();
export const timeMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
export const minutesTime = (minutes: number): string => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;

export type MonthStats = {
  days: number;
  average: number | null;
  sunny: number;
  storm: number;
  counts: Record<MoodKey, number>;
};

export function monthStats(records: Records, prefix: string): MonthStats {
  const counts = Object.fromEntries(MOODS.map((m) => [m.key, 0])) as Record<MoodKey, number>;
  let total = 0;
  let sum = 0;
  for (const [day, record] of Object.entries(records)) {
    if (!day.startsWith(prefix)) continue;
    counts[record.mood] += 1;
    total += 1;
    sum += MOOD_BY_KEY.get(record.mood)?.score ?? 0;
  }
  return {
    days: total,
    average: total ? Math.round((sum / total) * 10) / 10 : null,
    sunny: counts.sunny,
    storm: counts.storm,
    counts,
  };
}

/** Compact text sent to the AI: date, mood and a truncated note. */
export function aiSummary(records: Records, prefix: string, noteLimit = 120): string {
  const lines = Object.keys(records)
    .filter((day) => day.startsWith(prefix))
    .sort()
    .map((day) => {
      const r = records[day];
      const name = MOOD_BY_KEY.get(r.mood)?.name.zh ?? r.mood;
      const note = r.note?.trim().slice(0, noteLimit);
      return `${day} ${name}${note ? ` ${note}` : ""}`;
    });
  return lines.join("\n").slice(0, 6000);
}

/** Offline fallback report built from local stats; no AI needed. */
export function localReport(stats: MonthStats, lang: "zh" | "en"): string {
  if (lang === "en") {
    const base = `This month has ${stats.days} logged ${stats.days === 1 ? "day" : "days"}.`;
    if (!stats.days) return `${base} Pick a weather for today to begin.`;
    if (stats.storm > stats.sunny) return `${base} Stormy days outnumber sunny ones. Maybe give yourself a slower day.`;
    if (stats.sunny > stats.storm * 2) return `${base} Sunny days lead the way — keep that rhythm going.`;
    return `${base} A mix of sun and rain is a normal, real month.`;
  }
  if (!stats.days) return "本月还没有记录。点一个天气，给今天标个记号吧。";
  if (stats.storm > stats.sunny) return `本月记录了 ${stats.days} 天。暴风雨比晴天多，最近是不是有点累？给自己放个假。`;
  if (stats.sunny > stats.storm * 2) return `本月记录了 ${stats.days} 天。晴天明显多于暴风雨，状态不错，保持住。`;
  return `本月记录了 ${stats.days} 天。天气起伏正常，有晴有雨才是真实的生活。`;
}
