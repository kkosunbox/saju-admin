"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { RotateCcw, Search, Send } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Loading,
  PageHeader,
  Pagination,
  QueryState,
  Badge,
  StatusBadge,
} from "@/components/ui";
import {
  activeFilterCount,
  ReachIcon,
  type UserFilterField,
  UserFilterPanel,
  UserReachBadges,
} from "@/components/UserFilters";
import {
  segmentOf,
  type UserFilterValues,
  userListQuery,
} from "@/lib/user-filters";

// 넓은 화면에서 두 줄씩: 상태·접속 환경 / 방문·광고 수신 / 결제·푸시
const FILTER_FIELDS: UserFilterField[] = [
  "status",
  "app",
  "visits",
  "marketing",
  "payment",
  "push",
];
import {
  nextSort,
  type Sort,
  type SortOrder,
  SortTh,
  sortQuery,
} from "@/components/sort";
import { UserInsightsCard } from "@/components/UserInsights";
import { api } from "@/lib/api";
import { USERS_LIST_QUERY_KEY } from "@/lib/list-query";
import {
  formatDateTime,
  formatNumber,
  PROVIDER,
  USER_STATUS,
} from "@/lib/format";

const LIMIT = 20;

/** 이 필터로 푸시 화면을 연다. 푸시 받을 수 없는 조건이면 null. */
function pushHref(values: UserFilterValues): string | null {
  if (["web", "unknown"].includes(values.app) || values.push === "unreachable")
    return null;
  const segment = segmentOf(values);
  const next = new URLSearchParams({ target: segment ? "segment" : "all" });
  const keep = {
    status: values.status,
    q: values.search,
    visits: values.visits,
    payment: values.payment,
    marketing: values.marketing,
    platform: ["ios", "android"].includes(values.app) ? values.app : "",
  };
  for (const [key, value] of Object.entries(keep)) {
    if (value) next.set(key, value);
  }
  return `/push?${next}`;
}

export default function UsersPage() {
  return (
    <Suspense fallback={<Loading />}>
      <UsersList />
    </Suspense>
  );
}

// 필터·검색·정렬·페이지는 URL 쿼리에 둔다. 상세에 갔다가 뒤로 와도 그대로 남는다.
function UsersList() {
  const router = useRouter();
  const params = useSearchParams();
  const queryString = params.toString();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const filters: UserFilterValues = {
    status: params.get("status") ?? "",
    search: params.get("q") ?? "",
    visits: params.get("visits") ?? "",
    payment: params.get("payment") ?? "",
    app: params.get("app") ?? "",
    marketing: params.get("marketing") ?? "",
    push: params.get("push") ?? "",
  };
  const { search } = filters;
  const activeFilters = activeFilterCount(filters, FILTER_FIELDS);
  const toPush = pushHref(filters);
  const sortKey = params.get("sort");
  const sortOrder = params.get("order");
  const sort: Sort =
    sortKey && (sortOrder === "asc" || sortOrder === "desc")
      ? { key: sortKey, order: sortOrder }
      : null;
  const [input, setInput] = useState(search);
  // 뒤로가기 등으로 URL 검색어가 바뀌면 입력칸도 맞춘다
  const [shownSearch, setShownSearch] = useState(search);
  if (shownSearch !== search) {
    setShownSearch(search);
    setInput(search);
  }

  useEffect(() => {
    sessionStorage.setItem(
      USERS_LIST_QUERY_KEY,
      queryString ? `?${queryString}` : "",
    );
  }, [queryString]);

  // 값이 바뀌면 URL을 고친다. 페이지 말고 다른 값이 바뀌면 1페이지로.
  const update = (changes: Record<string, string | number | null>) => {
    const next = new URLSearchParams(params);
    if (!("page" in changes)) next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "" || (key === "page" && value === 1)) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    }
    const qs = next.toString();
    router.replace(qs ? `/users?${qs}` : "/users", { scroll: false });
  };
  const sorting = {
    sort,
    onSort: (key: string, first: SortOrder) => {
      const value = nextSort(sort, key, first);
      update({ sort: value?.key ?? null, order: value?.order ?? null });
    },
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ["users", page, filters, sort],
    queryFn: () =>
      api.users({
        page,
        limit: LIMIT,
        ...userListQuery(filters),
        ...sortQuery(sort),
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        title="고객"
        description="회원 번호 · 이메일 · 전화번호 · 모든 프로필의 닉네임으로 찾습니다."
      />
      <UserInsightsCard />
      <div className="card mt-5 overflow-hidden">
        <form
          className="space-y-3 border-b border-line p-4"
          onSubmit={(event) => {
            event.preventDefault();
            update({ q: input.trim() });
          }}
        >
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <Search
                size={15}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-mute"
              />
              <input
                className="input w-full pl-8"
                placeholder="회원 번호 · 이메일 · 전화번호 · 닉네임"
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
            </div>
            <button className="btn-outline">검색</button>
            {(activeFilters > 0 || search) && (
              <button
                type="button"
                className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-ink-mute hover:text-ink-sub"
                onClick={() => {
                  setInput("");
                  update({
                    q: null,
                    ...Object.fromEntries(FILTER_FIELDS.map((field) => [field, null])),
                  });
                }}
              >
                <RotateCcw size={12} /> 필터 초기화
              </button>
            )}
          </div>
          <UserFilterPanel
            values={filters}
            onChange={(changes) => update(changes as Record<string, string>)}
            fields={FILTER_FIELDS}
            columns={2}
          />
        </form>
        {data && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-canvas/60 px-4 py-2 text-xs text-ink-mute">
            <span>
              <span className="text-sm font-semibold text-ink">
                {formatNumber(data.total)}
              </span>
              명
              {activeFilters > 0 && ` · 필터 ${activeFilters}개`}
              {search && ` · "${search}" 검색`}
            </span>
            <span className="hidden items-center gap-2 sm:inline-flex">
              <span className="inline-flex items-center gap-1">
                <ReachIcon kind="push" /> 푸시 받음
              </span>
              <span className="inline-flex items-center gap-1">
                <ReachIcon kind="marketing" /> 광고 수신 동의
              </span>
            </span>
            {toPush ? (
              <Link
                href={toPush}
                className="ml-auto inline-flex items-center gap-1 font-semibold text-link hover:underline"
              >
                <Send size={12} /> 이 조건으로 푸시 보내기
              </Link>
            ) : (
              <span className="ml-auto">이 조건은 푸시 받을 기기가 없어요</span>
            )}
          </div>
        )}
        <QueryState
          isLoading={isLoading}
          error={error}
          isEmpty={!data?.items.length}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <SortTh label="번호" sortKey="id" {...sorting} />
                  <th className="th">대표 닉네임</th>
                  <SortTh
                    label="프로필"
                    sortKey="profileCount"
                    align="right"
                    {...sorting}
                  />
                  <th className="th">상태</th>
                  <th className="th">이메일</th>
                  <th className="th">로그인</th>
                  <th className="th">환경 · 수신</th>
                  <SortTh
                    label="포인트"
                    sortKey="balance"
                    align="right"
                    {...sorting}
                  />
                  <SortTh
                    label="마지막 활동"
                    sortKey="lastActiveAt"
                    {...sorting}
                  />
                  <SortTh label="가입" sortKey="createdAt" {...sorting} />
                </tr>
              </thead>
              <tbody>
                {data?.items.map((user) => (
                  <tr
                    key={user.id}
                    className="cursor-pointer hover:bg-canvas/70"
                    onClick={() => router.push(`/users/${user.id}`)}
                  >
                    <td className="td text-ink-mute">{user.id}</td>
                    <td className="td">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-semibold">
                          {user.nickname ?? "-"}
                        </span>
                        {user.visitDays > 0 && (
                          <span title="앱을 쓴 날 수 (회원 11/19 · 게스트 11/23부터 집계)">
                            <Badge tone={visitTone(user.visitDays)}>
                              방문 {formatNumber(user.visitDays)}일
                            </Badge>
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="td text-right">
                      {formatNumber(user.profileCount)}개
                    </td>
                    <td className="td">
                      <StatusBadge map={USER_STATUS} value={user.status} />
                    </td>
                    <td className="td text-ink-sub">
                      {user.withdrawalOriginalEmail ? (
                        <>
                          {user.withdrawalOriginalEmail}
                          <span className="ml-1 text-xs text-ink-mute">
                            (탈퇴 전)
                          </span>
                        </>
                      ) : (
                        (user.email ?? "-")
                      )}
                    </td>
                    <td className="td text-ink-sub">
                      {user.providers
                        .map((provider) => PROVIDER[provider] ?? provider)
                        .join(", ") || "-"}
                    </td>
                    <td className="td">
                      <UserReachBadges user={user} />
                    </td>
                    <td className="td text-right font-semibold">
                      {formatNumber(user.balance)}
                    </td>
                    <td className="td text-ink-sub">
                      {formatDateTime(user.lastActiveAt)}
                    </td>
                    <td className="td text-ink-sub">
                      {formatDateTime(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
        {data && (
          <Pagination
            page={page}
            total={data.total}
            limit={LIMIT}
            onChange={(value) => update({ page: value })}
          />
        )}
      </div>
    </>
  );
}

function visitTone(days: number) {
  if (days >= 7) return "green";
  if (days >= 2) return "blue";
  return "gray";
}
