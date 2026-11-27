import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRegistrationPayload,
  createInitialFormValues,
  isValidEmail,
  isValidPhoneNumber,
  validateRegistrationForm,
} from './registrationValidation';

test('email and phone helpers validate realistic inputs and reject invalid ones', () => {
  assert.equal(isValidEmail('student@rie.edu.in'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidEmail('missing@domain'), false);

  assert.equal(isValidPhoneNumber('9876543210'), true);
  assert.equal(isValidPhoneNumber('+91 98765-43210'), true);
  assert.equal(isValidPhoneNumber('12345'), false);
  assert.equal(isValidPhoneNumber('98765abcde'), false);
});

test('singing solo form requires base fields and song fields without group errors', () => {
  const empty = createInitialFormValues();
  const emptyErrors = validateRegistrationForm('singing', empty);

  assert.ok(emptyErrors.studentName);
  assert.ok(emptyErrors.department);
  assert.ok(emptyErrors.contactNumber);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.songName);
  assert.equal(emptyErrors.teamName, undefined);
  assert.equal(emptyErrors.teamMembers, undefined);

  const validSolo = {
    ...createInitialFormValues(),
    studentName: 'Aarav Sharma',
    department: 'M.A. Education Technology (2026–2028)',
    contactNumber: '9876543210',
    email: 'aarav@example.edu',
    participationType: 'solo' as const,
    songName: 'Rangabati Acoustic',
    songLanguage: 'Sambalpuri',
  };

  assert.deepEqual(validateRegistrationForm('singing', validSolo), {});
});

test('dance group form validates dynamic team members list and Other language input', () => {
  const incompleteGroup = {
    ...createInitialFormValues(),
    studentName: 'Meera Nair',
    department: 'M.A. Education Technology (2026–2028)',
    contactNumber: '+91 9123456789',
    email: 'meera@example.edu',
    participationType: 'group' as const,
    songName: 'Fusion Medley',
    songLanguage: 'Other',
    customSongLanguage: '',
    teamMembers: ['Meera'],
  };

  const errors = validateRegistrationForm('dance', incompleteGroup);
  assert.ok(errors.teamName);
  assert.ok(errors.teamLeaderName);
  assert.ok(errors.teamMembers);
  assert.ok(errors.customSongLanguage);

  const validGroup = {
    ...incompleteGroup,
    teamName: 'Pulse Crew',
    teamLeaderName: 'Meera Nair',
    teamMembers: ['Meera', 'Rohan', 'Kavya', 'Dev', 'Anu', 'Kiran'],
    customSongLanguage: 'Instrumental / Multilingual',
  };

  assert.deepEqual(validateRegistrationForm('dance', validGroup), {});

  const payload = buildRegistrationPayload('dance', validGroup, new Date('2026-11-26T10:00:00Z'));
  assert.equal(payload.activity, 'dance');
  assert.equal(payload.participationType, 'group');
  assert.equal(payload.participantCount, 6);
  assert.equal(payload.teamMembers?.length, 6);
  assert.equal(payload.songLanguage, 'Instrumental / Multilingual');
  assert.equal(payload.requiresSeparateAudioSubmission, true);
  assert.ok(payload.submissionId.startsWith('FP26-DAN-'));
});

test('acting form validates performance title, type, and description instead of song fields', () => {
  const actingMissing = {
    ...createInitialFormValues(),
    studentName: 'Karthik Rao',
    department: 'M.A. Education Technology (2026–2028)',
    contactNumber: '9988776655',
    email: 'karthik@example.edu',
    participationType: 'solo' as const,
    performanceTitle: '',
    performanceDescription: 'Too short',
  };

  const errors = validateRegistrationForm('acting', actingMissing);
  assert.ok(errors.performanceTitle);
  assert.ok(errors.performanceDescription);
  assert.equal(errors.songName, undefined);

  const validActing = {
    ...actingMissing,
    performanceTitle: 'First Day on Campus',
    performanceType: 'Monologue',
    performanceDescription: 'A five-minute dramatic monologue about arriving at the institute.',
  };

  assert.deepEqual(validateRegistrationForm('acting', validActing), {});

  const payload = buildRegistrationPayload('acting', validActing, new Date('2026-11-26T10:00:00Z'));
  assert.equal(payload.requiresSeparateAudioSubmission, false);
  assert.equal(payload.performanceTitle, 'First Day on Campus');
  assert.equal(payload.songName, undefined);
});
