"use client";

import { useQuery } from "@tanstack/react-query";
import { QueryState } from "@/components/ui";
import { api } from "@/lib/api";
import { formatNumber, formatPercent } from "@/lib/format";
import type { BehaviorDay } from "@/lib/types";

type Counts = Omit<BehaviorDay, "day">;

/** 단계 하나: 비율 = part / whole */
interface Step {
  label: string;
  part: keyof Counts;
  whole: keyof Counts;
  hint: string;
}

const FUNNEL: Step[] = [
  {
    label: "프로필 입력 도달률",
    part: "profileSetup",
    whole: "visitors",
    hint: "새 방문자 중 프로필 입력 화면까지 온 비율",
  },
  {
    label: "프로필 입력 완료율",
    part: "profileAccounts",
    whole: "profileSetup",
    hint: "입력 화면까지 온 방문자 중 계정이 생긴 비율",
  },
];

const FIRST_DAY: Step[] = [
  {
    label: "무료 이용률",
    part: "freeContent",
    whole: "accounts",
    hint: "무료 풀이·오늘의 운세를 본 계정",
  },
  {
    label: "유료 화면 방문율",
    part: "paidInterest",
    whole: "accounts",
    hint: "프리미엄·운알톡·충전 화면이나 잠금 해제 창",
  },
  {
    label: "로그인 안내율",
    part: "loginPrompted",
    whole: "accounts",
    hint: "게스트로 쓰다 로그인 안내를 본 계정",
  },
  {
    label: "안내 후 가입률",
    part: "promptedSignedUp",
    whole: "loginPrompted",
    hint: "안내를 본 계정 중 24시간 안에 회원이 된 비율",
  },
  {
    label: "첫날 결제율",
    part: "paid",
    whole: "accounts",
    hint: "첫 24시간 안에 결제한 계정",
  },
];

function rateText(counts: Counts, step: Step): string {
  const whole = counts[step.whole];
  return whole > 0 ? formatPercent(counts[step.part] / whole) : "-";
}

/** 대시보드 '행동 지표' — 유입 퍼널과 가입 첫날 행동, 기간 합계와 날짜별 비율 */
export function BehaviorFunnel({
  range,
  includeTest,
}: {
  range: { from: string; to: string };
  includeTest: boolean;
}) {
  const { data, error, isLoading } = useQuery({
    queryKey: ["dashboard-behavior", range, includeTest],
    queryFn: () => api.dashboardBehavior({ ...range, includeTest }),
  });
  const days = [...(data?.series ?? [])].reverse();

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="behavior-title">
      <h2 id="behavior-title" className="text-sm font-semibold">
        행동 지표
      </h2>
      <p className="mt-1 text-sm text-ink-mute">
        유입 퍼널은 그날 처음 온 방문자(기록은 12월 15일부터), 가입 첫날 행동은
        그날 생긴 계정의 첫 24시간 기준입니다. 24시간이 안 지난 최근 계정은 낮게
        나옵니다.
      </p>
      <QueryState isLoading={isLoading} error={error} isEmpty={!data}>
        {data && (
          <div className="mt-4 grid gap-5 xl:grid-cols-2">
            <StepGroup
              title="유입 퍼널"
              base={`새 방문자 ${formatNumber(data.total.visitors)}명`}
              steps={FUNNEL}
              total={data.total}
              days={days}
            />
            <StepGroup
              title="가입 첫날 행동"
              base={`가입 계정 ${formatNumber(data.total.accounts)}개`}
              steps={FIRST_DAY}
              total={data.total}
              days={days}
            />
          </div>
        )}
      </QueryState>
    </section>
  );
}

function StepGroup({
  title,
  base,
  steps,
  total,
  days,
}: {
  title: string;
  base: string;
  steps: Step[];
  total: Counts;
  days: BehaviorDay[];
}) {
  const baseKey = steps[0].whole;
  return (
    <div className="min-w-0">
      <p className="text-sm font-semibold">
        {title}
        <span className="ml-2 font-medium text-ink-mute">{base}</span>
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {steps.map((step) => (
          <div
            key={step.label}
            className="rounded-lg bg-canvas px-3 py-2.5"
            title={step.hint}
          >
            <p className="text-xs text-ink-mute">{step.label}</p>
            <p className="mt-0.5 text-lg font-bold">{rateText(total, step)}</p>
            <p className="text-xs text-ink-mute tabular-nums">
              {formatNumber(total[step.part])}/{formatNumber(total[step.whole])}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-3 max-h-80 overflow-auto rounded-lg border border-line">
        <table className="w-full text-sm whitespace-nowrap tabular-nums">
          <caption className="sr-only">{title} 날짜별 비율</caption>
          <thead className="sticky top-0 bg-canvas text-xs text-ink-sub">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left">
                날짜
              </th>
              <th scope="col" className="px-3 py-2.5 text-right">
                {baseKey === "visitors" ? "방문자" : "계정"}
              </th>
              {steps.map((step) => (
                <th
                  key={step.label}
                  scope="col"
                  className="px-3 py-2.5 text-right"
                >
                  {step.label.replace(/률$|율$/, "")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.day} className="border-t border-line">
                <td className="px-3 py-2 text-left">{day.day.slice(5)}</td>
                <td className="px-3 py-2 text-right">
                  {formatNumber(day[baseKey])}
                </td>
                {steps.map((step) => (
                  <td key={step.label} className="px-3 py-2 text-right">
                    {rateText(day, step)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
