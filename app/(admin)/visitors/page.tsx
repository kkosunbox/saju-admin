"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DateRange, PageHeader, QueryState } from "@/components/ui";
import { api } from "@/lib/api";
import {
  actionTitle,
  formatNumber,
  formatPercent,
  kstDate,
  screenTitle,
} from "@/lib/format";

const rate = (part: number, whole: number) => (whole ? part / whole : 0);

export default function VisitorsPage() {
  const [filter, setFilter] = useState({ from: kstDate(13), to: kstDate() });
  const { data, isLoading, error } = useQuery({
    queryKey: ["visitor-funnel", filter],
    queryFn: () => api.visitorFunnel(filter),
  });
  const total = data?.total;
  const steps: [string, number, string][] = total
    ? [
        ["새 방문자", total.visitors, "랜딩 · 온보딩을 연 기기"],
        ["프로필 입력 화면", total.profileSetup, "입력 화면까지 온 방문자"],
        ["계정 생성", total.accounts, "프로필 입력 완료 또는 가입"],
      ]
    : [];

  return (
    <>
      <PageHeader
        title="유입 퍼널"
        description={`계정이 생기기 전(프로필 입력 전) 방문자가 어디까지 갔는지. 방문자는 기기에 저장한 익명 id 하나이고, 처음 온 날 기준으로 셉니다. 계정으로 이어지지 않은 기록은 ${data?.retentionDays ?? 30}일 뒤 지웁니다 (2026-12-14부터 기록).`}
        actions={
          <DateRange
            from={filter.from}
            to={filter.to}
            onChange={(range) => setFilter({ ...filter, ...range })}
          />
        }
      />
      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={!total || total.visitors + total.returning === 0}
      >
        {total && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {steps.map(([label, value, hint], index) => (
                <div key={label} className="card px-5 py-4">
                  <div className="text-xs text-ink-mute">{label}</div>
                  <div className="mt-1 text-2xl font-semibold">
                    {formatNumber(value)}
                    {index > 0 && (
                      <span className="ml-2 text-sm font-normal text-ink-sub">
                        {formatPercent(rate(value, total.visitors))}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-ink-mute">
                    {index > 0
                      ? `앞 단계 대비 ${formatPercent(rate(value, steps[index - 1][1]))} · ${hint}`
                      : hint}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-mute">
              로그인 화면을 연 새 방문자 {formatNumber(total.login)}명 · 예전
              계정으로 로그인한 기기 {formatNumber(total.returning)}대 (새
              방문자에서 제외)
            </p>

            <div className="card mt-4 overflow-hidden">
              <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
                날짜별 (처음 온 날)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">날짜</th>
                      <th className="th text-right">새 방문자</th>
                      <th className="th text-right">프로필 입력 화면</th>
                      <th className="th text-right">계정 생성</th>
                      <th className="th text-right">전환율</th>
                      <th className="th text-right">로그인 화면</th>
                      <th className="th text-right">재방문 기기</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.days].reverse().map((day) => (
                      <tr key={day.date}>
                        <td className="td text-ink-sub">{day.date}</td>
                        <td className="td text-right">
                          {formatNumber(day.visitors)}
                        </td>
                        <td className="td text-right">
                          {formatNumber(day.profileSetup)}
                        </td>
                        <td className="td text-right font-semibold">
                          {formatNumber(day.accounts)}
                        </td>
                        <td className="td text-right">
                          {formatPercent(rate(day.accounts, day.visitors))}
                        </td>
                        <td className="td text-right text-ink-sub">
                          {formatNumber(day.login)}
                        </td>
                        <td className="td text-right text-ink-sub">
                          {formatNumber(day.returning)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="card overflow-hidden">
                <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
                  처음 연 화면
                </h2>
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">화면</th>
                      <th className="th text-right">새 방문자</th>
                      <th className="th text-right">계정 생성</th>
                      <th className="th text-right">전환율</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.entries.map((row) => (
                      <tr key={row.path}>
                        <td className="td">
                          <Screen path={row.path} />
                        </td>
                        <td className="td text-right">
                          {formatNumber(row.visitors)}
                        </td>
                        <td className="td text-right">
                          {formatNumber(row.accounts)}
                        </td>
                        <td className="td text-right">
                          {formatPercent(rate(row.accounts, row.visitors))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card overflow-hidden">
                <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
                  계정 없이 끝난 방문자의 마지막 화면 · 행동
                </h2>
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">화면 · 행동</th>
                      <th className="th text-right">방문자</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.exits.map((row) => (
                      <tr key={`${row.path}|${row.action ?? ""}`}>
                        <td className="td">
                          {row.action && (
                            <span className="mr-2 font-semibold text-[#1e7fc0]">
                              {actionTitle(row.action)}
                            </span>
                          )}
                          <Screen path={row.path} />
                        </td>
                        <td className="td text-right">
                          {formatNumber(row.visitors)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </QueryState>
    </>
  );
}

function Screen({ path }: { path: string }) {
  return (
    <>
      {screenTitle(path) && (
        <span className="mr-2 font-semibold">{screenTitle(path)}</span>
      )}
      <span className="font-mono text-xs text-ink-mute">{path}</span>
    </>
  );
}
