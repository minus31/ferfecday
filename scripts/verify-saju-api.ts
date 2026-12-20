import assert from "node:assert/strict";
import { createService, isAllowedOrigin, parseSearchInput } from "../lib/server/service";
import { buildProductReport, validateProductReport, INTERNAL_COPY } from "../lib/saju/product-report";
import { POLICY_VERSION, type GuestSearch, type ReportView } from "../lib/product";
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
let imageCalls = 0;
const handler = createService({
  database: () => db,
  report: async (day) => {
    reportCalls++;
    return { ...buildProductReport(day), source: "ai" };
  },
  image: async () => {
    imageCalls++;
    return new Uint8Array([1, 2, 3]);
  },
});
function request(body: Record<string, unknown>, origin = "https://www.balancemindlab.com") {
  return handler(new Request("http://localhost/api/service", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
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
const report = (await (await request(reportRequest)).json()) as ReportView;
assert.equal(report.sections.length, 1);
assert.equal(report.lockedSections.length, 11);
assert.equal(report.periods.length, day.daewoon.length);
assert.equal(reportCalls, 1);
const full = buildProductReport(day);
assert.ok(validateProductReport(full, day));
assert.ok(!JSON.stringify(report).includes(full.sections[1].body));
const imageRequest = { action: "image", pillar: day.dayPillar };
assert.equal((await request({ action: "image", pillar: "invalid" })).status, 400);
const image = await (await request(imageRequest)).json();
assert.equal(image.status, "ready");
assert.deepEqual(await (await request(imageRequest)).json(), image);
assert.equal(imageCalls, 1);

for (let index = 0; index < 100; index++) await db.rateLimit("guest:report:daily", 100, 86400);
assert.equal((await (await request(reportRequest)).json()).source, "local");
assert.equal(reportCalls, 1);
for (let index = 1; index < 30; index++) await request({ action: "search-create", input });
assert.equal((await request({ action: "search-create", input })).status, 429);
assert.match(PRODUCT_INSTRUCTIONS, /한 번의 응답/);
assert.match(PRODUCT_INSTRUCTIONS, /첫 장과 대운/);
assert.match(PRODUCT_INSTRUCTIONS, /19세 이후/);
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
assert.match(buildImagePrompt(day.dayPillar), /Square/);
// 실제 비용 없이 OpenAI 요청 형식, 단일 호출, 검증 실패 대체를 확인한다.
const originalFetch = globalThis.fetch,
  originalKey = process.env.OPENAI_API_KEY,
  originalImageModel = process.env.OPENAI_IMAGE_MODEL;
process.env.OPENAI_API_KEY = "test-only";
const preview = { ...full, sections: full.sections.slice(0, 1) };
let calls = 0;
try {
  globalThis.fetch = async (_url, init) => {
    calls++;
    const payload = JSON.parse(String(init?.body));
    assert.equal(payload.store, false);
    assert.equal(payload.text.format.type, "json_schema");
    assert.equal(payload.text.format.schema.properties.sections.maxItems, 1);
    assert.equal(
      payload.text.format.schema.properties.periods.minItems,
      day.daewoon.length,
    );
    return Response.json({ output_text: JSON.stringify(preview) });
  };
  assert.equal((await generateReport(day)).source, "ai");
  assert.equal(calls, 1);
  globalThis.fetch = async () =>
    Response.json({
      output_text: JSON.stringify({
        ...preview,
        sections: preview.sections.map((s, i) =>
          i ? s : { ...s, body: s.body + " SI 0.3" },
        ),
      }),
    });
  assert.equal((await generateReport(day)).source, "local");
  process.env.OPENAI_IMAGE_MODEL = "gpt-image-1";
  globalThis.fetch = async (_url, init) => {
    const payload = JSON.parse(String(init?.body));
    assert.equal(payload.model, "gpt-image-2.6-flare");
    assert.equal(payload.size, "1024x1024");
    assert.equal(payload.n, 1);
    return Response.json({
      data: [{ b64_json: Buffer.from("png-test").toString("base64") }],
    });
  };
  assert.equal(
    Buffer.from((await generateImage(day.dayPillar))!).toString(),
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
