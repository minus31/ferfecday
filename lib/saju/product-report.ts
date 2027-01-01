import type { LuckyDay } from "../lucky-day-types";
import { REPORT_VERSION, SECTION_TOPICS, type PeriodReport, type ReportBundle } from "../product";
import { getDayPillarProfile } from "./day-pillar-profiles";
import { getCareerGuidance } from "./career-guidance";
import { buildDaewoonInterpretations } from "./daewoon-knowledge";
import { getDaewoonPeriod } from "./daewoon-ai";
import {
  buildNatalEvidence,
  readableCharacter,
  subjectParticle,
} from "./natal-evidence";

type Role = keyof LuckyDay["strength"]["roleQi"];
const SIPSIN_ROLE: Record<string, Role> = {
  比肩: "bigeop",
  劫財: "bigeop",
  食神: "siksang",
  傷官: "siksang",
  偏財: "jaeseong",
  正財: "jaeseong",
  偏官: "gwanseong",
  正官: "gwanseong",
  偏印: "insung",
  正印: "insung",
};
const SEASON: Record<string, string> = {
  寅: "봄의 시작",
  卯: "봄의 한가운데",
  辰: "봄에서 여름으로 넘어가는 때",
  巳: "여름의 시작",
  午: "여름의 한가운데",
  未: "여름에서 가을로 넘어가는 때",
  申: "가을의 시작",
  酉: "가을의 한가운데",
  戌: "가을에서 겨울로 넘어가는 때",
  亥: "겨울의 시작",
  子: "겨울의 한가운데",
  丑: "겨울에서 봄으로 넘어가는 때",
};
const ROLE: Record<
  Role,
  {
    meaning: string;
    learn: string;
    career: string;
    risk: string;
    example: string;
  }
> = {
  bigeop: {
    meaning: "자기 기준을 세우고 스스로 시작하는 힘",
    learn:
      "공부 순서와 목표를 직접 정하고 스스로 해결한 과정을 설명할 때 몰입하기 쉽습니다. 처음부터 답을 알려주기보다 두 가지 방법 중 어느 것을 시험할지 선택하게 하면 독립적인 사고가 자랍니다",
    career:
      "일의 방향을 제안하고 책임 범위를 직접 맡는 역할에서 주도성이 살아날 수 있습니다. 창업이나 리더 역할만이 답은 아니며, 조직 안에서도 결정권과 결과에 대한 책임이 함께 주어지는 직무가 중요한 선택 기준입니다",
    risk: "자기 방식만 고집하거나 도움을 받는 일을 패배처럼 느끼는 태도",
    example:
      "모둠 과제에서 먼저 계획을 제안한 뒤 친구의 수정 의견도 반영하는지",
  },
  insung: {
    meaning: "배운 것을 깊이 이해하고 마음으로 받아들이는 힘",
    learn:
      "개념의 이유를 이해하고 이미 아는 내용과 연결할 때 기억이 오래갈 수 있습니다. 책이나 설명을 충분히 받아들인 뒤 자기 말로 요약하고 다른 예시에 적용하는 순서가 잘 맞습니다",
    career:
      "정보를 깊이 살피고 전문성을 쌓아 다른 사람의 판단을 돕는 역할에 관심이 이어질 수 있습니다. 연구, 교육, 분석, 상담처럼 지식을 축적하는 과정과 그것을 전달하는 과정을 함께 경험하면 어느 쪽에 더 몰입하는지 구분하기 좋습니다",
    risk: "충분히 알아야 시작할 수 있다는 부담 때문에 행동을 미루는 태도",
    example: "낯선 문제를 읽고 핵심을 정리한 다음 배운 원리로 다시 설명하는지",
  },
  siksang: {
    meaning: "생각과 감각을 말과 결과물로 펼치는 힘",
    learn:
      "듣기만 할 때보다 설명하고 그리며 직접 만들어 볼 때 이해가 선명해질 수 있습니다. 같은 개념을 이야기, 도식, 작은 실험으로 바꿔 표현하게 하면 흥미와 이해 수준을 함께 확인할 수 있습니다",
    career:
      "새로운 아이디어를 실제 결과물로 만드는 기획, 개발, 디자인, 콘텐츠 활동에서 재능을 시험하기 좋습니다. 표현의 화려함보다 이용자의 필요를 이해하고 피드백에 맞춰 고치는 과정을 좋아하는지가 장기 적성을 판단하는 단서입니다",
    risk: "떠오른 생각을 곧바로 말하거나 새 흥미를 좇느라 마무리를 놓치는 태도",
    example: "배운 내용을 그림이나 발표로 바꾼 뒤 수정 의견을 받아 완성하는지",
  },
  jaeseong: {
    meaning: "시간과 자원을 현실적인 결과에 연결하는 힘",
    learn:
      "목표와 완료 기준이 분명할 때 학습 과정을 안정적으로 이어갈 수 있습니다. 분량을 작은 단위로 나누고 스스로 진행을 확인하게 하면 결과를 얻는 기쁨과 꾸준함이 함께 자랍니다",
    career:
      "한정된 자원을 배분하고 계획을 실제 운영으로 옮기는 일에서 현실 감각을 발휘할 수 있습니다. 재무, 운영, 유통, 프로젝트 관리 같은 분야에서도 숫자를 다루는 능력과 사람 사이의 약속을 지키는 능력을 구분해 경험해 보면 좋습니다",
    risk: "눈에 보이는 성과가 늦어지면 과정의 가치를 낮게 보거나 결과에 조급해지는 태도",
    example:
      "과제를 작은 단계로 나누고 정해 둔 기준에 맞춰 끝까지 마무리하는지",
  },
  gwanseong: {
    meaning: "약속과 기준을 지키며 책임을 맡는 힘",
    learn:
      "예측 가능한 순서와 일관된 기준이 있을 때 안심하고 공부에 참여하기 쉽습니다. 정답 여부만 확인하기보다 왜 그 방법을 택했는지 묻고 다른 풀이도 인정해 주면 성실함에 유연성이 더해집니다",
    career:
      "정확한 기준과 공적인 책임이 필요한 업무에서 신뢰를 쌓을 가능성을 살펴볼 수 있습니다. 행정, 품질관리, 법무, 안전, 조직 운영 등은 탐색의 예시이며, 규칙을 그대로 따르는 일과 규칙을 더 좋게 만드는 일 중 어느 쪽에 흥미가 있는지도 중요합니다",
    risk: "실수에 지나치게 엄격하거나 타인의 기대를 자기 기준보다 앞세우는 태도",
    example:
      "맡은 역할을 성실하게 하면서 예상 밖의 상황에서도 기준을 유연하게 조정하는지",
  },
};

export function strengthDescription(day: LuckyDay) {
  if (day.strength.grade.includes("strong"))
    return "스스로 방향을 정하고 밀고 나가는 힘이 살아 있어, 자율성과 협력의 균형이 중요합니다.";
  if (day.strength.grade.includes("weak"))
    return "주변 환경을 세심하게 받아들이며 힘을 모으는 편이라, 익숙한 리듬과 충분한 격려 속에서 장점이 편안하게 드러날 수 있습니다.";
  return "스스로 움직이는 힘과 주변 도움을 받아들이는 힘이 고르게 어우러져, 상황에 맞춰 참여 방식을 바꾸는 유연성을 기대할 수 있습니다.";
}
function clean(text: string) {
  return text
    .replaceAll("·", ", ")
    .replace(/프로필에서는|이 날짜에서는|이날짜에서는/g, "아이의 기질에는");
}
function context(day: LuckyDay) {
  const ranked = (Object.keys(day.strength.roleQi) as Role[]).sort(
    (a, b) =>
      day.strength.roleQi[b].percentage - day.strength.roleQi[a].percentage,
  );
  const first = ROLE[ranked[0]],
    second = ROLE[ranked[1]];
  return {
    first,
    second,
    profile: getDayPillarProfile(day.dayPillar)!,
  };
}

export function buildProductSummary(day: LuckyDay) {
  const { first, second, profile } = context(day);
  const facts = buildNatalEvidence(day);
  const balance = facts.missing.length
    ? `${facts.strongest} 기운이 앞서는 반면 ${facts.missing.join(", ")} 기운은 원국에 직접 드러나지 않아, 관련 경험을 차근차근 넓혀 볼 여지가 있습니다.`
    : `${facts.strongest} 기운이 상대적으로 앞서고 ${facts.weakest} 기운은 차분하게 자리해, 두 기운의 쓰임을 함께 살펴볼 만합니다.`;
  return clean(
    `${day.dayPillarHangul} 일주의 아이는 ${readableCharacter(facts.dayMaster)} 일간이 ${readableCharacter(facts.monthBranch)} 월지를 만난 구성입니다. ${facts.seasonalSupport}. ${balance} ${facts.primaryRole}${subjectParticle(facts.primaryRole)} 중심에 있고 ${facts.secondaryRole}${subjectParticle(facts.secondaryRole)} 뒤를 받칩니다. 시주 ${facts.hourPillar}의 천간에는 ${facts.hourStemGod}${subjectParticle(facts.hourStemGod)} 놓여 있어, ${profile.strengths[0]} 같은 일주 특성이 어떤 방식으로 밖에 드러날지 함께 살펴볼 수 있습니다. ${facts.roots.length ? `${facts.roots[0]}에 같은 오행의 뿌리가 확인됩니다.` : `지지에 같은 오행의 뿌리가 두드러지지 않아 주변의 도움을 활용하는 방식도 함께 보세요.`}`,
  );
}

/** 모델이 응답하지 않거나 개별 항목의 검증이 실패할 때 사용하는 해설. */
export function buildProductReport(day: LuckyDay): ReportBundle {
  const { first, second, profile } = context(day);
  const facts = buildNatalEvidence(day);
  const relationship = ROLE[SIPSIN_ROLE[day.pillars[1].branchSipsin] || "bigeop"];
  const planning = ROLE.jaeseong;
  const career = getCareerGuidance(day)[0];
  const sections: Record<string, string[]> = {
    core: [
      `이 아이에게서 눈여겨볼 모습은 ${first.meaning}입니다. 익숙한 곳에서는 ${profile.strengths[0]} 같은 장점이 먼저 보일 수 있고, 다른 사람과 함께할 때는 ${second.meaning}에도 주목해 볼 만합니다.`,
      `예를 들어 ${first.example} 살펴보세요. ${facts.roots.length ? "익숙한 방식으로 먼저 해 본 다음 새 방법을 소개하면 편안하게 시도할 여지가 생깁니다." : "낯선 활동은 보호자와 한 번 같이 해 보고 혼자 해 볼 차례를 주면 시작하기 편할 수 있습니다."}`,
    ],
    "inner-pace": [
      `${strengthDescription(day)} 새 활동 앞에서 망설인다면 방법이 낯선지, 실수가 걱정되는지 먼저 물어보세요.`,
      "예를 들어 새 수업에 들어가기 전에 처음 할 일을 하나만 함께 정해 보세요. 참여한 뒤에는 결과보다 혼자 시작한 순간이나 도움을 청한 방법을 짚어 주세요.",
    ],
    learning: [
      `${first.learn}. 배운 것을 충분히 익혔는지는 ${second.meaning}이 보이는 다른 활동에서도 살펴볼 수 있습니다.`,
      "예를 들어 읽은 이야기의 결말을 바꿔 말하거나 수학 문제를 그림으로 설명해 보게 하세요. 설명이 막히면 답을 알려주기 전에 막힌 부분을 표시하고 작은 단계부터 다시 시도하게 해 보세요.",
    ],
    "hidden-strength": [
      `첫인상에서 놓치기 쉬운 재능은 ${second.meaning}입니다. ${first.meaning}이 먼저 눈에 띄어도 서로 다른 역할을 맡았을 때 다른 장점이 드러날 수 있습니다.`,
      `예를 들어 가족이 함께 음식을 만들 때는 한 번은 재료를 고르게 하고, 다음에는 만드는 순서를 정리하게 해 보세요. 그중 어떤 일을 다시 맡고 싶어 하는지 물어보면 숨은 흥미를 알아차리기 쉽습니다.`,
    ],
    relationships: [
      `친구 사이에서는 ${relationship.meaning}이 가까워지는 방식에 영향을 줄 수 있습니다. 자기가 먼저 의견을 낼 때와 친구의 제안을 받아들일 때를 함께 살펴보세요.`,
      "예를 들어 두 사람이 서로 다른 놀이를 하고 싶다면 각자 원하는 이유를 말하고 차례로 해 보는 방법을 제안해 보세요. 다툰 뒤 자기 마음을 어떻게 설명하는지도 중요한 관계 경험입니다.",
    ],
    "adult-relationships": [
      `성인이 된 뒤 가까운 관계에서는 ${relationship.meaning}이 편안함과 신뢰를 쌓는 데 도움이 될 수 있습니다. 상대방이 중요하게 여기는 조건도 직접 들어 보는 것이 좋습니다.`,
      "예를 들어 함께 사는 시간을 정할 때 각자 혼자 쉬고 싶은 시간과 함께 보내고 싶은 시간을 따로 이야기해 보세요. 서로에게 기대하는 행동을 구체적으로 말하면 작은 오해를 줄일 수 있습니다.",
    ],
    challenge: [
      `부담이 커지면 ${first.risk}가 나타날 수 있습니다. 평소 좋아하던 활동도 자꾸 미룬다면 무엇을 어려워하는지부터 물어보세요.`,
      "예를 들어 만들기에 손을 대지 못하는 날에는 완성 기준을 낮추고 첫 단계만 함께 정해 보세요. 잠깐 쉰 뒤 다시 할지 다음 날 마저 할지 고르게 하면 부담을 조절하는 연습이 됩니다.",
    ],
    wellbeing: [
      `${first.meaning}을 마음껏 쓰고 난 뒤 어떻게 쉬는지 살펴보세요. 좋아하는 일에 오래 집중한 날에는 다음 일정 전에 조용한 시간이 필요할 수 있습니다.`,
      "예를 들어 바깥 활동 뒤 혼자 책을 읽는 날과 가족과 이야기하는 날에 어떤 쪽이 더 편안한지 물어보세요. 건강이나 발달에 관한 걱정은 의료 전문가와 상의해 주세요.",
    ],
    career: [
      `${career ? `${career.fields} 같은 분야를 탐색해 볼 수 있습니다. ${career.environment}에서 아이가 어떤 활동을 다시 하고 싶어 하는지 살펴보세요` : first.career}. ${second.meaning}을 함께 활용하는 일에도 관심이 이어질 수 있습니다.`,
      "예를 들어 동네 지도를 만드는 작은 프로젝트에서 조사하기, 보기 좋게 꾸미기, 사람에게 설명하기를 번갈아 맡겨 보세요. 피드백을 받은 뒤에도 즐겁게 다시 해 보는 일이 적성을 찾는 단서가 될 수 있습니다.",
    ],
    money: [
      `${planning.meaning}은 돈뿐 아니라 시간과 물건을 쓰는 작은 선택에서도 드러날 수 있습니다. ${first.meaning}이 선택에 어떤 영향을 주는지도 살펴보세요.`,
      "예를 들어 용돈을 쓰기 전에 오늘 사고 싶은 것과 모아서 사고 싶은 것을 하나씩 적게 해 보세요. 며칠 뒤 어떤 선택이 좋았는지 이야기하면 스스로 우선순위를 정하는 연습이 됩니다.",
    ],
    parenting: [
      `${first.meaning}을 살려 주려면 아이에게 직접 고를 몫과 보호자가 정할 경계를 알려주는 편이 좋습니다. ${second.meaning}이 보일 때도 그 순간을 구체적으로 말해 주세요.`,
      `예를 들어 ${first.example} 살피고, 시작할 때만 도울지 중간에 한 번 함께 점검할지 아이와 정해 보세요. 다음번에 어떤 도움이 더 편했는지 짧게 물어볼 수 있습니다.`,
    ],
    "life-flow": [
      `같은 장점도 자라면서 쓰임이 달라질 수 있습니다. ${first.meaning}이 어릴 때는 놀이에서, 성인이 된 뒤에는 스스로 맡은 일이나 관계에서 드러날 수 있습니다.`,
      "예를 들어 어렸을 때 친구들과 놀이 방법을 정하던 경험이 청소년기에는 모둠 활동에서 의견을 조율하는 일로 이어질 수 있습니다. 시기별 해설은 어떤 경험을 더해 보고 싶은지 생각하는 데 활용해 보세요.",
    ],
  };
  const flow = buildDaewoonInterpretations(day);
  return {
    version: REPORT_VERSION,
    source: "local",
    sections: SECTION_TOPICS.map(([id, icon, title]) => ({
      id, icon, title, body: sections[id].map(clean).join("\n\n"),
    })),
    periods: day.daewoon.map((period) => {
      const { ageRange } = getDaewoonPeriod(day, period.index)!;
      const adult = ageRange[0] >= 19;
      const lead = ROLE[SIPSIN_ROLE[period.stemSipsin] || "bigeop"];
      const support = ROLE[SIPSIN_ROLE[period.branchSipsin] || "bigeop"];
      const approach = (flow.find((item) => item.index === period.index)?.deltaScore ?? 0) >= 0
        ? "익숙한 장점을 새로운 활동에서도 써 볼 여지가 있습니다."
        : "이미 잘하고 있는 일을 정리하고 여유를 확보해 보세요.";
      const example = adult
        ? "예를 들어 일과 생활에서 맡고 있는 일을 적어 보고, 더 깊게 맡고 싶은 일과 도움을 요청할 일을 나눠 보세요."
        : "예를 들어 새 학교나 모임에서 작은 역할 하나를 맡아 보고, 어떤 부분이 즐거웠는지 함께 이야기해 보세요.";
      return {
        index: period.index,
        title: `${ageRange[0]}~${ageRange[1]}세, ${period.ganziHangul}의 흐름`,
        body: clean(`이 시기에는 ${lead.meaning}을 살펴볼 만합니다. 여기에 ${support.meaning}이 더해질 수 있습니다. ${approach}\n\n${example} 다음에도 하고 싶은 일이나 도움이 필요한 부분을 알아차리는 것부터 시작해 보세요.`),
      };
    }),
  };
}

export const INTERNAL_COPY =
  /%|퍼센트|\bSI\b|σ|생조\s*\d|극설\s*\d|raw.?score|base.?score|이\s?날짜(?:에서는|를 선택|의)|프로필에서는|입력값|계산 결과에서는|\d+(?:\.\d+)?\s*점/i;
export function reportGroundingIssues(bundle: ReportBundle, day: LuckyDay) {
  const issues: string[] = [];
  const facts = buildNatalEvidence(day);
  const body = [...bundle.sections, ...bundle.periods]
    .map((item) => item?.body ?? "")
    .join("\n");
  if (
    facts.missing.length &&
    /(?:다섯|오행\s?다섯).*오행.*모두|오행이 모두 (?:갖춰|자리)/.test(body)
  )
    issues.push("원국에 없는 오행을 모두 있다고 서술");
  if (
    /다섯 오행이 모두 자리해 여러 경험을 받아들일 바탕|한 가지 재능에 머물기보다 자기 방식으로 배우고|든든하게 받치는 기운/.test(
      body,
    )
  )
    issues.push("반복적이거나 근거가 약한 상투 표현");
  if (/식상생재|관인상생|식신제살|지장간 암합|격국의 성패/.test(body))
    issues.push("별도 성립 판정이 없는 해석");
  for (const match of body.matchAll(/([甲乙丙丁戊己庚辛壬癸])\s?일간/g))
    if (match[1] !== facts.dayMaster) issues.push(`일간 불일치: ${match[1]}`);
  for (const match of body.matchAll(/([子丑寅卯辰巳午未申酉戌亥])\s?월지/g))
    if (match[1] !== facts.monthBranch) issues.push(`월지 불일치: ${match[1]}`);
  return issues;
}
const TECHNICAL_COPY = /[一-龯]|원국|일간|일지|월지|천간|지장간|십성|용신|신강|신약|억부|조후|신살/;

function validCopy(title: unknown, body: unknown) {
  return typeof title === "string" && title.length >= 5 && title.length <= 70 &&
    typeof body === "string" && body.length >= 90 && body.length <= 1500 &&
    body.split(/\n\s*\n/).length >= 2 &&
    !INTERNAL_COPY.test(title + " " + body) && !TECHNICAL_COPY.test(body);
}

export function validateReportSection(
  value: unknown, day: LuckyDay,
): value is ReportBundle["sections"][number] {
  const section = value as ReportBundle["sections"][number];
  if (!section || !SECTION_TOPICS.some(([id, icon]) => section.id === id && section.icon === icon) ||
      !validCopy(section.title, section.body)) return false;
  if (section.id === "wellbeing" && (!/의료|의사/.test(section.body) ||
      /간암|폐암|심장병|당뇨|고혈압|불임|단명/.test(section.body))) return false;
  return reportGroundingIssues({ sections: [section], periods: [], source: "ai", version: REPORT_VERSION }, day).length === 0;
}

export function validateReportPeriod(value: unknown, day: LuckyDay): value is PeriodReport {
  const period = value as PeriodReport;
  if (!period || !Number.isInteger(period.index) || !validCopy(period.title, period.body)) return false;
  const span = getDaewoonPeriod(day, period.index);
  if (!span || (span.ageRange[0] >= 19 && /(?:아기|아이(?:가|는|를|에게|의)|훈육)/.test(period.body))) return false;
  return reportGroundingIssues({ sections: [], periods: [period], source: "ai", version: REPORT_VERSION }, day).length === 0;
}

export function validateProductReport(value: unknown, day: LuckyDay): value is ReportBundle {
  const bundle = value as ReportBundle;
  return !!bundle && Array.isArray(bundle.sections) && bundle.sections.length === SECTION_TOPICS.length &&
    bundle.sections.every((section, index) => validateReportSection(section, day) && section.id === SECTION_TOPICS[index][0]) &&
    new Set(bundle.sections.map((section) => section.body)).size === SECTION_TOPICS.length &&
    Array.isArray(bundle.periods) && bundle.periods.length === day.daewoon.length &&
    bundle.periods.every((period, index) => validateReportPeriod(period, day) && period.index === day.daewoon[index].index);
}
