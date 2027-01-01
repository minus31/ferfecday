import assert from "node:assert/strict";
import { createService, isAllowedOrigin, parseSearchInput } from "../lib/server/service";
import { buildProductReport, validateProductReport, INTERNAL_COPY } from "../lib/saju/product-report";
import { POLICY_VERSION, type GuestSearch, REPORT_STREAM_TYPE, type ReportBundle, type ReportUpdate } from "../lib/product";
import {
  PRODUCT_INSTRUCTIONS,
  extractResponseJson,
  resolveAIProvider,
  generateReport,
  generateImage,
  buildImagePrompt,
} from "../lib/server/generation";
import { memoryDatabase } from "./product-test-fixtures";

const db = memoryDatabase();
let reportCalls = 0;
const imageGenders: Array<string | undefined> = [];
const handler = createService({
  database: () => db,
  report: async (day) => {
    reportCalls++;
    return { ...buildProductReport(day), source: "ai" };
  },
  image: async (_pillar, gender) => {
    imageGenders.push(gender);
    return new Uint8Array([1, 2, 3]);
  },
});
function request(body: Record<string, unknown>, origin = "https://www.balancemindlab.com", accept = "application/json") {
  return handler(new Request("http://localhost/api/service", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin, Accept: accept },
    body: JSON.stringify({ policyVersion: POLICY_VERSION, ...body }),
  }));
}

const input = { from: "2024-02-26", to: "2024-03-03", gender: "M", location: "sido-11" };
for (const action of ["account-login", "account-signup", "search-list", "search-get", "checkout"])
  assert.equal((await request({ action })).status, 400);
assert.equal((await request({ action: "search-create", input }, "https://evil.example")).status, 403);
assert.equal(isAllowedOrigin("https://ferfecday-preview-123.vercel.app"), false);
assert.equal((await request({ action: "search-create", input, policyVersion: null })).status, 400);
for (const invalid of [
  null,
  {},
  { ...input, from: 123 },
  { ...input, to: "2024-03-04" },
  { ...input, to: "2024-02-25" },
  { ...input, gender: "x" },
  { ...input, from: "2024-02-30" },
]) assert.throws(() => parseSearchInput(invalid));
assert.deepEqual(parseSearchInput(input), input);
const created = await request({ action: "search-create", input });
assert.equal(created.status, 200);
const search = (await created.json()) as GuestSearch;
assert.deepEqual(Object.keys(search).sort(), ["input", "result"]);
assert.equal(search.result.results.length, 10);
const day = search.result.results[0];
assert.equal((await request({ action: "report", input, candidateId: "fake" })).status, 404);
const reportRequest = { action: "report", input, candidateId: day.id };
const report = (await (await request(reportRequest)).json()) as ReportBundle;
assert.equal(report.sections.length, 12);
assert.equal(report.periods.length, day.daewoon.length);
assert.equal(reportCalls, 1);
const full = buildProductReport(day);
assert.ok(validateProductReport(full, day));
assert.deepEqual(report.sections, full.sections);
const imageRequest = { action: "image", pillar: day.dayPillar };
assert.equal((await request({ action: "image", pillar: "invalid" })).status, 400);
assert.equal((await request({ ...imageRequest, gender: "invalid" })).status, 400);
const cachedUrls = new Set<string>();
for (const gender of [undefined, "F", "M"]) {
  const variant = { ...imageRequest, gender };
  const image = await (await request(variant)).json();
  assert.equal(image.status, "ready");
  assert.deepEqual(await (await request(variant)).json(), image);
  cachedUrls.add(image.url);
}
assert.deepEqual(imageGenders, [undefined, "F", "M"]);
assert.equal(cachedUrls.size, 3);

const streamed = await request(reportRequest, "https://www.balancemindlab.com", REPORT_STREAM_TYPE);
assert.equal(streamed.status, 200);
assert.match(streamed.headers.get("Content-Type") || "", /application\/x-ndjson/);
const updates = (await streamed.text()).trim().split("\n").map((line) => JSON.parse(line) as ReportUpdate);
assert.equal(updates.filter(({ type }) => type === "section").length, 12);
assert.equal(updates.filter(({ type }) => type === "period").length, day.daewoon.length);
assert.equal(updates.at(-1)?.type, "done");
for (let index = 0; index < 100; index++) await db.rateLimit("guest:report:daily", 100, 86400);
assert.equal((await (await request(reportRequest)).json()).source, "local");
assert.equal(reportCalls, 2);
for (let index = 1; index < 30; index++) await request({ action: "search-create", input });
assert.equal((await request({ action: "search-create", input })).status, 429);
assert.match(PRODUCT_INSTRUCTIONS, /사주 해석 12장/);
assert.match(PRODUCT_INSTRUCTIONS, /관찰할 수 있는 장면/);
assert.equal(extractResponseJson({ output_text: "bad" }), null);
assert.deepEqual(
  extractResponseJson({
    output: [{ content: [{ type: "output_text", text: '{"ok":true}' }] }],
  }),
  { ok: true },
);
assert.equal(resolveAIProvider({}), null);
assert.equal(
  resolveAIProvider({ OPENAI_API_KEY: "test" })?.url,
  "https://api.openai.com/v1/responses",
);
assert.match(buildImagePrompt(day.dayPillar), /gender-neutral/);
assert.match(buildImagePrompt(day.dayPillar, "F"), /Korean toddler girl/);
assert.match(buildImagePrompt(day.dayPillar, "M"), /Korean toddler boy/);
// 실제 비용 없이 OpenAI 요청 형식, 단일 호출, 검증 실패 대체를 확인한다.
const originalFetch = globalThis.fetch,
  originalKey = process.env.OPENAI_API_KEY,
  originalImageModel = process.env.OPENAI_IMAGE_MODEL;
process.env.OPENAI_API_KEY = "test-only";
function providerStream(text: string) {
  const events = (text.match(/[\s\S]{1,9}/g) ?? []).map((delta) =>
    "data: " + JSON.stringify({ type: "response.output_text.delta", delta }) + "\r\n\r\n"
  ).join("");
  const bytes = new TextEncoder().encode(events);
  return new Response(new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += 199)
        controller.enqueue(bytes.slice(i, i + 199));
      controller.close();
    },
  }));
}
let calls = 0;
try {
  globalThis.fetch = async (_url, init) => {
    calls++;
    const payload = JSON.parse(String(init?.body));
    assert.equal(payload.store, false);
    assert.equal(payload.stream, true);
    assert.equal(payload.text.format.type, "json_schema");
    assert.equal(payload.text.format.schema.properties.sections.maxItems, 12);
    assert.equal(
      payload.text.format.schema.properties.periods.minItems,
      day.daewoon.length,
    );
    return providerStream(JSON.stringify({ sections: full.sections, periods: full.periods }));
  };
  const emitted: ReportUpdate[] = [];
  assert.equal((await generateReport(day, (update) => emitted.push(update))).source, "ai");
  assert.equal(emitted.length, 12 + day.daewoon.length);
  assert.equal(emitted[0].type, "section");
  assert.equal(calls, 1);
  globalThis.fetch = async () => providerStream(
    '{"sections":[' + JSON.stringify(full.sections[0]) + ',' +
    JSON.stringify({ ...full.sections[1], body: full.sections[1].body + " SI 0.3" }) + ',{',
  );
  const partial = await generateReport(day);
  assert.equal(partial.source, "mixed");
  assert.deepEqual(partial.sections, full.sections);
  assert.deepEqual(partial.periods, full.periods);
  process.env.OPENAI_IMAGE_MODEL = "gpt-image-1";
  globalThis.fetch = async (_url, init) => {
    const payload = JSON.parse(String(init?.body));
    assert.equal(payload.model, "gpt-image-2.6-flare");
    assert.equal(payload.size, "1024x1024");
    assert.equal(payload.n, 1);
    assert.match(payload.prompt, /Korean toddler girl/);
    return Response.json({
      data: [{ b64_json: Buffer.from("png-test").toString("base64") }],
    });
  };
  assert.equal(
    Buffer.from((await generateImage(day.dayPillar, "F"))!).toString(),
    "png-test",
  );
} finally {
  globalThis.fetch = originalFetch;
  if (originalKey) process.env.OPENAI_API_KEY = originalKey;
  else delete process.env.OPENAI_API_KEY;
  if (originalImageModel) process.env.OPENAI_IMAGE_MODEL = originalImageModel;
  else delete process.env.OPENAI_IMAGE_MODEL;
}
assert.ok(!INTERNAL_COPY.test(full.sections.map((s) => s.body).join("\n")));
console.log("PASS: 비회원 검색, 7일 범위, 기존 계정 API 차단, 무료 해설, 호출 제한, 이미지 재사용, AI 대체");
