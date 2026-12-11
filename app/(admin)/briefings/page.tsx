"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import clsx from "clsx";
import { Plus, RefreshCw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { BriefingMetrics, BriefingSummary } from "@/components/Briefing";
import { Badge, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { briefingDate, type Briefing } from "@/lib/briefing";
import { formatDateTime, kstDate } from "@/lib/format";

const PAGE_SIZE = 30;

export default function BriefingsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Briefings />
    </Suspense>
  );
}

function Briefings() {
  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const yesterday = kstDate(1);

  const list = useInfiniteQuery({
    queryKey: ["briefings"],
    queryFn: ({ pageParam }) =>
      api.briefings({ page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.page * last.limit < last.total ? last.page + 1 : undefined,
  });
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  const selected = params.get("date") ?? items[0]?.date ?? null;
  const hasYesterday = items.some((item) => item.date === yesterday);

  const create = useMutation({
    mutationFn: () => api.regenerateBriefing(yesterday),
    onSuccess: async (briefing) => {
      queryClient.setQueryData(["briefing", briefing.date], briefing);
      await queryClient.invalidateQueries({ queryKey: ["briefings"] });
      await queryClient.invalidateQueries({ queryKey: ["briefing", "latest"] });
      router.replace(`/briefings?date=${briefing.date}`, { scroll: false });
    },
  });

  return (
    <>
      <PageHeader
        title="일일 브리핑"
        description="운영 서버는 매일 08:00(한국 시간)에 전날 지표를 모아 AI가 요약하고, 텔레그램 운영 채널에도 보냅니다."
        actions={
          !list.isLoading &&
          !hasYesterday && (
            <button
              type="button"
              className="btn-primary"
              disabled={create.isPending}
              onClick={() => create.mutate()}
            >
              {create.isPending ? (
                <RefreshCw size={15} className="animate-spin" />
              ) : (
                <Plus size={15} />
              )}
              {create.isPending
                ? "만드는 중 (30초쯤)"
                : `어제 브리핑 만들기 · ${briefingDate(yesterday)}`}
            </button>
          )
        }
      />
      {create.error && (
        <div className="mb-4">
          <ErrorBox error={create.error} />
        </div>
      )}
      {list.isLoading ? (
        <Loading />
      ) : list.error && !items.length ? (
        <ErrorBox error={list.error} />
      ) : items.length === 0 ? (
        <div className="card">
          <p className="py-16 text-center text-sm text-ink-mute">
            아직 만들어진 브리핑이 없습니다. 위 버튼으로 어제 브리핑을 만들 수 있습니다.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="card h-fit overflow-hidden">
            <ul className="max-h-[70vh] divide-y divide-line overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() =>
                      router.replace(`/briefings?date=${item.date}`, {
                        scroll: false,
                      })
                    }
                    className={clsx(
                      "block w-full px-4 py-3 text-left transition-colors",
                      item.date === selected
                        ? "bg-accent-soft"
                        : "hover:bg-canvas",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">
                        {briefingDate(item.date)}
                      </span>
                      <FlagCount briefing={item} />
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-ink-mute">
                      {item.content?.headline ?? "AI 요약 없음 · 지표만"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {list.hasNextPage && (
              <button
                type="button"
                className="w-full border-t border-line py-2.5 text-xs font-semibold text-ink-sub hover:bg-canvas"
                disabled={list.isFetchingNextPage}
                onClick={() => void list.fetchNextPage()}
              >
                {list.isFetchingNextPage ? "불러오는 중" : "더 보기"}
              </button>
            )}
          </aside>
          {selected && <BriefingDetail date={selected} />}
        </div>
      )}
    </>
  );
}

function FlagCount({ briefing }: { briefing: Briefing }) {
  const flagged = briefing.metrics.filter((m) => m.flag).length;
  if (briefing.status === "metrics_only") {
    return <Badge tone="amber">지표만</Badge>;
  }
  return flagged > 0 ? <Badge tone="blue">변화 {flagged}</Badge> : null;
}

function BriefingDetail({ date }: { date: string }) {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["briefing", date],
    queryFn: () => api.briefing(date),
  });
  const regenerate = useMutation({
    mutationFn: () => api.regenerateBriefing(date),
    onSuccess: async (briefing) => {
      queryClient.setQueryData(["briefing", date], briefing);
      await queryClient.invalidateQueries({ queryKey: ["briefings"] });
      await queryClient.invalidateQueries({ queryKey: ["briefing", "latest"] });
    },
  });

  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  if (!data) return null;

  return (
    <div className="min-w-0 space-y-5">
      <section className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">{briefingDate(data.date)}</h2>
          <button
            type="button"
            className="btn-outline"
            disabled={regenerate.isPending}
            onClick={() => {
              if (
                window.confirm(
                  "이 날 지표를 다시 세고 AI 요약을 다시 받아 덮어씁니다. 이미 보낸 텔레그램은 다시 보내지 않습니다.",
                )
              ) {
                regenerate.mutate();
              }
            }}
          >
            <RefreshCw
              size={14}
              className={clsx(regenerate.isPending && "animate-spin")}
            />
            {regenerate.isPending ? "만드는 중" : "다시 만들기"}
          </button>
        </div>
        {regenerate.error && (
          <div className="mb-4">
            <ErrorBox error={regenerate.error} />
          </div>
        )}
        <BriefingSummary briefing={data} />
      </section>

      <section className="card p-4 sm:p-5">
        <p className="mb-3 text-sm font-semibold">
          지표
          <span className="ml-2 text-xs font-medium text-ink-mute">
            ▲▼는 직전 7일 평균에서 크게 벗어난 지표 · 결제·구독은 실결제만
          </span>
        </p>
        <BriefingMetrics metrics={data.metrics} />
      </section>

      <p className="text-xs text-ink-mute">
        만든 시각 {formatDateTime(data.updatedAt)}
        {data.model && ` · ${data.model}`}
        {" · "}
        {data.telegramSentAt
          ? `텔레그램 발송 ${formatDateTime(data.telegramSentAt)}`
          : "텔레그램 미발송"}
      </p>
    </div>
  );
}
