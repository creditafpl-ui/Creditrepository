export interface Employee {
  slNo: string;
  role: string;
  state: string;
  zone: string;
  homeState: string;
  empId: string;
  name: string;
  cug: string;
  personal: string;
  email: string;
  reportingId: string;
  reportingName: string;
  reportingEmail: string;
  existingZone: string;
  existingDate: string;
  newZone: string;
  newDate: string;
}

export type SyncState = 'idle' | 'connecting' | 'syncing' | 'synced' | 'error';

export type ViewMode = 'cards' | 'table';

export type NavSection = 'directory' | 'analytics' | 'managers' | 'transfers';

export type WorkspaceTab = 'overview' | 'cards' | 'table' | 'hierarchy';

export interface FilterState {
  query: string;
  role: string;
  state: string;
  zone: string;
  manager: string;
  starredOnly: boolean;
}

export function getEmployeeKey(emp: Employee): string {
  return emp.empId || emp.email || `${emp.name}-${emp.state}-${emp.zone}`;
}

export type SortKey =
  | 'empId'
  | 'name'
  | 'role'
  | 'state'
  | 'zone'
  | 'homeState'
  | 'reportingName';

export interface SheetConfig {
  sheetId: string;
  sheetName: string;
  autoSyncMs: number;
}
