"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge, ErrorBox, Loading, MemberLink, Modal } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDateTime, formatNumber, type Tone } from "@/lib/format";
import type { ConsultRow } from "@/lib/types";

/** 운알톡 대화를 시작한 화면 (서버의 source). */
export const CONSULT_SOURCE: Record<string, string> = {
  direct: "운알톡",
  daily_fortune: "오늘의 운세",
  period_fortune: "주·월·연 운세",
  content: "리포트",
  tarot: "오늘의 타로",
};

export const CONSULT_RISK: Record<string, [string, Tone]> = {
  none: ["보통", "gray"],
  concern: ["주의", "amber"],
  crisis: ["위기", "red"],
};

export const CONSULT_STATUS: Record<string, string> = {
  chat: "운알톡",
  answered: "개편 전 상담 (결제)",
  preview: "개편 전 상담 (미리보기)",
};

function RiskBadge({ risk }: { risk: string }) {
  if (risk === "none") return null;
  const [label, tone] = CONSULT_RISK[risk] ?? [risk, "gray"];
  return <Badge tone={tone}>{label}</Badge>;
}

/** 사용자가 지웠거나 탈퇴로 숨겨진 대화. 사용자에게는 더 이상 보이지 않습니다. */
function DeletedBadge({ deletedAt }: { deletedAt: string | null }) {
  if (!deletedAt) return null;
  return (
    <span title={`${formatDateTime(deletedAt)} 삭제 (사용자 삭제 또는 탈퇴)`}>
      <Badge tone="red">삭제됨</Badge>
    </span>
  );
}

function SourceText({ row }: { row: ConsultRow }) {
  const label = CONSULT_SOURCE[row.source] ?? row.source;
  return (
    <span title={row.sourceTitle ?? undefined}>
      {label}
      {row.sourceTitle && row.source !== "direct" && (
        <span className="text-ink-mute"> · {row.sourceTitle}</span>
      )}
    </span>
  );
}

/** 대화 목록. 행을 누르면 원문을 엽니다. */
export function ConsultTable({
  items,
  onOpen,
  showMember = true,
}: {
  items: ConsultRow[];
  onOpen: (id: number) => void;
  showMember?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr>
            <th className="th">시작</th>
            <th className="th">주제</th>
            <th className="th">첫 메시지</th>
            <th className="th text-right">메시지</th>
            <th className="th">시작한 화면</th>
            {showMember && <th className="th">회원</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr
              key={row.id}
              className="cursor-pointer hover:bg-canvas/70"
              onClick={() => onOpen(row.id)}
              title="눌러서 대화 원문 보기"
            >
              <td className="td whitespace-nowrap text-ink-sub">
                {formatDateTime(row.createdAt)}
              </td>
              <td className="td whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5">
                  {row.topicLabel}
                  <RiskBadge risk={row.risk} />
                  {row.status !== "chat" && <Badge>개편 전</Badge>}
                  <DeletedBadge deletedAt={row.deletedAt} />
                </span>
              </td>
              <td
                className="td max-w-80 min-w-48 truncate text-sm"
                title={row.excerpt ?? undefined}
              >
                {row.excerpt || <span className="text-ink-mute">-</span>}
              </td>
              <td className="td text-right">
                {formatNumber(row.messageCount)}
              </td>
              <td className="td whitespace-nowrap text-ink-sub">
                <SourceText row={row} />
              </td>
              {showMember && (
                <td className="td">
                  <MemberLink userId={row.userId} email={row.userEmail} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 대화 원문. */
export function ConsultTranscript({
  id,
  onClose,
}: {
  id: number;
  onClose: () => void;
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["consult", id],
    queryFn: () => api.consult(id),
    staleTime: Infinity,
  });
  return (
    <Modal title={`운알톡 대화 #${id}`} onClose={onClose} wide>
      {isLoading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorBox error={error} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
            <DeletedBadge deletedAt={data.deletedAt} />
            <Badge tone="blue">{data.topicLabel}</Badge>
            <RiskBadge risk={data.risk} />
            {data.status !== "chat" && (
              <Badge>{CONSULT_STATUS[data.status] ?? data.status}</Badge>
            )}
            <span className="text-ink-sub">
              시작 화면 <SourceText row={data} />
            </span>
            <span className="text-ink-mute">
              {formatDateTime(data.createdAt)}
            </span>
            {data.deletedAt && (
              <span className="text-danger">
                {formatDateTime(data.deletedAt)} 삭제
              </span>
            )}
            {data.profileNickname && (
              <span className="text-ink-mute">
                프로필 {data.profileNickname}
              </span>
            )}
            <span className="ml-auto">
              <MemberLink userId={data.userId} email={data.userEmail} />
            </span>
          </div>
          {data.messages.length === 0 ? (
            <p className="text-sm text-ink-mute">남은 메시지가 없습니다.</p>
          ) : (
            <ol className="space-y-4">
              {data.messages.map((message, index) => (
                <li key={index} className="space-y-2">
                  <div className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-accent-soft px-4 py-2.5 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
                      {message.question}
                    </div>
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-canvas px-4 py-2.5 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {message.reply || (
                      <span className="text-ink-mute">(답변 없음)</span>
                    )}
                  </div>
                  {message.suggest && (
                    <div className="flex items-center gap-1.5 text-xs text-ink-sub">
                      <Badge tone="green">콘텐츠 카드</Badge>
                      {message.suggest.label}
                    </div>
                  )}
                  <p className="text-[11px] text-ink-mute">
                    {formatDateTime(message.createdAt)}
                    {message.charged ? ` · ${message.charged}P` : ""}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Modal>
  );
}
