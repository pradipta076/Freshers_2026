import type { ActivityId } from '../config/eventConfig';
import { clearWorkspaceAccessToken } from '../lib/firebase';
import {
  ACTIVITY_SHEET_DEFINITIONS,
  computeTabUpsertPlan,
  MANAGED_COLUMN_RANGE,
  SPREADSHEET_TITLE,
  type SheetExportableRegistration,
} from '../utils/spreadsheetSchema';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3/files';

export class WorkspaceAuthExpiredError extends Error {
  constructor(message = 'Your Google Sheets permission has expired or been revoked. Please sign in again to reconnect.') {
    super(message);
    this.name = 'WorkspaceAuthExpiredError';
  }
}

export interface TabSyncStats {
  tabName: 'Singing' | 'Dance' | 'Acting';
  added: number;
  updated: number;
  unchanged: number;
  totalInDb: number;
}

export interface GoogleSheetsSyncResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  createdNewSpreadsheet: boolean;
  movedToFolder: boolean;
  folderWarning?: string;
  totalAdded: number;
  totalUpdated: number;
  totalUnchanged: number;
  byActivity: Record<ActivityId, TabSyncStats>;
  syncedAtIso: string;
}

async function workspaceFetchJson<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  if (response.status === 401 || response.status === 403) {
    // Token expired, revoked, or missing required scope — clear immediately
    clearWorkspaceAccessToken();
    throw new WorkspaceAuthExpiredError();
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      detail = errBody?.error?.message ?? '';
    } catch {
      // ignore non-json body
    }
    throw new Error(
      detail
        ? `Google Sheets API error (${response.status}): ${detail}`
        : `Google Sheets API request failed with status ${response.status}.`
    );
  }

  return (await response.json()) as T;
}

interface SpreadsheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl: string;
  sheets?: Array<{
    properties?: {
      sheetId?: number;
      title?: string;
    };
  }>;
}

async function fetchSpreadsheetMetadata(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetMetadata> {
  const fields = encodeURIComponent('spreadsheetId,spreadsheetUrl,sheets.properties(sheetId,title)');
  return workspaceFetchJson<SpreadsheetMetadata>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=${fields}`,
    accessToken
  );
}

async function createManagedSpreadsheet(
  accessToken: string
): Promise<SpreadsheetMetadata> {
  const body = {
    properties: {
      title: SPREADSHEET_TITLE,
    },
    sheets: ACTIVITY_SHEET_DEFINITIONS.map((def, index) => ({
      properties: {
        title: def.tabName,
        index,
        gridProperties: {
          frozenRowCount: 1,
        },
      },
    })),
  };

  return workspaceFetchJson<SpreadsheetMetadata>(SHEETS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

async function moveSpreadsheetToFolder(
  spreadsheetId: string,
  driveFolderId: string,
  accessToken: string
): Promise<{ moved: boolean; warning?: string }> {
  try {
    const fileInfo = await workspaceFetchJson<{ parents?: string[] }>(
      `${DRIVE_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=parents`,
      accessToken
    );
    const previousParents = (fileInfo.parents ?? []).join(',');
    const params = new URLSearchParams({
      addParents: driveFolderId,
      fields: 'id,parents',
    });
    if (previousParents) {
      params.set('removeParents', previousParents);
    }

    await workspaceFetchJson(
      `${DRIVE_API_BASE}/${encodeURIComponent(spreadsheetId)}?${params.toString()}`,
      accessToken,
      { method: 'PATCH', body: JSON.stringify({}) }
    );
    return { moved: true };
  } catch (error) {
    if (error instanceof WorkspaceAuthExpiredError) {
      throw error;
    }
    return {
      moved: false,
      warning:
        'Spreadsheet synced in your Google Drive, but could not be moved into the specified Folder ID (verify the folder exists and is accessible).',
    };
  }
}

async function ensureManagedTabsExist(
  spreadsheet: SpreadsheetMetadata,
  accessToken: string
): Promise<void> {
  const existingTitles = new Set(
    (spreadsheet.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t))
  );

  const missingTabs = ACTIVITY_SHEET_DEFINITIONS.filter(
    (def) => !existingTitles.has(def.tabName)
  );

  if (missingTabs.length === 0) return;

  // Non-destructive: ONLY adds missing managed tabs; never deletes or renames existing tabs
  await workspaceFetchJson(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheet.spreadsheetId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: missingTabs.map((def) => ({
          addSheet: {
            properties: {
              title: def.tabName,
              gridProperties: {
                frozenRowCount: 1,
              },
            },
          },
        })),
      }),
    }
  );
}

/**
 * Non-destructive, duplicate-safe synchronisation to Google Sheets.
 * Touches ONLY columns A:N inside the three designated tabs (Singing, Dance, Acting).
 * Never overwrites unrelated tabs or extra columns (O+).
 */
export async function syncRegistrationsToGoogleSheets(params: {
  accessToken: string;
  registrations: SheetExportableRegistration[];
  existingSpreadsheetId?: string;
  driveFolderId?: string;
}): Promise<GoogleSheetsSyncResult> {
  const { accessToken, registrations } = params;
  const trimmedSpreadsheetId = (params.existingSpreadsheetId ?? '').trim();
  const trimmedFolderId = (params.driveFolderId ?? '').trim();

  let spreadsheet: SpreadsheetMetadata;
  let createdNewSpreadsheet = false;
  let movedToFolder = false;
  let folderWarning: string | undefined;

  if (trimmedSpreadsheetId) {
    spreadsheet = await fetchSpreadsheetMetadata(trimmedSpreadsheetId, accessToken);
    await ensureManagedTabsExist(spreadsheet, accessToken);
  } else {
    spreadsheet = await createManagedSpreadsheet(accessToken);
    createdNewSpreadsheet = true;

    if (trimmedFolderId) {
      const moveResult = await moveSpreadsheetToFolder(
        spreadsheet.spreadsheetId,
        trimmedFolderId,
        accessToken
      );
      movedToFolder = moveResult.moved;
      folderWarning = moveResult.warning;
    }
  }

  let totalAdded = 0;
  let totalUpdated = 0;
  let totalUnchanged = 0;

  const byActivity: Record<ActivityId, TabSyncStats> = {
    singing: { tabName: 'Singing', added: 0, updated: 0, unchanged: 0, totalInDb: 0 },
    dance: { tabName: 'Dance', added: 0, updated: 0, unchanged: 0, totalInDb: 0 },
    acting: { tabName: 'Acting', added: 0, updated: 0, unchanged: 0, totalInDb: 0 },
  };

  for (const def of ACTIVITY_SHEET_DEFINITIONS) {
    const tabRecords = registrations.filter((r) => r.activity === def.activity);
    const managedTabRange = `'${def.tabName}'!${MANAGED_COLUMN_RANGE}`;

    const readResult = await workspaceFetchJson<{ values?: unknown[][] }>(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheet.spreadsheetId)}/values/${encodeURIComponent(managedTabRange)}?majorDimension=ROWS`,
      accessToken
    );

    const existingRows = readResult.values ?? [];
    const plan = computeTabUpsertPlan(existingRows, tabRecords, def.headers);

    // 1. Batch-update header (if missing/outdated) and changed rows strictly within A:N
    const batchData: Array<{ range: string; values: (string | number)[][] }> = [];
    if (plan.needsHeaderWrite) {
      batchData.push({
        range: `'${def.tabName}'!A1:N1`,
        values: [[...def.headers]],
      });
    }
    for (const upd of plan.updates) {
      batchData.push({
        range: `'${def.tabName}'!A${upd.rowNumber}:N${upd.rowNumber}`,
        values: [upd.values],
      });
    }

    if (batchData.length > 0) {
      await workspaceFetchJson(
        `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheet.spreadsheetId)}/values:batchUpdate`,
        accessToken,
        {
          method: 'POST',
          body: JSON.stringify({
            valueInputOption: 'USER_ENTERED',
            data: batchData,
          }),
        }
      );
    }

    // 2. Append strictly new Registration IDs inside A:N
    if (plan.appends.length > 0) {
      await workspaceFetchJson(
        `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheet.spreadsheetId)}/values/${encodeURIComponent(managedTabRange)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
        accessToken,
        {
          method: 'POST',
          body: JSON.stringify({
            majorDimension: 'ROWS',
            values: plan.appends,
          }),
        }
      );
    }

    const added = plan.appends.length;
    const updated = plan.updates.length;
    const unchanged = plan.unchangedCount;

    totalAdded += added;
    totalUpdated += updated;
    totalUnchanged += unchanged;

    byActivity[def.activity] = {
      tabName: def.tabName,
      added,
      updated,
      unchanged,
      totalInDb: tabRecords.length,
    };
  }

  return {
    spreadsheetId: spreadsheet.spreadsheetId,
    spreadsheetUrl:
      spreadsheet.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${spreadsheet.spreadsheetId}/edit`,
    createdNewSpreadsheet,
    movedToFolder,
    folderWarning,
    totalAdded,
    totalUpdated,
    totalUnchanged,
    byActivity,
    syncedAtIso: new Date().toISOString(),
  };
}
