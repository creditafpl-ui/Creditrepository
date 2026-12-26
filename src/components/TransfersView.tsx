import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { Employee } from '../types/employee';

interface TransfersViewProps {
  employees: Employee[];
  onSelectEmployee: (emp: Employee) => void;
}

export function TransfersView({ employees, onSelectEmployee }: TransfersViewProps) {
  const [query, setQuery] = useState('');

  const records = useMemo(() => {
    const withTransition = employees.filter((e) =>
      Boolean(e.existingZone || e.existingDate || e.newZone || e.newDate)
    );
    const q = query.trim().toLowerCase();
    if (!q) return withTransition;
    return withTransition.filter((e) =>
      [e.name, e.empId, e.role, e.state, e.existingZone, e.newZone, e.existingDate, e.newDate]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [employees, query]);

  if (employees.length === 0) {
    return (
      <div className="card-3d rounded-2xl border-dashed p-12 text-center">
        <p className="text-sm font-semibold text-slate-700 dark:text-emerald-100">
          No zone allotment data loaded yet
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/60">
          Sync the directory sheet to review existing and new zone allotment records.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-amber-600/70 dark:text-amber-300/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search employee, ID, state, or zone..."
            className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-emerald-900/70 bg-white dark:bg-[#0d1f19] text-slate-900 dark:text-emerald-50 placeholder:text-slate-400 dark:placeholder:text-emerald-200/40 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          />
        </div>
        <div className="text-xs text-slate-500 dark:text-emerald-200/70 font-mono tabular-nums font-semibold">
          {records.length} record{records.length === 1 ? '' : 's'} with zone history
        </div>
      </div>

      <div className="card-3d rounded-2xl overflow-hidden animate-float-in-3d">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500" />
        {records.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-emerald-200/60">
            No zone allotment records match your search.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-emerald-900/60 bg-slate-50/90 dark:bg-[#091712] text-left text-xs font-bold text-slate-600 dark:text-emerald-200/75">
                  <th className="px-5 py-3.5">Emp ID</th>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">State</th>
                  <th className="px-5 py-3.5">Zone Movement</th>
                  <th className="px-5 py-3.5">Existing Date</th>
                  <th className="px-5 py-3.5">New Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-emerald-950/80">
                {records.map((e, idx) => (
                  <tr
                    key={`${e.empId}-${e.name}-${idx}`}
                    onClick={() => onSelectEmployee(e)}
                    className="hover:bg-amber-50/40 dark:hover:bg-emerald-950/45 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3 font-mono tabular-nums text-xs text-slate-600 dark:text-emerald-200/70 whitespace-nowrap">
                      {e.empId || '—'}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {e.name || '—'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-emerald-200/60">
                        {e.role || '—'}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-700 dark:text-emerald-100 whitespace-nowrap">
                      {e.state || '—'}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold">
                        <span className="text-slate-600 dark:text-emerald-200/75">
                          {e.existingZone || e.zone || '—'}
                        </span>
                        {e.newZone && (
                          <>
                            <ArrowRight className="w-3.5 h-3.5 text-orange-500 dark:text-amber-400" />
                            <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                              {e.newZone}
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono tabular-nums text-xs text-slate-600 dark:text-emerald-200/70 whitespace-nowrap">
                      {e.existingDate || '—'}
                    </td>
                    <td className="px-5 py-3 font-mono tabular-nums text-xs font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                      {e.newDate || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
