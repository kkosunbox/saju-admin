import { useQuery } from "@tanstack/react-query";
import { QueryState, Stat } from "@/components/ui";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import type { AccessVisitCount } from "@/lib/types";

const DEVICES = [
  ["pc", "PC"],
  ["android", "AOS"],
  ["ios", "iOS"],
] as const satisfies ReadonlyArray<readonly [AccessVisitCount["device"], string]>;

const CLIENTS = [
  ["app", "앱"],
  ["web", "웹"],
  ["pwa", "웹앱"],
] as const satisfies ReadonlyArray<readonly [AccessVisitCount["client"], string]>;

export function AccessEnvironments({
  range,
}: {
  range: { from: string; to: string };
}) {
  const { data, error, isLoading } = useQuery({
    queryKey: ["access-visits", range],
    queryFn: () => api.accessVisits(range),
  });
  const devices = { pc: 0, android: 0, ios: 0 };
  const clients = { app: 0, web: 0, pwa: 0 };
  for (const { device, client, visits } of data ?? []) {
    devices[device] += visits;
    clients[client] += visits;
  }

  return (
    <section className="card p-4 sm:p-5" aria-labelledby="access-environments-title">
      <h2 id="access-environments-title" className="text-sm font-semibold">
        접속 환경
      </h2>
      <p className="mt-1 text-sm text-ink-mute">
        선택한 기간의 접속 건수입니다. 같은 브라우저 탭 또는 앱에서 30분 안에 다시 접속하면 1건으로 셉니다.
      </p>
      <QueryState isLoading={isLoading} error={error} isEmpty={false}>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-semibold text-ink-sub">기기</h3>
            <div className="grid grid-cols-3 gap-2">
              {DEVICES.map(([key, label]) => (
                <Stat key={key} label={label} value={formatNumber(devices[key])} />
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold text-ink-sub">접속 방식</h3>
            <div className="grid grid-cols-3 gap-2">
              {CLIENTS.map(([key, label]) => (
                <Stat key={key} label={label} value={formatNumber(clients[key])} />
              ))}
            </div>
          </div>
        </div>
      </QueryState>
    </section>
  );
}
