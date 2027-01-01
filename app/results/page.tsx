"use client";
import * as React from "react";
import Link from "next/link";
import { BirthdayGift } from "@/components/birthday-gift";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { LuckyDayCard } from "@/components/lucky-day-card";
import { LuckyDayDetailDialog } from "@/components/lucky-day-detail-dialog";
import { GUEST_SEARCH_KEY } from "@/lib/service-browser";
import type { LuckyDay } from "@/lib/lucky-day-types";
import type { GuestSearch } from "@/lib/product";
export default function ResultsPage() {
  const [search, setSearch] = React.useState<GuestSearch | null>(null);
  const [selected, setSelected] = React.useState<LuckyDay | null>(null);
  const [ready, setReady] = React.useState(false);
  const detailHistory = React.useRef(false);
  React.useEffect(() => {
    const close = () => {
      detailHistory.current = false;
      setSelected(null);
    };
    window.addEventListener("popstate", close);
    try {
      const stored = sessionStorage.getItem(GUEST_SEARCH_KEY);
      if (stored) setSearch(JSON.parse(stored) as GuestSearch);
    } catch {
      setSearch(null);
    }
    setReady(true);
    return () => window.removeEventListener("popstate", close);
  }, []);
  function select(day: LuckyDay) {
    if (!detailHistory.current) {
      window.history.pushState(
        { ...window.history.state, birthdayGiftDetail: day.id },
        "",
      );
      detailHistory.current = true;
    }
    setSelected(day);
  }
  function close(open: boolean) {
    if (open) return;
    setSelected(null);
    if (detailHistory.current) {
      detailHistory.current = false;
      window.history.back();
    }
  }
  return (
    <>
      <SiteHeader />
      <main className="page-shell flex-1 space-y-6 py-8">
        <section className="surface-card space-y-4 p-6">
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="ghost">
              <Link href="/">← 다시 선택하기</Link>
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-5">
            <h1 className="text-3xl font-semibold">출산 후보일을 찾았어요</h1>
            {search && (
              <div className="size-16 shrink-0 [container-type:inline-size]">
                <BirthdayGift open />
              </div>
            )}
          </div>
          {search && (
            <>
              <p className="text-sm leading-7">
                {search.input.from} ~ {search.input.to},{" "}
                {search.input.gender === "M" ? "남아" : "여아"},{" "}
                {search.result.location.label}
              </p>
              <p className="text-sm leading-7 text-muted-foreground">
                선택한 기간의 {search.result.candidates}개 시간대를 사주 점수로 비교했어요.
                종합 점수가 같으면 0~100점 범위를 적용하기 전 점수, 날짜와 시간 순으로 비교합니다.
                같은 일주가 다섯 번 이어지면 다른 일주를 먼저 보여드려요.
              </p>
              <p className="text-xs text-primary">
                전체 사주 해석과 사주표, 대운 해설을 무료로 볼 수 있습니다.
              </p>
            </>
          )}
          <p className="text-xs leading-6 text-muted-foreground">
            해설과 그림은 생성형 AI를 활용합니다. 전통 사주 해석은 가능성을
            살펴보는 참고 정보이며, 실제 출산 일정은 담당 의료진과 결정해
            주세요.
          </p>
        </section>
        {!ready ? (
          <p role="status" className="soft-panel">결과를 불러오고 있어요…</p>
        ) : !search ? (
          <section role="alert" className="surface-card space-y-4 p-6">
            <p>이 탭에 검색 결과가 없습니다. 홈에서 새로 검색해 주세요.</p>
            <Button asChild><Link href="/">길일 다시 찾기</Link></Button>
          </section>
        ) : (
          <section className="space-y-4">
            <h2 className="text-sm font-semibold">
              추천 후보 {search.result.results.length}개
            </h2>
            {search.result.results.map((day) => (
              <LuckyDayCard
                key={day.id}
                day={day}
                featured={day.rank === 1}
                onClick={() => select(day)}
              />
            ))}
          </section>
        )}
      </main>
      {search && selected && (
        <LuckyDayDetailDialog
          key={selected.id}
          input={search.input}
          day={selected}
          open={!!selected}
          onOpenChange={close}
        />
      )}
    </>
  );
}
