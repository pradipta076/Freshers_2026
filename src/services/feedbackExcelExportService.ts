import * as XLSX from 'xlsx';
import {
  computeFeedbackAnalytics,
  getRatingDescription,
  type FeedbackRecord,
} from '../utils/feedbackLogic';
import { formatSubmittedAtForSheet } from '../utils/spreadsheetSchema';

export const FEEDBACK_EXCEL_FILENAME = 'UTKARSH_2026_Feedback_Report.xlsx';

/**
 * Neutralize spreadsheet formula prefixes (=, +, -, @) in untrusted visitor text
 * before writing to Excel cells (CSV/Excel formula injection guard).
 */
function sanitizeExcelCellText(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^[=+\-@]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

export function buildFeedbackWorkbook(records: readonly FeedbackRecord[]): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  const analytics = computeFeedbackAnalytics(records);

  // Sheet 1: Summary & Star Distribution
  const summaryRows: (string | number)[][] = [
    ['UTKARSH 2026 — Website Experience Feedback Summary', ''],
    ['Metric', 'Value'],
    ['Total Feedback Responses', analytics.totalResponses],
    [
      'Average Rating (out of 5)',
      analytics.averageOverallRating !== null ? analytics.averageOverallRating : 'N/A',
    ],
    ['5-Star Responses', `${analytics.fiveStarCount} (${analytics.fiveStarSharePercent}%)`],
    ['Responses with Written Notes', analytics.writtenCommentsCount],
    ['', ''],
    ['Star Distribution', 'Responses (%)'],
    ...analytics.starDistribution.map((row) => [
      `${row.star} Star (${getRatingDescription(row.star)})`,
      `${row.count} (${row.percent}%)`,
    ]),
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 34 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

  // Sheet 2: Individual Feedback Responses
  const responseHeaders = [
    'Submitted At',
    'Rating (1-5)',
    'Rating Label',
    'Visitor Name',
    'Experience Feedback',
  ];

  const responseRows: (string | number)[][] = records.map((item) => [
    formatSubmittedAtForSheet(item.createdAtIso) || 'Pending',
    item.overallRating,
    getRatingDescription(item.overallRating),
    sanitizeExcelCellText(item.name) || 'Anonymous',
    sanitizeExcelCellText(item.comment),
  ]);

  const responsesSheet = XLSX.utils.aoa_to_sheet([responseHeaders, ...responseRows]);
  responsesSheet['!cols'] = [
    { wch: 22 },
    { wch: 14 },
    { wch: 18 },
    { wch: 24 },
    { wch: 58 },
  ];
  XLSX.utils.book_append_sheet(workbook, responsesSheet, 'Feedback Responses');

  return workbook;
}

export function downloadFeedbackExcel(records: readonly FeedbackRecord[]): void {
  const workbook = buildFeedbackWorkbook(records);
  XLSX.writeFile(workbook, FEEDBACK_EXCEL_FILENAME);
}
