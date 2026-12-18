/** 지표 하나와 비교값 — 서버 코드가 계산한 값 (AI가 만든 숫자가 아니다) */
export interface BriefingMetric {
  key: string;
  label: string;
  unit: "count" | "won" | "al" | "rating" | "percent";
  value: number | null;
  /** 전날 */
  prevDay: number | null;
  /** 지난주 같은 요일 */
  prevWeek: number | null;
  /** 직전 7일 평균 */
  avg7: number | null;
  /** 7일 평균에서 크게 벗어났으면 방향 */
  flag: "up" | "down" | null;
  /** 비율 지표만: 그 비율을 낸 수 (whole 중 part) */
  part?: number;
  whole?: number;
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
  if (unit === "percent") return `${value.toFixed(1)}%`;
  const number = Math.round(value).toLocaleString("ko-KR");
  if (unit === "won") return `${number}원`;
  if (unit === "al") return `${number}알`;
  return number;
}

/** `+12%` · `−30%`, 비교할 값이 없으면 null */
function changeText(value: number | null, base: number | null): string | null {
  if (value === null || base === null) return null;
  if (base === 0) return value === 0 ? "0%" : null;
  const percent = Math.round(((value - base) / base) * 100);
  return `${percent > 0 ? "+" : percent < 0 ? "−" : ""}${Math.abs(percent)}%`;
}

/** 7일 평균이 이보다 작으면 퍼센트가 과장되므로(1 → 3이 +200%) 차이로 보여 준다 — 서버와 같은 기준 */
const SMALL_BASE: Record<BriefingMetric["unit"], number> = {
  count: 10,
  al: 100,
  won: 10_000,
  rating: Infinity,
  percent: Infinity,
};

/** 7일 평균 대비: 퍼센트, 평균이 작거나 별점·비율이면 차이(`+9` · `+3,000원` · `−0.7` · `+1.2%p`) */
export function vsAvg7(
  metric: Pick<BriefingMetric, "unit" | "value" | "avg7">,
): string | null {
  const { unit, value, avg7 } = metric;
  if (value === null || avg7 === null) return null;
  if (avg7 >= SMALL_BASE[unit]) return changeText(value, avg7);
  const diff = value - avg7;
  const size =
    unit === "rating"
      ? Math.abs(diff).toFixed(1)
      : unit === "percent"
        ? `${Math.abs(diff).toFixed(1)}%p`
        : formatMetric(unit, Math.abs(diff));
  if (Number(size.replace(/[^\d.]/g, "")) === 0) return "±0";
  return `${diff > 0 ? "+" : "−"}${size}`;
}
