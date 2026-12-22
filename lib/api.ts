import { getToken, setToken } from "./session";
import type {
  ChangeArea,
  ChangeNote,
  ChangeNoteInput,
  ChangelogPage,
} from "./changelog";
import type { Briefing, BriefingPage } from "./briefing";
import type { Celebrity, CelebrityInput } from "./celebrity";
import type {
  Admin,
  AiUsageRow,
  AiUsageSummary,
  CampaignVisitDay,
  ConsultDetail,
  ConsultRow,
  ConsultSummary,
  ContentFeedback,
  ContentFeedbackSummary,
  CustomerAccessSummary,
  Dashboard,
  DashboardBehavior,
  UserInsights,
  Entitlement,
  FirstDayScreens,
  FortuneText,
  Inquiry,
  MemberRetention,
  Page,
  PointTransaction,
  PromoRow,
  ShareSummary,
  Purchase,
  PushAudience,
  VisitorFunnel,
  PushCampaign,
  PushCampaignKind,
  PushCampaignTarget,
  PushPlatform,
  PushSegment,
  MarketingFilter,
  Setting,
  Subscription,
  SubscriptionBenefits,
  UserDetail,
  UserRow,
} from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;
/** 목록 정렬 (없으면 서버 기본 최신순). */
type SortQuery = { sort?: string; order?: "asc" | "desc" };

/** 푸시 받는 사람: 대상 · 종류 · (고른 고객 | 고객 조건) · 플랫폼 · 수신 동의(안내만) */
export type PushAudienceBody = {
  target: PushCampaignTarget;
  kind: PushCampaignKind;
  userIds?: number[];
  segment?: PushSegment;
  platform?: PushPlatform;
  marketing?: MarketingFilter;
};

async function request<T>(
  path: string,
  options: { method?: string; query?: Query; body?: unknown } = {},
): Promise<T> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const token = getToken();
  const response = await fetch(
    `/api${path}${params.size ? `?${params}` : ""}`,
    {
      method: options.method ?? "GET",
      headers: {
        ...(options.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    },
  );
  const json = (await response.json().catch(() => null)) as {
    data?: T;
    code?: string;
    message?: string | string[];
  } | null;
  if (!response.ok) {
    if (response.status === 401 && token && path !== "/admin/auth/login") {
      setToken(null);
    }
    const message = Array.isArray(json?.message)
      ? json.message.join(", ")
      : json?.message;
    throw new ApiError(
      message && message !== json?.code ? message : messageOf(response.status),
      response.status,
      json?.code,
    );
  }
  return json?.data as T;
}

function messageOf(status: number): string {
  if (status === 400) return "요청 값이 올바르지 않습니다.";
  if (status === 401) return "아이디 또는 비밀번호를 확인해 주세요.";
  if (status === 403) return "권한이 없습니다.";
  if (status === 404) return "데이터를 찾을 수 없습니다.";
  return "서버 오류가 발생했습니다.";
}

export function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "알 수 없는 오류가 발생했습니다.";
}

export const api = {
  login: (body: { username: string; password: string }) =>
    request<{ accessToken: string; admin: Admin }>("/admin/auth/login", {
      method: "POST",
      body,
    }),
  me: () => request<Admin>("/admin/auth/me"),

  dashboard: (query: { from?: string; to?: string; includeTest?: boolean }) =>
    request<Dashboard>("/admin/dashboard/summary", { query }),
  dashboardBehavior: (query: {
    from?: string;
    to?: string;
    includeTest?: boolean;
  }) => request<DashboardBehavior>("/admin/dashboard/behavior", { query }),
  campaignVisits: (query: { from?: string; to?: string }) =>
    request<CampaignVisitDay[]>("/admin/dashboard/campaign-visits", { query }),
  accessCustomers: (query: { from?: string; to?: string }) =>
    request<CustomerAccessSummary>("/admin/dashboard/access-customers", {
      query,
    }),
  memberRetention: (query: { from?: string; to?: string }) =>
    request<MemberRetention>("/admin/dashboard/retention", { query }),

  userInsights: (query: { from?: string; to?: string; status?: string }) =>
    request<UserInsights>("/admin/user-insights", { query }),
  users: (
    query: {
      page: number;
      limit: number;
      status?: string;
      search?: string;
      minVisitDays?: number;
      maxVisitDays?: number;
      payment?: string;
      app?: string;
      marketing?: string;
      push?: string;
    } & SortQuery,
  ) => request<Page<UserRow>>("/admin/users", { query }),
  user: (id: number) => request<UserDetail>(`/admin/users/${id}`),
  updateUserStatus: (id: number, status: string) =>
    request<boolean>(`/admin/users/${id}/status`, {
      method: "PATCH",
      body: { status },
    }),
  userPoints: (id: number, query: { limit: number; beforeId?: number }) =>
    request<{ items: PointTransaction[]; hasMore: boolean }>(
      `/admin/users/${id}/points`,
      {
        query,
      },
    ),
  adjustPoints: (id: number, body: { amount: number; reason: string }) =>
    request<PointTransaction>(`/admin/users/${id}/points`, {
      method: "POST",
      body,
    }),
  userFirstDayScreens: (id: number) =>
    request<FirstDayScreens>(`/admin/users/${id}/first-day-screens`),
  userEntitlements: (id: number) =>
    request<{ items: Entitlement[] }>(`/admin/users/${id}/entitlements`),

  purchases: (query: Query) =>
    request<Page<Purchase>>("/admin/purchases", { query }),
  subscriptions: (query: Query) =>
    request<Page<Subscription>>("/admin/subscriptions", { query }),
  subscriptionBenefits: (id: number) =>
    request<SubscriptionBenefits>(`/admin/subscriptions/${id}/benefits`),
  /** 이번 회차 결제를 토스에서 취소하고 구독을 바로 끝냅니다. */
  refundSubscription: (id: number, body: { reason: string }) =>
    request<{
      subscriptionId: number;
      status: string;
      purchaseId: number;
      refundedKrw: number;
      refundedAt: string;
    }>(`/admin/subscriptions/${id}/refund`, { method: "POST", body }),

  inquiries: (query: { page: number; limit: number } & SortQuery) =>
    request<Page<Inquiry>>("/admin/inquiries", { query }),
  inquiry: (id: number) => request<Inquiry>(`/admin/inquiries/${id}`),

  contentFeedback: (query: Query) =>
    request<Page<ContentFeedback>>("/admin/content-feedback", { query }),
  contentFeedbackSummary: (query: { from?: string; to?: string }) =>
    request<ContentFeedbackSummary>("/admin/content-feedback/summary", {
      query,
    }),

  consults: (query: Query) =>
    request<Page<ConsultRow>>("/admin/consults", { query }),
  consultSummary: (query: Query) =>
    request<ConsultSummary>("/admin/consults/summary", { query }),
  /** 원문을 복호화해 받습니다. 열 때마다 서버에 열람 기록이 남습니다. */
  consult: (id: number) => request<ConsultDetail>(`/admin/consults/${id}`),

  aiUsage: (query: Query) =>
    request<Page<AiUsageRow>>("/admin/ai-usage", { query }),
  aiUsageSummary: (query: Query) =>
    request<AiUsageSummary>("/admin/ai-usage/summary", { query }),

  visitorFunnel: (query: Query) =>
    request<VisitorFunnel>("/admin/visitors/funnel", { query }),

  promoSummary: (query: Query) =>
    request<{ rows: PromoRow[] }>("/admin/promo-events/summary", { query }),

  shareSummary: (query: Query) =>
    request<ShareSummary>("/admin/share-events/summary", { query }),

  textSections: () =>
    request<Record<string, string[]>>("/admin/fortune-texts/sections"),
  texts: (query: Query) =>
    request<{ list: FortuneText[]; total: number }>("/admin/fortune-texts", {
      query,
    }),
  createText: (
    body: Partial<FortuneText> & { section: string; text: string },
  ) => request<FortuneText>("/admin/fortune-texts", { method: "POST", body }),
  updateText: (id: number, body: { text?: string; isActive?: boolean }) =>
    request<FortuneText>(`/admin/fortune-texts/${id}`, {
      method: "PATCH",
      body,
    }),

  pushAudience: (body: PushAudienceBody) =>
    request<PushAudience>("/admin/push/audience", { method: "POST", body }),
  pushCampaigns: (query: { page: number; limit: number } & SortQuery) =>
    request<Page<PushCampaign>>("/admin/push/campaigns", { query }),
  pushCampaign: (id: number) =>
    request<PushCampaign>(`/admin/push/campaigns/${id}`),
  sendPush: (
    body: PushAudienceBody & {
      title?: string;
      body: string;
      url?: string;
    },
  ) => request<PushCampaign>("/admin/push/campaigns", { method: "POST", body }),

  celebrities: () => request<Celebrity[]>("/admin/celebrities"),
  createCelebrity: (body: CelebrityInput) =>
    request<Celebrity>("/admin/celebrities", { method: "POST", body }),
  updateCelebrity: (id: number, body: CelebrityInput) =>
    request<Celebrity>(`/admin/celebrities/${id}`, { method: "PATCH", body }),
  setCelebrityVisible: (id: number, visible: boolean) =>
    request<Celebrity>(`/admin/celebrities/${id}/visible`, {
      method: "PATCH",
      body: { visible },
    }),
  deleteCelebrity: (id: number) =>
    request<{ id: number }>(`/admin/celebrities/${id}`, { method: "DELETE" }),

  briefings: (query: { page?: number; limit?: number }) =>
    request<BriefingPage>("/admin/briefings", { query }),
  latestBriefing: () => request<Briefing | null>("/admin/briefings/latest"),
  briefing: (date: string) => request<Briefing>(`/admin/briefings/${date}`),
  regenerateBriefing: (date: string) =>
    request<Briefing>(`/admin/briefings/${date}/generate`, { method: "POST" }),

  changelog: (query: { page?: number; limit?: number; area?: ChangeArea }) =>
    request<ChangelogPage>("/admin/changelog", { query }),
  createChangelog: (body: ChangeNoteInput) =>
    request<ChangeNote>("/admin/changelog", { method: "POST", body }),
  updateChangelog: (id: number, body: ChangeNoteInput) =>
    request<ChangeNote>(`/admin/changelog/${id}`, { method: "PATCH", body }),
  deleteChangelog: (id: number) =>
    request<{ id: number }>(`/admin/changelog/${id}`, { method: "DELETE" }),

  settings: () => request<{ settings: Setting[] }>("/admin/settings"),
  createSetting: (body: { key: string; value: string; description?: string }) =>
    request<Setting>("/admin/settings", { method: "POST", body }),
  updateSetting: (key: string, body: { value: string; description?: string }) =>
    request<Setting>(`/admin/settings/${encodeURIComponent(key)}`, {
      method: "PATCH",
      body,
    }),
};
