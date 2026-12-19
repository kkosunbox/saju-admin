"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { useMemo, useState } from "react";
import {
  Badge,
  DateRange,
  MemberLink,
  PageHeader,
  Pagination,
  QueryState,
  Select,
  Stat,
} from "@/components/ui";
import { SortTh, sortQuery, sortRows, useSort } from "@/components/sort";
import { api } from "@/lib/api";
import {
  contentTitle,
  formatDateTime,
  formatNumber,
  formatPercent,
  kstDate,
} from "@/lib/format";
import type { ContentFeedbackCounts } from "@/lib/types";

const LIMIT = 30;
const STATUS: Record<string, string> = {
  submitted: "별점 남김",
  skipped: "넘어감",
  shown: "답 없음",
};
const RATING_OPTIONS: Record<string, string> = {
  "5": "★★★★★ 5",
  "4": "★★★★ 4",
  "3": "★★★ 3",
  "2": "★★ 2",
  "1": "★ 1",
};
const PLATFORM: Record<string, string> = {
  ios: "iOS",
  android: "Android",
  web: "웹",
};

const titleOf = (content: string) => contentTitle("", content);
const answerRate = (row: ContentFeedbackCounts) =>
  row.asked ? row.submitted / row.asked : 0;

export default function FeedbackPage() {
  const [range, setRange] = useState({ from: kstDate(29), to: kstDate() });
  const [filter, setFilter] = useState({
    status: "",
    content: "",
    rating: "",
    withComment: false,
  });
  const [page, setPage] = useState(1);
  const listSorting = useSort(() => setPage(1));
  const change = (next: Partial<typeof filter>) => {
    setFilter({ ...filter, ...next });
    setPage(1);
  };

  const summary = useQuery({
    queryKey: ["content-feedback-summary", range],
    queryFn: () => api.contentFeedbackSummary(range),
  });
  const list = useQuery({
    queryKey: ["content-feedback", range, filter, page, listSorting.sort],
    queryFn: () =>
      api.contentFeedback({
        ...range,
        ...filter,
        withComment: filter.withComment || undefined,
        page,
        limit: LIMIT,
        ...sortQuery(listSorting.sort),
      }),
    placeholderData: keepPreviousData,
  });

  const summarySorting = useSort();
  const rows = useMemo(
    () =>
      sortRows(summary.data?.rows ?? [], summarySorting.sort, {
        asked: (row) => row.asked,
        submitted: (row) => row.submitted,
        skipped: (row) => row.skipped,
        unanswered: (row) => row.unanswered,
        answerRate: answerRate,
        averageRating: (row) => row.averageRating,
        comments: (row) => row.comments,
      }),
    [summary.data, summarySorting.sort],
  );
  const contents = useMemo(
    () =>
      (summary.data?.rows ?? []).map(
        (row) => [row.content, titleOf(row.content)] as [string, string],
      ),
    [summary.data],
  );
  const total = summary.data?.total;

  return (
    <>
      <PageHeader
        title="콘텐츠 피드백"
        description="유료 풀이를 다 읽고 나갈 때 묻는 별점과 한 줄입니다. 열람권마다 한 번 묻고, 넘어간 것과 답 없이 닫힌 것(창을 띄운 채 앱 종료 등)도 남깁니다."
        actions={
          <DateRange
            from={range.from}
            to={range.to}
            onChange={(next) => {
              setRange(next);
              setPage(1);
            }}
          />
        }
      />

      <div className="mb-4 rounded-xl bg-[#fff4de] px-4 py-3 text-sm text-[#a56b10]">
        <b>비활성화됨</b> · 2026-12-18부터 앱에서 피드백 창을 띄우지 않습니다.
        아래는 그전까지 받은 기록입니다.
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          emphasis
          label="평균 별점"
          value={
            total?.averageRating != null ? `★ ${total.averageRating}` : "-"
          }
          hint={total ? `별점 ${formatNumber(total.submitted)}건` : undefined}
        />
        <Stat
          label="물어본 수"
          value={total ? formatNumber(total.asked) : "-"}
          hint={
            total?.asked
              ? `응답률 ${formatPercent(answerRate(total))}`
              : undefined
          }
        />
        <Stat
          label="넘어감"
          value={total ? formatNumber(total.skipped) : "-"}
          hint={
            total?.asked
              ? `${formatPercent(total.skipped / total.asked)} · 답 없음 ${formatNumber(total.unanswered)}건`
              : undefined
          }
        />
        <Stat
          label="한 줄 의견"
          value={total ? formatNumber(total.comments) : "-"}
        />
      </div>

      <div className="card mb-4 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-sm font-bold">콘텐츠별</h2>
          {total && total.submitted > 0 && (
            <RatingBars ratings={total.ratings} />
          )}
        </div>
        <QueryState
          isLoading={summary.isLoading}
          error={summary.error}
          isEmpty={!rows.length}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">콘텐츠</th>
                  {(
                    [
                      ["물어봄", "asked"],
                      ["별점 남김", "submitted"],
                      ["넘어감", "skipped"],
                      ["답 없음", "unanswered"],
                      ["응답률", "answerRate"],
                      ["평균 별점", "averageRating"],
                      ["한 줄", "comments"],
                    ] as const
                  ).map(([label, key]) => (
                    <SortTh
                      key={key}
                      label={label}
                      sortKey={key}
                      align="right"
                      {...summarySorting}
                    />
                  ))}
                  <th className="th">별점 분포</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.content}
                    className={clsx(
                      "cursor-pointer hover:bg-canvas/70",
                      filter.content === row.content && "bg-accent-soft/40",
                    )}
                    onClick={() =>
                      change({
                        content:
                          filter.content === row.content ? "" : row.content,
                      })
                    }
                    title="눌러서 아래 목록을 이 콘텐츠로 거르기"
                  >
                    <td className="td font-medium" title={row.content}>
                      {titleOf(row.content)}
                    </td>
                    <td className="td text-right">{formatNumber(row.asked)}</td>
                    <td className="td text-right">
                      {formatNumber(row.submitted)}
                    </td>
                    <td className="td text-right text-ink-sub">
                      {formatNumber(row.skipped)}
                    </td>
                    <td className="td text-right text-ink-sub">
                      {formatNumber(row.unanswered)}
                    </td>
                    <td className="td text-right">
                      {formatPercent(answerRate(row))}
                    </td>
                    <td className="td text-right font-semibold">
                      {row.averageRating != null
                        ? `★ ${row.averageRating}`
                        : "-"}
                    </td>
                    <td className="td text-right">
                      {formatNumber(row.comments)}
                    </td>
                    <td className="td">
                      <RatingBars ratings={row.ratings} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <h2 className="mr-auto text-sm font-bold">응답 목록</h2>
          <Select
            value={filter.status}
            onChange={(status) => change({ status })}
            options={STATUS}
            placeholder="전체 응답"
          />
          <Select
            value={filter.content}
            onChange={(content) => change({ content })}
            options={contents}
            placeholder="전체 콘텐츠"
          />
          <Select
            value={filter.rating}
            onChange={(rating) => change({ rating })}
            options={RATING_OPTIONS}
            placeholder="전체 별점"
          />
          <label className="flex items-center gap-1.5 text-sm text-ink-sub">
            <input
              type="checkbox"
              checked={filter.withComment}
              onChange={(event) =>
                change({ withComment: event.target.checked })
              }
            />
            한 줄 있는 것만
          </label>
        </div>
        <QueryState
          isLoading={list.isLoading}
          error={list.error}
          isEmpty={!list.data?.items.length}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <SortTh label="일시" sortKey="createdAt" {...listSorting} />
                  <th className="th">콘텐츠</th>
                  <SortTh label="별점" sortKey="rating" {...listSorting} />
                  <th className="th">한 줄</th>
                  <th className="th">기기</th>
                  <th className="th">회원</th>
                </tr>
              </thead>
              <tbody>
                {list.data?.items.map((row) => (
                  <tr key={row.id}>
                    <td className="td whitespace-nowrap text-ink-sub">
                      {formatDateTime(row.createdAt)}
                    </td>
                    <td className="td whitespace-nowrap" title={row.contentKey}>
                      {contentTitle("", row.contentKey)}
                    </td>
                    <td className="td whitespace-nowrap">
                      {row.status !== "submitted" ? (
                        <Badge>{STATUS[row.status]}</Badge>
                      ) : (
                        <Stars rating={row.rating ?? 0} />
                      )}
                    </td>
                    <td className="td min-w-60 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
                      {row.comment || <span className="text-ink-mute">-</span>}
                    </td>
                    <td className="td text-ink-sub">
                      {row.platform
                        ? (PLATFORM[row.platform] ?? row.platform)
                        : "-"}
                    </td>
                    <td className="td">
                      <MemberLink userId={row.userId} email={row.userEmail} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
        {list.data && (
          <Pagination
            page={page}
            total={list.data.total}
            limit={LIMIT}
            onChange={setPage}
          />
        )}
      </div>
    </>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="tracking-wider" aria-label={`별 ${rating}개`}>
      <span className="text-[#D9B872]">{"★".repeat(rating)}</span>
      <span className="text-line">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

/** 별 5개부터 1개까지 몇 명이 줬는지 가로 막대로 */
function RatingBars({ ratings }: { ratings: number[] }) {
  const max = Math.max(...ratings, 1);
  return (
    <span
      className="inline-flex items-end gap-1"
      title={ratings.map((n, i) => `${i + 1}점 ${n}`).join(" · ")}
    >
      {ratings.map((n, i) => (
        <span key={i} className="flex flex-col items-center gap-0.5">
          <span className="flex h-6 w-3 items-end overflow-hidden rounded-sm bg-canvas">
            <span
              className="block w-full rounded-sm bg-[#D9B872]"
              style={{ height: `${(n / max) * 100}%` }}
            />
          </span>
          <span className="text-[10px] leading-none text-ink-mute">
            {i + 1}
          </span>
        </span>
      ))}
    </span>
  );
}
