import type { LuckyDay } from "@/lib/lucky-day-types";

export function LuckyDayScore({ day }: { day: LuckyDay }) {
  const { daewoonAverageBaseScore, adjustments } = day.scoring.breakdown;
  return (
    <details className="rounded-xl bg-primary/5 px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium text-primary">
        점수 산정 보기
      </summary>
      <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 tabular-nums">
        <dt>대운 평균 기본 점수</dt>
        <dd>{daewoonAverageBaseScore.toFixed(1)}점</dd>
        <dt>십성, 운성, 신살, 길성 등 가감 합계</dt>
        <dd>{adjustments > 0 ? "+" : ""}{adjustments.toFixed(1)}점</dd>
        <dt className="font-semibold">종합 점수</dt>
        <dd className="font-semibold">{day.score.toFixed(1)}점</dd>
      </dl>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        종합 점수는 기본 점수와 가감 합계를 더한 뒤 0~100점 범위로 표시한 사주 비교 지표예요.
        표시 자릿수에 따라 합계에 차이가 날 수 있어요.
      </p>
    </details>
  );
}
