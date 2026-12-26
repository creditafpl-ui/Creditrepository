import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  BarChart3,
  Briefcase,
  Compass,
  Download,
  FileCode2,
  GitFork,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Menu,
  Moon,
  Phone,
  RefreshCw,
  Search,
  Sun,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { Employee, NavSection, SortKey, SyncState, ViewMode } from './types/employee';
import {
  DEFAULT_SHEET_CONFIG,
  exportEmployeesToCsv,
  fetchSheetEmployees,
  getAvatarTone,
  getInitials,
  getRoleStripeGradient,
  getRoleToneClass,
  loadCachedEmployees,
  parseCsvToEmployees,
  safeMailtoHref,
  safeTelHref,
  saveCachedEmployees,
} from './lib/sheetService';
import { EmployeeModal } from './components/EmployeeModal';
import { AnalyticsView } from './components/AnalyticsView';
import { ManagersView } from './components/ManagersView';
import { TransfersView } from './components/TransfersView';
import { Tilt3DCard } from './components/Tilt3DCard';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Users;
  activeClass: string;
  iconColor: string;
}> = [
  {
    id: 'directory',
    label: 'Directory',
    icon: Users,
    activeClass:
      'bg-gradient-to-r from-emerald-500/25 to-teal-500/15 text-emerald-100 border border-emerald-400/35 shadow-[0_6px_18px_-6px_rgba(16,185,129,0.5)]',
    iconColor: 'text-emerald-300',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: BarChart3,
    activeClass:
      'bg-gradient-to-r from-indigo-500/25 to-violet-500/15 text-indigo-100 border border-indigo-400/35 shadow-[0_6px_18px_-6px_rgba(99,102,241,0.5)]',
    iconColor: 'text-indigo-300',
  },
  {
    id: 'managers',
    label: 'Managers',
    icon: GitFork,
    activeClass:
      'bg-gradient-to-r from-sky-500/25 to-cyan-500/15 text-sky-100 border border-sky-400/35 shadow-[0_6px_18px_-6px_rgba(14,165,233,0.5)]',
    iconColor: 'text-sky-300',
  },
  {
    id: 'transfers',
    label: 'Zone History',
    icon: ArrowLeftRight,
    activeClass:
      'bg-gradient-to-r from-amber-500/25 to-orange-500/15 text-amber-100 border border-amber-400/35 shadow-[0_6px_18px_-6px_rgba(245,158,11,0.5)]',
    iconColor: 'text-amber-300',
  },
];

const THEME_KEY = 'credit_dir_theme';

export default function App() {
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const cached = loadCachedEmployees();
    return cached ? cached.employees : [];
  });
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => {
    const cached = loadCachedEmployees();
    return cached ? cached.syncedAt : null;
  });
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<'sheet' | 'csv'>('sheet');

  const [navSection, setNavSection] = useState<NavSection>('directory');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [managerFilter, setManagerFilter] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const handleCopy = useCallback(
    (value: string, label: string) => {
      if (!value) return;
      navigator.clipboard
        .writeText(value)
        .then(() => showToast(`${label} copied`))
        .catch(() => showToast(`Could not copy ${label.toLowerCase()}`));
    },
    [showToast]
  );

  const syncSheet = useCallback(async () => {
    setSyncState('syncing');
    setSyncError(null);
    try {
      const rows = await fetchSheetEmployees(DEFAULT_SHEET_CONFIG);
      const timeStr = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setEmployees(rows);
      setLastSyncedAt(timeStr);
      setSourceLabel('sheet');
      setSyncState('synced');
      saveCachedEmployees(rows, timeStr);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to sync with Google Sheets. Check sharing permissions.';
      setSyncState('error');
      setSyncError(message);
    }
  }, []);

  useEffect(() => {
    syncSheet();
    const interval = window.setInterval(() => {
      syncSheet();
    }, DEFAULT_SHEET_CONFIG.autoSyncMs);
    return () => window.clearInterval(interval);
  }, [syncSheet]);

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseCsvToEmployees(text);
      if (parsed.length === 0) {
        showToast('No valid employee rows found in CSV');
        return;
      }
      const timeStr = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setEmployees(parsed);
      setLastSyncedAt(timeStr);
      setSourceLabel('csv');
      setSyncState('synced');
      setSyncError(null);
      saveCachedEmployees(parsed, timeStr);
      showToast(`Imported ${parsed.length} employees from CSV`);
    };
    reader.onerror = () => showToast('Failed to read CSV file');
    reader.readAsText(file);
  };

  const handleDownloadStandaloneHtml = () => {
    const a = document.createElement('a');
    a.href = './credit-employee-directory.html';
    a.download = 'Credit_Employee_Directory.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Downloading duplicate HTML webpage');
  };

  const filterOptions = useMemo(() => {
    const uniqueSorted = (vals: string[]) =>
      Array.from(new Set(vals.map((v) => v.trim()).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b)
      );
    return {
      roles: uniqueSorted(employees.map((e) => e.role)),
      states: uniqueSorted(employees.map((e) => e.state)),
      zones: uniqueSorted(employees.map((e) => e.zone)),
      managers: uniqueSorted(employees.map((e) => e.reportingName)),
    };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = employees.filter((e) => {
      if (roleFilter && e.role !== roleFilter) return false;
      if (stateFilter && e.state !== stateFilter) return false;
      if (zoneFilter && e.zone !== zoneFilter) return false;
      if (managerFilter && e.reportingName !== managerFilter) return false;
      if (q) {
        const hay = [
          e.name,
          e.empId,
          e.role,
          e.state,
          e.zone,
          e.homeState,
          e.cug,
          e.personal,
          e.email,
          e.reportingName,
          e.reportingId,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const av = (a[sortKey] || '').toLowerCase();
      const bv = (b[sortKey] || '').toLowerCase();
      if (sortKey === 'empId') {
        return sortAsc
          ? (parseInt(av, 10) || 0) - (parseInt(bv, 10) || 0)
          : (parseInt(bv, 10) || 0) - (parseInt(av, 10) || 0);
      }
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });
  }, [employees, searchQuery, roleFilter, stateFilter, zoneFilter, managerFilter, sortKey, sortAsc]);

  const roleSummaryText = useMemo(() => {
    const counts = new Map<string, number>();
    employees.forEach((e) => {
      if (e.role) counts.set(e.role, (counts.get(e.role) || 0) + 1);
    });
    if (counts.size === 0) return 'No roles loaded';
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([role, count]) => `${role}: ${count}`)
      .join(' · ');
  }, [employees]);

  const directReportsMap = useMemo(() => {
    const map = new Map<string, number>();
    employees.forEach((e) => {
      const key = e.reportingName.trim().toLowerCase();
      if (key) map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [employees]);

  const activeFiltersCount = [
    searchQuery.trim(),
    roleFilter,
    stateFilter,
    zoneFilter,
    managerFilter,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearchQuery('');
    setRoleFilter('');
    setStateFilter('');
    setZoneFilter('');
    setManagerFilter('');
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const jumpToDirectoryFilter = (patch: {
    role?: string;
    state?: string;
    zone?: string;
    manager?: string;
  }) => {
    clearFilters();
    if (patch.role) setRoleFilter(patch.role);
    if (patch.state) setStateFilter(patch.state);
    if (patch.zone) setZoneFilter(patch.zone);
    if (patch.manager) setManagerFilter(patch.manager);
    setNavSection('directory');
  };

  const pageMeta: Record<NavSection, { title: string; subtitle: string; gradient: string }> = {
    directory: {
      title: 'Employee Directory',
      subtitle: 'Search, filter, and inspect employee records across states and zones.',
      gradient: 'from-emerald-600 via-teal-600 to-indigo-600 dark:from-emerald-300 dark:via-teal-300 dark:to-sky-300',
    },
    analytics: {
      title: 'Workforce Analytics',
      subtitle: 'Colorful 3D headcount breakdowns computed live from the connected sheet.',
      gradient: 'from-indigo-600 via-violet-600 to-fuchsia-600 dark:from-indigo-300 dark:via-violet-300 dark:to-fuchsia-300',
    },
    managers: {
      title: 'Reporting Managers',
      subtitle: 'Expand any reporting manager to inspect direct reports and coverage.',
      gradient: 'from-sky-600 via-cyan-600 to-emerald-600 dark:from-sky-300 dark:via-cyan-300 dark:to-emerald-300',
    },
    transfers: {
      title: 'Zone Allotment History',
      subtitle: 'Employees with recorded existing and new zone allotment details.',
      gradient: 'from-amber-600 via-orange-600 to-rose-600 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300',
    },
  };

  const syncStatusLabel =
    syncState === 'syncing'
      ? 'Syncing sheet...'
      : syncState === 'error'
      ? employees.length > 0
        ? `Offline · Cached ${lastSyncedAt || ''}`
        : 'Sync unavailable'
      : lastSyncedAt
      ? `${sourceLabel === 'csv' ? 'Imported CSV' : 'Synced'} · ${lastSyncedAt}`
      : 'Connecting...';

  const renderSidebarContent = () => (
    <div className="relative flex h-full flex-col overflow-hidden bg-gradient-to-b from-[#071f1a] via-[#0b1b26] to-[#0a1322]">
      {/* Ambient floating color orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -left-10 w-44 h-44 rounded-full bg-emerald-500/20 blur-3xl animate-orb-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 -right-10 w-44 h-44 rounded-full bg-indigo-500/20 blur-3xl animate-orb-drift"
        style={{ animationDelay: '-4s' }}
      />

      {/* Brand */}
      <div className="relative z-10 px-5 py-5 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl icon-cube-3d bg-gradient-to-br from-emerald-400 via-teal-500 to-indigo-500 flex items-center justify-center text-white font-extrabold text-xs tracking-tight shrink-0 animate-gentle-float">
            CD
          </div>
          <span className="text-[15px] font-extrabold tracking-tight text-white whitespace-nowrap truncate">
            Credit Directory
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close menu"
          className="lg:hidden p-1.5 rounded-lg text-emerald-200/70 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex-1 px-3 py-5 space-y-1.5" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = navSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setNavSection(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                active
                  ? item.activeClass
                  : 'text-slate-200/75 hover:text-white hover:bg-white/[0.08] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 shrink-0 ${active ? item.iconColor : 'text-slate-300/70'}`} />
                {item.label}
              </span>
              {item.id === 'directory' && employees.length > 0 && (
                <span className="text-xs font-mono tabular-nums text-emerald-200/90">
                  {employees.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Utilities */}
      <div className="relative z-10 px-3 py-4 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-sky-200/85 hover:text-white hover:bg-white/[0.09] transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4 text-sky-400 shrink-0" />
          Import CSV Backup
        </button>
        <button
          type="button"
          onClick={handleDownloadStandaloneHtml}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-200/85 hover:text-white hover:bg-white/[0.09] transition-colors whitespace-nowrap shrink-0"
        >
          <FileCode2 className="w-4 h-4 text-amber-400 shrink-0" />
          Download Duplicate HTML
        </button>
        <button
          type="button"
          onClick={() => setIsDark((prev) => !prev)}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-violet-200/85 hover:text-white hover:bg-white/[0.09] transition-colors whitespace-nowrap shrink-0"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-300 shrink-0" />
          ) : (
            <Moon className="w-4 h-4 text-violet-300 shrink-0" />
          )}
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </button>
      </div>
    </div>
  );

  const kpiCards = [
    {
      label: 'Total Employees',
      value: employees.length || '—',
      sub:
        filteredEmployees.length === employees.length
          ? employees.length > 0
            ? 'Showing all records'
            : 'Awaiting sheet data'
          : `${filteredEmployees.length} matching filters`,
      icon: Users,
      stripe: 'from-emerald-400 via-teal-500 to-cyan-500',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600',
      valueColor: 'text-emerald-700 dark:text-emerald-300',
      delay: 0,
    },
    {
      label: 'Job Roles',
      value: filterOptions.roles.length || '—',
      sub: roleSummaryText,
      icon: Briefcase,
      stripe: 'from-indigo-400 via-violet-500 to-purple-500',
      iconBg: 'bg-gradient-to-br from-indigo-500 to-violet-600',
      valueColor: 'text-indigo-700 dark:text-indigo-300',
      delay: 60,
    },
    {
      label: 'States Covered',
      value: filterOptions.states.length || '—',
      sub: 'Operational states',
      icon: MapPin,
      stripe: 'from-amber-400 via-orange-500 to-rose-500',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600',
      valueColor: 'text-amber-700 dark:text-amber-300',
      delay: 120,
    },
    {
      label: 'Active Zones',
      value: filterOptions.zones.length || '—',
      sub: 'Across all regions',
      icon: Compass,
      stripe: 'from-fuchsia-400 via-pink-500 to-rose-500',
      iconBg: 'bg-gradient-to-br from-fuchsia-500 to-rose-600',
      valueColor: 'text-fuchsia-700 dark:text-fuchsia-300',
      delay: 180,
    },
  ];

  return (
    <div className="min-h-screen flex dashboard-canvas text-slate-900 dark:text-emerald-50">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleCsvUpload}
        className="hidden"
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/10 sticky top-0 h-screen shadow-xl">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#07110e]/70 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Glass Elevated Top Bar */}
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#081713]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-emerald-900/50 shadow-sm">
          <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open menu"
                className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 dark:text-emerald-200 hover:bg-slate-100 dark:hover:bg-emerald-900/40"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="hidden sm:inline text-slate-400 dark:text-emerald-200/45 whitespace-nowrap">
                  Credit Directory
                </span>
                <span className="hidden sm:inline text-slate-300 dark:text-emerald-800">/</span>
                <span className="font-bold text-slate-900 dark:text-white truncate">
                  {pageMeta[navSection].title}
                </span>
              </div>
              <span className="hidden md:inline text-slate-300 dark:text-emerald-800" aria-hidden="true">
                ·
              </span>
              <span
                className="hidden md:inline-flex items-center gap-1.5 text-xs font-mono tabular-nums whitespace-nowrap shrink-0 text-slate-600 dark:text-emerald-200/75"
                title={syncError || 'Google Sheets live connection status'}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    syncState === 'synced'
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                      : syncState === 'error'
                      ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]'
                      : 'bg-amber-500'
                  }`}
                />
                {syncStatusLabel}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (filteredEmployees.length === 0) {
                    showToast('No employee records to export');
                    return;
                  }
                  exportEmployeesToCsv(filteredEmployees);
                  showToast('CSV exported');
                }}
                className="btn-3d btn-3d-indigo inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
              <button
                type="button"
                onClick={syncSheet}
                disabled={syncState === 'syncing'}
                className="btn-3d btn-3d-emerald inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span>{syncState === 'syncing' ? 'Syncing' : 'Sync Now'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Colorful Page Heading */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1
                className={`text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r ${pageMeta[navSection].gradient} bg-clip-text text-transparent`}
              >
                {pageMeta[navSection].title}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-emerald-100/70">
                {pageMeta[navSection].subtitle}
              </p>
            </div>
            <div className="md:hidden text-xs font-mono tabular-nums text-slate-600 dark:text-emerald-200/75 flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  syncState === 'synced'
                    ? 'bg-emerald-500'
                    : syncState === 'error'
                    ? 'bg-rose-500'
                    : 'bg-amber-500'
                }`}
              />
              {syncStatusLabel}
            </div>
          </div>

          {/* Directory View */}
          {navSection === 'directory' && (
            <>
              {/* 4 Colorful 3D Tilt KPI Cards */}
              <section
                aria-label="Key metrics"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
              >
                {kpiCards.map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <Tilt3DCard
                      key={kpi.label}
                      intensity={8}
                      className="card-3d rounded-2xl animate-float-in-3d"
                    >
                      <div className={`h-1.5 w-full bg-gradient-to-r ${kpi.stripe}`} />
                      <div
                        className="p-5 flex items-start justify-between gap-4 relative z-10"
                        style={{ animationDelay: `${kpi.delay}ms` }}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-500 dark:text-emerald-200/65">
                            {kpi.label}
                          </div>
                          <div
                            className={`mt-1.5 text-3xl font-extrabold font-mono tabular-nums tracking-tight ${kpi.valueColor}`}
                          >
                            {kpi.value}
                          </div>
                          <div className="mt-1.5 text-xs text-slate-500 dark:text-emerald-200/60 truncate">
                            {kpi.sub}
                          </div>
                        </div>
                        <div
                          className={`w-12 h-12 rounded-2xl icon-cube-3d ${kpi.iconBg} text-white flex items-center justify-center shrink-0 animate-gentle-float`}
                          style={{ animationDelay: `${kpi.delay * 4}ms` }}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                      </div>
                    </Tilt3DCard>
                  );
                })}
              </section>

              {/* Elevated Filter Toolbar */}
              <section className="card-3d rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-2.5">
                  <div className="relative xl:col-span-2">
                    <Search className="w-4 h-4 text-teal-600/70 dark:text-emerald-300/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, Emp ID, phone, email, zone, manager..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-emerald-900/70 bg-white/90 dark:bg-[#091712] text-slate-900 dark:text-emerald-50 placeholder:text-slate-400 dark:placeholder:text-emerald-200/40 shadow-inner focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                    />
                  </div>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    aria-label="Filter by job role"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-emerald-900/70 bg-white/90 dark:bg-[#091712] text-slate-900 dark:text-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <option value="">All Job Roles</option>
                    {filterOptions.roles.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <select
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    aria-label="Filter by state"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-emerald-900/70 bg-white/90 dark:bg-[#091712] text-slate-900 dark:text-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <option value="">All States</option>
                    {filterOptions.states.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <select
                    value={zoneFilter}
                    onChange={(e) => setZoneFilter(e.target.value)}
                    aria-label="Filter by zone"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-emerald-900/70 bg-white/90 dark:bg-[#091712] text-slate-900 dark:text-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-500"
                  >
                    <option value="">All Zones</option>
                    {filterOptions.zones.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <select
                    value={managerFilter}
                    onChange={(e) => setManagerFilter(e.target.value)}
                    aria-label="Filter by reporting manager"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-emerald-900/70 bg-white/90 dark:bg-[#091712] text-slate-900 dark:text-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    <option value="">All Managers</option>
                    {filterOptions.managers.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-emerald-200/70">
                    <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-emerald-100">
                      {filteredEmployees.length} employee{filteredEmployees.length === 1 ? '' : 's'}
                    </span>
                    {activeFiltersCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="font-bold text-rose-600 dark:text-rose-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
                        >
                          Clear Filters ({activeFiltersCount})
                        </button>
                      </>
                    )}
                  </div>

                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#091712] border border-slate-200 dark:border-emerald-900/60 shadow-inner">
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                        viewMode === 'cards'
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md'
                          : 'text-slate-600 dark:text-emerald-200/70 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      3D Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                        viewMode === 'table'
                          ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md'
                          : 'text-slate-600 dark:text-emerald-200/70 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      Table
                    </button>
                  </div>
                </div>
              </section>

              {/* Loading Skeleton */}
              {syncState === 'syncing' && employees.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="card-3d rounded-2xl p-5 space-y-4 animate-pulse"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-emerald-900/50" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-emerald-900/50" />
                          <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-emerald-950" />
                        </div>
                      </div>
                      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-emerald-950">
                        <div className="h-3 w-full rounded bg-slate-100 dark:bg-emerald-950" />
                        <div className="h-3 w-4/5 rounded bg-slate-100 dark:bg-emerald-950" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : employees.length === 0 ? (
                /* Error / Initial Empty State */
                <section className="card-3d rounded-2xl border-dashed px-6 py-14 text-center">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {syncState === 'error' ? 'Unable to load Google Sheet' : 'No records loaded'}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-emerald-200/70 max-w-md mx-auto">
                    {syncError ||
                      'Ensure the connected Google Sheet is shared as "Anyone with the link can view", or import a CSV export below.'}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={syncSheet}
                      className="btn-3d btn-3d-emerald inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry Sync
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="btn-3d btn-3d-indigo inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import CSV
                    </button>
                  </div>
                </section>
              ) : filteredEmployees.length === 0 ? (
                <section className="card-3d rounded-2xl border-dashed px-6 py-12 text-center">
                  <p className="text-sm font-semibold text-slate-800 dark:text-emerald-50">
                    No employees match your current search or filters.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="btn-3d btn-3d-rose mt-4 px-4 py-2 rounded-xl text-xs font-bold"
                  >
                    Clear All Filters
                  </button>
                </section>
              ) : viewMode === 'cards' ? (
                /* 3D Animated Employee Cards Grid */
                <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredEmployees.map((emp, idx) => {
                    const telHref = safeTelHref(emp.cug || emp.personal);
                    const mailHref = safeMailtoHref(emp.email);
                    const stripe = getRoleStripeGradient(emp.role);
                    return (
                      <Tilt3DCard
                        key={`${emp.empId}-${emp.name}-${idx}`}
                        intensity={7}
                        onClick={() => setSelectedEmployee(emp)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedEmployee(emp);
                          }
                        }}
                        tabIndex={0}
                        role="button"
                        className="group card-3d rounded-2xl flex flex-col cursor-pointer animate-float-in-3d focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                      >
                        <div className={`h-1.5 w-full bg-gradient-to-r ${stripe}`} />
                        <div
                          className="p-5 flex flex-col gap-4 flex-1 relative z-10"
                          style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <div
                              className={`w-12 h-12 rounded-xl avatar-3d flex items-center justify-center text-sm font-extrabold shrink-0 ${getAvatarTone(
                                emp.name
                              )}`}
                            >
                              {getInitials(emp.name)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="text-[15px] font-extrabold text-slate-900 dark:text-white leading-snug truncate group-hover:text-teal-700 dark:group-hover:text-emerald-300 transition-colors">
                                {emp.name || 'Unnamed'}
                              </h3>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-emerald-200/70">
                                {emp.role && (
                                  <span className={`font-bold ${getRoleToneClass(emp.role)}`}>
                                    {emp.role}
                                  </span>
                                )}
                                {emp.role && emp.empId && <span aria-hidden="true">·</span>}
                                {emp.empId && (
                                  <span className="font-mono tabular-nums">ID {emp.empId}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <dl className="space-y-1.5 text-xs border-t border-slate-100 dark:border-emerald-950/90 pt-3">
                            <div className="flex items-baseline justify-between gap-3">
                              <dt className="text-slate-500 dark:text-emerald-200/55 shrink-0">
                                State / Zone
                              </dt>
                              <dd className="font-semibold text-slate-900 dark:text-emerald-50 text-right truncate">
                                {emp.state || '—'} · {emp.zone || '—'}
                              </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-3">
                              <dt className="text-slate-500 dark:text-emerald-200/55 shrink-0">
                                CUG
                              </dt>
                              <dd className="font-mono tabular-nums font-semibold text-slate-900 dark:text-emerald-50 text-right">
                                {emp.cug || '—'}
                              </dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-3">
                              <dt className="text-slate-500 dark:text-emerald-200/55 shrink-0">
                                Reporting To
                              </dt>
                              <dd className="font-semibold text-slate-900 dark:text-emerald-50 text-right truncate">
                                {emp.reportingName || '—'}
                              </dd>
                            </div>
                          </dl>

                          <div
                            className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 dark:border-emerald-950/90 mt-auto"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {telHref ? (
                              <a
                                href={telHref}
                                className="btn-3d btn-3d-emerald inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                Call
                              </a>
                            ) : (
                              <span className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium border border-slate-200 dark:border-emerald-950 text-slate-400 dark:text-emerald-200/30">
                                <Phone className="w-3.5 h-3.5" />
                                No Phone
                              </span>
                            )}
                            {mailHref ? (
                              <a
                                href={mailHref}
                                className="btn-3d btn-3d-indigo inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold"
                              >
                                <Mail className="w-3.5 h-3.5" />
                                Email
                              </a>
                            ) : (
                              <span className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium border border-slate-200 dark:border-emerald-950 text-slate-400 dark:text-emerald-200/30">
                                <Mail className="w-3.5 h-3.5" />
                                No Email
                              </span>
                            )}
                          </div>
                        </div>
                      </Tilt3DCard>
                    );
                  })}
                </section>
              ) : (
                /* Sortable 3D Elevated Table View */
                <section className="card-3d rounded-2xl overflow-hidden animate-float-in-3d">
                  <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-indigo-500 to-fuchsia-500" />
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-emerald-900/60 bg-slate-50/90 dark:bg-[#091712] text-left text-xs font-bold text-slate-600 dark:text-emerald-200/75">
                          {(
                            [
                              ['empId', 'Emp ID'],
                              ['name', 'Employee Name'],
                              ['role', 'Role'],
                              ['state', 'State'],
                              ['zone', 'Zone'],
                              ['homeState', 'Home State'],
                            ] as Array<[SortKey, string]>
                          ).map(([key, label]) => (
                            <th key={key} className="px-4 py-3.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => toggleSort(key)}
                                className="inline-flex items-center gap-1 hover:text-indigo-700 dark:hover:text-emerald-300 transition-colors"
                              >
                                {label}
                                <ArrowUpDown className="w-3 h-3 opacity-60" />
                              </button>
                            </th>
                          ))}
                          <th className="px-4 py-3.5 whitespace-nowrap">CUG Number</th>
                          <th className="px-4 py-3.5 whitespace-nowrap">Personal</th>
                          <th className="px-4 py-3.5 whitespace-nowrap">Email ID</th>
                          <th className="px-4 py-3.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleSort('reportingName')}
                              className="inline-flex items-center gap-1 hover:text-indigo-700 dark:hover:text-emerald-300 transition-colors"
                            >
                              Reporting Manager
                              <ArrowUpDown className="w-3 h-3 opacity-60" />
                            </button>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-emerald-950/80">
                        {filteredEmployees.map((emp, idx) => (
                          <tr
                            key={`${emp.empId}-${emp.name}-${idx}`}
                            onClick={() => setSelectedEmployee(emp)}
                            className="cursor-pointer hover:bg-indigo-50/45 dark:hover:bg-emerald-950/50 transition-colors"
                          >
                            <td className="px-4 py-2.5 font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-emerald-100 whitespace-nowrap">
                              {emp.empId || '—'}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                              {emp.name || '—'}
                            </td>
                            <td
                              className={`px-4 py-2.5 text-xs font-bold whitespace-nowrap ${getRoleToneClass(
                                emp.role
                              )}`}
                            >
                              {emp.role || '—'}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700 dark:text-emerald-100 whitespace-nowrap">
                              {emp.state || '—'}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700 dark:text-emerald-100 whitespace-nowrap">
                              {emp.zone || '—'}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600 dark:text-emerald-200/70 whitespace-nowrap">
                              {emp.homeState || '—'}
                            </td>
                            <td className="px-4 py-2.5 font-mono tabular-nums text-xs text-slate-700 dark:text-emerald-100 whitespace-nowrap">
                              {emp.cug || '—'}
                            </td>
                            <td className="px-4 py-2.5 font-mono tabular-nums text-xs text-slate-600 dark:text-emerald-200/70 whitespace-nowrap">
                              {emp.personal || '—'}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-emerald-200/75 whitespace-nowrap">
                              {emp.email || '—'}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700 dark:text-emerald-100 whitespace-nowrap">
                              {emp.reportingName || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}

          {navSection === 'analytics' && (
            <AnalyticsView
              employees={employees}
              onFilterByRole={(role) => jumpToDirectoryFilter({ role })}
              onFilterByState={(state) => jumpToDirectoryFilter({ state })}
              onFilterByZone={(zone) => jumpToDirectoryFilter({ zone })}
            />
          )}

          {navSection === 'managers' && (
            <ManagersView
              employees={employees}
              onSelectEmployee={setSelectedEmployee}
              onCopy={handleCopy}
            />
          )}

          {navSection === 'transfers' && (
            <TransfersView employees={employees} onSelectEmployee={setSelectedEmployee} />
          )}
        </main>
      </div>

      {/* Employee Detail Modal */}
      <EmployeeModal
        employee={selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
        onCopy={handleCopy}
        onFilterByManager={(manager) => jumpToDirectoryFilter({ manager })}
        directReportsCount={
          selectedEmployee
            ? directReportsMap.get(selectedEmployee.name.trim().toLowerCase()) || 0
            : 0
        }
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-xl animate-float-in-3d"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
