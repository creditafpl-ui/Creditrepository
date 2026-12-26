import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Mail, Search } from 'lucide-react';
import type { Employee } from '../types/employee';
import { getAvatarTone, getInitials, safeMailtoHref } from '../lib/sheetService';

interface ManagersViewProps {
  employees: Employee[];
  onSelectEmployee: (emp: Employee) => void;
  onCopy: (val: string, label: string) => void;
}

interface ManagerGroup {
  key: string;
  name: string;
  empId: string;
  email: string;
  reports: Employee[];
  states: string[];
  zones: string[];
}

export function ManagersView({ employees, onSelectEmployee, onCopy }: ManagersViewProps) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const groups = useMemo<ManagerGroup[]>(() => {
    const map = new Map<string, ManagerGroup>();
    for (const emp of employees) {
      const managerName = emp.reportingName.trim();
      if (!managerName) continue;
      const key = managerName.toLowerCase();
      let g = map.get(key);
      if (!g) {
        g = {
          key,
          name: managerName,
          empId: emp.reportingId.trim(),
          email: emp.reportingEmail.trim(),
          reports: [],
          states: [],
          zones: [],
        };
        map.set(key, g);
      }
      g.reports.push(emp);
      if (!g.empId && emp.reportingId) g.empId = emp.reportingId.trim();
      if (!g.email && emp.reportingEmail) g.email = emp.reportingEmail.trim();
    }

    const list = Array.from(map.values()).map((g) => ({
      ...g,
      states: Array.from(new Set(g.reports.map((r) => r.state).filter(Boolean))).sort(),
      zones: Array.from(new Set(g.reports.map((r) => r.zone).filter(Boolean))).sort(),
      reports: [...g.reports].sort((a, b) => a.name.localeCompare(b.name)),
    }));

    return list.sort((a, b) => b.reports.length - a.reports.length || a.name.localeCompare(b.name));
  }, [employees]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => {
      const hay = [g.name, g.empId, g.email, ...g.states, ...g.zones].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }, [groups, query]);

  if (employees.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-emerald-900/70 bg-white dark:bg-[#0d1f19] p-12 text-center">
        <p className="text-sm font-medium text-slate-700 dark:text-emerald-100">
          No reporting hierarchy loaded yet
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/60">
          Sync the directory sheet to inspect reporting managers and direct reports.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 dark:text-emerald-200/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search manager name, ID, state, or zone..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-emerald-900/70 bg-white dark:bg-[#0d1f19] text-slate-900 dark:text-emerald-50 placeholder:text-slate-400 dark:placeholder:text-emerald-200/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          />
        </div>
        <div className="text-xs text-slate-500 dark:text-emerald-200/60 font-mono tabular-nums">
          {filtered.length} manager{filtered.length === 1 ? '' : 's'}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-emerald-900/60 bg-white dark:bg-[#0d1f19] divide-y divide-slate-200 dark:divide-emerald-900/60 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-emerald-200/60">
            No reporting managers match &ldquo;{query}&rdquo;.
          </div>
        ) : (
          filtered.map((g) => {
            const isOpen = expanded === g.key;
            const mailHref = safeMailtoHref(g.email);
            return (
              <div key={g.key}>
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : g.key)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-emerald-950/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 dark:text-emerald-300 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 dark:text-emerald-200/50 shrink-0" />
                    )}
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-semibold shrink-0 ${getAvatarTone(
                        g.name
                      )}`}
                    >
                      {getInitials(g.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {g.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-emerald-200/60 truncate">
                        {g.empId ? `ID ${g.empId}` : 'ID —'}
                        {g.states.length > 0 && ` · ${g.states.slice(0, 3).join(', ')}`}
                        {g.states.length > 3 && ` +${g.states.length - 3}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {g.reports.length}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                        {g.reports.length === 1 ? 'report' : 'reports'}
                      </div>
                    </div>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-2 bg-slate-50/70 dark:bg-[#091712] border-t border-slate-100 dark:border-emerald-950/80">
                    {g.email && (
                      <div className="flex flex-wrap items-center gap-3 pb-3 mb-3 border-b border-slate-200/80 dark:border-emerald-900/50 text-xs text-slate-600 dark:text-emerald-200/70">
                        <span>Manager email:</span>
                        <span className="font-mono text-slate-900 dark:text-emerald-100">
                          {g.email}
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopy(g.email, 'Manager email')}
                          className="inline-flex items-center gap-1 text-teal-700 dark:text-emerald-300 hover:underline font-medium"
                        >
                          <Copy className="w-3 h-3" />
                          Copy
                        </button>
                        {mailHref && (
                          <a
                            href={mailHref}
                            className="inline-flex items-center gap-1 text-teal-700 dark:text-emerald-300 hover:underline font-medium"
                          >
                            <Mail className="w-3 h-3" />
                            Email
                          </a>
                        )}
                      </div>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left text-slate-500 dark:text-emerald-200/60 border-b border-slate-200 dark:border-emerald-900/60">
                            <th className="py-2 pr-4 font-semibold">Emp ID</th>
                            <th className="py-2 pr-4 font-semibold">Employee</th>
                            <th className="py-2 pr-4 font-semibold">Role</th>
                            <th className="py-2 pr-4 font-semibold">State</th>
                            <th className="py-2 pr-4 font-semibold">Zone</th>
                            <th className="py-2 font-semibold">CUG</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-emerald-950/80">
                          {g.reports.map((emp, idx) => (
                            <tr
                              key={`${emp.empId}-${emp.name}-${idx}`}
                              onClick={() => onSelectEmployee(emp)}
                              className="cursor-pointer hover:bg-white dark:hover:bg-[#0d1f19] transition-colors"
                            >
                              <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-600 dark:text-emerald-200/70 whitespace-nowrap">
                                {emp.empId || '—'}
                              </td>
                              <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-emerald-50 whitespace-nowrap">
                                {emp.name || '—'}
                              </td>
                              <td className="py-2.5 pr-4 text-slate-600 dark:text-emerald-200/80 whitespace-nowrap">
                                {emp.role || '—'}
                              </td>
                              <td className="py-2.5 pr-4 text-slate-600 dark:text-emerald-200/80 whitespace-nowrap">
                                {emp.state || '—'}
                              </td>
                              <td className="py-2.5 pr-4 text-slate-600 dark:text-emerald-200/80 whitespace-nowrap">
                                {emp.zone || '—'}
                              </td>
                              <td className="py-2.5 font-mono tabular-nums text-slate-700 dark:text-emerald-100 whitespace-nowrap">
                                {emp.cug || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
