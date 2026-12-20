import type { LuckyDay } from "../lucky-day-types";
import { REPORT_VERSION, SECTION_TOPICS, type ReportBundle } from "../product";
import { getDayPillarProfile } from "../saju/day-pillar-profiles";
import {
  buildProductReport,
  validateProductReport,
} from "../saju/product-report";
import { buildDaewoonInterpretations } from "../saju/daewoon-knowledge";
import { SAJU_REPORT_MODEL } from "../saju/report-model";
import { collectStars } from "../saju/stars";
import {
  buildNatalEvidence,
  buildSixStepAnalysis,
} from "../saju/natal-evidence";

export const PRODUCT_INSTRUCTIONS = `당신은 부모가 앞으로 만나게 될 자녀의 기질과 삶을 그려보도록 돕는 한국어 출산 택일 서비스의 해설가입니다.
한 번의 응답으로 사주 해석 첫 장(core, 아이콘 sparkles)과 제공된 모든 대운의 해설을 함께 완성합니다. 각 시기의 초점이 중복되거나 모순되지 않게 하세요.
각 장에서 사용한 해석은 입력된 원국의 구체적인 글자, 위치, 십성 또는 기운을 근거로 삼으세요. 일주만 같아도 월지와 시주가 다르면 다른 설명이 나와야 합니다. 입력에 없는 십성, 합충, 뿌리, 격국 성패, 지장간 암합을 만들어 내지 마세요.
분석 순서: ① 일간, 월지의 계절 도움, 지지의 같은 오행 뿌리, 돕는 천간과 기존 강약 판정 ② 월지 본기 십성과 천간 투출 여부를 통한 사회적 쓰임의 단서 ③ 실제 오행의 치우침과 완화할 기운 ④ 제공된 조후/억부 용신과 원국에 있는지 여부 ⑤ 천간, 지지, 지장간의 확인된 관계 ⑥ 원국과 제공된 대운, 세운 자료의 상호작용. 격국의 성패, 암합, 대운과 원국의 합충을 별도 계산하지 않았다면 확정하지 마세요.
첫 장에는 제공된 일주의 한글 또는 한자 표기를 그대로 넣고, 태어난 계절과 전체 기질이 만나는 모습을 설명하세요. 일주, 월지, 오행, 십성, 합충, 용신 중 주제에 맞는 근거를 두 가지 이상 연결하고 전문 용어 뒤에 쉬운 뜻을 붙이세요. 식상생재, 관인상생, 식신제살은 구성 요소의 존재만으로 성립하지 않으므로, 별도 성립 판정이 없는 이 보고서에서는 해당 조합명을 쓰지 마세요.
퍼센트, 수치 비율, SI, 편차, 계산 점수, 내부 코드, '이 날짜에서는', '이 날짜를 선택하면', '프로필에서는', '입력값'은 제목과 본문 모두 금지합니다. 강약을 말할 때에는 오행이나 십성의 실제 위치와 계절을 함께 적고, '든든하게 받치는 기운' 같은 관용 문구를 반복하지 마세요.
첫 장과 대운은 각 550~1100자로 작성하고, 3~4문단을 빈 줄로 구분하세요. 미사여구나 반복 대신 근거, 상호작용, 구체적인 생활 장면, 강점의 과사용과 보완을 담으세요.
서로 다른 기준을 억지로 대비하지 말고 자연스러운 한국어의 한 문장에 한 의미를 담으세요. '다섯 오행이 모두 있으니 모든 경험을 잘 받아들인다'처럼 구성에서 바로 나오지 않는 인과를 금지합니다. 같은 설명을 주제만 바꿔 반복하지 마세요.
각 대운 본문에는 해당 대운의 한글 또는 한자 간지 표기를 그대로 넣으세요. 모든 대운은 천간과 지지 성향이 타고난 장점과 보완점에 무엇을 더하는지 설명하고 해당 연도 흐름과 활용법을 연결합니다. 청소년기와 성인기가 걸친 구간은 앞뒤를 구분하세요. 19세 이후 아기, 아이, 훈육 대신 당사자, 성인이 된 자녀로 쓰고 일, 독립, 관계, 생활 기반을 다루세요.
운명, 성취, 질병, 사고, 재산, 결혼을 확정하거나 부모의 불안과 죄책감을 자극하지 마세요. 제작 과정 설명과 인사는 생략하세요.`;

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
        minItems: 1,
        maxItems: 1,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "icon", "title", "body"],
          properties: {
            id: { type: "string", enum: [SECTION_TOPICS[0][0]] },
            icon: {
              type: "string",
              enum: [SECTION_TOPICS[0][1]],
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
export async function generateReport(day: LuckyDay): Promise<ReportBundle> {
  const provider = resolveAIProvider(process.env);
  if (!provider) return buildProductReport(day);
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
    periods: day.daewoon,
    annualFortunes: day.annualFortunes,
    analysis: buildDaewoonInterpretations(day),
    section: SECTION_TOPICS[0],
  };
  try {
    const response = await fetch(provider.url, {
      method: "POST",
      signal: AbortSignal.timeout(260_000),
      headers: {
        Authorization: `Bearer ${provider.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: provider.model,
        instructions: PRODUCT_INSTRUCTIONS,
        input: JSON.stringify(evidence),
        store: false,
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
    if (!response.ok) return buildProductReport(day);
    const generated = extractResponseJson(await response.json());
    return validateProductReport(generated, day, { preview: true })
      ? { ...generated, source: "ai", version: REPORT_VERSION }
      : buildProductReport(day);
  } catch {
    return buildProductReport(day);
  }
}
export function buildImagePrompt(dayPillar: string) {
  const p = getDayPillarProfile(dayPillar);
  if (!p) throw new Error("지원하지 않는 일주입니다.");
  return `Square original Disney-style 3D animated family film illustration, charming fully clothed Korean toddler, gender-neutral styling, warm expressive face, soft cinematic light, crafted storybook environment. No existing Disney characters or logos. An imaginative symbolic portrait, not a prediction of a real child's appearance. Day-pillar motif: ${p.image}. Personality: ${p.strengths.join(", ")}. Translate motif into background, colors and an age-appropriate prop, not animal body parts. Hopeful, uncluttered composition, no text or watermark.`;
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
      prompt: buildImagePrompt(dayPillar),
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
