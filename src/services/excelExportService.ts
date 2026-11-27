import * as XLSX from 'xlsx';
import {
  ACTIVITY_SHEET_DEFINITIONS,
  EXCEL_FILENAME,
  registrationToManagedRow,
  type SheetExportableRegistration,
} from '../utils/spreadsheetSchema';

/**
 * Generates an Excel workbook with three formatted worksheets (Singing, Dance, Acting)
 * reflecting only real database registrations.
 */
export function buildRegistrationsWorkbook(
  registrations: SheetExportableRegistration[]
): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();

  for (const def of ACTIVITY_SHEET_DEFINITIONS) {
    const tabRecords = registrations
      .filter((r) => r.activity === def.activity)
      .sort((a, b) => a.submittedAtIso.localeCompare(b.submittedAtIso));

    const aoa: (string | number)[][] = [
      [...def.headers],
      ...tabRecords.map((record) => registrationToManagedRow(record)),
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(aoa);
    worksheet['!cols'] = def.columnWidths.map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(workbook, worksheet, def.tabName);
  }

  return workbook;
}

/**
 * Exports Freshers_Party_2026_Registrations.xlsx directly to the verified organiser's browser.
 */
export function downloadRegistrationsExcel(
  registrations: SheetExportableRegistration[]
): void {
  const workbook = buildRegistrationsWorkbook(registrations);
  XLSX.writeFile(workbook, EXCEL_FILENAME);
}
