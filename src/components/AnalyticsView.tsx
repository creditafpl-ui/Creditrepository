import { useMemo } from 'react';
import type { Employee } from '../types/employee';

interface AnalyticsViewProps {
  employees: Employee[];
  onFilterByState: (state: string) => void;
  onFilterByRole: (role: string) => void;
  onFilterByZone: (zone: string) => void;
}

interface CountEntry {
  label: string;
  count: number;
  pct: number;
}

function buildDistribution(items: string[], total: number): CountEntry[] {
  const map = new Map<string, number>();
  for (const raw of items) {
    const label = raw.trim();
    if (!label) continue;
    map.set(label, (map.get(label) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, count]) => ({
      label,
      count,
      pct: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function AnalyticsView({
  employees,
  onFilterByState,
  onFilterByRole,
  onFilterByZone,
}: AnalyticsViewProps) {
  const stats = useMemo(() => {
    const total = employees.length;
    const roles = buildDistribution(
      employees.map((e) => e.role),
      total
    );
    const states = buildDistribution(
      employees.map((e) => e.state),
      total
    );
    const zones = buildDistribution(
      employees.map((e) => e.zone),
      total
    );

    const withCug = employees.filter((e) => Boolean(e.cug)).length;
    const withEmail = employees.filter((e) => Boolean(e.email)).length;
    const sameHomeState = employees.filter(
      (e) =>
        e.state &&
        e.homeState &&
        e.state.trim().toLowerCase() === e.homeState.trim().toLowerCase()
    ).length;
    const comparableHomeState = employees.filter((e) => e.state && e.homeState).length;
    const withNewZone = employees.filter((e) => Boolean(e.newZone || e.newDate)).length;

    return {
      total,
      roles,
      states,
      zones,
      withCug,
      withEmail,
      sameHomeState,
      comparableHomeState,
      withNewZone,
    };
  }, [employees]);

  if (employees.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-emerald-900/70 bg-white dark:bg-[#0d1f19] p-12 text-center">
        <p className="text-sm font-medium text-slate-700 dark:text-emerald-100">
          No workforce records available yet
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/60">
          Sync the Google Sheet or import a CSV file to generate workforce breakdowns.
        </p>
      </div>
    );
  }

  const maxRole = stats.roles[0]?.count || 1;
  const maxState = stats.states[0]?.count || 1;
  const maxZone = stats.zones[0]?.count || 1;

  return (
    <div className="space-y-6">
      {/* Data Coverage Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-emerald-900/60 rounded-xl bg-white dark:bg-[#0d1f19] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-emerald-900/60 overflow-hidden">
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-emerald-200/60">CUG Coverage</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {Math.round((stats.withCug / stats.total) * 100)}%
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-emerald-200/60">
              {stats.withCug}/{stats.total}
            </span>
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-emerald-200/60">Email Coverage</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {Math.round((stats.withEmail / stats.total) * 100)}%
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-emerald-200/60">
              {stats.withEmail}/{stats.total}
            </span>
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-emerald-200/60">Posted in Home State</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {stats.comparableHomeState > 0
                ? `${Math.round((stats.sameHomeState / stats.comparableHomeState) * 100)}%`
                : '—'}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-emerald-200/60">
              {stats.sameHomeState}/{stats.comparableHomeState}
            </span>
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 dark:text-emerald-200/60">New Zone Allotments</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {stats.withNewZone}
            </span>
            <span className="text-xs text-slate-500 dark:text-emerald-200/60">
              recorded transitions
            </span>
          </div>
        </div>
      </div>

      {/* Distribution Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-emerald-900/60 bg-white dark:bg-[#0d1f19] p-6">
          <div className="flex items-baseline justify-between gap-4 mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Employees by Job Role
            </h2>
            <span className="text-xs text-slate-500 dark:text-emerald-200/60 font-mono tabular-nums">
              {stats.roles.length} roles
            </span>
          </div>
          <div className="space-y-3.5">
            {stats.roles.map((entry) => (
              <button
                key={entry.label}
                type="button"
                onClick={() => onFilterByRole(entry.label)}
                className="w-full text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
              >
                <div className="flex items-baseline justify-between gap-4 text-sm mb-1.5">
                  <span className="font-medium text-slate-800 dark:text-emerald-50 group-hover:text-teal-700 dark:group-hover:text-emerald-300 transition-colors truncate">
                    {entry.label}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-emerald-200/70 shrink-0">
                    {entry.count} · {entry.pct}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-emerald-950 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0f4c3a] dark:bg-emerald-500 transition-opacity group-hover:opacity-80"
                    style={{ width: `${Math.max(2, (entry.count / maxRole) * 100)}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-emerald-900/60 bg-white dark:bg-[#0d1f19] p-6">
          <div className="flex items-baseline justify-between gap-4 mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Operational States
            </h2>
            <span className="text-xs text-slate-500 dark:text-emerald-200/60 font-mono tabular-nums">
              {stats.states.length} states
            </span>
          </div>
          <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
            {stats.states.map((entry) => (
              <button
                key={entry.label}
                type="button"
                onClick={() => onFilterByState(entry.label)}
                className="w-full text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
              >
                <div className="flex items-baseline justify-between gap-4 text-sm mb-1.5">
                  <span className="font-medium text-slate-800 dark:text-emerald-50 group-hover:text-teal-700 dark:group-hover:text-emerald-300 transition-colors truncate">
                    {entry.label}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-emerald-200/70 shrink-0">
                    {entry.count} · {entry.pct}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-emerald-950 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-opacity group-hover:opacity-80"
                    style={{ width: `${Math.max(2, (entry.count / maxState) * 100)}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Zones Allocation Table */}
      <section className="rounded-xl border border-slate-200 dark:border-emerald-900/60 bg-white dark:bg-[#0d1f19] overflow-hidden">
        <div className="flex items-baseline justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-emerald-900/60">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Zone Headcount Allocation
          </h2>
          <span className="text-xs text-slate-500 dark:text-emerald-200/60 font-mono tabular-nums">
            {stats.zones.length} zones
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-emerald-900/60 bg-slate-50 dark:bg-[#091712] text-left text-xs font-semibold text-slate-500 dark:text-emerald-200/70">
                <th className="px-6 py-3">Zone</th>
                <th className="px-6 py-3 w-1/2">Distribution</th>
                <th className="px-6 py-3 text-right">Headcount</th>
                <th className="px-6 py-3 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-emerald-950/80">
              {stats.zones.map((z) => (
                <tr
                  key={z.label}
                  onClick={() => onFilterByZone(z.label)}
                  className="hover:bg-slate-50 dark:hover:bg-emerald-950/50 cursor-pointer transition-colors"
                >
                  <td className="px-6 py-3 font-medium text-slate-900 dark:text-emerald-50 whitespace-nowrap">
                    {z.label}
                  </td>
                  <td className="px-6 py-3">
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-emerald-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0f4c3a] dark:bg-emerald-500"
                        style={{ width: `${Math.max(2, (z.count / maxZone) * 100)}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {z.count}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-emerald-200/70">
                    {z.pct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
