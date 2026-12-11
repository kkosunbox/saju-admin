/** 지표 하나와 비교값 — 서버 코드가 계산한 값 (AI가 만든 숫자가 아니다) */
export interface BriefingMetric {
  key: string;
  label: string;
  unit: "count" | "won" | "al" | "rating";
  value: number | null;
  /** 전날 */
  prevDay: number | null;
  /** 지난주 같은 요일 */
  prevWeek: number | null;
  /** 직전 7일 평균 */
  avg7: number | null;
  /** 7일 평균에서 크게 벗어났으면 방향 */
  flag: "up" | "down" | null;
}

/** AI가 지표를 읽고 쓴 요약 */
export interface BriefingContent {
  headline: string;
  highlights: { title: string; detail: string; metricKeys: string[] }[];
  watch: string[];
  actions: string[];
}

/** 일일 브리핑 한 건 — 서버 daily_briefing 한 행 */
export interface Briefing {
  id: number;
  /** 지표를 모은 날 (KST). YYYY-MM-DD */
  date: string;
  /** done: AI 요약까지 / metrics_only: AI 요약 실패, 지표만 */
  status: "done" | "metrics_only";
  metrics: BriefingMetric[];
  content: BriefingContent | null;
  model: string | null;
  error: string | null;
  telegramSentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BriefingPage {
  items: Briefing[];
  total: number;
  page: number;
  limit: number;
}

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

/** `12월 10일 (수)` */
export function briefingDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = WEEKDAY[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${month}월 ${day}일 (${weekday})`;
}

export function formatMetric(
  unit: BriefingMetric["unit"],
  value: number | null,
): string {
  if (value === null) return "-";
  if (unit === "rating") return value.toFixed(1);
  const number = Math.round(value).toLocaleString("ko-KR");
  if (unit === "won") return `${number}원`;
  if (unit === "al") return `${number}알`;
  return number;
}

/** `+12%` · `−30%`, 비교할 값이 없으면 null */
export function changeText(
  value: number | null,
  base: number | null,
): string | null {
  if (value === null || base === null) return null;
  if (base === 0) return value === 0 ? "0%" : null;
  const percent = Math.round(((value - base) / base) * 100);
  return `${percent > 0 ? "+" : percent < 0 ? "−" : ""}${Math.abs(percent)}%`;
}
