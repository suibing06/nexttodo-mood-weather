import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  aiSummary,
  defaultSettings,
  localReport,
  MOODS,
  monthStats,
  normalizeRecords,
  normalizeSettings,
  normalizeTriggered,
  timeMinutes,
  minutesTime,
  VALID_COLORS,
} from "../src/mood.ts";
import {
  doneOn,
  hasOverdue,
  hasRecord,
  lastTaskDone,
  markFired,
  nearPlace,
  randomMinute,
  reachedCount,
  seeded,
  streakAtRisk,
  taskDoneOn,
} from "../src/triggers.ts";

describe("mood mapping", () => {
  test("six moods, short marks, valid colors and exact scores", () => {
    assert.equal(MOODS.length, 6);
    assert.deepEqual(MOODS.map((m) => m.score), [5, 4, 3, 2, 1, 3]);
    for (const m of MOODS) {
      assert.ok(Array.from(m.mark).length <= 4, `${m.key} mark too long`);
      assert.ok(VALID_COLORS.includes(m.color));
    }
  });
});

describe("bad data falls back", () => {
  test("settings keeps all ten modes and adds defaults", () => {
    const s = normalizeSettings({ onboarded: true, modes: { B: { on: false, time: "bad" }, D: { count: 999 } }, aiStyle: "x", moodMap: null });
    assert.equal(s.onboarded, true);
    assert.equal(s.modes.B.on, false);
    assert.equal(s.modes.B.time, "21:00");
    assert.equal(s.modes.D.count, 99);
    assert.equal(s.aiStyle, "gentle");
    assert.ok(Object.keys(s.modes).length === 10);
  });

  test("records drop invalid entries and accept legacy ones without source", () => {
    const r = normalizeRecords({
      "2026-12-18": { mood: "sunny", note: "ok", at: 1 },
      "2026-12-19": { mood: "unknown", at: 2 },
      bad: { mood: "rain" },
      "2026-12-20": null,
    });
    assert.deepEqual(Object.keys(r), ["2026-12-18"]);
    assert.equal(r["2026-12-18"].source, "manual");
    assert.equal(r["2026-12-18"].mood, "sunny");
  });

  test("moodMap clamps mark length and color", () => {
    const s = normalizeSettings({ moodMap: { sunny: { mark: "太长了的标记", color: "fake" } } });
    assert.equal(s.moodMap.sunny.mark, "☀晴");
    assert.equal(s.moodMap.sunny.color, "primary");
  });

  test("triggered keeps only valid modes", () => {
    const g = normalizeTriggered({ "2026-12-18": { A: 1, Z: 2, B: "x" } });
    assert.deepEqual(g["2026-12-18"], { A: 1 });
  });

  test("defaults only enable mode B", () => {
    const on = Object.entries(defaultSettings().modes).filter(([, v]) => (v as { on: boolean }).on).map(([k]) => k);
    assert.deepEqual(on, ["B"]);
  });
});

describe("stats and reports", () => {
  const records = normalizeRecords({
    "2026-12-01": { mood: "sunny", at: 1 },
    "2026-12-02": { mood: "storm", at: 2 },
    "2026-12-03": { mood: "sunny", note: "x".repeat(200), at: 3 },
  });
  test("month counts and average", () => {
    const s = monthStats(records, "2026-12-");
    assert.equal(s.days, 3);
    assert.equal(s.sunny, 2);
    assert.equal(s.storm, 1);
    assert.equal(s.average, 3.7);
  });

  test("AI summary truncates notes and stays bounded", () => {
    const text = aiSummary(records, "2026-12-", 120);
    assert.ok(text.includes("2026-12-03 晴"));
    assert.ok(text.length <= 6000);
    assert.ok(!text.includes("x".repeat(130)));
  });

  test("local fallback report never throws", () => {
    assert.ok(localReport(monthStats({}, "2026-12-"), "zh").includes("还没有记录"));
    assert.ok(localReport(monthStats(records, "2026-12-"), "en").includes("logged"));
  });
});

describe("trigger helpers", () => {
  const day = "2026-12-18";
  const completions = [
    { task_id: "t1", due: day, done: day, again: 0 },
    { task_id: "t2", due: day, done: day, again: 0 },
    { task_id: "t3", due: day, done: day, again: 0 },
  ];

  test("deterministic seed and random minute inside window", () => {
    assert.equal(seeded("abc"), seeded("abc"));
    assert.notEqual(seeded("abc"), seeded("abd"));
    for (const d of ["2026-12-18", "2026-12-19", "2027-01-01"]) {
      const m = randomMinute(d, "19:00", "22:00");
      assert.ok(m >= timeMinutes("19:00") && m < timeMinutes("22:00"), `${d} -> ${m}`);
    }
    // window crossing midnight
    const m2 = randomMinute(day, "23:00", "01:00");
    assert.ok(m2 >= timeMinutes("23:00") || m2 < timeMinutes("01:00"));
    assert.equal(minutesTime(21 * 60 + 5), "21:05");
  });

  test("completion counts, task match and N-of-days", () => {
    assert.equal(doneOn(completions, day), 3);
    assert.equal(doneOn(completions, "2026-12-17"), 0);
    assert.ok(taskDoneOn("t2", completions, day));
    assert.ok(!taskDoneOn("tX", completions, day));
    assert.ok(reachedCount(completions, day, 3));
    assert.ok(!reachedCount(completions, day, 4));
  });

  test("last task done and overdue", () => {
    const tasks = [
      { id: "t1", done_at: 1, due: { date: day } },
      { id: "t2", done_at: null, due: { date: "2026-12-17" }, status: "ready" as const },
    ];
    assert.ok(!lastTaskDone(tasks, day));
    assert.ok(hasOverdue(tasks, day));
    assert.ok(lastTaskDone([tasks[0]], day));
    assert.ok(!hasOverdue([tasks[0]], day));
  });

  test("record guards: no double-ask, streak at risk", () => {
    const records = normalizeRecords({ "2026-12-17": { mood: "sunny", at: 1 } });
    assert.ok(streakAtRisk(records, "2026-12-17", day));
    records[day] = { mood: "rain", at: 2, source: "manual" };
    assert.ok(hasRecord(records, day));
    assert.ok(!streakAtRisk(records, "2026-12-17", day));
  });

  test("place proximity and guard marking", () => {
    assert.ok(nearPlace(22.5431, 114.0579, 22.544, 114.058));
    assert.ok(!nearPlace(31.2304, 121.4737, 22.544, 114.058));
    assert.ok(!nearPlace(22.54, 114.05, null, null));
    const g = markFired({}, day, "B", 123);
    assert.equal(g[day]?.B, 123);
  });
});
