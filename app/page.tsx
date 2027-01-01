"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import { ArrowDown } from "lucide-react";

import { BirthdayGift } from "@/components/birthday-gift";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/date-range-picker";
import { LocationCombobox } from "@/components/location-combobox";
import { SiteHeader } from "@/components/site-header";
import {
  DEFAULT_BIRTH_GENDER,
  DEFAULT_BIRTH_LOCATION_ID,
  getBirthLocation,
  type BirthGender,
  type BirthLocation,
} from "@/lib/birth-options";

import type { GuestSearch } from "@/lib/product";
import { GUEST_SEARCH_KEY, serviceRequest } from "@/lib/service-browser";

export default function HomePage() {
  const router = useRouter();
  const [range, setRange] = React.useState<DateRange | undefined>();
  const [gender, setGender] = React.useState<BirthGender>(DEFAULT_BIRTH_GENDER);
  const [location, setLocation] = React.useState<BirthLocation | null>(() =>
    getBirthLocation(DEFAULT_BIRTH_LOCATION_ID),
  );

  const [agreed, setAgreed] = React.useState(false);
  const [transferAgreed, setTransferAgreed] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const canSubmit = Boolean(range?.from && range.to && location && agreed && transferAgreed);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || submitting || !range?.from || !range.to || !location) return;
    setSubmitting(true);
    setError("");
    try {
      const search = await serviceRequest<GuestSearch>("search-create", {
        input: {
          from: format(range.from, "yyyy-MM-dd"),
          to: format(range.to, "yyyy-MM-dd"),
          gender,
          location: location.id,
        },
      });
      sessionStorage.setItem(GUEST_SEARCH_KEY, JSON.stringify(search));
      router.push("/results");
    } catch (error) {
      setError(error instanceof Error ? error.message : "검색을 완료하지 못했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="page-shell flex-1 justify-center py-5 sm:py-10 lg:py-16">
        <div className="grid w-full items-start gap-5 lg:grid-cols-2">
          <section className="birthday-hero surface-card flex min-w-0 flex-col justify-center overflow-hidden px-5 py-7 sm:px-8 sm:py-10 lg:self-stretch lg:p-10">
            <div className="flex items-center justify-between gap-2">
              <h1 className="relative z-10 min-w-0 flex-1 text-[clamp(1.5rem,5.7vw,2.25rem)] leading-[1.24] font-bold tracking-tight break-keep">
                우리 아이의<br />
                <span className="text-[#743b69]">첫 생일</span>을 그려봐요
              </h1>
              <div className="w-[min(29%,8rem)] shrink-0 [container-type:inline-size] lg:w-[min(29%,10rem)]">
                <BirthdayGift />
              </div>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-7 break-keep text-[#553849] sm:text-base">
              출산 후보 기간의 날짜와 시간을 비교하고, 사주로 보는 아이의 기질과 대운을 살펴보세요.
            </p>
            <div className="mt-5">
              <Button asChild size="lg">
                <a href="#birth-search">
                  출산 후보일 찾아보기 <ArrowDown className="size-4" />
                </a>
              </Button>
            </div>
          </section>

          <div className="surface-card scroll-mt-20 p-5 sm:p-7" id="birth-search" tabIndex={-1}>
            <form className="space-y-5" onSubmit={handleSubmit} aria-labelledby="birth-search-title">
              <h2 id="birth-search-title" className="text-xl font-semibold">출산 후보 기간 입력</h2>
              <DateRangePicker value={range} onChange={setRange} />

              <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">성별</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "M" as const, label: "남아" },
                    { value: "F" as const, label: "여아" },
                  ].map((item) => (
                    <Button
                      key={item.value}
                      type="button"
                      variant={gender === item.value ? "default" : "outline"}
                      size="lg"
                      aria-pressed={gender === item.value}
                      onClick={() => setGender(item.value)}
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  출산 지역
                </p>
                <LocationCombobox value={location} onChange={setLocation} />
                <p className="text-xs leading-5 text-muted-foreground">
                  선택한 지역을 기준으로 출생 시간대를 보정해요.
                </p>
              </div>

              <p className="rounded-xl bg-secondary/60 p-3 text-xs leading-6 text-muted-foreground">
                해설과 상징 이미지는 생성형 AI로 작성됩니다. 사주는 미래를
                보장하지 않으며, 출산 일정은 의료진과 먼저 상의해 주세요.
              </p>
              <div className="space-y-3 text-sm">
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={agreed}
                    onChange={(event) => setAgreed(event.target.checked)}
                  />
                  <span>
                    <Link className="underline" href="/terms" target="_blank">이용약관</Link>과{" "}
                    <Link className="underline" href="/privacy" target="_blank">개인정보처리방침</Link>에 동의합니다.
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={transferAgreed}
                    onChange={(event) => setTransferAgreed(event.target.checked)}
                  />
                  <span>
                    <Link className="underline" href="/privacy#overseas" target="_blank">국외이전 안내</Link>를 확인하고 동의합니다.
                  </span>
                </label>
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" size="xl" className="w-full" disabled={!canSubmit || submitting}>
                {submitting ? "길일을 찾고 있어요…" : "길일 찾기"}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
