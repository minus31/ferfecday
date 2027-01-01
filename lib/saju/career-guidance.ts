import type { LuckyDay } from "../lucky-day-types";
import { matchExplanationKnowledge } from "./explanation-knowledge";
import { sajuLabel } from "./stars";

// Parent-facing summaries of the matching career rules in the reference workbook.
const CAREER_RULES: Record<string, { fields: string; environment: string }> = {
  "05_JOB_TR_JOB_UN_01": { fields: "약학, 회계, 공공 행정", environment: "여러 관심사를 탐색한 뒤 전문 자격을 차근차근 쌓을 수 있는 환경" },
  "05_JOB_TR_JOB_UN_02": { fields: "정책 연구, 서비스 기획, 제품 개발", environment: "새로운 아이디어를 제안하고 한 주제를 깊게 다뤄 볼 수 있는 환경" },
  "05_JOB_TR_JOB_UN_03": { fields: "출판, 글쓰기, 보육, 교육", environment: "사람을 돕는 일에서 작은 목표를 직접 정하고 끝맺을 수 있는 환경" },
  "05_JOB_TR_JOB_UN_04": { fields: "기업 연구개발, 공공기관 연구, 임상 연구", environment: "동료와 협업하며 전문성을 쌓고 연구를 이어갈 수 있는 환경" },
  "05_JOB_TR_JOB_UN_05": { fields: "외교, 무역, 마케팅, 방송 콘텐츠", environment: "다양한 사람과 교류하며 새로운 흐름을 접할 수 있는 환경" },
  "05_JOB_TR_JOB_UN_06": { fields: "예체능, 항공, 보건의료", environment: "목표와 맡은 역할이 뚜렷하고 주도적으로 도전할 수 있는 환경" },
  "05_JOB_TR_JOB_UN_07": { fields: "공연 예술, 영상 제작, 디자인", environment: "자신만의 방식으로 표현하고 관객이나 동료의 반응을 받아 볼 수 있는 환경" },
  "05_JOB_TR_JOB_UN_08": { fields: "기업 전문직, 기술 자격 기반 직무", environment: "전문 기술을 쌓고 맡은 일을 자율적으로 이끌 수 있는 환경" },
  "05_JOB_TR_JOB_UN_09": { fields: "국가 자격 기반 전문직, 기술 프리랜서", environment: "자기 판단으로 책임 있게 일하며 고도의 기술을 익힐 수 있는 환경" },
  "05_JOB_TR_JOB_UN_10": { fields: "과학 연구, 실험, 기술 분석", environment: "조용히 관찰하고 자료를 비교하며 원리를 깊이 파고들 수 있는 환경" },
  "05_JOB_TR_JOB_UN_11": { fields: "예술, 디자인, 보건의료, 심리상담", environment: "공감과 표현력을 바탕으로 사람을 돕거나 창작할 수 있는 환경" },
  "05_JOB_TR_JOB_UN_12": { fields: "연구, 발명, 세공, 의료기술 개발", environment: "집중할 시간을 확보하고 정밀한 작업을 반복해 익힐 수 있는 환경" },
  "05_JOB_TR_JOB_UN_13": { fields: "세무·회계, IT 개발, 연구, 자산 관리", environment: "계획을 세우고 자원이나 자료를 꾸준히 관리할 수 있는 환경" },
  "05_JOB_TR_JOB_BIZ_01": { fields: "지식재산, 기술 사업화", environment: "전문 지식이나 기술을 기르고 실제 문제에 적용할 수 있는 환경" },
  "05_JOB_TR_JOB_BIZ_02": { fields: "제품 연구개발, 콘텐츠 기획·유통", environment: "직접 만든 결과물을 선보이고 반응에 맞춰 다듬을 수 있는 환경" },
};

export function getCareerGuidance(day: LuckyDay) {
  const { theme2 } = matchExplanationKnowledge(day);
  const pillar = day.pillars[1];
  return theme2.flatMap(({ id }) => {
    const guidance = CAREER_RULES[id];
    if (!guidance) return [];
    const basis = id.startsWith("05_JOB_TR_JOB_BIZ_")
      ? `일지 십성 ${sajuLabel(pillar.branchSipsin)}`
      : `일지 12운성 ${sajuLabel(pillar.unseong)}`;
    return [{ id, ...guidance, basis }];
  });
}
