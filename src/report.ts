// Shared AI monthly-report generator. Used by the page's button and mode H's "generate" path.
import { aiSummary, type Records, type Reports } from "./mood.ts";
import { writeReports } from "./storage.ts";
import { say } from "./text.ts";

export type ReportOutcome = {
  ok: boolean;
  text?: string;
  reports: Reports;
  meta: Record<string, { count: number; at: number }>;
  message?: string;
};

export async function generateReport(input: {
  records: Records;
  prefix: string;
  month: string;
  style: "gentle" | "roast";
  count: number;
  reports: Reports;
  meta: Record<string, { count: number; at: number }>;
}): Promise<ReportOutcome> {
  const { records, prefix, month, style, count, reports, meta } = input;
  const system =
    style === "roast"
      ? "你是毒舌但无恶意的心情气象播报员。根据用户一个月的情绪记录写150到250字报告：先说整体趋势，再点出最常出现的心情，最后给一句具体建议。不要编造未记录的日期，不要诊断心理疾病，语气轻松。"
      : "你是温和的心情气象播报员。根据用户一个月的情绪记录写150到250字报告：先说整体趋势，再点出最常出现的心情，最后给一句具体建议。不要编造未记录的日期，不要诊断心理疾病，语气轻松。";
  try {
    const answer = await nt.ai.complete({ system, messages: [{ role: "user", content: aiSummary(records, prefix) }], json: false });
    const text = answer.text.trim();
    if (!text) return { ok: false, reports, meta, message: say().aiFailed };
    const nextReports = { ...reports, [month]: text };
    const nextMeta = { ...meta, [month]: { count, at: Date.now() } };
    await writeReports(nextReports);
    await nt.storage.set("reportMeta", nextMeta);
    return { ok: true, text, reports: nextReports, meta: nextMeta };
  } catch (error) {
    const code = error !== null && typeof error === "object" ? String((error as { code?: unknown }).code ?? "") : "";
    const t = say();
    const message = code === "too_fast" ? t.aiLimited : code === "forbidden" ? t.aiForbidden : code === "failed" ? t.aiFailed : t.aiFailed;
    return { ok: false, reports, meta, message };
  }
}
