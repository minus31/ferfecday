"use client";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LuckyDayScore } from "@/components/lucky-day-score";
import { DayPillarPortrait } from "@/components/day-pillar-portrait";
import type { LuckyDay } from "@/lib/lucky-day-types";
import { getDayPillarProfile } from "@/lib/saju/day-pillar-profiles";
import { buildProductSummary } from "@/lib/saju/product-report";
export function LuckyDayCard({
  day,
  featured,
  onClick,
}: {
  day: LuckyDay;
  featured?: boolean;
  onClick?: () => void;
}) {
  const profile = getDayPillarProfile(day.dayPillar);
  const correction = day.timeCorrection.correctionMinutes;
  return (
    <article
      className={`surface-card space-y-5 p-5 sm:p-6 ${featured ? "border-primary/30 bg-gradient-to-br from-amber-50/70 to-white" : ""}`}
    >
      <div className="flex flex-col gap-5 sm:flex-row">
        <DayPillarPortrait
          pillar={day.dayPillar}
          gender={day.gender}
          label={day.dayPillarHangul}
        />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-sm font-semibold text-primary">
            선택한 기간 내 {day.rank}위
          </p>
          <h3 className="text-xl font-semibold">
            {format(new Date(`${day.date}T00:00:00`), "yyyy.MM.dd (EEE)", {
              locale: ko,
            })}
            <span className="mt-1 block text-lg">{day.timeLabel}</span>
          </h3>
          <p className="text-sm">
            {day.location.label}, {day.dayPillarHangul}({day.dayPillar})
          </p>
          <p className="text-xs leading-6 text-muted-foreground">
            출생지 위치 기준 {correction > 0 ? "+" : ""}
            {correction}분 보정. 위 시간대는 보정치를 반영한 실제 한국
            표준시입니다.
          </p>
          {featured && (
            <p className="text-sm leading-6">
              8개 대운의 오행 균형과 십성, 신살 등의 가감 항목을 합산해
              선택한 기간에서 가장 앞선 후보예요.
            </p>
          )}
          <LuckyDayScore day={day} />
        </div>
      </div>
      <div className="space-y-3 border-t pt-4">
        {profile && (
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-rose-50 px-3 py-2.5 text-rose-900 dark:bg-rose-950 dark:text-rose-100">
              <h4 className="text-xs font-semibold">강점</h4>
              <p className="mt-1 text-sm leading-6">{profile.strengths.join(", ")}</p>
            </div>
            <div className="rounded-xl bg-sky-50 px-3 py-2.5 text-sky-900 dark:bg-sky-950 dark:text-sky-100">
              <h4 className="text-xs font-semibold">보완점</h4>
              <p className="mt-1 text-sm leading-6">{profile.cautions.join(", ")}</p>
            </div>
          </div>
        )}
        <p className="whitespace-pre-line text-sm leading-7 text-foreground/80">
          {buildProductSummary(day)}
        </p>
      </div>
      <div className="flex justify-end">
        <Button onClick={onClick}>
          상세 보고서 보기 <ArrowRight className="size-4" />
        </Button>
      </div>
    </article>
  );
}
