"use client";

import clsx from "clsx";
import { Bell, Megaphone } from "lucide-react";
import { Badge } from "@/components/ui";
import { USER_STATUS } from "@/lib/format";
import type { UserRow } from "@/lib/types";
import {
  PLATFORM_BADGE,
  type UserFilterValues,
} from "@/lib/user-filters";

/** 붙어 있는 칩 묶음. 고른 칩만 흰 바탕으로 떠오른다. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  full = false,
  label,
  highlightSet = false,
}: {
  value: T;
  onChange: (value: T) => void;
  options: readonly (readonly [T, string])[];
  /** 너비를 채우고 칸을 똑같이 나눈다 (폼 안에서 쓸 때) */
  full?: boolean;
  label?: string;
  /** "전체"("")가 아닌 값을 고르면 진하게 칠해 걸린 필터가 눈에 띄게 한다 */
  highlightSet?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={clsx(
        "gap-0.5 rounded-lg bg-canvas p-0.5",
        full ? "flex w-full" : "inline-flex flex-wrap",
      )}
    >
      {options.map(([key, text]) => {
        const active = value === key;
        return (
          <button
            key={key || "all"}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(key)}
            className={clsx(
              "rounded-md font-semibold whitespace-nowrap transition-colors",
              full ? "h-9 flex-1 px-3 text-sm" : "h-7 px-2.5 text-xs",
              active && highlightSet && key
                ? "bg-navy text-white shadow-[0_1px_2px_rgba(16,24,40,0.16)]"
                : active
                  ? "bg-white text-ink shadow-[0_1px_2px_rgba(16,24,40,0.08)] ring-1 ring-line"
                  : "text-ink-mute hover:text-ink-sub",
            )}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

export type UserFilterField = Exclude<keyof UserFilterValues, "search">;

const ALL = ["", "전체"] as const;

const FIELDS: Record<
  UserFilterField,
  { label: string; hint?: string; options: [string, string][] }
> = {
  status: {
    label: "상태",
    options: Object.entries(USER_STATUS).map(([key, [text]]) => [key, text]),
  },
  app: {
    label: "접속 환경",
    hint: "접속 환경(11/29부터)과 푸시 기기(11/4부터) 기준. 웹만은 앱 기록이 없는 사람",
    options: [
      ["app", "앱 전체"],
      ["ios", "iOS"],
      ["android", "Android"],
      ["web", "웹만"],
      ["unknown", "기록 없음"],
    ],
  },
  visits: {
    label: "방문",
    hint: "앱을 쓴 날 수 (회원 11/19 · 게스트 11/23부터 집계)",
    options: [
      ["once", "1일"],
      ["2plus", "2일+"],
      ["7plus", "7일+"],
    ],
  },
  marketing: {
    label: "광고 수신",
    hint: "광고성 정보 (이벤트·혜택) 수신 동의",
    options: [
      ["agreed", "동의"],
      ["declined", "미동의"],
    ],
  },
  payment: {
    label: "결제",
    hint: "실제 결제(완료·환불) 기준, 테스트 결제 제외",
    options: [
      ["paid", "결제"],
      ["unpaid", "미결제"],
    ],
  },
  push: {
    label: "푸시",
    hint: "알림을 허용한 기기가 있는지",
    options: [
      ["reachable", "받음"],
      ["unreachable", "못 받음"],
    ],
  },
};

/** 걸려 있는 필터 수 (검색어 제외). */
export function activeFilterCount(
  values: UserFilterValues,
  fields: UserFilterField[],
): number {
  return fields.filter((field) => values[field]).length;
}

/** 라벨 + 칩 묶음으로 된 고객 필터. columns=2면 넓은 화면에서 두 줄씩. */
export function UserFilterPanel({
  values,
  onChange,
  fields,
  columns = 1,
  only,
}: {
  values: UserFilterValues;
  onChange: (changes: Partial<UserFilterValues>) => void;
  fields: UserFilterField[];
  columns?: 1 | 2;
  /** 필드별로 보일 선택지만 남긴다 */
  only?: Partial<Record<UserFilterField, string[]>>;
}) {
  return (
    <div
      className={clsx(
        "grid gap-y-2",
        columns === 2 && "gap-x-10 lg:grid-cols-2",
      )}
    >
      {fields.map((field) => {
        const { label, hint, options } = FIELDS[field];
        const keep = only?.[field];
        return (
          <div key={field} className="flex min-w-0 items-center gap-3">
            <span
              className={clsx(
                "w-16 shrink-0 text-xs font-semibold",
                values[field] ? "text-ink" : "text-ink-mute",
              )}
              title={hint}
            >
              {label}
            </span>
            <Segmented
              highlightSet
              label={label}
              value={values[field]}
              onChange={(value) => onChange({ [field]: value })}
              options={[
                ALL,
                ...options.filter(([key]) => !keep || keep.includes(key)),
              ]}
            />
          </div>
        );
      })}
    </div>
  );
}

const PLATFORM_ORDER = ["ios", "android", "pwa", "web"];

/** 쓴 플랫폼 뱃지 + 푸시 받음 · 광고 동의 아이콘. 한 줄로. */
export function UserReachBadges({ user }: { user: UserRow }) {
  const platforms = [...(user.platforms ?? [])].sort(
    (a, b) => PLATFORM_ORDER.indexOf(a) - PLATFORM_ORDER.indexOf(b),
  );
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      {platforms.length ? (
        platforms.map((platform) => {
          const [label, tone] = PLATFORM_BADGE[platform] ?? [platform, "gray"];
          return (
            <Badge key={platform} tone={tone}>
              {label}
            </Badge>
          );
        })
      ) : (
        <span className="text-ink-mute">-</span>
      )}
      {user.pushDevices > 0 && (
        <ReachIcon kind="push" title={`푸시 받음 (기기 ${user.pushDevices}대)`} />
      )}
      {user.isAllowMarketing && (
        <ReachIcon kind="marketing" title="광고성 정보 수신 동의" />
      )}
    </span>
  );
}

export function ReachIcon({
  kind,
  title,
}: {
  kind: "push" | "marketing";
  title?: string;
}) {
  const Icon = kind === "push" ? Bell : Megaphone;
  return (
    <span
      title={title}
      className={clsx(
        "inline-flex size-5 items-center justify-center rounded-md",
        kind === "push"
          ? "bg-accent-soft text-[#1e7fc0]"
          : "bg-[#fff4de] text-[#a56b10]",
      )}
    >
      <Icon size={12} strokeWidth={2.25} aria-hidden />
    </span>
  );
}
