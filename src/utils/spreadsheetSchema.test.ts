import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  ACTIVITY_SHEET_DEFINITIONS,
  computeTabUpsertPlan,
  MANAGED_COLUMN_COUNT,
  registrationToManagedRow,
  type SheetExportableRegistration,
} from './spreadsheetSchema';
import {
  computeCanonicalParticipantCount,
  normalizeNonLeaderTeamMembers,
} from './registrationValidation';
import { buildRegistrationsWorkbook } from '../services/excelExportService';

const sampleSingingSolo: SheetExportableRegistration = {
  registrationId: 'FP26-SIN-0001',
  activity: 'singing',
  participationType: 'solo',
  studentName: 'Aarav Sharma',
  contactNumber: '9876543210',
  email: 'aarav@example.com',
  teamName: '',
  teamLeaderName: '',
  teamLeaderEmail: '',
  teamMembers: [],
  participantCount: 1,
  songName: 'Tum Hi Ho',
  songLanguage: 'Hindi',
  performanceTitle: '',
  performanceType: '',
  performanceDescription: 'Acoustic intro',
  requiresSeparateAudioSubmission: true,
  submittedAtIso: '2026-11-28T05:30:00.000Z',
};

const sampleDanceGroup: SheetExportableRegistration = {
  registrationId: 'FP26-DAN-0001',
  activity: 'dance',
  participationType: 'group',
  studentName: 'Ananya Das',
  contactNumber: '9123456789',
  email: 'ananya@example.com',
  teamName: 'Rhythm Sparks',
  teamLeaderName: 'Ananya Das',
  teamLeaderEmail: 'ananya@example.com',
  teamMembers: [
    { name: 'Rohan Patel', email: 'rohan@example.com' },
    { name: 'Meera Nair', email: 'meera@example.com' },
  ],
  participantCount: 3,
  songName: 'Rangabati Fusion',
  songLanguage: 'Odia',
  performanceTitle: '',
  performanceType: '',
  performanceDescription: 'High-energy folk fusion',
  requiresSeparateAudioSubmission: true,
  submittedAtIso: '2026-11-28T06:00:00.000Z',
};

const sampleActingSolo: SheetExportableRegistration = {
  registrationId: 'FP26-ACT-0001',
  activity: 'acting',
  participationType: 'solo',
  studentName: 'Kabir Verma',
  contactNumber: '9988776655',
  email: 'kabir@example.com',
  teamName: '',
  teamLeaderName: '',
  teamLeaderEmail: '',
  teamMembers: [],
  participantCount: 1,
  songName: '',
  songLanguage: '',
  performanceTitle: 'First Day Jitters',
  performanceType: 'Monologue',
  performanceDescription: 'A humorous monologue about arriving on campus for the first time.',
  requiresSeparateAudioSubmission: false,
  submittedAtIso: '2026-11-28T06:15:00.000Z',
};

test('all three managed activity tabs fit strictly inside 14 columns (A:N)', () => {
  assert.equal(ACTIVITY_SHEET_DEFINITIONS.length, 3);
  for (const def of ACTIVITY_SHEET_DEFINITIONS) {
    assert.equal(
      def.headers.length,
      MANAGED_COLUMN_COUNT,
      `${def.tabName} headers must have exactly ${MANAGED_COLUMN_COUNT} columns`
    );
    assert.equal(def.columnWidths.length, MANAGED_COLUMN_COUNT);
  }
  assert.equal(registrationToManagedRow(sampleSingingSolo).length, 14);
  assert.equal(registrationToManagedRow(sampleDanceGroup).length, 14);
  assert.equal(registrationToManagedRow(sampleActingSolo).length, 14);
});

test('canonical participant count never double-counts the team leader', () => {
  assert.equal(computeCanonicalParticipantCount('solo', []), 1);
  assert.equal(
    computeCanonicalParticipantCount(
      'group',
      [
        { name: 'Ananya Das', email: 'ananya@example.com' }, // accidental duplicate of leader!
        { name: 'Rohan Patel', email: 'rohan@example.com' },
        { name: 'Rohan Duplicate', email: 'ROHAN@example.com' }, // duplicate member
        { name: 'Meera Nair', email: 'meera@example.com' },
      ],
      'ananya@example.com'
    ),
    3 // 1 leader + 2 unique non-leader members
  );

  const cleaned = normalizeNonLeaderTeamMembers(
    [
      { name: 'Leader', email: 'leader@example.com' },
      { name: 'Member A', email: 'a@example.com' },
      { name: 'Member B', email: '' },
      { name: 'Member C', email: '' },
    ],
    'leader@example.com'
  );
  assert.deepEqual(cleaned, [
    { name: 'Member A', email: 'a@example.com' },
    { name: 'Member B', email: '' },
    { name: 'Member C', email: '' },
  ]);
  assert.equal(computeCanonicalParticipantCount('group', cleaned, 'leader@example.com'), 4);

  const rowWithoutEmails = registrationToManagedRow({
    ...sampleDanceGroup,
    teamMembers: [
      { name: 'Rohan Patel', email: '' },
      { name: 'Meera Nair', email: 'meera@example.com' },
    ],
    participantCount: 3,
  });
  assert.equal(rowWithoutEmails[8], 'Rohan Patel; Meera Nair (meera@example.com)');
  assert.equal(rowWithoutEmails[9], 3);
});

test('computeTabUpsertPlan prevents duplicates and updates only changed rows in-place', () => {
  const singingDef = ACTIVITY_SHEET_DEFINITIONS[0];
  const initialRow = registrationToManagedRow(sampleSingingSolo);

  // First sync on empty sheet
  const firstPlan = computeTabUpsertPlan([], [sampleSingingSolo], singingDef.headers);
  assert.equal(firstPlan.needsHeaderWrite, true);
  assert.equal(firstPlan.appends.length, 1);
  assert.equal(firstPlan.updates.length, 0);
  assert.equal(firstPlan.unchangedCount, 0);

  // Repeat sync with identical data -> zero appends, zero updates, 1 unchanged
  const existingSheet = [[...singingDef.headers], initialRow];
  const repeatPlan = computeTabUpsertPlan(existingSheet, [sampleSingingSolo], singingDef.headers);
  assert.equal(repeatPlan.needsHeaderWrite, false);
  assert.equal(repeatPlan.appends.length, 0);
  assert.equal(repeatPlan.updates.length, 0);
  assert.equal(repeatPlan.unchangedCount, 1);

  // Update existing record + add a second record -> 1 in-place update at row 2, 1 append
  const modifiedSinging: SheetExportableRegistration = {
    ...sampleSingingSolo,
    songName: 'Kesariya',
  };
  const secondSinging: SheetExportableRegistration = {
    ...sampleSingingSolo,
    registrationId: 'FP26-SIN-0002',
    studentName: 'Priya Sen',
    email: 'priya@example.com',
    submittedAtIso: '2026-11-28T07:00:00.000Z',
  };
  const thirdPlan = computeTabUpsertPlan(
    existingSheet,
    [modifiedSinging, secondSinging],
    singingDef.headers
  );
  assert.equal(thirdPlan.updates.length, 1);
  assert.equal(thirdPlan.updates[0].rowNumber, 2);
  assert.equal(thirdPlan.updates[0].values[10], 'Kesariya');
  assert.equal(thirdPlan.appends.length, 1);
  assert.equal(thirdPlan.appends[0][0], 'FP26-SIN-0002');
});

test('buildRegistrationsWorkbook generates three formatted worksheets (Singing, Dance, Acting)', () => {
  const wb = buildRegistrationsWorkbook([
    sampleSingingSolo,
    sampleDanceGroup,
    sampleActingSolo,
  ]);
  assert.deepEqual(wb.SheetNames, ['Singing', 'Dance', 'Acting']);

  const danceRows = XLSX.utils.sheet_to_json<(string | number)[]>(wb.Sheets['Dance'], {
    header: 1,
  });
  assert.equal(danceRows.length, 2); // header + 1 data row
  assert.equal(danceRows[0].length, 14);
  assert.equal(danceRows[1][0], 'FP26-DAN-0001');
  assert.equal(danceRows[1][8], 'Rohan Patel (rohan@example.com); Meera Nair (meera@example.com)');
  assert.equal(danceRows[1][9], 3);
});
