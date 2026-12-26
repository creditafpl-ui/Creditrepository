import type { Employee, SheetConfig } from '../types/employee';

export const DEFAULT_SHEET_CONFIG: SheetConfig = {
  sheetId: '1IpJ1OH6ASAVritMhcaacPpysmKkilNYi7bmJwWSd_MA',
  sheetName: 'Data',
  autoSyncMs: 60_000,
};

const CACHE_KEY = 'credit_dir_cache_v1';

interface GvizCell {
  v?: string | number | boolean | null;
  f?: string | null;
}

interface GvizRow {
  c?: Array<GvizCell | null>;
}

interface GvizResponse {
  status?: string;
  table?: {
    cols?: Array<{ label?: string }>;
    rows?: GvizRow[];
  };
}

declare global {
  interface Window {
    [key: string]: unknown;
  }
}

export function cleanVal(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

export function getInitials(name: string): string {
  if (!name) return 'NA';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase();
}

const AVATAR_TONES = [
  'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
  'bg-gradient-to-br from-indigo-500 to-violet-600 text-white',
  'bg-gradient-to-br from-sky-500 to-blue-600 text-white',
  'bg-gradient-to-br from-amber-500 to-orange-600 text-white',
  'bg-gradient-to-br from-rose-500 to-pink-600 text-white',
  'bg-gradient-to-br from-cyan-500 to-teal-600 text-white',
  'bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white',
];

export function getAvatarTone(seed: string): string {
  let hash = 0;
  const str = seed || '';
  for (let i = 0; i < str.length; i += 1) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function getRoleStripeGradient(role: string): string {
  const r = (role || '').toUpperCase();
  if (r.includes('ZCM')) return 'from-emerald-400 via-teal-500 to-cyan-500';
  if (r.includes('SCM')) return 'from-blue-500 via-indigo-500 to-violet-500';
  if (r.includes('RCM')) return 'from-amber-400 via-orange-500 to-rose-500';
  if (r.includes('ACM')) return 'from-fuchsia-500 via-purple-500 to-indigo-500';
  return 'from-teal-400 via-sky-500 to-indigo-500';
}

export function safeTelHref(phone: string): string | null {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned.length >= 3 ? `tel:${cleaned}` : null;
}

export function safeMailtoHref(email: string): string | null {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? `mailto:${trimmed}` : null;
}

export function getRoleToneClass(role: string): string {
  const r = (role || '').toUpperCase();
  if (r.includes('ZCM')) return 'text-emerald-700 dark:text-emerald-300';
  if (r.includes('SCM')) return 'text-indigo-700 dark:text-indigo-300';
  if (r.includes('RCM')) return 'text-amber-700 dark:text-amber-300';
  if (r.includes('ACM')) return 'text-fuchsia-700 dark:text-fuchsia-300';
  return 'text-teal-700 dark:text-teal-300';
}

function mapColumns(headers: string[]) {
  const cols = headers.map((h) => h.toLowerCase().trim());
  const findIdx = (...patterns: string[]) =>
    cols.findIndex((c) => patterns.some((p) => c.includes(p)));
  const exactIdx = (target: string) => cols.findIndex((c) => c === target);

  return {
    slNo: findIdx('sl') !== -1 ? findIdx('sl') : 0,
    role: findIdx('job role', 'role') !== -1 ? findIdx('job role', 'role') : 1,
    state: findIdx('state name') !== -1 ? findIdx('state name') : 2,
    zone: exactIdx('zone') !== -1 ? exactIdx('zone') : 3,
    homeState: findIdx('home state') !== -1 ? findIdx('home state') : 4,
    empId: findIdx('scm emp id', 'emp id') !== -1 ? findIdx('scm emp id', 'emp id') : 5,
    name: findIdx('employee name', 'name') !== -1 ? findIdx('employee name', 'name') : 6,
    cug: findIdx('cug') !== -1 ? findIdx('cug') : 7,
    personal: findIdx('personal') !== -1 ? findIdx('personal') : 8,
    email: exactIdx('mail id') !== -1 ? exactIdx('mail id') : 9,
    reportingId: findIdx('reporting emp id') !== -1 ? findIdx('reporting emp id') : 10,
    reportingName: findIdx('reporting name') !== -1 ? findIdx('reporting name') : 11,
    reportingEmail: findIdx('reporting mail') !== -1 ? findIdx('reporting mail') : 12,
    existingZone: exactIdx('existing zone') !== -1 ? exactIdx('existing zone') : 13,
    existingDate:
      findIdx('existing zone allotment') !== -1 ? findIdx('existing zone allotment') : 14,
    newZone: exactIdx('new zone') !== -1 ? exactIdx('new zone') : 15,
    newDate: findIdx('new zone allotment') !== -1 ? findIdx('new zone allotment') : 16,
  };
}

function parseGvizResponse(res: GvizResponse): Employee[] {
  const table = res.table;
  if (!table) return [];

  const headers = (table.cols || []).map((c) => cleanVal(c.label));
  const rows = table.rows || [];
  const idx = mapColumns(headers);

  const cell = (row: GvizRow, colIdx: number): string => {
    if (colIdx < 0 || !row.c || !row.c[colIdx]) return '';
    const c = row.c[colIdx];
    if (!c) return '';
    return cleanVal(c.f !== undefined && c.f !== null ? c.f : c.v);
  };

  const parsed: Employee[] = [];
  for (const r of rows) {
    const name = cell(r, idx.name);
    const empId = cell(r, idx.empId);
    if (!name && !empId) continue;
    if (name.toLowerCase() === 'employee name') continue;

    parsed.push({
      slNo: cell(r, idx.slNo),
      role: cell(r, idx.role),
      state: cell(r, idx.state),
      zone: cell(r, idx.zone),
      homeState: cell(r, idx.homeState),
      empId,
      name,
      cug: cell(r, idx.cug),
      personal: cell(r, idx.personal),
      email: cell(r, idx.email),
      reportingId: cell(r, idx.reportingId),
      reportingName: cell(r, idx.reportingName),
      reportingEmail: cell(r, idx.reportingEmail),
      existingZone: cell(r, idx.existingZone),
      existingDate: cell(r, idx.existingDate),
      newZone: cell(r, idx.newZone),
      newDate: cell(r, idx.newDate),
    });
  }
  return parsed;
}

export function fetchSheetViaJsonp(config: SheetConfig = DEFAULT_SHEET_CONFIG): Promise<Employee[]> {
  return new Promise((resolve, reject) => {
    const cbName = `__creditGvizCb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const scriptId = 'credit-gviz-jsonp-script';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    let settled = false;
    const cleanup = () => {
      try {
        delete window[cbName];
      } catch {
        window[cbName] = undefined;
      }
      const el = document.getElementById(scriptId);
      if (el) el.remove();
    };

    const timeout = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Sync timed out. Verify sheet sharing permissions.'));
    }, 15000);

    window[cbName] = (response: unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      cleanup();

      try {
        const res = response as GvizResponse;
        if (!res || res.status !== 'ok') {
          throw new Error('Google Sheet returned an error status.');
        }
        resolve(parseGvizResponse(res));
      } catch (err) {
        reject(
          err instanceof Error
            ? err
            : new Error('Unable to parse Google Sheet response.')
        );
      }
    };

    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
      config.sheetId
    )}/gviz/tq?tqx=out:json;responseHandler:${cbName}&sheet=${encodeURIComponent(
      config.sheetName
    )}&_=${Date.now()}`;
    script.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      cleanup();
      reject(
        new Error(
          'Could not reach Google Sheets. Ensure internet access and "Anyone with the link can view" sharing.'
        )
      );
    };
    document.head.appendChild(script);
  });
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      if (ch === '\r') i += 1;
    } else if (ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function parseCsvToEmployees(csvText: string): Employee[] {
  const rows = parseCsvRows(csvText).filter((r) => r.some((cell) => cell.trim() !== ''));
  if (rows.length < 2) return [];

  const idx = mapColumns(rows[0]);
  const parsed: Employee[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    const get = (col: number) => (col >= 0 && col < r.length ? cleanVal(r[col]) : '');
    const name = get(idx.name);
    const empId = get(idx.empId);
    if (!name && !empId) continue;
    if (name.toLowerCase() === 'employee name') continue;

    parsed.push({
      slNo: get(idx.slNo),
      role: get(idx.role),
      state: get(idx.state),
      zone: get(idx.zone),
      homeState: get(idx.homeState),
      empId,
      name,
      cug: get(idx.cug),
      personal: get(idx.personal),
      email: get(idx.email),
      reportingId: get(idx.reportingId),
      reportingName: get(idx.reportingName),
      reportingEmail: get(idx.reportingEmail),
      existingZone: get(idx.existingZone),
      existingDate: get(idx.existingDate),
      newZone: get(idx.newZone),
      newDate: get(idx.newDate),
    });
  }
  return parsed;
}

export async function fetchSheetEmployees(
  config: SheetConfig = DEFAULT_SHEET_CONFIG
): Promise<Employee[]> {
  try {
    return await fetchSheetViaJsonp(config);
  } catch (jsonpErr) {
    try {
      const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
        config.sheetId
      )}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(config.sheetName)}&_=${Date.now()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const csv = await res.text();
      const employees = parseCsvToEmployees(csv);
      if (employees.length > 0) return employees;
      throw jsonpErr;
    } catch {
      throw jsonpErr;
    }
  }
}

export function saveCachedEmployees(employees: Employee[], syncedAt: string): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ employees, syncedAt }));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCachedEmployees(): { employees: Employee[]; syncedAt: string } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { employees?: Employee[]; syncedAt?: string };
    if (Array.isArray(parsed.employees) && parsed.employees.length > 0 && parsed.syncedAt) {
      return { employees: parsed.employees, syncedAt: parsed.syncedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function exportEmployeesToCsv(employees: Employee[]): void {
  const headers = [
    'SL. No',
    'Job Role',
    'State Name',
    'Zone',
    'Home State',
    'SCM Emp ID',
    'Employee Name',
    'SCM CUG number',
    'SCM Personal number',
    'Mail id',
    'Reporting Emp ID',
    'Reporting Name',
    'Reporting Mail ID',
    'Existing Zone',
    'Existing zone allotment date',
    'New zone',
    'New zone allotment date',
  ];
  const esc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
  const rows = employees.map((e, i) =>
    [
      e.slNo || String(i + 1),
      e.role,
      e.state,
      e.zone,
      e.homeState,
      e.empId,
      e.name,
      e.cug,
      e.personal,
      e.email,
      e.reportingId,
      e.reportingName,
      e.reportingEmail,
      e.existingZone,
      e.existingDate,
      e.newZone,
      e.newDate,
    ]
      .map(esc)
      .join(',')
  );
  const csv = [headers.map(esc).join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Credit_Employee_Directory_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
