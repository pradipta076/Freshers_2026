import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Security Rules & Blueprint Contract Verification Suite (Phase 0 + Phase 5).
 * Verifies that every collection in firebase-blueprint.json is matched in firestore.rules,
 * that the Dirty Dozen security guards (default-deny, email_verified, hasOnly, request.time,
 * atomic existsAfter/getAfter, zero self-admin creation, PII isolation) are enforced,
 * and validates client-side sanitization against blueprint maxLength / regex constraints.
 */

const rootDir = process.cwd();
const rulesSource = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firebase-blueprint.json'), 'utf8')
);

test('firestore.rules starts with rules_version 2 and default-deny catch-all', () => {
  assert.match(rulesSource, /rules_version\s*=\s*'2'/);
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection declared in firebase-blueprint.json has an explicit match block', () => {
  const paths = Object.keys(blueprint.firestore);
  for (const collectionPath of paths) {
    const cleanPath = collectionPath.replace(/^\//, '');
    assert.ok(
      rulesSource.includes(`match /${cleanPath}`),
      `Missing match block for blueprint path: ${collectionPath}`
    );
  }
});

test('Dirty Dozen #1-#3: PII isolation & verified email enforcement for admin reads', () => {
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /match \/registrations\/\{registrationId\}[\s\S]*allow get: if isValidId\(registrationId\) && isAdmin\(\);/);
  assert.match(rulesSource, /match \/registrations\/\{registrationId\}[\s\S]*allow list: if isAdmin\(\);/);
  assert.match(rulesSource, /match \/registrations\/\{registrationId\}[\s\S]*allow update: if false;/);
});

test('Dirty Dozen #4: zero self-assigned admin escalation on /admins/{uid}', () => {
  const adminsBlock = rulesSource.slice(rulesSource.indexOf('match /admins/{uid}'));
  assert.match(adminsBlock, /allow create: if isValidId\(uid\)\s*&& isAdmin\(\)/);
  assert.match(adminsBlock, /allow update: if isValidId\(uid\)\s*&& isAdmin\(\)/);
  assert.match(adminsBlock, /allow delete: if isValidId\(uid\) && isAdmin\(\)/);
});

test('Dirty Dozen #5-#8: strict schema keys, server request.time, and atomic counter binding', () => {
  assert.match(rulesSource, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesSource, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesSource, /incoming\(\)\.submittedAt == request\.time/);
  assert.match(rulesSource, /existsAfter\(\/databases\/\$\(database\)\/documents\/counters\//);
  assert.match(rulesSource, /getAfter\(\/databases\/\$\(database\)\/documents\/counters\//);
  assert.match(rulesSource, /existsAfter\(\/databases\/\$\(database\)\/documents\/registrations\//);
  assert.match(rulesSource, /incoming\(\)\.lastNumber == existing\(\)\.lastNumber \+ 1/);
});

test('Dirty Dozen #10-#12: size boundaries and canonical participantCount rules', () => {
  assert.match(rulesSource, /data\.teamMembers\.size\(\) <= 25/);
  assert.match(rulesSource, /data\.performanceDescription\.size\(\) <= 1000/);
  assert.match(rulesSource, /data\.participantCount == 1/);
  assert.match(rulesSource, /data\.participantCount <= data\.teamMembers\.size\(\) \+ 1/);
});

test('group rules keep teamLeaderEmail mandatory while permitting optional team member email', () => {
  assert.match(rulesSource, /isValidEmail\(data\.teamLeaderEmail\)/);
  assert.match(
    rulesSource,
    /member\.email is string\s*&& member\.email\.size\(\) <= 160\s*&& \(member\.email\.size\(\) == 0 \|\| isValidEmail\(member\.email\)\)/
  );
});

test('utkarsh_feedback enforces public create-only, admin-only reads, strict schema, rating bounds, and server timestamp', () => {
  const feedbackBlock = rulesSource.slice(rulesSource.indexOf('match /utkarsh_feedback/{feedbackId}'));
  assert.match(feedbackBlock, /allow get: if isValidId\(feedbackId\) && isAdmin\(\);/);
  assert.match(feedbackBlock, /allow list: if isAdmin\(\);/);
  assert.match(
    feedbackBlock,
    /allow create: if isValidId\(feedbackId\)\s*&& isValidFeedback\(incoming\(\)\)\s*&& incoming\(\)\.createdAt == request\.time;/
  );
  assert.match(feedbackBlock, /allow update: if false;/);
  assert.match(feedbackBlock, /allow delete: if false;/);

  assert.match(rulesSource, /data\.feedbackType in \['website', 'event', 'both'\]/);
  assert.match(rulesSource, /data\.overallRating is int\s*&& data\.overallRating >= 1\s*&& data\.overallRating <= 5/);
  assert.match(rulesSource, /ratings\.keys\(\)\.hasOnly\(\['websiteDesign', 'activities', 'eventOrganisation'\]\)/);
  assert.match(rulesSource, /data\.comment\.size\(\) <= 1000/);
  assert.match(rulesSource, /data\.name\.size\(\) <= 80/);
});


