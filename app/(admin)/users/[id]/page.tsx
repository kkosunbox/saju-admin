"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Fragment, useState, useSyncExternalStore } from "react";
import {
  Badge,
  Empty,
  ErrorBox,
  Field,
  InfoRows,
  labelsOf,
  Loading,
  Modal,
  Pagination,
  Select,
  StatusBadge,
} from "@/components/ui";
import { CHANNELS } from "@/components/CampaignTraffic";
import { ConsultTable, ConsultTranscript } from "@/components/Consults";
import { api } from "@/lib/api";
import { USERS_LIST_QUERY_KEY } from "@/lib/list-query";
import type {
  FirstDayScreens as FirstDayScreensData,
  UserDetail,
  WithdrawalSnapshot,
} from "@/lib/types";
import {
  ENTITLEMENT_SOURCE,
  contentTitle,
  formatDate,
  formatDateTime,
  formatNumber,
  formatWon,
  POINT_TYPE,
  PROVIDER,
  PROFILE_RELATIONSHIP,
  PURCHASE_STATUS,
  actionTitle,
  screenTitle,
  STORE,
  SUBSCRIPTION_STATUS,
  USER_STATUS,
} from "@/lib/format";

const POINT_LIMIT = 30;
const CONSULT_LIMIT = 10;
const DEVICE_PLATFORM = {
  ios: "iOS 앱",
  android: "Android 앱",
  web: "웹 브라우저",
  pwa: "설치형 웹앱",
};

const noSubscribe = () => () => {};

export default function UserDetailPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { data, isLoading, error } = useQuery({
    queryKey: ["user", id],
    queryFn: () => api.user(id),
  });
  const [modal, setModal] = useState<"points" | "status" | null>(null);
  // 목록에서 쓰던 필터·페이지로 돌아간다
  const listHref = useSyncExternalStore(
    noSubscribe,
    () => `/users${sessionStorage.getItem(USERS_LIST_QUERY_KEY) ?? ""}`,
    () => "/users",
  );

  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox error={error} />;
  const { user, profile, profiles } = data;
  // 탈퇴하면 기록이 지워지므로 탈퇴 시점에 남긴 요약으로 보여 준다
  const snapshot = user.withdrawalSnapshot ?? null;
  const appDevices = data.appDevices?.length
    ? data.appDevices
    : (snapshot?.appDevices ?? []);

  return (
    <>
      <Link
        href={listHref}
        className="mb-4 inline-flex items-center gap-1 text-sm text-ink-mute hover:text-ink"
      >
        <ArrowLeft size={15} /> 고객 목록
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-xl font-bold">
            {profile?.nickname ?? `회원 ${user.id}`}
          </h1>
          <StatusBadge map={USER_STATUS} value={user.status} />
          <span className="text-sm text-ink-mute">#{user.id}</span>
        </div>
        <div className="flex gap-2">
          <Link href={`/push?userId=${user.id}`} className="btn-outline">
            푸시 보내기
          </Link>
          <button className="btn-outline" onClick={() => setModal("status")}>
            상태 변경
          </button>
          <button className="btn-primary" onClick={() => setModal("points")}>
            포인트 지급 · 회수
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-2 text-sm font-semibold">회원 정보</h2>
          <InfoRows
            rows={[
              ["이메일", user.email],
              ...(user.withdrawalOriginalEmail
                ? ([["탈퇴 전 이메일", user.withdrawalOriginalEmail]] as [
                    string,
                    string,
                  ][])
                : []),
              ["전화번호", user.phone],
              [
                "로그인",
                data.socialAccounts.length
                  ? data.socialAccounts
                      .map(
                        (account) =>
                          PROVIDER[account.provider] ?? account.provider,
                      )
                      .join(", ")
                  : "-",
              ],
              ["마케팅 수신", user.isAllowMarketing ? "동의" : "미동의"],
              ["가입", formatDateTime(user.signedUpAt ?? user.createdAt)],
              [
                "유입경로",
                CHANNELS.find(
                  ([channel]) => channel === user.acquisitionChannel,
                )?.[1] ?? "기록 없음",
              ],
              ["마지막 로그인", formatDateTime(user.lastLoginAt)],
              ["마지막 활동", formatDateTime(user.lastActiveAt)],
              ...(user.mergedIntoUserId
                ? ([
                    [
                      "병합 대상",
                      <Link
                        key="m"
                        className="text-link"
                        href={`/users/${user.mergedIntoUserId}`}
                      >
                        #{user.mergedIntoUserId}
                      </Link>,
                    ],
                  ] as [string, React.ReactNode][])
                : []),
              ...(user.withdrawalReason
                ? ([["탈퇴 사유", user.withdrawalReason]] as [string, string][])
                : []),
            ]}
          />
        </section>
        <section className="card p-5">
          <h2 className="mb-2 text-sm font-semibold">포인트 · 구독</h2>
          <p className="py-2 text-3xl font-bold tracking-tight">
            {formatNumber(data.balance)}
            <span className="ml-1 text-base font-semibold text-ink-mute">
              P
            </span>
          </p>
          {data.subscription ? (
            <InfoRows
              rows={[
                [
                  "구독",
                  <StatusBadge
                    key="s"
                    map={SUBSCRIPTION_STATUS}
                    value={data.subscription.status}
                  />,
                ],
                [
                  "스토어",
                  STORE[data.subscription.store] ?? data.subscription.store,
                ],
                ["금액", formatWon(data.subscription.priceKrw)],
                [
                  "이번 기간 끝",
                  formatDateTime(data.subscription.currentPeriodEnd),
                ],
                ["자동 갱신", data.subscription.autoRenew ? "켜짐" : "꺼짐"],
              ]}
            />
          ) : (
            <p className="text-sm text-ink-mute">이용 중인 구독 없음</p>
          )}
        </section>
        <UsageSection
          usage={snapshot?.usage ?? data.usage}
          asOf={snapshot?.takenAt}
        />
      </div>

      {snapshot && <WithdrawalSnapshotSection snapshot={snapshot} />}

      <section className="card mt-4 overflow-hidden">
        <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
          최근 접속 환경
          {snapshot && !data.appDevices?.length ? " · 탈퇴 시점" : ""}
        </h2>
        {appDevices.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {[
                    "접속 방식",
                    "기기 모델",
                    "운영체제",
                    "앱 버전 / 브라우저",
                    "마지막 확인",
                  ].map((label) => (
                    <th key={label} scope="col" className="th">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {appDevices.map((device, index) => (
                  <tr key={device.platform}>
                    <td className="td font-semibold">
                      <div className="flex flex-wrap items-center gap-2">
                        {DEVICE_PLATFORM[device.platform]}
                        {index === 0 && <Badge tone="blue">가장 최근</Badge>}
                      </div>
                    </td>
                    <td className="td">{device.modelName ?? "-"}</td>
                    <td className="td">
                      {[device.osName, device.osVersion]
                        .filter(Boolean)
                        .join(" ") || "-"}
                    </td>
                    <td className="td">
                      {device.appVersion ?? device.browser ?? "-"}
                    </td>
                    <td className="td text-ink-sub">
                      {formatDateTime(device.reportedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>기록된 접속 환경이 없습니다.</Empty>
        )}
      </section>

      <FirstDayScreens userId={id} kept={snapshot?.firstDayScreens} />

      <UserConsults userId={id} />

      <section className="card mt-4 overflow-hidden">
        <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
          운세 프로필 · {profiles.length}개
        </h2>
        {profiles.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  {[
                    "번호",
                    "닉네임",
                    "관계",
                    "성별",
                    "생일",
                    "태어난 시각",
                    "MBTI",
                    "등록일",
                  ].map((label) => (
                    <th key={label} className="th">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {profiles.map((p) => (
                  <tr key={p.id}>
                    <td className="td text-ink-mute">#{p.id}</td>
                    <td className="td font-semibold">
                      {p.nickname}
                      {p.isPrimary && (
                        <span className="ml-2">
                          <Badge tone="blue">대표</Badge>
                        </span>
                      )}
                    </td>
                    <td className="td">
                      {PROFILE_RELATIONSHIP[p.relationship] ?? p.relationship}
                    </td>
                    <td className="td">
                      {p.gender === "female"
                        ? "여성"
                        : p.gender === "male"
                          ? "남성"
                          : p.gender}
                    </td>
                    <td className="td">
                      {p.birthDateInput} (
                      {p.calendarType === "lunar"
                        ? `음력${p.isLeapMonth ? " 윤달" : ""}`
                        : "양력"}
                      )
                    </td>
                    <td className="td">{p.birthTime ?? "모름"}</td>
                    <td className="td">{p.mbti}</td>
                    <td className="td text-ink-sub">
                      {formatDateTime(p.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>프로필이 없습니다.</Empty>
        )}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <PointHistory userId={id} />
        <div className="space-y-4">
          <Entitlements userId={id} />
          <UserPurchases userId={id} />
        </div>
      </div>

      {modal === "points" && (
        <AdjustPointsModal
          userId={id}
          balance={data.balance}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "status" && (
        <StatusModal
          userId={id}
          current={user.status}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}

const GENDER: Record<string, string> = { female: "여성", male: "남성" };

const READING_STATUS: Record<string, string> = {
  done: "완료",
  writing: "쓰는 중",
  failed: "일부 실패",
};

/** 탈퇴할 때 지우기 전에 남긴 프로필 유형 · 활동 요약. */
function WithdrawalSnapshotSection({
  snapshot,
}: {
  snapshot: WithdrawalSnapshot;
}) {
  const { counts, subscription } = snapshot;
  return (
    <section className="card mt-4 overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-5 py-3.5">
        <h2 className="text-sm font-semibold">탈퇴 시점 기록</h2>
        <span className="text-xs text-ink-mute">
          {formatDateTime(snapshot.takenAt)} · 닉네임 · 생일 원본 · 작성 글은
          남기지 않음
        </span>
      </div>
      <div className="grid gap-x-8 px-5 py-2 lg:grid-cols-2">
        <InfoRows
          rows={[
            ["방문 일수", `${formatNumber(snapshot.visitDays)}일`],
            [
              "로그인",
              snapshot.socialProviders
                .map((provider) => PROVIDER[provider] ?? provider)
                .join(", ") || "이메일",
            ],
            ["남은 포인트", `${formatNumber(snapshot.balance)}P`],
          ]}
        />
        <InfoRows
          rows={[
            [
              "구독",
              subscription
                ? `${STORE[subscription.store] ?? subscription.store} · ${formatWon(subscription.priceKrw)} · 자동 갱신 ${subscription.autoRenew ? "켜짐" : "꺼짐"}`
                : "없음",
            ],
            [
              "궁합 · 가족",
              `궁합 기록 ${formatNumber(counts.compatibilityRecords)}개 · 반려동물 ${formatNumber(counts.pets)} · 자녀 세트 ${formatNumber(counts.childSets)}`,
            ],
          ]}
        />
      </div>

      <h3 className="border-t border-line px-5 pt-3.5 text-sm font-semibold">
        프로필 · {snapshot.profiles.length}개
      </h3>
      {snapshot.profiles.length ? (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                {[
                  "관계",
                  "성별",
                  "나이",
                  "MBTI",
                  "일간",
                  "태어난 시각",
                  "등록일",
                ].map((label) => (
                  <th key={label} className="th">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {snapshot.profiles.map((p, index) => (
                <tr key={index}>
                  <td className="td font-semibold">
                    {PROFILE_RELATIONSHIP[p.relationship] ?? p.relationship}
                    {p.isPrimary && (
                      <span className="ml-2">
                        <Badge tone="blue">대표</Badge>
                      </span>
                    )}
                  </td>
                  <td className="td">{GENDER[p.gender] ?? p.gender}</td>
                  <td className="td">{p.age === null ? "-" : `${p.age}세`}</td>
                  <td className="td">
                    {p.mbti}
                    {p.mbtiIsEstimated && (
                      <span className="ml-1 text-xs text-ink-mute">(추정)</span>
                    )}
                  </td>
                  <td className="td">{p.dayStem ?? "-"}</td>
                  <td className="td">{p.hasBirthTime ? "입력" : "모름"}</td>
                  <td className="td text-ink-sub">
                    {formatDateTime(p.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>프로필이 없었습니다.</Empty>
      )}

      <div className="grid border-t border-line lg:grid-cols-2 lg:divide-x lg:divide-line">
        <div>
          <h3 className="px-5 pt-3.5 text-sm font-semibold">
            보유 콘텐츠 · {snapshot.entitlements.length}개
          </h3>
          {snapshot.entitlements.length ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">콘텐츠</th>
                  <th className="th">경로</th>
                  <th className="th">열린 날</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.entitlements.map((row, index) => (
                  <tr key={index}>
                    <td className="td" title={row.contentKey}>
                      {contentTitle("premium_reading", row.contentKey)}
                    </td>
                    <td className="td">
                      {ENTITLEMENT_SOURCE[row.source] ?? row.source}
                    </td>
                    <td className="td text-ink-sub">
                      {formatDateTime(row.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>열린 유료 콘텐츠가 없었습니다.</Empty>
          )}
        </div>
        <div>
          <h3 className="px-5 pt-3.5 text-sm font-semibold">
            유료 풀이 · {snapshot.readings.length}개
          </h3>
          {snapshot.readings.length ? (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">콘텐츠</th>
                  <th className="th">상태</th>
                  <th className="th">만든 날</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.readings.map((row, index) => (
                  <tr key={index}>
                    <td className="td" title={row.contentKey}>
                      {contentTitle("premium_reading", row.contentKey)}
                    </td>
                    <td className="td">
                      {READING_STATUS[row.status] ?? row.status}
                    </td>
                    <td className="td text-ink-sub">
                      {formatDateTime(row.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>쓴 풀이가 없었습니다.</Empty>
          )}
        </div>
      </div>
    </section>
  );
}

/** 운알톡 대화를 시작한 화면 (서버의 sourceType). */
const CHAT_SOURCE: Record<string, string> = {
  direct: "운알톡",
  daily_fortune: "오늘의 운세",
  period_fortune: "주·월·연 운세",
  content: "리포트",
  tarot: "오늘의 타로",
};

/** "운알톡 9 · 오늘의 운세 4"처럼 많은 순으로. 대화가 없으면 "-". */
function chatSourcesText(sources: Record<string, number> | undefined): string {
  const entries = Object.entries(sources ?? {})
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return "-";
  return entries
    .map(([key, count]) => `${CHAT_SOURCE[key] ?? key} ${formatNumber(count)}`)
    .join(" · ");
}

/**
 * `asOf`가 있으면 탈퇴 시점에 남긴 이용 현황이다. 그때의 "오늘"은 지금과 다르니
 * 오늘 뽑았는지는 보이지 않는다.
 */
function UsageSection({
  usage,
  asOf,
}: {
  usage: UserDetail["usage"];
  asOf?: string;
}) {
  const { dailyFortune: fortune, consult, freeContents } = usage;
  const legacyConsults = consult.previewCount + consult.answeredCount;
  const today = (drawnToday: boolean | undefined) =>
    asOf ? undefined : drawnToday;
  return (
    <section className="card p-5 lg:col-span-2">
      <h2 className="mb-2 text-sm font-semibold">
        이용 현황
        {asOf ? ` · 탈퇴 시점 (${formatDateTime(asOf)})` : ""}
      </h2>
      <div className="grid gap-x-8 lg:grid-cols-2">
        <InfoRows
          rows={[
            ...(asOf
              ? []
              : ([
                  [
                    "오늘의 운세",
                    <Badge key="f" tone={fortune.drawnToday ? "blue" : "gray"}>
                      {fortune.drawnToday ? "오늘 뽑음" : "오늘 안 뽑음"}
                    </Badge>,
                  ],
                ] as [string, React.ReactNode][])),
            ["마지막으로 뽑은 날", formatDate(fortune.lastDrawnDate)],
            [
              asOf
                ? `탈퇴 전 ${fortune.recentDays}일`
                : `최근 ${fortune.recentDays}일`,
              `${formatNumber(fortune.recentDrawnDays)}일 뽑음`,
            ],
            ["누적", `${formatNumber(fortune.drawnDays)}일 뽑음`],
          ]}
        />
        <InfoRows
          rows={[
            [
              "운알톡",
              <Badge key="c" tone={consult.used ? "blue" : "gray"}>
                {consult.used ? "이용함" : "이용 안 함"}
              </Badge>,
            ],
            [
              "대화",
              `${formatNumber(consult.chatCount ?? 0)}개 · 메시지 ${formatNumber(consult.chatMessageCount ?? 0)}개`,
            ],
            [
              "포인트 결제",
              `${formatNumber(consult.paidMessageCount ?? 0)}개 · ${formatNumber(consult.paidPoints ?? 0)}P`,
            ],
            ["시작한 화면", chatSourcesText(consult.chatSources)],
            ["마지막 대화 시작", formatDateTime(consult.lastUsedAt)],
            ...(legacyConsults > 0
              ? ([
                  [
                    "개편 전 상담",
                    `결제 ${formatNumber(consult.answeredCount)}건 · 무료 미리보기 ${formatNumber(consult.previewCount)}건 · 이어 묻기 ${formatNumber(consult.followUpCount)}회`,
                  ],
                ] as [string, React.ReactNode][])
              : []),
          ]}
        />
      </div>
      <p className="mt-2 text-xs text-ink-mute">
        운알톡 대화 · 메시지는 지금 보관 중인 것만 셉니다(삭제된 대화는 빠짐).
        포인트 결제는 포인트 내역 기준이라 삭제된 대화의 메시지도 셉니다.
        메시지는 하루 첫 대화 2개의 처음 2개까지 무료, 구독 중이면 포인트 없이,
        그 밖엔 5P씩 냅니다.
      </p>
      {freeContents && (
        <div className="mt-4 border-t border-line pt-4">
          <h3 className="text-sm font-semibold">무료 콘텐츠</h3>
          <InfoRows
            rows={[
              [
                "찰떡 MBTI",
                <FreeContentBadge key="mbti" used={freeContents.mbtiMatch} />,
              ],
              [
                "사주 캐릭터",
                <FreeContentBadge
                  key="character"
                  used={freeContents.character}
                />,
              ],
              [
                "전생 테스트",
                <FreeContentBadge
                  key="past-life"
                  used={freeContents.pastLife}
                />,
              ],
              [
                "천생연분 스타",
                <FreeContentBadge
                  key="celebrity"
                  used={freeContents.celebrityMatch ?? false}
                />,
              ],
              [
                "MBTI × 일간",
                <FreeContentBadge
                  key="day-stem"
                  used={freeContents.dayStem ?? false}
                />,
              ],
              [
                "내 신살 보기",
                <FreeContentBadge
                  key="sinsal"
                  used={freeContents.sinsal ?? false}
                />,
              ],
              [
                "내 오행 보기",
                <FreeContentBadge
                  key="elements"
                  used={freeContents.elements ?? false}
                />,
              ],
              [
                "오늘의 타로",
                <FreeContentBadge
                  key="tarot"
                  used={freeContents.tarot?.used ?? false}
                  drawnToday={today(freeContents.tarot?.drawnToday)}
                />,
              ],
              [
                "오늘의 부적",
                <FreeContentBadge
                  key="talisman"
                  used={freeContents.talisman.used}
                  drawnToday={today(freeContents.talisman.drawnToday)}
                />,
              ],
              ...(
                [
                  ["weekly", "주간 운세"],
                  ["monthly", "월간 운세"],
                  ["yearly", "연간 운세"],
                ] as const
              ).map(
                ([key, label]) =>
                  [
                    label,
                    <FreeContentBadge
                      key={key}
                      used={freeContents[key]?.used ?? false}
                      drawnToday={today(freeContents[key]?.drawnToday)}
                      viewed
                    />,
                  ] as [string, React.ReactNode],
              ),
            ]}
          />
        </div>
      )}
    </section>
  );
}

const PLATFORM: Record<string, string> = {
  ios: "iOS",
  android: "Android",
  web: "웹",
};

/** 첫 기록 뒤 몇 분·시간이 지났는지 (예: +3분, +2시간 5분). */
function elapsed(from: string, at: string): string {
  const minutes = Math.max(
    0,
    Math.floor((Date.parse(at) - Date.parse(from)) / 60_000),
  );
  if (minutes < 60) return `+${minutes}분`;
  const hours = Math.floor(minutes / 60);
  return `+${hours}시간${minutes % 60 ? ` ${minutes % 60}분` : ""}`;
}

/** `kept`: 탈퇴 시점에 남긴 기록. 탈퇴하면 원래 기록은 지워진다. */
function FirstDayScreens({
  userId,
  kept,
}: {
  userId: number;
  kept?: WithdrawalSnapshot["firstDayScreens"];
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["user-first-day-screens", userId],
    queryFn: () => api.userFirstDayScreens(userId),
  });
  // 계정이 생기기 전(프로필 입력 전) 이 기기의 기록을 맨 앞에 붙인다
  const before = (data?.visitorViews ?? []).map((view) => ({
    ...view,
    guest: true,
    visitor: true,
  }));
  const views: (FirstDayScreensData["views"][number] & {
    visitor?: boolean;
  })[] = [...before, ...(data?.views.length ? data.views : (kept ?? []))];
  // 게스트 기록 다음, 회원 기록이 처음 나오는 줄 위에 가입 표시
  const signupAt = views.findIndex(
    (view, index) => !view.guest && index > 0 && views[index - 1].guest,
  );
  return (
    <section className="card mt-4 overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-5 py-3.5">
        <h2 className="text-sm font-semibold">
          첫 24시간 화면 이동 · 행동
          {data ? ` · ${formatNumber(views.length)}건` : ""}
        </h2>
        {data && (
          <>
            <span className="text-xs text-ink-mute">
              계정 생성 {formatDateTime(data.createdAt)}
              {data.signedUpAt
                ? ` · 회원 가입 ${formatDateTime(data.signedUpAt)}`
                : ""}
            </span>
            {data.recording && <Badge tone="blue">기록 중</Badge>}
          </>
        )}
      </div>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <div className="p-4">
          <ErrorBox error={error} />
        </div>
      ) : !views.length ? (
        <Empty>
          기록이 없습니다. 계정이 생기기 전(가입 전)의 기록과, 게스트가 된 뒤
          24시간 · 회원으로 가입한 뒤 24시간 동안만 남깁니다 (이 기능 이전
          계정은 비어 있음).
        </Empty>
      ) : (
        <div className="max-h-[28rem] overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-white">
              <tr>
                <th className="th">순서</th>
                <th className="th">시각</th>
                <th className="th">경과</th>
                <th className="th">구분</th>
                <th className="th">화면 · 행동</th>
                <th className="th">기기</th>
              </tr>
            </thead>
            <tbody>
              {views.map((view, index) => (
                <Fragment key={index}>
                  {index === signupAt && (
                    <tr>
                      <td
                        colSpan={6}
                        className="td bg-canvas text-center text-xs font-semibold text-ink-sub"
                      >
                        회원 가입
                        {data?.signedUpAt
                          ? ` · ${formatDateTime(data.signedUpAt)}`
                          : ""}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="td text-ink-mute">{index + 1}</td>
                    <td className="td text-ink-sub">
                      {formatDateTime(view.createdAt)}
                    </td>
                    <td className="td text-ink-sub">
                      {elapsed(views[0].createdAt, view.createdAt)}
                    </td>
                    <td className="td">
                      <Badge
                        tone={
                          view.visitor ? "amber" : view.guest ? "gray" : "blue"
                        }
                      >
                        {view.visitor
                          ? "가입 전"
                          : view.guest
                            ? "게스트"
                            : "회원"}
                      </Badge>
                    </td>
                    <td className="td">
                      {view.action ? (
                        <span className="mr-2 font-semibold text-[#1e7fc0]">
                          {actionTitle(view.action)}
                        </span>
                      ) : (
                        screenTitle(view.path) && (
                          <span className="mr-2 font-semibold">
                            {screenTitle(view.path)}
                          </span>
                        )
                      )}
                      <span className="font-mono text-xs text-ink-mute">
                        {view.action
                          ? `${screenTitle(view.path) || view.path}에서`
                          : view.path}
                      </span>
                    </td>
                    <td className="td text-ink-sub">
                      {view.platform
                        ? (PLATFORM[view.platform] ?? view.platform)
                        : "-"}
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function FreeContentBadge({
  used,
  drawnToday,
  viewed = false,
}: {
  used: boolean;
  drawnToday?: boolean;
  /** 뽑기 없이 보기만 하는 콘텐츠 (주간 · 월간 · 연간 운세) */
  viewed?: boolean;
}) {
  const [done, none] = viewed
    ? ["봄", "본 기록 없음"]
    : ["뽑음", "뽑기 기록 없음"];
  return (
    <Badge tone={used ? "blue" : "gray"}>
      {drawnToday ? `오늘 ${done}` : used ? done : none}
    </Badge>
  );
}

function PointHistory({ userId }: { userId: number }) {
  const query = useInfiniteQuery({
    queryKey: ["user-points", userId],
    queryFn: ({ pageParam }) =>
      api.userPoints(userId, { limit: POINT_LIMIT, beforeId: pageParam }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) =>
      last.hasMore ? last.items[last.items.length - 1]?.id : undefined,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
        포인트 이용 내역
      </h2>
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <div className="p-4">
          <ErrorBox error={query.error} />
        </div>
      ) : !items.length ? (
        <Empty />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">일시</th>
                  <th className="th">구분</th>
                  <th className="th">내용</th>
                  <th className="th text-right">변동</th>
                  <th className="th text-right">잔액</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id}>
                    <td className="td text-ink-sub">
                      {formatDateTime(row.createdAt)}
                    </td>
                    <td className="td">
                      <Badge tone={row.amount > 0 ? "blue" : "gray"}>
                        {POINT_TYPE[row.type] ?? row.type}
                      </Badge>
                    </td>
                    <td
                      className="td max-w-56 truncate"
                      title={row.idempotencyKey}
                    >
                      {row.label}
                    </td>
                    <td
                      className={`td text-right font-semibold ${row.amount > 0 ? "text-[#1e7fc0]" : "text-ink"}`}
                    >
                      {row.amount > 0 ? "+" : ""}
                      {formatNumber(row.amount)}
                    </td>
                    <td className="td text-right text-ink-sub">
                      {formatNumber(row.balanceAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {query.hasNextPage && (
            <div className="p-3 text-center">
              <button
                className="btn-outline"
                disabled={query.isFetchingNextPage}
                onClick={() => query.fetchNextPage()}
              >
                더 보기
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** 이 회원의 운알톡 대화. 행을 누르면 원문(열람 기록이 남음) */
function UserConsults({ userId }: { userId: number }) {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ["user-consults", userId, page],
    queryFn: () => api.consults({ userId, page, limit: CONSULT_LIMIT }),
    placeholderData: keepPreviousData,
  });
  return (
    <section className="card mt-4 overflow-hidden">
      <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
        운알톡 대화
      </h2>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <div className="p-4">
          <ErrorBox error={error} />
        </div>
      ) : !data?.items.length ? (
        <Empty>보관 중인 운알톡 대화가 없습니다.</Empty>
      ) : (
        <>
          <ConsultTable
            items={data.items}
            onOpen={setOpenId}
            showMember={false}
          />
          <Pagination
            page={page}
            total={data.total}
            limit={CONSULT_LIMIT}
            onChange={setPage}
          />
        </>
      )}
      {openId !== null && (
        <ConsultTranscript id={openId} onClose={() => setOpenId(null)} />
      )}
    </section>
  );
}

function Entitlements({ userId }: { userId: number }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["user-entitlements", userId],
    queryFn: () => api.userEntitlements(userId),
  });
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
        보유 콘텐츠
      </h2>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <div className="p-4">
          <ErrorBox error={error} />
        </div>
      ) : !data?.items.length ? (
        <Empty>열린 유료 콘텐츠가 없습니다.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">콘텐츠</th>
                <th className="th">경로</th>
                <th className="th">기한</th>
                <th className="th">열린 날</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => (
                <tr key={row.id}>
                  <td className="td" title={row.contentKey}>
                    {contentTitle("premium_reading", row.contentKey)}
                    {/^(?:compat|crush|reunion|pet):\d+$/.test(row.contentKey) && (
                      <span className="ml-1.5 font-mono text-xs text-ink-mute">
                        #{row.contentKey.split(":")[1]}
                      </span>
                    )}
                  </td>
                  <td className="td">
                    {ENTITLEMENT_SOURCE[row.source] ?? row.source}
                  </td>
                  <td className="td text-ink-sub">
                    {row.validUntil ? formatDate(row.validUntil) : "소장"}
                  </td>
                  <td className="td text-ink-sub">
                    {formatDateTime(row.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function UserPurchases({ userId }: { userId: number }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["purchases", "user", userId],
    queryFn: () => api.purchases({ userId, page: 1, limit: 20 }),
  });
  return (
    <section className="card overflow-hidden">
      <h2 className="border-b border-line px-5 py-3.5 text-sm font-semibold">
        결제 (최근 20건)
      </h2>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <div className="p-4">
          <ErrorBox error={error} />
        </div>
      ) : !data?.items.length ? (
        <Empty>결제 내역이 없습니다.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">일시</th>
                <th className="th">상품</th>
                <th className="th">상태</th>
                <th className="th text-right">금액</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => (
                <tr key={row.id}>
                  <td className="td text-ink-sub">
                    {formatDateTime(row.createdAt)}
                  </td>
                  <td className="td">
                    {row.productId}
                    <span className="ml-1.5 text-xs text-ink-mute">
                      {STORE[row.store] ?? row.store}
                    </span>
                  </td>
                  <td className="td">
                    <StatusBadge map={PURCHASE_STATUS} value={row.status} />
                  </td>
                  <td className="td text-right font-semibold">
                    {formatWon(row.amountKrw)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AdjustPointsModal({
  userId,
  balance,
  onClose,
}: {
  userId: number;
  balance: number;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [direction, setDirection] = useState<"grant" | "revoke">("grant");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const value = Math.trunc(Number(amount));
  const mutation = useMutation({
    mutationFn: () =>
      api.adjustPoints(userId, {
        amount: direction === "grant" ? value : -value,
        reason: reason.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", userId] });
      queryClient.invalidateQueries({ queryKey: ["user-points", userId] });
      onClose();
    },
  });
  const valid =
    value > 0 &&
    value <= 100_000 &&
    reason.trim().length >= 2 &&
    (direction === "grant" || value <= balance);

  return (
    <Modal title="포인트 지급 · 회수" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex gap-2">
          {(["grant", "revoke"] as const).map((key) => (
            <button
              key={key}
              className={
                direction === key ? "btn-primary flex-1" : "btn-outline flex-1"
              }
              onClick={() => setDirection(key)}
            >
              {key === "grant" ? "지급" : "회수"}
            </button>
          ))}
        </div>
        <Field
          label="포인트"
          hint={
            direction === "grant"
              ? "무료 포인트로 지급되며 1년 뒤 소멸합니다."
              : `현재 잔액 ${formatNumber(balance)}P 이내에서 회수합니다.`
          }
        >
          <input
            className="input w-full"
            inputMode="numeric"
            value={amount}
            onChange={(event) =>
              setAmount(event.target.value.replace(/[^\d]/g, ""))
            }
            placeholder="예: 100"
          />
        </Field>
        <Field
          label="사유"
          hint="고객의 포인트 이용 내역에 '관리자 조정: 사유'로 보입니다 (2~80자)."
        >
          <input
            className="input w-full"
            maxLength={80}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="예: 이벤트 보상"
          />
        </Field>
        {mutation.error && <ErrorBox error={mutation.error} />}
        <div className="flex justify-end gap-2">
          <button className="btn-outline" onClick={onClose}>
            취소
          </button>
          <button
            className={direction === "grant" ? "btn-primary" : "btn-danger"}
            disabled={!valid || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {formatNumber(value || 0)}P{" "}
            {direction === "grant" ? "지급" : "회수"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function StatusModal({
  userId,
  current,
  onClose,
}: {
  userId: number;
  current: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState(current);
  const mutation = useMutation({
    mutationFn: () => api.updateUserStatus(userId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", userId] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onClose();
    },
  });
  return (
    <Modal title="회원 상태 변경" onClose={onClose}>
      <div className="space-y-4">
        <Field
          label="상태"
          hint="정지하면 이 회원은 로그인과 API 이용이 막힙니다."
        >
          <Select
            value={status}
            onChange={setStatus}
            options={labelsOf(USER_STATUS)}
          />
        </Field>
        {mutation.error && <ErrorBox error={mutation.error} />}
        <div className="flex justify-end gap-2">
          <button className="btn-outline" onClick={onClose}>
            취소
          </button>
          <button
            className="btn-primary"
            disabled={status === current || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            변경
          </button>
        </div>
      </div>
    </Modal>
  );
}
