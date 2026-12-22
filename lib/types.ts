export interface Admin {
  id: number;
  username: string;
  name: string;
  role: "admin";
}

export interface Page<T> {
  items: T[];
  total: number;
}

export type UserStatus = "guest" | "active" | "inactive" | "suspended";

export interface UserRow {
  id: number;
  email: string | null;
  /** 탈퇴 직전 로그인 이메일. 탈퇴하면 email 은 자리표시 주소로 바뀐다 */
  withdrawalOriginalEmail?: string | null;
  phone: string | null;
  status: UserStatus;
  nickname: string | null;
  profileCount: number;
  balance: number;
  providers: string[];
  /** 앱을 쓴 KST 날짜 수 (회원 2026-11-19 · 게스트 2026-11-23부터 기록) */
  visitDays: number;
  /** 쓴 플랫폼 (ios · android · web · pwa): 접속 환경과 푸시 기기 기준 */
  platforms: string[];
  /** 푸시를 받는 기기 수 */
  pushDevices: number;
  /** 광고성 정보 수신 동의 */
  isAllowMarketing: boolean;
  lastActiveAt: string | null;
  createdAt: string;
}

export interface FortuneProfile {
  id: number;
  isPrimary: boolean;
  relationship: string;
  nickname: string;
  gender: string;
  calendarType: string;
  birthDateInput: string;
  isLeapMonth: boolean;
  birthTime: string | null;
  mbti: string;
  createdAt: string;
}

/** 탈퇴할 때 지우기 전에 남긴 활동·유형 요약 (닉네임·생일 원본·작성 글 제외). */
export interface WithdrawalSnapshot {
  version: 1;
  takenAt: string;
  /** 앱을 쓴 KST 날짜 수 */
  visitDays: number;
  socialProviders: string[];
  appDevices: NonNullable<UserDetail["appDevices"]>;
  balance: number;
  subscription: {
    store: string;
    status: string;
    priceKrw: number;
    autoRenew: boolean;
  } | null;
  profiles: {
    relationship: string;
    isPrimary: boolean;
    gender: string;
    /** 탈퇴 시점 만 나이 */
    age: number | null;
    mbti: string;
    mbtiIsEstimated: boolean;
    /** 일간 (예: 갑목) */
    dayStem: string | null;
    hasBirthTime: boolean;
    createdAt: string;
  }[];
  /** 탈퇴 시점의 이용 현황 */
  usage: UserDetail["usage"];
  entitlements: { contentKey: string; source: string; createdAt: string }[];
  readings: { contentKey: string; status: string; createdAt: string }[];
  counts: { compatibilityRecords: number; pets: number; childSets: number };
  firstDayScreens: FirstDayScreens["views"];
}

export interface UserDetail {
  appDevices?: {
    platform: "ios" | "android" | "web" | "pwa";
    modelName: string | null;
    osName: string | null;
    osVersion: string | null;
    appVersion: string | null;
    browser: string | null;
    reportedAt: string;
  }[];
  user: {
    id: number;
    email: string | null;
    phone: string | null;
    status: UserStatus;
    isAllowMarketing: boolean;
    lastLoginAt: string | null;
    lastActiveAt: string | null;
    signedUpAt: string | null;
    mergedIntoUserId: number | null;
    withdrawalReason: string | null;
    /** 탈퇴 직전 로그인 이메일. 탈퇴하면 email 은 자리표시 주소로 바뀐다 */
    withdrawalOriginalEmail?: string | null;
    /** 탈퇴 시점의 활동·유형 요약. 이 기능 이전 탈퇴자는 null */
    withdrawalSnapshot?: WithdrawalSnapshot | null;
    /** 웹 유입경로. 앱 설치 유입·기록 전 가입자는 null */
    acquisitionChannel?: CampaignChannel | null;
    createdAt: string;
    updatedAt: string;
  };
  profile: FortuneProfile | null;
  profiles: FortuneProfile[];
  profileCount: number;
  socialAccounts: {
    provider: string;
    email: string;
    lastUsedAt: string | null;
    createdAt: string;
  }[];
  balance: number;
  subscription: {
    id: number;
    store: string;
    status: string;
    priceKrw: number;
    currentPeriodEnd: string;
    autoRenew: boolean;
  } | null;
  usage: {
    dailyFortune: {
      drawnToday: boolean;
      lastDrawnDate: string | null;
      drawnDays: number;
      recentDays: number;
      recentDrawnDays: number;
    };
    consult: {
      used: boolean;
      /** 운알톡 대화 수 (개편 후). 개편 전 서버 응답에는 없다 */
      chatCount?: number;
      /** 대화에서 보낸 메시지 수 */
      chatMessageCount?: number;
      /** 대화를 시작한 화면별 대화 수. 운알톡에서 바로 시작했으면 direct */
      chatSources?: Record<string, number>;
      /** 포인트로 낸 메시지 수 · 쓴 포인트 (무료 · 구독 메시지는 빠짐) */
      paidMessageCount?: number;
      paidPoints?: number;
      /** 개편 전 1회성 상담: 무료 미리보기 · 결제한 상담 · 그 이어 묻기 */
      previewCount: number;
      answeredCount: number;
      followUpCount: number;
      /** 마지막으로 대화(상담)를 시작한 시각 */
      lastUsedAt: string | null;
    };
    freeContents?: {
      mbtiMatch: boolean;
      character: boolean;
      pastLife: boolean;
      /** 이 기능 전에 만든 서버 응답에는 없다 */
      celebrityMatch?: boolean;
      /** 이 기능 전에 만든 서버 응답에는 없다 */
      dayStem?: boolean;
      sinsal?: boolean;
      elements?: boolean;
      /** 이 기능 전에 만든 서버 응답에는 없다 */
      tarot?: { used: boolean; drawnToday: boolean };
      talisman: { used: boolean; drawnToday: boolean };
      /** 주간 · 월간 · 연간 운세를 본 기록 (2026-12-04부터, 그 전 서버 응답에는 없다) */
      weekly?: { used: boolean; drawnToday: boolean };
      monthly?: { used: boolean; drawnToday: boolean };
      yearly?: { used: boolean; drawnToday: boolean };
    };
  };
}

export interface PointTransaction {
  id: number;
  type: string;
  amount: number;
  balanceAfter: number;
  label: string;
  createdAt: string;
  idempotencyKey?: string;
  refType?: string | null;
  refId?: string | null;
}

export interface FirstDayScreens {
  /** 계정이 생긴 시각 (게스트면 게스트가 된 시각) */
  createdAt: string;
  /** 회원이 된 시각, 게스트면 null */
  signedUpAt: string | null;
  recording: boolean;
  /** 이 기기가 계정이 생기기 전(프로필 입력 전)에 연 화면·행동. 예전 서버 응답에는 없다 */
  visitorViews?: {
    path: string;
    action: string | null;
    platform: string | null;
    createdAt: string;
  }[];
  views: {
    path: string;
    /** 행동 이름, 화면을 연 것이면 null */
    action: string | null;
    guest: boolean;
    platform: string | null;
    createdAt: string;
  }[];
}

export interface Entitlement {
  id: number;
  contentKey: string;
  source: string;
  validUntil: string | null;
  transactionId: number | null;
  createdAt: string;
}

export interface Purchase {
  id: number;
  userId: number;
  userEmail?: string | null;
  store: string;
  productId: string;
  kind: string;
  status: string;
  orderId: string | null;
  storeTransactionId: string | null;
  amountKrw: number;
  points: number;
  bonusPoints: number;
  environment: string;
  failureReason: string | null;
  completedAt: string | null;
  refundedAt: string | null;
  createdAt: string;
}

export interface Subscription {
  id: number;
  userId: number;
  userEmail?: string | null;
  store: string;
  productId: string;
  status: string;
  priceKrw: number;
  periodCount: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  autoRenew: boolean;
  graceUntil: string | null;
  nextChargeAt: string | null;
  failedCharges: number;
  cardLabel: string | null;
  environment: string;
  cancelledAt: string | null;
  createdAt: string;
}

/** 구독 혜택 사용 한 건 (운알톡 대화 · 개편 전 상담 · 월별 상세운세 · 출석 2배). */
export interface SubscriptionBenefitUsage {
  id: number;
  periodCount: number;
  kind: "consult" | "chat" | "monthly" | "attendance";
  /** 개편 전 상담 id · 운알톡 대화 id · 콘텐츠 키 · 출석 날짜 */
  refId: string;
  createdAt: string;
}

export interface SubscriptionBenefits {
  periodCount: number;
  summary: {
    active: boolean;
    /** 개편 전 운알톡 상담 (결제 회차당 20회) */
    consultTotal: number;
    consultUsed: number;
    consultLeft: number;
    /** 이번 회차에 포인트 없이 메시지를 보낸 운알톡 대화 수. 개편 전 서버 응답에는 없다 */
    chatsUsed?: number;
    /** 구독자가 하루에 포인트 없이 보낼 수 있는 메시지 수 */
    chatMessagesPerDay?: number;
    monthlyContentKey: string;
    monthlyUsed?: boolean;
    attendanceMultiplier: number;
  };
  usage: SubscriptionBenefitUsage[];
}

export interface Inquiry {
  id: number;
  userId: number;
  category: string;
  title: string | null;
  content: string;
  attachmentUrls: string[] | null;
  contact: string | null;
  status: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  deletedAt: string | null;
  user: { id: number; email: string | null; status: UserStatus } | null;
}

export type CampaignChannel =
  | "instagram_profile"
  | "youtube_profile"
  | "instagram_ads"
  | "google_search"
  | "naver_search"
  | "other_search"
  | "google_ads"
  | "other_referral"
  | "direct_unknown";

export type CampaignVisitDay = {
  day: string;
  channel: CampaignChannel;
  visits: number;
};

export type CustomerAccessSummary = {
  activeCustomers: number;
  environments: {
    device: "pc" | "android" | "ios" | "unknown" | null;
    client: "app" | "web" | "pwa" | null;
    customers: number;
  }[];
};

export interface DashboardDay {
  day: string;
  members: number;
  guests: number;
  payments: number;
  amountKrw: number;
  refunds: number;
  refundedKrw: number;
  aiCalls: number;
  aiCostKrw: number;
  /** 그날 들어온 고객 (회원·게스트) */
  activeCustomers: number;
  /** 그중 그날 결제한 고객 — 결제율의 분자 */
  payingCustomers: number;
}

/**
 * 행동 지표 하루 — 유입 퍼널은 그날 처음 온 방문자, 첫날 행동은 그날 생긴 계정의 첫 24시간
 */
export interface BehaviorDay {
  day: string;
  /** 새 방문자 */
  visitors: number;
  /** 그중 프로필 입력 화면까지 온 방문자 */
  profileSetup: number;
  /** 프로필 입력 화면까지 온 방문자 중 계정이 생긴 방문자 */
  profileAccounts: number;
  /** 그날 생긴 계정 (회원·게스트) */
  accounts: number;
  /** 첫 24시간 안에 무료 풀이·오늘의 운세를 본 계정 */
  freeContent: number;
  /** 프리미엄·운알톡·충전 화면이나 잠금 해제 창을 연 계정 */
  paidInterest: number;
  /** 로그인 안내를 본 계정 */
  loginPrompted: number;
  /** 그중 24시간 안에 회원이 된 계정 */
  promptedSignedUp: number;
  /** 첫 24시간 안에 결제한 계정 */
  paid: number;
}

export interface DashboardBehavior {
  total: Omit<BehaviorDay, "day">;
  series: BehaviorDay[];
}

export interface Dashboard {
  from: string;
  to: string;
  total: Omit<DashboardDay, "day">;
  series: DashboardDay[];
  users: Record<UserStatus, number>;
  subscriptions: Record<string, number>;
  pendingInquiries: number;
}

export interface UserInsightsContent {
  key: string;
  label: string;
  /** 한 번이라도 이용한 회원 수 */
  users: number;
  /** 무료 컨텐츠의 항목별 수 */
  items?: { key: string; label: string; users: number }[];
}

export interface UserInsights {
  from: string;
  to: string;
  computedAt: string;
  /** 대상 전체 (회원 + 게스트) */
  members: number;
  guests: number;
  ages: { label: string; members: number }[];
  mbti?: { label: string; members: number }[];
  contents: UserInsightsContent[];
}

export type RetentionDay = 1 | 7 | 30;

export interface MemberRetention {
  cohorts: {
    day: string;
    members: number;
    returned: Record<RetentionDay, number | null>;
  }[];
  summary: { day: RetentionDay; eligible: number; returned: number }[];
}

export interface AiUsageRow {
  id: number;
  userId: number | null;
  userEmail?: string | null;
  feature: string;
  contentKey: string | null;
  refId: number | null;
  step: string | null;
  model: string | null;
  status: string;
  errorMessage: string | null;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  costUsd: string | null;
  costKrw: string | null;
  latencyMs: number;
  createdAt: string;
}

export interface AiUsageSummaryRow {
  day: string;
  feature: string;
  contentKey: string | null;
  model: string | null;
  calls: number;
  failedCalls: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  costKrw: number;
}

export interface AiUsageSummary {
  total: {
    calls: number;
    failedCalls: number;
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
    costUsd: number;
    costKrw: number;
  };
  rows: AiUsageSummaryRow[];
}

/** 무엇을 공유했는지 (카드 · 결과 링크 · 전체 풀이 링크 …) */
export type ShareKind =
  | "card"
  | "link"
  | "full_link"
  | "invite"
  | "profile_request"
  | "app";
/** 어떻게 공유했는지 (보냄 · 복사 · 저장) */
export type ShareAction = "send" | "copy" | "save" | "pdf";

/** 링크를 만든 수와, 그 링크가 지금까지 열린(궁합을 본) 횟수 */
export interface ShareLinkUse {
  links: number;
  uses: number;
}

export interface ShareSummary {
  total: { count: number; users: number };
  /** 공유가 있던 날만 (KST) */
  days: { date: string; count: number }[];
  methods: {
    kind: ShareKind;
    action: ShareAction;
    platform: string | null;
    count: number;
  }[];
  contents: {
    content: string;
    count: number;
    users: number;
    card: number;
    link: number;
    fullLink: number;
    send: number;
    copy: number;
    save: number;
  }[];
  links: { fullLink: ShareLinkUse; invite: ShareLinkUse };
  recent: {
    id: number;
    userId: number | null;
    userEmail: string | null;
    content: string;
    kind: ShareKind;
    action: ShareAction;
    platform: string | null;
    guest: boolean;
    createdAt: string;
  }[];
}

export interface PromoRow {
  screen: string;
  item: string;
  views: number;
  clicks: number;
  clickers: number;
  converted: number;
  clickRate: number;
  conversionRate: number;
}

/** 유료 콘텐츠를 다 본 뒤 남긴 별점 · 한 줄, 넘어감, 또는 띄웠지만 답 없음 (열람권마다 하나). */
export interface ContentFeedback {
  id: number;
  userId: number;
  entitlementId: number;
  contentKey: string;
  status: "shown" | "submitted" | "skipped";
  rating: number | null;
  comment: string | null;
  platform: string | null;
  createdAt: string;
  userEmail: string | null;
}

export interface ContentFeedbackCounts {
  /** 물어본 수 = 창을 띄운 수 (별점 남김 + 넘어감 + 답 없음) */
  asked: number;
  submitted: number;
  skipped: number;
  /** 창을 띄웠지만 답 없이 닫힘 (앱 종료 등) */
  unanswered: number;
  comments: number;
  averageRating: number | null;
  /** 별 1~5개를 준 수 (0번이 1개) */
  ratings: number[];
}

export interface ContentFeedbackSummary {
  total: ContentFeedbackCounts;
  /** content: 테마 · 길일은 키 그대로, 나머지는 종류 (saju, monthly, compat …) */
  rows: (ContentFeedbackCounts & { content: string })[];
}

export interface FortuneText {
  id: number;
  section: string;
  kind: string | null;
  category: string | null;
  band: string | null;
  polarity: string | null;
  text: string;
  sortOrder: number;
  isActive: boolean;
  updatedAt: string;
}

export interface Setting {
  id: number;
  key: string;
  value: string;
  description?: string | null;
  updatedAt: string;
}

export type PushCampaignTarget = "users" | "all" | "segment";
export type PushPlatform = "ios" | "android";
export type MarketingFilter = "agreed" | "declined";

/** 조건 발송의 고객 조건 (고객 목록 필터의 일부) */
export interface PushSegment {
  status?: string;
  search?: string;
  minVisitDays?: number;
  maxVisitDays?: number;
  payment?: string;
}
export type PushCampaignKind = "ad" | "info";
export type PushCampaignStatus = "sending" | "done" | "failed";

export interface PushAudience {
  users: number;
  devices: number;
}

export interface PushCampaign {
  id: number;
  adminId: number;
  adminName: string;
  target: PushCampaignTarget;
  kind: PushCampaignKind;
  userIds: number[] | null;
  /** target=segment 일 때 고객 조건 */
  segment?: PushSegment | null;
  /** 보낸 기기 플랫폼. null이면 모든 기기 */
  platform?: PushPlatform | null;
  /** 수신 동의 조건. 광고는 항상 agreed */
  marketing?: MarketingFilter | null;
  title: string | null;
  body: string;
  url: string | null;
  status: PushCampaignStatus;
  users: number;
  devices: number;
  sent: number;
  failed: number;
  removed: number;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

/** 운알톡 대화 한 건 (원문 제외). source: 시작한 화면, direct는 운알톡에서 바로 */
export interface ConsultRow {
  id: number;
  userId: number;
  userEmail: string | null;
  status: "chat" | "answered" | "preview";
  topic: string;
  topicLabel: string;
  risk: "none" | "concern" | "crisis" | string;
  profileNickname: string | null;
  source: string;
  sourceTitle: string | null;
  messageCount: number;
  createdAt: string;
  /** 사용자가 지웠거나 탈퇴로 숨겨진 시각. 아직 보이는 대화면 null */
  deletedAt: string | null;
  /** 첫 메시지 앞부분 (목록만) */
  excerpt?: string | null;
}

export interface ConsultDetail extends ConsultRow {
  messages: {
    question: string;
    reply: string;
    createdAt: string | null;
    /** 이 메시지에 쓴 포인트 (운알톡만) */
    charged: number | null;
    /** 답변 아래 붙은 콘텐츠 카드 (운알톡만) */
    suggest: { key: string; label: string } | null;
  }[];
}

export interface ConsultTopicCounts {
  conversations: number;
  messages: number;
  concern: number;
  crisis: number;
  /** 그중 지운 대화 (사용자 삭제 · 탈퇴) */
  deleted: number;
}

export interface ConsultSummary {
  total: ConsultTopicCounts;
  topics: (ConsultTopicCounts & {
    topic: string;
    label: string;
    users: number;
  })[];
  sources: Record<string, number>;
  statuses: Record<string, number>;
  topicLabels: [string, string][];
}

/** 계정이 생기기 전 방문자의 유입 퍼널 (GET /admin/visitors/funnel) */
export interface VisitorFunnelCounts {
  /** 새 방문자 (기기의 익명 id 수, 예전 계정으로 로그인한 기기 제외) */
  visitors: number;
  /** 프로필 입력 화면을 연 방문자 */
  profileSetup: number;
  /** 로그인 화면을 연 방문자 */
  login: number;
  /** 계정이 생긴 방문자 (프로필 입력 완료 또는 가입) */
  accounts: number;
  /** 예전 계정으로 로그인한 기기 */
  returning: number;
}

export interface VisitorFunnel {
  /** 계정으로 이어지지 않은 기록을 지우기까지의 일수 */
  retentionDays: number;
  total: VisitorFunnelCounts;
  days: (VisitorFunnelCounts & { date: string })[];
  entries: { path: string; visitors: number; accounts: number }[];
  exits: { path: string; action: string | null; visitors: number }[];
}
