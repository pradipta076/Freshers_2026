import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMemberField,
  createEmptyContactDraft,
  createEmptyTeamDraft,
  formatFileSize,
  normalizeMembersList,
  removeMemberAt,
  updateMemberAt,
  validateContactDraft,
  validateTeamDraft,
} from './teamAndContactLogic';

test('contact validation requires name and validates optional mobile and email', () => {
  const empty = createEmptyContactDraft();
  assert.ok(validateContactDraft(empty).name);

  const invalidDetails = {
    name: 'Coordinator One',
    mobileNumber: '123',
    email: 'invalid-email',
  };
  const errors = validateContactDraft(invalidDetails);
  assert.equal(errors.name, undefined);
  assert.ok(errors.mobileNumber);
  assert.ok(errors.email);

  const valid = {
    name: 'Coordinator One',
    mobileNumber: '+91 9876543210',
    email: 'coord@rie.edu.in',
  };
  assert.deepEqual(validateContactDraft(valid), {});
});

test('dynamic team members support adding, updating, and removing arbitrary counts', () => {
  let members = createEmptyTeamDraft().members;
  assert.equal(members.length, 2);

  members = addMemberField(members);
  members = addMemberField(members);
  members = addMemberField(members);
  members = addMemberField(members);
  assert.equal(members.length, 6);

  members = updateMemberAt(members, 0, 'Member A');
  members = updateMemberAt(members, 1, 'Member B');
  members = updateMemberAt(members, 5, 'Member F');
  assert.deepEqual(normalizeMembersList(members), ['Member A', 'Member B', 'Member F']);

  members = removeMemberAt(members, 1);
  assert.equal(members.length, 5);
  assert.deepEqual(normalizeMembersList(members), ['Member A', 'Member F']);
});

test('team validation enforces team name, leader, at least one member, and valid contact details', () => {
  const emptyTeam = createEmptyTeamDraft();
  const emptyErrors = validateTeamDraft(emptyTeam);
  assert.ok(emptyErrors.teamName);
  assert.ok(emptyErrors.teamLeaderName);
  assert.ok(emptyErrors.members);

  const validTeam = {
    ...emptyTeam,
    teamName: 'Stage Crew',
    teamLeaderName: 'Lead Name',
    members: ['Member One', 'Member Two', 'Member Three', 'Member Four'],
    mobileNumber: '9876543210',
    email: 'team@example.edu',
  };
  assert.deepEqual(validateTeamDraft(validTeam), {});
});

test('formatFileSize formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.00 MB');
});
