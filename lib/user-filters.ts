import type { Tone } from "@/lib/format";
import type { PushPlatform, PushSegment } from "@/lib/types";

// 고객 목록 필터. 고객 목록 · 푸시 고객 고르기 · 조건 발송이 같이 쓴다.

// 방문 일수 필터: [라벨, 이상, 이하]
export const VISIT_FILTERS: Record<string, [string, number?, number?]> = {
  once: ["방문 1일", 1, 1],
  "2plus": ["방문 2일+", 2],
  "7plus": ["방문 7일+", 7],
};

// 실제 결제(완료·환불) 기준, 테스트 결제 제외
export const PAYMENT_FILTERS: Record<string, string> = {
  paid: "결제 고객",
  unpaid: "미결제 고객",
};

export const MARKETING_FILTERS: Record<string, string> = {
  agreed: "광고 수신 동의",
  declined: "광고 수신 미동의",
};

export const PLATFORM_BADGE: Record<string, [string, Tone]> = {
  ios: ["iOS", "navy"],
  android: ["AOS", "green"],
  web: ["웹", "gray"],
  pwa: ["PWA", "gray"],
};

export const PUSH_PLATFORM: Record<PushPlatform, string> = {
  ios: "iOS",
  android: "Android",
};

/** URL 쿼리에 두는 고객 필터 값. 빈 문자열은 조건 없음. */
export interface UserFilterValues {
  status: string;
  search: string;
  visits: string;
  payment: string;
  app: string;
  marketing: string;
  push: string;
}

export const EMPTY_USER_FILTERS: UserFilterValues = {
  status: "",
  search: "",
  visits: "",
  payment: "",
  app: "",
  marketing: "",
  push: "",
};

/** GET /admin/users 쿼리. */
export function userListQuery(values: UserFilterValues) {
  const [, minVisitDays, maxVisitDays] = VISIT_FILTERS[values.visits] ?? [];
  return {
    status: values.status || undefined,
    search: values.search || undefined,
    minVisitDays,
    maxVisitDays,
    payment: values.payment || undefined,
    app: values.app || undefined,
    marketing: values.marketing || undefined,
    push: values.push || undefined,
  };
}

/** 조건 발송에 쓰는 고객 조건 (상태·검색어·방문 일수·결제). 하나도 없으면 null. */
export function segmentOf(values: UserFilterValues): PushSegment | null {
  const { status, search, minVisitDays, maxVisitDays, payment } =
    userListQuery(values);
  const segment: PushSegment = {
    ...(status && { status }),
    ...(search?.trim() && { search: search.trim() }),
    ...(minVisitDays && { minVisitDays }),
    ...(maxVisitDays && { maxVisitDays }),
    ...(payment && { payment }),
  };
  return Object.keys(segment).length ? segment : null;
}

/** 조건 발송의 고객 조건을 사람이 읽는 말로. */
export function describeSegment(
  segment: PushSegment | null | undefined,
  statusLabel: (status: string) => string,
): string {
  if (!segment) return "-";
  const parts: string[] = [];
  if (segment.status) parts.push(statusLabel(segment.status));
  const visit = Object.values(VISIT_FILTERS).find(
    ([, min, max]) => min === segment.minVisitDays && max === segment.maxVisitDays,
  );
  if (visit) parts.push(visit[0]);
  else if (segment.minVisitDays || segment.maxVisitDays)
    parts.push(
      `방문 ${segment.minVisitDays ?? ""}~${segment.maxVisitDays ?? ""}일`,
    );
  if (segment.payment)
    parts.push(PAYMENT_FILTERS[segment.payment] ?? segment.payment);
  if (segment.search) parts.push(`검색 "${segment.search}"`);
  return parts.join(" · ") || "-";
}
