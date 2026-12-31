const dateTime = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateOnly = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatDateTime(value: string | null | undefined): string {
  return value ? dateTime.format(new Date(value)) : "-";
}

export function formatDate(value: string | null | undefined): string {
  return value ? dateOnly.format(new Date(value)) : "-";
}

export function formatNumber(
  value: number | string | null | undefined,
): string {
  return value === null || value === undefined
    ? "-"
    : Number(value).toLocaleString("ko-KR");
}

export function formatWon(value: number | string | null | undefined): string {
  return value === null || value === undefined
    ? "-"
    : `${Math.round(Number(value)).toLocaleString("ko-KR")}원`;
}

export function formatPercent(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

/** YYYY-MM-DD in KST, `daysAgo` days before today. */
export function kstDate(daysAgo = 0): string {
  return new Date(Date.now() + 9 * 3600_000 - daysAgo * 86400_000)
    .toISOString()
    .slice(0, 10);
}

export type Tone = "gray" | "blue" | "green" | "amber" | "red" | "navy";

export const PUSH_KIND: Record<string, [string, Tone]> = {
  info: ["안내", "blue"],
  ad: ["광고", "amber"],
};

export const PUSH_TARGET: Record<string, string> = {
  users: "선택한 고객",
  segment: "고객 조건",
  all: "전체",
};

export const PUSH_STATUS: Record<string, [string, Tone]> = {
  sending: ["보내는 중", "amber"],
  done: ["완료", "green"],
  failed: ["실패", "red"],
};

export const USER_STATUS: Record<string, [string, Tone]> = {
  guest: ["게스트", "gray"],
  active: ["회원", "green"],
  inactive: ["탈퇴·병합", "amber"],
  suspended: ["정지", "red"],
};

export const PURCHASE_STATUS: Record<string, [string, Tone]> = {
  pending: ["결제 대기", "gray"],
  completed: ["완료", "green"],
  refunded: ["환불", "amber"],
  cancelled: ["취소", "gray"],
  failed: ["실패", "red"],
};

export const SUBSCRIPTION_STATUS: Record<string, [string, Tone]> = {
  active: ["이용 중", "green"],
  grace: ["결제 재시도", "amber"],
  cancelled: ["해지 예약", "gray"],
  expired: ["만료", "red"],
};

export const INQUIRY_CATEGORY: Record<string, string> = {
  account: "계정",
  payment: "결제",
  content: "콘텐츠",
  bug: "오류",
  suggestion: "제안",
  etc: "기타",
};

/** 오늘의 운세 분야. 앱 `categoryTheme` 라벨과 같음. */
export const FORTUNE_CATEGORY: Record<string, string> = {
  love: "연애운",
  money: "재물운",
  work: "직장·사업운",
  relationship: "인간관계운",
};

export const STORE: Record<string, string> = {
  toss: "토스(웹)",
  apple: "App Store",
  google: "Google Play",
};

export const PROVIDER: Record<string, string> = {
  kakao: "카카오",
  naver: "네이버",
  google: "구글",
  apple: "애플",
};

export const POINT_TYPE: Record<string, string> = {
  charge: "충전",
  grant: "무료 지급",
  use: "사용",
  expire: "소멸",
  refund: "환불",
  revoke: "회수(스토어 환불)",
  adjust: "관리자 조정",
};

export const ENTITLEMENT_SOURCE: Record<string, string> = {
  points: "포인트",
  bundle: "묶음",
  subscription: "구독",
  admin: "관리자",
};

export const AI_FEATURE: Record<string, string> = {
  premium_reading: "유료 풀이",
  consult: "운알톡 상담",
  daily_fortune: "오늘의 운세",
};

const CONTENT_TITLE: Record<string, string> = {
  saju: "상세 사주 해석",
  life: "평생운 · 10년 대운",
  spouse: "미래 배우자 리포트",
  gwiin: "귀인운",
  manual: "내 설명서",
  "bundle:life": "인생 패키지",
  consult: "운알톡",
  "day-stem": "MBTI × 일간",
  day_stem: "MBTI × 일간",
  sinsal: "내 신살 보기",
  elements: "내 오행 보기",
  star_match: "연예인 궁합",
  star_detail: "연예인 궁합 · 다른 연예인",
};

const THEME_TITLE: Record<string, string> = {
  love: "연애·결혼 운세",
  money: "재물 운세",
  career: "직업·적성 운세",
};

const LUCKY_TITLE: Record<string, string> = {
  move: "이사",
  contract: "계약",
  confess: "고백",
  interview: "면접",
  travel: "여행",
  start: "새 출발",
};

const CONSULT_TOPIC: Record<string, string> = {
  love: "연애·썸",
  crush: "짝사랑",
  marriage: "결혼",
  reunion: "재회·이별",
  work: "직장·이직",
  job: "취업·면접",
  business: "사업·창업",
  money: "돈·재테크",
  people: "인간관계",
  friend: "친구",
  family: "가족",
  children: "자녀·육아",
  study: "진로·시험",
  decision: "선택·결정",
  self: "나 자신",
};

/** 앱에 보이는 콘텐츠 이름. 키를 모르면 키를 그대로 둔다. */
export function contentTitle(
  feature: string,
  contentKey: string | null | undefined,
): string {
  if (!contentKey || contentKey === "-") return "-";
  if (feature === "consult") return CONSULT_TOPIC[contentKey] ?? contentKey;
  if (feature === "daily_fortune") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(contentKey);
    if (match) {
      return `${match[1]}년 ${Number(match[2])}월 ${Number(match[3])}일 운세`;
    }
  }
  const fixed = CONTENT_TITLE[contentKey];
  if (fixed) return fixed;
  const [kind, arg, extra] = contentKey.split(":");
  if (extra !== undefined) return contentKey;
  if (!arg) {
    if (kind === "lucky") return "길일 찾기";
    if (kind === "crush") return "그 사람의 속마음";
    if (kind === "reunion") return "재회운";
    if (kind === "compat") return "심층 궁합";
    if (kind === "pet") return "반려동물 궁합";
    if (kind === "child") return "우리 아이 사주";
    if (kind === "newyear") return "신년운세";
    if (kind === "monthly") return "월별 상세운세";
    return contentKey;
  }
  if (kind === "theme") return THEME_TITLE[arg] ?? contentKey;
  if (kind === "lucky") {
    return LUCKY_TITLE[arg] ? `${LUCKY_TITLE[arg]} 길일 TOP 5` : "길일 찾기";
  }
  if (kind === "newyear" && /^\d{4}$/.test(arg)) return `${arg}년 신년운세`;
  const monthly = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(arg);
  if (kind === "monthly" && monthly) {
    return `${monthly[1]}년 ${Number(monthly[2])}월 상세운세`;
  }
  if (kind === "compat") return "심층 궁합";
  if (kind === "crush") return "그 사람의 속마음";
  if (kind === "reunion") return "재회운";
  if (kind === "pet") return "반려동물 궁합";
  if (kind === "child") return "우리 아이 사주";
  return contentKey;
}

/** 공유한 것 (saju-app services/share/trackShare.ts 의 ShareKind). */
export const SHARE_KIND: Record<string, [string, Tone]> = {
  card: ["카드 이미지", "blue"],
  link: ["결과 링크", "green"],
  full_link: ["전체 풀이 링크", "navy"],
  invite: ["궁합 초대 링크", "amber"],
  profile_request: ["생년월일 요청 링크", "gray"],
  app: ["앱 소개 링크", "gray"],
};

/** 공유한 방법 (saju-app services/share/trackShare.ts 의 ShareAction). */
export const SHARE_ACTION: Record<string, string> = {
  send: "공유하기",
  copy: "링크 복사",
  save: "이미지 저장",
  pdf: "PDF 저장",
};

/** 공유한 콘텐츠 (saju-app shareContentOf). */
const SHARE_CONTENT: Record<string, string> = {
  today: "오늘의 운세",
  mbti: "찰떡 MBTI",
  character: "사주 캐릭터",
  star: "연예인 궁합",
  talisman: "오늘의 부적",
  "talisman-gift": "선물 부적",
  compat: "궁합",
  crush: "그 사람의 속마음",
  reunion: "재회운",
  pastlife: "전생 테스트",
  daystem: "MBTI × 일간",
  sinsal: "내 신살 보기",
  elements: "내 오행 보기",
  tarot: "오늘의 타로",
  pet: "반려동물 궁합",
  child: "우리 아이 사주",
  spouse: "미래 배우자 리포트",
  gwiin: "귀인운",
  manual: "내 설명서",
  life: "평생운 · 10년 대운",
  saju: "상세 사주 해석",
  love: "연애·결혼 운세",
  money: "재물 운세",
  career: "직업·적성 운세",
  newyear: "신년운세",
  monthly: "월별 상세운세",
  lucky: "길일 찾기",
  invite: "궁합 초대",
  "profile-request": "생년월일 요청",
  app: "앱 소개",
};

/** 공유한 콘텐츠 이름. 모르는 콘텐츠는 그대로 둔다. */
export function shareContentTitle(content: string): string {
  return SHARE_CONTENT[content] ?? content;
}

const SCREEN_TITLE: Record<string, string> = {
  "/": "홈",
  "/talks": "대화 기록",
  "/content": "리포트",
  "/my": "마이",
  "/today": "오늘의 운세",
  "/fortune": "운세",
  "/compatibility": "궁합",
  "/combined": "종합 풀이",
  "/consult": "운알톡",
  "/consult/history": "운알톡 대화 기록",
  "/wallet": "포인트 지갑",
  "/charge": "포인트 충전",
  "/subscribe": "구독하기",
  "/subscription": "구독 관리",
  "/subscription/payments": "구독 결제 내역",
  "/premium/saju": "상세 사주 해석",
  "/premium/life": "평생운 · 10년 대운",
  "/premium/new-year": "신년운세",
  "/premium/monthly": "월별 상세운세",
  "/premium/lucky": "길일 찾기",
  "/premium/owned": "보유 리포트",
  "/mbti-match": "찰떡 MBTI",
  "/character": "사주 캐릭터",
  "/talisman": "오늘의 부적",
  "/spouse": "미래 배우자 리포트",
  "/gwiin": "귀인운",
  "/manual": "내 설명서",
  "/past-life": "전생 테스트",
  "/day-stem": "MBTI × 일간",
  "/sinsal": "내 신살 보기",
  "/elements": "내 오행 보기",
  "/analysis/tarot": "오늘의 타로",
  "/pet": "반려동물 궁합",
  "/child": "우리 아이 사주",
  "/profile-edit": "프로필 수정",
  "/profile-setup": "프로필 입력",
  "/profiles/new": "프로필 추가",
  "/withdraw": "회원 탈퇴",
  "/share": "공유",
  "/inquiry": "1:1 문의",
  "/onboarding": "온보딩",
  "/login": "로그인",
  "/login/email": "이메일 로그인",
  "/signup": "회원가입",
  "/signup-terms": "약관 동의",
};

/** 앱이 남기는 행동 (saju-app trackAction). */
const ACTION_TITLE: Record<string, string> = {
  consult_ask_login_required: "운알톡 질문 → 로그인 필요",
  consult_ask: "운알톡 질문 보냄",
  content_popup_ask: "리포트에서 운알톡 질문",
  content_popup_ask_login_required: "리포트 질문 → 로그인 필요",
  // 무료 콘텐츠 결과 아래 운알톡 질문 칩 (saju-app ContentHooks, `${화면}_chip_ask`)
  day_stem_chip_ask: "일간 결과에서 운알톡 질문",
  day_stem_chip_ask_login_required: "일간 결과 질문 → 로그인 필요",
  sinsal_chip_ask: "신살 결과에서 운알톡 질문",
  sinsal_chip_ask_login_required: "신살 결과 질문 → 로그인 필요",
  elements_chip_ask: "오행 결과에서 운알톡 질문",
  elements_chip_ask_login_required: "오행 결과 질문 → 로그인 필요",
  tarot_love_chip_ask: "연애 타로 결과에서 운알톡 질문",
  tarot_love_chip_ask_login_required: "연애 타로 질문 → 로그인 필요",
  inline_chat_start: "오늘의 운세에서 운알톡 대화 시작",
  inline_chat_reply: "오늘의 운세에서 운알톡 이어 말함",
  chat_login_required: "운알톡 대화 → 로그인 필요",
  chat_source_open: "운알톡 → 대화를 시작한 화면 열기",
  chat_cost_subscribe: "운알톡 메시지 비용 안내 → 구독하기",
  fortune_signup_shown: "가입 안내 창 뜸",
  // 홈 신년 할인 창 (saju-app HomeSaleDialog)
  home_sale_shown: "홈 할인 창 뜸",
  home_sale_close: "홈 할인 창 → 닫기",
  home_sale_hide: "홈 할인 창 → 오늘 하루 보지 않기",
  unlock_charge_first_pack: "결제 창 → 첫 충전 1+1 상품 고름",
  unlock_charge_small_pack: "결제 창 → 1+1 대신 작은 상품 고름",
  unlock_charge_pack: "결제 창 → 충전 상품 고름",
  unlock_sheet_open: "결제 창 열림",
  unlock_sheet_confirm: "결제 창 → 보유 알로 열기",
  unlock_sheet_wallet: "결제 창 → 다른 충전 상품 보기",
  // 미래 배우자 결제 전 화면 A/B (saju-app services/experiments.ts)
  spouse_preview_a: "미래 배우자 잠긴 화면 (A: 열기 버튼 위 · 미리보기 아래)",
  spouse_preview_b: "미래 배우자 잠긴 화면 (B: 12-04 이전 화면)",
  free_content_draw_completed: "뽑기 완료",
  consult_ask_resumed: "로그인 후 질문 이어서 보냄",
  fortune_ask: "오늘의 운세에서 운알톡 질문",
  fortune_ask_login_required: "오늘의 운세 질문 → 로그인 필요",
  fortune_drawn: "오늘의 운세 뽑음",
  fortune_signup_later: "가입 안내 창 → 나중에",
  fortune_signup_promo: "가입 안내 창 → 콘텐츠 배너",
  fortune_signup_click_kakao: "가입 안내 창 → 카카오",
  fortune_signup_click_naver: "가입 안내 창 → 네이버",
  fortune_signup_click_apple: "가입 안내 창 → Apple",
  fortune_signup_click_google: "가입 안내 창 → Google",
  login_required_unlock: "콘텐츠 열기 → 로그인 필요",
  login_required_charge: "알 충전 → 로그인 필요",
  login_required_attend: "출석 체크 → 로그인 필요",
  login_click_kakao: "로그인 화면 → 카카오",
  login_click_naver: "로그인 화면 → 네이버",
  login_click_apple: "로그인 화면 → Apple",
  login_click_google: "로그인 화면 → Google",
  login_click_email: "로그인 화면 → 이메일",
  login_closed: "로그인 화면 닫음",
  // 게스트가 막힌 순간 로그인 화면 대신 뜨는 가입 시트 (saju-app LoginPromptSheet)
  login_prompt_shown_consult: "가입 시트 뜸 (운알톡 질문)",
  login_prompt_shown_unlock: "가입 시트 뜸 (콘텐츠 열기)",
  login_prompt_shown_charge: "가입 시트 뜸 (알 충전)",
  login_prompt_shown_attend: "가입 시트 뜸 (출석 체크)",
  login_prompt_shown_default: "가입 시트 뜸",
  login_prompt_later: "가입 시트 → 나중에",
  login_prompt_click_kakao: "가입 시트 → 카카오",
  login_prompt_click_naver: "가입 시트 → 네이버",
  login_prompt_click_apple: "가입 시트 → Apple",
  login_prompt_click_google: "가입 시트 → Google",
  login_prompt_click_email: "가입 시트 → 이메일",
};

/** 운알톡 답 아래 추천 카드 (saju-app consult/ChatTalk suggestRecOf의 track). */
const CHAT_SUGGEST_TITLE: Record<string, string> = {
  "theme-love": "연애·결혼 운세",
  "theme-money": "재물 운세",
  "theme-career": "직업·적성 운세",
  crush: "그 사람의 속마음",
  reunion: "재회운",
  spouse: "미래 배우자 리포트",
  gwiin: "귀인운",
  manual: "내 설명서",
  lucky: "길일 찾기",
  life: "평생운 · 10년 대운",
  child: "우리 아이 사주",
  compat: "궁합",
  saju: "상세 사주 해석",
  newyear: "신년운세",
  monthly: "월별 상세운세",
  pet: "반려동물 궁합",
  "day-stem": "MBTI × 일간 (무료)",
  sinsal: "내 신살 보기 (무료)",
  elements: "내 오행 보기 (무료)",
  "mbti-match": "찰떡 MBTI (무료)",
  character: "사주 캐릭터 (무료)",
  "past-life": "전생 테스트 (무료)",
  tarot: "오늘의 타로 (무료)",
  talisman: "오늘의 부적 (무료)",
  star: "연예인 궁합 (무료)",
  today: "오늘의 운세 (무료)",
  "fortune-weekly": "주간 운세 (무료)",
  "fortune-monthly": "월간 운세 (무료)",
  "fortune-yearly": "연간 운세 (무료)",
};

/** 행동 이름. 모르는 행동은 그대로 둔다. */
export function actionTitle(action: string): string {
  const fixed = ACTION_TITLE[action];
  if (fixed) return fixed;
  if (action.startsWith("chat_suggest_")) {
    const key = action.slice("chat_suggest_".length);
    return `운알톡 추천 → ${CHAT_SUGGEST_TITLE[key] ?? key}`;
  }
  return action;
}

/** 앱 화면 경로의 이름. 모르는 화면은 빈 문자열 (경로만 보인다). */
export function screenTitle(path: string): string {
  const fixed = SCREEN_TITLE[path];
  if (fixed) return fixed;
  const [, first, second] = path.split("/");
  if (first === "premium" && second === "theme") return "테마 운세";
  if (first === "consult" && second) return "운알톡 대화";
  if (first === "fortune-history") return "지난 운세";
  if (first === "profiles" && second) return "프로필 상세";
  if (first === "category") return "카테고리";
  if (first === "analysis") return "분석";
  if (first === "legal") return "약관";
  if (first === "invite") return "친구 초대 링크";
  if (first === "p") return "프로필 요청 링크";
  if (first === "r") return "공유된 풀이";
  if (first === "g") return "서비스 소개";
  if (first === "login") return "로그인";
  return "";
}

/** 성과 카드. 콘텐츠 키는 앱 상품명, 간식 배너는 배너 제목. */
export function promoItemTitle(item: string): string {
  if (item === "snack") return "매달 15% 할인받는 간식 구독";
  return contentTitle("premium_reading", item);
}

/** 프로모 카드가 붙은 앱 화면. */
const PROMO_SCREEN: Record<string, string> = {
  home: "홈",
  content: "콘텐츠",
  talisman: "오늘의 부적",
  character: "나의 사주 캐릭터",
  past_life: "전생 테스트",
  mbti_match: "찰떡 MBTI",
  "day-stem": "MBTI × 일간",
  day_stem: "MBTI × 일간",
  sinsal: "내 신살 보기",
  elements: "내 오행 보기",
  combined: "오늘의 운세 · 종합풀이",
  tarot: "타로",
  pet: "반려동물 궁합",
  manual_report: "내 설명서",
};

const ANALYSIS_SCREEN: Record<string, string> = {
  saju: "사주",
  thai: "점성술",
  mbti: "MBTI",
  tarot: "타로",
  blood: "혈액형",
};

const TAROT_TOPIC: Record<string, string> = {
  love: "연애운",
  money: "재물운",
  work: "일·학업운",
  relationship: "인간관계운",
};

const FORTUNE_TAB: Record<string, string> = {
  daily: "오늘",
  weekly: "주간",
  monthly: "월간",
  yearly: "연간",
};

export function promoScreenTitle(screen: string): string {
  const fixed = PROMO_SCREEN[screen];
  if (fixed) return fixed;
  if (screen.startsWith("category_")) {
    return FORTUNE_CATEGORY[screen.slice("category_".length)] ?? screen;
  }
  if (screen.startsWith("fortune_")) {
    const tab = FORTUNE_TAB[screen.slice("fortune_".length)];
    return tab ? `운세 · ${tab}` : screen;
  }
  if (screen.startsWith("tarot_")) {
    const topic = TAROT_TOPIC[screen.slice("tarot_".length)];
    return topic ? `오늘의 타로 · ${topic}` : screen;
  }
  if (screen.startsWith("analysis_")) {
    const label = ANALYSIS_SCREEN[screen.slice("analysis_".length)];
    return label ?? screen;
  }
  return screen;
}

/** 앱 화면의 구간 이름. 같은 단계 키도 콘텐츠마다 다르다. */
const STEP_TITLE: Record<string, Record<string, string>> = {
  pet: {
    portrait: "아이 이야기",
    bond: "우리 사이",
    days: "함께하는 하루",
  },
  spouse: {
    portrait: "그 사람",
    mine: "나의 배우자 운",
    timing: "언제 만날까요",
  },
  gwiin: {
    who: "나의 귀인",
    stars: "귀인의 별",
    timing: "귀인이 오는 때",
    where: "만날 자리 · 가짜 귀인",
    call: "귀인을 부르는 법",
  },
  manual: {
    know: "먼저 알아 둘 것",
    daily: "평소에, 말을 건넬 때",
    heart: "마음이 움직일 때",
    people: "사이마다",
  },
  saju: {
    core: "타고난 성품",
    structure: "사주 구조",
    fields: "분야별 운",
    flow: "대운·개운",
  },
  life: {
    overview: "인생 요약",
    daeun: "10년 대운",
    years: "앞으로 10년",
  },
  newyear: {
    overview: "올해 총운",
    fields: "분야별 운세",
    months: "12개월 흐름",
  },
  monthly: {
    overview: "이달 총운",
    days: "날짜별 흐름",
  },
  lucky: { days: "좋은 날" },
  "theme:love": {
    core: "연애 성향",
    match: "잘 맞는 사람",
    timing: "연애 시기",
  },
  "theme:money": { core: "재물 성향", timing: "재물 시기" },
  "theme:career": { core: "직업 성향", timing: "커리어 시기" },
  compat: {
    bond: "두 사람의 인연",
    fields: "분야별 궁합",
    together: "함께 지내는 법",
  },
  crush: { heart: "그 사람의 마음", approach: "다가가는 법" },
  reunion: {
    heart: "그 사람의 지금 마음",
    breakup: "헤어진 이유",
    timing: "문이 열리는 때",
    plan: "재회 달력",
    choice: "다시 만나도 될까",
  },
};

const CONSULT_STEP: Record<string, string> = {
  risk: "주제 분류",
  preview: "미리보기",
  answer: "답변",
  rest: "나머지 답",
  reply: "이어 묻기",
  chat: "대화",
};

export function stepTitle(
  feature: string,
  contentKey: string | null | undefined,
  step: string,
): string {
  if (feature === "consult") return CONSULT_STEP[step] ?? step;
  if (feature === "daily_fortune") return step;
  const kind = contentKey?.split(":")[0];
  const exact = contentKey ? STEP_TITLE[contentKey]?.[step] : undefined;
  return exact ?? (kind ? STEP_TITLE[kind]?.[step] : undefined) ?? step;
}

export const AI_STATUS: Record<string, [string, Tone]> = {
  ok: ["성공", "green"],
  refusal: ["거절", "amber"],
  truncated: ["잘림", "amber"],
  invalid_output: ["형식 오류", "red"],
  timeout: ["시간 초과", "red"],
  api_error: ["API 오류", "red"],
};

export const LIVE_ENVIRONMENTS = ["live", "production"];

export const PROFILE_RELATIONSHIP: Record<string, string> = {
  self: "본인",
  lover: "연인",
  spouse: "배우자",
  parent: "부모님",
  child: "자녀",
  sibling: "형제자매",
  friend: "친구",
  work: "직장",
  other: "기타",
};
