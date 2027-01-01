"use client";
import * as React from "react";
import { Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LuckyDayScore } from "@/components/lucky-day-score";
import { Button } from "@/components/ui/button";
import { loadReport } from "@/lib/service-browser";
import { SECTION_TOPICS, type PeriodReport, type ReportUpdate, type SearchInput } from "@/lib/product";
import type { LuckyDay, LuckyPillar } from "@/lib/lucky-day-types";
import { getCareerGuidance } from "@/lib/saju/career-guidance";
import { strengthDescription } from "@/lib/saju/product-report";
import {
  getCharacterElement,
  getTenGodEvidence,
  readableCharacter,
} from "@/lib/saju/natal-evidence";
import { collectStars, sajuLabel } from "@/lib/saju/stars";
import { getDaewoonPeriod } from "@/lib/saju/daewoon-ai";
const ELEMENTS = {
  tree: "목",
  fire: "화",
  earth: "토",
  metal: "금",
  water: "수",
};
type Element = keyof typeof ELEMENTS;
const AXES_BY_DAY_MASTER = {
  tree: ["tree", "fire", "earth", "metal", "water"],
  fire: ["fire", "earth", "metal", "water", "tree"],
  earth: ["earth", "metal", "water", "fire", "tree"],
  metal: ["metal", "water", "earth", "fire", "tree"],
  water: ["water", "tree", "fire", "earth", "metal"],
} satisfies Record<Element, Element[]>;
const COLORS = {
  tree: "#21734a",
  fire: "#ae3e4c",
  earth: "#976421",
  metal: "#535d68",
  water: "#315b94",
};
const GOD_MEANINGS: Record<string, string> = {
  비겁: "자기 기준과 협력",
  식상: "표현과 결과물",
  재성: "자원과 현실 감각",
  관성: "기준과 책임",
  인성: "배움과 수용",
};
const ROLE_QI_KEYS = {
  비겁: "bigeop",
  식상: "siksang",
  재성: "jaeseong",
  관성: "gwanseong",
  인성: "insung",
} as const;
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border bg-card p-4 sm:p-6">
      <h3 className="text-xl font-semibold">{title}</h3>
      <div className="mt-5">{children}</div>
    </section>
  );
}
function Paragraphs({ body }: { body: string }) {
  return (
    <div className="space-y-4 text-sm leading-8 text-foreground/85 sm:text-[15px]">
      {body.split(/\n\s*\n/).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}
function SajuTable({ day }: { day: LuckyDay }) {
  const rows: Array<[string, (p: LuckyPillar) => string]> = [
    ["천간", (p) => p.stem],
    ["십성", (p) => sajuLabel(p.stemSipsin)],
    ["지지", (p) => p.branch],
    ["십성", (p) => sajuLabel(p.branchSipsin)],
    ["지장간", (p) => p.jigang],
    ["12운성", (p) => sajuLabel(p.unseong)],
    ["12신살", (p) => sajuLabel(p.sinsal)],
  ];
  const colored = (value: string, label: string) => (
    <span className="inline-flex flex-wrap justify-center gap-1">
      {[...value]
        .filter((char) => !/\s/.test(char))
        .map((char, index) => {
          const element = getCharacterElement(char);
          return (
            <span
              key={`${char}-${index}`}
              className="inline-block rounded-md px-1 py-0.5"
              style={element ? { color: COLORS[element] } : undefined}
              aria-label={
                element ? `${label} ${char}, ${ELEMENTS[element]}` : undefined
              }
              title={element ? `${char}, ${ELEMENTS[element]}` : undefined}
            >
              {char}
            </span>
          );
        })}
    </span>
  );
  return (
    <Section title="사주 원국">
      <table className="w-full table-fixed border-collapse text-center text-xs sm:text-sm">
        <caption className="sr-only">
          시주, 일주, 월주, 년주별 사주 구성
        </caption>
        <thead>
          <tr>
            <th className="w-14 border p-2">구분</th>
            {day.pillars.map((p) => (
              <th key={p.name} className="border bg-secondary/40 p-2">
                {p.name}
                <span className="mt-1 block font-normal text-muted-foreground">
                  {p.ganziHangul}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, render], index) => (
            <tr key={`${label}-${index}`}>
              <th className="border bg-secondary/30 p-2 font-medium">
                {label}
              </th>
              {day.pillars.map((p) => (
                <td
                  key={p.name}
                  className={`break-words border px-1 py-3 ${label === "천간" || label === "지지" ? "text-2xl font-bold sm:text-3xl" : ""}`}
                >
                  {["천간", "지지", "지장간"].includes(label)
                    ? colored(render(p), `${p.name} ${label}`)
                    : render(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">
        글자색은 오행을 뜻합니다:{" "}
        {Object.entries(ELEMENTS).map(([key, name], index) => (
          <React.Fragment key={key}>
            {index > 0 ? ", " : ""}
            <span style={{ color: COLORS[key as keyof typeof COLORS] }}>
              {name}
            </span>
          </React.Fragment>
        ))}
        . 지장간은 각 지지 안에 있는 천간입니다.
      </p>
    </Section>
  );
}
function Elements({ day }: { day: LuckyDay }) {
  const keys = AXES_BY_DAY_MASTER[day.strength.dayMasterElement];
  const axisLabels = keys.map((key) => ELEMENTS[key]).join(", ");
  const points = keys.map((key, i) => {
    const angle = ((-90 + i * 72) * Math.PI) / 180;
    return { key, x: 50 + 28 * Math.cos(angle), y: 50 + 28 * Math.sin(angle) };
  });
  const data = points
    .map(({ key, x, y }) => {
      const size = Math.max(
        0,
        Math.min(1, day.elementQi.percentages[key] / 40),
      );
      return `${50 + (x - 50) * size},${50 + (y - 50) * size}`;
    })
    .join(" ");
  const gods = getTenGodEvidence(day);
  const rankedRoles = Object.values(ROLE_QI_KEYS).sort(
    (left, right) =>
      day.strength.roleQi[right].percentage -
      day.strength.roleQi[left].percentage,
  );
  const roleWeight = (name: string) => {
    const key = ROLE_QI_KEYS[name as keyof typeof ROLE_QI_KEYS];
    const value = day.strength.roleQi[key].percentage;
    const rank = rankedRoles.indexOf(key);
    return value === 0
      ? "역할 비중이 거의 없음"
      : rank < 2
        ? "상대적으로 앞서는 역할"
        : rank === 2
          ? "중간 정도의 역할"
          : "비교적 조용한 역할";
  };
  return (
    <Section title="오행의 어우러짐">
      <div className="grid items-center gap-4 sm:grid-cols-2">
        <svg
          viewBox="0 0 100 100"
          className="mx-auto w-full max-w-xs"
          role="img"
          aria-label={`다섯 오행의 상대적인 강약, 위에서 시계 방향으로 ${axisLabels}`}
        >
          <title>오행의 상대적인 강약과 네 단계 오각형 눈금</title>
          {[0.25, 0.5, 0.75, 1].map((size) => (
            <polygon
              key={size}
              data-testid="element-grid-ring"
              points={points
                .map(
                  (p) => `${50 + (p.x - 50) * size},${50 + (p.y - 50) * size}`,
                )
                .join(" ")}
              fill="none"
              stroke="#a8a29e"
              strokeOpacity={size === 1 ? 0.8 : 0.55}
              strokeWidth={size === 1 ? 0.8 : 0.5}
            />
          ))}
          {points.map((p) => (
            <line
              key={p.key}
              x1="50"
              y1="50"
              x2={p.x}
              y2={p.y}
              stroke="#a8a29e"
              strokeOpacity=".55"
              strokeWidth=".5"
            />
          ))}
          <polygon
            data-testid="element-data-polygon"
            points={data}
            fill="rgba(110,59,99,.12)"
            stroke="#6e3b63"
            strokeWidth=".7"
          />
          {points.map((p) => (
            <text
              key={p.key}
              x={50 + (p.x - 50) * 1.35}
              y={51 + (p.y - 50) * 1.35}
              fill={COLORS[p.key]}
              textAnchor="middle"
              fontSize="5"
            >
              {ELEMENTS[p.key]}
            </text>
          ))}
        </svg>
        <div className="space-y-3 text-sm leading-7">
          <p>
            오각형의 맨 위에 본원인 {ELEMENTS[keys[0]]}을 두고, 시계 방향으로{" "}
            {axisLabels} 순서로 배치했습니다. 중심에서 멀수록 해당 오행의 비중이 큽니다.
          </p>
          <p>
            일간 {readableCharacter(day.pillars[1].stem)}을 기준으로 각 기운이 어떤 역할을 하는지는
            아래 십성 구성에서 확인할 수 있습니다.
          </p>
        </div>
      </div>
      <div className="mt-6 space-y-3" aria-label="일간 기준 십성 구성">
        <h4 className="font-semibold">일간 기준 십성 구성</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {gods.map((group) => (
            <div
              key={group.name}
              className="rounded-xl border bg-secondary/20 p-4"
            >
              <h5 className="font-semibold">
                {group.name}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {GOD_MEANINGS[group.name]}
                </span>
              </h5>
              <p className="mt-1 text-xs text-muted-foreground">
                {roleWeight(group.name)}
              </p>
              <div className="mt-3 space-y-3 text-xs leading-5">
                {group.gods.map((god) => (
                  <div
                    key={god.name}
                    className="border-t pt-2 first:border-0 first:pt-0"
                  >
                    <strong className="block text-sm">{god.name}</strong>
                    <p className="mt-1">
                      겉글자:{" "}
                      {god.visible.length ? god.visible.join(", ") : "없음"}
                    </p>
                    <p>
                      지장간:{" "}
                      {god.hidden.length ? god.hidden.join(", ") : "없음"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs leading-6 text-muted-foreground">
          역할의 강약은 일간을 기준으로 오행 전체를 비교한 것이며, 아래 각
          십성의 존재 여부는 실제 글자의 위치입니다. 존재만으로 성격이나 운명을
          단정하지 않습니다.
        </p>
      </div>
      <p className="mt-4 text-xs leading-6 text-muted-foreground">
        오행은 기질의 서로 다른 쓰임을 살펴보는 전통적 분류입니다. 많고
        적음만으로 좋고 나쁨이나 건강을 판단하지 않습니다.
      </p>
    </Section>
  );
}
function Stars({ day }: { day: LuckyDay }) {
  const stars = collectStars(day);
  return (
    <Section title="신살과 길성">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {day.pillars.map((p, i) => (
          <div key={p.name} className="rounded-xl border p-3">
            <h4 className="mb-3 text-sm font-semibold">
              {p.name}, {p.ganziHangul}
            </h4>
            <ul className="space-y-2 text-xs leading-5">
              {stars.pillars[i].map((star) => (
                <li key={star}>{star}</li>
              ))}
              {!stars.pillars[i].length && <li>해당 없음</li>}
            </ul>
          </div>
        ))}
      </div>
      {stars.relations.length > 0 && (
        <div className="mt-4 rounded-xl bg-secondary/40 p-4">
          <h4 className="text-sm font-semibold">
            기둥 사이에서 함께 작용하는 관계
          </h4>
          <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            {stars.relations.map((relation) => (
              <li key={relation}>{relation}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-xs leading-6 text-muted-foreground">
        현재 계산 체계에서 확인된 신살, 길성, 공망과 지지 관계를 모두
        표시합니다. 원진, 귀문, 형, 충 같은 이름은 조율할 긴장을 상징하며 사고,
        질병, 불행의 예고가 아닙니다. 신살의 채택 범위는 명리 학파마다 다릅니다.
      </p>
    </Section>
  );
}
function FortuneFlow({
  day,
  periods,
}: {
  day: LuckyDay;
  periods: PeriodReport[];
}) {
  const [selected, setSelected] = React.useState(day.daewoon[0]?.index || 1);
  const period = getDaewoonPeriod(day, selected);
  return (
    <Section title="대운과 세운">
      <p className="text-sm leading-7 text-muted-foreground">
        준비된 시기부터 해설을 볼 수 있어요. 아래 연령을 선택하면 해당 시기의 세운이 표시됩니다.
      </p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-3">
        {day.daewoon.map((item) => (
          <button
            key={item.index}
            aria-pressed={selected === item.index}
            onClick={() => setSelected(item.index)}
            className={`w-24 shrink-0 rounded-xl border p-3 text-center ${selected === item.index ? "border-primary bg-primary/5" : ""}`}
          >
            <span className="block text-xs">{item.age}세부터</span>
            <strong className="my-2 block text-xl">{item.ganzi}</strong>
            <span className="block text-xs">{item.ganziHangul}</span>
            <span className="mt-2 block text-[11px] text-muted-foreground">
              {sajuLabel(item.stemSipsin)}, {sajuLabel(item.branchSipsin)}
              <br />
              {sajuLabel(item.unseong)}, {sajuLabel(item.sinsal)}
              {item.isGongmang ? ", 공망" : ""}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {periods.map((item) => (
          <details
            key={item.index}
            className="rounded-xl border p-4"
            open={item.index === selected}
          >
            <summary className="cursor-pointer text-sm font-semibold">
              {item.title}
            </summary>
            <div className="mt-4">
              <Paragraphs body={item.body} />
            </div>
          </details>
        ))}
      </div>
      {period && (
        <div className="mt-6 border-t pt-5">
          <h4 className="font-semibold">
            {period.yearRange[0]}~{period.yearRange[1]}년의 세운
          </h4>
          <div className="mt-4 flex gap-3 overflow-x-auto pb-3">
            {period.annualFortunes.map((item) => (
              <div
                key={item.year}
                className="w-24 shrink-0 rounded-xl bg-secondary/40 p-3 text-center text-xs leading-6"
              >
                <p>{item.year}년</p>
                <strong className="text-xl">{item.ganzi}</strong>
                <p>{item.ganziHangul}</p>
                <p>
                  {sajuLabel(item.stemSipsin)}, {sajuLabel(item.branchSipsin)}
                </p>
                <p>
                  {sajuLabel(item.unseong)}, {sajuLabel(item.sinsal)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </Section>
  );
}
export function LuckyDayDetailDialog({
  day,
  input,
  open,
  onOpenChange,
}: {
  day: LuckyDay;
  input: SearchInput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  type SectionUpdate = Extract<ReportUpdate, { type: "section" }>;
  type PeriodUpdate = Extract<ReportUpdate, { type: "period" }>;
  const [sections, setSections] = React.useState<Record<string, SectionUpdate>>({});
  const [periods, setPeriods] = React.useState<Record<number, PeriodUpdate>>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [retry, setRetry] = React.useState(0);
  React.useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    void loadReport(input, day.id, (update) => {
      if (controller.signal.aborted) return;
      if (update.type === "section")
        setSections((current) => ({ ...current, [update.value.id]: update }));
      else if (update.type === "period")
        setPeriods((current) => ({ ...current, [update.value.index]: update }));
      else setLoading(false);
    }, controller.signal).catch((error) => {
      if (!controller.signal.aborted) {
        setLoading(false);
        setError(error.message);
      }
    });
    return () => controller.abort();
  }, [open, input, day.id, retry]);
  const readySections = SECTION_TOPICS.flatMap(([id]) => sections[id] ? [sections[id]] : []);
  const careerGuidance = getCareerGuidance(day);
  const career = sections.career?.value;
  const readyPeriods = day.daewoon.flatMap(({ index }) => periods[index] ? [periods[index].value] : []);
  const hasBasicCopy = readySections.some(({ source }) => source === "local") ||
    Object.values(periods).some(({ source }) => source === "local");
  const hasAiCopy = readySections.some(({ source }) => source === "ai") ||
    Object.values(periods).some(({ source }) => source === "ai");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94dvh] w-[calc(100vw-1rem)] max-w-4xl overflow-y-auto overflow-x-hidden p-3 pt-12 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            아이의 가능성을 만나는 사주 보고서
          </DialogTitle>
          <DialogDescription>
            {day.date}, {day.timeLabel}, {day.location.label}
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-primary">
          선택한 기간 내 {day.rank}위
        </p>
        <p className="text-xs leading-6 text-muted-foreground">
          표시 시간대는 지역 보정을 반영한 실제 한국 표준시입니다. 출산 일정은
          의료진과 상의해 주세요.
        </p>
        <LuckyDayScore day={day} />
        <SajuTable day={day} />
        <Section title="사주 해석">
          <p className="mb-5 flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="size-4" />
            {hasAiCopy && hasBasicCopy ? "AI 맞춤 해설과 기본 해설"
              : hasAiCopy ? "AI 생성 맞춤 해설"
              : hasBasicCopy ? "사주 구성에 따른 기본 해설"
              : "전통 사주를 바탕으로 한 참고 콘텐츠"}
          </p>
          {loading && (
            <p role="status" className="mb-4 text-sm text-muted-foreground">
              준비된 해설부터 보여드려요. 사주 해석 {readySections.length}/{SECTION_TOPICS.length}장, 대운 {readyPeriods.length}/{day.daewoon.length}개
            </p>
          )}
          {error && (
            <div role="alert" className="mb-4 space-y-3">
              <p className="text-sm text-destructive">{error}</p>
              <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>
                다시 불러오기
              </Button>
            </div>
          )}
          <div className="space-y-3">
            {readySections.filter(({ value }) => value.id !== "career").map(({ value: section }) => (
              <details
                key={section.id}
                open={section.id === "core"}
                className="rounded-xl border p-4 sm:p-5"
              >
                <summary className="cursor-pointer font-semibold leading-7">
                  {section.title}
                </summary>
                <div className="mt-5">
                  <Paragraphs body={section.body} />
                </div>
              </details>
            ))}
          </div>
        </Section>
        <Stars day={day} />
        <Section title="기질로 보는 적성과 직업">
          <p className="text-sm leading-6 text-muted-foreground">
            사주에서 읽은 기질을 바탕으로 관심사와 잘 맞는 환경을 탐색해 보세요.
          </p>
          <div className="mt-4 space-y-3">
            {careerGuidance.map(({ id, fields, environment, basis }) => (
              <div key={id} className="rounded-xl bg-primary/5 p-4">
                <p className="font-semibold text-primary">{fields}</p>
                <p className="mt-1 text-sm leading-6">{environment}</p>
                <p className="mt-2 text-xs text-muted-foreground">해석 근거는 {basis}입니다.</p>
              </div>
            ))}
            {career && (
              <details className="rounded-xl border p-4 sm:p-5">
                <summary className="cursor-pointer font-semibold leading-7">{career.title}</summary>
                <div className="mt-5"><Paragraphs body={career.body} /></div>
              </details>
            )}
          </div>
        </Section>
        <Elements day={day} />
        <Section title="균형을 돕는 용신">
          <p className="font-semibold text-primary">
            {day.yongshin.method === "johu" ? "조후용신" : "억부용신"},{" "}
            {ELEMENTS[day.yongshin.element]} 기운
          </p>
          <p className="mt-3 text-sm leading-7">
            {day.yongshin.method === "johu"
              ? "태어난 계절의 치우침을 조절하는 방향을 먼저 살핍니다."
              : "스스로 버티는 힘과 바깥으로 쓰는 힘의 균형을 살핍니다."}{" "}
            용신은 부족한 숫자를 채우거나 정해진 색을 쓰면 운이 바뀐다는 뜻이
            아니라, 사주의 강점을 무리 없이 펼칠 환경을 이해하는 기준입니다.
          </p>
        </Section>
        <Section title="신강과 신약, 힘을 쓰는 방식">
          <p className="font-semibold text-primary">
            {day.strength.gradeLabel}
          </p>
          <p className="mt-3 text-sm leading-7">
            {strengthDescription(day)} 신강이 무조건 좋거나 신약이 나쁘다는
            의미는 아니며, 각자에게 편안한 도전과 지원의 정도가 다르다는
            관점으로 읽어주세요.
          </p>
        </Section>
        <FortuneFlow day={day} periods={readyPeriods} />
      </DialogContent>
    </Dialog>
  );
}
