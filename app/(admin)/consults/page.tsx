"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { useState } from "react";
import {
  CONSULT_RISK,
  CONSULT_SOURCE,
  CONSULT_STATUS,
  ConsultTable,
  ConsultTranscript,
} from "@/components/Consults";
import {
  DateRange,
  labelsOf,
  PageHeader,
  Pagination,
  QueryState,
  Select,
  Stat,
} from "@/components/ui";
import { api } from "@/lib/api";
import { formatNumber, formatPercent, kstDate } from "@/lib/format";
import type { ConsultTopicCounts } from "@/lib/types";

const LIMIT = 30;

export default function ConsultsPage() {
  const [range, setRange] = useState({ from: kstDate(29), to: kstDate() });
  const [filter, setFilter] = useState({
    topic: "",
    source: "",
    risk: "",
    status: "",
  });
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const change = (next: Partial<typeof filter>) => {
    setFilter({ ...filter, ...next });
    setPage(1);
  };

  const summary = useQuery({
    queryKey: ["consult-summary", range],
    queryFn: () => api.consultSummary(range),
  });
  const list = useQuery({
    queryKey: ["consults", range, filter, page],
    queryFn: () => api.consults({ ...range, ...filter, page, limit: LIMIT }),
    placeholderData: keepPreviousData,
  });

  const total = summary.data?.total;
  const topics = summary.data?.topics ?? [];
  const maxConversations = Math.max(...topics.map((t) => t.conversations), 1);
  const sources = Object.entries(summary.data?.sources ?? {}).sort(
    (a, b) => b[1] - a[1],
  );
  const chats = summary.data?.statuses.chat ?? 0;

  return (
    <>
      <PageHeader
        title="운알톡"
        description="어떤 고민으로 대화하는지 주제별로 봅니다. 대화를 시작한 날 기준이고, 주제는 대화의 마지막 메시지에서 AI가 고른 것입니다. 사용자가 지운 대화와 탈퇴한 회원의 대화도 함께 세고, 목록에 삭제됨으로 표시합니다."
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

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          emphasis
          label="대화"
          value={total ? formatNumber(total.conversations) : "-"}
          hint={total ? conversationsHint(total, chats) : undefined}
        />
        <Stat
          label="메시지"
          value={total ? formatNumber(total.messages) : "-"}
          hint={
            total?.conversations
              ? `대화당 ${(total.messages / total.conversations).toFixed(1)}개`
              : undefined
          }
        />
        <Stat
          label="가장 많은 주제"
          value={topics[0]?.label ?? "-"}
          hint={
            topics[0] && total?.conversations
              ? `${formatPercent(topics[0].conversations / total.conversations)}`
              : undefined
          }
        />
        <Stat
          label="주의 · 위기"
          value={
            total
              ? `${formatNumber(total.concern)} · ${formatNumber(total.crisis)}`
              : "-"
          }
          hint="AI가 고른 위험도"
        />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <h2 className="border-b border-line px-4 py-3 text-sm font-bold">
            주제별
          </h2>
          <QueryState
            isLoading={summary.isLoading}
            error={summary.error}
            isEmpty={!topics.length}
          >
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">주제</th>
                    <th className="th">대화</th>
                    <th className="th text-right">비중</th>
                    <th className="th text-right">메시지</th>
                    <th className="th text-right">대화당</th>
                    <th className="th text-right">사람</th>
                    <th className="th text-right">주의 · 위기</th>
                  </tr>
                </thead>
                <tbody>
                  {topics.map((row) => (
                    <tr
                      key={row.topic}
                      className={clsx(
                        "cursor-pointer hover:bg-canvas/70",
                        filter.topic === row.topic && "bg-accent-soft/40",
                      )}
                      onClick={() =>
                        change({
                          topic: filter.topic === row.topic ? "" : row.topic,
                        })
                      }
                      title="눌러서 아래 목록을 이 주제로 거르기"
                    >
                      <td className="td font-medium whitespace-nowrap">
                        {row.label}
                      </td>
                      <td className="td w-1/3">
                        <div className="flex items-center gap-2">
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                            <span
                              className="block h-full rounded-full bg-navy/80"
                              style={{
                                width: `${(row.conversations / maxConversations) * 100}%`,
                              }}
                            />
                          </span>
                          <span className="w-10 text-right text-sm">
                            {formatNumber(row.conversations)}
                          </span>
                        </div>
                      </td>
                      <td className="td text-right">
                        {total?.conversations
                          ? formatPercent(
                              row.conversations / total.conversations,
                            )
                          : "-"}
                      </td>
                      <td className="td text-right">
                        {formatNumber(row.messages)}
                      </td>
                      <td className="td text-right text-ink-sub">
                        {(row.messages / row.conversations).toFixed(1)}
                      </td>
                      <td className="td text-right">
                        {formatNumber(row.users)}
                      </td>
                      <td className="td text-right text-ink-sub">
                        {row.concern || row.crisis
                          ? `${formatNumber(row.concern)} · ${formatNumber(row.crisis)}`
                          : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </QueryState>
        </div>

        <div className="card overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 text-sm font-bold">
            시작한 화면
          </h2>
          <QueryState
            isLoading={summary.isLoading}
            error={summary.error}
            isEmpty={!sources.length}
          >
            <ul className="divide-y divide-line">
              {sources.map(([source, count]) => (
                <li
                  key={source}
                  className={clsx(
                    "flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm hover:bg-canvas/70",
                    filter.source === source && "bg-accent-soft/40",
                  )}
                  onClick={() =>
                    change({ source: filter.source === source ? "" : source })
                  }
                >
                  <span>{CONSULT_SOURCE[source] ?? source}</span>
                  <span>
                    {formatNumber(count)}
                    <span className="ml-2 text-ink-mute">
                      {total?.conversations
                        ? formatPercent(count / total.conversations)
                        : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </QueryState>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <h2 className="mr-auto text-sm font-bold">대화 목록</h2>
          <Select
            value={filter.topic}
            onChange={(topic) => change({ topic })}
            options={summary.data?.topicLabels ?? []}
            placeholder="전체 주제"
          />
          <Select
            value={filter.source}
            onChange={(source) => change({ source })}
            options={CONSULT_SOURCE}
            placeholder="전체 화면"
          />
          <Select
            value={filter.risk}
            onChange={(risk) => change({ risk })}
            options={labelsOf(CONSULT_RISK)}
            placeholder="전체 위험도"
          />
          <Select
            value={filter.status}
            onChange={(status) => change({ status })}
            options={CONSULT_STATUS}
            placeholder="전체 종류"
          />
        </div>
        <QueryState
          isLoading={list.isLoading}
          error={list.error}
          isEmpty={!list.data?.items.length}
        >
          <ConsultTable items={list.data?.items ?? []} onOpen={setOpenId} />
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

      {openId !== null && (
        <ConsultTranscript id={openId} onClose={() => setOpenId(null)} />
      )}
    </>
  );
}

/** 대화 수에 섞인 것: 개편 전 상담과 지운 대화. */
function conversationsHint(
  total: ConsultTopicCounts,
  chats: number,
): string | undefined {
  const parts = [
    total.conversations !== chats &&
      `개편 전 상담 ${formatNumber(total.conversations - chats)}건`,
    total.deleted > 0 && `삭제됨 ${formatNumber(total.deleted)}건`,
  ].filter(Boolean);
  return parts.length ? `${parts.join(" · ")} 포함` : undefined;
}
