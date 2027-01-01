import { createHash } from "node:crypto";
import { calculateLuckyDays, parseDateParam } from "../lucky-days";
import { MAX_RANGE_DAYS, POLICY_VERSION, REPORT_STREAM_TYPE, type ReportUpdate, type ReportBundle, type SearchInput } from "../product";
import { DAY_PILLARS } from "../saju/day-pillar-profiles";
import { buildProductReport } from "../saju/product-report";
import { createDatabase, type Database } from "./database";
import { generateReport, generateImage, ImageGenerationError } from "./generation";

export function isAllowedOrigin(origin: string | null) {
  if (!origin) return true;
  const allowed = [
    "https://www.balancemindlab.com",
    "https://balancemindlab.com",
    ...(process.env.ALLOWED_ORIGINS ||
      "https://ferfecday.vercel.app,https://birthdaygift.web.tossmini.com,https://birthdaygift.private-web.tossmini.com")
      .split(",")
      .map((entry) => entry.trim()),
  ];
  try {
    const url = new URL(origin);
    return (
      allowed.includes(url.origin) ||
      (process.env.NODE_ENV !== "production" &&
        ["localhost", "127.0.0.1"].includes(url.hostname))
    );
  } catch {
    return false;
  }
}
class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function parseSearchInput(value: unknown): SearchInput {
  const input = value as SearchInput;
  if (
    !input ||
    typeof input !== "object" ||
    typeof input.from !== "string" ||
    typeof input.to !== "string" ||
    !parseDateParam(input.from) ||
    !parseDateParam(input.to) ||
    !["M", "F"].includes(input.gender) ||
    typeof input.location !== "string" ||
    !input.location.trim() ||
    input.location.length > 120
  )
    throw new HttpError(400, "날짜, 성별, 지역을 다시 확인해 주세요.");
  if (
    Number(input.from.slice(0, 4)) < 1900 ||
    Number(input.to.slice(0, 4)) > 2100
  )
    throw new HttpError(400, "1900년부터 2100년까지 조회할 수 있습니다.");
  const from = parseDateParam(input.from)!,
    to = parseDateParam(input.to)!;
  if (to.utc < from.utc || to.utc - from.utc > (MAX_RANGE_DAYS - 1) * 86400000)
    throw new HttpError(400, `기간은 최대 ${MAX_RANGE_DAYS}일까지 선택할 수 있습니다.`);
  return {
    from: input.from,
    to: input.to,
    gender: input.gender,
    location: input.location.trim(),
  };
}
export interface ServiceDependencies {
  database: () => Database;
  report: typeof generateReport;
  image: typeof generateImage;
}
function reportStream(
  render: (publish: (update: ReportUpdate) => void, signal: AbortSignal) => Promise<ReportBundle>,
  requestSignal: AbortSignal,
) {
  const cancellation = new AbortController();
  const signal = AbortSignal.any([requestSignal, cancellation.signal]);
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const sectionIds = new Set<string>();
      const periodIndices = new Set<number>();
      function publish(update: ReportUpdate) {
        if (signal.aborted) return;
        if (update.type === "section") sectionIds.add(update.value.id);
        if (update.type === "period") periodIndices.add(update.value.index);
        controller.enqueue(encoder.encode(JSON.stringify(update) + "\n"));
      }
      try {
        const report = await render(publish, signal);
        const source = report.source === "ai" ? "ai" : "local";
        for (const value of report.sections)
          if (!sectionIds.has(value.id)) publish({ type: "section", value, source });
        for (const value of report.periods)
          if (!periodIndices.has(value.index)) publish({ type: "period", value, source });
        publish({ type: "done" });
        if (!cancellation.signal.aborted) controller.close();
      } catch (error) {
        if (!cancellation.signal.aborted) controller.error(error);
      }
    },
    cancel(reason) {
      cancellation.abort(reason);
    },
  });
}

export function createService(deps: ServiceDependencies) {
  return async function handle(request: Request): Promise<Response> {
    const origin = request.headers.get("origin");
    const originAllowed = origin === new URL(request.url).origin || isAllowedOrigin(origin);
    const headers = new Headers({
      "Cache-Control": "no-store",
      Vary: "Origin",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "X-Content-Type-Options": "nosniff",
    });
    if (origin && originAllowed)
      headers.set("Access-Control-Allow-Origin", origin);
    const json = (body: unknown, status = 200) =>
      Response.json(body, { status, headers });
    if (!originAllowed)
      return json({ error: "허용되지 않은 요청입니다." }, 403);
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (request.method !== "POST")
      return json({ error: "POST 요청만 지원합니다." }, 405);
    try {
      if (Number(request.headers.get("content-length")) > 16000)
        throw new HttpError(413, "요청이 너무 큽니다.");
      const raw = await request.text();
      if (new TextEncoder().encode(raw).length > 16000)
        throw new HttpError(413, "요청이 너무 큽니다.");
      let body: Record<string, unknown>;
      try {
        body = JSON.parse(raw);
      } catch {
        throw new HttpError(400, "요청 형식을 확인해 주세요.");
      }
      if (!body || typeof body !== "object" || Array.isArray(body))
        throw new HttpError(400, "요청 형식을 확인해 주세요.");
      const action = body.action;
      if (action !== "search-create" && action !== "report" && action !== "image")
        throw new HttpError(400, "지원하지 않는 요청입니다.");
      if (body.policyVersion !== POLICY_VERSION)
        throw new HttpError(400, "개인정보처리방침과 이용약관을 확인해 주세요.");

      // Vercel supplies this header at the edge. Use a shared bucket when unavailable.
      const address = request.headers.get("x-vercel-forwarded-for") || "unknown";
      const visitor = createHash("sha256").update(address).digest("hex");
      const db = deps.database();
      if (action === "search-create" || action === "report") {
        const input = parseSearchInput(body.input);
        const limit = action === "search-create" ? 30 : 40;
        if (!(await db.rateLimit(`guest:${action}:${visitor}`, limit, 3600)))
          throw new HttpError(429, "요청이 많습니다. 잠시 후 다시 이용해 주세요.");
        const result = calculateLuckyDays(input);
        if (action === "search-create") return json({ input, result });
        const day = result.results.find((item) => item.id === body.candidateId);
        if (!day) throw new HttpError(404, "해당 검색의 후보를 찾을 수 없습니다.");

        const canGenerate = await db.rateLimit("guest:report:daily", 100, 86400);
        if (request.headers.get("accept")?.includes(REPORT_STREAM_TYPE)) {
          headers.set("Content-Type", `${REPORT_STREAM_TYPE}; charset=utf-8`);
          headers.append("Vary", "Accept");
          return new Response(reportStream(
            async (publish, signal) => canGenerate ? deps.report(day, publish, signal) : buildProductReport(day),
            request.signal,
          ), { headers });
        }
        const report = canGenerate ? await deps.report(day, undefined, request.signal) : buildProductReport(day);
        headers.append("Vary", "Accept");
        return json({ ...report, unlocked: true, lockedSections: [] });
      }

      const index = DAY_PILLARS.indexOf(body.pillar as (typeof DAY_PILLARS)[number]);
      if (index < 0) throw new HttpError(400, "일주를 확인할 수 없습니다.");
      const gender = body.gender;
      if (gender !== undefined && gender !== "F" && gender !== "M")
        throw new HttpError(400, "성별을 다시 확인해 주세요.");
      // Older app builds request the shared, gender-neutral portrait.
      const key = gender ? `portrait-v2-${index}-${gender}` : `portrait-v1-${index}`;
      const cached = await db.getImage(key);
      if (cached) return json({ status: "ready", url: cached });
      const token = await db.acquire(key, 240);
      if (!token) return json({ status: "pending", url: null }, 202);
      try {
        const completed = await db.getImage(key);
        if (completed) return json({ status: "ready", url: completed });
        if (!(await db.rateLimit(`guest:image:${visitor}`, 12, 3600)) ||
            !(await db.rateLimit("guest:image:daily", 60, 86400)))
          throw new HttpError(
            429,
            "이미지 요청이 많습니다. 잠시 후 다시 시도해 주세요.",
          );
        try {
          const bytes = await deps.image(DAY_PILLARS[index], gender);
          if (!bytes) return json({ status: "unavailable", url: null, reason: "generation" });
          return json({ status: "ready", url: await db.saveImage(key, bytes) });
        } catch (error) {
          console.error("Portrait generation failed", {
            pillar: DAY_PILLARS[index],
            reason: error instanceof ImageGenerationError ? error.reason : "storage-or-network",
            status: error instanceof ImageGenerationError ? error.status : undefined,
          });
          return json({
            status: "unavailable",
            url: null,
            reason: error instanceof ImageGenerationError
              ? error.reason === "missing-key" ? "configuration" : "generation"
              : "storage-or-network",
          });
        }
      } finally {
        await db.release(key, token);
      }
    } catch (error) {
      return json(
        {
          error:
            error instanceof HttpError
              ? error.message
              : "서비스 연결을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        },
        error instanceof HttpError ? error.status : 503,
      );
    }
  };
}
export const handleService = createService({
  database: createDatabase,
  report: generateReport,
  image: generateImage,
});
