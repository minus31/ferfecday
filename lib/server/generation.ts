import type { BirthGender } from "../birth-options";
import type { LuckyDay } from "../lucky-day-types";
import { SECTION_TOPICS, type ReportBundle, type ReportUpdate } from "../product";
import { streamLines } from "../stream-lines";
import { getCareerGuidance } from "../saju/career-guidance";
import { getDayPillarProfile } from "../saju/day-pillar-profiles";
import {
  buildProductReport,
  validateReportSection,
  validateReportPeriod,
} from "../saju/product-report";
import { buildDaewoonInterpretations } from "../saju/daewoon-knowledge";
import { SAJU_REPORT_MODEL } from "../saju/report-model";
import { collectStars } from "../saju/stars";
import {
  buildNatalEvidence,
  buildSixStepAnalysis,
} from "../saju/natal-evidence";

export const PRODUCT_INSTRUCTIONS = `사주를 모르는 부모가 아이를 이해하는 데 쓸 수 있는 쉬운 한국어 보고서를 쓰세요.
제공된 사주 자료에서 확인되는 특징을 바탕으로 사주 해석 12장과 각 대운의 해설을 작성합니다. 분석은 내부에서만 하세요. 본문에는 한자, 전문 용어, 십성 이름, 계산 점수나 비율을 쓰지 마세요.
각 장은 이 아이에게 나타날 수 있는 행동이나 반응으로 시작하세요. 집, 학교, 놀이, 친구 관계에서 부모가 관찰할 수 있는 장면을 적어도 하나 들고, 도움이 될 행동이 있으면 구체적으로 말하세요. 어린 아이와 성인 자녀의 사례는 나이에 맞게 구분하세요. 대운에는 제공한 순서와 index를 그대로 쓰고, 각 시기에 해 볼 만한 경험이나 선택의 예를 들어 주세요.
제목은 쉬운 말로 쓰고, 본문은 180~350자 안에서 두세 문단으로 나누세요. 문단 사이에는 빈 줄을 넣으세요. 장마다 서로 다른 특징과 사례를 다루세요. 적성 장에서는 careerGuidance가 제공되면 그 직업군과 일하는 환경을 탐색의 예시로 활용하세요.
사주는 참고용 해석입니다. 타고난 성격, 성적, 결혼, 재산, 질병이나 사고를 확정하지 마세요. 생활 리듬 장에서는 건강이나 발달에 관한 걱정을 의료 전문가와 상의할 수 있다고 안내하세요. 아이와 보호자를 평가하거나 불안을 자극하는 표현은 피하세요.`;

export function resolveAIProvider(env: Record<string, string | undefined>) {
  const model = env.OPENAI_SAJU_MODEL || SAJU_REPORT_MODEL;
  if (env.OPENAI_API_KEY)
    return {
      apiKey: env.OPENAI_API_KEY,
      model: model.replace(/^openai\//, ""),
      url: "https://api.openai.com/v1/responses",
    };
  const key = env.AI_GATEWAY_API_KEY || env.VERCEL_OIDC_TOKEN;
  return key
    ? {
        apiKey: key,
        model: model.includes("/") ? model : `openai/${model}`,
        url: "https://ai-gateway.vercel.sh/v1/responses",
      }
    : null;
}
export function extractResponseJson(response: {
  output_text?: string;
  output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
}) {
  const text =
    response.output_text ||
    response.output
      ?.flatMap((part) => part.content || [])
      .filter((item) => item.type === "output_text")
      .map((item) => item.text || "")
      .join("");
  try {
    return JSON.parse(text || "");
  } catch {
    return null;
  }
}
export function reportSchema(day: LuckyDay) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["sections", "periods"],
    properties: {
      sections: {
        type: "array",
        minItems: SECTION_TOPICS.length,
        maxItems: SECTION_TOPICS.length,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "icon", "title", "body"],
          properties: {
            id: { type: "string", enum: SECTION_TOPICS.map(([id]) => id) },
            icon: {
              type: "string",
              enum: SECTION_TOPICS.map(([, icon]) => icon),
            },
            title: { type: "string" },
            body: { type: "string" },
          },
        },
      },
      periods: {
        type: "array",
        minItems: day.daewoon.length,
        maxItems: day.daewoon.length,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["index", "title", "body"],
          properties: {
            index: { type: "integer" },
            title: { type: "string" },
            body: { type: "string" },
          },
        },
      },
    },
  };
}
// Structured Outputs contains two arrays of objects inside the root object.
function reportEntries() {
  let depth = 0;
  let inString = false;
  let escaped = false;
  let entry: string | undefined;

  return function* push(delta: string): Generator<unknown> {
    for (const char of delta) {
      if (entry !== undefined) entry += char;
      if (inString) {
        if (escaped) escaped = false;
        else if (char === "\\") escaped = true;
        else if (char === '"') inString = false;
      } else if (char === '"') {
        inString = true;
      } else if (char === "{") {
        if (++depth === 2) entry = "{";
      } else if (char === "}") {
        if (depth-- === 2 && entry !== undefined) {
          const item: unknown = JSON.parse(entry);
          entry = undefined;
          yield item;
        }
      }
    }
  };
}

export async function generateReport(
  day: LuckyDay,
  publish?: (update: Exclude<ReportUpdate, { type: "done" }>) => void,
  signal?: AbortSignal,
): Promise<ReportBundle> {
  const provider = resolveAIProvider(process.env);
  const fallback = buildProductReport(day);
  if (!provider) return fallback;
  const push = reportEntries();
  const sections = new Map<string, ReportBundle["sections"][number]>();
  const periods = new Map<number, ReportBundle["periods"][number]>();
  const requestSignal = AbortSignal.timeout(240_000);
  const p = getDayPillarProfile(day.dayPillar)!;
  const {
    sourceUrl: _url,
    sourcePage: _page,
    sourceReviewedAt: _date,
    ...knowledge
  } = p;
  // 이메일, 사용자 id, 지역 원문 제외. 계산된 사주와 시기 자료만 전달.
  const evidence = {
    dayPillar: day.dayPillar,
    pillars: day.pillars,
    natalAnalysis: buildNatalEvidence(day),
    interpretationProtocol: buildSixStepAnalysis(day),
    elementQi: day.elementQi,
    strength: day.strength,
    yongshin: day.yongshin,
    relations: day.relations,
    specialSals: day.specialSals,
    detectedStars: collectStars(day),
    knowledge,
    careerGuidance: getCareerGuidance(day).map(({ fields, environment }) => ({ fields, environment })),
    periods: day.daewoon,
    annualFortunes: day.annualFortunes,
    analysis: buildDaewoonInterpretations(day),
    sections: SECTION_TOPICS,
  };
  try {
    const response = await fetch(provider.url, {
      method: "POST",
      signal: signal ? AbortSignal.any([signal, requestSignal]) : requestSignal,
      headers: {
        Authorization: `Bearer ${provider.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: provider.model,
        instructions: PRODUCT_INSTRUCTIONS,
        input: JSON.stringify(evidence),
        store: false,
        stream: true,
        max_output_tokens: 32000,
        text: {
          format: {
            type: "json_schema",
            name: "complete_birth_report",
            strict: true,
            schema: reportSchema(day),
          },
        },
      }),
    });
    if (!response.ok || !response.body) return fallback;
    for await (const line of streamLines(response.body)) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") break;
      const event = JSON.parse(data);
      if (event.type !== "response.output_text.delta" || typeof event.delta !== "string") continue;
      for (const entry of push(event.delta)) {
        if (validateReportSection(entry, day) && !sections.has(entry.id)) {
          sections.set(entry.id, entry);
          publish?.({ type: "section", value: entry, source: "ai" });
        } else if (validateReportPeriod(entry, day) && !periods.has(entry.index)) {
          periods.set(entry.index, entry);
          publish?.({ type: "period", value: entry, source: "ai" });
        }
      }
    }
  } catch {
    if (signal?.aborted) throw signal.reason;
  }
  const generatedCount = sections.size + periods.size;
  return {
    ...fallback,
    sections: fallback.sections.map((section) => sections.get(section.id) ?? section),
    periods: fallback.periods.map((period) => periods.get(period.index) ?? period),
    source: generatedCount === 0 ? "local"
      : generatedCount === fallback.sections.length + fallback.periods.length ? "ai" : "mixed",
  };
}
export function buildImagePrompt(dayPillar: string, gender?: BirthGender) {
  const p = getDayPillarProfile(dayPillar);
  if (!p) throw new Error("지원하지 않는 일주입니다.");
  const subject = gender === "F"
    ? "one fully clothed Korean toddler girl"
    : gender === "M"
      ? "one fully clothed Korean toddler boy"
      : "one fully clothed Korean toddler with gender-neutral styling";
  return `Square original 3D storybook illustration of ${subject}, with a warm expressive face and soft cinematic light. An imaginative symbolic portrait, not a prediction of a real child's appearance. Day-pillar motif: ${p.image}. Personality: ${p.strengths.join(", ")}. Translate motif into background, colors and an age-appropriate prop, not animal body parts. Hopeful, uncluttered composition, no text or watermark.`;
}
export class ImageGenerationError extends Error {
  constructor(
    public reason: "missing-key" | "provider-error" | "invalid-response",
    public status?: number,
  ) {
    super(`Image generation failed: ${reason}`);
  }
}
export async function generateImage(
  dayPillar: string,
  gender?: BirthGender,
): Promise<Uint8Array | null> {
  if (!process.env.OPENAI_API_KEY)
    throw new ImageGenerationError("missing-key");
  const configuredModel = process.env.OPENAI_IMAGE_MODEL?.trim();
  // Older deployments explicitly set the retired gpt-image-1 model.
  const model = configuredModel && configuredModel !== "gpt-image-1"
    ? configuredModel
    : "gpt-image-2.6-flare";
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    signal: AbortSignal.timeout(200_000),
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt: buildImagePrompt(dayPillar, gender),
      n: 1,
      size: "1024x1024",
      quality: "medium",
      output_format: "png",
    }),
  });
  if (!response.ok)
    throw new ImageGenerationError("provider-error", response.status);
  const result = (await response.json()) as {
    data?: Array<{ b64_json?: string }>;
  };
  if (!result.data?.[0]?.b64_json)
    throw new ImageGenerationError("invalid-response");
  return Buffer.from(result.data[0].b64_json, "base64");
}
