import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRegistrationPayload,
  countValidationErrors,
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

test('singing solo form requires name, mobile, email, and song fields without group errors', () => {
  const empty = createInitialFormValues();
  const emptyErrors = validateRegistrationForm('singing', empty);

  assert.ok(emptyErrors.studentName);
  assert.ok(emptyErrors.contactNumber);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.songName);
  assert.equal(emptyErrors.teamName, undefined);
  assert.equal(emptyErrors.teamLeaderEmail, undefined);
  assert.equal(emptyErrors.teamMembers, undefined);

  const validSolo = {
    ...createInitialFormValues(),
    studentName: 'Aarav Sharma',
    contactNumber: '9876543210',
    email: 'aarav@example.edu',
    participationType: 'solo' as const,
    songName: 'Rangabati Acoustic',
    songLanguage: 'Odia',
  };

  assert.equal(countValidationErrors(validateRegistrationForm('singing', validSolo)), 0);
});

test('dance group form validates team leader email, per-member names and emails, and Other language input', () => {
  const incompleteGroup = {
    ...createInitialFormValues(),
    contactNumber: '+91 9123456789',
    participationType: 'group' as const,
    songName: 'Fusion Medley',
    songLanguage: 'Other',
    customSongLanguage: '',
    teamMembers: [{ name: 'Meera', email: 'not-an-email' }],
  };

  const errors = validateRegistrationForm('dance', incompleteGroup);
  assert.ok(errors.teamName);
  assert.ok(errors.teamLeaderName);
  assert.ok(errors.teamLeaderEmail);
  assert.ok(errors.teamMembers);
  assert.ok(errors.teamMemberErrors?.[0]?.email);
  assert.ok(errors.customSongLanguage);
  assert.equal(errors.studentName, undefined);

  const validGroup = {
    ...incompleteGroup,
    teamName: 'Pulse Crew',
    teamLeaderName: 'Meera Nair',
    teamLeaderEmail: 'meera@example.edu',
    teamMembers: [
      { name: 'Rohan Das', email: 'rohan@example.edu' },
      { name: 'Kavya Menon', email: 'kavya@example.edu' },
      { name: 'Dev Patel', email: 'dev@example.edu' },
    ],
    customSongLanguage: 'Instrumental / Multilingual',
  };

  assert.equal(countValidationErrors(validateRegistrationForm('dance', validGroup)), 0);

  const payload = buildRegistrationPayload('dance', validGroup, new Date('2026-11-26T10:00:00Z'));
  assert.equal(payload.activity, 'dance');
  assert.equal(payload.participationType, 'group');
  assert.equal(payload.teamLeaderName, 'Meera Nair');
  assert.equal(payload.teamLeaderEmail, 'meera@example.edu');
  assert.equal(payload.teamMembers?.length, 3);
  assert.equal(payload.participantCount, 4);
  assert.equal(payload.songLanguage, 'Instrumental / Multilingual');
  assert.equal(payload.requiresSeparateAudioSubmission, true);
  assert.ok(payload.submissionId.startsWith('FP26-DAN-'));
});

test('acting form validates performance title, type, and description instead of song fields', () => {
  const actingMissing = {
    ...createInitialFormValues(),
    studentName: 'Karthik Rao',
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

  assert.equal(countValidationErrors(validateRegistrationForm('acting', validActing)), 0);

  const payload = buildRegistrationPayload('acting', validActing, new Date('2026-11-26T10:00:00Z'));
  assert.equal(payload.requiresSeparateAudioSubmission, false);
  assert.equal(payload.performanceTitle, 'First Day on Campus');
  assert.equal(payload.songName, undefined);
});

test('group registrations across singing, dance, and acting allow optional team member emails while keeping team leader email mandatory', () => {
  const activities = ['singing', 'dance', 'acting'] as const;

  for (const activity of activities) {
    const baseGroup = {
      ...createInitialFormValues(),
      participationType: 'group' as const,
      teamName: 'Utkarsh Crew',
      teamLeaderName: 'Meera Nair',
      teamLeaderEmail: 'meera@example.edu',
      contactNumber: '9876543210',
      teamMembers: [
        { name: 'Rohan Das', email: '' },
        { name: 'Kavya Menon', email: '' },
        { name: 'Dev Patel', email: 'dev@example.edu' },
      ],
      songName: 'Kesariya Medley',
      songLanguage: 'Hindi',
      performanceTitle: 'Campus Chronicles',
      performanceType: 'Skit',
      performanceDescription: 'A lively group skit celebrating student life on campus.',
    };

    // Valid when team member emails are omitted or partially filled
    const errors = validateRegistrationForm(activity, baseGroup);
    assert.equal(
      countValidationErrors(errors),
      0,
      `Expected zero errors for ${activity} group with optional member emails`
    );

    const payload = buildRegistrationPayload(activity, baseGroup, new Date('2026-11-26T10:00:00Z'));
    assert.equal(payload.teamMembers?.length, 3);
    assert.deepEqual(payload.teamMembers, [
      { name: 'Rohan Das', email: '' },
      { name: 'Kavya Menon', email: '' },
      { name: 'Dev Patel', email: 'dev@example.edu' },
    ]);
    assert.equal(payload.participantCount, 4);

    // Team Leader email remains strictly mandatory
    const missingLeaderEmail = { ...baseGroup, teamLeaderEmail: '' };
    const leaderErrors = validateRegistrationForm(activity, missingLeaderEmail);
    assert.ok(
      leaderErrors.teamLeaderEmail,
      `Expected teamLeaderEmail to remain required for ${activity}`
    );

    // Non-empty malformed member email is still rejected
    const badOptionalEmail = {
      ...baseGroup,
      teamMembers: [
        { name: 'Rohan Das', email: '' },
        { name: 'Kavya Menon', email: 'invalid-email' },
      ],
    };
    const badEmailErrors = validateRegistrationForm(activity, badOptionalEmail);
    assert.ok(badEmailErrors.teamMembers);
    assert.ok(badEmailErrors.teamMemberErrors?.[1]?.email);
    assert.equal(badEmailErrors.teamMemberErrors?.[0], undefined);
  }
});

