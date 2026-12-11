"use client";

import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui";
import { api } from "@/lib/api";
import {
  briefingDate,
  changeText,
  formatMetric,
  type Briefing,
  type BriefingMetric,
} from "@/lib/briefing";

/** 늘면 나쁜 지표 — 화살표 색을 반대로 */
const WORSE_WHEN_UP = new Set([
  "refundedKrw",
  "subscriptionsCancelled",
  "inquiries",
  "aiFailedCalls",
  "aiCostKrw",
]);

function flagTone(metric: BriefingMetric): string {
  if (!metric.flag) return "";
  const good = (metric.flag === "up") !== WORSE_WHEN_UP.has(metric.key);
  return good ? "text-[#2a8552]" : "text-[#c43a3a]";
}

function FlagMark({ metric }: { metric: BriefingMetric }) {
  if (!metric.flag) return null;
  return (
    <span className={clsx("ml-1 text-xs font-bold", flagTone(metric))}>
      {metric.flag === "up" ? "▲" : "▼"}
    </span>
  );
}

/** 헤드라인 · 눈에 띄는 변화 · 지켜볼 점 · 오늘 해볼 일 */
export function BriefingSummary({
  briefing,
  compact = false,
}: {
  briefing: Briefing;
  compact?: boolean;
}) {
  const { content } = briefing;
  if (!content) {
    return (
      <p className="text-sm text-ink-mute">
        AI 요약을 만들지 못해 지표만 있습니다.
        {briefing.error && (
          <span className="mt-1 block text-xs">({briefing.error})</span>
        )}
      </p>
    );
  }
  const labels = new Map(briefing.metrics.map((m) => [m.key, m.label]));
  return (
    <div className="space-y-4">
      <p className="text-base font-bold leading-relaxed tracking-tight">
        {content.headline}
      </p>
      {content.highlights.length > 0 && (
        <ol className="space-y-2.5">
          {content.highlights.map((h, index) => (
            <li key={index} className="flex gap-2.5 text-sm">
              <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-[11px] font-bold text-white">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{h.title}</p>
                <p className="mt-0.5 leading-relaxed text-ink-sub">
                  {h.detail}
                </p>
                {!compact && h.metricKeys.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {h.metricKeys.map((key) => (
                      <Badge key={key}>{labels.get(key) ?? key}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <LineList title="지켜볼 점" items={content.watch} />
        <LineList title="오늘 해볼 일" items={content.actions} />
      </div>
    </div>
  );
}

function LineList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-lg bg-canvas px-3.5 py-3">
      <p className="text-xs font-semibold text-ink-mute">{title}</p>
      <ul className="mt-1.5 space-y-1 text-sm leading-relaxed">
        {items.map((item, index) => (
          <li key={index}>· {item}</li>
        ))}
      </ul>
    </div>
  );
}

/** 지표 표 — 어제 값과 전날 · 지난주 같은 요일 · 7일 평균 */
export function BriefingMetrics({ metrics }: { metrics: BriefingMetric[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-ink-mute">
            <th className="py-2 pr-3 font-semibold">지표</th>
            <th className="py-2 pr-3 text-right font-semibold">값</th>
            <th className="py-2 pr-3 text-right font-semibold">전날</th>
            <th className="py-2 pr-3 text-right font-semibold">
              지난주 같은 요일
            </th>
            <th className="py-2 text-right font-semibold">7일 평균 대비</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => {
            const change = changeText(m.value, m.avg7);
            return (
              <tr key={m.key} className="border-b border-line last:border-0">
                <td className="py-2 pr-3 font-medium">{m.label}</td>
                <td className="py-2 pr-3 text-right font-semibold tabular-nums">
                  {formatMetric(m.unit, m.value)}
                  <FlagMark metric={m} />
                </td>
                <td className="py-2 pr-3 text-right tabular-nums text-ink-sub">
                  {formatMetric(m.unit, m.prevDay)}
                </td>
                <td className="py-2 pr-3 text-right tabular-nums text-ink-sub">
                  {formatMetric(m.unit, m.prevWeek)}
                </td>
                <td
                  className={clsx(
                    "py-2 text-right tabular-nums",
                    m.flag ? clsx("font-semibold", flagTone(m)) : "text-ink-sub",
                  )}
                >
                  {change ?? "-"}
                  <span className="ml-1 text-xs font-normal text-ink-mute">
                    ({formatMetric(m.unit, m.avg7)})
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** 대시보드 맨 위 — 가장 최근 브리핑 */
export function LatestBriefingCard() {
  const { data, isLoading } = useQuery({
    queryKey: ["briefing", "latest"],
    queryFn: () => api.latestBriefing(),
  });
  if (isLoading || !data) return null;
  const flagged = data.metrics.filter((m) => m.flag);
  return (
    <div className="card mb-5 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">
          일일 브리핑
          <span className="ml-2 font-medium text-ink-mute">
            {briefingDate(data.date)}
          </span>
        </p>
        <Link
          href={`/briefings?date=${data.date}`}
          className="inline-flex shrink-0 items-center text-xs font-semibold text-ink-sub hover:text-ink"
        >
          전체 보기 <ChevronRight size={14} />
        </Link>
      </div>
      <BriefingSummary briefing={data} compact />
      {flagged.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-3 text-sm">
          {flagged.map((m) => (
            <span key={m.key} className="text-ink-sub">
              {m.label}{" "}
              <span className="font-semibold text-ink">
                {formatMetric(m.unit, m.value)}
              </span>
              <span className={clsx("ml-1 text-xs", flagTone(m))}>
                {changeText(m.value, m.avg7) ?? ""}{" "}
                {m.flag === "up" ? "▲" : "▼"}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
