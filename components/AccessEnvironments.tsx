import { useQuery } from "@tanstack/react-query";
import { QueryState } from "@/components/ui";
import { api } from "@/lib/api";
import { formatNumber, formatPercent } from "@/lib/format";
import type { CustomerAccessSummary } from "@/lib/types";

type Environment = CustomerAccessSummary["environments"][number];

const DEVICES = [
  ["pc", "PC"],
  ["android", "AOS"],
  ["ios", "iOS"],
] as const satisfies ReadonlyArray<readonly [Environment["device"], string]>;

const CLIENTS = [
  ["app", "앱"],
  ["web", "웹"],
  ["pwa", "웹앱"],
] as const satisfies ReadonlyArray<readonly [Environment["client"], string]>;

export function AccessEnvironments({
  range,
}: {
  range: { from: string; to: string };
}) {
  const { data, error, isLoading } = useQuery({
    queryKey: ["access-customers", range],
    queryFn: () => api.accessCustomers(range),
  });

  const activeCustomers = data?.activeCustomers ?? 0;
  function customerCount(device: Environment["device"], client: Environment["client"]) {
    return data?.environments.find((row) => row.device === device && row.client === client)?.customers ?? 0;
  }
  const reportedCustomers = customerCount(null, null);

  function customerShare(customers: number) {
    return (
      <>
        <span className="font-semibold">
          {reportedCustomers > 0 ? formatPercent(customers / activeCustomers) : "—"}
        </span>
        <span className="block text-xs text-ink-mute">{formatNumber(customers)}명</span>
      </>
    );
  }

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="access-environments-title">
      <h2 id="access-environments-title" className="text-sm font-semibold">
        접속 환경
      </h2>
      <p className="mt-1 text-sm text-ink-mute">
        선택한 기간에 활동한 회원과 게스트 중 각 환경을 한 번 이상 이용한 고객의 비율입니다.
        같은 고객이 여러 환경을 이용하면 각 환경에 포함됩니다.
      </p>
      <QueryState isLoading={isLoading} error={error} isEmpty={false}>
        <p className="mt-4 text-sm font-medium tabular-nums">
          활동 고객 {formatNumber(activeCustomers)}명
          <span className="ml-2 text-xs font-normal text-ink-mute">
            환경 기록 {formatNumber(reportedCustomers)}명
          </span>
        </p>
        <div className="mt-2 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[26rem] text-sm tabular-nums">
            <caption className="sr-only">기기와 접속 방식별 이용 고객 수 및 비율</caption>
            <thead className="bg-canvas text-xs text-ink-sub">
              <tr>
                <th scope="col" className="px-3 py-2.5 text-left">기기</th>
                {CLIENTS.map(([client, label]) => (
                  <th key={client} scope="col" className="px-3 py-2.5 text-right">{label}</th>
                ))}
                <th scope="col" className="px-3 py-2.5 text-right">기기별 합계</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {DEVICES.map(([device, label]) => (
                <tr key={device}>
                  <th scope="row" className="px-3 py-2 text-left">{label}</th>
                  {CLIENTS.map(([client]) => (
                    <td key={client} className="px-3 py-2 text-right">
                      {device === "pc" && client === "app" ? "—" : customerShare(customerCount(device, client))}
                    </td>
                  ))}
                  <td className="bg-canvas px-3 py-2 text-right">{customerShare(customerCount(device, null))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-line bg-canvas">
              <tr>
                <th scope="row" className="px-3 py-2 text-left">방식별 합계</th>
                {CLIENTS.map(([client]) => (
                  <td key={client} className="px-3 py-2 text-right">{customerShare(customerCount(null, client))}</td>
                ))}
                <td className="px-3 py-2 text-right">{customerShare(reportedCustomers)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-2 text-xs text-ink-mute">
          합계는 고객별로 중복을 제거합니다. 기기를 확인할 수 없는 접속은 방식별 합계에 포함합니다.
          환경 비율은 고객별 환경 기록을 수집하기 시작한 뒤부터 확인할 수 있습니다.
        </p>
      </QueryState>
    </section>
  );
}
