import type { ActivityId } from '../config/eventConfig';
import type { TeamMemberEntry } from './registrationValidation';

export const SPREADSHEET_TITLE = "Freshers' Party 2026 – Registrations";
export const EXCEL_FILENAME = 'Freshers_Party_2026_Registrations.xlsx';

/**
 * Strictly managed 14-column range (A through N) per designated tab.
 * Sync never writes outside columns A:N and never touches unrelated tabs.
 */
export const MANAGED_COLUMN_RANGE = 'A:N';
export const MANAGED_COLUMN_COUNT = 14;

export interface ActivitySheetDefinition {
  activity: ActivityId;
  tabName: 'Singing' | 'Dance' | 'Acting';
  headers: readonly string[];
  columnWidths: readonly number[];
}

const COMMON_HEADERS = [
  'Registration ID',
  'Submitted At',
  'Participation Type',
  'Participant / Leader Name',
  'Mobile Number',
  'Email ID',
  'Team Name',
  'Team Leader Email',
  'Team Members (Name & Email)',
  'Total Participants',
] as const;

export const ACTIVITY_SHEET_DEFINITIONS: readonly ActivitySheetDefinition[] = [
  {
    activity: 'singing',
    tabName: 'Singing',
    headers: [
      ...COMMON_HEADERS,
      'Song / Track Name',
      'Song Language',
      'Performance Notes',
      'Audio Submission Required',
    ],
    columnWidths: [18, 22, 16, 26, 16, 28, 22, 28, 44, 16, 26, 18, 36, 22],
  },
  {
    activity: 'dance',
    tabName: 'Dance',
    headers: [
      ...COMMON_HEADERS,
      'Song / Track Name',
      'Song Language / Style',
      'Performance Notes',
      'Audio Submission Required',
    ],
    columnWidths: [18, 22, 16, 26, 16, 28, 22, 28, 44, 16, 26, 20, 36, 22],
  },
  {
    activity: 'acting',
    tabName: 'Acting',
    headers: [
      ...COMMON_HEADERS,
      'Performance Title',
      'Performance Type',
      'Performance Description',
      'Audio Submission Required',
    ],
    columnWidths: [18, 22, 16, 26, 16, 28, 22, 28, 44, 16, 26, 18, 44, 22],
  },
] as const;

export interface SheetExportableRegistration {
  registrationId: string;
  activity: ActivityId;
  participationType: 'solo' | 'group';
  studentName: string;
  contactNumber: string;
  email: string;
  teamName: string;
  teamLeaderName: string;
  teamLeaderEmail: string;
  teamMembers: TeamMemberEntry[];
  participantCount: number;
  songName: string;
  songLanguage: string;
  performanceTitle: string;
  performanceType: string;
  performanceDescription: string;
  requiresSeparateAudioSubmission: boolean;
  submittedAtIso: string;
}

export function formatSubmittedAtForSheet(isoString: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatTeamMembersCell(members: TeamMemberEntry[]): string {
  if (!members || members.length === 0) return '';
  return members
    .map((m) => (m.email ? `${m.name} (${m.email})` : m.name))
    .join('; ');
}

export function registrationToManagedRow(
  record: SheetExportableRegistration
): (string | number)[] {
  const isGroup = record.participationType === 'group';
  const common: (string | number)[] = [
    record.registrationId,
    formatSubmittedAtForSheet(record.submittedAtIso),
    isGroup ? 'Group' : 'Solo',
    isGroup ? record.teamLeaderName || record.studentName : record.studentName,
    record.contactNumber,
    record.email,
    isGroup ? record.teamName : '',
    isGroup ? record.teamLeaderEmail : '',
    isGroup ? formatTeamMembersCell(record.teamMembers) : '',
    record.participantCount,
  ];

  const activityCols: (string | number)[] =
    record.activity === 'acting'
      ? [
          record.performanceTitle,
          record.performanceType,
          record.performanceDescription,
          record.requiresSeparateAudioSubmission ? 'Yes' : 'No',
        ]
      : [
          record.songName,
          record.songLanguage,
          record.performanceDescription,
          record.requiresSeparateAudioSubmission ? 'Yes' : 'No',
        ];

  const row = [...common, ...activityCols];
  // Guarantee exact 14-column alignment (A:N)
  return row.slice(0, MANAGED_COLUMN_COUNT);
}

export interface UpsertRowUpdate {
  rowNumber: number; // 1-indexed spreadsheet row
  values: (string | number)[];
}

export interface TabUpsertPlan {
  needsHeaderWrite: boolean;
  updates: UpsertRowUpdate[];
  appends: (string | number)[][];
  unchangedCount: number;
}

function normalizeCellValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function rowsAreEqual(
  existingRow: unknown[],
  nextRow: (string | number)[]
): boolean {
  for (let i = 0; i < MANAGED_COLUMN_COUNT; i += 1) {
    if (normalizeCellValue(existingRow[i]) !== normalizeCellValue(nextRow[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Computes a duplicate-safe, non-destructive upsert plan for a single managed tab.
 * Matches existing rows strictly by Column A (Registration ID).
 * Never clears unrelated rows or writes outside columns A:N.
 */
export function computeTabUpsertPlan(
  existingRows: unknown[][],
  records: SheetExportableRegistration[],
  expectedHeaders: readonly string[]
): TabUpsertPlan {
  const headerRow = existingRows[0] ?? [];
  const needsHeaderWrite =
    existingRows.length === 0 ||
    expectedHeaders.some(
      (header, idx) => normalizeCellValue(headerRow[idx]) !== normalizeCellValue(header)
    );

  // Map Registration ID -> first matching 1-indexed row number (skip row 1 header)
  const existingRowIndexById = new Map<string, { rowNumber: number; cells: unknown[] }>();
  for (let i = 1; i < existingRows.length; i += 1) {
    const row = existingRows[i] ?? [];
    const regId = normalizeCellValue(row[0]);
    if (regId && !existingRowIndexById.has(regId)) {
      existingRowIndexById.set(regId, { rowNumber: i + 1, cells: row });
    }
  }

  const updates: UpsertRowUpdate[] = [];
  const appends: (string | number)[][] = [];
  let unchangedCount = 0;

  // Sort oldest-first so appended rows appear chronologically in the sheet
  const sortedRecords = [...records].sort((a, b) =>
    a.submittedAtIso.localeCompare(b.submittedAtIso)
  );

  for (const record of sortedRecords) {
    const nextRow = registrationToManagedRow(record);
    const existingMatch = existingRowIndexById.get(record.registrationId);

    if (!existingMatch) {
      appends.push(nextRow);
    } else if (!rowsAreEqual(existingMatch.cells, nextRow)) {
      updates.push({ rowNumber: existingMatch.rowNumber, values: nextRow });
    } else {
      unchangedCount += 1;
    }
  }

  return {
    needsHeaderWrite,
    updates,
    appends,
    unchangedCount,
  };
}
