"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { BarChart } from "@/components/BarChart";
import { SortTh, sortRows, useSort } from "@/components/sort";
import {
  Badge,
  DateRange,
  Empty,
  MemberLink,
  PageHeader,
  QueryState,
  Stat,
  StatusBadge,
} from "@/components/ui";
import { api } from "@/lib/api";
import {
  formatDateTime,
  formatNumber,
  formatPercent,
  kstDate,
  SHARE_ACTION,
  SHARE_KIND,
  shareContentTitle,
} from "@/lib/format";
import type { ShareSummary } from "@/lib/types";

const PLATFORM: Record<string, string> = {
  ios: "iOS 앱",
  android: "Android 앱",
  web: "웹",
};
const platformTitle = (platform: string | null) =>
  platform ? (PLATFORM[platform] ?? platform) : "-";

const DAY_MS = 86400_000;
const share = (part: number, whole: number) => (whole ? part / whole : 0);

/** 공유가 없던 날도 0으로 채운다. */
function dailyCounts(days: ShareSummary["days"], from: string, to: string) {
  const counts = new Map(days.map((day) => [day.date, day.count]));
  const start = Date.parse(from || days[0]?.date || to);
  const end = Date.parse(to || kstDate());
  const filled: { label: string; value: number }[] = [];
  for (let time = start; time <= end; time += DAY_MS) {
    const label = new Date(time).toISOString().slice(0, 10);
    filled.push({ label, value: counts.get(label) ?? 0 });
  }
  return filled;
}

/** 공유한 것마다 보냄 · 복사 · 저장 수를 모은다. */
function countsByKind(methods: ShareSummary["methods"]) {
  return Object.keys(SHARE_KIND)
    .map((kind) => {
      const rows = methods.filter((row) => row.kind === kind);
      const sum = (...actions: string[]) =>
        rows
          .filter((row) => actions.includes(row.action))
          .reduce((total, row) => total + row.count, 0);
      const send = sum("send");
      const copy = sum("copy");
      const save = sum("save", "pdf");
      return { kind, send, copy, save, count: send + copy + save };
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);
}

export default function SharesPage() {
  const [filter, setFilter] = useState({ from: kstDate(29), to: kstDate() });
  const { data, isLoading, error } = useQuery({
    queryKey: ["shares", filter],
    queryFn: () => api.shareSummary(filter),
  });

  return (
    <>
      <PageHeader
        title="공유 현황"
        description="무엇을 어떻게 공유했는지. 공유 · 복사 · 저장을 마칠 때마다 한 건이고, 취소하면 세지 않습니다. 이 기록이 들어간 앱 버전부터 쌓입니다."
        actions={
          <DateRange
            from={filter.from}
            to={filter.to}
            onChange={(range) => setFilter({ ...filter, ...range })}
          />
        }
      />
      <QueryState isLoading={isLoading} error={error} isEmpty={!data}>
        {data && <Shares data={data} from={filter.from} to={filter.to} />}
      </QueryState>
    </>
  );
}

function Shares({
  data,
  from,
  to,
}: {
  data: ShareSummary;
  from: string;
  to: string;
}) {
  const { total, links } = data;
  const days = useMemo(
    () => dailyCounts(data.days, from, to),
    [data.days, from, to],
  );
  const kinds = useMemo(() => countsByKind(data.methods), [data.methods]);
  const platforms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of data.methods) {
      const title = platformTitle(row.platform);
      counts.set(title, (counts.get(title) ?? 0) + row.count);
    }
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [data.methods]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="공유" value={`${formatNumber(total.count)}건`} emphasis />
        <Stat
          label="공유한 사람"
          value={`${formatNumber(total.users)}명`}
          hint="탈퇴한 사람 제외, 게스트 포함"
        />
        <Stat
          label="전체 풀이 링크 열람"
          value={`${formatNumber(links.fullLink.uses)}회`}
          hint={`이 기간에 만든 링크 ${formatNumber(links.fullLink.links)}개가 지금까지 열린 횟수`}
        />
        <Stat
          label="초대 링크로 본 궁합"
          value={`${formatNumber(links.invite.uses)}회`}
          hint={`이 기간에 만든 초대 링크 ${formatNumber(links.invite.links)}개 기준`}
        />
      </div>

      {total.count === 0 ? (
        <div className="card">
          <Empty>이 기간에 기록된 공유가 없습니다.</Empty>
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-8 text-sm font-semibold">날짜별 공유</h2>
              <BarChart
                data={days}
                format={(value) => `${formatNumber(value)}건`}
              />
            </section>
            <section className="card overflow-hidden">
              <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
                공유 방식
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">공유한 것</th>
                      <th className="th text-right">공유하기</th>
                      <th className="th text-right">복사</th>
                      <th className="th text-right">저장</th>
                      <th className="th text-right">합계</th>
                      <th className="th text-right">비율</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kinds.map((row) => (
                      <tr key={row.kind}>
                        <td className="td">
                          <StatusBadge map={SHARE_KIND} value={row.kind} />
                        </td>
                        <td className="td text-right">
                          {formatNumber(row.send)}
                        </td>
                        <td className="td text-right">
                          {formatNumber(row.copy)}
                        </td>
                        <td className="td text-right">
                          {formatNumber(row.save)}
                        </td>
                        <td className="td text-right font-semibold">
                          {formatNumber(row.count)}
                        </td>
                        <td className="td text-right text-ink-sub">
                          {formatPercent(share(row.count, total.count))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="px-5 py-3 text-xs text-ink-mute">
                {platforms
                  .map(([title, count]) => `${title} ${formatNumber(count)}건`)
                  .join(" · ")}
                <br />
                공유하기는 공유 창으로 보낸 것입니다. 카카오톡 · 인스타그램 등
                어디로 보냈는지는 알 수 없고, Android 앱은 공유 창을 열었다가
                닫은 것도 들어갑니다.
              </p>
            </section>
          </div>
          <ContentTable rows={data.contents} total={total.count} />
          <RecentTable rows={data.recent} />
        </>
      )}
    </div>
  );
}

function ContentTable({
  rows,
  total,
}: {
  rows: ShareSummary["contents"];
  total: number;
}) {
  const sorting = useSort();
  const sorted = useMemo(
    () =>
      sortRows(rows, sorting.sort, {
        content: (row) => shareContentTitle(row.content),
        count: (row) => row.count,
        users: (row) => row.users,
        card: (row) => row.card,
        link: (row) => row.link,
        fullLink: (row) => row.fullLink,
        send: (row) => row.send,
        copy: (row) => row.copy,
        save: (row) => row.save,
      }),
    [rows, sorting.sort],
  );
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
        콘텐츠별
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <SortTh
                label="콘텐츠"
                sortKey="content"
                first="asc"
                {...sorting}
              />
              {(
                [
                  ["공유", "count"],
                  ["사람", "users"],
                  ["카드", "card"],
                  ["링크", "link"],
                  ["전체 풀이", "fullLink"],
                  ["공유하기", "send"],
                  ["복사", "copy"],
                  ["저장", "save"],
                ] as const
              ).map(([label, key]) => (
                <SortTh
                  key={key}
                  label={label}
                  sortKey={key}
                  align="right"
                  {...sorting}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.content}>
                <td className="td" title={row.content}>
                  {shareContentTitle(row.content)}
                </td>
                <td className="td text-right">
                  <span className="font-semibold">
                    {formatNumber(row.count)}
                  </span>
                  <span className="ml-1.5 text-xs text-ink-mute">
                    {formatPercent(share(row.count, total))}
                  </span>
                </td>
                <td className="td text-right">{formatNumber(row.users)}</td>
                <td className="td text-right">{formatNumber(row.card)}</td>
                <td className="td text-right">{formatNumber(row.link)}</td>
                <td className="td text-right">{formatNumber(row.fullLink)}</td>
                <td className="td text-right text-ink-sub">
                  {formatNumber(row.send)}
                </td>
                <td className="td text-right text-ink-sub">
                  {formatNumber(row.copy)}
                </td>
                <td className="td text-right text-ink-sub">
                  {formatNumber(row.save)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RecentTable({ rows }: { rows: ShareSummary["recent"] }) {
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
        최근 공유 {formatNumber(rows.length)}건
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">일시</th>
              <th className="th">고객</th>
              <th className="th">콘텐츠</th>
              <th className="th">공유한 것</th>
              <th className="th">방법</th>
              <th className="th">환경</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="td text-ink-sub">
                  {formatDateTime(row.createdAt)}
                </td>
                <td className="td">
                  <span className="flex items-center gap-1.5">
                    <MemberLink
                      userId={row.userId}
                      email={
                        row.userEmail || (row.userId ? `#${row.userId}` : null)
                      }
                    />
                    {row.guest && <Badge>게스트</Badge>}
                  </span>
                </td>
                <td className="td">{shareContentTitle(row.content)}</td>
                <td className="td">
                  <StatusBadge map={SHARE_KIND} value={row.kind} />
                </td>
                <td className="td">{SHARE_ACTION[row.action] ?? row.action}</td>
                <td className="td text-ink-sub">
                  {platformTitle(row.platform)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
