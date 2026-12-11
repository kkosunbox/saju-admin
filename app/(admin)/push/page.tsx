"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import clsx from "clsx";
import {
  ArrowRight,
  Bell,
  Check,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ErrorBox,
  Field,
  InfoRows,
  Loading,
  Modal,
  PageHeader,
  Pagination,
  QueryState,
  StatusBadge,
} from "@/components/ui";
import { SortTh, sortQuery, useSort } from "@/components/sort";
import { api } from "@/lib/api";
import {
  PUSH_DESTINATIONS,
  pushDestinationLabel,
  PUSH_PRESET_GROUPS,
  PUSH_PRESETS,
  type PushPreset,
  type PushPresetGroup,
} from "@/lib/push-presets";
import {
  formatDateTime,
  formatNumber,
  PUSH_KIND,
  PUSH_STATUS,
  PUSH_TARGET,
  USER_STATUS,
} from "@/lib/format";
import type {
  MarketingFilter,
  PushCampaign,
  PushCampaignKind,
  PushCampaignTarget,
  PushPlatform,
  UserRow,
  UserStatus,
} from "@/lib/types";
import type { PushAudienceBody } from "@/lib/api";
import {
  describeSegment,
  EMPTY_USER_FILTERS,
  MARKETING_FILTERS,
  PUSH_PLATFORM,
  segmentOf,
  type UserFilterValues,
  userListQuery,
} from "@/lib/user-filters";
import {
  activeFilterCount,
  Segmented,
  type UserFilterField,
  UserFilterPanel,
  UserReachBadges,
} from "@/components/UserFilters";

const PICK_FILTER_FIELDS: UserFilterField[] = [
  "app",
  "marketing",
  "push",
  "visits",
  "payment",
];

const statusLabel = (status: string) => USER_STATUS[status]?.[0] ?? status;

const LIMIT = 20;
const PICK_LIMIT = 20;
const MAX_PICKED = 500;

type PickedUser = {
  id: number;
  nickname: string | null;
  email: string | null;
  status: UserStatus;
};

function isAdQuietHours(now = new Date()) {
  const hour = new Date(now.getTime() + 9 * 3600_000).getUTCHours();
  return hour >= 21 || hour < 8;
}

function displayTitle(kind: PushCampaignKind, title: string) {
  const trimmed = title.trim();
  if (kind !== "ad") return trimmed;
  if (trimmed.startsWith("(광고)")) return trimmed;
  return trimmed ? `(광고) ${trimmed}` : "(광고)";
}

function Toggle<T extends string>({
  label,
  hint,
  value,
  onChange,
  options,
}: {
  label: string;
  hint: string;
  value: T;
  onChange: (value: T) => void;
  options: [T, string][];
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-ink-sub">{label}</p>
      <Segmented full label={label} value={value} onChange={onChange} options={options} />
      <p className="mt-1.5 text-xs leading-relaxed text-ink-mute">{hint}</p>
    </div>
  );
}

export default function PushPage() {
  return (
    <Suspense fallback={<Loading />}>
      <PushPageInner />
    </Suspense>
  );
}

function PushPageInner() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const presetId = Number(searchParams.get("userId"));
  const addedPreset = useRef(false);

  // 고객 목록의 "이 조건으로 푸시 보내기"에서 오면 그 조건으로 시작한다
  const [kind, setKind] = useState<PushCampaignKind>("info");
  const [target, setTarget] = useState<PushCampaignTarget>(() => {
    const value = searchParams.get("target");
    return value === "all" || value === "segment" ? value : "users";
  });
  const [platform, setPlatform] = useState<"" | PushPlatform>(() => {
    const value = searchParams.get("platform");
    return value === "ios" || value === "android" ? value : "";
  });
  const [marketing, setMarketing] = useState<"" | MarketingFilter>(() => {
    const value = searchParams.get("marketing");
    return value === "agreed" || value === "declined" ? value : "";
  });
  const [segmentValues, setSegmentValues] = useState<UserFilterValues>(() => ({
    ...EMPTY_USER_FILTERS,
    status: searchParams.get("status") ?? "",
    search: searchParams.get("q") ?? "",
    visits: searchParams.get("visits") ?? "",
    payment: searchParams.get("payment") ?? "",
  }));
  const segment = useMemo(() => segmentOf(segmentValues), [segmentValues]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const [picked, setPicked] = useState<PickedUser[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [presetIdUsed, setPresetIdUsed] = useState<string | null>(null);
  const quiet = kind === "ad" && isAdQuietHours();

  function applyPreset(item: PushPreset) {
    setPresetIdUsed(item.id);
    setKind(item.kind);
    setTitle(item.title);
    setBody(item.body);
    setUrl(item.url);
  }

  const preset = useQuery({
    queryKey: ["user", presetId],
    queryFn: () => api.user(presetId),
    enabled: Number.isInteger(presetId) && presetId > 0,
  });

  useEffect(() => {
    if (addedPreset.current || !preset.data) return;
    addedPreset.current = true;
    const { user, profile } = preset.data;
    setTarget("users");
    setPicked((list) =>
      list.some((item) => item.id === user.id)
        ? list
        : [
            ...list,
            {
              id: user.id,
              nickname: profile?.nickname ?? null,
              email: user.email,
              status: user.status,
            },
          ],
    );
  }, [preset.data]);

  const userIds = useMemo(() => picked.map((user) => user.id), [picked]);
  const audienceBody = useMemo<PushAudienceBody>(
    () => ({
      kind,
      target,
      userIds: target === "users" ? userIds : undefined,
      segment: target === "segment" ? (segment ?? undefined) : undefined,
      platform: platform || undefined,
      // 광고는 서버가 언제나 동의한 사람에게만 보낸다
      marketing: kind === "info" && marketing ? marketing : undefined,
    }),
    [kind, target, userIds, segment, platform, marketing],
  );
  const hasTarget =
    target === "all" ||
    (target === "users" ? userIds.length > 0 : segment !== null);
  const audience = useQuery({
    queryKey: ["push-audience", audienceBody],
    queryFn: () => api.pushAudience(audienceBody),
    enabled: hasTarget,
  });
  const sorting = useSort(() => setPage(1));
  const history = useQuery({
    queryKey: ["push-campaigns", page, sorting.sort],
    queryFn: () =>
      api.pushCampaigns({ page, limit: LIMIT, ...sortQuery(sorting.sort) }),
    placeholderData: keepPreviousData,
  });

  const send = useMutation({
    mutationFn: () =>
      api.sendPush({
        ...audienceBody,
        title: title.trim() || undefined,
        body: body.trim(),
        url: url.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["push-campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["push-audience"] });
      setConfirming(false);
      setTitle("");
      setBody("");
      setUrl("");
      setPresetIdUsed(null);
    },
  });

  const canSend =
    body.trim().length > 0 &&
    !quiet &&
    hasTarget &&
    (audience.data?.devices ?? 0) > 0 &&
    !send.isPending;

  return (
    <>
      <PageHeader
        title="앱 푸시"
        description="고른 고객, 고객 조건에 맞는 사람, 기기가 있는 전체 중에서 골라 보냅니다. iOS·Android 기기와 광고 수신 동의로 더 좁힐 수 있습니다."
      />

      <section className="card mb-4 p-4 sm:p-5">
        <PresetPicker activeId={presetIdUsed} onPick={applyPreset} />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <Toggle
              label="종류"
              value={kind}
              onChange={setKind}
              options={[
                ["info", "안내"],
                ["ad", "광고"],
              ]}
              hint={
                kind === "ad"
                  ? "마케팅 수신에 동의한 사람만 받습니다. 제목 앞에 (광고)가 붙고, 밤 9시부터 아침 8시까지는 보낼 수 없습니다."
                  : "정지되지 않은 회원·게스트 중 기기가 있는 사람에게 갑니다."
              }
            />
            <Toggle
              label="대상"
              value={target}
              onChange={setTarget}
              options={[
                ["users", "선택한 고객"],
                ["segment", "고객 조건"],
                ["all", "전체"],
              ]}
              hint={
                target === "all"
                  ? "조건에 맞는 모든 기기. 한 번에 나가므로 내용을 다시 확인해 주세요."
                  : target === "segment"
                    ? "고객 목록 조건(상태·방문 일수·결제·검색어)에 맞는 사람 모두. 인원 제한 없이 한 번에 나갑니다."
                    : `목록에서 고릅니다. 최대 ${MAX_PICKED}명.`
              }
            />
            <Toggle
              label="기기"
              value={platform}
              onChange={setPlatform}
              options={[
                ["", "모든 기기"],
                ["ios", "iOS"],
                ["android", "Android"],
              ]}
              hint={
                platform
                  ? `${PUSH_PLATFORM[platform]} 기기로만 보냅니다. 두 플랫폼 기기가 다 있는 사람은 ${PUSH_PLATFORM[platform]} 기기에만 갑니다.`
                  : "받는 사람의 모든 기기로 보냅니다."
              }
            />
            {kind === "info" ? (
              <Toggle
                label="광고 수신 동의"
                value={marketing}
                onChange={setMarketing}
                options={[
                  ["", "상관없이"],
                  ["agreed", "동의만"],
                  ["declined", "미동의만"],
                ]}
                hint="안내 푸시는 동의 여부와 상관없이 보낼 수 있습니다. 필요하면 한쪽으로만 좁힙니다."
              />
            ) : (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-ink-sub">
                  광고 수신 동의
                </p>
                <p className="rounded-lg bg-canvas px-3 py-2 text-xs text-ink-sub">
                  광고는 수신에 동의한 사람에게만 갑니다.
                </p>
              </div>
            )}
            <Field
              label="제목"
              hint={`${displayTitle(kind, title).length}/100`}
            >
              <input
                className="input w-full"
                maxLength={100}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={kind === "ad" ? "이벤트 안내" : "생략하면 본문만"}
              />
            </Field>
            <Field label="본문" hint={`${body.length}/500`}>
              <textarea
                className="textarea min-h-28"
                maxLength={500}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="알림에 보일 내용"
              />
            </Field>
            <Field
              label="알림을 누르면 열 화면"
              hint="화면을 선택하면 해당 화면으로 이동합니다. 선택하지 않으면 앱만 엽니다."
            >
              <select
                className="input w-full"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              >
                <option value="">앱만 열기</option>
                {["기본 화면", "프리미엄 운세"].map((group) => (
                  <optgroup key={group} label={group}>
                    {PUSH_DESTINATIONS.filter((item) => item.group === group).map((item) => (
                      <option key={item.url} value={item.url}>{item.label}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-canvas p-4">
              <p className="mb-3 text-xs font-semibold text-ink-mute">알림 미리보기</p>
              <div className="rounded-lg bg-white p-4">
                <div className="mb-2 flex items-center gap-2 text-xs text-ink-mute">
                  <Bell size={14} className="text-ink-sub" />
                  <span className="font-semibold text-ink-sub">운Pick</span>
                  <span className="ml-auto">지금</span>
                </div>
                {title.trim() && <p className="text-sm font-semibold break-words">{displayTitle(kind, title)}</p>}
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap break-words text-ink-sub">
                  {body.trim() || "본문을 입력하면 알림이 여기에 표시됩니다."}
                </p>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-mute">
                <ArrowRight size={13} /> {pushDestinationLabel(url)}
              </p>
            </div>
            {target === "users" && (
              <UserPicker picked={picked} onChange={setPicked} />
            )}
            {target === "segment" && (
              <SegmentEditor
                values={segmentValues}
                onChange={(changes) =>
                  setSegmentValues((values) => ({ ...values, ...changes }))
                }
              />
            )}
            <div className="rounded-xl bg-canvas px-4 py-3 text-sm">
              {quiet ? (
                <p className="text-[#a56b10]">
                  지금은 광고 푸시를 보낼 수 없는 시간입니다. 아침 8시 이후에
                  다시 시도해 주세요.
                </p>
              ) : audience.isError ? (
                <ErrorBox error={audience.error} />
              ) : target === "users" && !picked.length ? (
                <p className="text-ink-mute">
                  받을 고객을 고르면 인원이 나옵니다.
                </p>
              ) : target === "segment" && !segment ? (
                <p className="text-ink-mute">
                  고객 조건을 하나 이상 고르면 인원이 나옵니다.
                </p>
              ) : audience.isFetching && !audience.data ? (
                <p className="text-ink-mute">받는 사람을 세는 중</p>
              ) : (
                <p>
                  <span className="font-semibold">
                    {formatNumber(audience.data?.users ?? 0)}명
                  </span>
                  <span className="text-ink-mute">
                    {" "}
                    · 기기 {formatNumber(audience.data?.devices ?? 0)}대
                  </span>
                  {kind === "ad" && (
                    <span className="mt-1 block text-xs text-ink-mute">
                      미리보기 제목: {displayTitle(kind, title) || "(광고)"}
                    </span>
                  )}
                </p>
              )}
            </div>
            {send.error && <ErrorBox error={send.error} />}
            <div className="flex justify-end">
              <button
                className="btn-primary"
                disabled={!canSend}
                onClick={() => {
                  send.reset();
                  setConfirming(true);
                }}
              >
                보내기
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
          발송 이력
        </h2>
        <QueryState
          isLoading={history.isLoading}
          error={history.error}
          isEmpty={!history.data?.items.length}
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <SortTh label="보낸 시각" sortKey="createdAt" {...sorting} />
                  <th className="th">종류</th>
                  <th className="th">대상</th>
                  <th className="th">내용</th>
                  <th className="th">상태</th>
                  <SortTh
                    label="발송"
                    sortKey="sent"
                    align="right"
                    {...sorting}
                  />
                </tr>
              </thead>
              <tbody>
                {history.data?.items.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer hover:bg-canvas/70"
                    onClick={() => setOpenId(row.id)}
                  >
                    <td className="td text-ink-sub">
                      {formatDateTime(row.createdAt)}
                    </td>
                    <td className="td">
                      <StatusBadge map={PUSH_KIND} value={row.kind} />
                    </td>
                    <td className="td text-ink-sub">
                      {PUSH_TARGET[row.target] ?? row.target}
                      {row.target === "users" && row.userIds?.length
                        ? ` ${row.userIds.length}명`
                        : ""}
                      {row.platform ? ` · ${PUSH_PLATFORM[row.platform]}` : ""}
                    </td>
                    <td className="td max-w-sm truncate">
                      {row.title ? (
                        <span className="mr-1.5 font-semibold">
                          {row.title}
                        </span>
                      ) : null}
                      <span className="text-ink-sub">{row.body}</span>
                    </td>
                    <td className="td">
                      <StatusBadge map={PUSH_STATUS} value={row.status} />
                    </td>
                    <td className="td text-right text-ink-sub">
                      {formatNumber(row.sent)}
                      {row.failed ? (
                        <span className="text-danger">
                          {" "}
                          · 실패 {formatNumber(row.failed)}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </QueryState>
        {history.data && (
          <Pagination
            page={page}
            total={history.data.total}
            limit={LIMIT}
            onChange={setPage}
          />
        )}
      </section>

      {confirming && (
        <Modal title="푸시를 보낼까요?" onClose={() => setConfirming(false)}>
          <div className="space-y-4">
            <p className="text-sm text-ink-sub">
              보낸 알림은 거둘 수 없습니다.{" "}
              {target !== "users"
                ? "한 번에 많은 사람에게 나가므로 내용을 한 번 더 확인해 주세요."
                : null}
            </p>
            <InfoRows
              rows={[
                ["종류", PUSH_KIND[kind]?.[0] ?? kind],
                [
                  "대상",
                  target === "users"
                    ? `선택한 고객 ${picked.length}명`
                    : target === "segment"
                      ? `고객 조건: ${describeSegment(segment, statusLabel)}`
                      : "전체",
                ],
                ["기기", platform ? `${PUSH_PLATFORM[platform]}만` : "모든 기기"],
                [
                  "광고 수신 동의",
                  kind === "ad"
                    ? "동의한 사람만"
                    : marketing
                      ? MARKETING_FILTERS[marketing]
                      : "상관없이",
                ],
                ["받을 사람", `${formatNumber(audience.data?.users ?? 0)}명`],
                ["기기 수", `${formatNumber(audience.data?.devices ?? 0)}대`],
                ["제목", displayTitle(kind, title) || "-"],
                ["본문", body.trim()],
                ["열 화면", pushDestinationLabel(url)],
              ]}
            />
            {send.error && <ErrorBox error={send.error} />}
            <div className="flex justify-end gap-2">
              <button
                className="btn-outline"
                onClick={() => setConfirming(false)}
              >
                취소
              </button>
              <button
                className="btn-primary"
                disabled={send.isPending}
                onClick={() => send.mutate()}
              >
                {send.isPending ? "보내는 중" : "보내기"}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {openId !== null && (
        <CampaignModal id={openId} onClose={() => setOpenId(null)} />
      )}
    </>
  );
}

function PresetPicker({
  activeId,
  onPick,
}: {
  activeId: string | null;
  onPick: (item: PushPreset) => void;
}) {
  const [group, setGroup] = useState<PushPresetGroup>(PUSH_PRESET_GROUPS[0]);
  const items = PUSH_PRESETS.filter((item) => item.group === group);
  const active = PUSH_PRESETS.find((item) => item.id === activeId);

  return (
    <section className="mb-6 border-b border-line pb-6" aria-labelledby="preset-heading">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="preset-heading" className="text-sm font-bold">푸시 프리셋</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-mute">
            상황에 맞는 문구를 선택하세요. 제목·본문·이동 화면이 채워지며 자유롭게 수정할 수 있습니다.
          </p>
        </div>
        <span className="text-xs text-ink-mute">총 {PUSH_PRESETS.length}개</span>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="프리셋 분류">
        {PUSH_PRESET_GROUPS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={group === name}
            className={`cursor-pointer rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              group === name ? "bg-navy text-white" : "bg-canvas text-ink-sub hover:bg-line"
            }`}
            onClick={() => setGroup(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === activeId}
            className={`flex cursor-pointer flex-col rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              item.id === activeId
                ? "border-accent bg-accent-soft"
                : "border-line bg-white hover:border-line-strong hover:bg-canvas/60"
            }`}
            onClick={() => onPick(item)}
          >
            <span className="mb-3 flex w-full items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink-mute">{item.label}</span>
              <StatusBadge map={PUSH_KIND} value={item.kind} />
            </span>
            <span className="text-sm font-semibold leading-relaxed">{item.title}</span>
            <span className="mt-1.5 text-xs leading-relaxed text-ink-sub">{item.body}</span>
            <span className="mt-auto flex w-full items-center justify-between gap-2 pt-4 text-xs text-ink-mute">
              <span className="flex items-center gap-1"><ArrowRight size={13} />{pushDestinationLabel(item.url)}</span>
              {item.id === activeId ? (
                <span className="flex items-center gap-1 font-semibold text-ink"><Check size={13} />적용됨</span>
              ) : <span>문구 사용</span>}
            </span>
          </button>
        ))}
      </div>
      {active && (
        <div className="mt-3 rounded-lg bg-canvas px-4 py-3 text-xs leading-relaxed" role="status">
          <span className="font-semibold text-ink-sub">{active.label} · 발송 팁</span>
          <p className="mt-1 text-ink-mute">{active.note}</p>
        </div>
      )}
    </section>
  );
}

function UserPicker({
  picked,
  onChange,
}: {
  picked: PickedUser[];
  onChange: (users: PickedUser[]) => void;
}) {
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [filters, setFilters] = useState<UserFilterValues>(EMPTY_USER_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const activeFilters = activeFilterCount(filters, PICK_FILTER_FIELDS);
  const query = userListQuery(filters);
  const { data, isLoading, error } = useQuery({
    queryKey: ["users", "push-pick", page, filters],
    queryFn: () => api.users({ page, limit: PICK_LIMIT, ...query }),
    placeholderData: keepPreviousData,
  });
  const selected = new Set(picked.map((user) => user.id));
  const room = MAX_PICKED - picked.length;
  const pickAll = useMutation({
    // 지금 조건의 결과를 앞에서부터 남은 자리만큼 더한다
    mutationFn: () => api.users({ page: 1, limit: MAX_PICKED, ...query }),
    onSuccess: (result) => {
      const added = result.items
        .filter((user) => !selected.has(user.id))
        .slice(0, room)
        .map((user) => ({
          id: user.id,
          nickname: user.nickname,
          email: user.email,
          status: user.status,
        }));
      onChange([...picked, ...added]);
    },
  });

  function changeFilters(changes: Partial<UserFilterValues>) {
    setPage(1);
    setFilters((values) => ({ ...values, ...changes }));
  }

  function toggle(user: PickedUser) {
    if (selected.has(user.id)) {
      onChange(picked.filter((item) => item.id !== user.id));
      return;
    }
    if (picked.length >= MAX_PICKED) return;
    onChange([...picked, user]);
  }

  return (
    <div className="rounded-xl border border-line">
      <form
        className="flex gap-2 border-b border-line p-3"
        onSubmit={(event) => {
          event.preventDefault();
          changeFilters({ search: input.trim() });
        }}
      >
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-mute"
          />
          <input
            className="input w-full pl-8"
            placeholder="번호 · 이메일 · 닉네임"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
        </div>
        <button className="btn-outline">검색</button>
        <button
          type="button"
          aria-expanded={showFilters}
          className={clsx(
            "btn-outline gap-1.5",
            (showFilters || activeFilters > 0) && "border-navy text-ink",
          )}
          onClick={() => setShowFilters((open) => !open)}
        >
          <SlidersHorizontal size={14} />
          필터
          {activeFilters > 0 && (
            <span className="inline-flex size-4.5 items-center justify-center rounded-full bg-navy text-[10px] text-white">
              {activeFilters}
            </span>
          )}
        </button>
      </form>
      {showFilters && (
        <div className="space-y-3 border-b border-line bg-canvas/50 p-3">
          <UserFilterPanel
            values={filters}
            onChange={changeFilters}
            fields={PICK_FILTER_FIELDS}
          />
          {activeFilters > 0 && (
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-semibold text-ink-mute hover:text-ink-sub"
              onClick={() =>
                changeFilters(
                  Object.fromEntries(PICK_FILTER_FIELDS.map((field) => [field, ""])),
                )
              }
            >
              <RotateCcw size={12} /> 필터 초기화
            </button>
          )}
        </div>
      )}
      {data && (
        <div className="border-b border-line px-3 py-2 text-xs text-ink-mute">
          <div className="flex items-center gap-2">
            <span>
              결과{" "}
              <span className="font-semibold text-ink-sub">
                {formatNumber(data.total)}명
              </span>
            </span>
            <button
              type="button"
              className="ml-auto font-semibold text-link hover:underline disabled:text-ink-mute disabled:no-underline"
              disabled={!data.total || room <= 0 || pickAll.isPending}
              onClick={() => pickAll.mutate()}
            >
              {pickAll.isPending ? "고르는 중" : "결과 모두 선택"}
            </button>
          </div>
          {data.total > room && room > 0 && (
            <p className="mt-1">
              남은 자리 {formatNumber(room)}명만큼 앞에서부터 고릅니다. 더
              많으면 &lsquo;고객 조건&rsquo; 발송을 쓰세요.
            </p>
          )}
          {pickAll.error && <ErrorBox error={pickAll.error} />}
        </div>
      )}
      {picked.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line p-3">
          <span className="mr-1 text-xs font-semibold text-ink-sub">
            고른 고객 {formatNumber(picked.length)}/{MAX_PICKED}
          </span>
          {picked.map((user) => (
            <span
              key={user.id}
              className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-[#1e7fc0]"
            >
              {user.nickname ?? user.email ?? `#${user.id}`}
              <button
                type="button"
                className="rounded p-0.5 hover:bg-white/70"
                aria-label={`${user.nickname ?? user.id} 선택 해제`}
                onClick={() =>
                  onChange(picked.filter((item) => item.id !== user.id))
                }
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <QueryState
        isLoading={isLoading}
        error={error}
        isEmpty={!data?.items.length}
      >
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full">
            <tbody>
              {data?.items.map((user) => (
                <UserPickRow
                  key={user.id}
                  user={user}
                  checked={selected.has(user.id)}
                  onToggle={() =>
                    toggle({
                      id: user.id,
                      nickname: user.nickname,
                      email: user.email,
                      status: user.status,
                    })
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      </QueryState>
      {data && (
        <Pagination
          page={page}
          total={data.total}
          limit={PICK_LIMIT}
          onChange={setPage}
        />
      )}
    </div>
  );
}

function UserPickRow({
  user,
  checked,
  onToggle,
}: {
  user: UserRow;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <tr className="cursor-pointer hover:bg-canvas/70" onClick={onToggle}>
      <td className="td w-8">
        <input
          type="checkbox"
          checked={checked}
          aria-label={`${user.nickname ?? user.id} 선택`}
          onClick={(event) => event.stopPropagation()}
          onChange={onToggle}
        />
      </td>
      <td className="td font-semibold">{user.nickname ?? "-"}</td>
      <td className="td text-ink-mute">#{user.id}</td>
      <td className="td">
        <StatusBadge map={USER_STATUS} value={user.status} />
      </td>
      <td className="td max-w-36 truncate text-ink-sub">{user.email ?? "-"}</td>
      <td className="td">
        <UserReachBadges user={user} />
      </td>
    </tr>
  );
}

function SegmentEditor({
  values,
  onChange,
}: {
  values: UserFilterValues;
  onChange: (changes: Partial<UserFilterValues>) => void;
}) {
  const [input, setInput] = useState(values.search);
  return (
    <div className="rounded-xl border border-line">
      <div className="border-b border-line px-3 py-2.5">
        <p className="text-xs font-semibold text-ink-sub">고객 조건</p>
        <p className="mt-0.5 text-xs text-ink-mute">
          하나 이상 고르세요. 기기와 광고 수신 동의는 따로 고릅니다.
        </p>
      </div>
      <div className="space-y-3 p-3">
        <UserFilterPanel
          values={values}
          onChange={onChange}
          fields={["status", "visits", "payment"]}
          only={{ status: ["active", "guest"] }}
        />
        <form
          className="flex items-center gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onChange({ search: input.trim() });
          }}
        >
          <span
            className={clsx(
              "w-16 shrink-0 text-xs font-semibold",
              values.search ? "text-ink" : "text-ink-mute",
            )}
          >
            검색어
          </span>
          <div className="relative min-w-0 flex-1">
            <Search
              size={14}
              className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-mute"
            />
            <input
              className="input h-8 w-full pl-8 text-sm"
              placeholder="번호 · 이메일 · 전화번호 · 닉네임"
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
          </div>
          <button className="btn-outline h-8">적용</button>
        </form>
        {values.search && (
          <p className="pl-19 text-xs text-ink-mute">
            &ldquo;{values.search}&rdquo; 적용 중 ·{" "}
            <button
              type="button"
              className="font-semibold hover:text-ink-sub"
              onClick={() => {
                setInput("");
                onChange({ search: "" });
              }}
            >
              지우기
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

function CampaignModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["push-campaign", id],
    queryFn: () => api.pushCampaign(id),
  });

  return (
    <Modal title={`푸시 #${id}`} onClose={onClose} wide>
      {isLoading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorBox error={error} />
      ) : (
        <CampaignDetail campaign={data} onClose={onClose} />
      )}
    </Modal>
  );
}

function CampaignDetail({
  campaign,
  onClose,
}: {
  campaign: PushCampaign;
  onClose: () => void;
}) {
  return (
    <div className="space-y-5">
      <InfoRows
        rows={[
          [
            "종류",
            <StatusBadge key="k" map={PUSH_KIND} value={campaign.kind} />,
          ],
          [
            "대상",
            campaign.target === "users"
              ? `선택한 고객 ${campaign.userIds?.length ?? 0}명`
              : campaign.target === "segment"
                ? `고객 조건: ${describeSegment(campaign.segment, statusLabel)}`
                : "전체",
          ],
          [
            "기기",
            campaign.platform ? `${PUSH_PLATFORM[campaign.platform]}만` : "모든 기기",
          ],
          [
            "광고 수신 동의",
            campaign.kind === "ad"
              ? "동의한 사람만"
              : campaign.marketing
                ? MARKETING_FILTERS[campaign.marketing]
                : "상관없이",
          ],
          [
            "상태",
            <StatusBadge key="s" map={PUSH_STATUS} value={campaign.status} />,
          ],
          ["보낸 사람", campaign.adminName],
          ["보낸 시각", formatDateTime(campaign.createdAt)],
          ["끝난 시각", formatDateTime(campaign.completedAt)],
          ["받을 사람", `${formatNumber(campaign.users)}명`],
          ["기기 수", `${formatNumber(campaign.devices)}대`],
          [
            "결과",
            `발송 ${formatNumber(campaign.sent)} · 실패 ${formatNumber(campaign.failed)} · 정리 ${formatNumber(campaign.removed)}`,
          ],
          ["제목", campaign.title],
          ["열 화면", pushDestinationLabel(campaign.url)],
        ]}
      />
      <div className="rounded-xl bg-canvas p-4">
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {campaign.body}
        </p>
      </div>
      {campaign.errorMessage && (
        <div className="rounded-xl border border-[#f6caca] bg-[#fdecec] px-4 py-3 text-sm text-[#c43a3a]">
          {campaign.errorMessage}
        </div>
      )}
      {!!campaign.userIds?.length && (
        <p className="text-xs leading-relaxed text-ink-mute">
          고른 번호:{" "}
          {campaign.userIds.map((userId, index) => (
            <span key={userId}>
              {index > 0 ? ", " : ""}
              <Link
                className="text-link hover:underline"
                href={`/users/${userId}`}
              >
                #{userId}
              </Link>
            </span>
          ))}
        </p>
      )}
      <div className="flex justify-end">
        <button className="btn-outline" onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  );
}
