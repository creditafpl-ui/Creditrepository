import { useEffect } from 'react';
import { Copy, Mail, Phone, X, ArrowUpRight } from 'lucide-react';
import type { Employee } from '../types/employee';
import {
  getAvatarTone,
  getInitials,
  getRoleStripeGradient,
  getRoleToneClass,
  safeMailtoHref,
  safeTelHref,
} from '../lib/sheetService';

interface EmployeeModalProps {
  employee: Employee | null;
  onClose: () => void;
  onCopy: (value: string, label: string) => void;
  onFilterByManager: (managerName: string) => void;
  directReportsCount: number;
}

interface FieldRowProps {
  label: string;
  value: string;
  mono?: boolean;
  copyable?: boolean;
  onCopy?: (val: string, label: string) => void;
}

function FieldRow({ label, value, mono = false, copyable = false, onCopy }: FieldRowProps) {
  const hasVal = Boolean(value && value.trim());
  return (
    <div className="py-3 border-b border-slate-100 dark:border-emerald-950/80 last:border-b-0 flex items-center justify-between gap-4">
      <span className="text-xs text-slate-500 dark:text-emerald-200/60 shrink-0">{label}</span>
      <div className="flex items-center gap-2 min-w-0 justify-end">
        <span
          className={`text-sm font-medium text-right break-all ${
            mono ? 'font-mono tabular-nums text-[13px]' : ''
          } ${
            hasVal
              ? 'text-slate-900 dark:text-emerald-50'
              : 'text-slate-400 dark:text-emerald-200/35'
          }`}
        >
          {hasVal ? value : '—'}
        </span>
        {copyable && hasVal && onCopy && (
          <button
            type="button"
            onClick={() => onCopy(value, label)}
            aria-label={`Copy ${label}`}
            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 dark:text-emerald-200/50 dark:hover:text-emerald-300 dark:hover:bg-emerald-900/40 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function EmployeeModal({
  employee,
  onClose,
  onCopy,
  onFilterByManager,
  directReportsCount,
}: EmployeeModalProps) {
  useEffect(() => {
    if (!employee) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [employee, onClose]);

  if (!employee) return null;

  const telHref = safeTelHref(employee.cug || employee.personal);
  const mailHref = safeMailtoHref(employee.email);
  const stripe = getRoleStripeGradient(employee.role);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07110e]/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl card-3d animate-float-in-3d"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`h-2 w-full bg-gradient-to-r ${stripe}`} />

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 py-5 bg-white/95 dark:bg-[#0d1f19]/95 backdrop-blur-sm border-b border-slate-200/80 dark:border-emerald-900/60">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`w-13 h-13 rounded-xl avatar-3d flex items-center justify-center font-bold text-base shrink-0 ${getAvatarTone(
                employee.name
              )}`}
            >
              {getInitials(employee.name)}
            </div>
            <div className="min-w-0">
              <h2
                id="employee-modal-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white truncate"
              >
                {employee.name || 'Unnamed Employee'}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
                {employee.role && (
                  <span className={`font-bold ${getRoleToneClass(employee.role)}`}>
                    {employee.role}
                  </span>
                )}
                {employee.role && employee.empId && <span aria-hidden="true">·</span>}
                {employee.empId && (
                  <span className="font-mono tabular-nums">ID {employee.empId}</span>
                )}
                {(employee.role || employee.empId) && employee.state && (
                  <span aria-hidden="true">·</span>
                )}
                {employee.state && <span>{employee.state}</span>}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close employee details"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-emerald-200/60 dark:hover:text-white dark:hover:bg-emerald-900/40 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick 3D Actions */}
        {(telHref || mailHref || directReportsCount > 0) && (
          <div className="px-6 py-4 bg-slate-50/80 dark:bg-[#091712] border-b border-slate-200/80 dark:border-emerald-900/60 flex flex-wrap items-center gap-3">
            {telHref && (
              <a
                href={telHref}
                className="btn-3d btn-3d-emerald inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
              >
                <Phone className="w-3.5 h-3.5" />
                Call {employee.cug ? 'CUG' : 'Mobile'}
              </a>
            )}
            {mailHref && (
              <a
                href={mailHref}
                className="btn-3d btn-3d-indigo inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
              >
                <Mail className="w-3.5 h-3.5" />
                Send Email
              </a>
            )}
            {directReportsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onFilterByManager(employee.name);
                  onClose();
                }}
                className="btn-3d btn-3d-amber inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
              >
                View {directReportsCount} Direct Report{directReportsCount === 1 ? '' : 's'}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Body Sections */}
        <div className="px-6 py-5 space-y-7">
          <section>
            <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tracking-wide mb-1.5">
              Contact Information
            </h3>
            <div className="border-t border-slate-200 dark:border-emerald-900/60">
              <FieldRow label="CUG Number" value={employee.cug} mono copyable onCopy={onCopy} />
              <FieldRow
                label="Personal Number"
                value={employee.personal}
                mono
                copyable
                onCopy={onCopy}
              />
              <FieldRow label="Email Address" value={employee.email} copyable onCopy={onCopy} />
              <FieldRow label="Home State" value={employee.homeState} />
            </div>
          </section>

          <section>
            <h3 className="text-xs font-bold text-indigo-700 dark:text-indigo-300 tracking-wide mb-1.5">
              Reporting Hierarchy
            </h3>
            <div className="border-t border-slate-200 dark:border-emerald-900/60">
              <FieldRow label="Reporting Manager" value={employee.reportingName} />
              <FieldRow
                label="Reporting Emp ID"
                value={employee.reportingId}
                mono
                copyable
                onCopy={onCopy}
              />
              <FieldRow
                label="Reporting Email"
                value={employee.reportingEmail}
                copyable
                onCopy={onCopy}
              />
            </div>
          </section>

          <section>
            <h3 className="text-xs font-bold text-amber-700 dark:text-amber-300 tracking-wide mb-1.5">
              Zone &amp; Allotment Details
            </h3>
            <div className="border-t border-slate-200 dark:border-emerald-900/60">
              <FieldRow label="Operational State" value={employee.state} />
              <FieldRow label="Current Zone" value={employee.zone} />
              <FieldRow label="Existing Zone" value={employee.existingZone} />
              <FieldRow
                label="Existing Zone Allotment Date"
                value={employee.existingDate}
                mono
              />
              <FieldRow label="New Zone" value={employee.newZone} />
              <FieldRow label="New Zone Allotment Date" value={employee.newDate} mono />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
