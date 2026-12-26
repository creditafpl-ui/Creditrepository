import { useMemo } from 'react';
import type { Employee } from '../types/employee';
import { Tilt3DCard } from './Tilt3DCard';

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

const ROLE_GRADIENTS = [
  'from-emerald-400 via-emerald-500 to-teal-600',
  'from-indigo-400 via-indigo-500 to-violet-600',
  'from-amber-400 via-orange-500 to-rose-500',
  'from-sky-400 via-blue-500 to-indigo-600',
  'from-fuchsia-400 via-purple-500 to-indigo-600',
  'from-rose-400 via-pink-500 to-fuchsia-600',
];

const STATE_GRADIENTS = [
  'from-cyan-400 via-sky-500 to-blue-600',
  'from-emerald-400 via-teal-500 to-cyan-600',
  'from-violet-400 via-purple-500 to-fuchsia-600',
  'from-amber-400 via-orange-500 to-red-500',
  'from-pink-400 via-rose-500 to-orange-500',
  'from-indigo-400 via-blue-500 to-sky-500',
];

const ZONE_ACCENTS = [
  { bar: 'from-emerald-400 to-teal-600', stripe: 'from-emerald-400 via-teal-500 to-cyan-500', text: 'text-emerald-700 dark:text-emerald-300' },
  { bar: 'from-indigo-400 to-violet-600', stripe: 'from-indigo-400 via-violet-500 to-fuchsia-500', text: 'text-indigo-700 dark:text-indigo-300' },
  { bar: 'from-amber-400 to-orange-600', stripe: 'from-amber-400 via-orange-500 to-rose-500', text: 'text-amber-700 dark:text-amber-300' },
  { bar: 'from-sky-400 to-blue-600', stripe: 'from-sky-400 via-blue-500 to-indigo-500', text: 'text-sky-700 dark:text-sky-300' },
  { bar: 'from-rose-400 to-pink-600', stripe: 'from-rose-400 via-pink-500 to-fuchsia-500', text: 'text-rose-700 dark:text-rose-300' },
];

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

interface RingGaugeProps {
  label: string;
  valueLabel: string;
  subLabel: string;
  pct: number;
  strokeId: string;
  colorStart: string;
  colorEnd: string;
  accentText: string;
  delayMs?: number;
}

function RingGaugeCard({
  label,
  valueLabel,
  subLabel,
  pct,
  strokeId,
  colorStart,
  colorEnd,
  accentText,
  delayMs = 0,
}: RingGaugeProps) {
  const radius = 34;
  const circ = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = circ - (clamped / 100) * circ;

  return (
    <Tilt3DCard
      intensity={7}
      className="card-3d rounded-2xl p-5 flex items-center justify-between gap-4 animate-float-in-3d"
    >
      <div
        className="min-w-0 relative z-10"
        style={{ animationDelay: `${delayMs}ms` }}
      >
        <div className="text-xs font-medium text-slate-500 dark:text-emerald-200/65">
          {label}
        </div>
        <div className={`mt-1.5 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums tracking-tight ${accentText}`}>
          {valueLabel}
        </div>
        <div className="mt-1 text-xs text-slate-500 dark:text-emerald-200/60 font-mono tabular-nums truncate">
          {subLabel}
        </div>
      </div>

      <div className="relative w-20 h-20 shrink-0 z-10">
        <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90 drop-shadow-sm">
          <defs>
            <linearGradient id={strokeId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colorStart} />
              <stop offset="100%" stopColor={colorEnd} />
            </linearGradient>
          </defs>
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            strokeWidth="8"
            className="stroke-slate-200/80 dark:stroke-emerald-950"
          />
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            stroke={`url(#${strokeId})`}
            strokeDasharray={circ}
            className="animate-ring-draw"
            style={
              {
                '--ring-circ': circ,
                '--ring-offset': offset,
                strokeDashoffset: offset,
              } as React.CSSProperties
            }
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-[11px] font-bold font-mono tabular-nums text-slate-700 dark:text-emerald-100">
          {Math.round(clamped)}%
        </div>
      </div>
    </Tilt3DCard>
  );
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
      <div className="card-3d rounded-2xl border-dashed p-12 text-center">
        <p className="text-sm font-semibold text-slate-700 dark:text-emerald-100">
          No workforce records available yet
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/60">
          Sync the Google Sheet or import a CSV file to generate colorful 3D workforce analytics.
        </p>
      </div>
    );
  }

  const maxRole = stats.roles[0]?.count || 1;
  const maxState = stats.states[0]?.count || 1;
  const maxZone = stats.zones[0]?.count || 1;

  const cugPct = Math.round((stats.withCug / stats.total) * 100);
  const emailPct = Math.round((stats.withEmail / stats.total) * 100);
  const homePct =
    stats.comparableHomeState > 0
      ? Math.round((stats.sameHomeState / stats.comparableHomeState) * 100)
      : 0;
  const transferPct = Math.round((stats.withNewZone / stats.total) * 100);

  return (
    <div className="space-y-6">
      {/* 3D Animated Coverage Ring Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <RingGaugeCard
          label="CUG Coverage"
          valueLabel={`${cugPct}%`}
          subLabel={`${stats.withCug} of ${stats.total} active`}
          pct={cugPct}
          strokeId="ring-cug"
          colorStart="#10b981"
          colorEnd="#06b6d4"
          accentText="text-emerald-700 dark:text-emerald-300"
          delayMs={0}
        />
        <RingGaugeCard
          label="Email Coverage"
          valueLabel={`${emailPct}%`}
          subLabel={`${stats.withEmail} of ${stats.total} verified`}
          pct={emailPct}
          strokeId="ring-email"
          colorStart="#6366f1"
          colorEnd="#a855f7"
          accentText="text-indigo-700 dark:text-indigo-300"
          delayMs={70}
        />
        <RingGaugeCard
          label="Posted in Home State"
          valueLabel={stats.comparableHomeState > 0 ? `${homePct}%` : '—'}
          subLabel={`${stats.sameHomeState} of ${stats.comparableHomeState} matched`}
          pct={homePct}
          strokeId="ring-home"
          colorStart="#f59e0b"
          colorEnd="#f43f5e"
          accentText="text-amber-700 dark:text-amber-300"
          delayMs={140}
        />
        <RingGaugeCard
          label="New Zone Allotments"
          valueLabel={String(stats.withNewZone)}
          subLabel={`${transferPct}% of workforce`}
          pct={transferPct}
          strokeId="ring-zone"
          colorStart="#0ea5e9"
          colorEnd="#6366f1"
          accentText="text-sky-700 dark:text-sky-300"
          delayMs={210}
        />
      </div>

      {/* 3D Animated Extruded Distribution Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="card-3d rounded-2xl p-6 animate-float-in-3d">
          <div className="flex items-baseline justify-between gap-4 mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Employees by Job Role
            </h2>
            <span className="text-xs text-slate-500 dark:text-emerald-200/65 font-mono tabular-nums">
              {stats.roles.length} roles
            </span>
          </div>
          <div className="space-y-4">
            {stats.roles.map((entry, idx) => (
              <button
                key={entry.label}
                type="button"
                onClick={() => onFilterByRole(entry.label)}
                className="w-full text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-lg"
              >
                <div className="flex items-baseline justify-between gap-4 text-sm mb-1.5">
                  <span className="font-semibold text-slate-800 dark:text-emerald-50 group-hover:text-teal-700 dark:group-hover:text-emerald-300 transition-colors truncate">
                    {entry.label}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-600 dark:text-emerald-200/80 shrink-0">
                    {entry.count} · {entry.pct}%
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-200/75 dark:bg-emerald-950/90 p-0.5 overflow-hidden shadow-inner">
                  <div
                    className={`h-full bar-3d bg-gradient-to-r ${ROLE_GRADIENTS[idx % ROLE_GRADIENTS.length]}`}
                    style={{
                      width: `${Math.max(5, (entry.count / maxRole) * 100)}%`,
                      animationDelay: `${idx * 60}ms`,
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="card-3d rounded-2xl p-6 animate-float-in-3d" style={{ animationDelay: '90ms' }}>
          <div className="flex items-baseline justify-between gap-4 mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Operational States
            </h2>
            <span className="text-xs text-slate-500 dark:text-emerald-200/65 font-mono tabular-nums">
              {stats.states.length} states
            </span>
          </div>
          <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1.5">
            {stats.states.map((entry, idx) => (
              <button
                key={entry.label}
                type="button"
                onClick={() => onFilterByState(entry.label)}
                className="w-full text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg"
              >
                <div className="flex items-baseline justify-between gap-4 text-sm mb-1.5">
                  <span className="font-semibold text-slate-800 dark:text-emerald-50 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors truncate">
                    {entry.label}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-slate-600 dark:text-emerald-200/80 shrink-0">
                    {entry.count} · {entry.pct}%
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-200/75 dark:bg-emerald-950/90 p-0.5 overflow-hidden shadow-inner">
                  <div
                    className={`h-full bar-3d bg-gradient-to-r ${STATE_GRADIENTS[idx % STATE_GRADIENTS.length]}`}
                    style={{
                      width: `${Math.max(5, (entry.count / maxState) * 100)}%`,
                      animationDelay: `${idx * 45}ms`,
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* 3D Colorful Zone Cards Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Zone Headcount Allocation
          </h2>
          <span className="text-xs text-slate-500 dark:text-emerald-200/65 font-mono tabular-nums">
            {stats.zones.length} active zones · Click any zone to filter
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {stats.zones.map((z, idx) => {
            const accent = ZONE_ACCENTS[idx % ZONE_ACCENTS.length];
            return (
              <Tilt3DCard
                key={z.label}
                intensity={7}
                onClick={() => onFilterByZone(z.label)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onFilterByZone(z.label);
                  }
                }}
                className="card-3d rounded-2xl cursor-pointer animate-float-in-3d focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${accent.stripe}`} />
                <div className="p-4 relative z-10 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {z.label}
                    </span>
                    <span className={`font-mono tabular-nums text-xs font-bold ${accent.text}`}>
                      {z.pct}%
                    </span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {z.count}
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-200/75 dark:bg-emerald-950/90 p-0.5 overflow-hidden shadow-inner">
                    <div
                      className={`h-full bar-3d bg-gradient-to-r ${accent.bar}`}
                      style={{
                        width: `${Math.max(6, (z.count / maxZone) * 100)}%`,
                        animationDelay: `${idx * 40}ms`,
                      }}
                    />
                  </div>
                </div>
              </Tilt3DCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
